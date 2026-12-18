import test from 'node:test';
import assert from 'node:assert/strict';
import { validateRecordPayload } from './metadataValidator';
import { FieldMetadata } from './types';

const SAMPLE_FIELDS: FieldMetadata[] = [
  { name: 'title', label: 'Title', type: 'text', required: true },
  { name: 'amount', label: 'Amount', type: 'currency', required: true },
  {
    name: 'status',
    label: 'Status',
    type: 'status',
    defaultValue: 'Pending',
    options: [
      { value: 'Pending', label: 'Pending' },
      { value: 'Paid', label: 'Paid' },
    ],
  },
  { name: 'progress', label: 'Progress', type: 'percentage', defaultValue: 0 },
  { name: 'id', label: 'ID', type: 'text', readOnly: true },
];

test('validateRecordPayload accepts valid input, applies defaults, and strips unknown/readOnly keys', () => {
  const result = validateRecordPayload(SAMPLE_FIELDS, {
    title: 'Invoice INV-0099',
    amount: '18500',
    id: 'malicious-override',
    __proto_extra: 'injected',
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.sanitized, {
    title: 'Invoice INV-0099',
    amount: 18500,
    status: 'Pending',
    progress: 0,
  });
});

test('validateRecordPayload rejects missing required fields, bad numbers, and invalid status options', () => {
  const result = validateRecordPayload(SAMPLE_FIELDS, {
    title: '   ',
    amount: 'not-a-number',
    status: 'HackedStatus',
    progress: 150,
  });

  assert.equal(result.valid, false);
  assert.ok(result.errors.title);
  assert.ok(result.errors.amount);
  assert.ok(result.errors.status);
  assert.ok(result.errors.progress);
});

test('validateRecordPayload strips control characters and enforces maxLength cap', () => {
  const okRes = validateRecordPayload(SAMPLE_FIELDS, {
    title: 'Clean\u0000Title\u0007',
    amount: 500,
  });
  assert.equal(okRes.valid, true);
  assert.equal(okRes.sanitized.title, 'CleanTitle');

  const tooLong = validateRecordPayload(SAMPLE_FIELDS, {
    title: 'A'.repeat(250),
    amount: 500,
  });
  assert.equal(tooLong.valid, false);
  assert.match(tooLong.errors.title, /at most 200 characters/);
});

test('validateRecordPayload normalizes many2many arrays/JSON/CSV and enforces option allowlists', () => {
  const fields: FieldMetadata[] = [
    {
      name: 'tagIds',
      label: 'Tags',
      type: 'many2many',
      options: [
        { value: 'enterprise', label: 'Enterprise' },
        { value: 'verified', label: 'Verified' },
        { value: 'audit-ready', label: 'Audit Ready' },
      ],
    },
  ];

  const fromArray = validateRecordPayload(fields, {
    tagIds: ['enterprise', 'verified', 'enterprise'],
  });
  assert.equal(fromArray.valid, true);
  assert.deepEqual(fromArray.sanitized.tagIds, ['enterprise', 'verified']);

  const fromJson = validateRecordPayload(fields, {
    tagIds: '["verified","audit-ready"]',
  });
  assert.equal(fromJson.valid, true);
  assert.deepEqual(fromJson.sanitized.tagIds, ['verified', 'audit-ready']);

  const fromCsv = validateRecordPayload(fields, {
    tagIds: 'enterprise, audit-ready',
  });
  assert.equal(fromCsv.valid, true);
  assert.deepEqual(fromCsv.sanitized.tagIds, ['enterprise', 'audit-ready']);

  const badOption = validateRecordPayload(fields, {
    tagIds: ['enterprise', 'unknown-tag'],
  });
  assert.equal(badOption.valid, false);
  assert.match(badOption.errors.tagIds, /invalid selection/i);
});
