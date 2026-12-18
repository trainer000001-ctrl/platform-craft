import type {
  CorpusEntryDto,
  CorpusReferenceBinding,
  CorpusVerificationSummary,
  DivineCorpusOverviewResponse,
  DomainId,
  DomainMatrixRow,
  DomainSpec,
  OntologyNodeDto,
  PlanDocument,
  ScoringDimensionSpec,
  ScoringGrade,
  ScoringMatrixScores,
  ScoringVerdict,
  ScriptureSource,
  TaskDocument,
  WorkItemScoreInput,
  WorkItemScoreResult,
} from '@craft/contract';
import { QURAN_CORPUS_ENTRIES } from './datasets/quran';
import { COMPLEMENTARY_CORPUS_ENTRIES } from './datasets/complementaryScriptures';
import { DIVINE_ONTOLOGY_NODES } from './ontology';

export const CORPUS_DATASET_VERSION = '1.0.0';
export const MIN_PASSING_SCORE = 75;

export const ALL_CORPUS_ENTRIES: readonly CorpusEntryDto[] = [
  ...QURAN_CORPUS_ENTRIES,
  ...COMPLEMENTARY_CORPUS_ENTRIES,
];

export const SCORING_DIMENSIONS: readonly ScoringDimensionSpec[] = [
  {
    id: 'corpusAlignment',
    label: 'Corpus Alignment',
    labelId: 'Keselarasan Korpus (Al-Qur’an + 3 Kitab)',
    weight: 0.25,
    ontologyAnchor: 'ONT-TABAYYUN',
    description:
      'Degree to which the work is explicitly grounded in verified Al-Qur’an primary references and harmonized complementary scripture ethics.',
  },
  {
    id: 'amanahSecurity',
    label: 'Amanah & Security',
    labelId: 'Amanah, Keamanan & Kontrol Akses',
    weight: 0.2,
    ontologyAnchor: 'ONT-AMANAH',
    description:
      'Trusteeship, least-privilege RBAC, secret hygiene, tenant isolation, and human-in-the-loop Shura safeguards.',
  },
  {
    id: 'kitabahAuditability',
    label: 'Kitabah & Auditability',
    labelId: 'Kitabah — Pencatatan, Schema & Jejak Audit',
    weight: 0.2,
    ontologyAnchor: 'ONT-KITABAH',
    description:
      'Schema validation, UTC monotonic timestamps, Docs Index synchronization, and tamper-evident traceability.',
  },
  {
    id: 'mizanPrecision',
    label: 'Mizan & Precision',
    labelId: 'Mizan — Presisi Metrik & Kualitas Zero-Defect',
    weight: 0.2,
    ontologyAnchor: 'ONT-MIZAN',
    description:
      'Deterministic calculations, zero-defect automated tests, clean monorepo boundaries, and honest telemetry.',
  },
  {
    id: 'ihsanImpact',
    label: 'Ihsan & Impact',
    labelId: 'Ihsan — Manfaat Nyata & Keunggulan Strategis',
    weight: 0.15,
    ontologyAnchor: 'ONT-IHSAN',
    description:
      'Tangible user value, ethical market differentiation, accessible craft, and positive ecosystem impact.',
  },
];

