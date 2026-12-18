import {
  AddonModule,
  compileEntitySchema,
  DEFAULT_COMPANY_ID,
  defineModel,
  extendModel,
  fields,
} from '@craft/orm-engine';

export const aiAgentModel = defineModel({
  model: 'intelligence.agent',
  addonName: 'addon-intelligence',
  tableName: 'craft_ai_agent',
  entityName: 'AiAgent',
  navId: 'intelligence',
  title: 'Intelligence OS',
  singularTitle: 'AI Agent',
  subtitle: 'Agents · Knowledge · Autonomous Decision Fleet (Addon: addon-intelligence)',
  layer: 'intelligence',
  accent: 'cyan',
  icon: 'sparkles',
  hasThread: true,
  supportsArchive: true,
  extraColumns: {
    accent: { type: 'string', default: 'magenta' },
    isLead: { type: 'boolean', default: false },
    sparklineJson: { type: 'string', default: '[32,44,48,56,62,70,74,80,86]' },
  },
  defaultValues: {
    accent: 'magenta',
    isLead: false,
    sparklineJson: JSON.stringify([32, 44, 48, 56, 62, 70, 74, 80, 86]),
  },
  fields: {
    name: fields.char('Agent Name', {
      required: true,
      tracking: true,
      placeholder: 'e.g. Security Sentinel',
    }),
    department: fields.select(
      'Department',
      [
        { value: 'Executive Office', label: 'Executive Office' },
        { value: 'Finance', label: 'Finance' },
        { value: 'Operations', label: 'Operations' },
        { value: 'Sales', label: 'Sales' },
        { value: 'Engineering', label: 'Engineering' },
        { value: 'Product', label: 'Product' },
      ],
      { defaultValue: 'Operations', tracking: true },
    ),
    role: fields.char('Primary Mission', {
      required: true,
      tracking: true,
      placeholder: 'e.g. Continuous audit & anomaly triage',
    }),
    tagIds: fields.many2many(
      'Capabilities',
      [
        { value: 'Corpus-Gated', label: 'Corpus-Gated' },
        { value: 'Finance-ORM', label: 'Finance-ORM' },
        { value: 'Workflow-Ops', label: 'Workflow-Ops' },
        { value: 'Code-Review', label: 'Code-Review' },
        { value: 'Executive', label: 'Executive' },
      ],
      { tracking: true, showInList: true },
    ),
    status: fields.status(
      'Status',
      [
        { value: 'Online', label: 'Online' },
        { value: 'Working', label: 'Working' },
        { value: 'Running', label: 'Running' },
        { value: 'Busy', label: 'Busy' },
        { value: 'Paused', label: 'Paused' },
      ],
      { defaultValue: 'Online', tracking: true },
    ),
    tasksCompleted: fields.number('Tasks Done', { defaultValue: 1, tracking: true }),
    currentTask: fields.textarea('Active Task', {
      defaultValue: 'Initialized for autonomous department execution',
      tracking: true,
    }),
  },
  view: {
    defaultMode: 'list',
    supportedModes: ['list', 'form', 'kanban', 'pivot', 'graph', 'schema'],
    kanbanGroupBy: 'status',
    pivotRowBy: 'department',
    pivotColBy: 'status',
    pivotMeasure: 'tasksCompleted',
    searchFields: ['name', 'department', 'role', 'currentTask'],
    searchFilters: [
      { name: 'active_agents', label: 'Active Fleet', domain: [['status', 'in', ['Online', 'Working', 'Running', 'Busy']]] },
      { name: 'paused', label: 'Paused', domain: [['status', '=', 'Paused']] },
      { name: 'high_throughput', label: 'Tasks >= 100', domain: [['tasksCompleted', '>=', 100]] },
    ],
    groupByOptions: ['department', 'status'],
    emptyTitle: 'No AI Agents deployed',
    emptyDescription: 'Deploy an autonomous department agent to run workflows and monitor signals.',
  },
  actions: [
    { name: 'toggle_pause', label: 'Pause / Resume', scope: 'row', variant: 'secondary' },
    {
      name: 'dispatch_task',
      label: 'Dispatch Task',
      scope: 'row',
      variant: 'accent',
      promptField: {
        name: 'task',
        label: 'Directive for Agent',
        placeholder: 'e.g. Audit Q4 invoices and flag variance > 5%',
      },
    },
  ],
  methods: {
    async toggle_pause(self) {
      const [agent] = await self.read();
      if (!agent) return null;
      const nextStatus = agent.status === 'Paused' ? 'Online' : 'Paused';
      await self.write({ status: nextStatus });
      const [updated] = await self.browse(self.ids).read();
      const logActivity = self.env.context.logActivity as
        | ((input: Record<string, unknown>) => Promise<void>)
        | undefined;
      if (logActivity) {
        await logActivity({
          title: `Agent: ${agent.name}`,
          detail: `State switched to ${nextStatus}`,
          category: 'agent',
          accent: 'cyan',
          iconType: 'agent',
          companyId: String(agent.companyId ?? self.env.companyId),
        });
      }
      return updated ?? null;
    },
    async dispatch_task(self, _superFn, rawPayload) {
      const payload = (rawPayload ?? {}) as Record<string, unknown>;
      const taskText = String(payload.task ?? '').trim();
      if (!taskText) {
        throw new Error('Task directive is required.');
      }
      const [agent] = await self.read();
      if (!agent) return null;
      let spark = [32, 44, 48, 56, 62, 70, 74, 80, 86];
      try {
        const parsed = JSON.parse(String(agent.sparklineJson ?? '[]'));
        if (Array.isArray(parsed) && parsed.length > 0) spark = parsed.map(Number);
      } catch {
        // fallback sparkline
      }
      await self.write(
        {
          status: 'Working',
          currentTask: taskText,
          tasksCompleted: Number(agent.tasksCompleted ?? 0) + 1,
        },
        {
          internalValues: {
            sparklineJson: JSON.stringify([...spark.slice(1), 90]),
          },
        },
      );
      const [updated] = await self.browse(self.ids).read();
      const logActivity = self.env.context.logActivity as
        | ((input: Record<string, unknown>) => Promise<void>)
        | undefined;
      if (logActivity) {
        await logActivity({
          title: `Agent: ${agent.name}`,
          detail: taskText,
          category: 'agent',
          accent: 'cyan',
          iconType: 'agent',
          companyId: String(agent.companyId ?? self.env.companyId),
        });
      }
      return updated ?? null;
    },
  },
});

