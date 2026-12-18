import {
  AddonModule,
  compileEntitySchema,
  DEFAULT_COMPANY_ID,
  defineModel,
  fields,
} from '@craft/orm-engine';

export const invoiceLineModel = defineModel({
  model: 'finance.invoice.line',
  addonName: 'addon-finance',
  tableName: 'craft_finance_invoice_line',
  entityName: 'InvoiceLine',
  navId: 'finance',
  title: 'Invoice Line Items',
  singularTitle: 'Invoice Line',
  subtitle: 'One2many line items with computed subtotal (quantity * unitPrice)',
  layer: 'record',
  accent: 'amber',
  icon: 'landmark',
  hasThread: false,
  supportsArchive: false,
  fields: {
    invoiceId: fields.many2one('Invoice', 'finance.invoice', { required: true }),
    description: fields.char('Line Description', {
      required: true,
      placeholder: 'e.g. Enterprise Platform License',
    }),
    quantity: fields.number('Qty', { required: true, defaultValue: 1, triggersOnchange: true }),
    unitPrice: fields.monetary('Unit Price', { required: true, defaultValue: 0, triggersOnchange: true }),
    subtotal: fields.monetary('Subtotal', {
      readOnly: true,
      compute: '_compute_subtotal',
      depends: ['quantity', 'unitPrice'],
    }),
  },
  view: {
    defaultMode: 'list',
    supportedModes: ['list', 'schema'],
    searchFields: ['description'],
    emptyTitle: 'No invoice lines',
    emptyDescription: 'Add line items to compute the invoice total automatically.',
  },
  computeHook: ({ record }) => {
    const qty = Number(record.quantity ?? 0);
    const price = Number(record.unitPrice ?? 0);
    return { subtotal: Math.round(qty * price * 100) / 100 };
  },
});

