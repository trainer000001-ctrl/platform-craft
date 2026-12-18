import type { EntityManager, EntitySchema } from '@mikro-orm/core';
import type {
  ActionMetadata,
  ActivityCategory,
  AddonManifest,
  AddonNavItem,
  CoreLayerId,
  FieldMetadata,
  ModelMetadata,
  ModelViewConfig,
  SmartButtonMetadata,
} from '@craft/contract';
import type { CraftEnv } from './craftEnv';
import type { CraftRecordset } from './recordset';

export const DEFAULT_COMPANY_ID = 'rocksoul-dx';
export const BOOT_ISO_TIMESTAMP = '2026-12-18T00:00:00Z';

export interface MagicAuditFields {
  companyId: string;
  active: boolean;
  createUid: string;
  createDate: string;
  writeUid: string;
  writeDate: string;
}

export const MAGIC_PROPERTY_DEFS = {
  companyId: { type: 'string', default: DEFAULT_COMPANY_ID },
  active: { type: 'boolean', default: true },
  createUid: { type: 'string', default: 'user-system' },
  createDate: { type: 'string', default: BOOT_ISO_TIMESTAMP },
  writeUid: { type: 'string', default: 'user-system' },
  writeDate: { type: 'string', default: BOOT_ISO_TIMESTAMP },
} as const;

export function makeMagicDefaults(
  companyId = DEFAULT_COMPANY_ID,
  uid = 'user-system',
): MagicAuditFields {
  const now = new Date().toISOString();
  return {
    companyId,
    active: true,
    createUid: uid,
    createDate: now,
    writeUid: uid,
    writeDate: now,
  };
}

export type AccessOperation = 'read' | 'write' | 'create' | 'unlink';

export class AccessDeniedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AccessDeniedError';
  }
}

export class ValidationError extends Error {
  public readonly errors: Record<string, string>;

  constructor(message: string, errors: Record<string, string> = {}) {
    super(message);
    this.name = 'ValidationError';
    this.errors = errors;
  }
}

export interface FieldDescriptor extends Omit<FieldMetadata, 'name'> {
  name?: string;
  /** Optional explicit MikroORM nullable override */
  nullable?: boolean;
  /** Optional explicit MikroORM column name override */
  columnKey?: string;
}

export type MroSuperFn<TResult = unknown> = (...args: unknown[]) => Promise<TResult>;

export type ModelMethodHandler = (
  self: CraftRecordset,
  superFn: MroSuperFn,
  ...args: unknown[]
) => Promise<unknown> | unknown;

export type RecordComputeFn = (
  self: CraftRecordset,
  superFn: MroSuperFn<void>,
) => Promise<Record<string, unknown> | void> | Record<string, unknown> | void;

export type RecordOnchangeOutcome = {
  values: Record<string, unknown>;
  warnings?: string[];
};

export type RecordOnchangeFn = (
  ctx: {
    values: Record<string, unknown>;
    lines?: Record<string, unknown>[];
    changedField?: string;
    env: CraftEnv;
    em: EntityManager;
  },
  superFn?: MroSuperFn<RecordOnchangeOutcome>,
) => Promise<RecordOnchangeOutcome> | RecordOnchangeOutcome;

export type RecordComputeHook = (ctx: {
  record: Record<string, unknown>;
  lines?: Record<string, unknown>[];
  env: CraftEnv;
  em: EntityManager;
}) => Promise<Record<string, unknown> | void> | Record<string, unknown> | void;

export type RecordOnchangeHook = (ctx: {
  values: Record<string, unknown>;
  lines?: Record<string, unknown>[];
  changedField?: string;
  env: CraftEnv;
  em: EntityManager;
}) => Promise<RecordOnchangeOutcome> | RecordOnchangeOutcome;

export type RecordBeforePersistHook = (ctx: {
  candidate: Record<string, unknown>;
  isCreate: boolean;
  one2many: Record<string, Record<string, unknown>[]>;
  beforeSnapshot?: Record<string, unknown> | null;
  env: CraftEnv;
  em: EntityManager;
}) => Promise<void> | void;

export interface ModelConstraintDef {
  name?: string;
  fields: string[];
  check: (
    records: Record<string, unknown>[],
    env: CraftEnv,
  ) => Promise<void> | void;
}

