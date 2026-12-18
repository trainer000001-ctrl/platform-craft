import test from 'node:test';
import assert from 'node:assert/strict';
import { MikroORM, SqliteDriver } from '@mikro-orm/sqlite';
import {
  applyMany2manyCommands,
  Command,
  compileModelMetadata,
  computeFieldDiffs,
  CraftEnv,
  CraftModelRegistry,
  defineModel,
  extendModel,
  fields,
  formatAuditScalar,
  matchesDomain,
  normalizeRelationCommands,
  parseDomainAst,
  ValidationError,
} from './index';

test('fields.* + defineModel + extendModel compile ModelMetadata & SQLite EntitySchema automatically', async () => {
  const lineModel = defineModel({
    model: 'sale.order.line',
    addonName: 'addon-sales',
    navId: 'finance',
    title: 'Sales Lines',
    singularTitle: 'Sales Line',
    subtitle: 'Order lines',
    layer: 'record',
    accent: 'amber',
    icon: 'landmark',
    fields: {
      orderId: fields.many2one('Order', 'sale.order', { required: true }),
      description: fields.char('Description', { required: true }),
      qty: fields.number('Qty', { required: true, defaultValue: 1 }),
      unitPrice: fields.monetary('Unit Price', { required: true, defaultValue: 0 }),
      subtotal: fields.monetary('Subtotal', {
        readOnly: true,
        compute: '_compute_subtotal',
        depends: ['qty', 'unitPrice'],
      }),
    },
    view: {
      defaultMode: 'list',
      supportedModes: ['list'],
      searchFields: ['description'],
      emptyTitle: 'No lines',
      emptyDescription: 'Add lines',
    },
    computeHook: ({ record }) => ({
      subtotal: Number(record.qty ?? 0) * Number(record.unitPrice ?? 0),
    }),
  });

  const orderModel = defineModel({
    model: 'sale.order',
    addonName: 'addon-sales',
    navId: 'finance',
    title: 'Sales Orders',
    singularTitle: 'Sales Order',
    subtitle: 'Customer quotes & orders',
    layer: 'record',
    accent: 'amber',
    icon: 'landmark',
    fields: {
      name: fields.char('Reference', { required: true, defaultValue: 'New' }),
      amountTotal: fields.monetary('Total', {
        defaultValue: 0,
        compute: '_compute_total',
        depends: ['lineIds.subtotal'],
      }),
      tagIds: fields.many2many('Tags', [
        { value: 'VIP', label: 'VIP' },
        { value: 'Urgent', label: 'Urgent' },
      ]),
      lineIds: fields.one2many('Lines', 'sale.order.line', 'orderId'),
      status: fields.status('Status', [
        { value: 'draft', label: 'Draft' },
        { value: 'confirmed', label: 'Confirmed' },
      ], { defaultValue: 'draft' }),
    },
    view: {
      defaultMode: 'list',
      supportedModes: ['list', 'form'],
      searchFields: ['name'],
      emptyTitle: 'No orders',
      emptyDescription: 'Create an order',
    },
    actions: [{ name: 'confirm_order', label: 'Confirm', scope: 'row', variant: 'accent' }],
    computeHook: ({ lines }) => {
      if (!lines || lines.length === 0) return {};
      const sum = lines.reduce((acc, l) => acc + Number(l.subtotal ?? 0), 0);
      return { amountTotal: sum };
    },
    constrains: [
      {
        fields: ['amountTotal'],
        check: (records) => {
          for (const rec of records) {
            if (Number(rec.amountTotal ?? 0) < 0) {
              throw new ValidationError('Order total cannot be negative.');
            }
          }
        },
      },
    ],
    methods: {
      async action_confirm(self) {
        await self.write({ status: 'confirmed' });
        return { confirmed: true, baseHook: true };
      },
    },
  });

  // Cross-addon _inherit adds field + MRO super() override!
  const riskExtension = extendModel('sale.order', {
    addonName: 'addon-intelligence',
    fields: {
      aiRiskTag: fields.char('AI Risk Tag', { defaultValue: 'Low', showInList: false }),
    },
    methods: {
      async action_confirm(self, superFn) {
        const prev = (await superFn()) as Record<string, unknown>;
        await self.write({ aiRiskTag: 'Verified-MRO' });
        return { ...prev, extendedHook: true };
      },
    },
  });

  const compiledBaseMeta = compileModelMetadata(orderModel);
  assert.equal(compiledBaseMeta.fields.some((f) => f.name === 'name'), true);
  assert.equal(compiledBaseMeta.fields.some((f) => f.name === 'aiRiskTag'), false);

  const registry = new CraftModelRegistry();
  registry.registerAddonModel(lineModel);
  registry.registerAddonModel(orderModel);
  registry.registerExtension(riskExtension);
  registry.setupModels();

  const mergedOrder = registry.get('sale.order');
  assert.ok(mergedOrder);
  assert.equal(mergedOrder.metadata.fields.some((f) => f.name === 'aiRiskTag'), true);

  // Boot real MikroORM :memory: SQLite using solely auto-compiled entities!
  const orm = await MikroORM.init({
    driver: SqliteDriver,
    dbName: ':memory:',
    entities: registry.getAllEntities(),
    allowGlobalContext: true,
    debug: false,
  });

  try {
    await orm.schema.create();
    const env = CraftEnv.system('rocksoul-dx').withEngine(orm.em.fork(), registry);
    const Order = env.model('sale.order');

    // Create with Odoo Command tuple one2many + Command.set many2many
    const created = await Order.create(
      {
        name: 'SO-0001',
        tagIds: Command.set(['VIP']),
      },
      {
        one2many: {
          lineIds: [
            Command.create({ description: 'Core License', qty: 2, unitPrice: 1500 }),
            Command.create({ description: 'Audit Pack', qty: 1, unitPrice: 500 }),
          ],
        },
      },
    );

    assert.equal(created.length, 1);
    const [orderRow] = await created.read();
    assert.equal(orderRow.amountTotal, 3500);
    assert.deepEqual(orderRow.tagIds, ['VIP']);

    // Link tag via Command.link and verify MRO super() method override
    await created.write({ tagIds: [Command.link('Urgent')] });
    const [afterTag] = await Order.browse(created.ids).read();
    assert.deepEqual(afterTag.tagIds, ['VIP', 'Urgent']);

    const mroResult = (await created.call('action_confirm')) as Record<string, unknown>;
    assert.equal(mroResult.baseHook, true);
    assert.equal(mroResult.extendedHook, true);

    const [confirmed] = await Order.browse(created.ids).read();
    assert.equal(confirmed.status, 'confirmed');
    assert.equal(confirmed.aiRiskTag, 'Verified-MRO');

    // Constraint check blocks negative manual total or negative computed lines
    await assert.rejects(
      () => Order.create({ name: 'SO-BAD', amountTotal: -10 }),
      ValidationError,
    );
    await assert.rejects(
      () =>
        created.write(
          {},
          { one2many: { lineIds: [Command.create({ description: 'Penalty', qty: -1, unitPrice: 5000 })] } },
        ),
      ValidationError,
    );

    // Search + copy + archive + searchCount
    const found = await Order.search([['status', '=', 'confirmed']]);
    assert.equal(found.length, 1);

    const copied = await found.ensureOne().copy();
    assert.equal(copied.length, 1);
    assert.equal(await Order.searchCount(), 2);

    await copied.archive();
    assert.equal(await Order.searchCount(), 1);
    assert.equal(await Order.searchCount([], { includeArchived: true }), 2);
  } finally {
    await orm.close(true);
  }
});

