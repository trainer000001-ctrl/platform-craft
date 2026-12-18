import assert from 'node:assert/strict';
import test from 'node:test';
import { ALL_CORPUS_ENTRIES, DIVINE_ONTOLOGY_NODES } from '@craft/divine-corpus';
import {
  buildAgentTopologyGraph,
  buildOntologyGraph,
  buildOrgHierarchyGraph,
  buildWorkflowDagGraph,
} from './index';

test('workflowDagAdapter projects workflows and ordered steps into a valid DAG', () => {
  const graph = buildWorkflowDagGraph(
    [
      {
        id: 'wf-1',
        title: 'Release Pipeline',
        department: 'Engineering',
        progress: 50,
        status: 'Running',
        owner: 'Engineering Agent',
        stepsCompleted: 1,
        stepsTotal: 2,
        lastUpdated: '1m ago',
      },
    ],
    [
      { id: 's-2', pipelineId: 'wf-1', name: 'Gate Check', sequence: 20, status: 'Pending' },
      { id: 's-1', pipelineId: 'wf-1', name: 'Typecheck', sequence: 10, status: 'Done' },
    ],
  );

  assert.equal(graph.lens, 'workflow');
  assert.equal(graph.nodes.length, 3);
  assert.deepEqual(
    graph.edges.map((e) => [e.source, e.target]),
    [
      ['wf-wf-1', 'step-s-1'],
      ['step-s-1', 'step-s-2'],
    ],
  );
});

test('agentTopologyAdapter connects providers, agents, Corpus Runtime Gate, and target models', () => {
  const graph = buildAgentTopologyGraph(
    [
      {
        id: 'ag-1',
        name: 'Engineering Agent',
        status: 'Working',
        department: 'Engineering',
        role: 'Release Steward',
        accent: 'cyan',
        isLead: true,
        sparkline: [70, 80],
        tasksCompleted: 12,
        currentTask: 'Verify CI gate',
      },
    ],
    [
      {
        id: 'codex',
        name: 'Codex Harness',
        active: true,
        worktrees: 2,
        threads: 4,
        running: 1,
        model: 'gpt-5-codex',
      },
    ],
  );

  assert.equal(graph.lens, 'agent');
  assert.ok(graph.nodes.some((n) => n.id === 'corpus-runtime-gate'));
  assert.ok(graph.nodes.some((n) => n.id === 'model-finance.invoice'));
  assert.ok(
    graph.edges.some((e) => e.source === 'agent-ag-1' && e.target === 'corpus-runtime-gate'),
  );
  assert.ok(
    graph.edges.some(
      (e) => e.source === 'corpus-runtime-gate' && e.target === 'model-workflow.pipeline',
    ),
  );
});

test('ontologyGraphAdapter connects 4 Scriptures -> 8 Ontology Nodes -> 8 Enterprise Domains', () => {
  const graph = buildOntologyGraph(ALL_CORPUS_ENTRIES, DIVINE_ONTOLOGY_NODES);

  assert.equal(graph.lens, 'ontology');
  // 4 scriptures + 8 ontology nodes + 8 enterprise domains = 20 nodes
  assert.equal(graph.nodes.length, 20);
  assert.ok(graph.nodes.some((n) => n.id === 'scripture-quran'));
  assert.ok(graph.nodes.some((n) => n.id === 'ONT-AMANAH'));
  assert.ok(graph.nodes.some((n) => n.id === 'domain-finance'));
  assert.ok(graph.edges.some((e) => e.source === 'scripture-quran' && e.target === 'ONT-KITABAH'));
});

test('orgHierarchyAdapter builds parentUnitId tree and links account portfolio hub', () => {
  const graph = buildOrgHierarchyGraph(
    {
      id: 'rocksoul-dx',
      name: 'RockSoul DX Co.',
      tagline: 'Living Workspace',
      revenueBase: 140,
      revenueGrowth: 18,
      customersBase: 32,
      customersGrowth: 12,
      utilizationBase: 86,
      utilizationGrowth: 4,
      throughputBase: 94,
      throughputGrowth: 6,
    },
    [
      { id: 'org-3', name: 'Executive Office', department: 'Executive Office', lead: 'Exec', headcount: 5, focusScore: 96, status: 'Active' },
      { id: 'org-1', name: 'Core Platform Guild', department: 'Engineering', parentUnitId: 'org-3', lead: 'R. Fahlevi', headcount: 16, focusScore: 98, status: 'Active' },
    ],
    [{ id: 'acc-1', name: 'Acme Creative', dealValue: 45000 }],
  );

  assert.equal(graph.lens, 'org');
  assert.equal(graph.nodes.length, 4);
  assert.ok(graph.edges.some((e) => e.source === 'unit-org-3' && e.target === 'unit-org-1'));
  assert.ok(graph.nodes.some((n) => n.id === 'accounts-hub-rocksoul-dx'));
});
