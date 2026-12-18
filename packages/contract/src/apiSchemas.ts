import { z } from 'zod';
import { DomainIdSchema, ScriptureSourceSchema } from './corpus';

export const CRAFT_OS_VERSION = '2.0.0';

export const SafeIdentifierSchema = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .regex(/^[a-zA-Z0-9._-]+$/, 'Identifier may contain only letters, digits, ".", "_", and "-".');

export const WorkspaceCreateInputSchema = z.object({
  name: z.string().trim().min(1).max(60),
  icon: z
    .enum(['company', 'engineering', 'product', 'operations', 'growth', 'finance'])
    .default('product'),
});
export type WorkspaceCreateInput = z.infer<typeof WorkspaceCreateInputSchema>;

export const ModelActionInputSchema = z.object({
  payload: z.record(z.string(), z.unknown()).optional().default({}),
});
export type ModelActionInput = z.infer<typeof ModelActionInputSchema>;

export const GateRunInputSchema = z.object({
  scope: z.enum(['local', 'ci']).optional().default('local'),
});
export type GateRunInput = z.infer<typeof GateRunInputSchema>;

export const CorpusSearchQuerySchema = z.object({
  q: z.string().trim().max(120).optional().default(''),
  scripture: z.union([z.literal('all'), ScriptureSourceSchema]).optional().default('all'),
  domain: z.union([z.literal('all'), DomainIdSchema]).optional().default('all'),
  ontology: z
    .union([z.literal('all'), z.string().regex(/^ONT-[A-Z]+$/)])
    .optional()
    .default('all'),
});
export type CorpusSearchQuery = z.infer<typeof CorpusSearchQuerySchema>;

export const AgentExecuteInputSchema = z.object({
  objective: z.string().trim().min(5, 'Objective must be at least 5 characters.').max(600),
  domainId: DomainIdSchema.optional(),
});
export type AgentExecuteInput = z.infer<typeof AgentExecuteInputSchema>;

export const AgentApplyActionInputSchema = z.object({
  proposalId: SafeIdentifierSchema.optional(),
  title: z.string().trim().min(3).max(160),
  operation: z.enum(['web_save', 'action', 'chatter']),
  model: SafeIdentifierSchema,
  recordId: SafeIdentifierSchema.optional(),
  actionName: SafeIdentifierSchema.optional(),
  values: z.record(z.string(), z.unknown()).optional().default({}),
  chatterBody: z.string().trim().max(2000).optional(),
});
export type AgentApplyActionInput = z.infer<typeof AgentApplyActionInputSchema>;

export const DecisionAuditQuerySchema = z.object({
  q: z.string().trim().max(120).optional().default(''),
  source: z
    .enum(['all', 'agent', 'workflow', 'finance', 'governance'])
    .optional()
    .default('all'),
  verdict: z
    .enum(['all', 'APPROVED', 'REVIEW_REQUIRED', 'BLOCKED'])
    .optional()
    .default('all'),
});
export type DecisionAuditQuery = z.infer<typeof DecisionAuditQuerySchema>;

export const AuthLoginInputSchema = z.object({
  login: z.string().trim().min(2).max(100),
  password: z.string().min(6).max(128),
  companyId: SafeIdentifierSchema.optional(),
});
export type AuthLoginInput = z.infer<typeof AuthLoginInputSchema>;

export const AuthClaimAdminInputSchema = z.object({
  login: z.string().trim().min(2).max(100).default('admin@rocksoul.io'),
  name: z.string().trim().min(2).max(100).default('Executive Admin'),
  password: z.string().min(8, 'Admin password must be at least 8 characters.').max(128),
  companyId: SafeIdentifierSchema.optional(),
});
export type AuthClaimAdminInput = z.infer<typeof AuthClaimAdminInputSchema>;

export const AuthDemoLoginInputSchema = z.object({
  login: z.string().trim().min(2).max(100).default('admin@rocksoul.io'),
  companyId: SafeIdentifierSchema.optional(),
});
export type AuthDemoLoginInput = z.infer<typeof AuthDemoLoginInputSchema>;

export const One2manyCommandSchema = z.object({
  op: z.enum(['create', 'update', 'delete']),
  id: SafeIdentifierSchema.optional(),
  values: z.record(z.string(), z.unknown()).optional(),
});

export const WebSearchReadInputSchema = z.object({
  domain: z.array(z.unknown()).optional().default([]),
  search: z.string().max(120).optional().default(''),
  order: z.string().max(64).optional(),
  limit: z.number().int().min(1).max(200).optional().default(100),
  offset: z.number().int().min(0).max(5000).optional().default(0),
  groupBy: SafeIdentifierSchema.optional(),
  includeArchived: z.boolean().optional().default(false),
});

export const WebSaveInputSchema = z.object({
  id: SafeIdentifierSchema.nullable().optional(),
  values: z.record(z.string(), z.unknown()),
  one2many: z.record(z.string(), z.array(One2manyCommandSchema)).optional(),
});

