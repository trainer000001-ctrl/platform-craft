import React, { useState } from 'react';
import {
  Contrast,
  FolderKanban,
  HelpCircle,
  Plus,
  Sliders,
  Sparkles,
} from 'lucide-react';
import type { WorkspaceDto } from '@craft/contract';
import {
  AgentCompanionAvatar,
  isValidSelfHostedRiveUrl,
  type AgentPresenceMode,
  type AgentPresenceState,
  type UiDensity,
  type UiThemeMode,
} from '@craft/ui';

export interface StudioWorkspacePresencePanelProps {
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
  onOpenHelpModal: () => void;
}

const PRESENCE_MODES: {
  id: AgentPresenceMode;
  label: string;
  description: string;
}[] = [
  {
    id: 'illustrated',
    label: 'Illustrated Rig',
    description:
      'Hexagonal SVG cyber-steward with Motion telemetry ring and kinetic state indicators.',
  },
  {
    id: 'monogram',
    label: 'Monogram Badge',
    description:
      'High-density typography emblem displaying steward initials with semantic state outline.',
  },
  {
    id: 'minimal',
    label: 'Minimal Pulse',
    description:
      'Zero-illustration telemetry pulse indicator tuned for distraction-free audits.',
  },
];

const PREVIEW_STATES: AgentPresenceState[] = [
  'idle',
  'working',
  'thinking',
  'verified',
  'alert',
];

export const StudioWorkspacePresencePanel: React.FC<
  StudioWorkspacePresencePanelProps
