import { EntitySchema } from '@mikro-orm/core';
import type { AgentProviderId } from '@craft/contract';
import {
  AddonModule,
  compileEntitySchema,
  DEFAULT_COMPANY_ID,
  defineModel,
  fields,
  MAGIC_PROPERTY_DEFS,
  type MagicAuditFields,
} from '@craft/orm-engine';

export interface EngineeringProviderRecord extends Partial<MagicAuditFields> {
  id: AgentProviderId;
  name: string;
  active: boolean;
  worktrees: number;
  threads: number;
  running: number;
  model: string;
}

export const EngineeringProviderSchema = new EntitySchema<EngineeringProviderRecord>({
  name: 'EngineeringProvider',
  tableName: 'craft_eng_provider',
  properties: {
    id: { type: 'string', primary: true },
    name: { type: 'string' },
    worktrees: { type: 'number' },
    threads: { type: 'number' },
    running: { type: 'number' },
    model: { type: 'string' },
    ...MAGIC_PROPERTY_DEFS,
  },
});

export const engineeringJobModel = defineModel({
  model: 'engineering.job',
  addonName: 'addon-engineering',
  tableName: 'craft_eng_job',
  entityName: 'EngineeringJob',
  navId: 'engineering',
  title: 'Engineering OS',
  singularTitle: 'Delivery Job',
  subtitle: 'AI Development & Delivery · Worktrees, Threads & Providers (Addon: addon-engineering)',
  layer: 'execution',
  accent: 'lime',
  icon: 'code',
  hasThread: true,
  supportsArchive: true,
  fields: {
    repo: fields.char('Repository', {
      required: true,
      tracking: true,
      placeholder: 'e.g. craft/web',
    }),
    branch: fields.char('Worktree / Branch', {
      required: true,
      tracking: true,
      placeholder: 'e.g. feat/addon-kernel',
    }),
    provider: fields.select(
      'Agent Provider',
      [
        { value: 'Claude', label: 'Claude' },
        { value: 'Codex', label: 'Codex' },
        { value: 'OpenCode', label: 'OpenCode' },
        { value: 'ACP', label: 'ACP' },
      ],
      { defaultValue: 'Claude', tracking: true },
    ),
    agentId: fields.many2one('Assigned Agent', 'intelligence.agent', {
      required: false,
      tracking: true,
      showInList: true,
    }),
    tagIds: fields.many2many(
      'Tags',
      [
        { value: 'Release', label: 'Release' },
        { value: 'CI-Gate', label: 'CI-Gate' },
        { value: 'ACP', label: 'ACP' },
        { value: 'Hotfix', label: 'Hotfix' },
      ],
      { tracking: true, showInList: true },
    ),
    progress: fields.percentage('Pipeline', { defaultValue: 40, tracking: true }),
    status: fields.status(
      'Status',
      [
        { value: 'Queued', label: 'Queued' },
        { value: 'Running', label: 'Running' },
        { value: 'Deployed', label: 'Deployed' },
      ],
      { defaultValue: 'Running', tracking: true },
    ),
  },
  view: {
    defaultMode: 'list',
    supportedModes: ['list', 'form', 'kanban', 'pivot', 'graph', 'schema'],
    kanbanGroupBy: 'status',
    pivotRowBy: 'provider',
    pivotColBy: 'status',
    pivotMeasure: 'progress',
    searchFields: ['repo', 'branch', 'provider', 'status'],
    searchFilters: [
      { name: 'running', label: 'Running', domain: [['status', '=', 'Running']] },
      { name: 'queued', label: 'Queued', domain: [['status', '=', 'Queued']] },
      { name: 'deployed', label: 'Deployed', domain: [['status', '=', 'Deployed']] },
    ],
    groupByOptions: ['provider', 'status', 'agentId'],
    emptyTitle: 'No engineering jobs active',
    emptyDescription: 'Queue a multi-agent worktree build or remote delivery pipeline.',
  },
  actions: [{ name: 'trigger_deploy', label: 'Advance & Deploy', scope: 'row', variant: 'accent' }],
  methods: {
    async trigger_deploy(self) {
      const [job] = await self.read();
      if (!job) return null;
      await self.write({ progress: 100, status: 'Deployed' });
      const [updated] = await self.browse(self.ids).read();
      const logActivity = self.env.context.logActivity as
        | ((input: Record<string, unknown>) => Promise<void>)
        | undefined;
      if (logActivity) {
        await logActivity({
          title: `Engineering: ${job.repo}`,
          detail: `Deployed ${job.branch} via ${job.provider}`,
          category: 'agent',
          accent: 'cyan',
          iconType: 'agent',
          companyId: String(job.companyId ?? self.env.companyId),
        });
      }
      return updated ?? null;
    },
  },
});

