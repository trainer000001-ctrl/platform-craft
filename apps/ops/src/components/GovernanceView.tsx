import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  Code2,
  FileJson,
  GitBranch,
  Play,
  RefreshCw,
  Search,
  ShieldCheck,
  Terminal,
  XCircle,
} from 'lucide-react';
import type {
  EnterpriseGovernanceOverview,
  GateRunReport,
} from '@craft/contract';
import { apiClient } from '../lib/apiClient';

interface GovernanceViewProps {
  onBack: () => void;
  onGateExecuted?: () => void;
}

type GovTab = 'gates' | 'plan-task' | 'docs' | 'agents';

const TABS = [
  { id: 'gates', label: 'Gates & CI/CD', Icon: ShieldCheck },
  { id: 'plan-task', label: 'Plan ↔ Task Schema', Icon: FileJson },
  { id: 'docs', label: 'Docs Index', Icon: BookOpen },
  { id: 'agents', label: 'Agent Rules & Skills', Icon: Terminal },
] as const;

export const GovernanceView: React.FC<GovernanceViewProps> = ({
  onBack,
  onGateExecuted,
}) => {
  const [activeTab, setActiveTab] = useState<GovTab>('gates');
  const [overview, setOverview] =
    useState<EnterpriseGovernanceOverview | null>(null);
  const [gateReport, setGateReport] = useState<GateRunReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [runningGate, setRunningGate] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [docSearch, setDocSearch] = useState('');
  const [auditFilter, setAuditFilter] = useState<
    'all' | 'adr' | 'doc' | 'fail'
  >('all');
  const [showRawJson, setShowRawJson] = useState(false);
  const [selectedAgentDocId, setSelectedAgentDocId] = useState<string | null>(
    null,
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    apiClient
      .getGovernanceOverview()
      .then((data) => {
        if (cancelled) return;
        setOverview(data);
        setGateReport(data.lastGateReport);
        if (data.agentDocs[0]) setSelectedAgentDocId(data.agentDocs[0].id);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Failed to load enterprise governance overview.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleRunGate = async (scope: 'local' | 'ci') => {
    setRunningGate(true);
    setError(null);
    try {
      const fresh = await apiClient.runGovernanceGate(scope);
      setGateReport(fresh);
      onGateExecuted?.();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to execute governance gate.',
      );
    } finally {
      setRunningGate(false);
    }
  };

  const filteredDocs = useMemo(() => {
    const entries = overview?.docsIndex?.entries ?? [];
    const q = docSearch.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      (e) =>
        e.title.toLowerCase().includes(q) ||
        e.path.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        e.summary.toLowerCase().includes(q),
    );
  }, [overview, docSearch]);

  const filteredAuditItems = useMemo(() => {
    const items = overview?.docsAudit?.items ?? [];
    const q = docSearch.trim().toLowerCase();
    return items.filter((item) => {
      if (auditFilter === 'adr' && item.kind !== 'adr') return false;
      if (auditFilter === 'doc' && item.kind !== 'doc') return false;
      if (auditFilter === 'fail' && item.valid) return false;
      if (!q) return true;
      return (
        item.id.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.path.toLowerCase().includes(q) ||
        item.planRefs.some((r) => r.toLowerCase().includes(q)) ||
        item.corpusAnchors.some((c) => c.toLowerCase().includes(q))
      );
    });
  }, [overview, docSearch, auditFilter]);

  const selectedAgentDoc = useMemo(() => {
    if (!overview) return null;
    return (
      overview.agentDocs.find((d) => d.id === selectedAgentDocId) ??
      overview.agentDocs[0] ??
      null
    );
  }, [overview, selectedAgentDocId]);

  return (
    <section
      aria-label="Enterprise Governance and Autonomous CI/CD"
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
            Enterprise Governance &amp; Autonomous CI/CD
          </h2>
          <p className="text-xs text-[var(--craft-text-secondary)]">
            Monorepo Boundary Rules · Plan ↔ Task JSON Schema · SHA-256 Docs
            Index · Local &amp; CI Gates
          </p>
        </div>

        {overview && (
          <div className="font-mono text-[11px] text-[var(--craft-text-secondary)] px-2.5 py-1 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)]">
            Snapshot: {overview.generatedAt}
          </div>
        )}
      </div>

      <div
        role="tablist"
        aria-label="Enterprise governance sections"
        className="flex flex-wrap items-center gap-1.5"
      >
        {TABS.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold border transition-colors ${
                active
                  ? 'bg-[var(--craft-accent-primary)] text-[var(--craft-text-inverse)] border-[color:var(--craft-accent-primary)]'
                  : 'bg-[var(--craft-surface-elevated)] text-[var(--craft-text-secondary)] hover:text-[var(--craft-text-primary)] border-[color:var(--craft-border-subtle)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {error && (
        <div
          role="alert"
          className="p-3 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-accent-critical)]/50 text-xs text-[var(--craft-accent-critical)]"
        >
          {error}
        </div>
      )}

      {loading || !overview ? (
        <div className="py-16 text-center font-mono text-xs text-[var(--craft-text-muted)]">
          Loading Enterprise Governance Policy, Plan ↔ Task Ledger &amp; Docs
          Index...
        </div>
      ) : (
        <>
          {activeTab === 'gates' && gateReport && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-lg bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-subtle)]">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {gateReport.passed ? (
                      <CheckCircle2 className="w-4 h-4 text-[var(--craft-accent-primary)]" />
                    ) : (
                      <XCircle className="w-4 h-4 text-[var(--craft-accent-critical)]" />
                    )}
                    <span className="font-[var(--craft-font-display)] font-bold text-sm text-[var(--craft-text-primary)]">
                      {gateReport.scope.toUpperCase()} GOVERNANCE GATE:{' '}
                      <span
                        className={
                          gateReport.passed
                            ? 'text-[var(--craft-accent-primary)]'
                            : 'text-[var(--craft-accent-critical)]'
                        }
                      >
                        {gateReport.passed ? 'PASSED' : 'FAILED'}
                      </span>
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-[var(--craft-text-muted)]">
                    <span>UTC: {gateReport.ranAt}</span>
                    <span>·</span>
                    <span>{gateReport.totalDurationMs}ms</span>
                    <span>·</span>
                    <span>
                      {gateReport.checks.filter((c) => c.status === 'pass').length}/
                      {gateReport.checks.length} passed
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={runningGate}
                  onClick={() => handleRunGate('local')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 chamfer-sm bg-[var(--craft-accent-primary)] hover:bg-[var(--craft-accent-primary-hover)] disabled:opacity-60 text-[var(--craft-text-inverse)] text-xs font-bold shrink-0"
                >
                  {runningGate ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Play className="w-3.5 h-3.5" />
                  )}
                  <span>Run Governance Gate</span>
                </button>
              </div>

              <div className="space-y-2">
                {gateReport.checks.map((check) => (
                  <div
                    key={check.id}
                    className="p-3 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)] flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-[10px] uppercase px-1.5 py-0.5 rounded bg-[var(--craft-surface-base)] text-[var(--craft-accent-telemetry)]">
                          {check.category}
                        </span>
                        <span className="text-xs font-semibold text-[var(--craft-text-primary)]">
                          {check.name}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--craft-text-secondary)] break-words">
                        {check.detail}
                      </p>
                    </div>
                    <div className="text-right shrink-0 space-y-0.5">
                      <span
                        className={`inline-block font-mono text-[10px] font-bold px-2 py-0.5 rounded border ${
                          check.status === 'pass'
                            ? 'bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-primary)] border-[color:var(--craft-accent-primary)]/40'
                            : 'bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-critical)] border-[color:var(--craft-accent-critical)]/40'
                        }`}
                      >
                        {check.status.toUpperCase()}
                      </span>
                      <div className="font-mono text-[10px] text-[var(--craft-text-muted)] tabular-nums">
                        {check.durationMs}ms
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-subtle)] space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--craft-text-primary)]">
                    <GitBranch className="w-3.5 h-3.5 text-[var(--craft-accent-telemetry)]" />
                    <span>
                      Autonomous GitHub Actions ({overview.workflows.length})
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {overview.workflows.map((wf) => (
                      <div
                        key={wf.id}
                        className="p-2 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)] space-y-0.5"
                      >
                        <div className="text-xs font-semibold text-[var(--craft-text-primary)]">
                          {wf.name}
                        </div>
                        <div className="font-mono text-[10px] text-[var(--craft-accent-telemetry)]">
                          {wf.file}
                        </div>
                        <div className="font-mono text-[10px] text-[var(--craft-text-muted)]">
                          Triggers: {wf.triggers.join(', ')}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-3.5 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-subtle)] space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--craft-text-primary)]">
                    <Terminal className="w-3.5 h-3.5 text-[var(--craft-accent-primary)]" />
                    <span>Local Gate &amp; CI Gate Tooling CLI</span>
                  </div>
                  <div className="space-y-1.5 font-mono text-[11px]">
                    {[
                      {
                        cmd: 'npm run gate:local',
                        desc: 'Pre-commit gate + .data/gate-report-local.json',
                      },
                      {
                        cmd: 'npm run gate:ci',
                        desc: 'Full CI gate (build + tests + audit + drift)',
                      },
                      {
                        cmd: 'npm run govern:check',
                        desc: 'Import boundaries + Plan ↔ Task integrity',
                      },
                      {
                        cmd: 'npm run docs:index',
                        desc: 'Rebuild SHA-256 docs/index.json & INDEX.md',
                      },
                    ].map((row) => (
                      <div
                        key={row.cmd}
                        className="p-2 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)]"
                      >
                        <div className="text-[var(--craft-accent-primary)]">
                          {row.cmd}
                        </div>
                        <div className="text-[10px] text-[var(--craft-text-muted)] font-sans">
                          {row.desc}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'plan-task' && (
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-subtle)]">
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span
                    className={`inline-flex items-center gap-1.5 font-semibold ${
                      overview.integrity.valid
                        ? 'text-[var(--craft-accent-primary)]'
                        : 'text-[var(--craft-accent-critical)]'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {overview.integrity.valid
                      ? '100% Bidirectional Referential Integrity'
                      : `${overview.integrity.errors.length} Integrity Errors`}
                  </span>
                  <span className="font-mono text-[11px] text-[var(--craft-text-muted)]">
                    {overview.integrity.stats.planCount} Plans ↔{' '}
                    {overview.integrity.stats.taskCount} Tasks
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRawJson((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-default)] text-[11px] font-mono text-[var(--craft-accent-telemetry)]"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>{showRawJson ? 'Structured View' : 'Inspect JSON'}</span>
                </button>
              </div>

              {showRawJson ? (
                <pre className="p-3.5 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-subtle)] font-mono text-[11px] text-[var(--craft-accent-telemetry)] overflow-x-auto max-h-[520px]">
                  {JSON.stringify(
                    { plans: overview.plans, tasks: overview.tasks },
                    null,
                    2,
                  )}
                </pre>
              ) : (
                <div className="space-y-3">
                  {overview.plans.map((plan) => {
                    const linkedTasks = overview.tasks.filter(
                      (t) => t.planId === plan.id,
                    );
                    return (
                      <div
                        key={plan.id}
                        className="p-3.5 rounded-lg bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)] space-y-2"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono text-xs font-bold text-[var(--craft-accent-primary)]">
                                {plan.id}
                              </span>
                              <span className="text-sm font-semibold text-[var(--craft-text-primary)]">
                                {plan.title}
                              </span>
                              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--craft-surface-base)] text-[var(--craft-accent-telemetry)]">
                                {plan.targetRelease}
                              </span>
                            </div>
                            <p className="text-xs text-[var(--craft-text-secondary)] mt-0.5">
                              {plan.summary}
                            </p>
                          </div>
                          <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded border bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-primary)] border-[color:var(--craft-accent-primary)]/40">
                            {plan.status}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 font-mono text-[10px] text-[var(--craft-text-muted)]">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            created: {plan.createdAt}
                          </span>
                          <span>updated: {plan.updatedAt}</span>
                          <span>ADRs: {plan.adrRefs.join(', ')}</span>
                        </div>
                        <div className="space-y-1.5 pt-1">
                          {linkedTasks.map((task) => (
                            <div
                              key={task.id}
                              className="p-2.5 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-subtle)] flex flex-wrap items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-mono text-[11px] font-semibold text-[var(--craft-accent-telemetry)]">
                                    {task.id}
                                  </span>
                                  <span className="text-xs text-[var(--craft-text-primary)] font-medium">
                                    {task.title}
                                  </span>
                                </div>
                                <div className="font-mono text-[10px] text-[var(--craft-text-muted)]">
                                  {task.addonScope} · {task.ownerAgent} ·{' '}
                                  {task.updatedAt}
                                </div>
                              </div>
                              <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-primary)]">
                                {task.status}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'docs' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-3.5 h-3.5 text-[var(--craft-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={docSearch}
                    onChange={(e) => setDocSearch(e.target.value)}
                    placeholder="Filter docs, ADRs, PLAN-*, QUR-*..."
                    aria-label="Filter indexed documentation"
                    className="w-full pl-8 pr-3 py-1.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)] placeholder:text-[var(--craft-text-muted)] focus:outline-none focus:border-[color:var(--craft-accent-telemetry)]"
                  />
                </div>
                <div className="font-mono text-[11px] text-[var(--craft-text-muted)]">
                  Indexed: {overview.docsIndex?.totalDocs ?? 0} docs · Audited:{' '}
                  {overview.docsAudit?.totalAudited ?? 0} specs
                </div>
              </div>

              {overview.docsAudit && (
                <div className="p-3.5 rounded-lg bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-subtle)] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        {overview.docsAudit.valid ? (
                          <CheckCircle2 className="w-4 h-4 text-[var(--craft-accent-primary)]" />
                        ) : (
                          <XCircle className="w-4 h-4 text-[var(--craft-accent-critical)]" />
                        )}
                        <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--craft-text-primary)]">
                          Docs &amp; ADR Schema Compliance
                        </h3>
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--craft-surface-elevated)] text-[var(--craft-accent-telemetry)]">
                          adr.schema.json · doc.schema.json
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--craft-text-secondary)]">
                        Enforces YAML frontmatter, required ADR sections,
                        relative links, zero unfinished markers, and verified
                        PLAN/QUR/ONT IDs.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {[
                        {
                          id: 'all',
                          label: `All (${overview.docsAudit.totalAudited})`,
                        },
                        {
                          id: 'adr',
                          label: `ADRs (${overview.docsAudit.adrsChecked})`,
                        },
                        {
                          id: 'doc',
                          label: `Docs (${overview.docsAudit.docsChecked})`,
                        },
                        {
                          id: 'fail',
                          label: `Failures (${
                            overview.docsAudit.totalAudited -
                            overview.docsAudit.adrsPassed -
                            overview.docsAudit.docsPassed
                          })`,
                        },
                      ].map((f) => {
                        const active = auditFilter === f.id;
                        return (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() =>
                              setAuditFilter(f.id as typeof auditFilter)
                            }
                            className={`px-2.5 py-1 rounded text-[11px] font-mono border ${
                              active
                                ? 'bg-[var(--craft-accent-primary)] text-[var(--craft-text-inverse)] border-[color:var(--craft-accent-primary)] font-bold'
                                : 'bg-[var(--craft-surface-elevated)] text-[var(--craft-text-secondary)] border-[color:var(--craft-border-subtle)] hover:text-[var(--craft-text-primary)]'
                            }`}
                          >
                            {f.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div className="p-2.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)]">
                      <div className="font-mono text-[10px] uppercase text-[var(--craft-text-muted)]">
                        Compliance
                      </div>
                      <div
                        className={`font-mono text-lg font-bold tabular-nums ${
                          overview.docsAudit.complianceRate === 100
                            ? 'text-[var(--craft-accent-primary)]'
                            : 'text-[var(--craft-accent-critical)]'
                        }`}
                      >
                        {overview.docsAudit.complianceRate}%
                      </div>
                    </div>
                    <div className="p-2.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)]">
                      <div className="font-mono text-[10px] uppercase text-[var(--craft-text-muted)]">
                        ADRs Passed
                      </div>
                      <div className="font-mono text-lg font-bold text-[var(--craft-text-primary)] tabular-nums">
                        {overview.docsAudit.adrsPassed}/
                        {overview.docsAudit.adrsChecked}
                      </div>
                    </div>
                    <div className="p-2.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)]">
                      <div className="font-mono text-[10px] uppercase text-[var(--craft-text-muted)]">
                        Docs Passed
                      </div>
                      <div className="font-mono text-lg font-bold text-[var(--craft-accent-telemetry)] tabular-nums">
                        {overview.docsAudit.docsPassed}/
                        {overview.docsAudit.docsChecked}
                      </div>
                    </div>
                    <div className="p-2.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)]">
                      <div className="font-mono text-[10px] uppercase text-[var(--craft-text-muted)]">
                        Corpus Anchored
                      </div>
                      <div className="font-mono text-lg font-bold text-[var(--craft-accent-primary)] tabular-nums">
                        {
                          overview.docsAudit.items.filter(
                            (i) => i.corpusAnchors.length > 0,
                          ).length
                        }
                        /{overview.docsAudit.totalAudited}
                      </div>
                    </div>
                  </div>

                  <div className="rounded border border-[color:var(--craft-border-subtle)] overflow-hidden bg-[var(--craft-surface-base)]">
                    <div className="overflow-x-auto max-h-[300px]">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-[color:var(--craft-border-subtle)] text-[10px] font-mono uppercase tracking-wider text-[var(--craft-text-muted)] bg-[var(--craft-surface-elevated)]">
                            <th className="px-3 py-2">Spec ID</th>
                            <th className="px-3 py-2">Document / Path</th>
                            <th className="px-3 py-2">
                              Bindings (Plan · Corpus · ONT)
                            </th>
                            <th className="px-3 py-2 text-right">Words</th>
                            <th className="px-3 py-2 text-right">Audit</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[color:var(--craft-border-subtle)] text-xs">
                          {filteredAuditItems.map((item) => (
                            <tr
                              key={item.path}
                              className="hover:bg-[var(--craft-surface-elevated)]/60 align-top"
                            >
                              <td className="px-3 py-2 whitespace-nowrap">
                                <div className="font-mono text-[11px] font-bold text-[var(--craft-accent-primary)]">
                                  {item.id}
                                </div>
                                <span className="font-mono text-[10px] uppercase text-[var(--craft-accent-telemetry)]">
                                  {item.kind} · {item.status}
                                </span>
                              </td>
                              <td className="px-3 py-2">
                                <div className="font-medium text-[var(--craft-text-primary)]">
                                  {item.title}
                                </div>
                                <div className="font-mono text-[10px] text-[var(--craft-text-muted)]">
                                  {item.path}
                                </div>
                                {item.errors.length > 0 && (
                                  <div className="mt-1 text-[11px] text-[var(--craft-accent-critical)]">
                                    {item.errors.join(' · ')}
                                  </div>
                                )}
                              </td>
                              <td className="px-3 py-2">
                                <div className="flex flex-wrap gap-1 font-mono text-[10px]">
                                  {item.planRefs.slice(0, 2).map((p) => (
                                    <span
                                      key={p}
                                      className="px-1.5 py-0.5 rounded bg-[var(--craft-surface-elevated)] text-[var(--craft-accent-telemetry)]"
                                    >
                                      {p}
                                    </span>
                                  ))}
                                  {item.corpusAnchors.slice(0, 2).map((c) => (
                                    <span
                                      key={c}
                                      className="px-1.5 py-0.5 rounded bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-primary)]"
                                    >
                                      {c}
                                    </span>
                                  ))}
                                  {item.ontologyNodes.slice(0, 2).map((o) => (
                                    <span
                                      key={o}
                                      className="px-1.5 py-0.5 rounded bg-[var(--craft-surface-elevated)] text-[var(--craft-text-secondary)]"
                                    >
                                      {o}
                                    </span>
                                  ))}
                                </div>
                              </td>
                              <td className="px-3 py-2 font-mono text-[11px] text-[var(--craft-text-muted)] text-right tabular-nums whitespace-nowrap">
                                {item.wordCount}
                              </td>
                              <td className="px-3 py-2 text-right whitespace-nowrap">
                                <span
                                  className={`inline-block font-mono text-[10px] font-bold px-2 py-0.5 rounded border ${
                                    item.valid
                                      ? 'bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-primary)] border-[color:var(--craft-accent-primary)]/40'
                                      : 'bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-critical)] border-[color:var(--craft-accent-critical)]/40'
                                  }`}
                                >
                                  {item.valid ? 'PASS' : 'FAIL'}
                                </span>
                              </td>
                            </tr>
                          ))}
                          {filteredAuditItems.length === 0 && (
                            <tr>
                              <td
                                colSpan={5}
                                className="px-3 py-6 text-center font-mono text-xs text-[var(--craft-text-muted)]"
                              >
                                No audited docs or ADRs match the active filter.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              <div className="rounded-lg border border-[color:var(--craft-border-subtle)] overflow-hidden bg-[var(--craft-surface-canvas)]">
                <div className="px-3 py-2 border-b border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-elevated)] font-mono text-[10px] uppercase tracking-wider text-[var(--craft-text-muted)]">
                  SHA-256 Workspace Documentation Catalog · docs/index.json
                </div>
                <div className="overflow-x-auto max-h-[380px]">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[color:var(--craft-border-subtle)] text-[10px] font-mono uppercase tracking-wider text-[var(--craft-text-muted)] bg-[var(--craft-surface-elevated)]">
                        <th className="px-3 py-2">Category</th>
                        <th className="px-3 py-2">Document</th>
                        <th className="px-3 py-2">Path</th>
                        <th className="px-3 py-2 text-right">Words</th>
                        <th className="px-3 py-2">SHA-256</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[color:var(--craft-border-subtle)] text-xs">
                      {filteredDocs.map((doc) => (
                        <tr
                          key={doc.id}
                          className="hover:bg-[var(--craft-surface-elevated)]/60"
                        >
                          <td className="px-3 py-2 whitespace-nowrap">
                            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--craft-surface-elevated)] text-[var(--craft-accent-telemetry)]">
                              {doc.category}
                            </span>
                          </td>
                          <td className="px-3 py-2">
                            <div className="font-medium text-[var(--craft-text-primary)]">
                              {doc.title}
                            </div>
                            <div className="text-[11px] text-[var(--craft-text-muted)] truncate max-w-xs">
                              {doc.summary}
                            </div>
                          </td>
                          <td className="px-3 py-2 font-mono text-[11px] text-[var(--craft-text-secondary)] whitespace-nowrap">
                            {doc.path}
                          </td>
                          <td className="px-3 py-2 font-mono text-[11px] text-[var(--craft-text-muted)] text-right tabular-nums">
                            {doc.wordCount}
                          </td>
                          <td className="px-3 py-2 font-mono text-[10px] text-[var(--craft-accent-primary)] whitespace-nowrap">
                            {doc.sha256.slice(0, 12)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'agents' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="space-y-1.5 max-h-[420px] overflow-y-auto pr-1">
                  {overview.agentDocs.map((doc) => {
                    const active = selectedAgentDoc?.id === doc.id;
                    return (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => setSelectedAgentDocId(doc.id)}
                        className={`w-full text-left p-2.5 rounded border transition-colors ${
                          active
                            ? 'bg-[var(--craft-surface-interactive)] border-[color:var(--craft-accent-primary)]/60 text-[var(--craft-text-primary)]'
                            : 'bg-[var(--craft-surface-elevated)] border-[color:var(--craft-border-subtle)] text-[var(--craft-text-secondary)] hover:border-[color:var(--craft-border-default)]'
                        }`}
                      >
                        <div className="font-mono text-[10px] uppercase text-[var(--craft-accent-telemetry)]">
                          {doc.kind}
                        </div>
                        <div className="text-xs font-semibold mt-0.5 truncate">
                          {doc.title}
                        </div>
                        <div className="font-mono text-[10px] text-[var(--craft-text-muted)] truncate">
                          {doc.path}
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div className="md:col-span-2 p-3.5 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-subtle)] max-h-[420px] overflow-y-auto">
                  {selectedAgentDoc && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[color:var(--craft-border-subtle)]">
                        <span className="text-xs font-semibold text-[var(--craft-accent-primary)]">
                          {selectedAgentDoc.title}
                        </span>
                        <span className="font-mono text-[10px] text-[var(--craft-text-muted)]">
                          {selectedAgentDoc.path}
                        </span>
                      </div>
                      <pre className="whitespace-pre-wrap font-mono text-[11px] leading-relaxed text-[var(--craft-text-primary)]">
                        {selectedAgentDoc.content}
                      </pre>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-3 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-subtle)] space-y-1.5">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--craft-text-muted)]">
                  Active Governance Import Boundary Rules (
                  {overview.policy.boundaryRules.length})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {overview.policy.boundaryRules.map((rule) => (
                    <div
                      key={rule.id}
                      className="p-2 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)] text-[11px]"
                    >
                      <div className="font-mono text-[var(--craft-accent-primary)]">
                        {rule.id} · {rule.sourceGlob}
                      </div>
                      <div className="text-[var(--craft-text-secondary)] mt-0.5">
                        {rule.description}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
};
