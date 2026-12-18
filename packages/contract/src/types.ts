export type NavSectionId =
  | 'command-center'
  | 'organization'
  | 'resources'
  | 'relationships'
  | 'finance'
  | 'workflow'
  | 'intelligence'
  | 'communication'
  | 'observability'
  | 'integrations'
  | 'engineering'
  | 'corpus'
  | 'governance'
  | 'audit'
  | 'admin';

export type CoreLayerId = 'intelligence' | 'execution' | 'record';

export type MetricsTimeframe = 'this-month' | 'last-quarter' | 'ytd';

export type AgentProviderId = 'claude' | 'codex' | 'opencode' | 'acp';

export type ActivityCategory = 'business' | 'agent' | 'system';

export type FieldType =
  | 'text'
  | 'char'
  | 'textarea'
  | 'html'
  | 'number'
  | 'currency'
  | 'monetary'
  | 'percentage'
  | 'boolean'
  | 'date'
  | 'datetime'
  | 'select'
  | 'status'
  | 'json'
  | 'many2one'
  | 'one2many'
  | 'many2many';

export interface FieldOption {
  value: string;
  label: string;
}

export interface FieldMetadata {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  readOnly?: boolean;
  placeholder?: string;
  defaultValue?: string | number | boolean;
  options?: FieldOption[];
  showInList?: boolean;
  showInKanban?: boolean;
  showInForm?: boolean;
  maxLength?: number;
  width?: string;
  help?: string;
  tracking?: boolean | number;
  relation?: string;
  inverseName?: string;
  compute?: string;
  depends?: string[];
  inverse?: string;
  related?: string;
  store?: boolean;
  groups?: string[];
  currencyField?: string;
  onDelete?: 'set null' | 'restrict' | 'cascade';
  readonlyExpr?: string;
  invisibleExpr?: string;
  requiredExpr?: string;
  triggersOnchange?: boolean;
  addedByAddon?: string;
}

export interface SmartButtonMetadata {
  id: string;
  label: string;
  icon: string;
  targetModel: string;
  domainField: string;
  targetNavId?: Exclude<NavSectionId, 'command-center'>;
}

export interface ActionMetadata {
  name: string;
  label: string;
  scope: 'row' | 'header';
  variant?: 'primary' | 'secondary' | 'accent' | 'warning';
  confirmText?: string;
  promptField?: {
    name: string;
    label: string;
    placeholder: string;
  };
}

export type ViewMode = 'list' | 'form' | 'kanban' | 'pivot' | 'graph' | 'schema';

export interface SearchFilterPreset {
  name: string;
  label: string;
  domain: import('./ormTypes').DomainNode[];
}

export interface ModelViewConfig {
  defaultMode: ViewMode;
  supportedModes: ViewMode[];
  kanbanGroupBy?: string;
  pivotRowBy?: string;
  pivotColBy?: string;
  pivotMeasure?: string;
  searchFields: string[];
  searchFilters?: SearchFilterPreset[];
  groupByOptions?: string[];
  emptyTitle: string;
  emptyDescription: string;
}

export interface ModelMetadata {
  model: string;
  addonName: string;
  navId: Exclude<NavSectionId, 'command-center'>;
  title: string;
  singularTitle: string;
  subtitle: string;
  layer: CoreLayerId;
  accent: 'amber' | 'cyan' | 'magenta' | 'lime';
  icon: string;
  archetype?: 'model' | 'transient' | 'abstract';
  inherit?: string[];
  inherits?: Record<string, string>;
  sequenceCode?: string;
  hasThread?: boolean;
  supportsArchive?: boolean;
  fields: FieldMetadata[];
  view: ModelViewConfig;
  actions: ActionMetadata[];
  smartButtons?: SmartButtonMetadata[];
}

export interface AddonManifest {
  name: string;
  displayName: string;
  version: string;
  category: 'core' | 'operations' | 'finance' | 'intelligence' | 'engineering';
  summary: string;
  depends: string[];
  autoInstall: boolean;
  models: string[];
}

export type SurfaceId =
  | 'deck'
  | 'workbench'
  | 'canvas'
  | 'observatory'
  | 'studio';

export type WorkbenchDomainGroup =
  | 'people-accounts'
  | 'finance-assets'
  | 'delivery-automation';

export interface WorkspaceScopeSpec {
  workspaceId: string;
  label: string;
  icon: WorkspaceDto['icon'];
  defaultSurface: SurfaceId;
  departmentFilter?: string[];
  orgUnitIds?: string[];
  pinnedModels: string[];
  agentDepartments?: string[];
}

export type InspectorTarget =
  | { kind: 'agent'; agentId: string }
  | { kind: 'record'; model: string; recordId: string; navId?: string }
  | {
      kind: 'node';
      lens: string;
      nodeId: string;
      payload?: Record<string, unknown>;
    };

export interface AddonNavItem {
  id: NavSectionId;
  label: string;
  icon: string;
  order: number;
  addonName: string;
  surfaceId?: SurfaceId;
  domainGroup?: WorkbenchDomainGroup;
}