export const ENTERPRISE_DOMAINS: readonly DomainSpec[] = [
  {
    id: 'governance',
    label: 'Governance & Compliance',
    labelId: 'Tata Kelola, Kebijakan & Kepatuhan',
    weight: 0.15,
    ontologyAnchors: ['ONT-AMANAH', 'ONT-SHURA', 'ONT-KITABAH'],
    description: 'Enterprise policies, Local/CI Gates, Plan ↔ Task protocol, and Shura approvals.',
  },
  {
    id: 'architecture',
    label: 'Architecture & Engineering',
    labelId: 'Arsitektur Monorepo & Rekayasa Sistem',
    weight: 0.15,
    ontologyAnchors: ['ONT-ITQAN', 'ONT-KITABAH', 'ONT-AMANAH'],
    description: 'Monorepo boundaries, Odoo-style MikroORM addons, contracts, and metadata UI.',
  },
  {
    id: 'finance',
    label: 'Financial OS & Ledger',
    labelId: 'Keuangan, Ledger & Etika Nilai',
    weight: 0.15,
    ontologyAnchors: ['ONT-MIZAN', 'ONT-KITABAH', 'ONT-IHSAN'],
    description: 'Invoicing, billing, treasury ethics, anti-exploitation rules, and exact accounting.',
  },
  {
    id: 'intelligence',
    label: 'Intelligence OS & Agents',
    labelId: 'Agen AI, Otonomi & Akuntabilitas',
    weight: 0.15,
    ontologyAnchors: ['ONT-TABAYYUN', 'ONT-SHURA', 'ONT-AMANAH'],
    description: 'Autonomous coding/business agents, epistemic verification, and HITL guardrails.',
  },
  {
    id: 'operations',
    label: 'Operations & Observability',
    labelId: 'Operasional, Keamanan & Observabilitas',
    weight: 0.1,
    ontologyAnchors: ['ONT-MUHASABAH', 'ONT-AMANAH', 'ONT-ITQAN'],
    description: 'System health, security posture, resource utilization, and incident resolution.',
  },
  {
    id: 'relationships',
    label: 'Relationships & Ecosystem',
    labelId: 'Pelanggan, Mitra & Dampak Sosial',
    weight: 0.1,
    ontologyAnchors: ['ONT-IHSAN', 'ONT-AMANAH', 'ONT-SHURA'],
    description: 'Customer trust, partner marketplace fairness, and ethical reciprocity.',
  },
  {
    id: 'strategy',
    label: 'Strategy, Radar & Growth',
    labelId: 'Strategi, Kompetitor & Peluang Baru',
    weight: 0.1,
    ontologyAnchors: ['ONT-MUHASABAH', 'ONT-TABAYYUN', 'ONT-IHSAN'],
    description: '6-source research, competitor radar, blue-ocean opportunities, and release roadmaps.',
  },
  {
    id: 'ethics',
    label: 'Divine Ethics & Corpus',
    labelId: 'Korpus Ilahiah & Harmonisasi 4 Kitab',
    weight: 0.1,
    ontologyAnchors: ['ONT-AMANAH', 'ONT-MIZAN', 'ONT-IHSAN'],
    description: 'Al-Qur’an primary criterion and Taurat/Zabur/Injil comparative ethical alignment.',
  },
];

const corpusById = new Map<string, CorpusEntryDto>(
  ALL_CORPUS_ENTRIES.map((entry) => [entry.id, entry]),
);

const ontologyById = new Map<string, OntologyNodeDto>(
  DIVINE_ONTOLOGY_NODES.map((node) => [node.id, node]),
);

const domainById = new Map<DomainId, DomainSpec>(
  ENTERPRISE_DOMAINS.map((d) => [d.id, d]),
);

export function getCorpusEntryById(id: string): CorpusEntryDto | undefined {
  return corpusById.get(id);
}

export function getOntologyNodeById(id: string): OntologyNodeDto | undefined {
  return ontologyById.get(id);
}

export function getDomainSpec(domain: DomainId): DomainSpec {
  const spec = domainById.get(domain);
  if (!spec) {
    throw new Error(`Unknown enterprise domain: ${domain}`);
  }
  return spec;
}

export function getScriptureCounts(): Record<ScriptureSource, number> {
  const counts: Record<ScriptureSource, number> = {
    quran: 0,
    taurat: 0,
    zabur: 0,
    injil: 0,
  };
  for (const entry of ALL_CORPUS_ENTRIES) {
    counts[entry.scripture] += 1;
  }
  return counts;
}

