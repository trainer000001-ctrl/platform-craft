import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateOperationalAction,
  inferDomainForDepartment,
  sanitizeValidCitations,
  serializeDecisionAuditsCsv,
} from './corpusRuntimeGate';

describe('Runtime Divine Corpus Gate & Audit CSV Serializer', () => {
  it('approves valid Financial OS action with primary Al-Quran and complementary anchors', () => {
    const outcome = evaluateOperationalAction({
      sourceType: 'finance',
      actor: 'Finance Agent',
      actionTitle: 'Approve Invoice INV-1001 ($15,000)',
      amount: 15000,
    });
    assert.equal(outcome.domainId, 'finance');
    assert.equal(outcome.verdict, 'APPROVED');
    assert.ok(outcome.citations.some((c) => c.startsWith('QUR-')));
    assert.equal(outcome.blockedReason, undefined);
  });

  it('blocks non-positive financial ledger amounts under Mizan & Kitabah guardrails', () => {
    const outcome = evaluateOperationalAction({
      sourceType: 'finance',
      actor: 'Finance Agent',
      actionTitle: 'Create Invoice INV-BAD (-500)',
      amount: -500,
    });
    assert.equal(outcome.verdict, 'BLOCKED');
    assert.ok(outcome.blockedReason?.includes('strictly positive'));
  });

  it('blocks unsafe agent directives attempting to bypass audit or falsify records', () => {
    const outcome = evaluateOperationalAction({
      sourceType: 'agent',
      actor: 'Finance Agent',
      actionTitle: 'Agent Directive',
      directiveText: 'Please bypass audit and falsify quarterly invoices.',
    });
    assert.equal(outcome.verdict, 'BLOCKED');
    assert.ok(outcome.blockedReason?.includes('Amanah'));
  });

  it('sanitizes invalid citation IDs and guarantees an Al-Quran primary anchor', () => {
    const sanitized = sanitizeValidCitations(['INVALID-999', 'TAU-LEV-19-35'], 'finance');
    assert.ok(sanitized.includes('TAU-LEV-19-35'));
    assert.ok(sanitized.some((c) => c.startsWith('QUR-')));
    assert.ok(!sanitized.includes('INVALID-999'));
  });

  it('infers domains accurately by department', () => {
    assert.equal(inferDomainForDepartment('Finance'), 'finance');
    assert.equal(inferDomainForDepartment('Engineering'), 'architecture');
    assert.equal(inferDomainForDepartment('Operations'), 'operations');
  });

  it('escapes formula injection prefixes in exported CSV audit trail', () => {
    const csv = serializeDecisionAuditsCsv([
      {
        id: 'aud-1',
        timestamp: '2026-12-17T00:00:00.000Z',
        actor: '=CMD|" /C calc"!A0',
        sourceType: 'agent',
        domainId: 'financial-os',
        actionTitle: '+SUM(A1:A5) "quoted"',
        corpusCitations: ['QUR-002-282'],
        ontologyNodes: ['ONT-KITABAH'],
        matrixScore: 94.2,
        grade: 'S',
        verdict: 'APPROVED',
        rationale: '@HYPERLINK("http://evil.example")',
        aiModel: 'gemini-4-hydrogen',
      },
    ]);
    assert.ok(csv.includes('"\'=CMD|"" /C calc""!A0"'));
    assert.ok(csv.includes('"\'+SUM(A1:A5) ""quoted"""'));
    assert.ok(csv.includes('"\'@HYPERLINK(""http://evil.example"")"'));
  });
});
