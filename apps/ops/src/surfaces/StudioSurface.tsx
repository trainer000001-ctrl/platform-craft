import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Clock,
  Package,
  RefreshCw,
  Shield,
  Sliders,
} from 'lucide-react';
import type {
  AddonManifest,
  IrAttachmentDto,
  IrCronDto,
  IrModelAccessDto,
  IrModelSummaryDto,
  IrModuleDto,
  IrRuleDto,
  IrSequenceDto,
  ModelMetadata,
  OrganizationDto,
  ResGroupDto,
  ResUserDto,
  WorkspaceDto,
} from '@craft/contract';
import type { AgentPresenceMode, UiDensity, UiThemeMode } from '@craft/ui';
import { apiClient } from '../lib/apiClient';
import type { StudioSection } from '../lib/workspaceRoute';
import { StudioAddonsPanel } from './studio/StudioAddonsPanel';
import { StudioSecurityPanel } from './studio/StudioSecurityPanel';
import { StudioAutomationPanel } from './studio/StudioAutomationPanel';
import { StudioWorkspacePresencePanel } from './studio/StudioWorkspacePresencePanel';

export interface StudioSurfaceProps {
  section: StudioSection;
  onSelectSection: (section: StudioSection) => void;
  kernelVersion: string;
  addons: AddonManifest[];
  loadOrder: string[];
  models: Record<string, ModelMetadata>;
  organizations: OrganizationDto[];
  workspaces: WorkspaceDto[];
  activeWorkspaceId: string;
  onSelectWorkspace: (workspaceId: string) => void;
  onCreateWorkspace: () => void;
  density: UiDensity;
  onToggleDensity: () => void;
  themeMode: UiThemeMode;
  onToggleThemeMode: () => void;
  presenceMode: AgentPresenceMode;
  onChangePresenceMode: (mode: AgentPresenceMode) => void;
  onJumpToModel: (navId: ModelMetadata['navId']) => void;
  onOpenHelpModal: () => void;
  onBackToDeck: () => void;
}

const STUDIO_TABS: {
  id: StudioSection;
  label: string;
  Icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'addons', label: 'Addons & Schemas', Icon: Package },
  { id: 'security', label: 'Security & RBAC', Icon: Shield },
  { id: 'automation', label: 'Automation & Drive', Icon: Clock },
  { id: 'presence', label: 'Workspace & Presence', Icon: Sliders },
];

export const StudioSurface: React.FC<StudioSurfaceProps> = ({
  section,
  onSelectSection,
  kernelVersion,
  addons,
  loadOrder,
  models,
  organizations,
  workspaces,
  activeWorkspaceId,
  onSelectWorkspace,
  onCreateWorkspace,
  density,
  onToggleDensity,
  themeMode,
  onToggleThemeMode,
  presenceMode,
  onChangePresenceMode,
  onJumpToModel,
  onOpenHelpModal,
  onBackToDeck,
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [users, setUsers] = useState<ResUserDto[]>([]);
  const [groups, setGroups] = useState<ResGroupDto[]>([]);
  const [accessRules, setAccessRules] = useState<IrModelAccessDto[]>([]);
  const [recordRules, setRecordRules] = useState<IrRuleDto[]>([]);
  const [sequences, setSequences] = useState<IrSequenceDto[]>([]);
  const [crons, setCrons] = useState<IrCronDto[]>([]);
  const [modules, setModules] = useState<IrModuleDto[]>([]);
  const [irModels, setIrModels] = useState<IrModelSummaryDto[]>([]);
  const [attachments, setAttachments] = useState<IrAttachmentDto[]>([]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [u, g, acl, rules, seq, cr, mods, irs, atts] = await Promise.all([
        apiClient.listUsers(),
        apiClient.listGroups(),
        apiClient.listAccessControls(),
        apiClient.listRules(),
        apiClient.listSequences(),
        apiClient.listCrons(),
        apiClient.listModules(),
        apiClient.listIrModels(),
        apiClient.listAllAttachments(),
      ]);
      setUsers(u);
      setGroups(g);
      setAccessRules(acl);
      setRecordRules(rules);
      setSequences(seq);
      setCrons(cr);
      setModules(mods);
      setIrModels(irs);
      setAttachments(atts);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load Studio configuration engine.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  return (
    <section className="space-y-4" data-testid="studio-surface">
      {/* Unified Studio Header */}
      <div className="rounded-lg border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)] p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToDeck}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-accent-telemetry)] hover:text-[var(--craft-accent-primary)] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Command Deck</span>
            </button>
            <div>
              <h1 className="font-[var(--craft-font-display)] font-bold text-base text-[var(--craft-text-primary)]">
                05 — Studio · Addons, Multi-Company RBAC &amp; Presence
              </h1>
              <p className="text-[11.5px] text-[var(--craft-text-secondary)]">
                Kernel v{kernelVersion} · {addons.length} active addons ·{' '}
                {organizations.length} governed organizations
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void loadAll()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)] hover:border-[color:var(--craft-accent-telemetry)]"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[var(--craft-accent-telemetry)]' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh Kernel</span>
          </button>
        </div>

        <div
          role="tablist"
          aria-label="Studio configuration sections"
          className="flex flex-wrap items-center gap-2 pt-2 border-t border-[color:var(--craft-border-subtle)]"
        >
          {STUDIO_TABS.map(({ id, label, Icon }) => {
            const active = section === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                id={`studio-tab-${id}`}
                aria-selected={active}
                aria-controls={`studio-panel-${id}`}
                onClick={() => onSelectSection(id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[var(--craft-accent-primary)] text-[var(--craft-text-inverse)]'
                    : 'bg-[var(--craft-surface-elevated)] text-[var(--craft-text-secondary)] border border-[color:var(--craft-border-subtle)] hover:text-[var(--craft-text-primary)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3 rounded-lg bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-accent-critical)]/50 text-xs text-[var(--craft-accent-critical)]"
        >
          {error}
        </div>
      )}

      <div
        role="tabpanel"
        id={`studio-panel-${section}`}
        aria-labelledby={`studio-tab-${section}`}
      >
        {section === 'addons' && (
          <StudioAddonsPanel
            addons={addons}
            loadOrder={loadOrder}
            models={models}
            modules={modules}
            irModels={irModels}
            onJumpToModel={onJumpToModel}
          />
        )}

        {section === 'security' && (
          <StudioSecurityPanel
            organizations={organizations}
            users={users}
            groups={groups}
            accessRules={accessRules}
            recordRules={recordRules}
            irModels={irModels}
            onUsersChange={setUsers}
            onAccessRulesChange={setAccessRules}
            onRecordRulesChange={setRecordRules}
            onRefreshAll={loadAll}
            onError={setError}
          />
        )}

        {section === 'automation' && (
          <StudioAutomationPanel
            sequences={sequences}
            crons={crons}
            attachments={attachments}
            onSequencesChange={setSequences}
            onCronsChange={setCrons}
            onAttachmentsChange={setAttachments}
            onRefreshAll={loadAll}
            onError={setError}
          />
        )}

        {section === 'presence' && (
          <StudioWorkspacePresencePanel
            workspaces={workspaces}
            activeWorkspaceId={activeWorkspaceId}
            onSelectWorkspace={onSelectWorkspace}
            onCreateWorkspace={onCreateWorkspace}
            density={density}
            onToggleDensity={onToggleDensity}
            themeMode={themeMode}
            onToggleThemeMode={onToggleThemeMode}
            presenceMode={presenceMode}
            onChangePresenceMode={onChangePresenceMode}
            onOpenHelpModal={onOpenHelpModal}
          />
        )}
      </div>
    </section>
  );
};
