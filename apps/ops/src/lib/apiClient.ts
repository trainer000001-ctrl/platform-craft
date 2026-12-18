import { CraftClientSdk, craftSdk } from '@craft/sdk';
import type {
  AgentApplyActionInput,
  AgentExecutionResultDto,
  AiAgentDto,
  AuthSessionDto,
  AuthStatusDto,
  BootstrapMetadataResponse,
  CorpusEntryDto,
  DashboardSnapshotResponse,
  DecisionAuditDto,
  DivineCorpusOverviewResponse,
  DomainId,
  EngineeringProviderDto,
  EnterpriseGovernanceOverview,
  FieldAuditLogDto,
  GateRunReport,
  GetViewsResponse,
  IrAttachmentDto,
  IrCronDto,
  IrModelAccessDto,
  IrModelSummaryDto,
  IrModuleDto,
  IrRuleDto,
  IrRuleCreateInput,
  IrRuleUpdateInput,
  IrSequenceDto,
  MailActivityDto,
  MailMessageDto,
  NotificationDto,
  OnchangeResponse,
  One2manyCommand,
  ReadGroupRequest,
  ReadGroupResponse,
  RecordDetailResponse,
  ResGroupDto,
  ResUserDto,
  StreamEventDto,
  WebSaveRequest,
  WebSearchReadRequest,
  WebSearchReadResponse,
  WorkItemScoreInput,
  WorkItemScoreResult,
  WorkspaceDto,
} from '@craft/contract';

export { CraftClientSdk, craftSdk };

