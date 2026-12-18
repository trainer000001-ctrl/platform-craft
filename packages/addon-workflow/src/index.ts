import {
  AddonModule,
  compileEntitySchema,
  DEFAULT_COMPANY_ID,
  defineModel,
  fields,
} from '@craft/orm-engine';

export const workflowStepModel = defineModel({
  model: 'workflow.pipeline.step',
  addonName: 'addon-workflow',
  tableName: 'craft_workflow_pipeline_step',
  entityName: 'WorkflowPipelineStep',
  navId: 'workflow',
  title: 'Workflow Steps',
  singularTitle: 'Pipeline Step',
  subtitle: 'One2many execution steps within a workflow pipeline',
  layer: 'execution',
  accent: 'lime',
  icon: 'git-branch',
  hasThread: false,
  supportsArchive: false,
  fields: {
    pipelineId: fields.many2one('Pipeline', 'workflow.pipeline', { required: true }),
    name: fields.char('Step Name', {
      required: true,
      placeholder: 'e.g. Unit Test Pass & Gates Verified',
    }),
    sequence: fields.number('Sequence', { defaultValue: 10 }),
    status: fields.status(
      'Status',
      [
        { value: 'Pending', label: 'Pending' },
        { value: 'Done', label: 'Done' },
        { value: 'Failed', label: 'Failed' },
      ],
      { defaultValue: 'Pending', triggersOnchange: true },
    ),
  },
  view: {
    defaultMode: 'list',
    supportedModes: ['list', 'schema'],
    searchFields: ['name'],
    emptyTitle: 'No steps in pipeline',
    emptyDescription: 'Add procedural steps to this workflow pipeline.',
  },
});

