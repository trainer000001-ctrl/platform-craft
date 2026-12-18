import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpenCheck,
  CheckCircle2,
  Compass,
  Languages,
  Network,
  Scale,
  XCircle,
} from 'lucide-react';
import type { DivineCorpusOverviewResponse } from '@craft/contract';
import { apiClient } from '../lib/apiClient';
import { CorpusLocale, GRADE_STYLE } from './corpus/corpusStyles';
import { DomainMatrixTab } from './corpus/DomainMatrixTab';
import { CorpusExplorerTab } from './corpus/CorpusExplorerTab';
import { OntologyGraphTab } from './corpus/OntologyGraphTab';
import { WorkEvaluatorTab } from './corpus/WorkEvaluatorTab';

interface CorpusViewProps {
  onBack: () => void;
  onEvaluated?: () => void;
  onOpenCanvasOntology?: () => void;
  initialLocale?: CorpusLocale;
}

type CorpusTab = 'matrix' | 'corpus' | 'ontology' | 'evaluator';

const TABS = [
  { id: 'matrix', labelEn: 'Domain Matrix (8×5)', labelId: 'Matriks Domain (8×5)', Icon: Scale },
  { id: 'corpus', labelEn: '4-Kitab Corpus', labelId: 'Korpus 4-Kitab', Icon: BookOpenCheck },
  { id: 'ontology', labelEn: 'Divine Ontology', labelId: 'Ontologi Divine', Icon: Network },
  { id: 'evaluator', labelEn: 'Work Evaluator', labelId: 'Evaluator Kerja', Icon: Compass },
] as const;

