import React, { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  FileCheck2,
  Link2,
  Loader2,
  MessageSquare,
  Paperclip,
  Pause,
  Play,
  Send,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import type {
  ActionMetadata,
  AgentExecutionResultDto,
  AgentProposedActionDto,
  AiAgentDto,
  FieldMetadata,
  InspectorTarget,
  ModelMetadata,
  RecordDetailResponse,
} from '@craft/contract';
import {
  AgentCompanionAvatar,
  type AgentPresenceMode,
  AiDisclosureBadge,
} from '@craft/ui';
import { GRADE_STYLE } from '../components/corpus/corpusStyles';

function formatInspectorFieldValue(
  field: FieldMetadata,
  value: unknown,
  detail: RecordDetailResponse | null,
): string {
  if (value === undefined || value === null || value === '') return '—';
  if (field.type === 'currency' || field.type === 'monetary') {
    const num = Number(value);
    return Number.isFinite(num) ? `$${num.toLocaleString('en-US')}` : String(value);
  }
  if (field.type === 'percentage') return `${value}%`;
  if (field.type === 'boolean') return value ? 'Yes' : 'No';
  if (field.type === 'many2one') {
    const key = String(value);
    const match = (detail?.relations[field.name] ?? []).find((o) => o.id === key);
    return match?.label ?? key;
  }
  if (field.type === 'many2many' && Array.isArray(value)) {
    return value.map(String).join(', ');
  }
  return String(value);
}

const AGENT_PRESET_PROMPTS: Record<string, string> = {
  Finance:
    'Audit pending invoices and recommend a treasury settlement plan aligned with Mizan & Kitabah.',
  Engineering:
    'Review active release pipelines and verify quality gate readiness before deployment.',
  Operations:
    'Propose a rebalancing plan for high-load compute clusters and active hardware procurement.',
  Sales:
    'Prioritize enterprise pipeline opportunities with ethical contract verification controls.',
  'Executive Office':
    'Synthesize an executive risk & cashflow briefing from current Financial OS KPIs.',
};

export interface InspectorContentProps {
  target: InspectorTarget | null;
  agents: AiAgentDto[];
  models?: Record<string, ModelMetadata>;
  activeWorkspaceLabel?: string;
  onSelectAgent: (agentId: string) => void;
  onTogglePause: (agentId: string) => void;
  onDispatchTask: (agentId: string, task: string) => Promise<void>;
  onRunLiveAi: (
    agentId: string,
    objective: string,
  ) => Promise<AgentExecutionResultDto>;
  onApplyProposal: (
    agentId: string,
    proposal: AgentProposedActionDto,
  ) => Promise<{ model: string; recordId?: string }>;
  onLoadRecordDetail?: (
    model: string,
    recordId: string,
  ) => Promise<RecordDetailResponse>;
  onRunRecordAction?: (
    model: string,
    actionName: string,
    recordId: string,
  ) => Promise<void>;
  onInspectRecord?: (model: string, recordId: string) => void;
  onOpenLinkedRecord: (model: string, recordId: string) => void;
  onAdvanceWorkflow?: (workflowId: string) => void;
  onOpenAudit: () => void;
  onClose: () => void;
  presenceMode?: AgentPresenceMode;
}

export const InspectorContent: React.FC<InspectorContentProps> = ({
  target,
  agents,
  models = {},
  activeWorkspaceLabel,
  onSelectAgent,
  onTogglePause,
  onDispatchTask,
  onRunLiveAi,
  onApplyProposal,
  onLoadRecordDetail,
  onRunRecordAction,
  onInspectRecord,
  onOpenLinkedRecord,
  onAdvanceWorkflow,
  onOpenAudit,
  onClose,
  presenceMode,
}) => {
  const activeAgent =
    target?.kind === 'agent'
      ? agents.find((a) => a.id === target.agentId) ?? agents[0] ?? null
      : null;

  const [taskInput, setTaskInput] = useState('');
  const [error, setError] = useState('');
  const [runningAi, setRunningAi] = useState(false);
  const [aiResult, setAiResult] = useState<AgentExecutionResultDto | null>(null);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [appliedMap, setAppliedMap] = useState<
    Record<string, { model: string; recordId?: string }>
  >({});

  const [recordDetail, setRecordDetail] = useState<RecordDetailResponse | null>(
    null,
  );
  const [recordLoading, setRecordLoading] = useState(false);
  const [recordError, setRecordError] = useState('');
  const [recordBusyAction, setRecordBusyAction] = useState<string | null>(null);

  useEffect(() => {
    setError('');
    setAiResult(null);
    setApplyingId(null);
    setAppliedMap({});
    if (activeAgent) {
      setTaskInput(
        AGENT_PRESET_PROMPTS[activeAgent.department] ??
          `Prepare a corpus-grounded operational plan for ${activeAgent.department}.`,
      );
    }
  }, [activeAgent?.id]);

  useEffect(() => {
    if (target?.kind !== 'record' || !onLoadRecordDetail) {
      setRecordDetail(null);
      setRecordError('');
      setRecordLoading(false);
      return;
    }
    let cancelled = false;
    setRecordLoading(true);
    setRecordError('');
    onLoadRecordDetail(target.model, target.recordId)
      .then((res) => {
        if (!cancelled) setRecordDetail(res);
      })
      .catch((err) => {
        if (!cancelled) {
          setRecordError(
            err instanceof Error
              ? err.message
              : 'Unable to load record details.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setRecordLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [
    target?.kind === 'record' ? target.model : '',
    target?.kind === 'record' ? target.recordId : '',
    onLoadRecordDetail,
  ]);

  if (!target) return null;

  if (target.kind === 'record') {
    const meta = models[target.model];
    const rec = recordDetail?.record ?? null;
    const summaryFields = (meta?.fields ?? []).filter(
      (f) => f.type !== 'one2many' && f.showInList !== false,
    );
    const titleField = summaryFields[0];
    const displayTitle =
      rec && titleField
        ? formatInspectorFieldValue(titleField, rec[titleField.name], recordDetail)
        : target.recordId;
    const relationFields = (meta?.fields ?? []).filter(
      (f) => f.type === 'many2one' && f.relation && rec?.[f.name],
    );
    const rowActions = (meta?.actions ?? []).filter(
      (a: ActionMetadata) => a.scope === 'row' && !a.promptField,
    );
    const canWrite = recordDetail?.permissions.write ?? true;

    const handleTriggerRecordAction = async (act: ActionMetadata) => {
      if (!onRunRecordAction) return;
      setRecordBusyAction(act.name);
      setRecordError('');
      try {
        await onRunRecordAction(target.model, act.name, target.recordId);
        if (onLoadRecordDetail) {
          const refreshed = await onLoadRecordDetail(target.model, target.recordId);
          setRecordDetail(refreshed);
        }
      } catch (err) {
        setRecordError(
          err instanceof Error ? err.message : 'Unable to execute record action.',
        );
      } finally {
        setRecordBusyAction(null);
      }
    };

    return (
      <div className="space-y-3 text-xs">
        <div className="p-3 rounded-lg border border-[color:var(--craft-border-default)] bg-[var(--craft-surface-elevated)] space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--craft-accent-telemetry)]">
              {meta?.singularTitle ?? target.model}
            </span>
            {rec?.status != null && (
              <span className="px-2 py-0.5 rounded bg-[var(--craft-surface-base)] border border-[color:var(--craft-border-subtle)] font-mono text-[10px] font-semibold text-[var(--craft-accent-primary)]">
                {String(rec.status)}
              </span>
            )}
          </div>
          <div className="font-[var(--craft-font-display)] font-bold text-sm text-[var(--craft-text-primary)] truncate">
            {displayTitle}
          </div>
          <div className="font-mono text-[10px] text-[var(--craft-text-muted)] truncate">
            {target.model} · {target.recordId}
          </div>
        </div>

        {recordError && (
          <div
            role="alert"
            className="p-2.5 rounded border border-[color:var(--craft-accent-critical)]/50 bg-[var(--craft-surface-elevated)] text-xs text-[var(--craft-accent-critical)]"
          >
            {recordError}
          </div>
        )}

        {recordLoading && !recordDetail ? (
          <div className="space-y-2 py-2">
            <div className="h-10 rounded bg-[var(--craft-surface-elevated)] animate-pulse" />
            <div className="h-16 rounded bg-[var(--craft-surface-elevated)] animate-pulse" />
          </div>
        ) : (
          <>
            {rec && summaryFields.length > 0 && (
              <div className="p-3 rounded-lg border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-elevated)] space-y-2">
                <div className="font-mono text-[10px] uppercase text-[var(--craft-text-muted)]">
                  Summary Properties
                </div>
                <dl className="space-y-1.5">
                  {summaryFields.slice(0, 6).map((field) => (
                    <div
                      key={field.name}
                      className="flex items-center justify-between gap-3 text-[11px]"
                    >
                      <dt className="text-[var(--craft-text-secondary)] shrink-0">
                        {field.label}
                      </dt>
                      <dd className="font-mono text-[var(--craft-text-primary)] text-right truncate tabular-nums">
                        {formatInspectorFieldValue(
                          field,
                          rec[field.name],
                          recordDetail,
                        )}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {(relationFields.length > 0 ||
              (recordDetail?.smartButtons?.length ?? 0) > 0) && (
              <div className="p-3 rounded-lg border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-elevated)] space-y-2">
                <div className="font-mono text-[10px] uppercase text-[var(--craft-text-muted)] flex items-center gap-1.5">
                  <Link2 className="w-3 h-3 text-[var(--craft-accent-telemetry)]" />
                  <span>Linked Relationships</span>
                </div>
                <div className="space-y-1.5">
                  {relationFields.map((rf) => {
                    const relId = String(rec![rf.name]);
                    const label = formatInspectorFieldValue(
                      rf,
                      relId,
                      recordDetail,
                    );
                    return (
                      <button
                        key={rf.name}
                        type="button"
                        onClick={() => {
                          if (onInspectRecord && rf.relation) {
                            onInspectRecord(rf.relation, relId);
                          } else if (rf.relation) {
                            onOpenLinkedRecord(rf.relation, relId);
                            onClose();
                          }
                        }}
                        className="w-full px-2.5 py-1.5 rounded border border-[color:var(--craft-border-subtle)] hover:border-[color:var(--craft-accent-telemetry)] bg-[var(--craft-surface-base)] flex items-center justify-between gap-2 text-left transition-colors"
                      >
                        <span className="text-[11px] text-[var(--craft-text-secondary)]">
                          {rf.label}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--craft-accent-telemetry)] truncate">
                          <span className="truncate">{label}</span>
                          <ArrowUpRight className="w-3 h-3 shrink-0" />
                        </span>
                      </button>
                    );
                  })}
                  {recordDetail?.smartButtons?.map((btn) => (
                    <button
                      key={btn.id}
                      type="button"
                      onClick={() => {
                        onOpenLinkedRecord(btn.targetModel, '');
                        onClose();
                      }}
                      className="w-full px-2.5 py-1.5 rounded border border-[color:var(--craft-border-subtle)] hover:border-[color:var(--craft-accent-primary)] bg-[var(--craft-surface-base)] flex items-center justify-between gap-2 text-left transition-colors"
                    >
                      <span className="text-[11px] text-[var(--craft-text-secondary)]">
                        {btn.label}
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-[var(--craft-accent-primary)] tabular-nums">
                        {btn.count} records →
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {recordDetail && (
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-elevated)] flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 text-[11px] text-[var(--craft-text-secondary)]">
                    <MessageSquare className="w-3 h-3 text-[var(--craft-accent-telemetry)]" />
                    <span>Chatter</span>
                  </span>
                  <span className="font-mono text-xs font-bold text-[var(--craft-text-primary)] tabular-nums">
                    {recordDetail.chatter.messages.length}
                  </span>
                </div>
                <div className="p-2.5 rounded border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-elevated)] flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 text-[11px] text-[var(--craft-text-secondary)]">
                    <Paperclip className="w-3 h-3 text-[var(--craft-accent-telemetry)]" />
                    <span>Files</span>
                  </span>
                  <span className="font-mono text-xs font-bold text-[var(--craft-text-primary)] tabular-nums">
                    {recordDetail.attachments?.length ?? 0}
                  </span>
                </div>
              </div>
            )}

            {rowActions.length > 0 && onRunRecordAction && (
              <div className="space-y-1.5 pt-1">
                <div className="font-mono text-[10px] uppercase text-[var(--craft-text-muted)]">
                  Authorized Actions
                </div>
                <div className="flex flex-wrap gap-2">
                  {rowActions.map((act) => (
                    <button
                      key={act.name}
                      type="button"
                      disabled={!canWrite || recordBusyAction === act.name}
                      onClick={() => void handleTriggerRecordAction(act)}
                      className="flex-1 py-1.5 px-3 rounded border border-[color:var(--craft-accent-telemetry)]/55 bg-[var(--craft-surface-elevated)] hover:border-[color:var(--craft-accent-primary)] disabled:opacity-45 text-[var(--craft-accent-telemetry)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      {recordBusyAction === act.name ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Zap className="w-3 h-3" />
                      )}
                      <span>{act.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        <button
          type="button"
          onClick={() => {
            onOpenLinkedRecord(target.model, target.recordId);
            onClose();
          }}
          className="w-full py-2 px-3 chamfer-sm bg-[var(--craft-accent-primary)] hover:bg-[var(--craft-accent-primary-hover)] text-[var(--craft-text-inverse)] text-xs font-bold inline-flex items-center justify-center gap-1.5"
        >
          <span>Open Full Form in Workbench</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  if (target.kind === 'node') {
    const payload = target.payload ?? {};
    const title = typeof payload.title === 'string' ? payload.title : target.nodeId;
    const category = typeof payload.category === 'string' ? payload.category : `${target.lens} node`;
    const subtitle = typeof payload.subtitle === 'string' ? payload.subtitle : '';
    const metric = typeof payload.metric === 'string' ? payload.metric : '';
    const model = typeof payload.model === 'string' ? payload.model : '';
    const recordId = typeof payload.recordId === 'string' ? payload.recordId : '';
    const agentId = typeof payload.agentId === 'string' ? payload.agentId : '';
    const controls = Array.isArray(payload.controls)
      ? payload.controls.map((c) => String(c))
      : [];

    return (
      <div className="space-y-3 text-xs">
        <div className="p-3 rounded-lg border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-elevated)] space-y-1.5">
          <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--craft-accent-telemetry)]">
            {category}
          </div>
          <div className="font-[var(--craft-font-display)] font-bold text-sm text-[var(--craft-text-primary)]">
            {title}
          </div>
          {subtitle && (
            <p className="text-[11px] text-[var(--craft-text-secondary)] leading-relaxed">
              {subtitle}
            </p>
          )}
          {metric && (
            <div className="font-mono text-[11px] font-semibold text-[var(--craft-accent-primary)] pt-1">
              {metric}
            </div>
          )}
        </div>

        {controls.length > 0 && (
          <div className="p-3 rounded-lg border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-elevated)] space-y-1.5">
            <div className="font-mono text-[10px] uppercase text-[var(--craft-text-muted)]">
              Enforceable Controls
            </div>
            <ul className="space-y-1 text-[11px] text-[var(--craft-text-secondary)]">
              {controls.map((ctrl) => (
                <li key={ctrl} className="flex items-start gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[var(--craft-accent-positive)] shrink-0 mt-0.5" />
                  <span>{ctrl}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="space-y-2">
          {model === 'workflow.pipeline' && recordId && onAdvanceWorkflow && (
            <button
              type="button"
              onClick={() => onAdvanceWorkflow(recordId)}
              className="w-full py-2 px-3 chamfer-sm bg-[var(--craft-accent-primary)] hover:bg-[var(--craft-accent-primary-hover)] text-[var(--craft-text-inverse)] text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Advance Pipeline Step</span>
            </button>
          )}

          {agentId && (
            <button
              type="button"
              onClick={() => onSelectAgent(agentId)}
              className="w-full py-2 px-3 chamfer-sm bg-[var(--craft-accent-telemetry)] text-[var(--craft-text-inverse)] text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Inspect Co-Pilot Agent</span>
            </button>
          )}

          {model && (
            <button
              type="button"
              onClick={() => {
                onOpenLinkedRecord(model, recordId);
                onClose();
              }}
              className="w-full py-2 px-3 rounded border border-[color:var(--craft-border-default)] hover:border-[color:var(--craft-accent-telemetry)] bg-[var(--craft-surface-elevated)] text-xs font-semibold text-[var(--craft-text-primary)] inline-flex items-center justify-center gap-1.5"
            >
              <span>Open {model} in Workbench</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    );
  }

  if (!activeAgent) {
    return (
      <div className="text-xs text-[var(--craft-text-muted)]">
        No agents available in this organization.
      </div>
    );
  }

  const handleRunLiveAi = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = taskInput.trim();
    if (trimmed.length < 5) {
      setError('Enter an objective (at least 5 characters) for the live AI agent.');
      return;
    }
    setRunningAi(true);
    setError('');
    setAppliedMap({});
    try {
      const res = await onRunLiveAi(activeAgent.id, trimmed);
      setAiResult(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to execute live AI agent.',
      );
    } finally {
      setRunningAi(false);
    }
  };

  const handleApplyProposal = async (proposal: AgentProposedActionDto) => {
    setApplyingId(proposal.id);
    setError('');
    try {
      const res = await onApplyProposal(activeAgent.id, proposal);
      setAppliedMap((prev) => ({
        ...prev,
        [proposal.id]: { model: res.model, recordId: res.recordId },
      }));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Proposed ORM action blocked or failed.',
      );
    } finally {
      setApplyingId(null);
    }
  };

  const handleQuickDispatch = async () => {
    const trimmed = taskInput.trim();
    if (!trimmed) {
      setError('Enter a task directive for this agent.');
      return;
    }
    setError('');
    try {
      await onDispatchTask(activeAgent.id, trimmed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Task blocked or failed.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Zone 2 Approved Character Presence: Active Co-Pilot Steward */}
      <div className="p-3 rounded-lg border border-[color:var(--craft-border-default)] bg-[var(--craft-surface-elevated)] flex items-center gap-3">
        <AgentCompanionAvatar
          name={activeAgent.name}
          mode={presenceMode}
          state={
            runningAi
              ? 'thinking'
              : aiResult
                ? 'verified'
                : activeAgent.status === 'Active'
                  ? 'working'
                  : 'idle'
          }
          size="md"
          accent={activeAgent.isLead ? 'primary' : 'telemetry'}
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-[var(--craft-font-display)] font-bold text-xs text-[var(--craft-text-primary)] truncate">
              {activeAgent.name}
            </span>
            <AiDisclosureBadge compact />
          </div>
          <div className="font-mono text-[10px] text-[var(--craft-text-muted)] truncate mt-0.5">
            {activeAgent.department} · {activeAgent.role}
          </div>
        </div>
      </div>

      {/* Switch Agent Selector */}
      <div className="space-y-1">
        <label
          htmlFor="inspector-agent-select"
          className="block text-[11px] font-mono uppercase tracking-wider text-[var(--craft-text-muted)]"
        >
          Active Co-Pilot Agent
          {activeWorkspaceLabel ? ` · ${activeWorkspaceLabel}` : ''}
        </label>
        <select
          id="inspector-agent-select"
          value={activeAgent.id}
          onChange={(e) => onSelectAgent(e.target.value)}
          className="w-full px-2.5 py-1.5 rounded border border-[color:var(--craft-border-default)] bg-[var(--craft-surface-elevated)] text-xs text-[var(--craft-text-primary)] focus:outline-none focus:border-[color:var(--craft-accent-telemetry)]"
        >
          {agents.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name} — {a.department}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="p-2.5 rounded border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-elevated)]">
          <div className="text-[11px] text-[var(--craft-text-muted)]">Status</div>
          <div className="font-[var(--craft-font-display)] font-bold text-sm text-[var(--craft-accent-primary)] mt-0.5">
            {activeAgent.status}
          </div>
        </div>
        <div className="p-2.5 rounded border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-elevated)]">
          <div className="text-[11px] text-[var(--craft-text-muted)]">
            Tasks Completed
          </div>
          <div className="font-[var(--craft-font-display)] font-bold text-sm text-[var(--craft-text-primary)] mt-0.5 tabular-nums">
            {activeAgent.tasksCompleted}
          </div>
        </div>
      </div>

      <div className="p-2.5 rounded border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-elevated)]">
        <div className="text-[11px] text-[var(--craft-text-muted)] mb-1">
          Current Task
        </div>
        <div className="text-xs text-[var(--craft-text-primary)] leading-relaxed">
          {activeAgent.currentTask}
        </div>
      </div>

      <button
        type="button"
        onClick={() => onTogglePause(activeAgent.id)}
        className="w-full py-2 px-3 rounded border border-[color:var(--craft-border-default)] hover:border-[color:var(--craft-accent-telemetry)] bg-[var(--craft-surface-elevated)] text-xs font-semibold text-[var(--craft-text-primary)] flex items-center justify-center gap-2 transition-colors"
      >
        {activeAgent.status === 'Paused' ? (
          <>
            <Play className="w-3.5 h-3.5 text-[var(--craft-accent-primary)]" />
            <span>Resume Autonomous Execution</span>
          </>
        ) : (
          <>
            <Pause className="w-3.5 h-3.5 text-[var(--craft-accent-warning)]" />
            <span>Pause Agent</span>
          </>
        )}
      </button>

      <form
        onSubmit={handleRunLiveAi}
        className="space-y-2.5 pt-3 border-t border-[color:var(--craft-border-subtle)]"
      >
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="inspector-task-input"
            className="font-[var(--craft-font-display)] font-bold text-xs text-[var(--craft-text-primary)]"
          >
            Live AI Brief (Corpus Gated)
          </label>
          <span className="font-mono text-[10px] text-[var(--craft-accent-telemetry)]">
            gemini-4-hydrogen
          </span>
        </div>

        {error && (
          <div
            role="alert"
            className="p-2 rounded border border-[color:var(--craft-accent-critical)]/50 bg-[var(--craft-surface-elevated)] text-xs text-[var(--craft-accent-critical)]"
          >
            {error}
          </div>
        )}

        <textarea
          id="inspector-task-input"
          rows={3}
          value={taskInput}
          onChange={(e) => setTaskInput(e.target.value)}
          placeholder={`Give ${activeAgent.name} an operational objective...`}
          className="w-full p-2.5 rounded border border-[color:var(--craft-border-default)] bg-[var(--craft-surface-elevated)] text-xs text-[var(--craft-text-primary)] placeholder:text-[var(--craft-text-muted)] focus:outline-none focus:border-[color:var(--craft-accent-telemetry)]"
        />

        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={runningAi}
            className="flex-1 py-2 px-3 chamfer-sm bg-[var(--craft-accent-primary)] hover:bg-[var(--craft-accent-primary-hover)] disabled:opacity-60 text-[var(--craft-text-inverse)] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
          >
            {runningAi ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>{runningAi ? 'Running Brief...' : 'Run Live AI Brief'}</span>
          </button>
          <button
            type="button"
            disabled={runningAi}
            onClick={handleQuickDispatch}
            className="py-2 px-3 rounded border border-[color:var(--craft-border-default)] bg-[var(--craft-surface-elevated)] hover:bg-[var(--craft-surface-interactive)] text-xs font-semibold text-[var(--craft-text-primary)] flex items-center justify-center gap-1.5 transition-colors"
          >
            <Send className="w-3 h-3" />
            <span>Queue</span>
          </button>
        </div>
      </form>

      {aiResult && (
        <div className="p-3 rounded-lg border border-[color:var(--craft-accent-telemetry)]/45 bg-[var(--craft-surface-elevated)] space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[color:var(--craft-border-subtle)]">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[var(--craft-accent-positive)]" />
              <span className="font-mono text-[11px] font-bold text-[var(--craft-accent-positive)]">
                {aiResult.verdict}
              </span>
            </div>
            <span
              className={`px-2 py-0.5 rounded border font-mono text-[10px] font-bold tabular-nums ${GRADE_STYLE[aiResult.grade]}`}
            >
              {aiResult.corpusScore.toFixed(1)} · {aiResult.grade}
            </span>
          </div>

          <p className="text-xs text-[var(--craft-text-primary)] leading-relaxed">
            {aiResult.summary}
          </p>

          {aiResult.proposedActions && aiResult.proposedActions.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-[color:var(--craft-border-subtle)]">
              <div className="font-mono text-[10px] uppercase text-[var(--craft-accent-primary)]">
                Proposed ORM Actions
              </div>
              {aiResult.proposedActions.map((prop) => {
                const applied = appliedMap[prop.id];
                const isBlocked = prop.verdict === 'BLOCKED';
                const isApplying = applyingId === prop.id;
                return (
                  <div
                    key={prop.id}
                    className="p-2.5 rounded border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)] space-y-2"
                  >
                    <div className="text-xs font-semibold text-[var(--craft-text-primary)]">
                      {prop.title}
                    </div>
                    <div className="font-mono text-[10px] text-[var(--craft-accent-telemetry)]">
                      {prop.operation} · {prop.model}
                    </div>
                    {applied ? (
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--craft-accent-positive)]">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Applied</span>
                        </span>
                        {applied.recordId && (
                          <button
                            type="button"
                            onClick={() => {
                              onOpenLinkedRecord(applied.model, applied.recordId!);
                              onClose();
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[color:var(--craft-accent-telemetry)]/50 text-[11px] font-semibold text-[var(--craft-accent-telemetry)]"
                          >
                            <span>Open Record</span>
                            <ArrowUpRight className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={isBlocked || isApplying}
                        onClick={() => void handleApplyProposal(prop)}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded chamfer-sm bg-[var(--craft-accent-primary)] hover:bg-[var(--craft-accent-primary-hover)] disabled:opacity-45 text-[var(--craft-text-inverse)] text-[11px] font-bold"
                      >
                        {isApplying ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Zap className="w-3 h-3" />
                        )}
                        <span>
                          {isBlocked
                            ? 'Blocked by Corpus Gate'
                            : isApplying
                            ? 'Applying...'
                            : 'Approve & Apply'}
                        </span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              onOpenAudit();
              onClose();
            }}
            className="w-full py-1.5 px-3 rounded border border-[color:var(--craft-border-subtle)] hover:border-[color:var(--craft-accent-telemetry)] bg-[var(--craft-surface-base)] text-xs font-medium text-[var(--craft-accent-telemetry)] flex items-center justify-center gap-1.5"
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>Inspect Entry in Observatory Audit</span>
          </button>
        </div>
      )}
    </div>
  );
};