export const workflowPipelineModel = defineModel({
  model: 'workflow.pipeline',
  addonName: 'addon-workflow',
  tableName: 'craft_workflow_pipeline',
  entityName: 'WorkflowPipeline',
  navId: 'workflow',
  title: 'Workflow OS',
  singularTitle: 'Workflow',
  subtitle: 'Tasks · Org Ownership · Steps (One2many) · Tags · Corpus-Gated Approvals (Addon: addon-workflow)',
  layer: 'execution',
  accent: 'lime',
  icon: 'git-branch',
  hasThread: true,
  supportsArchive: true,
  smartButtons: [
    {
      id: 'pipeline_org_workflows',
      label: 'Team Pipelines',
      icon: 'git-branch',
      targetModel: 'workflow.pipeline',
      domainField: 'orgUnitId',
      targetNavId: 'workflow',
    },
  ],
  fields: {
    title: fields.char('Workflow', {
      required: true,
      tracking: true,
      placeholder: 'e.g. Release: v2.0.1',
    }),
    department: fields.select(
      'Department',
      [
        { value: 'Engineering', label: 'Engineering' },
        { value: 'Operations', label: 'Operations' },
        { value: 'Finance', label: 'Finance' },
        { value: 'Sales', label: 'Sales' },
        { value: 'Product', label: 'Product' },
      ],
      { defaultValue: 'Engineering', tracking: true },
    ),
    orgUnitId: fields.many2one('Owning Team', 'organization.unit', {
      required: false,
      tracking: true,
      showInList: true,
      triggersOnchange: true,
    }),
    owner: fields.char('Assigned Owner', { defaultValue: 'Engineering Agent', tracking: true }),
    progress: fields.percentage('Progress', { defaultValue: 20, tracking: true }),
    tagIds: fields.many2many(
      'Tags',
      [
        { value: 'Release', label: 'Release' },
        { value: 'Corpus-Gated', label: 'Corpus-Gated' },
        { value: 'Security', label: 'Security' },
        { value: 'Procurement', label: 'Procurement' },
        { value: 'Infra', label: 'Infra' },
        { value: 'Finance', label: 'Finance' },
      ],
      { tracking: true, showInList: true },
    ),
    status: fields.status(
      'Status',
      [
        { value: 'Pending', label: 'Pending' },
        { value: 'Running', label: 'Running' },
        { value: 'Completed', label: 'Completed' },
      ],
      { defaultValue: 'Running', tracking: true, triggersOnchange: true },
    ),
    stepsCompleted: fields.number('Steps Done', { defaultValue: 1, showInList: false }),
    stepsTotal: fields.number('Total Steps', { defaultValue: 5, showInList: false }),
    lastUpdated: fields.char('Updated', { defaultValue: 'Just now', showInForm: false }),
    stepIds: fields.one2many('Pipeline Steps (One2many)', 'workflow.pipeline.step', 'pipelineId', {
      showInList: false,
      showInKanban: false,
      showInForm: true,
    }),
  },
  view: {
    defaultMode: 'list',
    supportedModes: ['list', 'form', 'kanban', 'pivot', 'graph', 'schema'],
    kanbanGroupBy: 'status',
    pivotRowBy: 'department',
    pivotColBy: 'status',
    pivotMeasure: 'progress',
    searchFields: ['title', 'department', 'owner', 'status'],
    searchFilters: [
      { name: 'running', label: 'Running', domain: [['status', '=', 'Running']] },
      { name: 'pending', label: 'Pending', domain: [['status', '=', 'Pending']] },
      { name: 'high_progress', label: 'Progress >= 70%', domain: [['progress', '>=', 70]] },
      { name: 'corpus_gated', label: 'Corpus-Gated', domain: [['tagIds', 'in', ['Corpus-Gated']]] },
    ],
    groupByOptions: ['status', 'department', 'orgUnitId'],
    emptyTitle: 'No workflows configured',
    emptyDescription: 'Create an automated workflow pipeline to orchestrate company operations.',
  },
  actions: [{ name: 'advance_step', label: 'Advance Step', scope: 'row', variant: 'accent' }],
  beforePersistHook: async ({ candidate, one2many }) => {
    if (one2many && Array.isArray(one2many['stepIds'])) {
      const steps = one2many['stepIds'] as Array<Record<string, unknown>>;
      candidate.stepsTotal = steps.length;
      const completed = steps.filter((s) => s.status === 'Done').length;
      candidate.stepsCompleted = completed;
      candidate.progress =
        steps.length > 0 ? Math.round((completed / steps.length) * 100) : candidate.progress;
      if (Number(candidate.progress ?? 0) >= 100) candidate.status = 'Completed';
    }
  },
  methods: {
    async advance_step(self) {
      const [wf] = await self.read();
      if (!wf) return null;

      let status = String(wf.status);
      let progress = Number(wf.progress ?? 0);
      let stepsCompleted = Number(wf.stepsCompleted ?? 0);
      const stepsTotal = Math.max(1, Number(wf.stepsTotal ?? 5));

      if (status === 'Completed') {
        status = 'Running';
        progress = 25;
        stepsCompleted = 1;
      } else {
        stepsCompleted = Math.min(stepsTotal, stepsCompleted + 1);
        progress =
          stepsCompleted >= stepsTotal
            ? 100
            : Math.min(100, Math.max(progress + 20, Math.round((stepsCompleted / stepsTotal) * 100)));
        status = progress >= 100 ? 'Completed' : 'Running';
      }

      await self.write({
        status,
        progress,
        stepsCompleted,
        lastUpdated: 'Just now',
      });
      const [updated] = await self.browse(self.ids).read();
      const logActivity = self.env.context.logActivity as
        | ((input: Record<string, unknown>) => Promise<void>)
        | undefined;
      if (logActivity) {
        await logActivity({
          title: `Workflow: ${wf.title}`,
          detail:
            status === 'Completed'
              ? 'Pipeline completed (100%)'
              : `Advanced to ${progress}% (${status})`,
          category: 'business',
          accent: 'amber',
          iconType: 'workflow',
          companyId: String(wf.companyId ?? self.env.companyId),
        });
      }
      return updated ?? null;
    },
    async cron_autovacuum_steps(self) {
      const completed = await self.search([['status', '=', 'Completed']]);
      return { cleanedPipelines: completed.length, executedAt: new Date().toISOString() };
    },
  },
});

export const WorkflowPipelineSchema = compileEntitySchema(workflowPipelineModel);
export const WorkflowStepSchema = compileEntitySchema(workflowStepModel);

