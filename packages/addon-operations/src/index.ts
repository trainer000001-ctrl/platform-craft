import { EntitySchema } from '@mikro-orm/core';
import {
  AddonModule,
  DEFAULT_COMPANY_ID,
  defineModel,
  fields,
  MAGIC_PROPERTY_DEFS,
  type MagicAuditFields,
} from '@craft/orm-engine';

export interface OperationalItemRecord extends Partial<MagicAuditFields> {
  id: string;
  domain: 'resources' | 'relationships' | 'communication' | 'integrations';
  title: string;
  subtitle: string;
  orgUnitId?: string;
  owner: string;
  metric: string;
  tagIdsJson?: string;
  status: string;
}

export const OperationalItemSchema = new EntitySchema<OperationalItemRecord>({
  name: 'OperationalItem',
  tableName: 'craft_ops_item',
  properties: {
    id: { type: 'string', primary: true },
    domain: { type: 'string' },
    title: { type: 'string' },
    subtitle: { type: 'string' },
    orgUnitId: { type: 'string', nullable: true },
    owner: { type: 'string' },
    metric: { type: 'string' },
    tagIdsJson: { type: 'string', nullable: true },
    status: { type: 'string' },
    ...MAGIC_PROPERTY_DEFS,
  },
});

function makeOpsModel(config: {
  model: string;
  domain: OperationalItemRecord['domain'];
  navId: 'resources' | 'relationships' | 'communication' | 'integrations';
  title: string;
  singularTitle: string;
  subtitle: string;
  layer: 'record' | 'execution';
  accent: 'amber' | 'cyan' | 'magenta';
  icon: string;
  actionLabel: string;
  tagOptions: Array<{ value: string; label: string }>;
}) {
  return defineModel({
    model: config.model,
    addonName: 'addon-operations',
    entity: OperationalItemSchema,
    tableName: 'craft_ops_item',
    entityName: 'OperationalItem',
    filter: { domain: config.domain },
    defaultValues: { domain: config.domain },
    navId: config.navId,
    title: config.title,
    singularTitle: config.singularTitle,
    subtitle: `${config.subtitle} (Addon: addon-operations)`,
    layer: config.layer,
    accent: config.accent,
    icon: config.icon,
    hasThread: true,
    supportsArchive: true,
    smartButtons:
      config.domain === 'relationships'
        ? [
            {
              id: 'account_invoices',
              label: 'Invoices',
              icon: 'landmark',
              targetModel: 'finance.invoice',
              domainField: 'customerId',
              targetNavId: 'finance',
            },
          ]
        : undefined,
    fields: {
      title: fields.char('Name', {
        required: true,
        tracking: true,
        placeholder: `Enter ${config.singularTitle.toLowerCase()} name`,
      }),
      subtitle: fields.char('Details', {
        required: true,
        tracking: true,
        placeholder: 'Operational context or endpoint',
      }),
      orgUnitId: fields.many2one('Team Unit', 'organization.unit', {
        required: false,
        tracking: true,
        showInList: true,
      }),
      owner: fields.char('Owner', { defaultValue: 'Operations Agent', tracking: true }),
      metric: fields.char('Key Metric', { defaultValue: 'Nominal', tracking: true }),
      tagIds: fields.many2many('Tags', config.tagOptions, { tracking: true, showInList: true }),
      status: fields.status(
        'Status',
        [
          { value: 'Active', label: 'Active' },
          { value: 'Connected', label: 'Connected' },
          { value: 'Pending', label: 'Pending' },
          { value: 'Attention', label: 'Attention' },
        ],
        { defaultValue: 'Active', tracking: true },
      ),
    },
    view: {
      defaultMode: 'list',
      supportedModes: ['list', 'form', 'kanban', 'pivot', 'graph', 'schema'],
      kanbanGroupBy: 'status',
      pivotRowBy: 'status',
      pivotColBy: 'owner',
      pivotMeasure: '__count',
      searchFields: ['title', 'subtitle', 'owner', 'metric'],
      searchFilters: [
        { name: 'active_connected', label: 'Active / Connected', domain: [['status', 'in', ['Active', 'Connected']]] },
        { name: 'attention_pending', label: 'Attention / Pending', domain: [['status', 'in', ['Attention', 'Pending']]] },
      ],
      groupByOptions: ['status', 'owner', 'orgUnitId'],
      emptyTitle: `No ${config.title} records`,
      emptyDescription: `Create a new ${config.singularTitle.toLowerCase()} record via metadata form.`,
    },
    actions: [{ name: 'sync_item', label: config.actionLabel, scope: 'row', variant: 'secondary' }],
    methods: {
      async sync_item(self) {
        const [item] = await self.read();
        if (!item) return null;
        const domain = String(item.domain ?? config.domain);
        const nextStatus = domain === 'integrations' ? 'Connected' : 'Active';
        const metricStr = String(item.metric ?? '');
        const nextMetric = metricStr.includes('84%') ? '62% Load' : metricStr;
        await self.write({ status: nextStatus, metric: nextMetric });
        const [updated] = await self.browse(self.ids).read();
        const logActivity = self.env.context.logActivity as
          | ((input: Record<string, unknown>) => Promise<void>)
          | undefined;
        if (logActivity) {
          await logActivity({
            title: `${domain.charAt(0).toUpperCase() + domain.slice(1)}: ${item.title}`,
            detail: `Synchronized via addon-operations (${nextStatus})`,
            category: domain === 'resources' || domain === 'integrations' ? 'system' : 'business',
            accent: 'magenta',
            iconType: domain === 'resources' ? 'resource' : 'customer',
            companyId: String(item.companyId ?? self.env.companyId),
          });
        }
        return updated ?? null;
      },
    },
  });
}

