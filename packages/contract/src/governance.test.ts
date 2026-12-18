import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PlanDocumentSchema,
  TaskDocumentSchema,
  validatePlanTaskIntegrity,
} from './governance';

test('PlanDocumentSchema and TaskDocumentSchema validate bidirectional links and UTC timestamps', () => {
  const plan = PlanDocumentSchema.parse({
    schemaVersion: '1.0.0',
    id: 'PLAN-2026-001',
    title: 'Enterprise Monorepo Foundation',
    summary: 'Establish Odoo-style MikroORM addons, shared contracts, and design tokens.',
    owner: 'Platform Architecture',
    status: 'completed',
    targetRelease: 'v0.8.0',
    createdAt: '2026-12-17T08:00:00Z',
    updatedAt: '2026-12-17T12:00:00Z',
    adrRefs: ['ADR-0001', 'ADR-0002'],
    taskIds: ['TASK-2026-001', 'TASK-2026-002'],
    acceptanceCriteria: ['All 7 addons boot cleanly via MikroORM'],
    requiredGates: ['local', 'ci'],
  });

  const task1 = TaskDocumentSchema.parse({
    schemaVersion: '1.0.0',
    id: 'TASK-2026-001',
    planId: 'PLAN-2026-001',
    title: 'Implement AddonKernel dependency resolver',
    description: 'Build topological boot ordering with cyclic dependency checks.',
    addonScope: 'packages/addon-base',
    ownerAgent: 'Engineering Agent',
    priority: 'P0',
    status: 'done',
    createdAt: '2026-12-17T08:15:00Z',
    updatedAt: '2026-12-17T10:00:00Z',
    startedAt: '2026-12-17T08:20:00Z',
    completedAt: '2026-12-17T09:55:00Z',
    dependsOn: [],
    deliverables: ['packages/addon-base/src/addonResolver.ts'],
    gateEvidence: [
      { gate: 'local', passed: true, verifiedAt: '2026-12-17T09:56:00Z' },
    ],
  });

  const task2 = TaskDocumentSchema.parse({
    schemaVersion: '1.0.0',
    id: 'TASK-2026-002',
    planId: 'PLAN-2026-001',
    title: 'Wire MetadataModelView UI engine',
    description: 'Render List, Kanban, and Schema views directly from ModelMetadata.',
    addonScope: 'packages/ui',
    ownerAgent: 'Engineering Agent',
    priority: 'P1',
    status: 'done',
    createdAt: '2026-12-17T09:00:00Z',
    updatedAt: '2026-12-17T11:30:00Z',
    startedAt: '2026-12-17T10:00:00Z',
    completedAt: '2026-12-17T11:25:00Z',
    dependsOn: ['TASK-2026-001'],
    deliverables: ['packages/ui/src/metadata/MetadataModelView.tsx'],
    gateEvidence: [
      { gate: 'ci', passed: true, verifiedAt: '2026-12-17T11:28:00Z' },
    ],
  });

  const result = validatePlanTaskIntegrity([plan], [task1, task2]);
  assert.equal(result.valid, true);
  assert.equal(result.errors.length, 0);
  assert.equal(result.stats.linkedPairs, 2);
  assert.equal(result.stats.completedTasks, 2);
});

test('validatePlanTaskIntegrity catches timestamp inversion, missing back-links, and dependency cycles', () => {
  const plan = PlanDocumentSchema.parse({
    schemaVersion: '1.0.0',
    id: 'PLAN-2026-009',
    title: 'Broken Integrity Test Plan',
    summary: 'Used to verify Plan-Task validator rejects malformed links and cycles.',
    owner: 'QA',
    status: 'in_progress',
    targetRelease: 'v0.9.0',
    createdAt: '2026-12-17T12:00:00Z',
    updatedAt: '2026-12-17T11:00:00Z', // inverted!
    adrRefs: [],
    taskIds: ['TASK-2026-010'],
    acceptanceCriteria: ['Detects errors'],
    requiredGates: ['local'],
  });

  const taskA = TaskDocumentSchema.parse({
    schemaVersion: '1.0.0',
    id: 'TASK-2026-010',
    planId: 'PLAN-2026-009',
    title: 'Cycle Node A',
    description: 'Depends on B to create a cycle.',
    addonScope: 'apps/api',
    ownerAgent: 'Engineering Agent',
    priority: 'P1',
    status: 'done', // missing completedAt!
    createdAt: '2026-12-17T10:00:00Z',
    updatedAt: '2026-12-17T10:30:00Z',
    dependsOn: ['TASK-2026-011'],
    deliverables: ['apps/api/src/router.ts'],
    gateEvidence: [],
  });

  const taskB = TaskDocumentSchema.parse({
    schemaVersion: '1.0.0',
    id: 'TASK-2026-011',
    planId: 'PLAN-2026-009', // missing from plan.taskIds!
    title: 'Cycle Node B',
    description: 'Depends back on A to trigger cycle detection.',
    addonScope: 'apps/ops',
    ownerAgent: 'Engineering Agent',
    priority: 'P2',
    status: 'in_progress',
    createdAt: '2026-12-17T10:05:00Z',
    updatedAt: '2026-12-17T10:15:00Z',
    dependsOn: ['TASK-2026-010'],
    deliverables: ['apps/ops/src/App.tsx'],
    gateEvidence: [],
  });

  const result = validatePlanTaskIntegrity([plan], [taskA, taskB]);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((e) => e.includes('updatedAt earlier than createdAt')));
  assert.ok(result.errors.some((e) => e.includes('without a completedAt')));
  assert.ok(result.errors.some((e) => e.includes('Unregistered back-reference')));
  assert.ok(result.errors.some((e) => e.includes('Cyclic task dependency')));
});
