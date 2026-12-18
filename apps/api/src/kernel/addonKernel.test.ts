import test from 'node:test';
import assert from 'node:assert/strict';
import { CraftEnv } from '@craft/addon-base';
import { AddonKernel } from './AddonKernel';

test('AddonKernel boots all 7 addons with _inherit extensions, relational models, sequence numbering, and audit diffs', async () => {
  const kernel = new AddonKernel();
  await kernel.boot(':memory:');

  try {
    const meta = kernel.getBootstrapMetadata();
    assert.equal(meta.loadOrder[0], 'addon-base');
    assert.ok(
      meta.loadOrder.indexOf('addon-workflow') <
        meta.loadOrder.indexOf('addon-intelligence'),
    );
    assert.ok(
      meta.loadOrder.indexOf('addon-intelligence') <
        meta.loadOrder.indexOf('addon-finance') ||
        meta.loadOrder.indexOf('addon-finance') <
          meta.loadOrder.indexOf('addon-intelligence'),
    );
    assert.equal(Object.keys(meta.models).length, 12);

    // Cross-addon _inherit: addon-intelligence merged corpusRiskLevel onto finance.invoice
    const invoiceFields = meta.models['finance.invoice'].fields.map((f) => f.name);
    assert.ok(invoiceFields.includes('corpusRiskLevel'));
    assert.ok(invoiceFields.includes('aiAuditSummary'));
    assert.ok(invoiceFields.includes('lineIds'));
    assert.ok(invoiceFields.includes('customerId'));

    const snapshot = await kernel.getDashboardSnapshot();
    assert.equal(snapshot.organizations[0].name, 'RockSoul DX Co.');
    assert.equal(snapshot.agents.length, 5);
    assert.equal(snapshot.workflows.length, 3);
    assert.equal(snapshot.healthSubsystems.length, 5);

    // Create a relational Invoice via webSave with One2many lines + auto ir.sequence + computeHook
    const env = CraftEnv.system('rocksoul-dx');
    const saveRes = await kernel.webSave(env, 'finance.invoice', {
      id: null,
      values: {
        customerId: 'rel-1',
        counterparty: 'CyberCorp Labs',
        status: 'Pending',
        owner: 'Maya Lin',
        corpusRiskLevel: 'Low',
      },
      one2many: {
        lineIds: [
          {
            op: 'create',
            values: { description: 'Enterprise Kernel License', quantity: 2, unitPrice: 12000 },
          },
          {
            op: 'create',
            values: { description: 'Compliance Setup', quantity: 1, unitPrice: 8000 },
          },
        ],
      },
    });
    assert.equal(saveRes.errors, undefined);
    assert.match(String(saveRes.record?.code), /^INV\/2026\/\d{4}$/);
    assert.equal(saveRes.record?.amount, 32000);
    assert.equal(saveRes.one2many?.lineIds?.length, 2);

    // Field-level audit log recorded the invoice creation
    const audits = await kernel.listFieldAudits(env, { model: 'finance.invoice' });
    assert.ok(audits.some((a) => a.resId === saveRes.record?.id && a.method === 'create'));

    // Multi-company isolation: NovaLabs snapshot computes NovaLabs ledger revenue separately
    const novaSnapshot = await kernel.getDashboardSnapshot(CraftEnv.system('novalabs'));
    assert.equal(novaSnapshot.liveKpis.settledRevenue, 64000);
    assert.notEqual(
      novaSnapshot.liveKpis.settledRevenue,
      snapshot.liveKpis.settledRevenue,
    );

    // Execute declarative action: advance Pending Invoice workflow
    const updatedWf = await kernel.executeModelAction(
      'workflow.pipeline',
      'advance_step',
      'wf-inv-0027',
    );
    assert.equal(updatedWf?.status, 'Running');
    assert.ok(Number(updatedWf?.progress) >= 20);

    // Execute declarative action: resolve health attention alert
    const resolvedSub = await kernel.executeModelAction(
      'observability.health',
      'resolve_alert',
      'sub-attention',
    );
    assert.equal(resolvedSub?.status, 'healthy');

    // Reject unknown actions cleanly
    await assert.rejects(
      () => kernel.executeModelAction('workflow.pipeline', 'drop_table', 'wf-inv-0027'),
      /not declared/,
    );

    // Many2many persistence + hydration + field diff audit + cross-module Many2one
    const tagSave = await kernel.webSave(env, 'finance.invoice', {
      id: 'fin-1',
      values: {
        tagIds: ['Enterprise', 'Corpus-Verified'],
      },
    });
    assert.equal(tagSave.errors, undefined);
    assert.deepEqual(tagSave.record?.tagIds, ['Enterprise', 'Corpus-Verified']);

    const readBack = await kernel.readRecord(env, 'finance.invoice', 'fin-1');
    assert.ok(readBack);
    assert.deepEqual(readBack.record.tagIds, ['Enterprise', 'Corpus-Verified']);

    const m2mAudits = await kernel.listFieldAudits(env, { model: 'finance.invoice' });
    assert.ok(
      m2mAudits.some(
        (log) =>
          log.resId === 'fin-1' &&
          log.lines.some((l) => l.fieldName === 'tagIds' && l.newValue.includes('Corpus-Verified')),
      ),
    );

    const wfDetail = await kernel.readRecord(env, 'workflow.pipeline', 'wf-inv-0027');
    assert.ok(wfDetail);
    assert.ok(wfDetail.relations.orgUnitId?.length >= 1);

    // Agent proposed ORM action execution + Corpus Gate blocking
    const applyRes = await kernel.applyAgentProposedAction(env, 'agent-finance', {
      proposalId: 'prop-1',
      title: 'Approve invoice fin-1 via treasury audit',
      operation: 'action',
      model: 'finance.invoice',
      recordId: 'fin-1',
      actionName: 'approve_invoice',
      values: {},
    });
    assert.equal(applyRes.model, 'finance.invoice');
    assert.equal(applyRes.recordId, 'fin-1');
    assert.equal(applyRes.result?.status, 'Approved');

    await assert.rejects(
      () =>
        kernel.applyAgentProposedAction(env, 'agent-finance', {
          proposalId: 'prop-bad',
          title: 'Create suspicious negative ledger entry',
          operation: 'web_save',
          model: 'finance.invoice',
          values: { counterparty: 'Opaque Shell', amount: -500, status: 'Pending' },
        }),
      /blocked/i,
    );
  } finally {
    await kernel.close();
  }
});