export interface CraftModelDef {
  kind: 'craft.model';
  model: string;
  addonName: string;
  tableName?: string;
  entityName?: string;
  /** Optional explicit MikroORM EntitySchema (e.g. shared table with discriminator filter) */
  entity?: EntitySchema<any>;
  /** Additional SQLite columns not exposed as UI fields (e.g. domain discriminator, sparklineJson) */
  extraColumns?: Record<string, Record<string, unknown>>;
  navId: ModelMetadata['navId'];
  title: string;
  singularTitle: string;
  subtitle: string;
  layer: CoreLayerId;
  accent: ModelMetadata['accent'];
  icon: string;
  archetype?: 'model' | 'transient' | 'abstract';
  inherit?: string[];
  inherits?: Record<string, string>;
  sequenceCode?: string;
  hasThread?: boolean;
  supportsArchive?: boolean;
  companyScoped?: boolean;
  filter?: Record<string, unknown>;
  defaultValues?: Record<string, unknown>;
  fields: Record<string, FieldDescriptor>;
  view: ModelViewConfig;
  actions?: ActionMetadata[];
  smartButtons?: SmartButtonMetadata[];
  methods?: Record<string, ModelMethodHandler>;
  computeHook?: RecordComputeHook;
  onchangeHook?: RecordOnchangeHook;
  beforePersistHook?: RecordBeforePersistHook;
  constrains?: ModelConstraintDef[];
}

export interface ModelExtensionDescriptor {
  kind?: 'craft.model.extension';
  inheritModel: string;
  addonName: string;
  addFields?: FieldMetadata[];
  fields?: Record<string, FieldDescriptor>;
  addActions?: ActionMetadata[];
  addSmartButtons?: SmartButtonMetadata[];
  defaultValues?: Record<string, unknown>;
  methods?: Record<string, ModelMethodHandler>;
  computeHook?: RecordComputeHook;
  onchangeHook?: RecordOnchangeHook;
  beforePersistHook?: RecordBeforePersistHook;
  constrains?: ModelConstraintDef[];
}

export interface RegisteredModelBinding {
  metadata: ModelMetadata;
  entity: EntitySchema<any>;
  autoCompiledEntity: boolean;
  tableName: string;
  entityName: string;
  extraColumns: Record<string, Record<string, unknown>>;
  addonName: string;
  filter?: Record<string, unknown>;
  defaultValues: Record<string, unknown>;
  companyScoped: boolean;
  computeHooks: RecordComputeHook[];
  onchangeHooks: RecordOnchangeHook[];
  beforePersistHooks: RecordBeforePersistHook[];
  constrains: ModelConstraintDef[];
  methods: Map<string, ModelMethodHandler[]>;
  extensions: Array<{ addonName: string; addedFields: string[] }>;
}

export interface ActivityLogInput {
  title: string;
  detail: string;
  category: ActivityCategory;
  accent: 'amber' | 'cyan' | 'magenta' | 'lime' | 'blue';
  iconType: 'workflow' | 'agent' | 'customer' | 'resource' | 'finance' | 'system';
  companyId?: string;
}

export interface AddonActionContext {
  em: EntityManager;
  env?: CraftEnv;
  model: string;
  actionName: string;
  recordId?: string;
  payload: Record<string, unknown>;
  logActivity: (input: ActivityLogInput) => Promise<void>;
}

export interface AddonModelBinding {
  metadata?: ModelMetadata;
  entity?: EntitySchema<any>;
  definition?: CraftModelDef;
  filter?: Record<string, unknown>;
  defaultValues?: Record<string, unknown>;
  companyScoped?: boolean;
  computeHook?: RecordComputeHook;
  onchangeHook?: RecordOnchangeHook;
}

export interface AddonModule {
  manifest: AddonManifest;
  /** Optional explicit non-model entities (like ir.*, res.*, organization, workspace) */
  entities?: EntitySchema<any>[];
  models: Array<AddonModelBinding | CraftModelDef>;
  extensions?: ModelExtensionDescriptor[];
  navigation: AddonNavItem[];
  seed: (em: EntityManager, env?: CraftEnv) => Promise<void>;
  executeAction?: (ctx: AddonActionContext) => Promise<Record<string, unknown> | null>;
}

export interface SystemModelSchemas {
  irModelAccess?: EntitySchema<any>;
  irRule?: EntitySchema<any>;
  irSequence?: EntitySchema<any>;
  irAuditLog?: EntitySchema<any>;
  irAuditLogLine?: EntitySchema<any>;
  mailMessage?: EntitySchema<any>;
  mailTrackingValue?: EntitySchema<any>;
  irAttachment?: EntitySchema<any>;
  irModelData?: EntitySchema<any>;
}

export type ActivityLoggerFn = (input: ActivityLogInput) => Promise<void>;