export function searchCorpus(filters: {
  query?: string;
  scripture?: ScriptureSource | 'all';
  domain?: DomainId | 'all';
  ontologyId?: string | 'all';
}): CorpusEntryDto[] {
  const q = (filters.query ?? '').trim().toLowerCase();
  return ALL_CORPUS_ENTRIES.filter((entry) => {
    if (filters.scripture && filters.scripture !== 'all' && entry.scripture !== filters.scripture) {
      return false;
    }
    if (filters.domain && filters.domain !== 'all' && !entry.domains.includes(filters.domain)) {
      return false;
    }
    if (
      filters.ontologyId &&
      filters.ontologyId !== 'all' &&
      !entry.ontologyIds.includes(filters.ontologyId)
    ) {
      return false;
    }
    if (!q) return true;
    const haystack = [
      entry.id,
      entry.reference,
      entry.title,
      entry.principleTerm,
      entry.summaryId,
      entry.summaryEn,
      entry.operationalMandate,
      entry.scriptureLabel,
      ...entry.ontologyIds,
      ...entry.domains,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function resolveOntologyForDomain(domain: DomainId): {
  domain: DomainSpec;
  nodes: OntologyNodeDto[];
  primaryQuranEntries: CorpusEntryDto[];
  complementaryEntries: CorpusEntryDto[];
  controls: string[];
} {
  const spec = getDomainSpec(domain);
  const nodes = DIVINE_ONTOLOGY_NODES.filter(
    (node) =>
      node.mappedDomains.includes(domain) || spec.ontologyAnchors.includes(node.id),
  );
  const primaryQuranEntries = QURAN_CORPUS_ENTRIES.filter((entry) =>
    entry.domains.includes(domain),
  );
  const complementaryEntries = COMPLEMENTARY_CORPUS_ENTRIES.filter((entry) =>
    entry.domains.includes(domain),
  );
  const controls = Array.from(new Set(nodes.flatMap((n) => n.enforceableControls)));
  return { domain: spec, nodes, primaryQuranEntries, complementaryEntries, controls };
}

/**
 * Deterministic weighted score (0..100) from 5 matrix dimensions (0..5 each).
 */
export function computeWeightedScore(scores: ScoringMatrixScores): number {
  const weightedFraction = SCORING_DIMENSIONS.reduce(
    (sum, dim) => sum + (scores[dim.id] / 5) * dim.weight,
    0,
  );
  return Math.round(weightedFraction * 1000) / 10;
}

export function gradeFromScore(score: number): ScoringGrade {
  if (score >= 92) return 'S';
  if (score >= 84) return 'A';
  if (score >= 75) return 'B';
  if (score >= 65) return 'C';
  return 'D';
}

export function verdictFromEvaluation(
  weightedScore: number,
  hasPrimaryQuranAnchor: boolean,
  unknownIdsCount: number,
): ScoringVerdict {
  if (weightedScore < 65 || unknownIdsCount > 0) {
    return 'REJECTED';
  }
  if (!hasPrimaryQuranAnchor || weightedScore < MIN_PASSING_SCORE) {
    return 'CONDITIONAL_SHURA';
  }
  return 'APPROVED';
}

/**
 * Evaluates any work item (Plan, Task, Agent Action, ADR, Proposal)
 * against the Divine Corpus, Ontology Graph, and 5-Dimension Scoring Matrix.
 */
export function evaluateWorkItem(
  input: WorkItemScoreInput,
  nowIso: string = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
): WorkItemScoreResult {
  const verifiedCorpus: CorpusEntryDto[] = [];
  const unknownCorpusIds: string[] = [];

  for (const id of Array.from(new Set(input.corpusIds))) {
    const found = corpusById.get(id);
    if (found) {
      verifiedCorpus.push(found);
    } else {
      unknownCorpusIds.push(id);
    }
  }

  const verifiedOntology: OntologyNodeDto[] = [];
  const unknownOntologyIds: string[] = [];

  for (const id of Array.from(new Set(input.ontologyIds))) {
    const found = ontologyById.get(id);
    if (found) {
      verifiedOntology.push(found);
    } else {
      unknownOntologyIds.push(id);
    }
  }

  const hasPrimaryQuranAnchor = verifiedCorpus.some(
    (entry) => entry.scripture === 'quran' && entry.role === 'primary_criterion',
  );
  const hasComplementaryScripture = verifiedCorpus.some(
    (entry) => entry.role === 'complementary',
  );

  const rawScore = computeWeightedScore(input.scores);

  // Guardrail penalties for missing primary Al-Qur'an anchor, missing ontology, or invalid citations
  let corpusPenalty = 0;
  if (!hasPrimaryQuranAnchor) corpusPenalty += 15;
  if (verifiedOntology.length === 0) corpusPenalty += 10;
  if (unknownCorpusIds.length > 0 || unknownOntologyIds.length > 0) {
    corpusPenalty += 20;
  }

  const weightedScore = Math.max(
    0,
    Math.round((rawScore - corpusPenalty) * 10) / 10,
  );
  const grade = gradeFromScore(weightedScore);
  const verdict = verdictFromEvaluation(
    weightedScore,
    hasPrimaryQuranAnchor,
    unknownCorpusIds.length + unknownOntologyIds.length,
  );

  const domainResolution = resolveOntologyForDomain(input.domain);
  const requiredControls = Array.from(
    new Set([
      ...verifiedOntology.flatMap((n) => n.enforceableControls),
      ...domainResolution.controls.slice(0, 3),
    ]),
  );

  const recommendations: string[] = [];
  if (!hasPrimaryQuranAnchor) {
    const suggested = domainResolution.primaryQuranEntries[0];
    recommendations.push(
      `Wajib melampirkan minimal 1 rujukan primer Al-Qur'an (rekomendasi domain ${input.domain}: ${suggested ? `${suggested.id} — ${suggested.reference}` : 'QUR-004-058'}).`,
    );
  }
  if (!hasComplementaryScripture) {
    const comp = domainResolution.complementaryEntries[0];
    recommendations.push(
      `Pertimbangkan menambahkan referensi pelengkap lintas-kitab (${comp ? `${comp.id} — ${comp.reference}` : 'TAU-EXO-18-21 / INJ-LUK-14-28'}) untuk memperkaya perspektif etika universal.`,
    );
  }
  if (verifiedOntology.length === 0) {
    recommendations.push(
      `Kaitkan minimal 1 node ontologi (${domainResolution.domain.ontologyAnchors.join(', ')}) agar kontrol teknis dapat ditegakkan otomatis.`,
    );
  }
  if (unknownCorpusIds.length > 0) {
    recommendations.push(
      `Hapus atau perbaiki ID korpus tidak terdaftar: ${unknownCorpusIds.join(', ')}.`,
    );
  }
  if (unknownOntologyIds.length > 0) {
    recommendations.push(
      `Hapus atau perbaiki ID ontologi tidak terdaftar: ${unknownOntologyIds.join(', ')}.`,
    );
  }
  for (const dim of SCORING_DIMENSIONS) {
    if (input.scores[dim.id] < 3.5) {
      recommendations.push(
        `Tingkatkan dimensi ${dim.label} (${input.scores[dim.id]}/5) melalui kontrol ${dim.ontologyAnchor}.`,
      );
    }
  }
  if (recommendations.length === 0) {
    recommendations.push(
      `Memenuhi standar CRAFT Divine Corpus & Scoring Matrix (${weightedScore}/100, Grade ${grade}). Siap dieksekusi dengan Local & CI Gate.`,
    );
  }

  return {
    evaluatedAt: nowIso,
    title: input.title,
    workType: input.workType,
    domain: input.domain,
    scores: input.scores,
    weightedScore,
    rawScore,
    corpusPenalty,
    grade,
    verdict,
    hasPrimaryQuranAnchor,
    hasComplementaryScripture,
    verifiedCorpus,
    unknownCorpusIds,
    verifiedOntology,
    unknownOntologyIds,
    requiredControls,
    recommendations,
  };
}

/**
 * Verifies integrity of the 4-scripture dataset, ontology links,
 * and every Plan + Task's `corpusRef` & Scoring Matrix compliance.
 */
export function verifyCorpusAndPlanTaskCompliance(
  plans: PlanDocument[],
  tasks: TaskDocument[],
): CorpusVerificationSummary {
  const errors: string[] = [];
  const counts = getScriptureCounts();

  // 1. Dataset & Ontology structural invariants
  if (counts.quran < 10) {
    errors.push(`Al-Qur'an primary dataset requires at least 10 entries (found ${counts.quran}).`);
  }
  for (const sc of ['taurat', 'zabur', 'injil'] as const) {
    if (counts[sc] < 3) {
      errors.push(`Complementary scripture "${sc}" requires at least 3 entries (found ${counts[sc]}).`);
    }
  }

  for (const entry of ALL_CORPUS_ENTRIES) {
    for (const ontId of entry.ontologyIds) {
      if (!ontologyById.has(ontId)) {
        errors.push(`Corpus entry ${entry.id} references unknown ontology node ${ontId}.`);
      }
    }
    for (const qId of entry.harmonizesWithQuranIds) {
      const target = corpusById.get(qId);
      if (!target || target.scripture !== 'quran') {
        errors.push(`Corpus entry ${entry.id} harmonizes with invalid Al-Qur'an ID ${qId}.`);
      }
    }
  }

  for (const node of DIVINE_ONTOLOGY_NODES) {
    if (node.primaryQuranIds.length === 0) {
      errors.push(`Ontology node ${node.id} must link to at least 1 Al-Qur'an primary entry.`);
    }
    for (const qId of node.primaryQuranIds) {
      const target = corpusById.get(qId);
      if (!target || target.scripture !== 'quran') {
        errors.push(`Ontology node ${node.id} has invalid primaryQuranId ${qId}.`);
      }
    }
    for (const cId of node.complementaryCorpusIds) {
      const target = corpusById.get(cId);
      if (!target || target.role !== 'complementary') {
        errors.push(`Ontology node ${node.id} has invalid complementaryCorpusId ${cId}.`);
      }
    }
    for (const rel of node.relations) {
      if (!ontologyById.has(rel.targetId)) {
        errors.push(`Ontology node ${node.id} relation points to unknown node ${rel.targetId}.`);
      }
    }
  }

  // 2. Plan & Task Corpus + Scoring Matrix compliance check
  const validateBinding = (
    kind: 'Plan' | 'Task',
    id: string,
    binding: CorpusReferenceBinding | undefined,
  ): { compliant: boolean; score: number } => {
    if (!binding) {
      errors.push(`${kind} ${id} is missing mandatory corpusRef & scoringMatrix binding.`);
      return { compliant: false, score: 0 };
    }
    let hasQuran = false;
    for (const cId of binding.corpusIds) {
      const entry = corpusById.get(cId);
      if (!entry) {
        errors.push(`${kind} ${id} cites unknown corpusId ${cId}.`);
      } else if (entry.scripture === 'quran') {
        hasQuran = true;
      }
    }
    if (!hasQuran) {
      errors.push(`${kind} ${id} must cite at least 1 primary Al-Qur'an reference (QUR-*).`);
    }
    for (const ontId of binding.ontologyIds) {
      if (!ontologyById.has(ontId)) {
        errors.push(`${kind} ${id} references unknown ontologyId ${ontId}.`);
      }
    }

    const expectedScore = computeWeightedScore(binding.scoringMatrix);
    if (Math.abs(binding.scoringMatrix.weightedScore - expectedScore) > 0.2) {
      errors.push(
        `${kind} ${id} scoringMatrix.weightedScore (${binding.scoringMatrix.weightedScore}) drifts from deterministic formula (${expectedScore}).`,
      );
    }
    const expectedGrade = gradeFromScore(expectedScore);
    if (binding.scoringMatrix.grade !== expectedGrade) {
      errors.push(
        `${kind} ${id} scoringMatrix.grade (${binding.scoringMatrix.grade}) does not match score ${expectedScore} (expected ${expectedGrade}).`,
      );
    }
    if (expectedScore < MIN_PASSING_SCORE) {
      errors.push(
        `${kind} ${id} weightedScore (${expectedScore}) is below minimum enterprise threshold (${MIN_PASSING_SCORE}).`,
      );
    }

    const itemValid =
      hasQuran &&
      binding.corpusIds.every((c) => corpusById.has(c)) &&
      binding.ontologyIds.every((o) => ontologyById.has(o)) &&
      Math.abs(binding.scoringMatrix.weightedScore - expectedScore) <= 0.2 &&
      binding.scoringMatrix.grade === expectedGrade &&
      expectedScore >= MIN_PASSING_SCORE;

    return { compliant: itemValid, score: expectedScore };
  };

  let plansCompliant = 0;
  let tasksCompliant = 0;
  const allScores: number[] = [];

  for (const plan of plans) {
    const res = validateBinding('Plan', plan.id, plan.corpusRef);
    if (res.compliant) plansCompliant += 1;
    if (res.score > 0) allScores.push(res.score);
  }

  for (const task of tasks) {
    const res = validateBinding('Task', task.id, task.corpusRef);
    if (res.compliant) tasksCompliant += 1;
    if (res.score > 0) allScores.push(res.score);
  }

  const averageEnterpriseScore =
    allScores.length > 0
      ? Math.round((allScores.reduce((a, b) => a + b, 0) / allScores.length) * 10) / 10
      : 0;

  return {
    valid: errors.length === 0,
    totalEntries: ALL_CORPUS_ENTRIES.length,
    countsByScripture: counts,
    ontologyNodeCount: DIVINE_ONTOLOGY_NODES.length,
    plansChecked: plans.length,
    tasksChecked: tasks.length,
    plansCompliant,
    tasksCompliant,
    averageEnterpriseScore,
    enterpriseGrade: gradeFromScore(averageEnterpriseScore),
    errors,
  };
}

/**
 * Builds the full 8-Domain x 5-Dimension Enterprise Scoring Matrix
 * aggregated live across all governed Plans & Tasks.
 */
export function buildDomainMatrix(
  plans: PlanDocument[],
  tasks: TaskDocument[],
): DomainMatrixRow[] {
  type ItemWrap = { id: string; kind: 'plan' | 'task'; binding: CorpusReferenceBinding };
  const allItems: ItemWrap[] = [];
  for (const p of plans) {
    if (p.corpusRef) allItems.push({ id: p.id, kind: 'plan', binding: p.corpusRef });
  }
  for (const t of tasks) {
    if (t.corpusRef) allItems.push({ id: t.id, kind: 'task', binding: t.corpusRef });
  }

  return ENTERPRISE_DOMAINS.map((domainSpec) => {
    const matching = allItems.filter((item) => item.binding.domain === domainSpec.id);
    const planCount = matching.filter((i) => i.kind === 'plan').length;
    const taskCount = matching.filter((i) => i.kind === 'task').length;

    if (matching.length === 0) {
      // Baseline corpus readiness derived from ontological coverage in dataset
      const res = resolveOntologyForDomain(domainSpec.id);
      const baseline: ScoringMatrixScores = {
        corpusAlignment: res.primaryQuranEntries.length > 0 ? 4.2 : 3.0,
        amanahSecurity: 4.0,
        kitabahAuditability: 4.0,
        mizanPrecision: 4.0,
        ihsanImpact: 4.0,
      };
      const weightedScore = computeWeightedScore(baseline);
      return {
        domain: domainSpec,
        itemCount: 0,
        planCount: 0,
        taskCount: 0,
        dimensions: baseline,
        weightedScore,
        grade: gradeFromScore(weightedScore),
        verdict: 'CONDITIONAL_SHURA',
        primaryQuranCoverage: res.primaryQuranEntries.length > 0 ? 100 : 0,
        complementaryCoverage: res.complementaryEntries.length > 0 ? 100 : 0,
        linkedItemIds: [],
      };
    }

    const avg = (key: keyof ScoringMatrixScores) =>
      Math.round(
        (matching.reduce((acc, item) => acc + item.binding.scoringMatrix[key], 0) /
          matching.length) *
          100,
      ) / 100;

    const dimensions: ScoringMatrixScores = {
      corpusAlignment: avg('corpusAlignment'),
      amanahSecurity: avg('amanahSecurity'),
      kitabahAuditability: avg('kitabahAuditability'),
      mizanPrecision: avg('mizanPrecision'),
      ihsanImpact: avg('ihsanImpact'),
    };

    const weightedScore = computeWeightedScore(dimensions);
    const quranCovered = matching.filter((item) =>
      item.binding.corpusIds.some((id) => corpusById.get(id)?.scripture === 'quran'),
    ).length;
    const compCovered = matching.filter((item) =>
      item.binding.corpusIds.some((id) => corpusById.get(id)?.role === 'complementary'),
    ).length;

    return {
      domain: domainSpec,
      itemCount: matching.length,
      planCount,
      taskCount,
      dimensions,
      weightedScore,
      grade: gradeFromScore(weightedScore),
      verdict: verdictFromEvaluation(
        weightedScore,
        quranCovered === matching.length,
        0,
      ),
      primaryQuranCoverage: Math.round((quranCovered / matching.length) * 100),
      complementaryCoverage: Math.round((compCovered / matching.length) * 100),
      linkedItemIds: matching.map((m) => m.id),
    };
  });
}

export function buildDivineCorpusOverview(
  plans: PlanDocument[],
  tasks: TaskDocument[],
  nowIso: string = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
): DivineCorpusOverviewResponse {
  return {
    generatedAt: nowIso,
    datasetVersion: CORPUS_DATASET_VERSION,
    scriptureStats: getScriptureCounts(),
    totalEntries: ALL_CORPUS_ENTRIES.length,
    ontologyNodes: [...DIVINE_ONTOLOGY_NODES],
    corpusEntries: [...ALL_CORPUS_ENTRIES],
    dimensions: [...SCORING_DIMENSIONS],
    domains: [...ENTERPRISE_DOMAINS],
    domainMatrix: buildDomainMatrix(plans, tasks),
    verification: verifyCorpusAndPlanTaskCompliance(plans, tasks),
  };
}
