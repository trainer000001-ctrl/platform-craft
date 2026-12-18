import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  CheckCircle2,
  Download,
  FileDiff,
  FileJson,
  FileSpreadsheet,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { DecisionAuditDto, FieldAuditLogDto } from '@craft/contract';
import { apiClient } from '../lib/apiClient';
import { GRADE_STYLE } from './corpus/corpusStyles';

interface AuditTrailViewProps {
  onBack: () => void;
}

const VERDICT_STYLE: Record<DecisionAuditDto['verdict'], string> = {
  APPROVED:
    'bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-positive)] border-[color:var(--craft-accent-positive)]/45',
  REVIEW_REQUIRED:
    'bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-warning)] border-[color:var(--craft-accent-warning)]/45',
  BLOCKED:
    'bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-critical)] border-[color:var(--craft-accent-critical)]/45',
};

export const AuditTrailView: React.FC<AuditTrailViewProps> = ({ onBack }) => {
  const [activeTab, setActiveTab] = useState<'decisions' | 'fields'>(
    'decisions',
  );
  const [records, setRecords] = useState<DecisionAuditDto[]>([]);
  const [fieldLogs, setFieldLogs] = useState<FieldAuditLogDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [source, setSource] = useState('all');
  const [verdict, setVerdict] = useState('all');
  const [methodFilter, setMethodFilter] = useState('all');

  const decisionsScrollRef = useRef<HTMLDivElement>(null);
  const fieldsScrollRef = useRef<HTMLDivElement>(null);

  const decisionsVirtualizer = useVirtualizer({
    count: records.length,
    getScrollElement: () => decisionsScrollRef.current,
    estimateSize: () => 136,
    overscan: 6,
    initialRect: { width: 960, height: 520 },
    useFlushSync: false,
  });

  const fieldsVirtualizer = useVirtualizer({
    count: fieldLogs.length,
    getScrollElement: () => fieldsScrollRef.current,
    estimateSize: () => 112,
    overscan: 6,
    initialRect: { width: 960, height: 520 },
    useFlushSync: false,
  });

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [decisions, fields] = await Promise.all([
        apiClient.listDecisionAudits({ q: query, source, verdict }),
        apiClient.listFieldAudits({ q: query, method: methodFilter }),
      ]);
      setRecords(decisions);
      setFieldLogs(fields);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load audit ledger.',
      );
    } finally {
      setLoading(false);
    }
  }, [query, source, verdict, methodFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchRecords();
    }, 120);
    return () => clearTimeout(timer);
  }, [fetchRecords]);

  const approvedCount = records.filter((r) => r.verdict === 'APPROVED').length;
  const blockedCount = records.filter((r) => r.verdict === 'BLOCKED').length;
  const aiRunsCount = records.filter((r) => Boolean(r.aiModel)).length;

  const handleExport = async (format: 'csv' | 'json') => {
    if (activeTab === 'decisions') {
      await apiClient.downloadDecisionAuditExport(format, {
        q: query,
        source,
        verdict,
      });
    } else {
      await apiClient.downloadFieldAuditExport(format, {
        q: query,
        method: methodFilter,
      });
    }
  };

  return (
    <section
      aria-label="Audit Trail Ledger"
      className="rounded-lg border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)] p-4 lg:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[color:var(--craft-border-subtle)]">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[var(--craft-text-muted)] hover:text-[var(--craft-accent-primary)] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Command Deck</span>
          </button>
          <h2 className="font-[var(--craft-font-display)] font-bold text-xl text-[var(--craft-text-primary)]">
            Kitabah Audit Trail &amp; Field Change Log
          </h2>
          <p className="text-xs text-[var(--craft-text-secondary)]">
            Immutable MikroORM audit ledger covering Corpus-gated decisions and
            Odoo-parity old → new field value diffs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleExport('csv')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[var(--craft-surface-elevated)] hover:bg-[var(--craft-surface-interactive)] border border-[color:var(--craft-border-default)] hover:border-[color:var(--craft-accent-telemetry)] text-xs font-semibold text-[var(--craft-accent-telemetry)] transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => void handleExport('json')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 chamfer-sm bg-[var(--craft-accent-primary)] hover:bg-[var(--craft-accent-primary-hover)] text-[var(--craft-text-inverse)] text-xs font-bold transition-colors"
          >
            <FileJson className="w-3.5 h-3.5" />
            <span>Export JSON</span>
            <Download className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Tab Bar */}
      <div
        role="tablist"
        aria-label="Audit trail views"
        className="flex flex-wrap items-center gap-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'decisions'}
          onClick={() => setActiveTab('decisions')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold border transition-colors ${
            activeTab === 'decisions'
              ? 'bg-[var(--craft-accent-primary)] text-[var(--craft-text-inverse)] border-[color:var(--craft-accent-primary)]'
              : 'bg-[var(--craft-surface-elevated)] text-[var(--craft-text-secondary)] border-[color:var(--craft-border-subtle)] hover:text-[var(--craft-text-primary)]'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Corpus Decisions ({records.length})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'fields'}
          onClick={() => setActiveTab('fields')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold border transition-colors ${
            activeTab === 'fields'
              ? 'bg-[var(--craft-accent-telemetry)] text-[var(--craft-text-inverse)] border-[color:var(--craft-accent-telemetry)]'
              : 'bg-[var(--craft-surface-elevated)] text-[var(--craft-text-secondary)] border-[color:var(--craft-border-subtle)] hover:text-[var(--craft-text-primary)]'
          }`}
        >
          <FileDiff className="w-3.5 h-3.5" />
          <span>Field Change Log ({fieldLogs.length})</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="p-3 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)]">
          <div className="text-[10px] font-mono uppercase text-[var(--craft-text-muted)]">
            Audited Decisions
          </div>
          <div className="mt-1 font-[var(--craft-font-display)] text-xl font-bold text-[var(--craft-text-primary)] tabular-nums">
            {records.length}
          </div>
        </div>
        <div className="p-3 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)]">
          <div className="text-[10px] font-mono uppercase text-[var(--craft-text-muted)]">
            Corpus Approved
          </div>
          <div className="mt-1 font-[var(--craft-font-display)] text-xl font-bold text-[var(--craft-accent-positive)] tabular-nums">
            {approvedCount}
          </div>
        </div>
        <div className="p-3 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)]">
          <div className="text-[10px] font-mono uppercase text-[var(--craft-text-muted)]">
            Guardrail Blocked
          </div>
          <div className="mt-1 font-[var(--craft-font-display)] text-xl font-bold text-[var(--craft-accent-critical)] tabular-nums">
            {blockedCount}
          </div>
        </div>
        <div className="p-3 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)]">
          <div className="text-[10px] font-mono uppercase text-[var(--craft-text-muted)]">
            {activeTab === 'fields' ? 'Field Mutations' : 'Live Gemini Runs'}
          </div>
          <div className="mt-1 font-[var(--craft-font-display)] text-xl font-bold text-[var(--craft-accent-telemetry)] tabular-nums">
            {activeTab === 'fields' ? fieldLogs.length : aiRunsCount}
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-[var(--craft-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              activeTab === 'decisions'
                ? 'Search actor, action, verse ID (e.g. QUR-002-282), or rationale...'
                : 'Search model, record name, field label, or old/new value...'
            }
            aria-label="Filter audit records"
            className="w-full pl-8 pr-3 py-1.5 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)] placeholder:text-[var(--craft-text-muted)] focus:outline-none focus:border-[color:var(--craft-accent-telemetry)]"
          />
        </div>

        {activeTab === 'decisions' ? (
          <>
            <select
              aria-label="Filter by decision source"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              className="px-2.5 py-1.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)]"
            >
              <option value="all">All Sources</option>
              <option value="agent">AI Agents</option>
              <option value="finance">Financial OS</option>
              <option value="workflow">Workflow OS</option>
              <option value="governance">Governance</option>
            </select>

            <select
              aria-label="Filter by corpus verdict"
              value={verdict}
              onChange={(e) => setVerdict(e.target.value)}
              className="px-2.5 py-1.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)]"
            >
              <option value="all">All Verdicts</option>
              <option value="APPROVED">Approved</option>
              <option value="REVIEW_REQUIRED">Review Required</option>
              <option value="BLOCKED">Blocked</option>
            </select>
          </>
        ) : (
          <select
            aria-label="Filter by ORM mutation method"
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)]"
          >
            <option value="all">All Methods</option>
            <option value="create">Create</option>
            <option value="write">Write</option>
            <option value="action">Action</option>
            <option value="archive">Archive</option>
            <option value="unlink">Unlink</option>
          </select>
        )}

        <button
          type="button"
          onClick={() => void fetchRecords()}
          aria-label="Refresh audit trail"
          className="p-1.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-default)] text-[var(--craft-text-secondary)] hover:text-[var(--craft-text-primary)]"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
          />
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-accent-critical)]/50 text-xs text-[var(--craft-accent-critical)]"
        >
          {error}
        </div>
      )}

      {activeTab === 'fields' ? (
        fieldLogs.length === 0 ? (
          <div className="py-12 text-center text-xs text-[var(--craft-text-muted)]">
            No field change diffs match your filter.
          </div>
        ) : (
          <div
            ref={fieldsScrollRef}
            data-testid="virtualized-field-logs"
            className="h-[520px] overflow-y-auto pr-1 rounded border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-canvas)] p-2.5"
          >
            <div
              style={{
                height: `${fieldsVirtualizer.getTotalSize()}px`,
                width: '100%',
                position: 'relative',
              }}
            >
              {fieldsVirtualizer.getVirtualItems().map((virtualRow) => {
                const log = fieldLogs[virtualRow.index];
                if (!log) return null;
                return (
                  <div
                    key={log.id}
                    data-index={virtualRow.index}
                    ref={fieldsVirtualizer.measureElement}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      transform: `translateY(${virtualRow.start}px)`,
                      paddingBottom: '10px',
                    }}
                  >
                    <article className="p-3.5 rounded-lg bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)] space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] uppercase px-1.5 py-0.5 rounded bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-telemetry)] border border-[color:var(--craft-accent-telemetry)]/40">
                            {log.method}
                          </span>
                          <span className="font-mono text-xs font-semibold text-[var(--craft-text-primary)]">
                            {log.model} · {log.recordName}
                          </span>
                        </div>
                        <span className="font-mono text-[11px] text-[var(--craft-text-muted)]">
                          {log.userName} · {log.companyId} ·{' '}
                          {new Date(log.timestamp).toLocaleString()}
                        </span>
                      </div>

                      {log.lines.length > 0 && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 pt-1">
                          {log.lines.map((line) => (
                            <div
                              key={line.id}
                              className="px-2.5 py-1.5 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-subtle)] flex flex-wrap items-center gap-1.5 text-xs"
                            >
                              <span className="font-semibold text-[var(--craft-text-secondary)]">
                                {line.fieldLabel}:
                              </span>
                              <span className="font-mono text-[var(--craft-accent-critical)] line-through">
                                {line.oldValue || '∅'}
                              </span>
                              <ArrowRight
                                className="w-3 h-3 text-[var(--craft-text-muted)]"
                                aria-hidden="true"
                              />
                              <span className="font-mono text-[var(--craft-accent-primary)] font-semibold">
                                {line.newValue || '∅'}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </article>
                  </div>
                );
              })}
            </div>
          </div>
        )
      ) : loading && records.length === 0 ? (
        <div className="py-12 text-center font-mono text-xs text-[var(--craft-text-muted)]">
          Loading immutable decision audit trail...
        </div>
      ) : records.length === 0 ? (
        <div className="py-12 text-center text-xs text-[var(--craft-text-muted)]">
          No decision audit records match your current filter.
        </div>
      ) : (
        <div
          ref={decisionsScrollRef}
          data-testid="virtualized-decision-logs"
          className="h-[520px] overflow-y-auto pr-1 rounded border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-canvas)] p-2.5"
        >
          <div
            style={{
              height: `${decisionsVirtualizer.getTotalSize()}px`,
              width: '100%',
              position: 'relative',
            }}
          >
            {decisionsVirtualizer.getVirtualItems().map((virtualRow) => {
              const item = records[virtualRow.index];
              if (!item) return null;
              return (
                <div
                  key={item.id}
                  data-index={virtualRow.index}
                  ref={decisionsVirtualizer.measureElement}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    transform: `translateY(${virtualRow.start}px)`,
                    paddingBottom: '10px',
                  }}
                >
                  <article className="p-3.5 rounded-lg bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)] space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[10px] uppercase px-1.5 py-0.5 rounded bg-[var(--craft-surface-base)] text-[var(--craft-accent-telemetry)]">
                            {item.sourceType}
                          </span>
                          <span className="font-mono text-[10px] text-[var(--craft-text-muted)]">
                            {item.domainId}
                          </span>
                          {item.aiModel && (
                            <span className="inline-flex items-center gap-1 font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--craft-surface-interactive)] border border-[color:var(--craft-accent-violet)]/45 text-[var(--craft-accent-violet)]">
                              <Bot className="w-3 h-3" />
                              {item.aiModel}
                            </span>
                          )}
                        </div>
                        <h3 className="text-sm font-semibold text-[var(--craft-text-primary)]">
                          {item.actionTitle}
                        </h3>
                        <div className="text-[11px] text-[var(--craft-text-muted)] font-mono">
                          {item.actor} ·{' '}
                          {new Date(item.timestamp).toLocaleString()} · {item.id}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border font-mono text-[10px] font-bold ${VERDICT_STYLE[item.verdict]}`}
                        >
                          {item.verdict === 'BLOCKED' ? (
                            <ShieldAlert className="w-3 h-3" />
                          ) : item.verdict === 'APPROVED' ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : (
                            <ShieldCheck className="w-3 h-3" />
                          )}
                          {item.verdict}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded border font-mono text-[10px] font-bold tabular-nums ${GRADE_STYLE[item.grade]}`}
                        >
                          {item.matrixScore.toFixed(1)} · {item.grade}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-[var(--craft-text-secondary)] leading-relaxed">
                      {item.rationale}
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {item.corpusCitations.map((cid) => (
                        <span
                          key={cid}
                          className={`px-1.5 py-0.5 rounded font-mono text-[10px] border ${
                            cid.startsWith('QUR-')
                              ? 'bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-primary)] border-[color:var(--craft-accent-primary)]/45'
                              : 'bg-[var(--craft-surface-base)] text-[var(--craft-accent-telemetry)] border-[color:var(--craft-accent-telemetry)]/35'
                          }`}
                        >
                          {cid}
                        </span>
                      ))}
                      {item.ontologyNodes.map((nid) => (
                        <span
                          key={nid}
                          className="px-1.5 py-0.5 rounded font-mono text-[10px] bg-[var(--craft-surface-base)] text-[var(--craft-text-secondary)] border border-[color:var(--craft-border-subtle)]"
                        >
                          {nid}
                        </span>
                      ))}
                    </div>
                  </article>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
