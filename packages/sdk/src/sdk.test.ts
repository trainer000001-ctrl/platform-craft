import test from 'node:test';
import assert from 'node:assert/strict';
import { CraftClientSdk } from './CraftClientSdk';

test('CraftClientSdk configures default headers and namespaces', () => {
  const sdk = new CraftClientSdk({
    baseUrl: '/api/v1',
    companyId: 'rocksoul-dx',
    sessionToken: 'test-token',
  });

  assert.equal(sdk.getActiveCompanyId(), 'rocksoul-dx');
  assert.equal(sdk.getSessionToken(), 'test-token');

  sdk.setActiveCompanyId('novalabs');
  assert.equal(sdk.getActiveCompanyId(), 'novalabs');

  assert.ok(sdk.auth);
  assert.ok(sdk.orm);
  assert.ok(sdk.attachments);
  assert.ok(sdk.admin);
  assert.ok(sdk.governance);
  assert.ok(sdk.corpus);
  assert.ok(sdk.agents);
  assert.ok(sdk.audit);
});
