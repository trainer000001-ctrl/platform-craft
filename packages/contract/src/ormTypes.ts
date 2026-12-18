export type DomainOperator =
  | '='
  | '!='
  | '>'
  | '>='
  | '<'
  | '<='
  | 'in'
  | 'not in'
  | 'like'
  | 'ilike'
  | 'child_of';

export type DomainLeaf = [string, DomainOperator, unknown];
export type DomainCombinator = '&' | '|' | '!';
export type DomainNode = DomainCombinator | DomainLeaf;

export interface CraftEnvDto {
  uid: string;
  userLogin: string;
  userName: string;
  companyId: string;
  allowedCompanyIds: string[];
  groupXmlIds: string[];
  su: boolean;
}

export interface DemoAccountDto {
  id: string;
  login: string;
  name: string;
  roleLabel: string;
  groupXmlIds: string[];
}

export interface AuthStatusDto {
  adminClaimed: boolean;
  hasConfiguredUsers: boolean;
  envPasscodeConfigured: boolean;
  requiresSetup: boolean;
  demoMode: boolean;
  demoAccounts?: DemoAccountDto[];
  authenticated: boolean;
  user?: ResUserDto;
  env?: CraftEnvDto;
}

export interface AuthSessionDto {
  token: string;
  expiresAt: string;
  user: ResUserDto;
  env: CraftEnvDto;
}

export interface ResGroupDto {
  id: string;
  xmlId: string;
  name: string;
  category: string;
  comment: string;
}

export interface ResUserDto {
  id: string;
  login: string;
  name: string;
  email: string;
  companyId: string;
  allowedCompanyIds: string[];
  groupIds: string[];
  groupXmlIds: string[];
  loginEnabled: boolean;
  active: boolean;
  lastLoginAt?: string;
}

export interface IrModelAccessDto {
  id: string;
  name: string;
  model: string;
  groupId: string;
  groupXmlId: string;
  permRead: boolean;
  permWrite: boolean;
  permCreate: boolean;
  permUnlink: boolean;
}

export interface IrRuleDto {
  id: string;
  name: string;
  model: string;
  domainJson: string;
  groupsJson: string;
  permRead: boolean;
  permWrite: boolean;
  permCreate: boolean;
  permUnlink: boolean;
  global: boolean;
  active: boolean;
}

export interface IrModuleDto {
  id: string;
  name: string;
  displayName: string;
  version: string;
  category: string;
  state: 'installed' | 'uninstalled';
  depends: string[];
  models: string[];
  extensions: Array<{ baseModel: string; addedFields: string[] }>;
}

export interface IrModelSummaryDto {
  id: string;
  model: string;
  name: string;
  addonName: string;
  archetype: 'model' | 'transient' | 'abstract';
  inheritsFrom: string[];
  fieldCount: number;
  hasThread: boolean;
}

export interface IrSequenceDto {
  id: string;
  code: string;
  name: string;
  prefix: string;
  suffix: string;
  padding: number;
  numberNext: number;
  numberIncrement: number;
  active: boolean;
}

export interface IrCronDto {
  id: string;
  name: string;
  model: string;
  methodName: string;
  intervalNumber: number;
  intervalType: 'minutes' | 'hours' | 'days';
  active: boolean;
  lastRunAt?: string;
  lastStatus?: string;
}

export interface IrAttachmentDto {
  id: string;
  name: string;
  resModel: string;
  resId: string;
  mimetype: string;
  fileSize: number;
  checksum: string;
  companyId: string;
  createDate: string;
}

export interface SmartButtonCountDto {
  id: string;
  label: string;
  icon: string;
  targetModel: string;
  domainField: string;
  targetNavId?: string;
  count: number;
}

export interface FieldAuditLineDto {
  id: string;
  fieldName: string;
  fieldLabel: string;
  fieldType: string;
  oldValue: string;
  newValue: string;
}

export interface FieldAuditLogDto {
  id: string;
  timestamp: string;
  model: string;
  resId: string;
  recordName: string;
  method: 'create' | 'write' | 'unlink' | 'archive' | 'action';
  userId: string;
  userName: string;
  companyId: string;
  lines: FieldAuditLineDto[];
}

export interface MailTrackingValueDto {
  id: string;
  fieldName: string;
  fieldDesc: string;
  fieldType: string;
  oldValue: string;
  newValue: string;
}

export interface MailMessageDto {
  id: string;
  model: string;
  resId: string;
  authorId: string;
  authorName: string;
  messageType: 'comment' | 'notification' | 'tracking';
  subtype: string;
  body: string;
  createdAt: string;
  trackingValues: MailTrackingValueDto[];
}

export interface MailActivityDto {
  id: string;
  model: string;
  resId: string;
  activityType: string;
  summary: string;
  note: string;
  dueDate: string;
  assignedUserName: string;
  state: 'planned' | 'done';
  createdAt: string;
}

export interface RecordChatterDto {
  messages: MailMessageDto[];
  activities: MailActivityDto[];
  fieldAudits: FieldAuditLogDto[];
}

export interface RelationOptionDto {
  id: string;
  label: string;
  subtitle?: string;
}

export interface ModelPermissionsDto {
  read: boolean;
  write: boolean;
  create: boolean;
  unlink: boolean;
}

export interface GetViewsResponse {
  model: string;
  metadata: import('./types').ModelMetadata;
  permissions: ModelPermissionsDto;
  relations: Record<string, RelationOptionDto[]>;
  extensions: Array<{ addonName: string; addedFields: string[] }>;
}

export interface WebSearchReadRequest {
  domain?: DomainNode[];
  search?: string;
  order?: string;
  limit?: number;
  offset?: number;
  groupBy?: string;
  includeArchived?: boolean;
}

export interface WebSearchReadResponse {
  model: string;
  length: number;
  records: Record<string, unknown>[];
  relations: Record<string, Record<string, string>>;
  groups?: Array<{ key: string; count: number; aggregates: Record<string, number> }>;
}

export interface One2manyCommand {
  op: 'create' | 'update' | 'delete';
  id?: string;
  values?: Record<string, unknown>;
}

export interface WebSaveRequest {
  id?: string | null;
  values: Record<string, unknown>;
  one2many?: Record<string, One2manyCommand[]>;
}

export interface RecordDetailResponse {
  model: string;
  record: Record<string, unknown>;
  one2many: Record<string, Record<string, unknown>[]>;
  relations: Record<string, RelationOptionDto[]>;
  permissions: ModelPermissionsDto;
  chatter: RecordChatterDto;
  smartButtons?: SmartButtonCountDto[];
  attachments?: IrAttachmentDto[];
}

export interface OnchangeResponse {
  values: Record<string, unknown>;
  one2many?: Record<string, Record<string, unknown>[]>;
  warnings?: string[];
}

export interface ReadGroupRequest {
  domain?: DomainNode[];
  groupBy: string[];
  measures: string[];
  includeArchived?: boolean;
}

export interface ReadGroupCell {
  rowKey: string;
  colKey: string;
  count: number;
  measures: Record<string, number>;
}

export interface ReadGroupResponse {
  model: string;
  rowKeys: string[];
  colKeys: string[];
  cells: ReadGroupCell[];
  totals: Record<string, number>;
  totalCount: number;
}

export interface StreamEventDto {
  type: 'connected' | 'activity' | 'record_mutated' | 'agent_executed';
  timestamp: string;
  companyId: string;
  model?: string;
  recordId?: string;
  activity?: import('./types').ActivityEventDto;
}