export const resourcesModel = makeOpsModel({
  model: 'resources.asset',
  domain: 'resources',
  navId: 'resources',
  title: 'Resource OS',
  singularTitle: 'Resource',
  subtitle: 'Assets · Compute Clusters · Capacity',
  layer: 'record',
  accent: 'amber',
  icon: 'boxes',
  actionLabel: 'Rebalance',
  tagOptions: [
    { value: 'GPU', label: 'GPU' },
    { value: 'EU-West', label: 'EU-West' },
    { value: 'Auto-Scale', label: 'Auto-Scale' },
    { value: 'Procurement', label: 'Procurement' },
  ],
});

export const relationshipsModel = makeOpsModel({
  model: 'relationships.account',
  domain: 'relationships',
  navId: 'relationships',
  title: 'Relationship OS',
  singularTitle: 'Account',
  subtitle: 'Customers · Partners · Pipeline',
  layer: 'record',
  accent: 'amber',
  icon: 'network',
  actionLabel: 'Log Touchpoint',
  tagOptions: [
    { value: 'Enterprise', label: 'Enterprise' },
    { value: 'Strategic', label: 'Strategic' },
    { value: 'Renewal', label: 'Renewal' },
    { value: 'Expansion', label: 'Expansion' },
  ],
});

export const communicationModel = makeOpsModel({
  model: 'communication.thread',
  domain: 'communication',
  navId: 'communication',
  title: 'Communication OS',
  singularTitle: 'Thread',
  subtitle: 'Inbox · Channels · Messaging',
  layer: 'execution',
  accent: 'cyan',
  icon: 'message-square',
  actionLabel: 'Mark Reviewed',
  tagOptions: [
    { value: 'Release', label: 'Release' },
    { value: 'Customer', label: 'Customer' },
    { value: 'Executive', label: 'Executive' },
    { value: 'Escalation', label: 'Escalation' },
  ],
});

export const integrationsModel = makeOpsModel({
  model: 'integrations.connector',
  domain: 'integrations',
  navId: 'integrations',
  title: 'Integration OS',
  singularTitle: 'Connector',
  subtitle: 'API · Connectors · Webhooks',
  layer: 'execution',
  accent: 'magenta',
  icon: 'sun',
  actionLabel: 'Test Sync',
  tagOptions: [
    { value: 'Webhook', label: 'Webhook' },
    { value: 'Billing', label: 'Billing' },
    { value: 'CI/CD', label: 'CI/CD' },
    { value: 'Messaging', label: 'Messaging' },
  ],
});

