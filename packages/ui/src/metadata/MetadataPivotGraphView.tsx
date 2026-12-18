import React, { useMemo, useState } from 'react';
import { BarChart3, Table2 } from 'lucide-react';
import type { ModelMetadata, ReadGroupResponse } from '@craft/contract';

export interface MetadataPivotGraphViewProps {
  mode: 'pivot' | 'graph';
  metadata: ModelMetadata;
  data: ReadGroupResponse | null;
  loading?: boolean;
  rowField: string;
  colField: string;
  measure: string;
  onChangeAxis: (next: {
    rowField: string;
    colField: string;
    measure: string;
  }) => void;
}

export const MetadataPivotGraphView: React.FC<MetadataPivotGraphViewProps> = ({
  mode,
  metadata,
  data,
  loading = false,
  rowField,
  colField,
  measure,
  onChangeAxis,
}) => {
  const [chartType, setChartType] = useState<'bar' | 'stacked'>('bar');

  const groupableFields = useMemo(
    () =>
      metadata.fields.filter(
        (f) =>
          f.type === 'status' ||
          f.type === 'select' ||
          f.type === 'char' ||
          f.type === 'text' ||
          f.type === 'many2one',
      ),
    [metadata.fields],
  );

  const measureFields = useMemo(() => {
    const nums = metadata.fields.filter(
      (f) =>
        f.type === 'number' ||
        f.type === 'currency' ||
        f.type === 'monetary' ||
        f.type === 'percentage',
    );
    return [{ name: '__count', label: 'Record Count' }, ...nums];
  }, [metadata.fields]);

  const cellLookup = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of data?.cells ?? []) {
      map.set(`${c.rowKey}:::${c.colKey}`, Number(c.measures[measure] ?? c.count));
    }
    return map;
  }, [data, measure]);

  const formatMeasure = (v: number) => {
    const f = metadata.fields.find((fld) => fld.name === measure);
    if (f?.type === 'currency' || f?.type === 'monetary') {
      return `$${Math.round(v).toLocaleString('en-US')}`;
    }
    if (f?.type === 'percentage') {
      return `${Math.round(v)}%`;
    }
    return Number(v).toLocaleString('en-US');
  };

  const rowTotals = useMemo(() => {
    const out: Record<string, number> = {};
    for (const rk of data?.rowKeys ?? []) {
      out[rk] = (data?.colKeys ?? []).reduce(
        (sum, ck) => sum + (cellLookup.get(`${rk}:::${ck}`) ?? 0),
        0,
      );
    }
    return out;
  }, [data, cellLookup]);

  const maxRowTotal = Math.max(1, ...Object.values(rowTotals));

  return (
    <div
      className="rounded-lg border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)] p-4 space-y-3.5"
      data-testid={`metadata-${mode}-${metadata.model}`}
    >
      {/* Axis Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[color:var(--craft-border-subtle)]">
        <div className="flex items-center gap-2">
          {mode === 'pivot' ? (
            <Table2 className="w-4 h-4 text-[var(--craft-accent-primary)]" />
          ) : (
            <BarChart3 className="w-4 h-4 text-[var(--craft-accent-telemetry)]" />
          )}
          <h2 className="font-[var(--craft-font-display)] font-bold text-sm text-[var(--craft-text-primary)]">
            {mode === 'pivot'
              ? 'Interactive Pivot Matrix'
              : 'Analytical Bar Chart'}{' '}
            ({metadata.title})
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label className="flex items-center gap-1 text-[var(--craft-text-muted)]">
            <span>Rows:</span>
            <select
              value={rowField}
              onChange={(e) =>
                onChangeAxis({ rowField: e.target.value, colField, measure })
              }
              className="px-2 py-1 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-default)] text-[var(--craft-text-primary)]"
            >
              {groupableFields.map((f) => (
                <option key={f.name} value={f.name}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>

          {mode === 'pivot' && (
            <label className="flex items-center gap-1 text-[var(--craft-text-muted)]">
              <span>Columns:</span>
              <select
                value={colField}
                onChange={(e) =>
                  onChangeAxis({ rowField, colField: e.target.value, measure })
                }
                className="px-2 py-1 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-default)] text-[var(--craft-text-primary)]"
              >
                {groupableFields.map((f) => (
                  <option key={f.name} value={f.name}>
                    {f.label}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="flex items-center gap-1 text-[var(--craft-text-muted)]">
            <span>Measure:</span>
            <select
              value={measure}
              onChange={(e) =>
                onChangeAxis({ rowField, colField, measure: e.target.value })
              }
              className="px-2 py-1 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-default)] text-[var(--craft-accent-primary)] font-semibold"
            >
              {measureFields.map((f) => (
                <option key={f.name} value={f.name}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>

          {mode === 'graph' && (
            <button
              type="button"
              onClick={() =>
                setChartType((c) => (c === 'bar' ? 'stacked' : 'bar'))
              }
              className="px-2.5 py-1 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-default)] text-[var(--craft-accent-telemetry)] font-mono text-[11px]"
            >
              {chartType === 'bar' ? 'Totals Bar' : 'Stacked Share'}
            </button>
          )}
        </div>
      </div>

      {loading || !data ? (
        <div className="py-10 text-center font-mono text-xs text-[var(--craft-text-muted)]">
          Computing read_group aggregation...
        </div>
      ) : data.rowKeys.length === 0 ? (
        <div className="py-10 text-center text-xs text-[var(--craft-text-muted)]">
          No records available for grouped aggregation.
        </div>
      ) : mode === 'pivot' ? (
        <div className="overflow-x-auto rounded border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-canvas)]">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-elevated)] font-mono text-[11px] text-[var(--craft-text-muted)]">
                <th className="px-3.5 py-2.5">{rowField}</th>
                {data.colKeys.map((ck) => (
                  <th
                    key={ck}
                    className="px-3.5 py-2.5 text-right whitespace-nowrap"
                  >
                    {ck}
                  </th>
                ))}
                <th className="px-3.5 py-2.5 text-right text-[var(--craft-accent-primary)]">
                  Total
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[color:var(--craft-border-subtle)]">
              {data.rowKeys.map((rk) => (
                <tr
                  key={rk}
                  className="hover:bg-[var(--craft-surface-interactive)]/40"
                >
                  <td className="px-3.5 py-2.5 font-semibold text-[var(--craft-text-primary)]">
                    {rk}
                  </td>
                  {data.colKeys.map((ck) => {
                    const val = cellLookup.get(`${rk}:::${ck}`) ?? 0;
                    return (
                      <td
                        key={ck}
                        className="px-3.5 py-2.5 text-right font-mono tabular-nums text-[var(--craft-text-secondary)]"
                      >
                        {val > 0 ? formatMeasure(val) : '—'}
                      </td>
                    );
                  })}
                  <td className="px-3.5 py-2.5 text-right font-mono font-bold tabular-nums text-[var(--craft-accent-primary)]">
                    {formatMeasure(rowTotals[rk] ?? 0)}
                  </td>
                </tr>
              ))}
              <tr className="bg-[var(--craft-surface-elevated)] border-t border-[color:var(--craft-border-default)] font-bold">
                <td className="px-3.5 py-2.5 font-mono text-[11px] text-[var(--craft-text-secondary)]">
                  Grand Total
                </td>
                {data.colKeys.map((ck) => {
                  const colSum = data.rowKeys.reduce(
                    (s, rk) => s + (cellLookup.get(`${rk}:::${ck}`) ?? 0),
                    0,
                  );
                  return (
                    <td
                      key={ck}
                      className="px-3.5 py-2.5 text-right font-mono tabular-nums text-[var(--craft-accent-telemetry)]"
                    >
                      {formatMeasure(colSum)}
                    </td>
                  );
                })}
                <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-[var(--craft-accent-primary)]">
                  {formatMeasure(data.totals[measure] ?? data.totalCount)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-3 pt-1">
          {data.rowKeys.map((rk) => {
            const val = rowTotals[rk] ?? 0;
            const pct = Math.max(4, Math.round((val / maxRowTotal) * 100));
            return (
              <div key={rk} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[var(--craft-text-primary)]">
                    {rk}
                  </span>
                  <span className="font-mono text-[var(--craft-accent-primary)] tabular-nums">
                    {formatMeasure(val)}
                  </span>
                </div>
                <div className="h-3 w-full rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-subtle)] overflow-hidden flex">
                  {chartType === 'stacked' ? (
                    data.colKeys.map((ck, idx) => {
                      const part = cellLookup.get(`${rk}:::${ck}`) ?? 0;
                      const partPct =
                        maxRowTotal > 0 ? (part / maxRowTotal) * 100 : 0;
                      const colors = [
                        'bg-[var(--craft-accent-primary)]',
                        'bg-[var(--craft-accent-telemetry)]',
                        'bg-[var(--craft-accent-positive)]',
                        'bg-[var(--craft-accent-warning)]',
                        'bg-[var(--craft-accent-critical)]',
                      ];
                      if (partPct <= 0) return null;
                      return (
                        <div
                          key={ck}
                          title={`${ck}: ${formatMeasure(part)}`}
                          className={`h-full ${colors[idx % colors.length]}`}
                          style={{ width: `${partPct}%` }}
                        />
                      );
                    })
                  ) : (
                    <div
                      className="h-full bg-[var(--craft-accent-primary)] transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
