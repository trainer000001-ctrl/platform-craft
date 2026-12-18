import React from 'react';
import { ArrowUpRight, Network, ShieldCheck } from 'lucide-react';
import type { OntologyNodeDto } from '@craft/contract';
import type { CorpusLocale } from './corpusStyles';

interface OntologyGraphTabProps {
  nodes: OntologyNodeDto[];
  locale: CorpusLocale;
  onOpenCanvasOntology?: () => void;
}

export const OntologyGraphTab: React.FC<OntologyGraphTabProps> = ({
  nodes,
  locale,
  onOpenCanvasOntology,
}) => (
  <div className="space-y-3">
    {onOpenCanvasOntology && (
      <div className="p-3 rounded-lg bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-default)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs">
          <Network className="w-4 h-4 text-[var(--craft-accent-telemetry)] shrink-0" />
          <span className="text-[var(--craft-text-secondary)]">
            {locale === 'id'
              ? 'Jelajahi relasi 8 node ontologi secara interaktif dengan tata letak graf ELK di Spatial Canvas.'
              : 'Explore all 8 ontology relationships interactively with ELK graph routing in Spatial Canvas.'}
          </span>
        </div>
        <button
          type="button"
          onClick={onOpenCanvasOntology}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 chamfer-sm bg-[var(--craft-accent-telemetry)] text-[var(--craft-text-inverse)] text-xs font-bold shrink-0"
        >
          <span>
            {locale === 'id'
              ? 'Buka Graf Ontologi di Canvas'
              : 'Open Interactive Ontology in Canvas'}
          </span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>
    )}

    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[460px] overflow-y-auto pr-1">
      {nodes.map((node) => (
        <div
          key={node.id}
          className="p-3.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)] space-y-2.5"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-1.5 py-0.5 rounded bg-[var(--craft-surface-interactive)] border border-[color:var(--craft-accent-telemetry)]/45 font-mono text-[10px] font-bold text-[var(--craft-accent-telemetry)]">
                  {node.id}
                </span>
                <span className="text-sm font-semibold text-[var(--craft-accent-primary)]">
                  {node.arabicTerm}
                </span>
              </div>
              <h3 className="mt-1 font-[var(--craft-font-display)] text-sm font-bold text-[var(--craft-text-primary)]">
                {node.latinName}
              </h3>
            </div>
            <span className="px-2 py-0.5 rounded bg-[var(--craft-surface-base)] border border-[color:var(--craft-border-subtle)] font-mono text-[10px] uppercase text-[var(--craft-text-secondary)]">
              {node.pillar}
            </span>
          </div>

          <p className="text-xs text-[var(--craft-text-secondary)] leading-relaxed">
            {locale === 'id' ? node.definitionId : node.definitionEn}
          </p>

          <div className="space-y-1">
            <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--craft-text-muted)]">
              {locale === 'id'
                ? 'Kontrol Rekayasa Wajib'
                : 'Enforceable Engineering Controls'}
            </div>
            <ul className="space-y-1">
              {node.enforceableControls.map((ctrl, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-1.5 text-[11px] text-[var(--craft-text-primary)]"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[var(--craft-accent-positive)] shrink-0 mt-0.5" />
                  <span>{ctrl}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-2 border-t border-[color:var(--craft-border-subtle)] flex flex-wrap gap-1.5">
            {node.primaryQuranIds.map((qId) => (
              <span
                key={qId}
                className="px-1.5 py-0.5 rounded bg-[var(--craft-surface-interactive)] border border-[color:var(--craft-accent-primary)]/45 font-mono text-[10px] text-[var(--craft-accent-primary)]"
              >
                {qId}
              </span>
            ))}
            {node.complementaryCorpusIds.slice(0, 3).map((cId) => (
              <span
                key={cId}
                className="px-1.5 py-0.5 rounded bg-[var(--craft-surface-base)] border border-[color:var(--craft-border-subtle)] font-mono text-[10px] text-[var(--craft-text-secondary)]"
              >
                {cId}
              </span>
            ))}
          </div>

          {node.relations.length > 0 && (
            <div className="space-y-1 pt-1">
              {node.relations.map((rel, i) => (
                <div
                  key={i}
                  className="font-mono text-[10px] text-[var(--craft-text-muted)] flex items-center gap-1.5"
                >
                  <span className="text-[var(--craft-accent-telemetry)]">
                    {rel.type}
                  </span>
                  <span>→</span>
                  <span className="text-[var(--craft-text-primary)] font-semibold">
                    {rel.targetId}
                  </span>
                  <span className="truncate">({rel.description})</span>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  </div>
);