export const addonOperations: AddonModule = {
  manifest: {
    name: 'addon-operations',
    displayName: 'Operations Suite (Resources, CRM, Comms, Integrations)',
    version: '2.0.0',
    category: 'operations',
    summary: 'Unified operational addons covering Resource OS, Relationship OS, Communication OS, and Integration OS.',
    depends: ['addon-base', 'addon-organization'],
    autoInstall: true,
    models: ['resources.asset', 'relationships.account', 'communication.thread', 'integrations.connector'],
  },
  entities: [OperationalItemSchema],
  models: [resourcesModel, relationshipsModel, communicationModel, integrationsModel],
  navigation: [
    { id: 'resources', label: 'Resources', icon: 'boxes', order: 3, addonName: 'addon-operations', surfaceId: 'workbench', domainGroup: 'finance-assets' },
    { id: 'relationships', label: 'Relationships', icon: 'network', order: 4, addonName: 'addon-operations', surfaceId: 'workbench', domainGroup: 'people-accounts' },
    { id: 'communication', label: 'Communication', icon: 'message-square', order: 8, addonName: 'addon-operations', surfaceId: 'workbench', domainGroup: 'people-accounts' },
    { id: 'integrations', label: 'Integrations', icon: 'sun', order: 10, addonName: 'addon-operations', surfaceId: 'workbench', domainGroup: 'finance-assets' },
  ],
  async seed(em) {
    const rows: OperationalItemRecord[] = [
      { id: 'res-1', companyId: DEFAULT_COMPANY_ID, domain: 'resources', title: 'Server Pool EU-West', subtitle: 'Compute cluster · Auto-scale enabled', orgUnitId: 'org-4', owner: 'Operations Agent', metric: '84% Load', tagIdsJson: JSON.stringify(['EU-West', 'Auto-Scale']), status: 'Attention' },
      { id: 'res-2', companyId: DEFAULT_COMPANY_ID, domain: 'resources', title: 'GPU Inference Vault', subtitle: '8x H100 inference nodes for agent fleet', orgUnitId: 'org-1', owner: 'Engineering Agent', metric: '61% Load', tagIdsJson: JSON.stringify(['GPU', 'Auto-Scale']), status: 'Active' },
      { id: 'res-3', companyId: DEFAULT_COMPANY_ID, domain: 'resources', title: 'Hardware Batch HW-042', subtitle: 'Workstation & edge kit procurement', orgUnitId: 'org-4', owner: 'Operations Agent', metric: '60% Fulfilled', tagIdsJson: JSON.stringify(['Procurement']), status: 'Active' },
      { id: 'res-nvl-1', companyId: 'novalabs', domain: 'resources', title: 'NovaLabs H200 Pod', subtitle: 'Dedicated genomics & simulation cluster', orgUnitId: 'org-nvl-1', owner: 'Operations Agent', metric: '74% Load', tagIdsJson: JSON.stringify(['GPU']), status: 'Active' },
      { id: 'res-hyp-1', companyId: 'hyperion-ops', domain: 'resources', title: 'Robotics Telemetry Edge', subtitle: 'Shop-floor PLC telemetry relay', orgUnitId: 'org-hyp-1', owner: 'Engineering Agent', metric: '82% Load', tagIdsJson: JSON.stringify(['Auto-Scale']), status: 'Active' },

      { id: 'rel-1', companyId: DEFAULT_COMPANY_ID, domain: 'relationships', title: 'Acme Creative', subtitle: 'Enterprise Account · Opportunity CP-1042', orgUnitId: 'org-2', owner: 'Sales Agent', metric: '$48,000 ARR', tagIdsJson: JSON.stringify(['Enterprise', 'Expansion']), status: 'Active' },
      { id: 'rel-2', companyId: DEFAULT_COMPANY_ID, domain: 'relationships', title: 'Kuroda Media Group', subtitle: 'Strategic Partner · Multi-workspace rollout', orgUnitId: 'org-2', owner: 'Sales Agent', metric: '$62,500 ARR', tagIdsJson: JSON.stringify(['Strategic', 'Enterprise']), status: 'Active' },
      { id: 'rel-3', companyId: DEFAULT_COMPANY_ID, domain: 'relationships', title: 'Vanguard Digital', subtitle: 'Renewal in 18 days · High adoption score', orgUnitId: 'org-3', owner: 'Executive Assistant', metric: '$29,000 ARR', tagIdsJson: JSON.stringify(['Renewal']), status: 'Pending' },
      { id: 'rel-nvl-1', companyId: 'novalabs', domain: 'relationships', title: 'Helios Biotech Lab', subtitle: 'Research Platform Enterprise License', orgUnitId: 'org-nvl-1', owner: 'Sales Agent', metric: '$92,000 ARR', tagIdsJson: JSON.stringify(['Enterprise']), status: 'Active' },
      { id: 'rel-hyp-1', companyId: 'hyperion-ops', domain: 'relationships', title: 'Kobe Heavy Automation', subtitle: 'Autonomous Factory Fleet Contract', orgUnitId: 'org-hyp-1', owner: 'Sales Agent', metric: '$146,000 ARR', tagIdsJson: JSON.stringify(['Strategic', 'Enterprise']), status: 'Active' },

      { id: 'com-1', companyId: DEFAULT_COMPANY_ID, domain: 'communication', title: '#release-v2-0-0', subtitle: 'ORM parity pipeline green · ready for review', orgUnitId: 'org-1', owner: 'Engineering Agent', metric: '12 unread', tagIdsJson: JSON.stringify(['Release']), status: 'Active' },
      { id: 'com-2', companyId: DEFAULT_COMPANY_ID, domain: 'communication', title: 'Acme Creative Onboarding', subtitle: 'Shared Slack Connect & executive welcome', orgUnitId: 'org-2', owner: 'Sales Agent', metric: '4 replies', tagIdsJson: JSON.stringify(['Customer']), status: 'Active' },
      { id: 'com-3', companyId: DEFAULT_COMPANY_ID, domain: 'communication', title: 'Weekly Company Pulse Digest', subtitle: 'Draft ready for RockSoul DX all-hands', orgUnitId: 'org-3', owner: 'Executive Assistant', metric: 'Draft', tagIdsJson: JSON.stringify(['Executive']), status: 'Pending' },

      { id: 'int-1', companyId: DEFAULT_COMPANY_ID, domain: 'integrations', title: 'GitHub Enterprise Sync', subtitle: 'Webhooks, PR checks & worktree hooks', orgUnitId: 'org-1', owner: 'Engineering OS', metric: '1.2k/day', tagIdsJson: JSON.stringify(['CI/CD', 'Webhook']), status: 'Connected' },
      { id: 'int-2', companyId: DEFAULT_COMPANY_ID, domain: 'integrations', title: 'Stripe Billing API', subtitle: 'Real-time invoice & ledger reconciliation', orgUnitId: 'org-3', owner: 'Financial OS', metric: 'Synced', tagIdsJson: JSON.stringify(['Billing', 'Webhook']), status: 'Connected' },
      { id: 'int-3', companyId: DEFAULT_COMPANY_ID, domain: 'integrations', title: 'Slack Workspace Bridge', subtitle: 'Bi-directional channel & approval routing', orgUnitId: 'org-4', owner: 'Communication OS', metric: '18 channels', tagIdsJson: JSON.stringify(['Messaging', 'Webhook']), status: 'Connected' },
    ];
    for (const row of rows) {
      const existing = await em.findOne(OperationalItemSchema, { id: row.id });
      if (!existing) {
        em.persist(em.create(OperationalItemSchema, row));
      } else {
        if (!existing.orgUnitId && row.orgUnitId) existing.orgUnitId = row.orgUnitId;
        if (!existing.tagIdsJson && row.tagIdsJson) existing.tagIdsJson = row.tagIdsJson;
      }
    }
    await em.flush();
  },
};
