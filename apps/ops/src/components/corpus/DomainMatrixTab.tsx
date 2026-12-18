import React from 'react';
import type { DomainMatrixRow, ScoringDimensionSpec } from '@craft/contract';
import { CorpusLocale, GRADE_STYLE } from './corpusStyles';

interface DomainMatrixTabProps {
  rows: DomainMatrixRow[];
  dimensions: ScoringDimensionSpec[];
  locale: CorpusLocale;
}

export const DomainMatrixTab: React.FC<DomainMatrixTabProps> = ({
  rows,
  dimensions,
  locale,
}) => (
  <div className="space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--craft-text-secondary)]">
      {locale === 'id' ? (
        <p>
          Matriks evaluasi real-time lintas{' '}
          <strong className="text-[var(--craft-text-primary)]">
            8 Domain Enterprise × 5 Dimensi Bobot
          </strong>{' '}
          yang diagregasi langsung dari seluruh Plan &amp; Task terverifikasi.
        </p>
      ) : (
        <p>
          Real-time evaluation matrix across{' '}
          <strong className="text-[var(--craft-text-primary)]">
            8 Enterprise Domains × 5 Weighted Dimensions
          </strong>{' '}
          aggregated live from all verified Plans &amp; Tasks.
        </p>
      )}
      <span className="font-mono text-[11px] text-[var(--craft-accent-primary)]">
        {locale === 'id'
          ? 'Ambang Gate: ≥ 75.0 / 100 + Primary QUR-*'
          : 'Threshold Gate: ≥ 75.0 / 100 + Primary QUR-*'}
      </span>
    </div>

    <div className="overflow-x-auto rounded border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-canvas)]">
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="border-b border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-elevated)] font-mono text-[10px] uppercase tracking-wider text-[var(--craft-text-muted)]">
            <th className="py-2.5 px-3">
              {locale === 'id' ? 'Domain Perusahaan' : 'Enterprise Domain'}
            </th>
            <th className="py-2.5 px-2 text-center">Corpus (25%)</th>
            <th className="py-2.5 px-2 text-center">Amanah (20%)</th>
            <th className="py-2.5 px-2 text-center">Kitabah (20%)</th>
            <th className="py-2.5 px-2 text-center">Mizan (20%)</th>
            <th className="py-2.5 px-2 text-center">Ihsan (15%)</th>
            <th className="py-2.5 px-3 text-right">
              {locale === 'id' ? 'Skor' : 'Score'}
            </th>
            <th className="py-2.5 px-3 text-center">
              {locale === 'id' ? 'Peringkat & Item' : 'Grade & Items'}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[color:var(--craft-border-subtle)]">
          {rows.map((row) => {
            const vals = [
              row.dimensions.corpusAlignment,
              row.dimensions.amanahSecurity,
              row.dimensions.kitabahAuditability,
              row.dimensions.mizanPrecision,
              row.dimensions.ihsanImpact,
            ];
            return (
              <tr
                key={row.domain.id}
                className="hover:bg-[var(--craft-surface-elevated)]/60 transition-colors"
              >
                <td className="py-2.5 px-3">
                  <div className="font-semibold text-[var(--craft-text-primary)]">
                    {locale === 'id' ? row.domain.labelId : row.domain.label}
                  </div>
                  <div className="text-[11px] text-[var(--craft-text-muted)]">
                    {locale === 'id' ? row.domain.label : row.domain.labelId}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {row.domain.ontologyAnchors.map((ont) => (
                      <span
                        key={ont}
                        className="px-1.5 py-0.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)] font-mono text-[9px] text-[var(--craft-accent-telemetry)]"
                      >
                        {ont}
                      </span>
                    ))}
                  </div>
                </td>
                {vals.map((val, idx) => (
                  <td key={idx} className="py-2.5 px-2 text-center font-mono tabular-nums">
                    <span
                      className={`inline-block px-1.5 py-0.5 rounded text-[11px] font-semibold ${
                        val >= 4.6
                          ? 'bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-primary)]'
                          : val >= 4.2
                            ? 'bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-positive)]'
                            : 'bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-telemetry)]'
                      }`}
                    >
                      {val.toFixed(1)}
                    </span>
                  </td>
                ))}
                <td className="py-2.5 px-3 text-right">
                  <div className="font-mono font-bold text-sm text-[var(--craft-text-primary)] tabular-nums">
                    {row.weightedScore.toFixed(1)}
                  </div>
                  <div className="mt-1 w-20 ml-auto h-1.5 rounded-full bg-[var(--craft-surface-elevated)] overflow-hidden">
                    <div
                      className="h-full bg-[var(--craft-accent-primary)]"
                      style={{ width: `${Math.min(100, row.weightedScore)}%` }}
                    />
                  </div>
                </td>
                <td className="py-2.5 px-3 text-center">
                  <div className="flex flex-col items-center gap-1">
                    <span
                      className={`px-2 py-0.5 rounded border font-mono text-[10px] font-bold ${GRADE_STYLE[row.grade]}`}
                    >
                      {row.grade} · {row.verdict === 'APPROVED' ? 'PASS' : 'SHURA'}
                    </span>
                    <span className="font-mono text-[10px] text-[var(--craft-text-muted)]">
                      {row.planCount}P / {row.taskCount}T · Q:{row.primaryQuranCoverage}%
                    </span>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
      {dimensions.map((dim) => (
        <div
          key={dim.id}
          className="p-2.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)]"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="font-mono text-[10px] font-bold text-[var(--craft-text-primary)]">
              {locale === 'id' ? dim.labelId : dim.label}
            </span>
            <span className="font-mono text-[10px] text-[var(--craft-accent-primary)]">
              {Math.round(dim.weight * 100)}%
            </span>
          </div>
          <div className="mt-1 text-[10px] text-[var(--craft-text-muted)] leading-snug">
            {locale === 'id' ? dim.label : dim.labelId}
          </div>
        </div>
      ))}
    </div>
  </div>
);
