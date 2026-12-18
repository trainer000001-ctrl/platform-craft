import {
  AddonModule,
  compileEntitySchema,
  DEFAULT_COMPANY_ID,
  defineModel,
  fields,
} from '@craft/orm-engine';

export const orgUnitModel = defineModel({
  model: 'organization.unit',
  addonName: 'addon-organization',
  tableName: 'craft_org_unit',
  entityName: 'OrgUnit',
  navId: 'organization',
  title: 'Organization OS',
  singularTitle: 'Team Unit',
  subtitle: 'People · Teams · Parent Hierarchy · Capabilities (Addon: addon-organization)',
  layer: 'record',
  accent: 'amber',
  icon: 'users',
  hasThread: true,
  supportsArchive: true,
  smartButtons: [
    {
      id: 'sub_teams',
      label: 'Sub-Teams',
      icon: 'users',
      targetModel: 'organization.unit',
      domainField: 'parentUnitId',
      targetNavId: 'organization',
    },
    {
      id: 'unit_workflows',
      label: 'Pipelines',
      icon: 'git-branch',
      targetModel: 'workflow.pipeline',
      domainField: 'orgUnitId',
      targetNavId: 'workflow',
    },
  ],
  fields: {
    name: fields.char('Team / Guild', {
      required: true,
      tracking: true,
      placeholder: 'e.g. Core Platform Guild',
    }),
    department: fields.select(
      'Department',
      [
        { value: 'Engineering', label: 'Engineering' },
        { value: 'Operations', label: 'Operations' },
        { value: 'Finance', label: 'Finance' },
        { value: 'Growth', label: 'Growth' },
        { value: 'Executive Office', label: 'Executive Office' },
      ],
      { defaultValue: 'Engineering', tracking: true },
    ),
    parentUnitId: fields.many2one('Parent Unit (Many2one)', 'organization.unit', {
      required: false,
      tracking: true,
      showInList: true,
    }),
    lead: fields.char('Lead', {
      required: true,
      tracking: true,
      placeholder: 'e.g. R. Fahlevi',
    }),
    headcount: fields.number('Members', { defaultValue: 6, tracking: true }),
    focusScore: fields.percentage('Focus Score', { defaultValue: 92, tracking: true }),
    capabilityTags: fields.many2many(
      'Capabilities',
      [
        { value: 'Platform', label: 'Platform' },
        { value: 'AI-Agents', label: 'AI-Agents' },
        { value: 'Revenue', label: 'Revenue' },
        { value: 'Compliance', label: 'Compliance' },
        { value: 'Robotics', label: 'Robotics' },
        { value: 'Research', label: 'Research' },
      ],
      { tracking: true, showInList: true },
    ),
    status: fields.status(
      'Status',
      [
        { value: 'Active', label: 'Active' },
        { value: 'Hiring', label: 'Hiring' },
        { value: 'Paused', label: 'Paused' },
      ],
      { defaultValue: 'Active', tracking: true },
    ),
  },
  view: {
    defaultMode: 'list',
    supportedModes: ['list', 'form', 'kanban', 'pivot', 'graph', 'schema'],
    kanbanGroupBy: 'status',
    pivotRowBy: 'department',
    pivotColBy: 'status',
    pivotMeasure: 'headcount',
    searchFields: ['name', 'department', 'lead'],
    searchFilters: [
      { name: 'active', label: 'Active Units', domain: [['status', '=', 'Active']] },
      { name: 'hiring', label: 'Hiring Now', domain: [['status', '=', 'Hiring']] },
      { name: 'high_focus', label: 'Focus >= 92%', domain: [['focusScore', '>=', 92]] },
    ],
    groupByOptions: ['department', 'status'],
    emptyTitle: 'No organizational units yet',
    emptyDescription: 'Create a team or guild to model roles and reporting structure.',
  },
  actions: [{ name: 'toggle_hiring', label: 'Toggle Hiring', scope: 'row', variant: 'secondary' }],
  methods: {
    async toggle_hiring(self) {
      const [unit] = await self.read();
      if (!unit) return null;
      const nextStatus = unit.status === 'Hiring' ? 'Active' : 'Hiring';
      await self.write({ status: nextStatus });
      const [updated] = await self.browse(self.ids).read();
      const logActivity = self.env.context.logActivity as
        | ((input: Record<string, unknown>) => Promise<void>)
        | undefined;
      if (logActivity) {
        await logActivity({
          title: `Organization: ${unit.name}`,
          detail: `Status updated to ${nextStatus}`,
          category: 'business',
          accent: 'amber',
          iconType: 'system',
          companyId: String(unit.companyId ?? self.env.companyId),
        });
      }
      return updated ?? null;
    },
  },
});