export const apiClient = {
  setSessionToken(token: string | null): void {
    craftSdk.setSessionToken(token);
  },
  getSessionToken(): string | null {
    return craftSdk.getSessionToken();
  },
  setActiveCompanyId(companyId: string): void {
    craftSdk.setActiveCompanyId(companyId);
  },
  getActiveCompanyId(): string {
    return craftSdk.getActiveCompanyId();
  },
  setOnUnauthorized(handler: (() => void) | null): void {
    craftSdk.setOnUnauthorized(handler);
  },

  // -------------------- Authentication --------------------
  getAuthStatus: (): Promise<AuthStatusDto> => craftSdk.auth.getStatus(),

  claimInitialAdmin: (payload: {
    login: string;
    name: string;
    password: string;
    companyId?: string;
  }): Promise<AuthSessionDto> => craftSdk.auth.claimInitialAdmin(payload),

  login: (payload: {
    login: string;
    password: string;
    companyId?: string;
  }): Promise<AuthSessionDto> => craftSdk.auth.login(payload),

  demoLogin: (payload?: {
    login?: string;
    companyId?: string;
  }): Promise<AuthSessionDto> => craftSdk.auth.demoLogin(payload),

  logout: (): Promise<void> => craftSdk.auth.logout(),

  // -------------------- Metadata & Odoo Web RPC --------------------
  getBootstrap: (): Promise<BootstrapMetadataResponse> => craftSdk.orm.getBootstrap(),

  getDashboard: (): Promise<DashboardSnapshotResponse> => craftSdk.dashboard.get(),

  getViews: (model: string): Promise<GetViewsResponse> => craftSdk.orm.getViews(model),

  webSearchRead: (
    model: string,
    req: WebSearchReadRequest = {},
  ): Promise<WebSearchReadResponse> => craftSdk.orm.webSearchRead(model, req),

  readRecord: (model: string, id: string): Promise<RecordDetailResponse> =>
    craftSdk.orm.readRecord(model, id),

  webSave: (
    model: string,
    payload: WebSaveRequest,
  ): Promise<{
    record?: Record<string, unknown>;
    one2many?: Record<string, Record<string, unknown>[]>;
  }> => craftSdk.orm.webSave(model, payload),

  onchange: (
    model: string,
    payload: {
      id?: string | null;
      values: Record<string, unknown>;
      one2many?: Record<string, One2manyCommand[]>;
      changedField?: string;
    },
  ): Promise<OnchangeResponse> => craftSdk.orm.onchange(model, payload),

  readGroup: (model: string, req: ReadGroupRequest): Promise<ReadGroupResponse> =>
    craftSdk.orm.readGroup(model, req),

  unlinkOrArchive: (
    model: string,
    ids: string[],
    mode: 'archive' | 'unlink' = 'archive',
  ): Promise<{ processedIds: string[] }> =>
    craftSdk.orm.unlinkOrArchive(model, ids, mode),

  postChatterMessage: (
    model: string,
    id: string,
    body: string,
  ): Promise<MailMessageDto> => craftSdk.chatter.postMessage(model, id, body),

  scheduleActivity: (
    model: string,
    id: string,
    input: {
      activityType: string;
      summary: string;
      dueDate: string;
      note?: string;
      assignedUserName?: string;
    },
  ): Promise<MailActivityDto> => craftSdk.chatter.scheduleActivity(model, id, input),

  listRecords: (model: string): Promise<Record<string, unknown>[]> =>
    craftSdk.orm.listRecords(model),

  createRecord: (
    model: string,
    payload: Record<string, unknown>,
  ): Promise<Record<string, unknown>> => craftSdk.orm.createRecord(model, payload),

  executeAction: (
    model: string,
    recordId: string,
    actionName: string,
    payload: Record<string, unknown> = {},
  ): Promise<Record<string, unknown>> =>
    craftSdk.orm.executeAction(model, recordId, actionName, payload),

  // -------------------- Relational Attachments --------------------
  uploadAttachment: (
    model: string,
    resId: string,
    payload: { name: string; mimetype: string; contentBase64: string },
  ): Promise<IrAttachmentDto> => craftSdk.attachments.upload(model, resId, payload),

  listAttachments: (model: string, resId: string): Promise<IrAttachmentDto[]> =>
    craftSdk.attachments.list(model, resId),

  downloadAttachment: (id: string, filename: string): Promise<void> =>
    craftSdk.attachments.download(id, filename),

  deleteAttachment: (id: string): Promise<{ deleted: boolean }> =>
    craftSdk.attachments.delete(id),

  listAllAttachments: (): Promise<IrAttachmentDto[]> =>
    craftSdk.attachments.listAll(),

  // -------------------- Administration --------------------
  listUsers: (): Promise<ResUserDto[]> => craftSdk.admin.listUsers(),
  listGroups: (): Promise<ResGroupDto[]> => craftSdk.admin.listGroups(),

  createUser: (payload: {
    login: string;
    name: string;
    email: string;
    password?: string;
    companyId: string;
    allowedCompanyIds: string[];
    groupXmlIds: string[];
  }): Promise<ResUserDto> => craftSdk.admin.createUser(payload),

  updateUser: (
    id: string,
    payload: {
      name?: string;
      companyId?: string;
      allowedCompanyIds?: string[];
      groupXmlIds?: string[];
      active?: boolean;
      password?: string;
    },
  ): Promise<ResUserDto> => craftSdk.admin.updateUser(id, payload),

  resetUserPassword: (
    userId: string,
    password?: string,
  ): Promise<{ success: boolean; tempPassword?: string }> =>
    craftSdk.admin.resetUserPassword(userId, password),

  toggleUserActive: (userId: string, active: boolean): Promise<ResUserDto> =>
    craftSdk.admin.toggleUserActive(userId, active),

  listAccessControls: (): Promise<IrModelAccessDto[]> =>
    craftSdk.admin.listAccessControls(),

  updateAccessControl: (
    id: string,
    payload: {
      permRead: boolean;
      permWrite: boolean;
      permCreate: boolean;
      permUnlink: boolean;
    },
  ): Promise<IrModelAccessDto> => craftSdk.admin.updateAccessControl(id, payload),

  listRules: (): Promise<IrRuleDto[]> => craftSdk.admin.listRules(),

  createRule: (payload: IrRuleCreateInput): Promise<IrRuleDto> =>
    craftSdk.admin.createRule(payload),

  updateRule: (id: string, payload: Partial<IrRuleUpdateInput>): Promise<IrRuleDto> =>
    craftSdk.admin.updateRule(id, payload),

  deleteRule: (id: string): Promise<{ deleted: boolean }> =>
    craftSdk.admin.deleteRule(id),

  listSequences: (): Promise<IrSequenceDto[]> => craftSdk.admin.listSequences(),

  updateSequence: (
    id: string,
    payload: { prefix?: string; padding?: number; numberNext?: number; active?: boolean },
  ): Promise<IrSequenceDto> => craftSdk.admin.updateSequence(id, payload),

  listCrons: (): Promise<IrCronDto[]> => craftSdk.admin.listCrons(),

  runCronJob: (id: string): Promise<IrCronDto> => craftSdk.admin.runCronJob(id),

  listModules: (): Promise<IrModuleDto[]> => craftSdk.admin.listModules(),

  listIrModels: (): Promise<IrModelSummaryDto[]> => craftSdk.admin.listIrModels(),

  // -------------------- Workspaces, Providers, Notifications & Reset --------------------
  createWorkspace: (name: string, icon: WorkspaceDto['icon']): Promise<WorkspaceDto> =>
    craftSdk.workspaces.create(name, icon),

  toggleProvider: (id: string): Promise<EngineeringProviderDto[]> =>
    craftSdk.providers.toggle(id),

  markAllNotificationsRead: (): Promise<NotificationDto[]> =>
    craftSdk.notifications.markAllRead(),

  resetDemoData: (): Promise<DashboardSnapshotResponse> =>
    craftSdk.system.resetDemoData(),

  // -------------------- Governance & Corpus --------------------
  getGovernanceOverview: (): Promise<EnterpriseGovernanceOverview> =>
    craftSdk.governance.getOverview(),

  runGovernanceGate: (scope: 'local' | 'ci' = 'local'): Promise<GateRunReport> =>
    craftSdk.governance.runGate(scope),

  getCorpusOverview: (): Promise<DivineCorpusOverviewResponse> =>
    craftSdk.corpus.getOverview(),

  searchCorpus: (params: {
    q?: string;
    scripture?: string;
    domain?: string;
    ontology?: string;
  }): Promise<CorpusEntryDto[]> => craftSdk.corpus.search(params),

  evaluateCorpusWorkItem: (
    payload: WorkItemScoreInput,
  ): Promise<WorkItemScoreResult> => craftSdk.corpus.evaluateWorkItem(payload),

  // -------------------- Autonomous Agents --------------------
  executeLiveAgent: (
    agentId: string,
    objective: string,
    domainId?: DomainId,
  ): Promise<AgentExecutionResultDto> =>
    craftSdk.agents.executeLive(agentId, objective, domainId),

  applyAgentAction: (
    agentId: string,
    payload: AgentApplyActionInput,
  ): Promise<{
    agent: AiAgentDto;
    auditRecord: DecisionAuditDto;
    model: string;
    recordId?: string;
    result: Record<string, unknown> | null;
  }> => craftSdk.agents.applyAction(agentId, payload),

  // -------------------- Live SSE & Audit --------------------
  subscribeEventStream: (
    onEvent: (event: StreamEventDto) => void,
    onError?: (err: Error) => void,
  ): (() => void) => craftSdk.events.subscribe(onEvent, onError),

  listDecisionAudits: (params?: {
    q?: string;
    source?: string;
    verdict?: string;
  }): Promise<DecisionAuditDto[]> => craftSdk.audit.listDecisions(params),

  downloadDecisionAuditExport: (
    format: 'json' | 'csv',
    params?: { q?: string; source?: string; verdict?: string },
  ): Promise<void> => craftSdk.audit.downloadDecisionExport(format, params),

  listFieldAudits: (params?: {
    q?: string;
    model?: string;
    method?: string;
  }): Promise<FieldAuditLogDto[]> => craftSdk.audit.listFields(params),

  downloadFieldAuditExport: (
    format: 'json' | 'csv',
    params?: { q?: string; model?: string; method?: string },
  ): Promise<void> => craftSdk.audit.downloadFieldExport(format, params),
};