> = ({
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
  onOpenHelpModal,
}) => {
  const [previewState, setPreviewState] =
    useState<AgentPresenceState>('working');
  const [riveAssetUrl, setRiveAssetUrl] = useState('');

  const riveValid =
    riveAssetUrl.trim() === '' || isValidSelfHostedRiveUrl(riveAssetUrl.trim());

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Character Presence Configurator */}
        <div className="rounded-lg border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)] p-4 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-[var(--craft-font-display)] font-bold text-sm text-[var(--craft-text-primary)] flex items-center gap-2">
                <Sparkles
                  className="w-4 h-4 text-[var(--craft-accent-telemetry)]"
                  aria-hidden="true"
                />
                <span>Character Presence Tier</span>
              </h2>
              <p className="text-xs text-[var(--craft-text-secondary)] mt-0.5">
                Configure how AI stewards render across Command Deck and Co-Pilot Inspector.
              </p>
            </div>
            <AgentCompanionAvatar
              name="Studio Preview Steward"
              state={previewState}
              mode={presenceMode}
              size="lg"
              accent="telemetry"
            />
          </div>

          <div
            role="radiogroup"
            aria-label="Character Presence Display Mode"
            className="space-y-2"
          >
            {PRESENCE_MODES.map((opt) => {
              const selected = presenceMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onChangePresenceMode(opt.id)}
                  className={`w-full text-left p-3 rounded-lg border transition-colors ${
                    selected
                      ? 'border-[color:var(--craft-accent-primary)] bg-[var(--craft-surface-elevated)]'
                      : 'border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-canvas)] hover:border-[color:var(--craft-border-default)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-[var(--craft-font-display)] font-semibold text-xs text-[var(--craft-text-primary)]">
                      {opt.label}
                    </span>
                    <span className="font-mono text-[10.5px] text-[var(--craft-accent-telemetry)]">
                      {selected ? 'Active' : 'Select'}
                    </span>
                  </div>
                  <p className="text-[11.5px] text-[var(--craft-text-secondary)] mt-1">
                    {opt.description}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-[color:var(--craft-border-subtle)] space-y-2">
            <div className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--craft-text-secondary)]">
              Preview State
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PREVIEW_STATES.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setPreviewState(st)}
                  className={`px-2.5 py-1 rounded border font-mono text-[11px] capitalize ${
                    previewState === st
                      ? 'bg-[var(--craft-accent-primary)] text-[var(--craft-text-inverse)] border-[color:var(--craft-accent-primary)] font-bold'
                      : 'bg-[var(--craft-surface-elevated)] text-[var(--craft-text-secondary)] border-[color:var(--craft-border-subtle)]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-[color:var(--craft-border-subtle)] space-y-1.5">
            <label
              htmlFor="studio-rive-path"
              className="block font-mono text-[11px] text-[var(--craft-text-secondary)]"
            >
              Optional Self-Hosted Rive Seam (.riv local path)
            </label>
            <input
              id="studio-rive-path"
              type="text"
              value={riveAssetUrl}
              onChange={(e) => setRiveAssetUrl(e.target.value)}
              placeholder="/assets/rive/steward.riv"
              className="w-full px-2.5 py-1.5 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-default)] font-mono text-xs text-[var(--craft-text-primary)]"
            />
            {!riveValid && (
              <p className="text-[11px] text-[var(--craft-accent-critical)]">
                Only local self-hosted <code>/…*.riv</code> paths are permitted.
              </p>
            )}
          </div>
        </div>

        {/* Display Preferences & Workspaces */}
        <div className="space-y-4">
          <div className="rounded-lg border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)] p-4 space-y-3">
            <h2 className="font-[var(--craft-font-display)] font-bold text-sm text-[var(--craft-text-primary)] flex items-center gap-2">
              <Sliders
                className="w-4 h-4 text-[var(--craft-accent-primary)]"
                aria-hidden="true"
              />
              <span>Surface Density &amp; Contrast Preferences</span>
            </h2>

            <div className="flex items-center justify-between gap-3 p-3 rounded border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-elevated)]">
              <div>
                <div className="text-xs font-semibold text-[var(--craft-text-primary)]">
                  UI Layout Density
                </div>
                <div className="text-[11px] text-[var(--craft-text-secondary)]">
                  Current: <span className="font-mono">{density}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleDensity}
                className="px-3 py-1.5 rounded border border-[color:var(--craft-border-default)] hover:border-[color:var(--craft-accent-primary)] bg-[var(--craft-surface-base)] text-xs font-semibold text-[var(--craft-text-primary)]"
              >
                Switch to {density === 'comfortable' ? 'Compact' : 'Comfortable'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 p-3 rounded border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-elevated)]">
              <div>
                <div className="text-xs font-semibold text-[var(--craft-text-primary)] flex items-center gap-1.5">
                  <Contrast className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>WCAG Contrast Mode</span>
                </div>
                <div className="text-[11px] text-[var(--craft-text-secondary)]">
                  Current: <span className="font-mono">{themeMode}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleThemeMode}
                className="px-3 py-1.5 rounded border border-[color:var(--craft-border-default)] hover:border-[color:var(--craft-accent-primary)] bg-[var(--craft-surface-base)] text-xs font-semibold text-[var(--craft-text-primary)]"
              >
                {themeMode === 'high-contrast'
                  ? 'Use Standard Theme'
                  : 'Enable High Contrast'}
              </button>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={onOpenHelpModal}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[color:var(--craft-border-default)] bg-[var(--craft-surface-elevated)] text-xs text-[var(--craft-accent-telemetry)] hover:text-[var(--craft-accent-primary)]"
              >
                <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Shortcuts &amp; Architecture Guide</span>
              </button>
            </div>
          </div>

          <div className="rounded-lg border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-[var(--craft-font-display)] font-bold text-sm text-[var(--craft-text-primary)] flex items-center gap-2">
                <FolderKanban
                  className="w-4 h-4 text-[var(--craft-accent-telemetry)]"
                  aria-hidden="true"
                />
                <span>Operational Workspaces ({workspaces.length})</span>
              </h2>
              <button
                type="button"
                onClick={onCreateWorkspace}
                className="inline-flex items-center gap-1 px-2.5 py-1 chamfer-sm bg-[var(--craft-accent-primary)] text-[var(--craft-text-inverse)] text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Create Workspace</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {workspaces.map((ws) => {
                const isActive = ws.id === activeWorkspaceId;
                return (
                  <button
                    key={ws.id}
                    type="button"
                    onClick={() => onSelectWorkspace(ws.id)}
                    className={`text-left p-2.5 rounded border transition-colors ${
                      isActive
                        ? 'border-[color:var(--craft-accent-primary)] bg-[var(--craft-surface-elevated)]'
                        : 'border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-canvas)] hover:border-[color:var(--craft-border-default)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-xs text-[var(--craft-text-primary)]">
                        {ws.name}
                      </span>
                      {isActive && (
                        <span className="font-mono text-[10px] text-[var(--craft-accent-primary)]">
                          Active
                        </span>
                      )}
                    </div>
                    <div className="font-mono text-[10.5px] text-[var(--craft-text-secondary)] mt-0.5 tabular-nums">
                      {ws.memberCount} members · {ws.activeTasks} active missions
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
