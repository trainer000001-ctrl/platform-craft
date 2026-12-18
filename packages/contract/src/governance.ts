import { z } from 'zod';
import { CorpusReferenceBindingSchema } from './corpus';

const isoUtcTimestamp = z
  .string()
  .regex(
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/,
    'Must be a valid ISO-8601 UTC timestamp (YYYY-MM-DDTHH:mm:ssZ)',
  );

export const PlanStatusSchema = z.enum([
  'draft',
  'approved',
  'in_progress',
  'completed',
  'archived',
]);
export type PlanStatus = z.infer<typeof PlanStatusSchema>;

export const TaskStatusSchema = z.enum([
  'backlog',
  'ready',
  'in_progress',
  'blocked',
  'review',
  'done',
]);
export type TaskStatus = z.infer<typeof TaskStatusSchema>;

export const TaskPrioritySchema = z.enum(['P0', 'P1', 'P2', 'P3']);
export type TaskPriority = z.infer<typeof TaskPrioritySchema>;

export const PlanDocumentSchema = z.object({
  $schema: z.string().optional(),
  schemaVersion: z.literal('1.0.0'),
  id: z.string().regex(/^PLAN-\d{4}-\d{3}$/, 'Plan ID must match PLAN-YYYY-NNN'),
  title: z.string().min(4).max(160),
  summary: z.string().min(10).max(600),
  owner: z.string().min(2).max(80),
  status: PlanStatusSchema,
  targetRelease: z.string().min(2).max(40),
  createdAt: isoUtcTimestamp,
  updatedAt: isoUtcTimestamp,
  adrRefs: z.array(z.string().regex(/^ADR-\d{4}$/)).default([]),
  taskIds: z.array(z.string().regex(/^TASK-\d{4}-\d{3}$/)).min(1),
  acceptanceCriteria: z.array(z.string().min(4)).min(1),
  requiredGates: z.array(z.enum(['local', 'ci', 'security', 'docs'])).min(1),
  corpusRef: CorpusReferenceBindingSchema.optional(),
});
export type PlanDocument = z.infer<typeof PlanDocumentSchema>;

export const TaskGateEvidenceSchema = z.object({
  gate: z.enum(['local', 'ci']),
  passed: z.boolean(),
  verifiedAt: isoUtcTimestamp,
  commitRef: z.string().min(4).max(64).optional(),
});

export const TaskDocumentSchema = z.object({
  $schema: z.string().optional(),
  schemaVersion: z.literal('1.0.0'),
  id: z.string().regex(/^TASK-\d{4}-\d{3}$/, 'Task ID must match TASK-YYYY-NNN'),
  planId: z.string().regex(/^PLAN-\d{4}-\d{3}$/, 'planId must match PLAN-YYYY-NNN'),
  title: z.string().min(4).max(160),
  description: z.string().min(8).max(600),
  addonScope: z.string().min(2).max(80),
  ownerAgent: z.string().min(2).max(80),
  priority: TaskPrioritySchema,
  status: TaskStatusSchema,
  createdAt: isoUtcTimestamp,
  updatedAt: isoUtcTimestamp,
  startedAt: isoUtcTimestamp.nullable().optional(),
  completedAt: isoUtcTimestamp.nullable().optional(),
  dependsOn: z.array(z.string().regex(/^TASK-\d{4}-\d{3}$/)).default([]),
  deliverables: z.array(z.string().min(2)).min(1),
  gateEvidence: z.array(TaskGateEvidenceSchema).default([]),
  corpusRef: CorpusReferenceBindingSchema.optional(),
});
export type TaskDocument = z.infer<typeof TaskDocumentSchema>;

export const DocsIndexEntrySchema = z.object({
  id: z.string().min(1),
  path: z.string().min(1),
  title: z.string().min(1),
  category: z.enum(['architecture', 'adr', 'agent-const', 'agent-rule', 'agent-skill', 'guide']),
  summary: z.string(),
  headings: z.array(z.string()),
  wordCount: z.number().int().nonnegative(),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
  updatedAt: isoUtcTimestamp,
});
export type DocsIndexEntry = z.infer<typeof DocsIndexEntrySchema>;

export const DocsIndexDocumentSchema = z.object({
  $schema: z.string().optional(),
  schemaVersion: z.literal('1.0.0'),
  generatedAt: isoUtcTimestamp,
  totalDocs: z.number().int().nonnegative(),
  categories: z.record(z.string(), z.number().int().nonnegative()),
  entries: z.array(DocsIndexEntrySchema),
});
export type DocsIndexDocument = z.infer<typeof DocsIndexDocumentSchema>;

export const BoundaryRuleSchema = z.object({
  id: z.string().min(2),
  description: z.string().min(4),
  sourceGlob: z.string().min(2),
  forbiddenImports: z.array(z.string().min(1)).min(1),
  severity: z.enum(['error', 'warning']).default('error'),
});

