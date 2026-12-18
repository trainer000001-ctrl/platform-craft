import {
  AddonModule,
  compileEntitySchema,
  CraftEnv,
  defineModel,
  fields,
} from '@craft/orm-engine';
import {
  ActivityEventRecord,
  ActivityEventSchema,
  DecisionAuditRecord,
  DecisionAuditSchema,
  DEFAULT_COMPANY_ID,
  HealthSubsystemRecord,
  NotificationRecord,
  NotificationSchema,
  OrganizationRecord,
  OrganizationSchema,
  WorkspaceRecord,
  WorkspaceSchema,
} from './entities';
import {
  IrAttachmentSchema,
  IrCronRecord,
  IrCronSchema,
  IrModelDataSchema,
  IrModelFieldSchema,
  IrModelSchema,
  IrModuleSchema,
  IrSequenceRecord,
  IrSequenceSchema,
} from './ir/irEntities';
import {
  IrModelAccessRecord,
  IrModelAccessSchema,
  IrRuleRecord,
  IrRuleSchema,
  ResGroupRecord,
  ResGroupSchema,
  ResUserRecord,
  ResUserSchema,
} from './security/securityEntities';
import { hashPassword } from './security/passwordHash';
import {
  IrAuditLogLineRecord,
  IrAuditLogLineSchema,
  IrAuditLogRecord,
  IrAuditLogSchema,
} from './audit/auditEntities';
import {
  MailActivityRecord,
  MailActivitySchema,
  MailMessageRecord,
  MailMessageSchema,
  MailTrackingValueRecord,
  MailTrackingValueSchema,
} from './mail/mailEntities';

export * from '@craft/orm-engine';
export * from './entities';
export {
  IrAttachmentSchema,
  IrCronSchema,
  IrModelDataSchema,
  IrModelFieldSchema,
  IrModelSchema,
  IrModuleSchema,
  IrSequenceSchema,
  type IrAttachmentRecord,
  type IrCronRecord,
  type IrModelDataRecord,
  type IrModelFieldRecord,
  type IrModelRecord,
  type IrModuleRecord,
  type IrSequenceRecord,
} from './ir/irEntities';
export * from './security/securityEntities';
export * from './security/passwordHash';
export {
  IrAuditLogLineSchema,
  IrAuditLogSchema,
  type IrAuditLogLineRecord,
  type IrAuditLogRecord,
} from './audit/auditEntities';
export * from './mail/mailEntities';

const ALL_OPERATIONAL_MODELS = [
  'organization.unit',
  'resources.asset',
  'relationships.account',
  'communication.thread',
  'integrations.connector',
  'finance.invoice',
  'finance.invoice.line',
  'workflow.pipeline',
  'intelligence.agent',
  'observability.health',
  'engineering.job',
];

export const observabilityModel = defineModel({
  model: 'observability.health',
  addonName: 'addon-base',
  tableName: 'craft_health_subsystem',
  entityName: 'HealthSubsystem',
  navId: 'observability',
  title: 'Observability OS',
  singularTitle: 'Health Check',
  subtitle: 'Events · Health · Telemetry Subsystems (Addon: addon-base)',
  layer: 'execution',
  accent: 'lime',
  icon: 'gauge',
  hasThread: true,
  supportsArchive: true,
  fields: {
    name: fields.char('Subsystem', {
      required: true,
      tracking: true,
      placeholder: 'e.g. EU-West Gateway',
    }),
    detail: fields.textarea('Diagnostic Summary', {
      required: true,
      tracking: true,
      placeholder: 'Describe subsystem state',
    }),
    status: fields.status(
      'Status',
      [
        { value: 'healthy', label: 'healthy' },
        { value: 'attention', label: 'attention' },
      ],
      { defaultValue: 'healthy', tracking: true },
    ),
    latencyMs: fields.number('Latency (ms)', { defaultValue: 28, tracking: true }),
    uptime: fields.char('Uptime SLA', { defaultValue: '99.95%' }),
    weight: fields.number('Score Weight', { defaultValue: 10, showInList: false }),
  },
  view: {
    defaultMode: 'list',
    supportedModes: ['list', 'form', 'kanban', 'pivot', 'graph', 'schema'],
    kanbanGroupBy: 'status',
    pivotRowBy: 'status',
    pivotColBy: 'name',
    pivotMeasure: 'latencyMs',
    searchFields: ['name', 'detail', 'status'],
    searchFilters: [
      { name: 'healthy', label: 'Healthy Nodes', domain: [['status', '=', 'healthy']] },
      { name: 'attention', label: 'Needs Attention', domain: [['status', '=', 'attention']] },
    ],
    groupByOptions: ['status'],
    emptyTitle: 'No health subsystems registered',
    emptyDescription: 'Register a monitored platform subsystem to feed into Company Health.',
  },
  actions: [
    { name: 'resolve_alert', label: 'Rebalance & Resolve', scope: 'row', variant: 'accent' },
  ],
  methods: {
    async resolve_alert(self) {
      const [current] = await self.read();
      if (!current) return null;
      const nextName = current.name === '1 Attention' ? 'Cluster Pool' : String(current.name);
      await self.write({
        name: nextName,
        status: 'healthy',
        detail: 'EU-West pool rebalanced cleanly to 62% memory allocation.',
        latencyMs: 34,
        uptime: '99.96%',
      });
      const [updated] = await self.browse(self.ids).read();
      const logActivity = self.env.context.logActivity as
        | ((input: Record<string, unknown>) => Promise<void>)
        | undefined;
      if (logActivity) {
        await logActivity({
          title: 'System: Health Rebalanced',
          detail: `Resolved ${nextName} capacity alert`,
          category: 'system',
          accent: 'lime',
          iconType: 'resource',
          companyId: String(current.companyId ?? self.env.companyId),
        });
      }
      return updated ?? null;
    },
    async cron_verify_corpus_matrix(self) {
      return { status: 'healthy', checkedAt: new Date().toISOString() };
    },
  },
});

