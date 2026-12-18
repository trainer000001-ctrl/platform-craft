import type { ScoringGrade, ScoringVerdict, ScriptureSource } from '@craft/contract';

export type CorpusLocale = 'en' | 'id';

export const SCRIPTURE_BADGE: Record<ScriptureSource, string> = {
  quran:
    'bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-primary)] border-[color:var(--craft-accent-primary)]/50',
  taurat:
    'bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-telemetry)] border-[color:var(--craft-accent-telemetry)]/45',
  zabur:
    'bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-violet)] border-[color:var(--craft-accent-violet)]/45',
  injil:
    'bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-warning)] border-[color:var(--craft-accent-warning)]/45',
};

export const GRADE_STYLE: Record<ScoringGrade, string> = {
  S: 'bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-primary)] border-[color:var(--craft-accent-primary)]/50',
  A: 'bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-positive)] border-[color:var(--craft-accent-positive)]/45',
  B: 'bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-telemetry)] border-[color:var(--craft-accent-telemetry)]/45',
  C: 'bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-warning)] border-[color:var(--craft-accent-warning)]/45',
  D: 'bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-critical)] border-[color:var(--craft-accent-critical)]/45',
};

export const VERDICT_STYLE: Record<ScoringVerdict, string> = {
  APPROVED:
    'bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-positive)] border-[color:var(--craft-accent-positive)]/45',
  CONDITIONAL_SHURA:
    'bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-warning)] border-[color:var(--craft-accent-warning)]/45',
  REJECTED:
    'bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-critical)] border-[color:var(--craft-accent-critical)]/45',
};