export const GovernancePolicySchema = z.object({
  $schema: z.string().optional(),
  schemaVersion: z.literal('1.0.0'),
  organization: z.string().min(2),
  updatedAt: isoUtcTimestamp,
  boundaryRules: z.array(BoundaryRuleSchema),
  requiredRootFiles: z.array(z.string()),
  requiredAgentRules: z.array(z.string()),
  requiredWorkflows: z.array(z.string()),
  addonPrefix: z.string().default('packages/addon-'),
});
export type GovernancePolicy = z.infer<typeof GovernancePolicySchema>;

export interface GateCheckResult {
  id: string;
  name: string;
  category: 'governance' | 'schema' | 'docs' | 'typecheck' | 'test' | 'build' | 'security';
  status: 'pass' | 'fail' | 'skipped';
  blocking: boolean;
  durationMs: number;
  detail: string;
}

export interface GateRunReport {
  schemaVersion: '1.0.0';
  scope: 'local' | 'ci';
  ranAt: string;
  passed: boolean;
  totalDurationMs: number;
  checks: GateCheckResult[];
}

export interface PlanTaskIntegrityResult {
  valid: boolean;
  errors: string[];
  stats: {
    planCount: number;
    taskCount: number;
    linkedPairs: number;
    completedTasks: number;
  };
}

export interface AgentDocSummary {
  id: string;
  path: string;
  kind: 'constitution' | 'rule' | 'skill';
  title: string;
  summary: string;
  content: string;
}

export interface WorkflowPipelineInfo {
  id: string;
  file: string;
  name: string;
  triggers: string[];
  jobs: string[];
}

export const AdrFrontmatterSchema = z.object({
  id: z.string().regex(/^ADR-\d{4}$/, 'ADR id must match ADR-NNNN'),
  title: z.string().min(6).max(160),
  status: z.enum(['Proposed', 'Accepted', 'Superseded', 'Deprecated']),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'ADR date must match YYYY-MM-DD'),
  owners: z.array(z.string().min(2).max(100)).min(1),
  planRefs: z.array(z.string().regex(/^PLAN-\d{4}-\d{3}$/)).min(1),
  corpusAnchors: z
    .array(z.string().regex(/^(QUR|TAU|ZAB|INJ)-[A-Z0-9-]+$/))
    .min(1)
    .refine((arr) => arr.some((id) => id.startsWith('QUR-')), {
      message: 'corpusAnchors must contain at least one primary QUR-* Al-Qur’an anchor',
    }),
  ontologyNodes: z.array(z.string().regex(/^ONT-[A-Z0-9-]+$/)).min(1),
  supersedes: z.array(z.string().regex(/^ADR-\d{4}$/)).optional(),
  extends: z.array(z.string().regex(/^ADR-\d{4}$/)).optional(),
});
export type AdrFrontmatter = z.infer<typeof AdrFrontmatterSchema>;

export const DocFrontmatterSchema = z.object({
  id: z.string().regex(/^DOC-[A-Z0-9-]+$/, 'Doc id must match DOC-[A-Z0-9-]+'),
  title: z.string().min(6).max(160),
  category: z.enum(['architecture', 'guide', 'specification', 'audit', 'strategy', 'governance']),
  status: z.enum(['Active', 'Draft', 'Archived']),
  owner: z.string().min(2).max(100),
  updatedAt: isoUtcTimestamp,
  planRefs: z.array(z.string().regex(/^PLAN-\d{4}-\d{3}$/)).min(1),
  adrRefs: z.array(z.string().regex(/^ADR-\d{4}$/)).default([]),
  corpusAnchors: z
    .array(z.string().regex(/^(QUR|TAU|ZAB|INJ)-[A-Z0-9-]+$/))
    .min(1)
    .refine((arr) => arr.some((id) => id.startsWith('QUR-')), {
      message: 'corpusAnchors must contain at least one primary QUR-* Al-Qur’an anchor',
    }),
  ontologyNodes: z.array(z.string().regex(/^ONT-[A-Z0-9-]+$/)).min(1),
});
export type DocFrontmatter = z.infer<typeof DocFrontmatterSchema>;

export interface DocsAuditItem {
  path: string;
  kind: 'adr' | 'doc';
  id: string;
  title: string;
  status: string;
  valid: boolean;
  wordCount: number;
  planRefs: string[];
  adrRefs: string[];
  corpusAnchors: string[];
  ontologyNodes: string[];
  requiredSectionsOk: boolean;
  linksOk: boolean;
  placeholdersOk: boolean;
  errors: string[];
}

