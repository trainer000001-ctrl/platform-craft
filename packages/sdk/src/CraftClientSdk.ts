import type {
  AgentApplyActionInput,
  AgentExecutionResultDto,
  AiAgentDto,
  ApiEnvelope,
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
import type {
  AttachmentUploadOptions,
  CorpusSearchParams,
  CraftSdkConfig,
  DecisionAuditFilterParams,
  FieldAuditFilterParams,
} from './types';

export class CraftClientSdk {
  private baseUrl: string;
  private activeCompanyId: string;
  private sessionToken: string | null;
  private onUnauthorizedHandler: (() => void) | null;
  private credentialsMode: RequestCredentials;
  private clientVersion: string;

  constructor(config: CraftSdkConfig = {}) {
    this.baseUrl = config.baseUrl ?? '/api/v1';
    this.activeCompanyId = config.companyId ?? 'rocksoul-dx';
    this.sessionToken = config.sessionToken ?? null;
    this.onUnauthorizedHandler = config.onUnauthorized ?? null;
    this.credentialsMode = config.credentials ?? 'include';
    this.clientVersion = config.clientVersion ?? 'craft-sdk/2.1';
  }

  // Session state management
  setSessionToken(token: string | null): void {
    this.sessionToken = token;
  }

  getSessionToken(): string | null {
    return this.sessionToken;
  }

  setActiveCompanyId(companyId: string): void {
    this.activeCompanyId = companyId;
  }

  getActiveCompanyId(): string {
    return this.activeCompanyId;
  }

  setOnUnauthorized(handler: (() => void) | null): void {
    this.onUnauthorizedHandler = handler;
  }

  private buildHeaders(extra?: HeadersInit): Headers {
    const headers = new Headers(extra);
    if (!headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    headers.set('X-Craft-Client', this.clientVersion);
    if (this.sessionToken) {
      headers.set('Authorization', `Bearer ${this.sessionToken}`);
    }
    if (this.activeCompanyId) {
      headers.set('X-Craft-Company-Id', this.activeCompanyId);
    }
    return headers;
  }

  private async requestJson<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      credentials: this.credentialsMode,
      headers: this.buildHeaders(init?.headers),
    });

    if (res.status === 401 && !path.startsWith('/auth/')) {
      this.onUnauthorizedHandler?.();
    }

    const body = (await res.json()) as ApiEnvelope<T>;
    if (!res.ok || !body.ok) {
      const msg =
        !body.ok && body.error?.message
          ? body.error.message
          : `Request failed with status ${res.status}`;
      throw new Error(msg);
    }
    return body.data;
  }

  private async downloadFile(path: string, defaultFilename: string): Promise<void> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      credentials: this.credentialsMode,
      headers: this.buildHeaders(),
    });
    if (!res.ok) {
      throw new Error(`Download failed with status ${res.status}`);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = defaultFilename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  // -------------------- Auth Namespace --------------------
  readonly auth = {
    getStatus: (): Promise<AuthStatusDto> => this.requestJson<AuthStatusDto>('/auth/status'),

    claimInitialAdmin: async (payload: {
      login: string;
      name: string;
      password: string;
      companyId?: string;
    }): Promise<AuthSessionDto> => {
      const session = await this.requestJson<AuthSessionDto>('/auth/claim-admin', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      this.sessionToken = session.token;
      this.activeCompanyId = session.env.companyId;
      return session;
    },

    login: async (payload: {
      login: string;
      password: string;
      companyId?: string;
    }): Promise<AuthSessionDto> => {
      const session = await this.requestJson<AuthSessionDto>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      this.sessionToken = session.token;
      this.activeCompanyId = session.env.companyId;
      return session;
    },

    demoLogin: async (payload?: {
      login?: string;
      companyId?: string;
    }): Promise<AuthSessionDto> => {
      const session = await this.requestJson<AuthSessionDto>('/auth/demo-login', {
        method: 'POST',
        body: JSON.stringify(payload ?? {}),
      });
      this.sessionToken = session.token;
      this.activeCompanyId = session.env.companyId;
      return session;
    },

    logout: async (): Promise<void> => {
      try {
        await this.requestJson<{ signedOut: boolean }>('/auth/logout', { method: 'POST' });
      } finally {
        this.sessionToken = null;
      }
    },

    me: (): Promise<any> => this.requestJson('/auth/me'),
  };

  // -------------------- ORM Namespace --------------------
  readonly orm = {
    getBootstrap: (): Promise<BootstrapMetadataResponse> =>
      this.requestJson<BootstrapMetadataResponse>('/meta/bootstrap'),

    getViews: (model: string): Promise<GetViewsResponse> =>
      this.requestJson<GetViewsResponse>(`/orm/${encodeURIComponent(model)}/get_views`, {
        method: 'POST',
        body: JSON.stringify({}),
      }),

    webSearchRead: (
      model: string,
      req: WebSearchReadRequest = {},
    ): Promise<WebSearchReadResponse> =>
      this.requestJson<WebSearchReadResponse>(
        `/orm/${encodeURIComponent(model)}/web_search_read`,
        {
          method: 'POST',
          body: JSON.stringify(req),
        },
      ),

    readRecord: (model: string, id: string): Promise<RecordDetailResponse> =>
      this.requestJson<RecordDetailResponse>(
        `/orm/${encodeURIComponent(model)}/records/${encodeURIComponent(id)}`,
      ),

    webSave: (
      model: string,
      payload: WebSaveRequest,
    ): Promise<{
      record?: Record<string, unknown>;
      one2many?: Record<string, Record<string, unknown>[]>;
    }> =>
      this.requestJson(`/orm/${encodeURIComponent(model)}/web_save`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    onchange: (
      model: string,
      payload: {
        id?: string | null;
        values: Record<string, unknown>;
        one2many?: Record<string, One2manyCommand[]>;
        changedField?: string;
      },
    ): Promise<OnchangeResponse> =>
      this.requestJson<OnchangeResponse>(`/orm/${encodeURIComponent(model)}/onchange`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    readGroup: (model: string, req: ReadGroupRequest): Promise<ReadGroupResponse> =>
      this.requestJson<ReadGroupResponse>(`/orm/${encodeURIComponent(model)}/read_group`, {
        method: 'POST',
        body: JSON.stringify(req),
      }),

    unlinkOrArchive: (
      model: string,
      ids: string[],
      mode: 'archive' | 'unlink' = 'archive',
    ): Promise<{ processedIds: string[] }> =>
      this.requestJson<{ processedIds: string[] }>(`/orm/${encodeURIComponent(model)}/unlink`, {
        method: 'POST',
        body: JSON.stringify({ ids, mode }),
      }),

    executeAction: (
      model: string,
      recordId: string,
      actionName: string,
      payload: Record<string, unknown> = {},
    ): Promise<Record<string, unknown>> =>
      this.requestJson<Record<string, unknown>>(
        `/models/${encodeURIComponent(model)}/records/${encodeURIComponent(recordId)}/actions/${encodeURIComponent(actionName)}`,
        {
          method: 'POST',
          body: JSON.stringify({ payload }),
        },
      ),

    listRecords: (model: string): Promise<Record<string, unknown>[]> =>
      this.requestJson<Record<string, unknown>[]>(`/models/${encodeURIComponent(model)}/records`),

    createRecord: (
      model: string,
      payload: Record<string, unknown>,
    ): Promise<Record<string, unknown>> =>
      this.requestJson<Record<string, unknown>>(`/models/${encodeURIComponent(model)}/records`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  };

  // -------------------- Relational Attachments Namespace --------------------
  readonly attachments = {
    upload: (
      model: string,
      resId: string,
      payload: AttachmentUploadOptions,
    ): Promise<IrAttachmentDto> =>
      this.requestJson<IrAttachmentDto>(
        `/orm/${encodeURIComponent(model)}/records/${encodeURIComponent(resId)}/attachments`,
        {
          method: 'POST',
          body: JSON.stringify(payload),
        },
      ),

    list: (model: string, resId: string): Promise<IrAttachmentDto[]> =>
      this.requestJson<IrAttachmentDto[]>(
        `/orm/${encodeURIComponent(model)}/records/${encodeURIComponent(resId)}/attachments`,
      ),

    download: (attachmentId: string, filename: string): Promise<void> =>
      this.downloadFile(
        `/attachments/${encodeURIComponent(attachmentId)}/download`,
        filename,
      ),

    delete: (attachmentId: string): Promise<{ deleted: boolean }> =>
      this.requestJson<{ deleted: boolean }>(
        `/attachments/${encodeURIComponent(attachmentId)}`,
        { method: 'DELETE' },
      ),

    listAll: (): Promise<IrAttachmentDto[]> =>
      this.requestJson<IrAttachmentDto[]>('/admin/attachments'),
  };

  // -------------------- Chatter & Activity Namespace --------------------
  readonly chatter = {
    postMessage: (
      model: string,
      id: string,
      body: string,
      messageType: 'comment' | 'notification' = 'comment',
    ): Promise<MailMessageDto> =>
      this.requestJson<MailMessageDto>(
        `/orm/${encodeURIComponent(model)}/records/${encodeURIComponent(id)}/chatter`,
        {
          method: 'POST',
          body: JSON.stringify({ body, messageType }),
        },
      ),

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
    ): Promise<MailActivityDto> =>
      this.requestJson<MailActivityDto>(
        `/orm/${encodeURIComponent(model)}/records/${encodeURIComponent(id)}/activities`,
        {
          method: 'POST',
          body: JSON.stringify(input),
        },
      ),
  };

  // -------------------- Admin Namespace --------------------
  readonly admin = {
    listUsers: (): Promise<ResUserDto[]> => this.requestJson<ResUserDto[]>('/admin/users'),

    createUser: (payload: {
      login: string;
      name: string;
      email: string;
      password?: string;
      companyId: string;
      allowedCompanyIds: string[];
      groupXmlIds: string[];
    }): Promise<ResUserDto> =>
      this.requestJson<ResUserDto>('/admin/users', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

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
    ): Promise<ResUserDto> =>
      this.requestJson<ResUserDto>(`/admin/users/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),

    resetUserPassword: (
      userId: string,
      password?: string,
    ): Promise<{ success: boolean; tempPassword?: string }> =>
      this.requestJson(`/admin/users/${encodeURIComponent(userId)}/reset-password`, {
        method: 'POST',
        body: JSON.stringify({ password }),
      }),

    toggleUserActive: (userId: string, active: boolean): Promise<ResUserDto> =>
      this.requestJson<ResUserDto>(`/admin/users/${encodeURIComponent(userId)}/toggle-active`, {
        method: 'PATCH',
        body: JSON.stringify({ active }),
      }),

    listGroups: (): Promise<ResGroupDto[]> => this.requestJson<ResGroupDto[]>('/admin/groups'),

    listAccessControls: (): Promise<IrModelAccessDto[]> =>
      this.requestJson<IrModelAccessDto[]>('/admin/access'),

    updateAccessControl: (
      id: string,
      payload: {
        permRead: boolean;
        permWrite: boolean;
        permCreate: boolean;
        permUnlink: boolean;
      },
    ): Promise<IrModelAccessDto> =>
      this.requestJson<IrModelAccessDto>(`/admin/access/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),

    listRules: (): Promise<IrRuleDto[]> => this.requestJson<IrRuleDto[]>('/admin/rules'),

    createRule: (payload: IrRuleCreateInput): Promise<IrRuleDto> =>
      this.requestJson<IrRuleDto>('/admin/rules', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),

    updateRule: (id: string, payload: Partial<IrRuleUpdateInput>): Promise<IrRuleDto> =>
      this.requestJson<IrRuleDto>(`/admin/rules/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),

    deleteRule: (id: string): Promise<{ deleted: boolean }> =>
      this.requestJson<{ deleted: boolean }>(`/admin/rules/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      }),

    listSequences: (): Promise<IrSequenceDto[]> =>
      this.requestJson<IrSequenceDto[]>('/admin/sequences'),

    updateSequence: (
      id: string,
      payload: { prefix?: string; padding?: number; numberNext?: number; active?: boolean },
    ): Promise<IrSequenceDto> =>
      this.requestJson<IrSequenceDto>(`/admin/sequences/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),

    listCrons: (): Promise<IrCronDto[]> => this.requestJson<IrCronDto[]>('/admin/crons'),

    runCronJob: (id: string): Promise<IrCronDto> =>
      this.requestJson<IrCronDto>(`/admin/crons/${encodeURIComponent(id)}/run`, {
        method: 'POST',
      }),

    listModules: (): Promise<IrModuleDto[]> =>
      this.requestJson<IrModuleDto[]>('/admin/modules'),

    listIrModels: (): Promise<IrModelSummaryDto[]> =>
      this.requestJson<IrModelSummaryDto[]>('/admin/ir-models'),
  };

  // -------------------- Dashboard & Workspace Operations --------------------
  readonly dashboard = {
    get: (): Promise<DashboardSnapshotResponse> =>
      this.requestJson<DashboardSnapshotResponse>('/dashboard'),
  };

  readonly workspaces = {
    create: (name: string, icon: WorkspaceDto['icon']): Promise<WorkspaceDto> =>
      this.requestJson<WorkspaceDto>('/workspaces', {
        method: 'POST',
        body: JSON.stringify({ name, icon }),
      }),
  };

  readonly providers = {
    toggle: (id: string): Promise<EngineeringProviderDto[]> =>
      this.requestJson<EngineeringProviderDto[]>(
        `/engineering/providers/${encodeURIComponent(id)}/toggle`,
        { method: 'POST' },
      ),
  };

  readonly notifications = {
    markAllRead: (): Promise<NotificationDto[]> =>
      this.requestJson<NotificationDto[]>('/notifications/read-all', {
        method: 'POST',
      }),
  };

  readonly system = {
    resetDemoData: (): Promise<DashboardSnapshotResponse> =>
      this.requestJson<DashboardSnapshotResponse>('/system/reset', {
        method: 'POST',
      }),
  };

  // -------------------- Enterprise Governance & Corpus --------------------
  readonly governance = {
    getOverview: (): Promise<EnterpriseGovernanceOverview> =>
      this.requestJson<EnterpriseGovernanceOverview>('/governance/overview'),

    runGate: (scope: 'local' | 'ci' = 'local'): Promise<GateRunReport> =>
      this.requestJson<GateRunReport>('/governance/gates/run', {
        method: 'POST',
        body: JSON.stringify({ scope }),
      }),
  };

  readonly corpus = {
    getOverview: (): Promise<DivineCorpusOverviewResponse> =>
      this.requestJson<DivineCorpusOverviewResponse>('/corpus/overview'),

    search: (params: CorpusSearchParams): Promise<CorpusEntryDto[]> => {
      const sp = new URLSearchParams();
      if (params.q) sp.set('q', params.q);
      if (params.scripture && params.scripture !== 'all') sp.set('scripture', params.scripture);
      if (params.domain && params.domain !== 'all') sp.set('domain', params.domain);
      if (params.ontology && params.ontology !== 'all') sp.set('ontology', params.ontology);
      const qs = sp.toString();
      return this.requestJson<CorpusEntryDto[]>(`/corpus/search${qs ? `?${qs}` : ''}`);
    },

    evaluateWorkItem: (payload: WorkItemScoreInput): Promise<WorkItemScoreResult> =>
      this.requestJson<WorkItemScoreResult>('/corpus/evaluate', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  };

  // -------------------- Autonomous Agents --------------------
  readonly agents = {
    executeLive: (
      agentId: string,
      objective: string,
      domainId?: DomainId,
    ): Promise<AgentExecutionResultDto> =>
      this.requestJson<AgentExecutionResultDto>(
        `/agents/${encodeURIComponent(agentId)}/execute`,
        {
          method: 'POST',
          body: JSON.stringify({ objective, ...(domainId ? { domainId } : {}) }),
        },
      ),

    applyAction: (
      agentId: string,
      payload: AgentApplyActionInput,
    ): Promise<{
      agent: AiAgentDto;
      auditRecord: DecisionAuditDto;
      model: string;
      recordId?: string;
      result: Record<string, unknown> | null;
    }> =>
      this.requestJson(`/agents/${encodeURIComponent(agentId)}/apply-action`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
  };

  // -------------------- Audit & Exports --------------------
  readonly audit = {
    listDecisions: (params?: DecisionAuditFilterParams): Promise<DecisionAuditDto[]> => {
      const sp = new URLSearchParams();
      if (params?.q) sp.set('q', params.q);
      if (params?.source && params.source !== 'all') sp.set('source', params.source);
      if (params?.verdict && params.verdict !== 'all') sp.set('verdict', params.verdict);
      const qs = sp.toString();
      return this.requestJson<DecisionAuditDto[]>(`/audit/decisions${qs ? `?${qs}` : ''}`);
    },

    downloadDecisionExport: (
      format: 'json' | 'csv',
      params?: DecisionAuditFilterParams,
    ): Promise<void> => {
      const sp = new URLSearchParams({ format });
      if (params?.q) sp.set('q', params.q);
      if (params?.source && params.source !== 'all') sp.set('source', params.source);
      if (params?.verdict && params.verdict !== 'all') sp.set('verdict', params.verdict);
      const stamp = new Date().toISOString().slice(0, 10);
      return this.downloadFile(
        `/audit/decisions/export?${sp.toString()}`,
        `craft-decision-audit-${stamp}.${format}`,
      );
    },

    listFields: (params?: FieldAuditFilterParams): Promise<FieldAuditLogDto[]> => {
      const sp = new URLSearchParams();
      if (params?.q) sp.set('q', params.q);
      if (params?.model && params.model !== 'all') sp.set('model', params.model);
      if (params?.method && params.method !== 'all') sp.set('method', params.method);
      const qs = sp.toString();
      return this.requestJson<FieldAuditLogDto[]>(`/audit/fields${qs ? `?${qs}` : ''}`);
    },

    downloadFieldExport: (
      format: 'json' | 'csv',
      params?: FieldAuditFilterParams,
    ): Promise<void> => {
      const sp = new URLSearchParams({ format });
      if (params?.q) sp.set('q', params.q);
      if (params?.model && params.model !== 'all') sp.set('model', params.model);
      if (params?.method && params.method !== 'all') sp.set('method', params.method);
      const stamp = new Date().toISOString().slice(0, 10);
      return this.downloadFile(
        `/audit/fields/export?${sp.toString()}`,
        `craft-field-audit-${stamp}.${format}`,
      );
    },
  };

  // -------------------- SSE Stream --------------------
  readonly events = {
    subscribe: (
      onEvent: (event: StreamEventDto) => void,
      onError?: (err: Error) => void,
    ): (() => void) => {
      let closed = false;
      let controller: AbortController | null = null;
      let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

      const connect = async () => {
        if (closed) return;
        controller = new AbortController();
        try {
          const res = await fetch(`${this.baseUrl}/events/stream`, {
            method: 'GET',
            credentials: this.credentialsMode,
            headers: this.buildHeaders({ Accept: 'text/event-stream' }),
            signal: controller.signal,
          });
          if (!res.ok || !res.body) {
            throw new Error(`Stream connection failed (${res.status})`);
          }
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';

          while (!closed) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const frames = buffer.split('\n\n');
            buffer = frames.pop() ?? '';
            for (const frame of frames) {
              const dataLines = frame
                .split('\n')
                .filter((line) => line.startsWith('data:'))
                .map((line) => line.slice(5).trim());
              if (dataLines.length === 0) continue;
              try {
                const parsed = JSON.parse(dataLines.join('\n')) as StreamEventDto;
                onEvent(parsed);
              } catch {
                // Ignore malformed SSE frame
              }
            }
          }
        } catch (err) {
          if (!closed && !(err instanceof DOMException && err.name === 'AbortError')) {
            onError?.(err instanceof Error ? err : new Error('Event stream disconnected'));
          }
        }
        if (!closed) {
          reconnectTimer = setTimeout(() => {
            void connect();
          }, 3000);
        }
      };

      void connect();

      return () => {
        closed = true;
        if (reconnectTimer) clearTimeout(reconnectTimer);
        controller?.abort();
      };
    },
  };
}

export const craftSdk = new CraftClientSdk();
