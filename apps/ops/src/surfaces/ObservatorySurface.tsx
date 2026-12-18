import React from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { HealthSubsystemDto, OrganizationDto } from '@craft/contract';
import { PanelShell, RadialGauge } from '@craft/ui';
import { calculateCompanyHealth } from '../lib/dashboardLogic';
import type { ObservatorySection } from '../lib/workspaceRoute';
import { AuditTrailView } from '../components/AuditTrailView';
import { GovernanceView } from '../components/GovernanceView';
import { CorpusView } from '../components/CorpusView';

export interface ObservatorySurfaceProps {
  organization: OrganizationDto;
  section: ObservatorySection;
  onSelectSection: (section: ObservatorySection) => void;
  healthSubsystems: HealthSubsystemDto[];
  onInspectSubsystem: (subsystemId: string) => void;
  onResolveSubsystem: (subsystemId: string) => void;
  onBackToDeck: () => void;
  onRefreshDashboard: () => void;
  onOpenCanvasOntology: () => void;
}

const OBSERVATORY_TABS: ReadonlyArray<{
  id: ObservatorySection;
  label: string;
}> = [
  { id: 'health', label: 'System Health' },
  { id: 'audit', label: 'Audit Trail' },
  { id: 'governance', label: 'Governance Gates' },
  { id: 'corpus', label: '4-Kitab Corpus' },
];

export const ObservatorySurface: React.FC<ObservatorySurfaceProps> = ({
  organization,
  section,
  onSelectSection,
  healthSubsystems,
  onInspectSubsystem,
  onResolveSubsystem,
  onBackToDeck,
  onRefreshDashboard,
  onOpenCanvasOntology,
}) => {
  const healthSummary = calculateCompanyHealth(healthSubsystems);

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)] p-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-[var(--craft-font-display)] font-bold text-sm text-[var(--craft-text-primary)]">
            04 — Observatory · Health, Audit, Governance &amp; Corpus
          </h1>
          <p className="text-[11px] text-[var(--craft-text-secondary)]">
            Unified runtime assurance ledger for {organization.name}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Observatory sections"
          className="flex flex-wrap gap-1"
        >
          {OBSERVATORY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={section === tab.id}
              onClick={() => onSelectSection(tab.id)}
              className={`px-3 py-1.5 rounded text-xs font-medium border transition-colors ${
                section === tab.id
                  ? 'border-[color:var(--craft-accent-telemetry)] bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-telemetry)] font-semibold'
                  : 'border-[color:var(--craft-border-subtle)] text-[var(--craft-text-secondary)] hover:text-[var(--craft-text-primary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {section === 'health' && (
        <PanelShell
          title="Monitored Runtime Subsystems"
          subtitle={`${healthSubsystems.length} subsystems checked`}
          accent="telemetry"
        >
          <div className="flex flex-col lg:flex-row items-center gap-6">
            <RadialGauge
              score={healthSummary.score}
              label={healthSummary.label}
              sublabel={
                healthSummary.attentionCount > 0
                  ? `${healthSummary.attentionCount} attention`
                  : 'All Nominal'
              }
            />
            <div className="flex-1 w-full grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {healthSubsystems.map((sub) => (
                <div
                  key={sub.id}
                  className="p-3 rounded-md border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-elevated)] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--craft-text-primary)]">
                      {sub.status === 'attention' ? (
                        <AlertTriangle className="w-3.5 h-3.5 text-[var(--craft-accent-warning)]" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[var(--craft-accent-positive)]" />
                      )}
                      <span>{sub.name}</span>
                    </span>
                    <span className="font-mono text-[10px] text-[var(--craft-text-muted)]">
                      {sub.latencyMs}ms · {sub.uptime}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--craft-text-secondary)]">
                    {sub.detail}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onInspectSubsystem(sub.id)}
                      className="px-2.5 py-1 rounded border border-[color:var(--craft-border-default)] text-[11px] text-[var(--craft-text-primary)] hover:border-[color:var(--craft-accent-telemetry)]"
                    >
                      Inspect
                    </button>
                    {sub.status === 'attention' && (
                      <button
                        type="button"
                        onClick={() => onResolveSubsystem(sub.id)}
                        className="px-2.5 py-1 chamfer-sm bg-[var(--craft-accent-primary)] text-[var(--craft-text-inverse)] text-[11px] font-bold"
                      >
                        Rebalance
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </PanelShell>
      )}

      {section === 'audit' && <AuditTrailView onBack={onBackToDeck} />}

      {section === 'governance' && (
        <GovernanceView
          onBack={onBackToDeck}
          onGateExecuted={onRefreshDashboard}
        />
      )}

      {section === 'corpus' && (
        <CorpusView
          onBack={onBackToDeck}
          onEvaluated={onRefreshDashboard}
          onOpenCanvasOntology={onOpenCanvasOntology}
        />
      )}
    </div>
  );
};