test('Command API normalizes Odoo tuples and object commands cleanly', () => {
  const cmds = normalizeRelationCommands([
    Command.create({ description: 'X', qty: 1, unitPrice: 100 }),
    { op: 'update', id: 'ln-1', values: { qty: 3 } },
    Command.delete('ln-2'),
    Command.set(['A', 'B']),
  ]);
  assert.deepEqual(cmds.map((c) => c.op), ['create', 'update', 'delete', 'set']);

  const tags = applyMany2manyCommands(['A', 'B'], [
    Command.unlink('A'),
    Command.link('C'),
  ]);
  assert.deepEqual(tags, ['B', 'C']);
});

test('CraftEnv is immutable and enforces multi-company allowlists and sudo elevation', () => {
  const financeEnv = new CraftEnv({
    uid: 'user-fin',
    userLogin: 'finance@rocksoul.io',
    userName: 'Maya Lin',
    companyId: 'rocksoul-dx',
    allowedCompanyIds: ['rocksoul-dx', 'novalabs'],
    groupXmlIds: ['group_finance'],
  });

  assert.equal(financeEnv.hasGroup('group_finance'), true);
  assert.equal(financeEnv.hasGroup('group_admin'), false);
  assert.equal(financeEnv.isAdmin(), false);

  const switched = financeEnv.withCompany('novalabs');
  assert.equal(switched.companyId, 'novalabs');
  assert.equal(financeEnv.companyId, 'rocksoul-dx');

  assert.throws(
    () => financeEnv.withCompany('hyperion-ops'),
    /Access denied for company/,
  );

  const elevated = financeEnv.sudo(true);
  assert.equal(elevated.su, true);
  assert.equal(elevated.hasGroup('group_operations'), true);
  assert.equal(financeEnv.su, false);
});

