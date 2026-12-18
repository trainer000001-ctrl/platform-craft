import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { describe, expect, it, vi } from 'vitest';
import { ALL_CORPUS_ENTRIES, DIVINE_ONTOLOGY_NODES } from '@craft/divine-corpus';
import { CraftCanvasViewport } from './CraftCanvasViewport';

describe('CraftCanvasViewport (@craft/canvas)', () => {
  const organization = {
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
  };

  const workflows = [
    {
      id: 'wf-1',
      title: 'Release: v2.0.0',
      department: 'Engineering',
      progress: 72,
      status: 'Running',
      owner: 'Engineering Agent',
      stepsCompleted: 5,
      stepsTotal: 7,
      lastUpdated: '2m ago',
    },
  ];

  const agents = [
    {
      id: 'ag-1',
      name: 'Engineering Agent',
      status: 'Working',
      department: 'Engineering',
      role: 'Release Steward',
      accent: 'cyan' as const,
      isLead: true,
      sparkline: [75, 84],
      tasksCompleted: 14,
      currentTask: 'Verify CI Gate',
    },
  ];

  const providers = [
    {
      id: 'codex' as const,
      name: 'Codex CLI',
      active: true,
      worktrees: 3,
      threads: 5,
      running: 2,
      model: 'gpt-5-codex',
    },
  ];

  it('renders ELK-laid-out spatial nodes, supports lens switching & WCAG axe', async () => {
    const user = userEvent.setup();
    const onChangeLens = vi.fn();
    const onSelectNode = vi.fn();

    const { container } = render(
      <CraftCanvasViewport
        lens="workflow"
        onChangeLens={onChangeLens}
        organization={organization}
        workflows={workflows}
        workflowSteps={[
          { id: 'wfs-1', pipelineId: 'wf-1', name: 'Contract Check', sequence: 10, status: 'Done' },
        ]}
        agents={agents}
        engineeringProviders={providers}
        orgUnits={[
          { id: 'org-3', name: 'Executive Office', department: 'Executive Office', lead: 'Exec', headcount: 5, focusScore: 96, status: 'Active' },
        ]}
        accounts={[]}
        corpusEntries={ALL_CORPUS_ENTRIES}
        ontologyNodes={DIVINE_ONTOLOGY_NODES}
        onSelectNode={onSelectNode}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('Release: v2.0.0')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('tab', { name: 'Divine Ontology Graph' }));
    expect(onChangeLens).toHaveBeenCalledWith('ontology');

    const results = await axe(container);
    expect(results).toHaveNoViolations();
  });
});