export const CorpusView: React.FC<CorpusViewProps> = ({
  onBack,
  onEvaluated,
  onOpenCanvasOntology,
  initialLocale = 'en',
}) => {
  const [activeTab, setActiveTab] = useState<CorpusTab>('matrix');
  const [locale, setLocale] = useState<CorpusLocale>(initialLocale);
  const [overview, setOverview] =
    useState<DivineCorpusOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    apiClient
      .getCorpusOverview()
      .then((data) => {
        if (!cancelled) setOverview(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Failed to load Divine Corpus & Scoring Matrix.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section
      aria-label="Divine Corpus and Domain Scoring Matrix"
      className="rounded-lg border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)] p-4 lg:p-5 space-y-4"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[color:var(--craft-border-subtle)]">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[var(--craft-text-muted)] hover:text-[var(--craft-accent-primary)] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>
              {locale === 'id'
                ? 'Kembali ke Command Deck'
                : 'Back to Command Deck'}
            </span>
          </button>
          <h2 className="font-[var(--craft-font-display)] font-bold text-xl text-[var(--craft-text-primary)]">
            Divine ↔ Ontology ↔ Corpus Engine &amp; 8×5 Scoring Matrix
          </h2>
          <p className="text-xs text-[var(--craft-text-secondary)]">
            {locale === 'id'
              ? "Al-Qur'an (Kriteria Primer) + Taurat · Zabur · Injil (Komplementer) · Gate Runtime Aktif untuk Keuangan, Workflow & Agen AI"
              : "Al-Qur'an (Primary Criterion) + Taurat · Zabur · Injil (Complementary) · Active Runtime Gate for Finance, Workflows & AI Agents"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Corpus display language"
            className="inline-flex items-center rounded border border-[color:var(--craft-border-default)] bg-[var(--craft-surface-elevated)] p-0.5"
          >
            <Languages
              className="w-3.5 h-3.5 text-[var(--craft-accent-telemetry)] mx-1.5"
              aria-hidden="true"
            />
            {(['en', 'id'] as const).map((loc) => (
              <button
                key={loc}
                type="button"
                aria-pressed={locale === loc}
                onClick={() => setLocale(loc)}
                className={`px-2 py-1 rounded text-[11px] font-mono font-bold transition-colors ${
                  locale === loc
                    ? 'bg-[var(--craft-accent-primary)] text-[var(--craft-text-inverse)]'
                    : 'text-[var(--craft-text-secondary)] hover:text-[var(--craft-text-primary)]'
                }`}
              >
                {loc.toUpperCase()}
              </button>
            ))}
          </div>

          {overview && (
            <div className="font-mono text-[11px] text-[var(--craft-text-secondary)] px-2.5 py-1 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)]">
              Dataset v{overview.datasetVersion} · {overview.totalEntries}{' '}
              {locale === 'id' ? 'Entri Kitab' : 'Scriptural Entries'}
            </div>
          )}
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Divine Corpus and Scoring Matrix sections"
        className="flex flex-wrap items-center gap-1.5"
      >
        {TABS.map(({ id, labelEn, labelId, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold border transition-colors ${
                active
                  ? 'bg-[var(--craft-accent-primary)] text-[var(--craft-text-inverse)] border-[color:var(--craft-accent-primary)]'
                  : 'bg-[var(--craft-surface-elevated)] text-[var(--craft-text-secondary)] hover:text-[var(--craft-text-primary)] border-[color:var(--craft-border-subtle)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{locale === 'id' ? labelId : labelEn}</span>
            </button>
          );
        })}
      </div>

      {error && (
        <div
          role="alert"
          className="p-3 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-accent-critical)]/50 text-xs text-[var(--craft-accent-critical)]"
        >
          {error}
        </div>
      )}

      {loading || !overview ? (
        <div className="py-16 text-center font-mono text-xs text-[var(--craft-text-muted)]">
          {locale === 'id'
            ? "Memuat Dataset Korpus Divine (Al-Qur'an + 3 Kitab), Graf Ontologi & Matriks Skor..."
            : "Loading Divine Corpus Dataset (Al-Qur'an + 3 Kitab), Ontology Graph & Scoring Matrix..."}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="p-3 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)]">
              <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--craft-text-muted)]">
                {locale === 'id'
                  ? 'Indeks Penyelarasan Enterprise'
                  : 'Enterprise Alignment Index'}
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-[var(--craft-font-display)] text-xl font-bold text-[var(--craft-accent-primary)] tabular-nums">
                  {overview.verification.averageEnterpriseScore}
                </span>
                <span className="text-xs font-mono text-[var(--craft-text-muted)]">
                  / 100
                </span>
                <span
                  className={`ml-auto px-1.5 py-0.5 rounded border font-mono text-[10px] font-bold ${GRADE_STYLE[overview.verification.enterpriseGrade]}`}
                >
                  GRADE {overview.verification.enterpriseGrade}
                </span>
              </div>
            </div>

            <div className="p-3 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)]">
              <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--craft-text-muted)]">
                {locale === 'id'
                  ? 'Dataset Korpus 4-Kitab'
                  : '4-Kitab Corpus Dataset'}
              </div>
              <div className="mt-1 font-[var(--craft-font-display)] text-lg font-bold text-[var(--craft-text-primary)] tabular-nums">
                {overview.totalEntries}{' '}
                {locale === 'id' ? 'Entri' : 'Entries'}
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-[var(--craft-text-muted)]">
                Qur&apos;an {overview.scriptureStats.quran} · Taurat{' '}
                {overview.scriptureStats.taurat} · Zabur{' '}
                {overview.scriptureStats.zabur} · Injil{' '}
                {overview.scriptureStats.injil}
              </div>
            </div>

            <div className="p-3 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)]">
              <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--craft-text-muted)]">
                {locale === 'id'
                  ? 'Graf Ontologi Divine'
                  : 'Divine Ontology Graph'}
              </div>
              <div className="mt-1 font-[var(--craft-font-display)] text-lg font-bold text-[var(--craft-accent-telemetry)] tabular-nums">
                {overview.ontologyNodes.length}{' '}
                {locale === 'id' ? 'Node Inti' : 'Core Nodes'}
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-[var(--craft-text-muted)]">
                Amanah · Kitabah · Shura · Mizan · Itqan
              </div>
            </div>

            <div className="p-3 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)]">
              <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--craft-text-muted)]">
                {locale === 'id'
                  ? 'Kepatuhan Plan ↔ Task'
                  : 'Plan ↔ Task Compliance'}
              </div>
              <div className="mt-1 flex items-center gap-1.5">
                {overview.verification.valid ? (
                  <CheckCircle2 className="w-4 h-4 text-[var(--craft-accent-positive)] shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 text-[var(--craft-accent-critical)] shrink-0" />
                )}
                <span className="font-[var(--craft-font-display)] text-base font-bold text-[var(--craft-text-primary)] tabular-nums">
                  {overview.verification.plansCompliant}/
                  {overview.verification.plansChecked} Plans ·{' '}
                  {overview.verification.tasksCompliant}/
                  {overview.verification.tasksChecked} Tasks
                </span>
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-[var(--craft-accent-positive)]">
                {overview.verification.valid
                  ? locale === 'id'
                    ? '100% Terverifikasi Gate Aturan 06'
                    : '100% Rule 06 Gate Verified'
                  : `${overview.verification.errors.length} violation(s)`}
              </div>
            </div>
          </div>

          {activeTab === 'matrix' && (
            <DomainMatrixTab
              rows={overview.domainMatrix}
              dimensions={overview.dimensions}
              locale={locale}
            />
          )}
          {activeTab === 'corpus' && (
            <CorpusExplorerTab
              entries={overview.corpusEntries}
              domains={overview.domains}
              scriptureStats={overview.scriptureStats}
              locale={locale}
            />
          )}
          {activeTab === 'ontology' && (
            <OntologyGraphTab
              nodes={overview.ontologyNodes}
              locale={locale}
              onOpenCanvasOntology={onOpenCanvasOntology}
            />
          )}
          {activeTab === 'evaluator' && (
            <WorkEvaluatorTab
              domains={overview.domains}
              dimensions={overview.dimensions}
              corpusEntries={overview.corpusEntries}
              ontologyNodes={overview.ontologyNodes}
              locale={locale}
              onError={(msg) => {
                setError(msg);
                if (!msg && onEvaluated) onEvaluated();
              }}
            />
          )}
        </>
      )}
    </section>
  );
};
