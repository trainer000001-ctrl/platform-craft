import { z } from 'zod';

export const ScriptureSourceSchema = z.enum(['quran', 'taurat', 'zabur', 'injil']);
export type ScriptureSource = z.infer<typeof ScriptureSourceSchema>;

export const CorpusRoleSchema = z.enum(['primary_criterion', 'complementary']);
export type CorpusRole = z.infer<typeof CorpusRoleSchema>;

export const DomainIdSchema = z.enum([
  'governance',
  'architecture',
  'finance',
  'intelligence',
  'operations',
  'relationships',
  'strategy',
  'ethics',
]);
export type DomainId = z.infer<typeof DomainIdSchema>;

export const ScoringDimensionIdSchema = z.enum([
  'corpusAlignment',
  'amanahSecurity',
  'kitabahAuditability',
  'mizanPrecision',
  'ihsanImpact',
]);
export type ScoringDimensionId = z.infer<typeof ScoringDimensionIdSchema>;

export const OntologyPillarSchema = z.enum([
  'governance',
  'ledger',
  'verification',
  'excellence',
]);
export type OntologyPillar = z.infer<typeof OntologyPillarSchema>;

export const ScoringGradeSchema = z.enum(['S', 'A', 'B', 'C', 'D']);
export type ScoringGrade = z.infer<typeof ScoringGradeSchema>;

export const ScoringVerdictSchema = z.enum([
  'APPROVED',
  'CONDITIONAL_SHURA',
  'REJECTED',
]);
export type ScoringVerdict = z.infer<typeof ScoringVerdictSchema>;

export const ScoringMatrixScoresSchema = z.object({
  corpusAlignment: z.number().min(0).max(5),
  amanahSecurity: z.number().min(0).max(5),
  kitabahAuditability: z.number().min(0).max(5),
  mizanPrecision: z.number().min(0).max(5),
  ihsanImpact: z.number().min(0).max(5),
});
export type ScoringMatrixScores = z.infer<typeof ScoringMatrixScoresSchema>;

export const CorpusReferenceBindingSchema = z.object({
  domain: DomainIdSchema,
  corpusIds: z
    .array(z.string().regex(/^(QUR|TAU|ZAB|INJ)-[A-Z0-9-]+$/))
    .min(1),
  ontologyIds: z
    .array(z.string().regex(/^ONT-[A-Z]+$/))
    .min(1),
  scoringMatrix: ScoringMatrixScoresSchema.extend({
    weightedScore: z.number().min(0).max(100),
    grade: ScoringGradeSchema,
  }),
  rationale: z.string().min(8).max(400),
});
export type CorpusReferenceBinding = z.infer<typeof CorpusReferenceBindingSchema>;

export interface CorpusEntryDto {
  id: string;
  scripture: ScriptureSource;
  scriptureLabel: string;
  role: CorpusRole;
  reference: string;
  title: string;
  principleTerm: string;
  summaryId: string;
  summaryEn: string;
  operationalMandate: string;
  domains: DomainId[];
  ontologyIds: string[];
  harmonizesWithQuranIds: string[];
  authorityWeight: number;
}

export interface OntologyRelationDto {
  targetId: string;
  type: 'GOVERNS' | 'REINFORCES' | 'REQUIRES' | 'MEASURES' | 'VALIDATES';
  description: string;
}

export interface OntologyNodeDto {
  id: string;
  arabicTerm: string;
  latinName: string;
  pillar: OntologyPillar;
  definitionId: string;
  definitionEn: string;
  primaryQuranIds: string[];
  complementaryCorpusIds: string[];
  mappedDomains: DomainId[];
  enforceableControls: string[];
  relations: OntologyRelationDto[];
}

export interface ScoringDimensionSpec {
  id: ScoringDimensionId;
  label: string;
  labelId: string;
  weight: number;
  ontologyAnchor: string;
  description: string;
}

export interface DomainSpec {
  id: DomainId;
  label: string;
  labelId: string;
  weight: number;
  ontologyAnchors: string[];
  description: string;
}

export const WorkItemScoreInputSchema = z.object({
  title: z.string().trim().min(3).max(160),
  workType: z.enum(['plan', 'task', 'agent_action', 'adr', 'proposal']).default('proposal'),
  domain: DomainIdSchema,
  corpusIds: z.array(z.string().trim().min(3)).default([]),
  ontologyIds: z.array(z.string().trim().min(3)).default([]),
  scores: ScoringMatrixScoresSchema,
  notes: z.string().trim().max(500).optional().default(''),
});
export type WorkItemScoreInput = z.infer<typeof WorkItemScoreInputSchema>;

export interface WorkItemScoreResult {
  evaluatedAt: string;
  title: string;
  workType: WorkItemScoreInput['workType'];
  domain: DomainId;
  scores: ScoringMatrixScores;
  weightedScore: number;
  rawScore: number;
  corpusPenalty: number;
  grade: ScoringGrade;
  verdict: ScoringVerdict;
  hasPrimaryQuranAnchor: boolean;
  hasComplementaryScripture: boolean;
  verifiedCorpus: CorpusEntryDto[];
  unknownCorpusIds: string[];
  verifiedOntology: OntologyNodeDto[];
  unknownOntologyIds: string[];
  requiredControls: string[];
  recommendations: string[];
}

export interface DomainMatrixRow {
  domain: DomainSpec;
  itemCount: number;
  planCount: number;
  taskCount: number;
  dimensions: ScoringMatrixScores;
  weightedScore: number;
  grade: ScoringGrade;
  verdict: ScoringVerdict;
  primaryQuranCoverage: number;
  complementaryCoverage: number;
  linkedItemIds: string[];
}

export interface CorpusVerificationSummary {
  valid: boolean;
  totalEntries: number;
  countsByScripture: Record<ScriptureSource, number>;
  ontologyNodeCount: number;
  plansChecked: number;
  tasksChecked: number;
  plansCompliant: number;
  tasksCompliant: number;
  averageEnterpriseScore: number;
  enterpriseGrade: ScoringGrade;
  errors: string[];
}

export interface DivineCorpusOverviewResponse {
  generatedAt: string;
  datasetVersion: string;
  scriptureStats: Record<ScriptureSource, number>;
  totalEntries: number;
  ontologyNodes: OntologyNodeDto[];
  corpusEntries: CorpusEntryDto[];
  dimensions: ScoringDimensionSpec[];
  domains: DomainSpec[];
  domainMatrix: DomainMatrixRow[];
  verification: CorpusVerificationSummary;
}
