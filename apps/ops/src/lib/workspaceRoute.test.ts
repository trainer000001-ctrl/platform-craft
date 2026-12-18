import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  mapLegacyNavToRoute,
  parseWorkspaceRoute,
  serializeWorkspaceRoute,
} from './workspaceRoute';

describe('workspaceRoute parser & serializer', () => {
  it('defaults root path to Command Deck with rocksoul-dx and company scope', () => {
    const parsed = parseWorkspaceRoute('/', '');
    assert.equal(parsed.surface, 'deck');
    assert.equal(parsed.orgId, 'rocksoul-dx');
    assert.equal(parsed.workspaceId, 'company');
  });

  it('parses workbench model, recordId, org, and ws query params', () => {
    const parsed = parseWorkspaceRoute(
      '/workbench/finance.invoice/inv-0027',
      '?org=novalabs&ws=novalabs-engineering',
    );
    assert.equal(parsed.surface, 'workbench');
    assert.equal(parsed.modelKey, 'finance.invoice');
    assert.equal(parsed.recordId, 'inv-0027');
    assert.equal(parsed.orgId, 'novalabs');
    assert.equal(parsed.workspaceId, 'novalabs-engineering');
  });

  it('round-trips every surface route deterministically', () => {
    const routes = [
      parseWorkspaceRoute('/deck', '?org=rocksoul-dx&ws=company'),
      parseWorkspaceRoute('/workbench/workflow.pipeline/wf-release-080', '?org=rocksoul-dx&ws=engineering'),
      parseWorkspaceRoute('/canvas/ontology', '?org=novalabs&ws=novalabs-company'),
      parseWorkspaceRoute('/observatory/audit', '?org=rocksoul-dx&ws=finance'),
      parseWorkspaceRoute('/studio/security', '?org=hyperion-ops&ws=hyperion-operations'),
    ];
    for (const r of routes) {
      const url = serializeWorkspaceRoute(r);
      const [path, query] = url.split('?');
      const again = parseWorkspaceRoute(path, query ? `?${query}` : '');
      assert.deepEqual(again, r);
    }
  });

  it('maps legacy navIds to the appropriate Five-Surface target', () => {
    const base = parseWorkspaceRoute('/deck', '?org=rocksoul-dx&ws=company');
    const navToModel = { finance: 'finance.invoice', workflow: 'workflow.pipeline' };

    const fin = mapLegacyNavToRoute('finance', base, navToModel);
    assert.equal(fin.surface, 'workbench');
    assert.equal(fin.modelKey, 'finance.invoice');

    const audit = mapLegacyNavToRoute('audit', base, navToModel);
    assert.equal(audit.surface, 'observatory');
    assert.equal(audit.observatorySection, 'audit');

    const admin = mapLegacyNavToRoute('admin', base, navToModel);
    assert.equal(admin.surface, 'studio');
    assert.equal(admin.studioSection, 'security');
  });
});