export const OrgUnitSchema = compileEntitySchema(orgUnitModel);

export const addonOrganization: AddonModule = {
  manifest: {
    name: 'addon-organization',
    displayName: 'Organization OS',
    version: '2.0.0',
    category: 'operations',
    summary: 'People, teams, guilds, and organizational roles backed by MikroORM.',
    depends: ['addon-base'],
    autoInstall: true,
    models: ['organization.unit'],
  },
  models: [orgUnitModel],
  navigation: [
    { id: 'organization', label: 'Organization', icon: 'users', order: 2, addonName: 'addon-organization', surfaceId: 'workbench', domainGroup: 'people-accounts' },
  ],
  async seed(em, env) {
    const Entity = env?.registry?.get('organization.unit')?.entity ?? OrgUnitSchema;
    const rows = [
      { id: 'org-3', companyId: DEFAULT_COMPANY_ID, name: 'Executive Office', department: 'Executive Office', lead: 'Executive Assistant', headcount: 5, focusScore: 96, capabilityTagsJson: JSON.stringify(['Compliance', 'AI-Agents']), status: 'Active' },
      { id: 'org-1', companyId: DEFAULT_COMPANY_ID, name: 'Core Platform Guild', department: 'Engineering', parentUnitId: 'org-3', lead: 'R. Fahlevi', headcount: 16, focusScore: 98, capabilityTagsJson: JSON.stringify(['Platform', 'AI-Agents']), status: 'Active' },
      { id: 'org-2', companyId: DEFAULT_COMPANY_ID, name: 'Revenue & Partnerships', department: 'Growth', parentUnitId: 'org-3', lead: 'M. Tanaka', headcount: 11, focusScore: 91, capabilityTagsJson: JSON.stringify(['Revenue']), status: 'Hiring' },
      { id: 'org-4', companyId: DEFAULT_COMPANY_ID, name: 'Global Operations Desk', department: 'Operations', parentUnitId: 'org-3', lead: 'Operations Agent', headcount: 10, focusScore: 89, capabilityTagsJson: JSON.stringify(['Platform', 'Compliance']), status: 'Active' },
      { id: 'org-nvl-1', companyId: 'novalabs', name: 'NovaLabs Genomics Core', department: 'Engineering', lead: 'Dr. L. Chen', headcount: 24, focusScore: 95, capabilityTagsJson: JSON.stringify(['Research', 'AI-Agents']), status: 'Active' },
      { id: 'org-hyp-1', companyId: 'hyperion-ops', name: 'Autonomous Robotics Fleet', department: 'Operations', lead: 'K. Sato', headcount: 32, focusScore: 97, capabilityTagsJson: JSON.stringify(['Robotics', 'Platform']), status: 'Active' },
    ];
    for (const row of rows) {
      const existing = await em.findOne(Entity, { id: row.id }) as Record<string, unknown> | null;
      if (!existing) {
        em.persist(em.create(Entity, row));
      } else {
        if (!existing.parentUnitId && row.parentUnitId) existing.parentUnitId = row.parentUnitId;
        if (!existing.capabilityTagsJson && row.capabilityTagsJson) existing.capabilityTagsJson = row.capabilityTagsJson;
      }
    }
    await em.flush();
  },
};