export const addonWorkflow: AddonModule = {
  manifest: {
    name: 'addon-workflow',
    displayName: 'Workflow OS',
    version: '2.0.0',
    category: 'operations',
    summary: 'Step-based company process orchestration, approvals, and live execution pipelines.',
    depends: ['addon-base', 'addon-organization'],
    autoInstall: true,
    models: ['workflow.pipeline', 'workflow.pipeline.step'],
  },
  models: [workflowPipelineModel, workflowStepModel],
  navigation: [
    { id: 'workflow', label: 'Workflow', icon: 'git-branch', order: 6, addonName: 'addon-workflow', surfaceId: 'workbench', domainGroup: 'delivery-automation' },
  ],
  async seed(em, env) {
    const Entity = env?.registry?.get('workflow.pipeline')?.entity ?? WorkflowPipelineSchema;
    const StepEntity = env?.registry?.get('workflow.pipeline.step')?.entity ?? WorkflowStepSchema;

    const rows = [
      { id: 'wf-release-080', companyId: DEFAULT_COMPANY_ID, title: 'Release: v2.0.0', department: 'Engineering', orgUnitId: 'org-1', progress: 72, status: 'Running', owner: 'Engineering Agent', stepsCompleted: 5, stepsTotal: 7, tagIdsJson: JSON.stringify(['Release', 'Corpus-Gated']), lastUpdated: '2m ago' },
      { id: 'wf-proc-hw042', companyId: DEFAULT_COMPANY_ID, title: 'Procurement: HW-042', department: 'Operations', orgUnitId: 'org-4', progress: 60, status: 'Running', owner: 'Operations Agent', stepsCompleted: 3, stepsTotal: 5, tagIdsJson: JSON.stringify(['Procurement', 'Infra']), lastUpdated: '9m ago' },
      { id: 'wf-inv-0027', companyId: DEFAULT_COMPANY_ID, title: 'Invoice: INV-0027', department: 'Finance', orgUnitId: 'org-3', progress: 0, status: 'Pending', owner: 'Finance Agent', stepsCompleted: 0, stepsTotal: 4, tagIdsJson: JSON.stringify(['Finance', 'Corpus-Gated']), lastUpdated: '24m ago' },
      { id: 'wf-nvl-1', companyId: 'novalabs', title: 'Genomics Pipeline Batch-9', department: 'Engineering', orgUnitId: 'org-nvl-1', progress: 85, status: 'Running', owner: 'Engineering Agent', stepsCompleted: 6, stepsTotal: 7, tagIdsJson: JSON.stringify(['Release', 'Corpus-Gated']), lastUpdated: '5m ago' },
    ];
    for (const row of rows) {
      const existing = await em.findOne(Entity, { id: row.id }) as Record<string, unknown> | null;
      if (!existing) {
        em.persist(em.create(Entity, row));
      } else {
        if (!existing.orgUnitId && row.orgUnitId) existing.orgUnitId = row.orgUnitId;
        if (!existing.tagIdsJson && row.tagIdsJson) existing.tagIdsJson = row.tagIdsJson;
      }
    }

    const steps = [
      { id: 'wfs-1', companyId: DEFAULT_COMPANY_ID, pipelineId: 'wf-release-080', name: 'Contract & Types Verification', sequence: 10, status: 'Done' },
      { id: 'wfs-2', companyId: DEFAULT_COMPANY_ID, pipelineId: 'wf-release-080', name: 'EntitySchema & Addon Registry Compilation', sequence: 20, status: 'Done' },
      { id: 'wfs-3', companyId: DEFAULT_COMPANY_ID, pipelineId: 'wf-release-080', name: 'Divine Corpus & Gate Audit Validation', sequence: 30, status: 'Done' },
      { id: 'wfs-4', companyId: DEFAULT_COMPANY_ID, pipelineId: 'wf-release-080', name: 'Automated Local Gate and E2E Tests', sequence: 40, status: 'Pending' },
      { id: 'wfs-5', companyId: DEFAULT_COMPANY_ID, pipelineId: 'wf-proc-hw042', name: 'Vendor Specification Review', sequence: 10, status: 'Done' },
      { id: 'wfs-6', companyId: DEFAULT_COMPANY_ID, pipelineId: 'wf-proc-hw042', name: 'Purchase Order Approval & Settlement', sequence: 20, status: 'Pending' },
    ];
    for (const s of steps) {
      if (!(await em.findOne(StepEntity, { id: s.id }))) {
        em.persist(em.create(StepEntity, s));
      }
    }

    await em.flush();
  },
};