export interface OrganizationDto {
  id: string;
  name: string;
  tagline: string;
  revenueBase: number;
  revenueGrowth: number;
  customersBase: number;
  customersGrowth: number;
  utilizationBase: number;
  utilizationGrowth: number;
  throughputBase: number;
  throughputGrowth: number;
}

export interface WorkspaceDto {
  id: string;
  name: string;
  icon: 'company' | 'engineering' | 'product' | 'operations' | 'growth' | 'finance';
  memberCount: number;
  activeTasks: number;
}

export interface WorkflowDto {
  id: string;
  title: string;
  department: string;
  progress: number;
  status: string;
  owner: string;
  stepsCompleted: number;
  stepsTotal: number;
  lastUpdated: string;
}

export interface HealthSubsystemDto {
  id: string;
  name: string;
  status: 'healthy' | 'attention';
  detail: string;
  latencyMs: number;
  uptime: string;
  weight: number;
}

export interface AiAgentDto {
  id: string;
  name: string;
  status: string;
  department: string;
  role: string;
  accent: 'blue' | 'amber' | 'emerald' | 'orange' | 'cyan' | 'magenta';
  isLead: boolean;
  sparkline: number[];
  tasksCompleted: number;
  currentTask: string;
}

export interface ActivityEventDto {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  category: ActivityCategory;
  accent: 'amber' | 'cyan' | 'magenta' | 'lime' | 'blue';
  iconType: 'workflow' | 'agent' | 'customer' | 'resource' | 'finance' | 'system';
}

export interface EngineeringProviderDto {
  id: AgentProviderId;
  name: string;
  active: boolean;
  worktrees: number;
  threads: number;
  running: number;
  model: string;
}

export interface NotificationDto {
  id: string;
  title: string;
  detail: string;
  time: string;
  read: boolean;
  severity: 'info' | 'warning' | 'success';
}

export interface BootstrapMetadataResponse {
  version: string;
  addons: AddonManifest[];
  loadOrder: string[];
  navigation: AddonNavItem[];
  models: Record<string, ModelMetadata>;
  navToModel: Record<string, string>;
}

export interface LiveFinancialKpiDto {
  settledRevenue: number;
  approvedRevenue: number;
  pendingReceivables: number;
  operatingExpenses: number;
  netTreasury: number;
  paidInvoiceCount: number;
  totalInvoiceCount: number;
  activeCustomersCount: number;
  avgResourceUtilization: number;
  workflowThroughput: number;
  ledgerDerived: true;
}

export interface DecisionAuditDto {
  id: string;
  timestamp: string;
  actor: string;
  sourceType: 'agent' | 'workflow' | 'finance' | 'governance';
  domainId: string;
  actionTitle: string;
  corpusCitations: string[];
  ontologyNodes: string[];
  matrixScore: number;
  grade: 'S' | 'A' | 'B' | 'C' | 'D';
  verdict: 'APPROVED' | 'REVIEW_REQUIRED' | 'BLOCKED';
  rationale: string;
  aiModel?: string;
}

export interface AgentProposedActionDto {
  id: string;
  title: string;
  rationale: string;
  operation: 'web_save' | 'action' | 'chatter';
  model: string;
  recordId?: string;
  actionName?: string;
  values?: Record<string, unknown>;
  chatterBody?: string;
  corpusScore: number;
  grade: 'S' | 'A' | 'B' | 'C' | 'D';
  verdict: 'APPROVED' | 'REVIEW_REQUIRED' | 'BLOCKED';
  blockedReason?: string;
}

export interface AgentExecutionResultDto {
  agent: AiAgentDto;
  objective: string;
  model: string;
  summary: string;
  actionSteps: string[];
  riskNotes: string[];
  corpusScore: number;
  grade: 'S' | 'A' | 'B' | 'C' | 'D';
  verdict: 'APPROVED' | 'REVIEW_REQUIRED' | 'BLOCKED';
  citedVerseIds: string[];
  ontologyNodes: string[];
  auditRecord: DecisionAuditDto;
  proposedActions?: AgentProposedActionDto[];
}

export interface DashboardSnapshotResponse {
  organizations: OrganizationDto[];
  workspaces: WorkspaceDto[];
  workflows: WorkflowDto[];
  healthSubsystems: HealthSubsystemDto[];
  agents: AiAgentDto[];
  activities: ActivityEventDto[];
  engineeringProviders: EngineeringProviderDto[];
  notifications: NotificationDto[];
  moduleMetrics: Record<string, { metric: string; label: string }>;
  liveKpis: LiveFinancialKpiDto;
  recentDecisions: DecisionAuditDto[];
}

export interface ApiSuccessEnvelope<T> {
  ok: true;
  data: T;
}

export interface ApiErrorEnvelope {
  ok: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, string> | string[];
  };
}

export type ApiEnvelope<T> = ApiSuccessEnvelope<T> | ApiErrorEnvelope;