export const EngineeringJobSchema = compileEntitySchema(engineeringJobModel);

export const addonEngineering: AddonModule = {
  manifest: {
    name: 'addon-engineering',
    displayName: 'Engineering OS',
    version: '2.0.0',
    category: 'engineering',
    summary: 'AI coding providers (Claude, Codex, OpenCode, ACP), worktrees, and CI/CD delivery jobs.',
    depends: ['addon-base', 'addon-intelligence'],
    autoInstall: true,
    models: ['engineering.job'],
  },
  entities: [EngineeringProviderSchema],
  models: [engineeringJobModel],
  navigation: [
    { id: 'engineering', label: 'Engineering', icon: 'code', order: 11, addonName: 'addon-engineering', surfaceId: 'workbench', domainGroup: 'delivery-automation' },
  ],
  async seed(em, env) {
    const JobEntity = env?.registry?.get('engineering.job')?.entity ?? EngineeringJobSchema;

    if ((await em.count(EngineeringProviderSchema)) === 0) {
      const providers: EngineeringProviderRecord[] = [
        { id: 'claude', companyId: DEFAULT_COMPANY_ID, name: 'Claude', active: true, worktrees: 4, threads: 16, running: 2, model: 'Architecture & Code Review' },
        { id: 'codex', companyId: DEFAULT_COMPANY_ID, name: 'Codex', active: true, worktrees: 3, threads: 14, running: 2, model: 'Automated Refactor & Tests' },
        { id: 'opencode', companyId: DEFAULT_COMPANY_ID, name: 'OpenCode', active: true, worktrees: 3, threads: 10, running: 1, model: 'Local Worktree Runner' },
        { id: 'acp', companyId: DEFAULT_COMPANY_ID, name: 'ACP', active: true, worktrees: 2, threads: 8, running: 1, model: 'Agent Control Protocol' },
      ];
      providers.forEach((p) => em.persist(em.create(EngineeringProviderSchema, p)));
    }

    const jobs = [
      { id: 'eng-1', companyId: DEFAULT_COMPANY_ID, repo: 'craft/web', branch: 'release/v2.0.0', provider: 'Claude', agentId: 'agent-eng', tagIdsJson: JSON.stringify(['Release', 'CI-Gate']), progress: 72, status: 'Running' },
      { id: 'eng-2', companyId: DEFAULT_COMPANY_ID, repo: 'craft/core-bus', branch: 'feat/acp-v2', provider: 'Codex', agentId: 'agent-eng', tagIdsJson: JSON.stringify(['ACP', 'CI-Gate']), progress: 100, status: 'Deployed' },
      { id: 'eng-3', companyId: DEFAULT_COMPANY_ID, repo: 'craft/ledger', branch: 'fix/tax-rounding', provider: 'OpenCode', agentId: 'agent-finance', tagIdsJson: JSON.stringify(['Hotfix']), progress: 35, status: 'Queued' },
    ];
    for (const j of jobs) {
      const existing = await em.findOne(JobEntity, { id: j.id }) as Record<string, unknown> | null;
      if (!existing) {
        em.persist(em.create(JobEntity, j));
      } else {
        if (!existing.agentId && j.agentId) existing.agentId = j.agentId;
        if (!existing.tagIdsJson && j.tagIdsJson) existing.tagIdsJson = j.tagIdsJson;
      }
    }
    await em.flush();
  },
};
