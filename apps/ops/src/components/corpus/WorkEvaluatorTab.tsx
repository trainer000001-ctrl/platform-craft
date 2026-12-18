import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Scale,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type {
  CorpusEntryDto,
  DomainId,
  DomainSpec,
  OntologyNodeDto,
  ScoringDimensionSpec,
  ScoringMatrixScores,
  WorkItemScoreInput,
  WorkItemScoreResult,
} from '@craft/contract';
import { apiClient } from '../../lib/apiClient';
import {
  CorpusLocale,
  GRADE_STYLE,
  SCRIPTURE_BADGE,
  VERDICT_STYLE,
} from './corpusStyles';

interface WorkEvaluatorTabProps {
  domains: DomainSpec[];
  dimensions: ScoringDimensionSpec[];
  corpusEntries: CorpusEntryDto[];
  ontologyNodes: OntologyNodeDto[];
  locale: CorpusLocale;
  onError: (msg: string | null) => void;
}

export const WorkEvaluatorTab: React.FC<WorkEvaluatorTabProps> = ({
  domains,
  dimensions,
  corpusEntries,
  ontologyNodes,
  locale,
  onError,
}) => {
  const [title, setTitle] = useState(
    'Deploy Amanah RBAC & Kitabah Audit Ledger for Financial OS',
  );
  const [workType, setWorkType] =
    useState<WorkItemScoreInput['workType']>('task');
  const [domain, setDomain] = useState<DomainId>('finance');
  const [corpusIds, setCorpusIds] = useState<string[]>([
    'QUR-002-282',
    'QUR-083-001',
    'TAU-LEV-19-35',
  ]);
  const [ontologyIds, setOntologyIds] = useState<string[]>([
    'ONT-KITABAH',
    'ONT-MIZAN',
    'ONT-AMANAH',
  ]);
  const [scores, setScores] = useState<ScoringMatrixScores>({
    corpusAlignment: 4.8,
    amanahSecurity: 4.6,
    kitabahAuditability: 4.9,
    mizanPrecision: 4.7,
    ihsanImpact: 4.5,
  });
  const [evaluating, setEvaluating] = useState(false);
  const [result, setResult] = useState<WorkItemScoreResult | null>(null);

  const toggle = (
    list: string[],
    id: string,
    setter: (next: string[]) => void,
  ) => setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setEvaluating(true);
    onError(null);
    try {
      const evaluated = await apiClient.evaluateCorpusWorkItem({
        title: title.trim(),
        workType,
        domain,
        corpusIds,
        ontologyIds,
        scores,
        notes: '',
      });
      setResult(evaluated);
    } catch (err) {
      onError(
        err instanceof Error ? err.message : 'Unable to evaluate work item.',
      );
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-7 p-3.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)] space-y-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="sm:col-span-2">
            <label
              htmlFor="eval-work-title"
              className="block font-mono text-[10px] uppercase tracking-wider text-[var(--craft-text-muted)] mb-1"
            >
              {locale === 'id'
                ? 'Judul Tugas / Aksi Agen'
                : 'Work Item / Agent Action Title'}
            </label>
            <input
              id="eval-work-title"
              type="text"
              required
              minLength={3}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full h-8 px-2.5 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)] focus:outline-none focus:border-[color:var(--craft-accent-primary)]"
            />
          </div>
          <div>
            <label
              htmlFor="eval-domain"
              className="block font-mono text-[10px] uppercase tracking-wider text-[var(--craft-text-muted)] mb-1"
            >
              {locale === 'id' ? 'Domain Target' : 'Target Domain'}
            </label>
            <select
              id="eval-domain"
              value={domain}
              onChange={(e) => setDomain(e.target.value as DomainId)}
              className="w-full h-8 px-2 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)] focus:outline-none focus:border-[color:var(--craft-accent-primary)]"
            >
              {domains.map((d) => (
                <option key={d.id} value={d.id}>
                  {locale === 'id' ? d.labelId : d.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--craft-text-muted)]">
              {locale === 'id'
                ? `Sitasi Korpus (${corpusIds.length} dipilih)`
                : `Scripture Corpus Citations (${corpusIds.length} selected)`}
            </span>
            <select
              aria-label="Select work type"
              value={workType}
              onChange={(e) =>
                setWorkType(e.target.value as WorkItemScoreInput['workType'])
              }
              className="h-6 px-2 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-default)] font-mono text-[10px] text-[var(--craft-text-primary)]"
            >
              <option value="task">Task</option>
              <option value="plan">Plan</option>
              <option value="agent_action">Agent Action</option>
              <option value="adr">ADR</option>
              <option value="proposal">Proposal</option>
            </select>
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-2 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-subtle)]">
            {corpusEntries.map((entry) => {
              const selected = corpusIds.includes(entry.id);
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => toggle(corpusIds, entry.id, setCorpusIds)}
                  className={`px-2 py-0.5 rounded border font-mono text-[10px] ${
                    selected
                      ? SCRIPTURE_BADGE[entry.scripture]
                      : 'bg-[var(--craft-surface-base)] text-[var(--craft-text-muted)] border-[color:var(--craft-border-subtle)] hover:text-[var(--craft-text-primary)]'
                  }`}
                >
                  {entry.id}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className="block font-mono text-[10px] uppercase tracking-wider text-[var(--craft-text-muted)] mb-1">
            {locale === 'id'
              ? `Node Ontologi (${ontologyIds.length} terikat)`
              : `Ontology Nodes (${ontologyIds.length} bound)`}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {ontologyNodes.map((node) => {
              const selected = ontologyIds.includes(node.id);
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => toggle(ontologyIds, node.id, setOntologyIds)}
                  className={`px-2 py-1 rounded border font-mono text-[10px] ${
                    selected
                      ? 'bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-telemetry)] border-[color:var(--craft-accent-telemetry)]/60 font-semibold'
                      : 'bg-[var(--craft-surface-canvas)] text-[var(--craft-text-muted)] border-[color:var(--craft-border-subtle)] hover:text-[var(--craft-text-primary)]'
                  }`}
                >
                  {node.id}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 pt-1">
          {dimensions.map((dim) => (
            <div key={dim.id} className="flex items-center gap-3">
              <label
                htmlFor={`slider-${dim.id}`}
                className="w-40 text-[11px] text-[var(--craft-text-primary)] shrink-0"
              >
                {locale === 'id' ? dim.labelId : dim.label}{' '}
                <span className="font-mono text-[10px] text-[var(--craft-text-muted)]">
                  ({Math.round(dim.weight * 100)}%)
                </span>
              </label>
              <input
                id={`slider-${dim.id}`}
                type="range"
                min={0}
                max={5}
                step={0.1}
                value={scores[dim.id]}
                onChange={(e) =>
                  setScores((prev) => ({
                    ...prev,
                    [dim.id]: Number(e.target.value),
                  }))
                }
                className="flex-1 accent-[var(--craft-accent-primary)]"
              />
              <span className="w-10 text-right font-mono text-xs text-[var(--craft-accent-primary)] tabular-nums">
                {scores[dim.id].toFixed(1)}
              </span>
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={evaluating}
          className="w-full py-2 px-4 rounded bg-[var(--craft-accent-primary)] hover:bg-[var(--craft-accent-primary-hover)] disabled:opacity-60 text-[var(--craft-text-inverse)] font-[var(--craft-font-display)] font-bold text-xs tracking-wide transition-colors flex items-center justify-center gap-2"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>
            {evaluating
              ? locale === 'id'
                ? 'Mengevaluasi Matriks Korpus...'
                : 'Evaluating Against Corpus Matrix...'
              : locale === 'id'
                ? 'Evaluasi Terhadap Matriks Korpus'
                : 'Evaluate Against Corpus Matrix'}
          </span>
        </button>
      </form>

      <div className="lg:col-span-5 p-3.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)] flex flex-col justify-between space-y-3">
        {!result ? (
          <div className="my-auto py-8 text-center space-y-2">
            <Scale className="w-8 h-8 text-[var(--craft-accent-telemetry)] mx-auto opacity-80" />
            <div className="font-[var(--craft-font-display)] text-sm font-bold text-[var(--craft-text-primary)]">
              {locale === 'id'
                ? 'Siap untuk Evaluasi Korpus'
                : 'Ready for Corpus-Grounded Evaluation'}
            </div>
            <p className="text-xs text-[var(--craft-text-secondary)] max-w-xs mx-auto">
              {locale === 'id'
                ? 'Kirim formulir untuk menilai item kerja secara langsung melalui '
                : 'Submit the form to score this work item live via '}
              <code className="text-[var(--craft-accent-telemetry)]">
                POST /api/v1/corpus/evaluate
              </code>
              .
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-mono text-[10px] uppercase text-[var(--craft-text-muted)]">
                  {locale === 'id'
                    ? 'Keputusan Matriks Deterministik'
                    : 'Deterministic Matrix Verdict'}
                </div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-[var(--craft-font-display)] text-3xl font-bold text-[var(--craft-text-primary)] tabular-nums">
                    {result.weightedScore.toFixed(1)}
                  </span>
                  <span className="font-mono text-xs text-[var(--craft-text-muted)]">
                    / 100
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded border font-mono text-xs font-bold ${GRADE_STYLE[result.grade]}`}
                  >
                    GRADE {result.grade}
                  </span>
                </div>
              </div>
              <span
                className={`px-2.5 py-1 rounded border font-mono text-[11px] font-bold ${VERDICT_STYLE[result.verdict]}`}
              >
                {result.verdict}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
              <div className="p-2 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-subtle)]">
                <div className="text-[var(--craft-text-muted)] text-[10px]">
                  Al-Qur&apos;an Anchor
                </div>
                <div
                  className={
                    result.hasPrimaryQuranAnchor
                      ? 'text-[var(--craft-accent-positive)] font-bold'
                      : 'text-[var(--craft-accent-critical)] font-bold'
                  }
                >
                  {result.hasPrimaryQuranAnchor ? 'VERIFIED' : 'MISSING (-15)'}
                </div>
              </div>
              <div className="p-2 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-subtle)]">
                <div className="text-[var(--craft-text-muted)] text-[10px]">
                  3-Kitab Harmony
                </div>
                <div
                  className={
                    result.hasComplementaryScripture
                      ? 'text-[var(--craft-accent-telemetry)] font-bold'
                      : 'text-[var(--craft-accent-warning)]'
                  }
                >
                  {result.hasComplementaryScripture ? 'HARMONIZED' : 'OPTIONAL'}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--craft-text-muted)]">
                {locale === 'id'
                  ? 'Rekomendasi & Guardrail'
                  : 'Recommendations & Guardrails'}
              </div>
              {result.recommendations.map((rec, i) => (
                <div
                  key={i}
                  className="p-2 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-subtle)] text-[11px] text-[var(--craft-text-primary)] flex items-start gap-2"
                >
                  {result.verdict === 'APPROVED' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[var(--craft-accent-positive)] shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 text-[var(--craft-accent-warning)] shrink-0 mt-0.5" />
                  )}
                  <span>{rec}</span>
                </div>
              ))}
            </div>

            <div className="space-y-1">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--craft-text-muted)]">
                {locale === 'id'
                  ? 'Kontrol Ontologi Wajib'
                  : 'Required Ontological Controls'}
              </div>
              <ul className="space-y-1">
                {result.requiredControls.slice(0, 4).map((ctrl, idx) => (
                  <li
                    key={idx}
                    className="text-[11px] text-[var(--craft-text-secondary)] flex items-start gap-1.5"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-[var(--craft-accent-telemetry)] shrink-0 mt-0.5" />
                    <span>{ctrl}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