export const financeInvoiceModel = defineModel({
  model: 'finance.invoice',
  addonName: 'addon-finance',
  tableName: 'craft_finance_invoice',
  entityName: 'InvoiceLedger',
  navId: 'finance',
  title: 'Financial OS',
  singularTitle: 'Invoice',
  subtitle: 'Ledger · Many2one Customer · One2many Lines · Tags · ir.sequence (Addon: addon-finance)',
  layer: 'record',
  accent: 'amber',
  icon: 'landmark',
  sequenceCode: 'finance.invoice',
  hasThread: true,
  supportsArchive: true,
  smartButtons: [
    {
      id: 'customer_invoices',
      label: 'Customer Ledger',
      icon: 'landmark',
      targetModel: 'finance.invoice',
      domainField: 'customerId',
      targetNavId: 'finance',
    },
  ],
  fields: {
    code: fields.char('Reference', {
      required: false,
      tracking: true,
      defaultValue: 'New',
      placeholder: 'Auto (ir.sequence) or INV-0028',
      help: 'Leave as "New" to assign automatically via ir.sequence.',
    }),
    customerId: fields.many2one('Customer', 'relationships.account', {
      required: false,
      tracking: true,
      showInList: true,
      triggersOnchange: true,
    }),
    counterparty: fields.char('Counterparty', {
      required: true,
      tracking: true,
      showInList: false,
      placeholder: 'e.g. Acme Creative',
    }),
    category: fields.select(
      'Ledger Category',
      [
        { value: 'Invoice', label: 'Invoice' },
        { value: 'Subscription', label: 'Subscription' },
        { value: 'Infrastructure', label: 'Infrastructure' },
        { value: 'Procurement', label: 'Procurement' },
      ],
      { defaultValue: 'Invoice', tracking: true },
    ),
    amount: fields.monetary('Total Amount (USD)', {
      required: false,
      defaultValue: 0,
      compute: '_compute_invoice_amount',
      depends: ['lineIds.subtotal'],
      tracking: true,
      placeholder: 'Computed from lines or manual',
    }),
    dueDate: fields.date('Due Date', {
      defaultValue: '2026-12-31',
      tracking: true,
      showInList: false,
    }),
    owner: fields.char('Owner', { defaultValue: 'Finance Agent', tracking: true }),
    tagIds: fields.many2many(
      'Tags',
      [
        { value: 'Q4', label: 'Q4' },
        { value: 'Enterprise', label: 'Enterprise' },
        { value: 'Corpus-Verified', label: 'Corpus-Verified' },
        { value: 'Recurring', label: 'Recurring' },
        { value: 'CapEx', label: 'CapEx' },
      ],
      { tracking: true, showInList: true },
    ),
    status: fields.status(
      'Status',
      [
        { value: 'Draft', label: 'Draft' },
        { value: 'Pending', label: 'Pending' },
        { value: 'Approved', label: 'Approved' },
        { value: 'Paid', label: 'Paid' },
      ],
      { defaultValue: 'Pending', tracking: true, triggersOnchange: true },
    ),
    lineIds: fields.one2many('Invoice Lines (One2many)', 'finance.invoice.line', 'invoiceId', {
      showInList: false,
      showInKanban: false,
      showInForm: true,
    }),
  },
  view: {
    defaultMode: 'list',
    supportedModes: ['list', 'form', 'kanban', 'pivot', 'graph', 'schema'],
    kanbanGroupBy: 'status',
    pivotRowBy: 'category',
    pivotColBy: 'status',
    pivotMeasure: 'amount',
    searchFields: ['code', 'counterparty', 'category', 'owner'],
    searchFilters: [
      { name: 'pending', label: 'Pending Settlement', domain: [['status', 'in', ['Draft', 'Pending']]] },
      { name: 'paid', label: 'Paid', domain: [['status', '=', 'Paid']] },
      { name: 'high_value', label: 'High Value >= $20k', domain: [['amount', '>=', 20000]] },
      { name: 'enterprise', label: 'Enterprise Tagged', domain: [['tagIds', 'in', ['Enterprise']]] },
    ],
    groupByOptions: ['status', 'category', 'customerId'],
    emptyTitle: 'No ledger entries yet',
    emptyDescription: 'Create an invoice with customer relation and line items to track treasury cashflow.',
  },
  actions: [{ name: 'approve_invoice', label: 'Approve & Settle', scope: 'row', variant: 'accent' }],
  computeHook: ({ lines }) => {
    if (!lines || lines.length === 0) return {};
    let total = 0;
    for (const line of lines) {
      const qty = Number(line.quantity ?? 0);
      const price = Number(line.unitPrice ?? 0);
      const sub = Math.round(qty * price * 100) / 100;
      line.subtotal = sub;
      total += sub;
    }
    return { amount: Math.round(total * 100) / 100 };
  },
  onchangeHook: async ({ values, lines, changedField, env }) => {
    const nextValues = { ...values };
    const warnings: string[] = [];
    if (changedField === 'customerId' && values.customerId && env.registry) {
      const [account] = await env
        .model('relationships.account')
        .browse(String(values.customerId))
        .read(['title']);
      if (account?.title) {
        nextValues.counterparty = account.title;
      }
    }
    if (lines && lines.length > 0) {
      let total = 0;
      for (const l of lines) {
        const qty = Number(l.quantity ?? 0);
        const price = Number(l.unitPrice ?? 0);
        const sub = Math.round(qty * price * 100) / 100;
        l.subtotal = sub;
        total += sub;
      }
      nextValues.amount = Math.round(total * 100) / 100;
    }
    if (
      Number(nextValues.amount ?? 0) <= 0 &&
      changedField === 'status' &&
      nextValues.status === 'Paid'
    ) {
      warnings.push('Settled invoices should carry a strictly positive computed total.');
    }
    return { values: nextValues, warnings };
  },
  beforePersistHook: async ({ candidate, one2many, env }) => {
    if (candidate.customerId && (!candidate.counterparty || candidate.counterparty === 'New Customer')) {
      const [account] = await env.model('relationships.account').browse(String(candidate.customerId)).read(['title']);
      if (account?.title) {
        candidate.counterparty = account.title;
      }
    }
    if (one2many && one2many['lineIds']) {
      const lines = one2many['lineIds'];
      let total = 0;
      for (const l of lines) {
        const qty = Number(l.quantity ?? 0);
        const price = Number(l.unitPrice ?? 0);
        const sub = Math.round(qty * price * 100) / 100;
        l.subtotal = sub;
        total += sub;
      }
      candidate.amount = Math.round(total * 100) / 100;
    }
  },
  methods: {
    async approve_invoice(self) {
      const [inv] = await self.read();
      if (!inv) return null;
      const curStatus = String(inv.status ?? 'Pending');
      const nextStatus = curStatus === 'Pending' || curStatus === 'Draft' ? 'Approved' : 'Paid';
      await self.write({ status: nextStatus });
      const [updated] = await self.browse(self.ids).read();
      const logActivity = self.env.context.logActivity as
        | ((input: Record<string, unknown>) => Promise<void>)
        | undefined;
      if (logActivity) {
        await logActivity({
          title: `Finance: ${inv.code}`,
          detail: `${inv.counterparty} moved to ${nextStatus}`,
          category: 'business',
          accent: 'amber',
          iconType: 'finance',
          companyId: String(inv.companyId ?? self.env.companyId),
        });
      }
      return updated ?? null;
    },
    async cron_reconcile_invoices(self) {
      const pending = await self.search([['status', '=', 'Pending']]);
      return { checked: pending.length, reconciledAt: new Date().toISOString() };
    },
  },
});

export const InvoiceLedgerSchema = compileEntitySchema(financeInvoiceModel);
export const InvoiceLineSchema = compileEntitySchema(invoiceLineModel);