export const OnchangeInputSchema = z.object({
  id: SafeIdentifierSchema.nullable().optional(),
  values: z.record(z.string(), z.unknown()),
  one2many: z.record(z.string(), z.array(One2manyCommandSchema)).optional(),
  changedField: SafeIdentifierSchema.optional(),
});

export const ReadGroupInputSchema = z.object({
  domain: z.array(z.unknown()).optional().default([]),
  groupBy: z.array(SafeIdentifierSchema).min(1).max(3),
  measures: z.array(SafeIdentifierSchema).min(1).max(5),
  includeArchived: z.boolean().optional().default(false),
});

export const UnlinkInputSchema = z.object({
  ids: z.array(SafeIdentifierSchema).min(1).max(50),
  mode: z.enum(['archive', 'unlink']).default('archive'),
});

export const ChatterPostInputSchema = z.object({
  body: z.string().trim().min(1).max(2000),
  messageType: z.enum(['comment', 'notification']).optional().default('comment'),
});

export const ActivityScheduleInputSchema = z.object({
  activityType: z.string().trim().min(1).max(60).default('Review'),
  summary: z.string().trim().min(1).max(200),
  note: z.string().trim().max(1000).optional().default(''),
  dueDate: z.string().trim().min(4).max(32),
  assignedUserName: z.string().trim().min(1).max(80).default('Finance Agent'),
});

export const FieldAuditQuerySchema = z.object({
  q: z.string().trim().max(120).optional().default(''),
  model: z.string().trim().max(64).optional().default('all'),
  method: z
    .enum(['all', 'create', 'write', 'unlink', 'archive', 'action'])
    .optional()
    .default('all'),
});
export type FieldAuditQuery = z.infer<typeof FieldAuditQuerySchema>;

export const AdminUserCreateInputSchema = z.object({
  login: z.string().trim().min(2).max(100),
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(120),
  password: z.string().min(8).max(128).optional(),
  companyId: SafeIdentifierSchema.default('rocksoul-dx'),
  allowedCompanyIds: z.array(SafeIdentifierSchema).min(1).default(['rocksoul-dx']),
  groupXmlIds: z.array(SafeIdentifierSchema).min(1).default(['group_viewer']),
});

export const AdminUserUpdateInputSchema = z.object({
  id: SafeIdentifierSchema,
  name: z.string().trim().min(2).max(100).optional(),
  companyId: SafeIdentifierSchema.optional(),
  allowedCompanyIds: z.array(SafeIdentifierSchema).min(1).optional(),
  groupXmlIds: z.array(SafeIdentifierSchema).min(1).optional(),
  active: z.boolean().optional(),
  password: z.string().min(8).max(128).optional(),
});

export const AdminAccessUpdateInputSchema = z.object({
  id: SafeIdentifierSchema,
  permRead: z.boolean(),
  permWrite: z.boolean(),
  permCreate: z.boolean(),
  permUnlink: z.boolean(),
});

export const AdminSequenceUpdateInputSchema = z.object({
  id: SafeIdentifierSchema,
  prefix: z.string().trim().min(1).max(32).optional(),
  padding: z.number().int().min(1).max(10).optional(),
  numberNext: z.number().int().min(1).max(9999999).optional(),
  active: z.boolean().optional(),
});

export const ALLOWED_ATTACHMENT_MIMETYPES = [
  'text/plain',
  'text/csv',
  'application/json',
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
] as const;

export const AttachmentUploadInputSchema = z.object({
  name: z.string().trim().min(1).max(140),
  resModel: SafeIdentifierSchema,
  resId: SafeIdentifierSchema,
  mimetype: z.enum(ALLOWED_ATTACHMENT_MIMETYPES),
  dataBase64: z.string().min(1).max(2_800_000),
});
export type AttachmentUploadInput = z.infer<typeof AttachmentUploadInputSchema>;

export const IrRuleCreateInputSchema = z.object({
  name: z.string().trim().min(2).max(120),
  model: z.string().trim().min(1).max(64),
  domainJson: z.string().trim().min(2).max(1000).default('[]'),
  groupsJson: z.string().trim().min(2).max(500).default('[]'),
  permRead: z.boolean().default(true),
  permWrite: z.boolean().default(true),
  permCreate: z.boolean().default(true),
  permUnlink: z.boolean().default(true),
  global: z.boolean().default(false),
  active: z.boolean().default(true),
});
export type IrRuleCreateInput = z.infer<typeof IrRuleCreateInputSchema>;

export const IrRuleUpdateInputSchema = z.object({
  id: SafeIdentifierSchema,
  name: z.string().trim().min(2).max(120).optional(),
  model: z.string().trim().min(1).max(64).optional(),
  domainJson: z.string().trim().min(2).max(1000).optional(),
  groupsJson: z.string().trim().min(2).max(500).optional(),
  permRead: z.boolean().optional(),
  permWrite: z.boolean().optional(),
  permCreate: z.boolean().optional(),
  permUnlink: z.boolean().optional(),
  global: z.boolean().optional(),
  active: z.boolean().optional(),
});
export type IrRuleUpdateInput = z.infer<typeof IrRuleUpdateInputSchema>;