export const HealthSubsystemSchema = compileEntitySchema(observabilityModel);

export const addonBase: AddonModule = {
  manifest: {
    name: 'addon-base',
    displayName: 'Base Kernel, ir.* Meta-Models & Observability',
    version: '2.0.0',
    category: 'core',
    summary:
      'Odoo-parity ORM kernel addon providing CraftEnv, ir.* meta-models, RBAC (res.users/groups/ir.rule), field-level audit diffs, and mail.thread Chatter.',
    depends: [],
    autoInstall: true,
    models: ['observability.health'],
  },
  entities: [
    OrganizationSchema,
    WorkspaceSchema,
    ActivityEventSchema,
    NotificationSchema,
    DecisionAuditSchema,
    IrModuleSchema,
    IrModelSchema,
    IrModelFieldSchema,
    IrModelDataSchema,
    IrSequenceSchema,
    IrCronSchema,
    IrAttachmentSchema,
    ResGroupSchema,
    ResUserSchema,
    IrModelAccessSchema,
    IrRuleSchema,
    IrAuditLogSchema,
    IrAuditLogLineSchema,
    MailMessageSchema,
    MailTrackingValueSchema,
    MailActivitySchema,
  ],
  models: [observabilityModel],
  navigation: [
    { id: 'command-center', label: 'Command Center', icon: 'home', order: 1, addonName: 'addon-base', surfaceId: 'deck' },
    { id: 'observability', label: 'Observability', icon: 'gauge', order: 9, addonName: 'addon-base', surfaceId: 'observatory' },
  ],
  async seed(em, env) {
    const HealthEntity = env?.registry?.get('observability.health')?.entity ?? HealthSubsystemSchema;

    if ((await em.count(OrganizationSchema)) === 0) {
      const orgs: OrganizationRecord[] = [
        {
          id: 'rocksoul-dx',
          name: 'RockSoul DX Co.',
          tagline: 'THE LIVING UNIVERSE',
          revenueBase: 124500,
          revenueGrowth: 14,
          customersBase: 256,
          customersGrowth: 8,
          utilizationBase: 68,
          utilizationGrowth: 6,
          throughputBase: 97,
          throughputGrowth: 12,
        },
        {
          id: 'novalabs',
          name: 'NovaLabs Systems',
          tagline: 'AUTONOMOUS RESEARCH',
          revenueBase: 218900,
          revenueGrowth: 19,
          customersBase: 412,
          customersGrowth: 11,
          utilizationBase: 74,
          utilizationGrowth: 5,
          throughputBase: 95,
          throughputGrowth: 9,
        },
        {
          id: 'hyperion-ops',
          name: 'Hyperion Robotics',
          tagline: 'INDUSTRIAL FLEET CORE',
          revenueBase: 389400,
          revenueGrowth: 22,
          customersBase: 148,
          customersGrowth: 15,
          utilizationBase: 82,
          utilizationGrowth: 8,
          throughputBase: 98,
          throughputGrowth: 14,
        },
      ];
      orgs.forEach((o) => em.persist(em.create(OrganizationSchema, o)));
    }

    if ((await em.count(ResGroupSchema)) === 0) {
      const groups: ResGroupRecord[] = [
        { id: 'grp-admin', xmlId: 'group_admin', name: 'CRAFT Executive Administrator', category: 'Administration', comment: 'Full unrestricted access across models, users, ACLs, sequences, and multi-company tenants.' },
        { id: 'grp-finance', xmlId: 'group_finance', name: 'Financial OS Controller', category: 'Finance', comment: 'Create, approve, and settle invoices and ledger lines.' },
        { id: 'grp-ops', xmlId: 'group_operations', name: 'Operations & Workflow Manager', category: 'Operations', comment: 'Manage resources, relationships, communications, and workflow pipelines.' },
        { id: 'grp-eng', xmlId: 'group_engineering', name: 'Engineering & AI Architect', category: 'Engineering', comment: 'Manage engineering delivery jobs, providers, and AI agents.' },
        { id: 'grp-viewer', xmlId: 'group_viewer', name: 'Executive Observer', category: 'Governance', comment: 'Read-only access across authorized company records.' },
      ];
      groups.forEach((g) => em.persist(em.create(ResGroupSchema, g)));
    }

    if ((await em.count(ResUserSchema)) === 0) {
      const nowIso = new Date().toISOString();
      const seededUsers: ResUserRecord[] = [];
      const envAdminPass = (process.env.CRAFT_ADMIN_PASSCODE ?? '').trim();
      if (envAdminPass.length >= 6) {
        seededUsers.push({
          id: 'user-admin',
          login: 'admin@rocksoul.io',
          name: 'Executive Admin',
          email: 'admin@rocksoul.io',
          passwordHash: hashPassword(envAdminPass),
          loginEnabled: true,
          companyId: DEFAULT_COMPANY_ID,
          allowedCompanyIdsJson: JSON.stringify(['rocksoul-dx', 'novalabs', 'hyperion-ops']),
          groupIdsJson: JSON.stringify(['grp-admin']),
          groupXmlIdsJson: JSON.stringify(['group_admin']),
          active: true,
          createDate: nowIso,
          writeDate: nowIso,
        });
      }

      seededUsers.push(
        {
          id: 'user-finance',
          login: 'finance@rocksoul.io',
          name: 'Nadia Tan (Finance)',
          email: 'finance@rocksoul.io',
          passwordHash: '',
          loginEnabled: false,
          companyId: DEFAULT_COMPANY_ID,
          allowedCompanyIdsJson: JSON.stringify(['rocksoul-dx', 'novalabs']),
          groupIdsJson: JSON.stringify(['grp-finance']),
          groupXmlIdsJson: JSON.stringify(['group_finance']),
          active: true,
          createDate: nowIso,
          writeDate: nowIso,
        },
        {
          id: 'user-ops',
          login: 'ops@rocksoul.io',
          name: 'R. Fahlevi (Operations)',
          email: 'ops@rocksoul.io',
          passwordHash: '',
          loginEnabled: false,
          companyId: DEFAULT_COMPANY_ID,
          allowedCompanyIdsJson: JSON.stringify(['rocksoul-dx', 'hyperion-ops']),
          groupIdsJson: JSON.stringify(['grp-ops']),
          groupXmlIdsJson: JSON.stringify(['group_operations']),
          active: true,
          createDate: nowIso,
          writeDate: nowIso,
        },
        {
          id: 'user-viewer',
          login: 'auditor@rocksoul.io',
          name: 'Kitabah Auditor',
          email: 'auditor@rocksoul.io',
          passwordHash: '',
          loginEnabled: false,
          companyId: DEFAULT_COMPANY_ID,
          allowedCompanyIdsJson: JSON.stringify(['rocksoul-dx']),
          groupIdsJson: JSON.stringify(['grp-viewer']),
          groupXmlIdsJson: JSON.stringify(['group_viewer']),
          active: true,
          createDate: nowIso,
          writeDate: nowIso,
        },
      );
      seededUsers.forEach((u) => em.persist(em.create(ResUserSchema, u)));
    }

    if ((await em.count(IrModelAccessSchema)) === 0) {
      const acls: IrModelAccessRecord[] = [];
      for (const model of ALL_OPERATIONAL_MODELS) {
        const slug = model.replace(/\./g, '_');
        acls.push(
          { id: `acl-${slug}-admin`, name: `${model} admin full`, model, groupId: 'grp-admin', groupXmlId: 'group_admin', permRead: true, permWrite: true, permCreate: true, permUnlink: true },
          { id: `acl-${slug}-finance`, name: `${model} finance`, model, groupId: 'grp-finance', groupXmlId: 'group_finance', permRead: true, permWrite: model.startsWith('finance.') || model === 'relationships.account', permCreate: model.startsWith('finance.'), permUnlink: model === 'finance.invoice.line' },
          { id: `acl-${slug}-ops`, name: `${model} operations`, model, groupId: 'grp-ops', groupXmlId: 'group_operations', permRead: true, permWrite: ['resources.asset', 'relationships.account', 'communication.thread', 'workflow.pipeline', 'organization.unit'].includes(model), permCreate: ['resources.asset', 'relationships.account', 'communication.thread', 'workflow.pipeline'].includes(model), permUnlink: false },
          { id: `acl-${slug}-eng`, name: `${model} engineering`, model, groupId: 'grp-eng', groupXmlId: 'group_engineering', permRead: true, permWrite: ['engineering.job', 'intelligence.agent', 'observability.health', 'integrations.connector'].includes(model), permCreate: model === 'engineering.job' || model === 'intelligence.agent', permUnlink: false },
          { id: `acl-${slug}-viewer`, name: `${model} viewer readonly`, model, groupId: 'grp-viewer', groupXmlId: 'group_viewer', permRead: true, permWrite: false, permCreate: false, permUnlink: false },
        );
      }
      acls.forEach((a) => em.persist(em.create(IrModelAccessSchema, a)));
    }

    if ((await em.count(IrRuleSchema)) === 0) {
      const rules: IrRuleRecord[] = [
        { id: 'rule-multi-company-global', name: 'Multi-Company Row Isolation (active companyId)', model: '*', domainJson: JSON.stringify([['companyId', '=', '$companyId']]), groupsJson: JSON.stringify([]), permRead: true, permWrite: true, permCreate: true, permUnlink: true, global: true, active: true },
        { id: 'rule-finance-settled-lock', name: 'Finance Settled Invoice Integrity', model: 'finance.invoice', domainJson: JSON.stringify([['status', '!=', 'Cancelled']]), groupsJson: JSON.stringify(['group_finance', 'group_viewer']), permRead: true, permWrite: true, permCreate: true, permUnlink: false, global: false, active: true },
      ];
      rules.forEach((r) => em.persist(em.create(IrRuleSchema, r)));
    }

    if ((await em.count(IrSequenceSchema)) === 0) {
      const sequences: IrSequenceRecord[] = [
        { id: 'seq-finance-invoice', code: 'finance.invoice', name: 'Financial OS Invoice Numbering', prefix: 'INV/2026/', suffix: '', padding: 4, numberNext: 28, numberIncrement: 1, companyId: DEFAULT_COMPANY_ID, active: true },
        { id: 'seq-finance-novalabs', code: 'finance.invoice', name: 'NovaLabs Invoice Numbering', prefix: 'NVL/2026/', suffix: '', padding: 4, numberNext: 12, numberIncrement: 1, companyId: 'novalabs', active: true },
        { id: 'seq-finance-hyperion', code: 'finance.invoice', name: 'Hyperion Invoice Numbering', prefix: 'HYP/2026/', suffix: '', padding: 4, numberNext: 8, numberIncrement: 1, companyId: 'hyperion-ops', active: true },
      ];
      sequences.forEach((s) => em.persist(em.create(IrSequenceSchema, s)));
    }

    if ((await em.count(IrCronSchema)) === 0) {
      const crons: IrCronRecord[] = [
        { id: 'cron-reconcile-ledger', name: 'Ledger & Treasury Auto-Reconciliation', model: 'finance.invoice', methodName: 'cron_reconcile_invoices', intervalNumber: 15, intervalType: 'minutes', active: true, lastRunAt: new Date(Date.now() - 8 * 60_000).toISOString(), lastStatus: 'OK (0 variances detected)', companyId: DEFAULT_COMPANY_ID },
        { id: 'cron-corpus-integrity', name: 'Divine Corpus 8x5 Matrix Telemetry Sync', model: 'observability.health', methodName: 'cron_verify_corpus_matrix', intervalNumber: 1, intervalType: 'hours', active: true, lastRunAt: new Date(Date.now() - 32 * 60_000).toISOString(), lastStatus: 'OK (Score 96.4 / Grade S)', companyId: DEFAULT_COMPANY_ID },
        { id: 'cron-vacuum-transient', name: 'Auto-Vacuum Expired Sessions & Transient Wizards', model: 'ir.model', methodName: 'cron_autovacuum', intervalNumber: 1, intervalType: 'days', active: true, lastRunAt: new Date(Date.now() - 180 * 60_000).toISOString(), lastStatus: 'OK (Cleaned 0 expired sessions)', companyId: DEFAULT_COMPANY_ID },
      ];
      crons.forEach((c) => em.persist(em.create(IrCronSchema, c)));
    }

    {
      const existingWs = await em.find(WorkspaceSchema, {});
      const existingWsIds = new Set(existingWs.map((w) => w.id));
      const seededWorkspaces: WorkspaceRecord[] = [
        // Primary: RockSoul DX Co.
        { id: 'company', name: 'Company', icon: 'company', memberCount: 42, activeTasks: 24, companyId: DEFAULT_COMPANY_ID },
        { id: 'engineering', name: 'Engineering', icon: 'engineering', memberCount: 16, activeTasks: 12, companyId: DEFAULT_COMPANY_ID },
        { id: 'product', name: 'Product', icon: 'product', memberCount: 8, activeTasks: 7, companyId: DEFAULT_COMPANY_ID },
        { id: 'operations', name: 'Operations', icon: 'operations', memberCount: 7, activeTasks: 5, companyId: DEFAULT_COMPANY_ID },
        { id: 'growth', name: 'Growth', icon: 'growth', memberCount: 6, activeTasks: 9, companyId: DEFAULT_COMPANY_ID },
        { id: 'finance', name: 'Finance', icon: 'finance', memberCount: 5, activeTasks: 4, companyId: DEFAULT_COMPANY_ID },
        // Secondary: NovaLabs Systems
        { id: 'novalabs-company', name: 'Company', icon: 'company', memberCount: 28, activeTasks: 18, companyId: 'novalabs' },
        { id: 'novalabs-engineering', name: 'Engineering', icon: 'engineering', memberCount: 14, activeTasks: 10, companyId: 'novalabs' },
        { id: 'novalabs-product', name: 'Product', icon: 'product', memberCount: 7, activeTasks: 5, companyId: 'novalabs' },
        { id: 'novalabs-finance', name: 'Finance', icon: 'finance', memberCount: 4, activeTasks: 3, companyId: 'novalabs' },
        // Secondary: Hyperion Robotics
        { id: 'hyperion-company', name: 'Company', icon: 'company', memberCount: 36, activeTasks: 21, companyId: 'hyperion-ops' },
        { id: 'hyperion-engineering', name: 'Engineering', icon: 'engineering', memberCount: 15, activeTasks: 11, companyId: 'hyperion-ops' },
        { id: 'hyperion-operations', name: 'Operations', icon: 'operations', memberCount: 12, activeTasks: 6, companyId: 'hyperion-ops' },
        { id: 'hyperion-finance', name: 'Finance', icon: 'finance', memberCount: 5, activeTasks: 4, companyId: 'hyperion-ops' },
      ];
      seededWorkspaces
        .filter((w) => !existingWsIds.has(w.id))
        .forEach((w) => em.persist(em.create(WorkspaceSchema, w)));
    }

    if ((await em.count(HealthEntity)) === 0) {
      const subsystems: HealthSubsystemRecord[] = [
        { id: 'sub-platform', name: 'Platform', status: 'healthy', detail: 'All regional API gateways & event bus nodes nominal.', latencyMs: 18, uptime: '99.98%', weight: 25, companyId: DEFAULT_COMPANY_ID },
        { id: 'sub-agents', name: 'Agents', status: 'healthy', detail: '5 autonomous agents synchronized with zero queue stalls.', latencyMs: 42, uptime: '99.95%', weight: 25, companyId: DEFAULT_COMPANY_ID },
        { id: 'sub-workflows', name: 'Workflows', status: 'healthy', detail: '97% throughput across active orchestration pipelines.', latencyMs: 26, uptime: '99.91%', weight: 22, companyId: DEFAULT_COMPANY_ID },
        { id: 'sub-integrations', name: 'Integrations', status: 'healthy', detail: '11 external connectors active (Git, Stripe, Slack, Linear).', latencyMs: 64, uptime: '99.84%', weight: 20, companyId: DEFAULT_COMPANY_ID },
        { id: 'sub-attention', name: '1 Attention', status: 'attention', detail: 'Server Pool EU-West reached 84% memory allocation threshold.', latencyMs: 118, uptime: '98.40%', weight: 8, companyId: DEFAULT_COMPANY_ID },
      ];
      subsystems.forEach((s) => em.persist(em.create(HealthEntity, s)));
    }

    if ((await em.count(ActivityEventSchema)) === 0) {
      const now = Date.now();
      const events: ActivityEventRecord[] = [
        { id: 'act-1', title: 'Workflow: Invoice Approval', detail: 'Step "Finance Review" completed', timestamp: '3m ago', category: 'business', accent: 'amber', iconType: 'workflow', createdAt: now - 3 * 60_000, companyId: DEFAULT_COMPANY_ID },
        { id: 'act-2', title: 'Agent: Engineering Agent', detail: 'Executed build & tests on craft/web', timestamp: '7m ago', category: 'agent', accent: 'cyan', iconType: 'agent', createdAt: now - 7 * 60_000, companyId: DEFAULT_COMPANY_ID },
        { id: 'act-3', title: 'Customer: Acme Creative', detail: 'New opportunity (ID: CP-1042)', timestamp: '12m ago', category: 'business', accent: 'magenta', iconType: 'customer', createdAt: now - 12 * 60_000, companyId: DEFAULT_COMPANY_ID },
        { id: 'act-4', title: 'Resource: Server Pool', detail: 'Capacity increased to 84%', timestamp: '18m ago', category: 'system', accent: 'lime', iconType: 'resource', createdAt: now - 18 * 60_000, companyId: DEFAULT_COMPANY_ID },
        { id: 'act-5', title: 'Finance: Invoice INV-0027', detail: 'Issued to Acme Creative', timestamp: '24m ago', category: 'business', accent: 'amber', iconType: 'finance', createdAt: now - 24 * 60_000, companyId: DEFAULT_COMPANY_ID },
      ];
      events.forEach((e) => em.persist(em.create(ActivityEventSchema, e)));
    }

    if ((await em.count(NotificationSchema)) === 0) {
      const notifs: NotificationRecord[] = [
        { id: 'notif-1', title: 'Server Pool Capacity at 84%', detail: 'EU-West cluster crossed the 80% attention threshold. Click Health panel to rebalance.', time: '18m ago', read: false, severity: 'warning', companyId: DEFAULT_COMPANY_ID },
        { id: 'notif-2', title: 'Invoice Approval Step Completed', detail: 'Finance Agent finished Finance Review for Invoice INV-0027.', time: '3m ago', read: false, severity: 'success', companyId: DEFAULT_COMPANY_ID },
        { id: 'notif-3', title: 'Release v2.0.0 Kernel Ready', detail: 'Odoo-parity ORM registry, RBAC, and field audit tracking booted across all modules.', time: '7m ago', read: true, severity: 'info', companyId: DEFAULT_COMPANY_ID },
      ];
      notifs.forEach((n) => em.persist(em.create(NotificationSchema, n)));
    }

    if ((await em.count(DecisionAuditSchema)) === 0) {
      const now = Date.now();
      const seededAudits: DecisionAuditRecord[] = [
        { id: 'aud-seed-001', timestamp: new Date(now - 22 * 60_000).toISOString(), actor: 'Finance Agent', sourceType: 'finance', domainId: 'finance', actionTitle: 'Settle Stripe Subscription Batch LED-894 ($42,800)', citationsJson: JSON.stringify(['QUR-002-282', 'QUR-083-001', 'TAU-LEV-19-35']), ontologyNodesJson: JSON.stringify(['ONT-KITABAH', 'ONT-MIZAN', 'ONT-AMANAH']), matrixScore: 95.4, grade: 'S', verdict: 'APPROVED', rationale: 'Double-entry ledger verified with Al-Qur\'an Kitabah & Mizan anchors and zero variance.', createdAt: now - 22 * 60_000, companyId: DEFAULT_COMPANY_ID },
        { id: 'aud-seed-002', timestamp: new Date(now - 11 * 60_000).toISOString(), actor: 'Engineering Agent', sourceType: 'workflow', domainId: 'architecture', actionTitle: 'Advance Release Pipeline v2.0.0 (ORM Parity Verification)', citationsJson: JSON.stringify(['QUR-067-003', 'QUR-017-036', 'INJ-MAT-07-12']), ontologyNodesJson: JSON.stringify(['ONT-ITQAN', 'ONT-TABAYYUN']), matrixScore: 93.2, grade: 'S', verdict: 'APPROVED', rationale: 'All Local & CI gates verified before advancing release pipeline stage.', createdAt: now - 11 * 60_000, companyId: DEFAULT_COMPANY_ID },
        { id: 'aud-seed-003', timestamp: new Date(now - 4 * 60_000).toISOString(), actor: 'Governance Kernel', sourceType: 'governance', domainId: 'governance', actionTitle: 'Enforce Rule 06 Divine Corpus Matrix Gate across Plans & Tasks', citationsJson: JSON.stringify(['QUR-004-058', 'QUR-042-038', 'ZAB-PSA-015-02']), ontologyNodesJson: JSON.stringify(['ONT-AMANAH', 'ONT-SHURA', 'ONT-MUHASABAH']), matrixScore: 94.8, grade: 'S', verdict: 'APPROVED', rationale: '100% bidirectional Plan <-> Task compliance verified with Al-Qur\'an primary anchors.', createdAt: now - 4 * 60_000, companyId: DEFAULT_COMPANY_ID },
      ];
      seededAudits.forEach((a) => em.persist(em.create(DecisionAuditSchema, a)));
    }

    if ((await em.count(MailMessageSchema)) === 0) {
      const now = Date.now();
      const seedLogId = 'flog-seed-001';
      em.persist(em.create(IrAuditLogSchema, { id: seedLogId, timestamp: new Date(now - 24 * 60_000).toISOString(), model: 'finance.invoice', resId: 'fin-1', recordName: 'INV-0027', method: 'create', userId: 'user-system', userName: 'Finance Agent', companyId: DEFAULT_COMPANY_ID, createdAt: now - 24 * 60_000 } satisfies IrAuditLogRecord));
      const seedLines: IrAuditLogLineRecord[] = [
        { id: 'fline-seed-001', logId: seedLogId, fieldName: 'amount', fieldLabel: 'Amount (USD)', fieldType: 'monetary', oldValue: '0', newValue: '18500' },
        { id: 'fline-seed-002', logId: seedLogId, fieldName: 'status', fieldLabel: 'Status', fieldType: 'status', oldValue: 'Draft', newValue: 'Pending' },
      ];
      seedLines.forEach((l) => em.persist(em.create(IrAuditLogLineSchema, l)));

      const seedMsgId = 'msg-seed-001';
      em.persist(em.create(MailMessageSchema, { id: seedMsgId, model: 'finance.invoice', resId: 'fin-1', authorId: 'user-system', authorName: 'Finance Agent', messageType: 'tracking', subtype: 'Created & Submitted for Approval', body: 'Invoice INV-0027 generated with 2 line items linked to Acme Creative.', companyId: DEFAULT_COMPANY_ID, createdAt: new Date(now - 24 * 60_000).toISOString(), createdAtMs: now - 24 * 60_000 } satisfies MailMessageRecord));
      const seedTrackings: MailTrackingValueRecord[] = [
        { id: 'trk-seed-001', messageId: seedMsgId, fieldName: 'status', fieldDesc: 'Status', fieldType: 'status', oldValue: 'Draft', newValue: 'Pending' },
        { id: 'trk-seed-002', messageId: seedMsgId, fieldName: 'amount', fieldDesc: 'Amount (USD)', fieldType: 'monetary', oldValue: '0', newValue: '18500' },
      ];
      seedTrackings.forEach((t) => em.persist(em.create(MailTrackingValueSchema, t)));
      em.persist(em.create(MailActivitySchema, { id: 'mact-seed-001', model: 'finance.invoice', resId: 'fin-1', activityType: 'Finance Approval', summary: 'Confirm Acme Creative PO & Approve INV-0027', note: 'Verify line-item deliverables before advancing status to Approved.', dueDate: '2026-12-22', assignedUserName: 'Finance Agent', state: 'planned', companyId: DEFAULT_COMPANY_ID, createdAt: new Date(now - 20 * 60_000).toISOString() } satisfies MailActivityRecord));
    }

    await em.flush();
  },
};
