import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { computeDueDate, evaluateFieldExpr } from './fieldExprEvaluator';

describe('evaluateFieldExpr (pure expression engine)', () => {
  it('evaluates equality, inequality, and logical operators safely', () => {
    assert.equal(
      evaluateFieldExpr("status == 'Paid' || status == 'Approved'", {
        status: 'Paid',
      }),
      true,
    );
    assert.equal(
      evaluateFieldExpr("status == 'Paid' and amount > 1000", {
        status: 'Paid',
        amount: 2400,
      }),
      true,
    );
    assert.equal(
      evaluateFieldExpr("status != 'Draft' && progress >= 50", {
        status: 'Running',
        progress: 72,
      }),
      true,
    );
  });

  it('supports in / not in array membership and negation', () => {
    assert.equal(
      evaluateFieldExpr("status in ['Approved', 'Paid']", {
        status: 'Approved',
      }),
      true,
    );
    assert.equal(
      evaluateFieldExpr("status not in ['Draft', 'Pending']", {
        status: 'Paid',
      }),
      true,
    );
    assert.equal(
      evaluateFieldExpr('!active', { active: false }),
      true,
    );
  });

  it('returns false gracefully on malformed or empty expressions', () => {
    assert.equal(evaluateFieldExpr(undefined, { status: 'Draft' }), false);
    assert.equal(evaluateFieldExpr("status == 'unterminated", { status: 'Draft' }), false);
    assert.equal(evaluateFieldExpr('(broken', { status: 'Draft' }), false);
  });

  it('computes dynamic UTC ISO due dates without hardcoded calendar strings', () => {
    const due = computeDueDate(3, new Date('2026-12-18T12:00:00Z'));
    assert.equal(due, '2026-12-21');
  });
});
