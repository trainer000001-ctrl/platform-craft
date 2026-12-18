import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { HealthSubsystemDto, WorkspaceDto } from '@craft/contract';
import { ModalFrame } from '@craft/ui';

export const HealthInspectorModal: React.FC<{
  subsystem: HealthSubsystemDto | null;
  onClose: () => void;
  onResolve: (id: string) => void;
  onOpenObservability: () => void;
}> = ({ subsystem, onClose, onResolve, onOpenObservability }) => {
  if (!subsystem) return null;
  const isAttention = subsystem.status === 'attention';

  return (
    <ModalFrame
      open
      title={subsystem.name}
      subtitle={`Uptime ${subsystem.uptime} · Latency ${subsystem.latencyMs}ms`}
      onClose={onClose}
    >
      <div className="flex items-start gap-2.5 p-3 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)] text-xs text-[var(--craft-text-primary)]">
        {isAttention ? (
          <AlertTriangle
            className="w-4 h-4 text-[var(--craft-accent-warning)] shrink-0 mt-0.5"
            aria-hidden="true"
          />
        ) : (
          <CheckCircle2
            className="w-4 h-4 text-[var(--craft-accent-positive)] shrink-0 mt-0.5"
            aria-hidden="true"
          />
        )}
        <span>{subsystem.detail}</span>
      </div>

      <div className="flex items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={() => {
            onOpenObservability();
            onClose();
          }}
          className="text-xs text-[var(--craft-accent-telemetry)] hover:text-[var(--craft-accent-primary)] font-medium"
        >
          Open Observatory →
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded text-xs text-[var(--craft-text-secondary)] hover:bg-[var(--craft-surface-elevated)]"
          >
            Close
          </button>
          {isAttention && (
            <button
              type="button"
              onClick={() => {
                onResolve(subsystem.id);
                onClose();
              }}
              className="px-4 py-1.5 chamfer-sm bg-[var(--craft-accent-primary)] hover:bg-[var(--craft-accent-primary-hover)] text-[var(--craft-text-inverse)] text-xs font-bold"
            >
              Rebalance &amp; Resolve
            </button>
          )}
        </div>
      </div>
    </ModalFrame>
  );
};

export const CreateWorkspaceModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onCreate: (name: string, icon: WorkspaceDto['icon']) => void;
}> = ({ open, onClose, onCreate }) => {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState<WorkspaceDto['icon']>('product');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Workspace name is required.');
      return;
    }
    onCreate(name.trim(), icon);
    setName('');
    setError('');
    onClose();
  };

  return (
    <ModalFrame
      open={open}
      title="Create Workspace"
      onClose={onClose}
      maxWidthClass="max-w-sm"
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        {error && (
          <div className="text-xs text-[var(--craft-accent-critical)]">
            {error}
          </div>
        )}
        <div>
          <label
            htmlFor="ws-name-input"
            className="block text-xs text-[var(--craft-text-secondary)] mb-1"
          >
            Workspace Name *
          </label>
          <input
            id="ws-name-input"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. R&D Lab"
            className="w-full px-3 py-2 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)] focus:outline-none focus:border-[color:var(--craft-accent-telemetry)]"
          />
        </div>
        <div>
          <label
            htmlFor="ws-icon-select"
            className="block text-xs text-[var(--craft-text-secondary)] mb-1"
          >
            Category
          </label>
          <select
            id="ws-icon-select"
            value={icon}
            onChange={(e) => setIcon(e.target.value as WorkspaceDto['icon'])}
            className="w-full px-3 py-2 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)]"
          >
            <option value="company">Company</option>
            <option value="engineering">Engineering</option>
            <option value="product">Product</option>
            <option value="operations">Operations</option>
            <option value="growth">Growth</option>
            <option value="finance">Finance</option>
          </select>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded text-xs text-[var(--craft-text-secondary)] hover:bg-[var(--craft-surface-elevated)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 chamfer-sm bg-[var(--craft-accent-primary)] hover:bg-[var(--craft-accent-primary-hover)] text-[var(--craft-text-inverse)] text-xs font-bold"
          >
            Add Workspace
          </button>
        </div>
      </form>
    </ModalFrame>
  );
};

export const InfoModal: React.FC<{
  open: boolean;
  version: string;
  onClose: () => void;
  onOpenStudioAddons: () => void;
}> = ({ open, version, onClose, onOpenStudioAddons }) => {
  if (!open) return null;

  return (
    <ModalFrame
      open={open}
      title="CRAFT Living Workspace & Shortcuts Guide"
      onClose={onClose}
    >
      <div className="space-y-3 text-xs text-[var(--craft-text-secondary)]">
        <p className="leading-relaxed">
          CRAFT v{version} runs on an Odoo-style modular monorepo: domain models
          live in <code className="text-[var(--craft-accent-telemetry)]">packages/addon-*</code>{' '}
          with MikroORM metadata rendered across the Five-Surface Workspace OS.
        </p>
        <div className="rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)] p-3 space-y-2 font-mono text-[11px]">
          <div className="flex justify-between">
            <span>Command Palette</span>
            <span className="text-[var(--craft-accent-primary)]">
              ⌘K / Ctrl+K
            </span>
          </div>
          <div className="flex justify-between">
            <span>Toggle Co-Pilot &amp; Inspector</span>
            <span className="text-[var(--craft-accent-primary)]">
              ⌘J / Ctrl+J
            </span>
          </div>
          <div className="flex justify-between">
            <span>Toggle Surface Rail</span>
            <span className="text-[var(--craft-accent-primary)]">
              [
            </span>
          </div>
          <div className="flex justify-between">
            <span>Addons &amp; Schema Graph</span>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenStudioAddons();
              }}
              className="text-[var(--craft-accent-telemetry)] hover:underline"
            >
              Open in 05 — Studio →
            </button>
          </div>
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-1.5 chamfer-sm bg-[var(--craft-accent-primary)] text-[var(--craft-text-inverse)] text-xs font-bold"
        >
          Done
        </button>
      </div>
    </ModalFrame>
  );
};