export const addonFinance: AddonModule = {
  manifest: {
    name: 'addon-finance',
    displayName: 'Financial OS',
    version: '2.0.0',
    category: 'finance',
    summary: 'Relational invoices (Many2one customer + One2many lines), ir.sequence numbering, and double-entry treasury settlements.',
    depends: ['addon-base', 'addon-operations'],
    autoInstall: true,
    models: ['finance.invoice', 'finance.invoice.line'],
  },
  models: [financeInvoiceModel, invoiceLineModel],
  navigation: [
    { id: 'finance', label: 'Finance', icon: 'landmark', order: 5, addonName: 'addon-finance', surfaceId: 'workbench', domainGroup: 'finance-assets' },
  ],
  async seed(em, env) {
    const InvoiceEntity = env?.registry?.get('finance.invoice')?.entity ?? InvoiceLedgerSchema;
    const LineEntity = env?.registry?.get('finance.invoice.line')?.entity ?? InvoiceLineSchema;

    const rows = [
      { id: 'fin-1', companyId: DEFAULT_COMPANY_ID, code: 'INV-0027', customerId: 'rel-1', counterparty: 'Acme Creative', category: 'Invoice', amount: 18500, dueDate: '2026-12-28', owner: 'Finance Agent', tagIdsJson: JSON.stringify(['Q4', 'Enterprise', 'Corpus-Verified']), status: 'Pending' },
      { id: 'fin-2', companyId: DEFAULT_COMPANY_ID, code: 'LED-894', customerId: 'rel-2', counterparty: 'Stripe Settlement Batch', category: 'Subscription', amount: 42800, dueDate: '2026-12-15', owner: 'Finance Agent', tagIdsJson: JSON.stringify(['Q4', 'Recurring', 'Corpus-Verified']), status: 'Paid' },
      { id: 'fin-3', companyId: DEFAULT_COMPANY_ID, code: 'INF-412', customerId: 'rel-3', counterparty: 'Cloud GPU & Storage Pool', category: 'Infrastructure', amount: 11240, dueDate: '2026-12-30', owner: 'Finance Agent', tagIdsJson: JSON.stringify(['CapEx', 'Corpus-Verified']), status: 'Approved' },
      { id: 'fin-nvl-1', companyId: 'novalabs', code: 'NVL/2026/0010', customerId: 'rel-nvl-1', counterparty: 'Helios Biotech Lab', category: 'Subscription', amount: 64000, dueDate: '2026-12-14', owner: 'Finance Agent', tagIdsJson: JSON.stringify(['Enterprise', 'Recurring']), status: 'Paid' },
      { id: 'fin-nvl-2', companyId: 'novalabs', code: 'NVL/2026/0011', customerId: 'rel-nvl-1', counterparty: 'Helios Genomics Expansion', category: 'Invoice', amount: 28500, dueDate: '2026-12-29', owner: 'Finance Agent', tagIdsJson: JSON.stringify(['Enterprise', 'Q4']), status: 'Pending' },
      { id: 'fin-hyp-1', companyId: 'hyperion-ops', code: 'HYP/2026/0006', customerId: 'rel-hyp-1', counterparty: 'Kobe Heavy Automation', category: 'Invoice', amount: 112000, dueDate: '2026-12-10', owner: 'Finance Agent', tagIdsJson: JSON.stringify(['Enterprise', 'Corpus-Verified']), status: 'Paid' },
    ];
    for (const r of rows) {
      const existing = await em.findOne(InvoiceEntity, { id: r.id }) as Record<string, unknown> | null;
      if (!existing) {
        em.persist(em.create(InvoiceEntity, r));
      } else {
        if (!existing.customerId && r.customerId) existing.customerId = r.customerId;
        if (!existing.tagIdsJson && r.tagIdsJson) existing.tagIdsJson = r.tagIdsJson;
      }
    }

    const lines = [
      { id: 'finl-1', companyId: DEFAULT_COMPANY_ID, invoiceId: 'fin-1', description: 'CRAFT OS Enterprise Seat Allocation (Q4)', quantity: 5, unitPrice: 2500, subtotal: 12500 },
      { id: 'finl-2', companyId: DEFAULT_COMPANY_ID, invoiceId: 'fin-1', description: 'Autonomous Agent Governance Onboarding', quantity: 2, unitPrice: 3000, subtotal: 6000 },
      { id: 'finl-3', companyId: DEFAULT_COMPANY_ID, invoiceId: 'fin-2', description: 'Annual Platform Subscription Settlement', quantity: 1, unitPrice: 42800, subtotal: 42800 },
      { id: 'finl-4', companyId: DEFAULT_COMPANY_ID, invoiceId: 'fin-3', description: 'EU-West GPU Inference Cluster Reserve', quantity: 4, unitPrice: 2810, subtotal: 11240 },
      { id: 'finl-nvl-1', companyId: 'novalabs', invoiceId: 'fin-nvl-1', description: 'NovaLabs Genomics Suite License', quantity: 1, unitPrice: 64000, subtotal: 64000 },
      { id: 'finl-nvl-2', companyId: 'novalabs', invoiceId: 'fin-nvl-2', description: 'H200 Burst Capacity Pack', quantity: 3, unitPrice: 9500, subtotal: 28500 },
      { id: 'finl-hyp-1', companyId: 'hyperion-ops', invoiceId: 'fin-hyp-1', description: 'Autonomous Robotics Fleet Telemetry Node', quantity: 8, unitPrice: 14000, subtotal: 112000 },
    ];
    for (const l of lines) {
      if (!(await em.findOne(LineEntity, { id: l.id }))) {
        em.persist(em.create(LineEntity, l));
      }
    }
    await em.flush();
  },
};
