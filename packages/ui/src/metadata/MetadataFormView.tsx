import React, { useEffect, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  ArrowUpRight,
  Check,
  Download,
  FileText,
  Layers,
  Paperclip,
  Play,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import type {
  FieldMetadata,
  IrAttachmentDto,
  ModelMetadata,
  ModelPermissionsDto,
  One2manyCommand,
  RecordChatterDto,
  RelationOptionDto,
  SmartButtonCountDto,
} from '@craft/contract';
import { ChatterAuditPanel } from './ChatterAuditPanel';
import { evaluateFieldExpr } from './fieldExprEvaluator';

const EMPTY_CHILD_METADATA: Record<string, ModelMetadata> = {};
const EMPTY_ONE2MANY: Record<string, Record<string, unknown>[]> = {};
const EMPTY_RELATIONS: Record<string, RelationOptionDto[]> = {};
const DEFAULT_PERMISSIONS: ModelPermissionsDto = {
  read: true,
  write: true,
  create: true,
  unlink: true,
};

export interface MetadataFormViewProps {
  metadata: ModelMetadata;
  childMetadataMap?: Record<string, ModelMetadata>;
  recordId: string | null;
  initialRecord: Record<string, unknown>;
  initialOne2many?: Record<string, Record<string, unknown>[]>;
  relations?: Record<string, RelationOptionDto[]>;
  permissions?: ModelPermissionsDto;
  smartButtons?: SmartButtonCountDto[];
  attachments?: IrAttachmentDto[];
  chatter?: RecordChatterDto | null;
  onBackToList: () => void;
  onNewRecord: () => void;
  onSave: (payload: {
    id: string | null;
    values: Record<string, unknown>;
    one2many: Record<string, One2manyCommand[]>;
  }) => Promise<void>;
  onArchiveOrDelete?: (id: string, mode: 'archive' | 'unlink') => Promise<void>;
  onRunAction: (
    actionName: string,
    recordId: string,
    payload?: Record<string, unknown>,
  ) => Promise<void>;
  onOnchange?: (payload: {
    id: string | null;
    values: Record<string, unknown>;
    one2many: Record<string, One2manyCommand[]>;
    changedField: string;
  }) => Promise<{
    values: Record<string, unknown>;
    one2many?: Record<string, Record<string, unknown>[]>;
    warnings?: string[];
  }>;
  onPostChatterMessage: (body: string) => Promise<void>;
  onScheduleActivity: (input: {
    activityType: string;
    summary: string;
    dueDate: string;
    note?: string;
  }) => Promise<void>;
  onOpenRelation?: (targetModel: string, recordId: string) => void;
  onNavigateSmartButton?: (btn: SmartButtonCountDto) => void;
  onUploadAttachment?: (file: File) => Promise<void>;
  onDownloadAttachment?: (attachmentId: string, filename: string) => Promise<void>;
  onDeleteAttachment?: (attachmentId: string) => Promise<void>;
}

interface EditableChildLine {
  clientKey: string;
  persistedId?: string;
  isNew?: boolean;
  deleted?: boolean;
  data: Record<string, unknown>;
}

export const MetadataFormView: React.FC<MetadataFormViewProps> = ({
  metadata,
  childMetadataMap = EMPTY_CHILD_METADATA,
  recordId,
  initialRecord,
  initialOne2many = EMPTY_ONE2MANY,
  relations = EMPTY_RELATIONS,
  permissions = DEFAULT_PERMISSIONS,
  smartButtons,
  attachments,
  chatter = null,
  onBackToList,
  onNewRecord,
  onSave,
  onArchiveOrDelete,
  onRunAction,
  onOnchange,
  onPostChatterMessage,
  onScheduleActivity,
  onOpenRelation,
  onNavigateSmartButton,
  onUploadAttachment,
  onDownloadAttachment,
  onDeleteAttachment,
}) => {
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [lineMap, setLineMap] = useState<Record<string, EditableChildLine[]>>(
    {},
  );
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [dirty, setDirty] = useState(false);
  const [dockTab, setDockTab] = useState<'chatter' | 'files' | 'relations'>(
    'chatter',
  );

  const statusField = metadata.fields.find(
    (f) => f.type === 'status' && f.options?.length,
  );
  const scalarFields = metadata.fields.filter(
    (f) => f.showInForm !== false && f.type !== 'one2many',
  );
  const one2manyFields = metadata.fields.filter((f) => f.type === 'one2many');

  useEffect(() => {
    const init: Record<string, unknown> = {};
    for (const f of metadata.fields) {
      if (f.type === 'one2many') continue;
      if (f.type === 'many2many') {
        const raw = initialRecord[f.name];
        init[f.name] = Array.isArray(raw) ? raw.map(String) : [];
        continue;
      }
      if (
        initialRecord[f.name] !== undefined &&
        initialRecord[f.name] !== null
      ) {
        init[f.name] = initialRecord[f.name];
      } else if (f.defaultValue !== undefined) {
        init[f.name] = f.defaultValue;
      } else {
        init[f.name] = f.type === 'boolean' ? false : '';
      }
    }
    setValues(init);

    const nextLines: Record<string, EditableChildLine[]> = {};
    for (const o2m of metadata.fields.filter((f) => f.type === 'one2many')) {
      const existing = initialOne2many[o2m.name] ?? [];
      nextLines[o2m.name] = existing.map((row) => ({
        clientKey: String(row.id),
        persistedId: String(row.id),
        isNew: false,
        deleted: false,
        data: { ...row },
      }));
    }
    setLineMap(nextLines);
    setErrorMsg(null);
    setWarnings([]);
    setDirty(false);
  }, [recordId, metadata.model, metadata.fields, initialRecord, initialOne2many]);

  const buildOne2manyCommands = (
    draftMap: Record<string, EditableChildLine[]>,
  ): Record<string, One2manyCommand[]> => {
    const out: Record<string, One2manyCommand[]> = {};
    for (const [fieldName, rows] of Object.entries(draftMap)) {
      const cmds: One2manyCommand[] = [];
      for (const r of rows) {
        if (r.deleted) {
          if (r.persistedId) cmds.push({ op: 'delete', id: r.persistedId });
        } else if (r.isNew) {
          cmds.push({ op: 'create', id: r.clientKey, values: r.data });
        } else if (r.persistedId) {
          cmds.push({ op: 'update', id: r.persistedId, values: r.data });
        }
      }
      out[fieldName] = cmds;
    }
    return out;
  };

  const triggerOnchange = async (
    nextValues: Record<string, unknown>,
    nextLineMap: Record<string, EditableChildLine[]>,
    changedField: string,
  ) => {
    if (!onOnchange) return;
    try {
      const res = await onOnchange({
        id: recordId,
        values: nextValues,
        one2many: buildOne2manyCommands(nextLineMap),
        changedField,
      });
      setValues((prev) => ({ ...prev, ...res.values }));
      if (res.one2many) {
        setLineMap((prev) => {
          const updated: Record<string, EditableChildLine[]> = { ...prev };
          for (const [fname, computedRows] of Object.entries(res.one2many!)) {
            const byId = new Map(computedRows.map((r) => [String(r.id), r]));
            updated[fname] = (prev[fname] ?? []).map((item) => {
              const key = item.persistedId ?? item.clientKey;
              const matched = byId.get(key);
              return matched
                ? { ...item, data: { ...item.data, ...matched } }
                : item;
            });
          }
          return updated;
        });
      }
      setWarnings(res.warnings ?? []);
    } catch {
      // Non-fatal preview hook
    }
  };

  const handleFieldChange = (field: FieldMetadata, rawVal: unknown) => {
    const next = { ...values, [field.name]: rawVal };
    setValues(next);
    setDirty(true);
    if (
      field.type === 'many2one' ||
      field.type === 'status' ||
      Boolean(field.triggersOnchange) ||
      field.name === 'amount'
    ) {
      void triggerOnchange(next, lineMap, field.name);
    }
  };

  const handleAddLine = (o2m: FieldMetadata) => {
    const childMeta = o2m.relation
      ? childMetadataMap[o2m.relation]
      : undefined;
    const initLine: Record<string, unknown> = {};
    for (const f of childMeta?.fields ?? []) {
      if (f.name === o2m.inverseName) continue;
      initLine[f.name] =
        f.defaultValue ?? (f.type === 'number' || f.type === 'monetary' ? 0 : '');
    }
    const clientKey = `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const nextLines = {
      ...lineMap,
      [o2m.name]: [
        ...(lineMap[o2m.name] ?? []),
        { clientKey, isNew: true, deleted: false, data: initLine },
      ],
    };
    setLineMap(nextLines);
    setDirty(true);
    void triggerOnchange(values, nextLines, o2m.name);
  };

  const handleUpdateLineCell = (
    o2mName: string,
    clientKey: string,
    colName: string,
    val: unknown,
  ) => {
    const rows = (lineMap[o2mName] ?? []).map((row) => {
      if (row.clientKey !== clientKey) return row;
      return { ...row, data: { ...row.data, [colName]: val } };
    });
    const nextLines = { ...lineMap, [o2mName]: rows };
    setLineMap(nextLines);
    setDirty(true);
    void triggerOnchange(values, nextLines, o2mName);
  };

  const handleDeleteLine = (o2mName: string, clientKey: string) => {
    const rows = (lineMap[o2mName] ?? [])
      .map((r) => (r.clientKey === clientKey ? { ...r, deleted: true } : r))
      .filter((r) => !(r.isNew && r.deleted));
    const nextLines = { ...lineMap, [o2mName]: rows };
    setLineMap(nextLines);
    setDirty(true);
    void triggerOnchange(values, nextLines, o2mName);
  };

  const handleSave = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    try {
      await onSave({
        id: recordId,
        values,
        one2many: buildOne2manyCommands(lineMap),
      });
      setDirty(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to save record.',
      );
    } finally {
      setSaving(false);
    }
  };

  const canEdit = recordId ? permissions.write : permissions.create;
  const recordTitle = String(
    values.code ||
      values.title ||
      values.name ||
      values.repo ||
      `New ${metadata.singularTitle}`,
  );

  const many2oneLinks = scalarFields
    .filter(
      (f) =>
        f.type === 'many2one' &&
        Boolean(values[f.name]) &&
        Boolean(f.relation) &&
        !evaluateFieldExpr(f.invisibleExpr, values),
    )
    .map((f) => {
      const targetId = String(values[f.name]);
      const optLabel =
        (relations[f.name] ?? []).find((o) => o.id === targetId)?.label ??
        targetId;
      return {
        field: f,
        targetId,
        label: optLabel,
      };
    });

  const relationsCount = (smartButtons?.length ?? 0) + many2oneLinks.length;

  return (
    <div className="space-y-3" data-testid={`metadata-form-${metadata.model}`}>
      {/* Form Top Control Header */}
      <div className="rounded-lg border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)] p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToList}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-accent-telemetry)] hover:text-[var(--craft-accent-primary)] transition-colors shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to {metadata.title}</span>
          </button>
          <div className="min-w-0">
            <div className="text-[10.5px] font-mono text-[var(--craft-text-muted)]">
              {metadata.model} · {recordId ?? 'DRAFT'}
              {dirty && (
                <span className="ml-2 text-[var(--craft-accent-warning)]">
                  ● Unsaved changes
                </span>
              )}
            </div>
            <h1 className="font-[var(--craft-font-display)] font-bold text-lg text-[var(--craft-text-primary)] truncate">
              {recordTitle}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {recordId &&
            metadata.actions
              .filter((a) => !a.promptField)
              .map((act) => (
                <button
                  key={act.name}
                  type="button"
                  disabled={!permissions.write}
                  onClick={() => onRunAction(act.name, recordId)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-[color:var(--craft-accent-telemetry)]/50 bg-[var(--craft-surface-elevated)] hover:bg-[var(--craft-surface-interactive)] disabled:opacity-40 text-[var(--craft-accent-telemetry)] text-xs font-semibold"
                >
                  <Play className="w-3 h-3" />
                  <span>{act.label}</span>
                </button>
              ))}

          {recordId &&
            metadata.supportsArchive &&
            onArchiveOrDelete &&
            permissions.write && (
              <button
                type="button"
                onClick={() => onArchiveOrDelete(recordId, 'archive')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-secondary)] hover:text-[var(--craft-accent-warning)] hover:border-[color:var(--craft-accent-warning)]/50"
              >
                <Archive className="w-3.5 h-3.5" />
                <span>Archive</span>
              </button>
            )}

          {permissions.create && (
            <button
              type="button"
              onClick={onNewRecord}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)] hover:border-[color:var(--craft-accent-telemetry)]/50"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New</span>
            </button>
          )}

          {canEdit && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 chamfer-sm bg-[var(--craft-accent-primary)] hover:bg-[var(--craft-accent-primary-hover)] disabled:opacity-50 text-[var(--craft-text-inverse)] text-xs font-bold"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save'}</span>
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="p-3 rounded-lg border border-[color:var(--craft-accent-critical)]/50 bg-[var(--craft-surface-elevated)] text-xs text-[var(--craft-accent-critical)]"
        >
          {errorMsg}
        </div>
      )}

      {warnings.length > 0 && (
        <div className="p-2.5 rounded-lg border border-[color:var(--craft-accent-warning)]/50 bg-[var(--craft-surface-elevated)] text-xs text-[var(--craft-accent-warning)]">
          {warnings.join(' · ')}
        </div>
      )}

      {/* Dual-Column Form Sheet + Right-Docked Tabs */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5 items-start">
        <form
          onSubmit={handleSave}
          className="xl:col-span-8 rounded-lg border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)] p-4 space-y-4"
        >
          {/* Clickable Statusbar Ribbon */}
          {statusField?.options &&
            !evaluateFieldExpr(statusField.invisibleExpr, values) && (
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[color:var(--craft-border-subtle)]">
                <span className="text-[11px] font-mono uppercase text-[var(--craft-text-muted)]">
                  Stage Pipeline
                </span>
                <div className="inline-flex flex-wrap items-center gap-1 bg-[var(--craft-surface-canvas)] p-1 rounded border border-[color:var(--craft-border-subtle)]">
                  {statusField.options.map((opt) => {
                    const isCurrent =
                      String(values[statusField.name] ?? '') === opt.value;
                    const statusLocked =
                      !canEdit ||
                      Boolean(statusField.readOnly) ||
                      evaluateFieldExpr(statusField.readonlyExpr, values);
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        disabled={statusLocked}
                        onClick={() => handleFieldChange(statusField, opt.value)}
                        className={`px-3 py-1 rounded text-[11px] font-semibold transition-colors disabled:opacity-60 ${
                          isCurrent
                            ? 'bg-[var(--craft-accent-primary)] text-[var(--craft-text-inverse)]'
                            : 'text-[var(--craft-text-secondary)] hover:text-[var(--craft-text-primary)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

          {/* Relational Smart Buttons Strip */}
          {smartButtons && smartButtons.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 p-2 rounded-lg bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-subtle)]">
              {smartButtons.map((btn) => (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => onNavigateSmartButton?.(btn)}
                  className="group inline-flex items-center gap-2.5 px-3 py-1.5 rounded-md bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-default)] hover:border-[color:var(--craft-accent-telemetry)] text-left transition-all"
                >
                  <div className="p-1 rounded bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-telemetry)] group-hover:text-[var(--craft-accent-primary)] transition-colors">
                    <Layers className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="font-mono text-xs font-bold text-[var(--craft-text-primary)] group-hover:text-[var(--craft-accent-primary)] tabular-nums leading-none">
                      {btn.count}
                    </div>
                    <div className="text-[10px] text-[var(--craft-text-secondary)] mt-0.5 leading-none">
                      {btn.label}
                    </div>
                  </div>
                  <ArrowUpRight className="w-3 h-3 text-[var(--craft-text-muted)] group-hover:text-[var(--craft-accent-telemetry)] ml-0.5 transition-colors" />
                </button>
              ))}
            </div>
          )}

          {/* Scalar + Many2one Sheet Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {scalarFields.map((field) => {
              if (evaluateFieldExpr(field.invisibleExpr, values)) {
                return null;
              }
              const inputId = `form-${metadata.model}-${field.name}`;
              const isWide =
                field.type === 'textarea' ||
                field.type === 'html' ||
                field.type === 'many2many';
              const val =
                values[field.name] ?? (field.type === 'many2many' ? [] : '');
              const fieldDisabled =
                !canEdit ||
                Boolean(field.readOnly) ||
                evaluateFieldExpr(field.readonlyExpr, values);
              const isRequired =
                Boolean(field.required) ||
                evaluateFieldExpr(field.requiredExpr, values);
              const m2mOptions =
                relations[field.name] && relations[field.name].length > 0
                  ? relations[field.name]
                  : (field.options ?? []).map((o) => ({
                      id: o.value,
                      label: o.label,
                    }));

              return (
                <div key={field.name} className={isWide ? 'md:col-span-2' : ''}>
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor={inputId}
                      className="text-xs font-medium text-[var(--craft-text-primary)]"
                    >
                      {field.label}
                      {isRequired && (
                        <span
                          className="text-[var(--craft-accent-critical)] ml-0.5"
                          aria-label="required"
                        >
                          *
                        </span>
                      )}
                    </label>
                    <div className="flex items-center gap-1">
                      {field.compute && (
                        <span className="font-mono text-[9.5px] text-[var(--craft-accent-telemetry)]">
                          computed
                        </span>
                      )}
                      {field.addedByAddon && (
                        <span className="font-mono text-[9.5px] text-[var(--craft-accent-telemetry)]">
                          _inherit: {field.addedByAddon}
                        </span>
                      )}
                    </div>
                  </div>

                  {field.type === 'many2many' ? (
                    <div
                      id={inputId}
                      className="flex flex-wrap gap-1.5 p-2 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-default)]"
                    >
                      {m2mOptions.length === 0 ? (
                        <span className="text-[11px] text-[var(--craft-text-muted)]">
                          No tags available
                        </span>
                      ) : (
                        m2mOptions.map((opt) => {
                          const selectedArr = Array.isArray(val)
                            ? val.map(String)
                            : [];
                          const isSelected = selectedArr.includes(opt.id);
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              disabled={fieldDisabled}
                              onClick={() => {
                                const next = isSelected
                                  ? selectedArr.filter((id) => id !== opt.id)
                                  : [...selectedArr, opt.id];
                                handleFieldChange(field, next);
                              }}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border text-[11px] font-medium transition-colors disabled:opacity-60 ${
                                isSelected
                                  ? 'border-[color:var(--craft-accent-primary)]/70 bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-primary)]'
                                  : 'border-[color:var(--craft-border-default)] bg-[var(--craft-surface-elevated)] text-[var(--craft-text-secondary)] hover:border-[color:var(--craft-accent-telemetry)]/60 hover:text-[var(--craft-text-primary)]'
                              }`}
                            >
                              {isSelected && <Check className="w-3 h-3" />}
                              <span>{opt.label}</span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  ) : field.type === 'many2one' ? (
                    <div className="flex items-center gap-1.5">
                      <select
                        id={inputId}
                        disabled={fieldDisabled}
                        required={isRequired}
                        value={String(val)}
                        onChange={(e) =>
                          handleFieldChange(field, e.target.value)
                        }
                        className="flex-1 min-w-0 px-3 py-2 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)] focus:outline-none focus:border-[color:var(--craft-accent-telemetry)] disabled:opacity-60"
                      >
                        <option value="">-- Select {field.label} --</option>
                        {(relations[field.name] ?? []).map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                            {opt.subtitle ? ` (${opt.subtitle})` : ''}
                          </option>
                        ))}
                      </select>
                      {Boolean(val) && field.relation && onOpenRelation && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenRelation(field.relation!, String(val))
                          }
                          title={`Open linked ${field.label}`}
                          className="inline-flex items-center gap-1 px-2.5 py-2 rounded border border-[color:var(--craft-accent-telemetry)]/50 bg-[var(--craft-surface-elevated)] hover:bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-telemetry)] text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors"
                        >
                          <span>Open</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  ) : field.type === 'select' || field.type === 'status' ? (
                    <select
                      id={inputId}
                      disabled={fieldDisabled}
                      required={isRequired}
                      value={String(val)}
                      onChange={(e) => handleFieldChange(field, e.target.value)}
                      className="w-full px-3 py-2 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)] focus:outline-none focus:border-[color:var(--craft-accent-telemetry)] disabled:opacity-60"
                    >
                      {(field.options ?? []).map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  ) : field.type === 'textarea' || field.type === 'html' ? (
                    <textarea
                      id={inputId}
                      rows={3}
                      disabled={fieldDisabled}
                      required={isRequired}
                      value={String(val)}
                      placeholder={field.placeholder}
                      onChange={(e) => handleFieldChange(field, e.target.value)}
                      className="w-full px-3 py-2 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)] placeholder:text-[var(--craft-text-muted)] focus:outline-none focus:border-[color:var(--craft-accent-telemetry)] disabled:opacity-60"
                    />
                  ) : field.type === 'boolean' ? (
                    <label className="inline-flex items-center gap-2 text-xs text-[var(--craft-text-primary)] cursor-pointer py-1.5">
                      <input
                        id={inputId}
                        type="checkbox"
                        disabled={fieldDisabled}
                        checked={Boolean(val)}
                        onChange={(e) =>
                          handleFieldChange(field, e.target.checked)
                        }
                        className="rounded border-[color:var(--craft-border-default)] bg-[var(--craft-surface-canvas)] text-[var(--craft-accent-primary)]"
                      />
                      <span>{Boolean(val) ? 'Enabled' : 'Disabled'}</span>
                    </label>
                  ) : (
                    <input
                      id={inputId}
                      disabled={fieldDisabled}
                      required={isRequired}
                      type={
                        field.type === 'number' ||
                        field.type === 'currency' ||
                        field.type === 'monetary' ||
                        field.type === 'percentage'
                          ? 'number'
                          : field.type === 'date'
                          ? 'date'
                          : 'text'
                      }
                      value={String(val)}
                      placeholder={field.placeholder}
                      onChange={(e) => handleFieldChange(field, e.target.value)}
                      className="w-full px-3 py-2 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)] placeholder:text-[var(--craft-text-muted)] focus:outline-none focus:border-[color:var(--craft-accent-telemetry)] disabled:opacity-60 tabular-nums"
                    />
                  )}
                  {field.help && (
                    <p className="text-[10.5px] text-[var(--craft-text-muted)] mt-1">
                      {field.help}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Inline One2many Editable Sub-Tables */}
          {one2manyFields.map((o2m) => {
            const childMeta = o2m.relation
              ? childMetadataMap[o2m.relation]
              : undefined;
            const visibleCols = (childMeta?.fields ?? []).filter(
              (f) => f.name !== o2m.inverseName,
            );
            const activeRows = (lineMap[o2m.name] ?? []).filter(
              (r) => !r.deleted,
            );

            return (
              <div
                key={o2m.name}
                className="pt-3 border-t border-[color:var(--craft-border-subtle)] space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Layers className="w-3.5 h-3.5 text-[var(--craft-accent-primary)]" />
                    <h2 className="font-[var(--craft-font-display)] font-bold text-xs uppercase tracking-wider text-[var(--craft-text-primary)]">
                      {o2m.label}
                    </h2>
                    <span className="font-mono text-[10.5px] text-[var(--craft-text-muted)]">
                      {o2m.relation}
                    </span>
                  </div>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => handleAddLine(o2m)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-accent-primary)]/50 text-[var(--craft-accent-primary)] text-[11px] font-semibold hover:bg-[var(--craft-surface-interactive)]"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add Line</span>
                    </button>
                  )}
                </div>

                <div className="rounded border border-[color:var(--craft-border-subtle)] overflow-x-auto bg-[var(--craft-surface-canvas)]">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[color:var(--craft-border-subtle)] text-[10.5px] font-mono text-[var(--craft-text-muted)] bg-[var(--craft-surface-elevated)]">
                        {visibleCols.map((c) => (
                          <th
                            key={c.name}
                            className="px-3 py-2 font-semibold whitespace-nowrap"
                          >
                            {c.label}
                          </th>
                        ))}
                        {canEdit && (
                          <th className="px-3 py-2 text-right">Remove</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[color:var(--craft-border-subtle)]">
                      {activeRows.length === 0 ? (
                        <tr>
                          <td
                            colSpan={visibleCols.length + 1}
                            className="px-3 py-4 text-center text-[var(--craft-text-muted)] text-xs"
                          >
                            No line items added yet. Click &ldquo;Add Line&rdquo;
                            to compute totals via backend onchange.
                          </td>
                        </tr>
                      ) : (
                        activeRows.map((row) => (
                          <tr key={row.clientKey}>
                            {visibleCols.map((col) => {
                              const cellVal = row.data[col.name] ?? '';
                              const isNum =
                                col.type === 'number' || col.type === 'monetary';
                              return (
                                <td key={col.name} className="px-2.5 py-1.5">
                                  {col.readOnly ? (
                                    <span className="font-mono text-[var(--craft-accent-positive)] font-semibold tabular-nums">
                                      ${Number(cellVal || 0).toLocaleString('en-US')}
                                    </span>
                                  ) : (
                                    <input
                                      type={isNum ? 'number' : 'text'}
                                      disabled={!canEdit}
                                      value={String(cellVal)}
                                      placeholder={col.placeholder}
                                      aria-label={col.label}
                                      onChange={(e) =>
                                        handleUpdateLineCell(
                                          o2m.name,
                                          row.clientKey,
                                          col.name,
                                          isNum
                                            ? Number(e.target.value)
                                            : e.target.value,
                                        )
                                      }
                                      className={`px-2 py-1 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)] focus:outline-none focus:border-[color:var(--craft-accent-telemetry)] tabular-nums ${
                                        isNum ? 'w-24' : 'w-full min-w-[200px]'
                                      }`}
                                    />
                                  )}
                                </td>
                              );
                            })}
                            {canEdit && (
                              <td className="px-2.5 py-1.5 text-right">
                                <button
                                  type="button"
                                  aria-label="Delete line item"
                                  onClick={() =>
                                    handleDeleteLine(o2m.name, row.clientKey)
                                  }
                                  className="p-1 text-[var(--craft-text-muted)] hover:text-[var(--craft-accent-critical)] transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            )}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </form>

        {/* Right-Docked Record Inspector: Chatter | Files | Relations */}
        <div className="xl:col-span-4 space-y-2.5">
          <div
            role="tablist"
            aria-label="Record inspector tabs"
            className="grid grid-cols-3 gap-1 p-1 rounded-lg border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={dockTab === 'chatter'}
              onClick={() => setDockTab('chatter')}
              className={`px-2 py-1.5 rounded text-xs font-semibold transition-colors ${
                dockTab === 'chatter'
                  ? 'bg-[var(--craft-accent-primary)] text-[var(--craft-text-inverse)]'
                  : 'text-[var(--craft-text-secondary)] hover:text-[var(--craft-text-primary)]'
              }`}
            >
              Chatter
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={dockTab === 'files'}
              onClick={() => setDockTab('files')}
              className={`px-2 py-1.5 rounded text-xs font-semibold transition-colors ${
                dockTab === 'files'
                  ? 'bg-[var(--craft-accent-telemetry)] text-[var(--craft-text-inverse)]'
                  : 'text-[var(--craft-text-secondary)] hover:text-[var(--craft-text-primary)]'
              }`}
            >
              Files ({attachments?.length ?? 0})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={dockTab === 'relations'}
              onClick={() => setDockTab('relations')}
              className={`px-2 py-1.5 rounded text-xs font-semibold transition-colors ${
                dockTab === 'relations'
                  ? 'bg-[var(--craft-accent-telemetry)] text-[var(--craft-text-inverse)]'
                  : 'text-[var(--craft-text-secondary)] hover:text-[var(--craft-text-primary)]'
              }`}
            >
              Relations ({relationsCount})
            </button>
          </div>

          {dockTab === 'chatter' && (
            <ChatterAuditPanel
              chatter={chatter}
              hasThread={metadata.hasThread !== false}
              onPostMessage={onPostChatterMessage}
              onScheduleActivity={onScheduleActivity}
            />
          )}

          {dockTab === 'files' && (
            <div className="rounded-lg border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)] p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Paperclip className="w-3.5 h-3.5 text-[var(--craft-accent-telemetry)]" />
                  <span className="font-[var(--craft-font-display)] font-bold text-xs uppercase tracking-wider text-[var(--craft-text-primary)]">
                    Attachments ({attachments?.length ?? 0})
                  </span>
                </div>
                {recordId && permissions.write && onUploadAttachment && (
                  <label className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-accent-telemetry)]/50 text-[var(--craft-accent-telemetry)] hover:text-[var(--craft-text-primary)] text-[10.5px] font-semibold cursor-pointer transition-colors">
                    <Plus className="w-3 h-3" />
                    <span>Upload</span>
                    <input
                      type="file"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file && onUploadAttachment) {
                          void onUploadAttachment(file);
                          e.target.value = '';
                        }
                      }}
                    />
                  </label>
                )}
              </div>

              {!recordId ? (
                <p className="text-[11px] text-[var(--craft-text-muted)] italic">
                  Save draft record first to upload attachments.
                </p>
              ) : attachments && attachments.length > 0 ? (
                <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                  {attachments.map((att) => (
                    <div
                      key={att.id}
                      className="flex items-center justify-between gap-2 p-2 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)] text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="w-3.5 h-3.5 text-[var(--craft-text-muted)] shrink-0" />
                        <div className="min-w-0">
                          <div
                            className="text-[var(--craft-text-primary)] font-medium truncate text-[11px]"
                            title={att.name}
                          >
                            {att.name}
                          </div>
                          <div className="text-[9.5px] font-mono text-[var(--craft-text-muted)]">
                            {att.fileSize
                              ? `${Math.round(att.fileSize / 1024)} KB`
                              : 'file'}{' '}
                            · {att.mimetype}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {onDownloadAttachment && (
                          <button
                            type="button"
                            title="Download attachment"
                            aria-label={`Download ${att.name}`}
                            onClick={() =>
                              onDownloadAttachment(att.id, att.name)
                            }
                            className="p-1 text-[var(--craft-text-muted)] hover:text-[var(--craft-accent-telemetry)] transition-colors"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {permissions.unlink && onDeleteAttachment && (
                          <button
                            type="button"
                            title="Delete attachment"
                            aria-label={`Delete ${att.name}`}
                            onClick={() => onDeleteAttachment(att.id)}
                            className="p-1 text-[var(--craft-text-muted)] hover:text-[var(--craft-accent-critical)] transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-[var(--craft-text-muted)] italic">
                  No attachments uploaded yet.
                </p>
              )}
            </div>
          )}

          {dockTab === 'relations' && (
            <div className="rounded-lg border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)] p-3.5 space-y-3">
              <div className="flex items-center gap-2">
                <Layers className="w-3.5 h-3.5 text-[var(--craft-accent-telemetry)]" />
                <span className="font-[var(--craft-font-display)] font-bold text-xs uppercase tracking-wider text-[var(--craft-text-primary)]">
                  Linked Entities &amp; Counters
                </span>
              </div>

              {relationsCount === 0 ? (
                <p className="text-[11px] text-[var(--craft-text-muted)] italic">
                  No linked records or smart buttons resolved for this entity.
                </p>
              ) : (
                <div className="space-y-2">
                  {smartButtons?.map((btn) => (
                    <button
                      key={btn.id}
                      type="button"
                      onClick={() => onNavigateSmartButton?.(btn)}
                      className="w-full flex items-center justify-between gap-2 p-2.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)] hover:border-[color:var(--craft-accent-telemetry)] text-left transition-colors"
                    >
                      <div>
                        <div className="text-xs font-semibold text-[var(--craft-text-primary)]">
                          {btn.label}
                        </div>
                        <div className="text-[10px] font-mono text-[var(--craft-text-muted)]">
                          {btn.targetModel}
                        </div>
                      </div>
                      <span className="font-mono text-xs font-bold text-[var(--craft-accent-primary)] tabular-nums">
                        {btn.count}
                      </span>
                    </button>
                  ))}

                  {many2oneLinks.map(({ field, targetId, label }) => (
                    <div
                      key={field.name}
                      className="flex items-center justify-between gap-2 p-2.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)]"
                    >
                      <div className="min-w-0">
                        <div className="text-[10px] font-mono text-[var(--craft-text-muted)]">
                          {field.label} ({field.relation})
                        </div>
                        <div className="text-xs font-semibold text-[var(--craft-text-primary)] truncate">
                          {label}
                        </div>
                      </div>
                      {onOpenRelation && field.relation && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenRelation(field.relation!, targetId)
                          }
                          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[color:var(--craft-accent-telemetry)]/50 text-[11px] font-semibold text-[var(--craft-accent-telemetry)] hover:text-[var(--craft-accent-primary)] shrink-0"
                        >
                          <span>Open</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
