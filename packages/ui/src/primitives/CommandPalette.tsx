import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Compass,
  FolderKanban,
  GitBranch,
  Layers,
  Search,
  X,
  Zap,
} from 'lucide-react';
import {
  Dialog as AriaDialog,
  Modal as AriaModal,
  ModalOverlay as AriaModalOverlay,
} from 'react-aria-components';

export interface CommandPaletteEntry {
  id: string;
  label: string;
  sublabel: string;
  kind: 'surface' | 'workspace' | 'module' | 'workflow' | 'agent' | 'action';
  keywords?: string;
}

export interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entries: CommandPaletteEntry[];
  onSelect: (entry: CommandPaletteEntry) => void;
}

const KIND_BADGE: Record<CommandPaletteEntry['kind'], string> = {
  surface: 'Surface',
  workspace: 'Workspace',
  module: 'Workbench',
  workflow: 'Workflow',
  agent: 'Agent',
  action: 'Action',
};

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onOpenChange,
  entries,
  onSelect,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries.slice(0, 14);
    return entries
      .filter(
        (e) =>
          e.label.toLowerCase().includes(q) ||
          e.sublabel.toLowerCase().includes(q) ||
          e.kind.toLowerCase().includes(q) ||
          (e.keywords && e.keywords.toLowerCase().includes(q)),
      )
      .slice(0, 20);
  }, [entries, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      const timer = setTimeout(() => inputRef.current?.focus(), 20);
      return () => clearTimeout(timer);
    }
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (filtered.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filtered.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
    } else if (e.key === 'Enter') {
      const selected = filtered[activeIndex];
      if (selected) {
        e.preventDefault();
        onSelect(selected);
        onOpenChange(false);
      }
    }
  };

  return (
    <AriaModalOverlay
      isOpen={open}
      onOpenChange={onOpenChange}
      isDismissable
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-[var(--craft-surface-overlay)] backdrop-blur-xs"
    >
      <AriaModal className="w-full max-w-xl rounded-lg border border-[color:var(--craft-accent-telemetry)]/50 bg-[var(--craft-surface-base)] shadow-2xl overflow-hidden outline-none">
        <AriaDialog
          aria-label="CRAFT Command Palette"
          className="outline-none"
        >
          <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[color:var(--craft-border-subtle)]">
            <Search
              className="w-4 h-4 text-[var(--craft-accent-primary)] shrink-0"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              type="text"
              role="combobox"
              aria-expanded={filtered.length > 0}
              aria-controls="craft-command-listbox"
              aria-activedescendant={
                filtered[activeIndex]
                  ? `cmd-opt-${filtered[activeIndex].id}`
                  : undefined
              }
              aria-label="Command palette search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Jump to surface, workspace scope, model, agent, or action..."
              className="flex-1 bg-transparent text-sm text-[var(--craft-text-primary)] placeholder:text-[var(--craft-text-muted)] focus:outline-none"
            />
            <span className="hidden sm:inline font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)] text-[var(--craft-text-muted)]">
              ESC
            </span>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label="Close command palette"
              className="p-1 rounded text-[var(--craft-text-muted)] hover:text-[var(--craft-text-primary)] hover:bg-[var(--craft-surface-interactive)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div
            id="craft-command-listbox"
            role="listbox"
            aria-label="Command palette results"
            className="max-h-80 overflow-y-auto divide-y divide-[color:var(--craft-border-subtle)]"
          >
            {filtered.length === 0 ? (
              <div className="py-8 text-center text-xs text-[var(--craft-text-muted)]">
                No matching destinations or commands for &ldquo;{query}&rdquo;.
              </div>
            ) : (
              filtered.map((entry, idx) => {
                const isFocused = idx === activeIndex;
                return (
                  <button
                    key={entry.id}
                    id={`cmd-opt-${entry.id}`}
                    type="button"
                    role="option"
                    aria-selected={isFocused}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => {
                      onSelect(entry);
                      onOpenChange(false);
                    }}
                    className={`w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-colors ${
                      isFocused
                        ? 'bg-[var(--craft-surface-interactive)]'
                        : 'hover:bg-[var(--craft-surface-elevated)]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-7 h-7 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)] flex items-center justify-center shrink-0">
                        {entry.kind === 'surface' ? (
                          <Compass className="w-3.5 h-3.5 text-[var(--craft-accent-primary)]" />
                        ) : entry.kind === 'workspace' ? (
                          <FolderKanban className="w-3.5 h-3.5 text-[var(--craft-accent-telemetry)]" />
                        ) : entry.kind === 'agent' ? (
                          <Bot className="w-3.5 h-3.5 text-[var(--craft-accent-telemetry)]" />
                        ) : entry.kind === 'workflow' ? (
                          <GitBranch className="w-3.5 h-3.5 text-[var(--craft-accent-positive)]" />
                        ) : entry.kind === 'action' ? (
                          <Zap className="w-3.5 h-3.5 text-[var(--craft-accent-critical)]" />
                        ) : (
                          <Layers className="w-3.5 h-3.5 text-[var(--craft-accent-warning)]" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div
                          className={`text-xs font-semibold truncate ${
                            isFocused
                              ? 'text-[var(--craft-accent-primary)]'
                              : 'text-[var(--craft-text-primary)]'
                          }`}
                        >
                          {entry.label}
                        </div>
                        <div className="text-[11px] text-[var(--craft-text-secondary)] truncate">
                          {entry.sublabel}
                        </div>
                      </div>
                    </div>
                    <span className="font-mono text-[10px] uppercase text-[var(--craft-text-muted)] shrink-0">
                      {KIND_BADGE[entry.kind]}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </AriaDialog>
      </AriaModal>
    </AriaModalOverlay>
  );
};