test('Domain AST compiler evaluates Polish-notation (&, |, !) and blocks unsafe fields', () => {
  const allowed = new Set(['status', 'amount', 'companyId', 'counterparty', 'tagIds']);
  const env = CraftEnv.system('rocksoul-dx');

  const domain = [
    '&',
    ['companyId', '=', '$companyId'],
    '|',
    ['status', '=', 'Pending'],
    '&',
    ['status', '=', 'Approved'],
    ['amount', '>=', 15000],
  ];

  assert.equal(
    matchesDomain(
      { companyId: 'rocksoul-dx', status: 'Pending', amount: 200 },
      domain,
      { allowedFields: allowed, env },
    ),
    true,
  );
  assert.equal(
    matchesDomain(
      { companyId: 'novalabs', status: 'Pending', amount: 50000 },
      domain,
      { allowedFields: allowed, env },
    ),
    false,
  );
  assert.equal(
    matchesDomain(
      { tagIds: ['enterprise', 'kitabah-verified'] },
      [['tagIds', 'in', ['kitabah-verified']]],
      { allowedFields: allowed },
    ),
    true,
  );

  assert.throws(
    () => parseDomainAst([['__proto__', '=', 'polluted']], allowed),
    /Unsafe domain field/,
  );
});

test('computeFieldDiffs redacts sensitive fields and formats many2many diffs', () => {
  const diffs = computeFieldDiffs(
    [
      { name: 'status', label: 'Status', type: 'status', tracking: true },
      { name: 'passwordHash', label: 'Password Hash', type: 'char' },
      { name: 'tagIds', label: 'Tags', type: 'many2many', tracking: true },
    ],
    { status: 'Pending', passwordHash: 'old', tagIds: ['Enterprise'] },
    { status: 'Approved', passwordHash: 'new', tagIds: ['Enterprise', 'Corpus-Verified'] },
  );

  assert.equal(diffs.length, 2);
  assert.equal(formatAuditScalar('passwordHash', 'old'), '[REDACTED]');
  assert.equal(formatAuditScalar('apiKey', 'secret'), '[REDACTED]');
  assert.equal(diffs[1].newValue, 'Enterprise, Corpus-Verified');
});