export const financeRiskExtension = extendModel('finance.invoice', {
  addonName: 'addon-intelligence',
  fields: {
    corpusRiskLevel: fields.select(
      'AI Corpus Risk',
      [
        { value: 'Low', label: 'Low' },
        { value: 'Medium', label: 'Medium' },
        { value: 'Elevated', label: 'Elevated' },
      ],
      { defaultValue: 'Low', tracking: true, showInList: false },
    ),
    aiAuditSummary: fields.textarea('AI Verification Note', {
      defaultValue: 'Awaiting automated Mizan reconciliation scan.',
      showInList: false,
      showInKanban: false,
    }),
  },
  onchangeHook: ({ values }) => {
    const amt = Number(values.amount ?? 0);
    const risk = amt >= 50000 ? 'Elevated' : amt >= 25000 ? 'Medium' : 'Low';
    return {
      values: {
        ...values,
        corpusRiskLevel: risk,
      },
    };
  },
});

export const AiAgentSchema = compileEntitySchema(aiAgentModel);

export const addonIntelligence: AddonModule = {
  manifest: {
    name: 'addon-intelligence',
    displayName: 'Intelligence OS',
    version: '2.0.0',
    category: 'intelligence',
    summary: 'Autonomous AI agents plus cross-addon _inherit AI risk telemetry extension on finance.invoice.',
    depends: ['addon-base', 'addon-workflow', 'addon-finance'],
    autoInstall: true,
    models: ['intelligence.agent'],
  },
  models: [aiAgentModel],
  extensions: [financeRiskExtension],
  navigation: [
    { id: 'intelligence', label: 'Intelligence', icon: 'sparkles', order: 7, addonName: 'addon-intelligence', surfaceId: 'workbench', domainGroup: 'delivery-automation' },
  ],
  async seed(em, env) {
    const AgentEntity = env?.registry?.get('intelligence.agent')?.entity ?? AiAgentSchema;

    if ((await em.count(AgentEntity)) === 0) {
      const rows = [
        { id: 'agent-exec', companyId: DEFAULT_COMPANY_ID, name: 'Executive Assistant', status: 'Online', department: 'Executive Office', role: 'Strategic Briefing & Approvals', accent: 'blue', isLead: true, sparklineJson: JSON.stringify([40, 48, 52, 60, 58, 72, 85, 82, 91]), tasksCompleted: 148, currentTask: 'Preparing Q4 Board Operations Summary' },
        { id: 'agent-finance', companyId: DEFAULT_COMPANY_ID, name: 'Finance Agent', status: 'Working', department: 'Finance', role: 'Ledger Reconciliation & Invoicing', accent: 'amber', isLead: false, sparklineJson: JSON.stringify([28, 35, 30, 52, 46, 68, 62, 74, 70]), tasksCompleted: 96, currentTask: 'Reviewing Invoice INV-0027 for Acme Creative' },
        { id: 'agent-ops', companyId: DEFAULT_COMPANY_ID, name: 'Operations Agent', status: 'Running', department: 'Operations', role: 'Procurement & Capacity Scaling', accent: 'emerald', isLead: false, sparklineJson: JSON.stringify([32, 42, 38, 64, 58, 70, 66, 78, 72]), tasksCompleted: 114, currentTask: 'Tracking Hardware Procurement HW-042 shipment' },
        { id: 'agent-sales', companyId: DEFAULT_COMPANY_ID, name: 'Sales Agent', status: 'Working', department: 'Sales', role: 'Pipeline Qualification & CRM', accent: 'orange', isLead: false, sparklineJson: JSON.stringify([22, 30, 44, 38, 56, 52, 68, 60, 64]), tasksCompleted: 83, currentTask: 'Qualifying Acme Creative expansion opportunity CP-1042' },
        { id: 'agent-eng', companyId: DEFAULT_COMPANY_ID, name: 'Engineering Agent', status: 'Busy', department: 'Engineering', role: 'CI/CD Builds & Multi-Worktree PRs', accent: 'cyan', isLead: false, sparklineJson: JSON.stringify([50, 44, 72, 65, 86, 74, 92, 84, 88]), tasksCompleted: 219, currentTask: 'Running integration suite on craft/web release v2.0.0' },
      ];
      rows.forEach((r) => em.persist(em.create(AgentEntity, r)));
    }

    // Backfill _inherit AI risk columns on seeded finance.invoice rows
    const InvoiceEntity = env?.registry?.get('finance.invoice')?.entity;
    if (InvoiceEntity) {
      const enrichments: Record<string, { corpusRiskLevel: string; aiAuditSummary: string }> = {
        'fin-1': { corpusRiskLevel: 'Low', aiAuditSummary: 'Verified against Kitabah & Mizan anchors; 2 line items reconciled.' },
        'fin-2': { corpusRiskLevel: 'Low', aiAuditSummary: 'Settled Stripe payout matches Q4 enterprise subscription schedule.' },
        'fin-3': { corpusRiskLevel: 'Low', aiAuditSummary: 'Infrastructure capacity spend approved under budget cap.' },
        'fin-nvl-1': { corpusRiskLevel: 'Low', aiAuditSummary: 'NovaLabs multi-tenant billing settled.' },
        'fin-nvl-2': { corpusRiskLevel: 'Medium', aiAuditSummary: 'Pending sign-off on compute allocation add-on.' },
        'fin-hyp-1': { corpusRiskLevel: 'Low', aiAuditSummary: 'Industrial fleet phase-1 milestone collected.' },
      };
      for (const [id, data] of Object.entries(enrichments)) {
        const inv = (await em.findOne(InvoiceEntity, { id })) as Record<string, unknown> | null;
        if (inv) {
          if (!inv.corpusRiskLevel) inv.corpusRiskLevel = data.corpusRiskLevel;
          if (!inv.aiAuditSummary) inv.aiAuditSummary = data.aiAuditSummary;
        }
      }
    }

    await em.flush();
  },
};
