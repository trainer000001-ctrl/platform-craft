import React from 'react';
import {
  Activity,
  Compass,
  LayoutGrid,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  SlidersHorizontal,
} from 'lucide-react';
import type { SurfaceId } from '@craft/contract';

export interface SurfaceRailItem {
  id: SurfaceId;
  code: string;
  label: string;
  shortLabel: string;
  description: string;
}

export const SURFACE_ITEMS: SurfaceRailItem[] = [
  {
    id: 'deck',
    code: '01',
    label: 'Command Deck',
    shortLabel: 'Deck',
    description: 'Missions, fleet & live telemetry',
  },
  {
    id: 'workbench',
    code: '02',
    label: 'Workbench',
    shortLabel: 'Work',
    description: 'Domain models, forms & ledgers',
  },
  {
    id: 'canvas',
    code: '03',
    label: 'Canvas',
    shortLabel: 'Canvas',
    description: 'Workflows, topology & ontology maps',
  },
  {
    id: 'observatory',
    code: '04',
    label: 'Observatory',
    shortLabel: 'Observe',
    description: 'Audit, governance, corpus & health',
  },
  {
    id: 'studio',
    code: '05',
    label: 'Studio',
    shortLabel: 'Studio',
    description: 'Addons, RBAC, automation & presence',
  },
];

const SURFACE_ICONS: Record<SurfaceId, React.FC<{ className?: string }>> = {
  deck: Compass,
  workbench: LayoutGrid,
  canvas: Network,
  observatory: Activity,
  studio: SlidersHorizontal,
};

export interface SurfaceRailProps {
  activeSurface: SurfaceId;
  onSelectSurface: (surface: SurfaceId) => void;
  expanded: boolean;
  onToggleExpand: () => void;
}

export const SurfaceRail: React.FC<SurfaceRailProps> = ({
  activeSurface,
  onSelectSurface,
  expanded,
  onToggleExpand,
}) => (
  <>
    {/* Desktop / Tablet Vertical Adaptive Surface Rail */}
    <aside
      aria-label="Five-Surface Navigation"
      className={`hidden md:flex flex-col justify-between shrink-0 border-r border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)] transition-[width] duration-150 ${
        expanded ? 'w-[216px]' : 'w-16'
      }`}
    >
      <nav aria-label="Primary surfaces" className="p-2 space-y-1">
        {SURFACE_ITEMS.map((item) => {
          const Icon = SURFACE_ICONS[item.id];
          const active = activeSurface === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSurface(item.id)}
              aria-current={active ? 'page' : undefined}
              aria-label={`${item.code} ${item.label}`}
              title={`${item.code} — ${item.label}: ${item.description}`}
              className={`w-full flex items-center gap-3 rounded-md px-2.5 py-2.5 transition-colors border ${
                active
                  ? 'border-[color:var(--craft-accent-primary)]/50 bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-primary)]'
                  : 'border-transparent text-[var(--craft-text-secondary)] hover:bg-[var(--craft-surface-elevated)] hover:text-[var(--craft-text-primary)]'
              } ${expanded ? 'justify-start' : 'justify-center'}`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              {expanded && (
                <div className="min-w-0 text-left">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[10px] opacity-70">
                      {item.code}
                    </span>
                    <span className="text-xs font-semibold truncate">
                      {item.label}
                    </span>
                  </div>
                  <div className="text-[10px] text-[var(--craft-text-muted)] truncate">
                    {item.description}
                  </div>
                </div>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-2 border-t border-[color:var(--craft-border-subtle)]">
        <button
          type="button"
          onClick={onToggleExpand}
          aria-expanded={expanded}
          aria-label={expanded ? 'Collapse surface rail' : 'Expand surface rail'}
          title="Toggle Surface Rail ([)"
          className={`w-full flex items-center gap-2 rounded-md px-2.5 py-2 text-[11px] font-mono text-[var(--craft-text-muted)] hover:text-[var(--craft-text-primary)] hover:bg-[var(--craft-surface-elevated)] transition-colors ${
            expanded ? 'justify-between' : 'justify-center'
          }`}
        >
          {expanded && <span>Rail · [</span>}
          {expanded ? (
            <PanelLeftClose className="w-4 h-4 shrink-0" />
          ) : (
            <PanelLeftOpen className="w-4 h-4 shrink-0" />
          )}
        </button>
      </div>
    </aside>

    {/* Mobile Fixed Bottom Navigation (<= 768px) */}
    <nav
      aria-label="Mobile Five-Surface Navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-30 h-14 border-t border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)] grid grid-cols-5"
    >
      {SURFACE_ITEMS.map((item) => {
        const Icon = SURFACE_ICONS[item.id];
        const active = activeSurface === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectSurface(item.id)}
            aria-current={active ? 'page' : undefined}
            aria-label={`${item.code} ${item.label}`}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
              active
                ? 'text-[var(--craft-accent-primary)] bg-[var(--craft-surface-interactive)]/60'
                : 'text-[var(--craft-text-muted)] hover:text-[var(--craft-text-primary)]'
            }`}
          >
            <Icon className="w-4 h-4" aria-hidden="true" />
            <span>{item.shortLabel}</span>
          </button>
        );
      })}
    </nav>
  </>
);
