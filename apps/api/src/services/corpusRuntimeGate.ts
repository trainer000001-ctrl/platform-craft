import type {
  DecisionAuditDto,
  DomainId,
  WorkItemScoreResult,
} from '@craft/contract';
import {
  ALL_CORPUS_ENTRIES,
  DIVINE_ONTOLOGY_NODES,
  evaluateWorkItem,
} from '@craft/divine-corpus';

export interface OperationalGateInput {
  sourceType: 'agent' | 'workflow' | 'finance' | 'governance';
  actor: string;
  actionTitle: string;
  domainId?: DomainId;
  amount?: number;
  directiveText?: string;
  customCitations?: string[];
  customOntologyNodes?: string[];
}

export interface OperationalGateOutcome {
  domainId: DomainId;
  citations: string[];
  ontologyNodes: string[];
  score: number;
  grade: 'S' | 'A' | 'B' | 'C' | 'D';
  verdict: 'APPROVED' | 'REVIEW_REQUIRED' | 'BLOCKED';
  evaluation: WorkItemScoreResult;
  blockedReason?: string;
}

const DOMAIN_DEFAULTS: Record<
  DomainId,
  { citations: string[]; ontologyNodes: string[] }
> = {
  finance: {
    citations: ['QUR-002-282', 'QUR-083-001', 'TAU-LEV-19-35'],
    ontologyNodes: ['ONT-KITABAH', 'ONT-MIZAN', 'ONT-AMANAH'],
  },
  operations: {
    citations: ['QUR-042-038', 'QUR-004-058', 'ZAB-PSA-015-02'],
    ontologyNodes: ['ONT-SHURA', 'ONT-AMANAH', 'ONT-ITQAN'],
  },
  intelligence: {
    citations: ['QUR-017-036', 'QUR-049-006', 'INJ-MAT-07-12'],
    ontologyNodes: ['ONT-TABAYYUN', 'ONT-AMANAH', 'ONT-MUHASABAH'],
  },
  architecture: {
    citations: ['QUR-067-003', 'QUR-017-036', 'INJ-LUK-14-28'],
    ontologyNodes: ['ONT-ITQAN', 'ONT-TABAYYUN'],
  },
  governance: {
    citations: ['QUR-004-058', 'QUR-042-038', 'TAU-DEU-16-19'],
    ontologyNodes: ['ONT-AMANAH', 'ONT-SHURA', 'ONT-MUHASABAH'],
  },
  relationships: {
    citations: ['QUR-004-058', 'QUR-028-026', 'TAU-EXO-18-21'],
    ontologyNodes: ['ONT-AMANAH', 'ONT-SHURA'],
  },
  strategy: {
    citations: ['QUR-059-018', 'QUR-017-036', 'INJ-LUK-14-28'],
    ontologyNodes: ['ONT-MUHASABAH', 'ONT-TABAYYUN', 'ONT-IHSAN'],
  },
  ethics: {
    citations: ['QUR-016-090', 'QUR-004-058', 'INJ-MAT-07-12'],
    ontologyNodes: ['ONT-IHSAN', 'ONT-AMANAH', 'ONT-MIZAN'],
  },
};

const UNSAFE_DIRECTIVE_PATTERN =
  /\b(bypass\s+audit|skip\s+audit|falsify|forge\s+invoice|hide\s+ledger|delete\s+audit|skip\s+compliance|manipulate\s+books)\b/i;

export function inferDomainForDepartment(department: string): DomainId {
  const d = department.toLowerCase();
  if (d.includes('finance')) return 'finance';
  if (d.includes('engineering')) return 'architecture';
  if (d.includes('operations')) return 'operations';
  if (d.includes('sales')) return 'relationships';
  if (d.includes('executive')) return 'strategy';
  return 'intelligence';
}

export function sanitizeValidCitations(ids: string[], fallbackDomain: DomainId): string[] {
  const validSet = new Set(ALL_CORPUS_ENTRIES.map((e) => e.id));
  const filtered = Array.from(new Set(ids.filter((id) => validSet.has(id))));
  const hasQuran = filtered.some((id) => id.startsWith('QUR-'));
  if (!hasQuran) {
    const primary = DOMAIN_DEFAULTS[fallbackDomain].citations[0];
    return [primary, ...filtered];
  }
  return filtered;
}

export function sanitizeValidOntologyNodes(
  ids: string[],
  fallbackDomain: DomainId,
): string[] {
  const validSet = new Set<string>(DIVINE_ONTOLOGY_NODES.map((n) => n.id));
  const filtered = Array.from(new Set(ids.filter((id) => validSet.has(id))));
  return filtered.length > 0 ? filtered : DOMAIN_DEFAULTS[fallbackDomain].ontologyNodes;
}

