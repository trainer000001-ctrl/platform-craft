import React from 'react';
import { ArrowRight, CheckCircle2, Database, Layers, Package } from 'lucide-react';
import type {
  AddonManifest,
  IrModelSummaryDto,
  IrModuleDto,
  ModelMetadata,
} from '@craft/contract';

export interface StudioAddonsPanelProps {
  addons: AddonManifest[];
  loadOrder: string[];
  models: Record<string, ModelMetadata>;
  modules: IrModuleDto[];
  irModels: IrModelSummaryDto[];
  onJumpToModel: (navId: ModelMetadata['navId']) => void;
}

export const StudioAddonsPanel: React.FC<StudioAddonsPanelProps> = ({
  addons,
  loadOrder,
  models,
  modules,
  irModels,
  onJumpToModel,
}) => {
  const moduleByName = new Map(modules.map((m) => [m.name, m]));

  return (
    <div className="space-y-4">
      {/* Topological Boot Order */}
      <div className="rounded-lg border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)] p-3.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--craft-text-secondary)]">
            Topological Addon Boot Order (Kahn&apos;s Resolver)
          </div>
          <span className="font-mono text-[11px] text-[var(--craft-accent-telemetry)]">
            {addons.length} modular packages · {irModels.length} MikroORM models
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
          {loadOrder.map((name, idx) => (
            <React.Fragment key={name}>
              <span className="px-2 py-0.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-accent-primary)]/45 text-[var(--craft-accent-primary)] font-semibold">
                {name}
              </span>
              {idx < loadOrder.length - 1 && (
                <ArrowRight
                  className="w-3 h-3 text-[var(--craft-text-muted)]"
                  aria-hidden="true"
                />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Addon Manifests + _inherit Extensions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {addons.map((addon) => {
          const irMod = moduleByName.get(addon.name);
          return (
            <div
              key={addon.name}
              className="rounded-lg border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)] p-3.5 space-y-2.5 text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2 min-w-0">
                  <Package
                    className="w-4 h-4 text-[var(--craft-accent-telemetry)] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <div className="font-[var(--craft-font-display)] font-bold text-sm text-[var(--craft-text-primary)] truncate">
                      {addon.displayName}
                    </div>
                    <div className="font-mono text-[11px] text-[var(--craft-text-secondary)]">
                      packages/{addon.name} · v{addon.version}
                    </div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-[var(--craft-accent-positive)] shrink-0">
                  <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                  <span>{irMod?.state ?? 'Installed'}</span>
                </span>
              </div>

              <p className="text-xs text-[var(--craft-text-secondary)] leading-relaxed">
                {addon.summary}
              </p>

              {irMod && irMod.extensions.length > 0 && (
                <div className="rounded border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-elevated)] px-2.5 py-1.5 font-mono text-[10.5px] text-[var(--craft-accent-warning)]">
                  _inherit:{' '}
                  {irMod.extensions
                    .map((ext) => `${ext.baseModel} (+${ext.addedFields.join(', ')})`)
                    .join(' | ')}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[color:var(--craft-border-subtle)]">
                <span className="font-mono text-[11px] text-[var(--craft-text-secondary)]">
                  depends:{' '}
                  <span className="text-[var(--craft-text-primary)]">
                    {addon.depends.length > 0 ? addon.depends.join(', ') : 'none (root)'}
                  </span>
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {addon.models.map((modelKey) => {
                    const meta = models[modelKey];
                    if (!meta) return null;
                    return (
                      <button
                        key={modelKey}
                        type="button"
                        onClick={() => onJumpToModel(meta.navId)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-default)] hover:border-[color:var(--craft-accent-primary)] text-[var(--craft-accent-telemetry)] hover:text-[var(--craft-accent-primary)] font-mono text-[10.5px] transition-colors"
                      >
                        <Database className="w-2.5 h-2.5" aria-hidden="true" />
                        <span>{modelKey}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ir.model Catalog & Inheritance Graph */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Layers
            className="w-4 h-4 text-[var(--craft-accent-primary)]"
            aria-hidden="true"
          />
          <h2 className="font-[var(--craft-font-display)] font-bold text-sm text-[var(--craft-text-primary)]">
            ir.model Catalog &amp; Inheritance Lineage ({irModels.length})
          </h2>
        </div>

        <div className="overflow-x-auto rounded-lg border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)]">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-elevated)] font-mono text-[11px] text-[var(--craft-text-secondary)]">
                <th scope="col" className="px-3.5 py-2.5">
                  Model
                </th>
                <th scope="col" className="px-3.5 py-2.5">
                  Addon
                </th>
                <th scope="col" className="px-3.5 py-2.5 text-right">
                  Fields
                </th>
                <th scope="col" className="px-3.5 py-2.5">
                  Inheritance Lineage
                </th>
                <th scope="col" className="px-3.5 py-2.5 text-right">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[color:var(--craft-border-subtle)]">
              {irModels.map((im) => {
                const meta = models[im.model];
                return (
                  <tr
                    key={im.id}
                    className="hover:bg-[var(--craft-surface-elevated)]/60"
                  >
                    <td className="px-3.5 py-2 font-mono font-semibold text-[var(--craft-text-primary)]">
                      {im.model}
                    </td>
                    <td className="px-3.5 py-2 font-mono text-[var(--craft-accent-telemetry)]">
                      {im.addonName}
                    </td>
                    <td className="px-3.5 py-2 font-mono tabular-nums text-right text-[var(--craft-text-primary)]">
                      {im.fieldCount}
                    </td>
                    <td className="px-3.5 py-2 font-mono text-[11px] text-[var(--craft-text-secondary)]">
                      {im.inheritsFrom.join(' -> ') || 'base'}
                    </td>
                    <td className="px-3.5 py-2 text-right">
                      {meta ? (
                        <button
                          type="button"
                          onClick={() => onJumpToModel(meta.navId)}
                          className="px-2 py-0.5 rounded border border-[color:var(--craft-border-default)] hover:border-[color:var(--craft-accent-primary)] bg-[var(--craft-surface-elevated)] font-mono text-[10.5px] text-[var(--craft-accent-telemetry)] hover:text-[var(--craft-accent-primary)]"
                        >
                          Open Workbench
                        </button>
                      ) : (
                        <span className="font-mono text-[10.5px] text-[var(--craft-text-muted)]">
                          Abstract
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
