import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type {
  CorpusEntryDto,
  DomainId,
  DomainSpec,
  ScriptureSource,
} from '@craft/contract';
import { CorpusLocale, SCRIPTURE_BADGE } from './corpusStyles';

interface CorpusExplorerTabProps {
  entries: CorpusEntryDto[];
  domains: DomainSpec[];
  scriptureStats: Record<ScriptureSource, number>;
  locale: CorpusLocale;
}

export const CorpusExplorerTab: React.FC<CorpusExplorerTabProps> = ({
  entries,
  domains,
  scriptureStats,
  locale,
}) => {
  const [scriptureFilter, setScriptureFilter] = useState<'all' | ScriptureSource>(
    'all',
  );
  const [domainFilter, setDomainFilter] = useState<'all' | DomainId>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((entry) => {
      if (scriptureFilter !== 'all' && entry.scripture !== scriptureFilter) {
        return false;
      }
      if (domainFilter !== 'all' && !entry.domains.includes(domainFilter)) {
        return false;
      }
      if (!q) return true;
      return [
        entry.id,
        entry.reference,
        entry.title,
        entry.principleTerm,
        entry.summaryId,
        entry.summaryEn,
        entry.operationalMandate,
        ...entry.ontologyIds,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [entries, scriptureFilter, domainFilter, query]);

  const filters: { id: 'all' | ScriptureSource; label: string }[] = [
    {
      id: 'all',
      label:
        locale === 'id' ? `Semua (${entries.length})` : `All (${entries.length})`,
    },
    {
      id: 'quran',
      label:
        locale === 'id'
          ? `Al-Qur'an Primer (${scriptureStats.quran})`
          : `Al-Qur'an Primary (${scriptureStats.quran})`,
    },
    { id: 'taurat', label: `Taurat (${scriptureStats.taurat})` },
    { id: 'zabur', label: `Zabur (${scriptureStats.zabur})` },
    { id: 'injil', label: `Injil (${scriptureStats.injil})` },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {filters.map((item) => {
          const active = scriptureFilter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => setScriptureFilter(item.id)}
              className={`px-2.5 py-1 rounded text-[11px] font-mono border transition-colors ${
                active
                  ? 'bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-primary)] border-[color:var(--craft-accent-primary)]/60 font-bold'
                  : 'bg-[var(--craft-surface-elevated)] text-[var(--craft-text-secondary)] border-[color:var(--craft-border-subtle)] hover:border-[color:var(--craft-border-strong)] hover:text-[var(--craft-text-primary)]'
              }`}
            >
              {item.label}
            </button>
          );
        })}

        <select
          aria-label={
            locale === 'id'
              ? 'Filter korpus menurut domain perusahaan'
              : 'Filter corpus by enterprise domain'
          }
          value={domainFilter}
          onChange={(e) => setDomainFilter(e.target.value as 'all' | DomainId)}
          className="h-8 px-2.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)] focus:outline-none focus:border-[color:var(--craft-accent-telemetry)]"
        >
          <option value="all">
            {locale === 'id' ? 'Semua 8 Domain' : 'All 8 Domains'}
          </option>
          {domains.map((d) => (
            <option key={d.id} value={d.id}>
              {locale === 'id' ? d.labelId : d.label}
            </option>
          ))}
        </select>

        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-[var(--craft-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              locale === 'id'
                ? 'Cari ayat, prinsip (Amanah, Mizan, Kitabah)...'
                : 'Search verse, principle (Amanah, Mizan, Kitabah)...'
            }
            aria-label={
              locale === 'id'
                ? 'Cari korpus 4 kitab'
                : 'Search 4-scripture corpus'
            }
            className="w-full h-8 pl-8 pr-3 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)] placeholder:text-[var(--craft-text-muted)] focus:outline-none focus:border-[color:var(--craft-accent-primary)]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[430px] overflow-y-auto pr-1">
        {filtered.map((entry) => (
          <article
            key={entry.id}
            className="p-3 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)] hover:border-[color:var(--craft-border-default)] transition-colors space-y-2"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`px-1.5 py-0.5 rounded border font-mono text-[10px] font-bold ${SCRIPTURE_BADGE[entry.scripture]}`}
                  >
                    {entry.id}
                  </span>
                  <span className="font-mono text-[10px] text-[var(--craft-text-muted)]">
                    {entry.reference}
                  </span>
                </div>
                <h3 className="mt-1 font-[var(--craft-font-display)] text-xs font-bold text-[var(--craft-text-primary)]">
                  {entry.title}
                </h3>
              </div>
              <span className="shrink-0 font-mono text-[10px] text-[var(--craft-text-muted)]">
                w={entry.authorityWeight.toFixed(2)}
              </span>
            </div>

            <p className="text-[11px] text-[var(--craft-text-secondary)] leading-relaxed">
              {locale === 'id' ? entry.summaryId : entry.summaryEn}
            </p>

            <div className="p-2 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-subtle)] text-[11px] text-[var(--craft-text-primary)]">
              <span className="font-mono text-[10px] uppercase text-[var(--craft-accent-telemetry)] mr-1.5">
                {locale === 'id' ? 'Mandat OS:' : 'OS Mandate:'}
              </span>
              {entry.operationalMandate}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1">
              <div className="flex flex-wrap gap-1">
                {entry.ontologyIds.map((ont) => (
                  <span
                    key={ont}
                    className="px-1.5 py-0.5 rounded bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-telemetry)] font-mono text-[10px]"
                  >
                    {ont}
                  </span>
                ))}
              </div>
              {entry.role === 'complementary' && (
                <span className="font-mono text-[10px] text-[var(--craft-accent-primary)]">
                  {locale === 'id' ? 'Selaras →' : 'Harmonizes →'}{' '}
                  {entry.harmonizesWithQuranIds.join(', ')}
                </span>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