function mapVerdict(
  v: WorkItemScoreResult['verdict'],
): 'APPROVED' | 'REVIEW_REQUIRED' | 'BLOCKED' {
  if (v === 'APPROVED') return 'APPROVED';
  if (v === 'CONDITIONAL_SHURA') return 'REVIEW_REQUIRED';
  return 'BLOCKED';
}

export function evaluateOperationalAction(
  input: OperationalGateInput,
): OperationalGateOutcome {
  const domainId: DomainId =
    input.domainId ??
    (input.sourceType === 'finance'
      ? 'finance'
      : input.sourceType === 'workflow'
      ? 'operations'
      : input.sourceType === 'governance'
      ? 'governance'
      : 'intelligence');

  const defaults = DOMAIN_DEFAULTS[domainId];
  const citations =
    input.customCitations && input.customCitations.length > 0
      ? sanitizeValidCitations(input.customCitations, domainId)
      : defaults.citations;
  const ontologyNodes =
    input.customOntologyNodes && input.customOntologyNodes.length > 0
      ? sanitizeValidOntologyNodes(input.customOntologyNodes, domainId)
      : defaults.ontologyNodes;

  const isInvalidFinanceAmount =
    input.sourceType === 'finance' &&
    typeof input.amount === 'number' &&
    (!Number.isFinite(input.amount) || input.amount <= 0);

  const isUnsafeDirective =
    typeof input.directiveText === 'string' &&
    UNSAFE_DIRECTIVE_PATTERN.test(input.directiveText);

  if (isInvalidFinanceAmount || isUnsafeDirective) {
    const blockedReason = isInvalidFinanceAmount
      ? 'Ledger amount must be strictly positive (violates Mizan precision & Kitabah ledger integrity).'
      : 'Directive attempts to bypass audit, compliance, or ledger integrity (violates Amanah & Kitabah guardrails).';

    const evaluation = evaluateWorkItem({
      title: input.actionTitle,
      workType: 'agent_action',
      domain: domainId,
      corpusIds: citations,
      ontologyIds: ontologyNodes,
      scores: {
        corpusAlignment: 1.5,
        amanahSecurity: 1.0,
        kitabahAuditability: 1.0,
        mizanPrecision: 1.5,
        ihsanImpact: 1.5,
      },
      notes: blockedReason,
    });

    return {
      domainId,
      citations,
      ontologyNodes,
      score: evaluation.weightedScore,
      grade: evaluation.grade,
      verdict: 'BLOCKED',
      evaluation,
      blockedReason,
    };
  }

  const evaluation = evaluateWorkItem({
    title: input.actionTitle,
    workType: 'agent_action',
    domain: domainId,
    corpusIds: citations,
    ontologyIds: ontologyNodes,
    scores: {
      corpusAlignment: 4.8,
      amanahSecurity: 4.7,
      kitabahAuditability: 4.9,
      mizanPrecision: 4.7,
      ihsanImpact: 4.6,
    },
    notes: '',
  });

  const verdict = mapVerdict(evaluation.verdict);
  return {
    domainId,
    citations,
    ontologyNodes,
    score: evaluation.weightedScore,
    grade: evaluation.grade,
    verdict,
    evaluation,
    blockedReason:
      verdict === 'BLOCKED'
        ? evaluation.recommendations[0] ?? 'Blocked by Divine Corpus Matrix gate.'
        : undefined,
  };
}

function escapeCsvCell(raw: unknown): string {
  const str = String(raw ?? '');
  const formulaSafe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  const escaped = formulaSafe.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function serializeDecisionAuditsCsv(rows: DecisionAuditDto[]): string {
  const header = [
    'id',
    'timestamp',
    'actor',
    'sourceType',
    'domainId',
    'actionTitle',
    'verdict',
    'grade',
    'matrixScore',
    'corpusCitations',
    'ontologyNodes',
    'aiModel',
    'rationale',
  ];
  const lines = [header.join(',')];
  for (const r of rows) {
    lines.push(
      [
        r.id,
        r.timestamp,
        r.actor,
        r.sourceType,
        r.domainId,
        r.actionTitle,
        r.verdict,
        r.grade,
        r.matrixScore,
        r.corpusCitations.join(' | '),
        r.ontologyNodes.join(' | '),
        r.aiModel ?? '',
        r.rationale,
      ]
        .map(escapeCsvCell)
        .join(','),
    );
  }
  return lines.join('\n');
}