export interface DocsAuditReport {
  valid: boolean;
  auditedAt: string;
  totalAudited: number;
  adrsChecked: number;
  adrsPassed: number;
  docsChecked: number;
  docsPassed: number;
  complianceRate: number;
  errors: string[];
  items: DocsAuditItem[];
}

export interface EnterpriseGovernanceOverview {
  generatedAt: string;
  policy: GovernancePolicy;
  plans: PlanDocument[];
  tasks: TaskDocument[];
  integrity: PlanTaskIntegrityResult;
  docsIndex: DocsIndexDocument | null;
  docsAudit: DocsAuditReport;
  agentDocs: AgentDocSummary[];
  workflows: WorkflowPipelineInfo[];
  lastGateReport: GateRunReport;
}

export function validatePlanTaskIntegrity(
  plans: PlanDocument[],
  tasks: TaskDocument[],
): PlanTaskIntegrityResult {
  const errors: string[] = [];
  const planMap = new Map<string, PlanDocument>();
  const taskMap = new Map<string, TaskDocument>();

  for (const plan of plans) {
    if (planMap.has(plan.id)) {
      errors.push(`Duplicate plan ID: ${plan.id}`);
    }
    planMap.set(plan.id, plan);
    if (Date.parse(plan.updatedAt) < Date.parse(plan.createdAt)) {
      errors.push(`Plan ${plan.id} has updatedAt earlier than createdAt.`);
    }
  }

  for (const task of tasks) {
    if (taskMap.has(task.id)) {
      errors.push(`Duplicate task ID: ${task.id}`);
    }
    taskMap.set(task.id, task);
    if (Date.parse(task.updatedAt) < Date.parse(task.createdAt)) {
      errors.push(`Task ${task.id} has updatedAt earlier than createdAt.`);
    }
    if (task.startedAt && Date.parse(task.startedAt) < Date.parse(task.createdAt)) {
      errors.push(`Task ${task.id} has startedAt earlier than createdAt.`);
    }
    if (task.completedAt) {
      if (Date.parse(task.completedAt) < Date.parse(task.createdAt)) {
        errors.push(`Task ${task.id} has completedAt earlier than createdAt.`);
      }
      if (task.startedAt && Date.parse(task.completedAt) < Date.parse(task.startedAt)) {
        errors.push(`Task ${task.id} has completedAt earlier than startedAt.`);
      }
    }
    if (task.status === 'done' && !task.completedAt) {
      errors.push(`Task ${task.id} is marked done without a completedAt timestamp.`);
    }
  }

  let linkedPairs = 0;

  // Plan -> Task checks
  for (const plan of plans) {
    const seen = new Set<string>();
    for (const taskId of plan.taskIds) {
      if (seen.has(taskId)) {
        errors.push(`Plan ${plan.id} lists duplicate taskId ${taskId}.`);
        continue;
      }
      seen.add(taskId);
      const task = taskMap.get(taskId);
      if (!task) {
        errors.push(`Plan ${plan.id} references missing task ${taskId}.`);
      } else if (task.planId !== plan.id) {
        errors.push(
          `Link mismatch: Plan ${plan.id} references ${taskId}, but ${taskId}.planId is ${task.planId}.`,
        );
      } else {
        linkedPairs += 1;
      }
    }
  }

  // Task -> Plan & Dependency checks
  for (const task of tasks) {
    const plan = planMap.get(task.planId);
    if (!plan) {
      errors.push(`Task ${task.id} references missing plan ${task.planId}.`);
    } else if (!plan.taskIds.includes(task.id)) {
      errors.push(
        `Unregistered back-reference: Task ${task.id} points to ${task.planId}, but ${task.planId}.taskIds does not include ${task.id}.`,
      );
    }

    for (const depId of task.dependsOn) {
      if (depId === task.id) {
        errors.push(`Task ${task.id} cannot depend on itself.`);
      } else if (!taskMap.has(depId)) {
        errors.push(`Task ${task.id} depends on unknown task ${depId}.`);
      }
    }
  }

  // Cycle detection across task.dependsOn
  const state = new Map<string, 0 | 1 | 2>();
  const visit = (id: string, trail: string[]) => {
    const st = state.get(id) ?? 0;
    if (st === 1) {
      errors.push(`Cyclic task dependency detected: ${[...trail, id].join(' -> ')}`);
      return;
    }
    if (st === 2) return;
    state.set(id, 1);
    const task = taskMap.get(id);
    if (task) {
      for (const dep of task.dependsOn) {
        if (taskMap.has(dep)) {
          visit(dep, [...trail, id]);
        }
      }
    }
    state.set(id, 2);
  };

  for (const task of tasks) {
    if ((state.get(task.id) ?? 0) === 0) {
      visit(task.id, []);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    stats: {
      planCount: plans.length,
      taskCount: tasks.length,
      linkedPairs,
      completedTasks: tasks.filter((t) => t.status === 'done').length,
    },
  };
}
