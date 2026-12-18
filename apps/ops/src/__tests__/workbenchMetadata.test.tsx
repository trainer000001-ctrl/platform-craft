import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import type { ModelMetadata } from '@craft/contract';
import { MetadataFormView, MetadataModelView } from '@craft/ui';

const SAMPLE_META: ModelMetadata = {
  model: 'finance.invoice',
  addonName: 'addon-finance',
  navId: 'finance',
  title: 'Invoices',
  singularTitle: 'Invoice',
  subtitle: 'Financial OS ledger records',
  layer: 'record',
  accent: 'lime',
  icon: 'Receipt',
  fields: [
    { name: 'code', label: 'Code', type: 'char', required: true },
    { name: 'counterparty', label: 'Counterparty', type: 'char' },
    {
      name: 'status',
      label: 'Status',
      type: 'status',
      options: [
        { value: 'Draft', label: 'Draft' },
        { value: 'Approved', label: 'Approved' },
        { value: 'Paid', label: 'Paid' },
      ],
    },
    { name: 'amount', label: 'Amount', type: 'monetary' },
    {
      name: 'taxNotes',
      label: 'Tax Notes',
      type: 'char',
      invisibleExpr: "status == 'Draft'",
      readonlyExpr: "status == 'Paid'",
      requiredExpr: "status == 'Approved'",
    },
  ],
  view: {
    defaultMode: 'list',
    supportedModes: ['list', 'form', 'kanban', 'pivot', 'graph', 'schema'],
    kanbanGroupBy: 'status',
    searchFields: ['code', 'counterparty', 'status'],
    emptyTitle: 'No invoices',
    emptyDescription: 'Create an invoice to begin.',
  },
  actions: [],
};

describe('Workbench Metadata Engine (Wave 2 UI-02)', () => {
  it('virtualizes 1,000 rows without mounting all DOM rows and passes WCAG axe', async () => {
    const rows = Array.from({ length: 1000 }, (_, i) => ({
      id: `inv-${i + 1}`,
      code: `INV-${String(i + 1).padStart(4, '0')}`,
      counterparty: `Partner ${i + 1}`,
      status: i % 2 === 0 ? 'Draft' : 'Paid',
      amount: 1000 + i,
    }));

    const { container } = render(
      <MetadataModelView
        metadata={SAMPLE_META}
        records={rows}
        onBack={() => {}}
        onCreateRecord={async () => {}}
        onRunAction={async () => {}}
      />,
    );

    const tbody = container.querySelector('tbody');
    expect(tbody).toBeTruthy();
    const mountedRows = tbody!.querySelectorAll('tr[data-index]');
    expect(mountedRows.length).toBeGreaterThan(0);
    expect(mountedRows.length).toBeLessThan(60);

    const axeResults = await axe(container);
    expect(axeResults).toHaveNoViolations();
  });

  it('pushes Custom Filter Status = Paid upstream via onCustomDomainChange', async () => {
    const user = userEvent.setup();
    const onCustomDomainChange = vi.fn();

    render(
      <MetadataModelView
        metadata={SAMPLE_META}
        records={[
          {
            id: 'inv-1',
            code: 'INV-0001',
            counterparty: 'Northstar',
            status: 'Draft',
            amount: 500,
          },
        ]}
        onBack={() => {}}
        onCreateRecord={async () => {}}
        onRunAction={async () => {}}
        onCustomDomainChange={onCustomDomainChange}
      />,
    );

    await user.click(screen.getByRole('button', { name: /Custom Filter/i }));

    const dialog = await screen.findByRole('dialog', {
      name: /Add Custom Domain Filter/i,
    });
    const fieldSelect = within(dialog).getByLabelText('Field');
    fireEvent.change(fieldSelect, { target: { value: 'status' } });

    const valSelect = within(dialog).getByLabelText('Value');
    fireEvent.change(valSelect, { target: { value: 'Paid' } });

    await user.click(within(dialog).getByRole('button', { name: 'Apply' }));

    expect(onCustomDomainChange).toHaveBeenCalledWith([['status', '=', 'Paid']]);
  });

  it('supports keyboard-accessible Stage move menu in Kanban mode', async () => {
    const user = userEvent.setup();
    const onSaveRecord = vi.fn(async () => {});

    render(
      <MetadataModelView
        metadata={SAMPLE_META}
        records={[
          {
            id: 'inv-1',
            code: 'INV-0001',
            counterparty: 'Northstar',
            status: 'Draft',
            amount: 500,
          },
        ]}
        onBack={() => {}}
        onCreateRecord={async () => {}}
        onSaveRecord={onSaveRecord}
        onRunAction={async () => {}}
      />,
    );

    await user.click(screen.getByRole('tab', { name: /Kanban/i }));

    const stageMenuBtn = await screen.findByRole('button', {
      name: /Move stage for INV-0001/i,
    });
    await user.click(stageMenuBtn);

    const moveItem = await screen.findByRole('menuitem', {
      name: /Move to Approved/i,
    });
    await user.click(moveItem);

    expect(onSaveRecord).toHaveBeenCalledWith({
      id: 'inv-1',
      values: { status: 'Approved' },
      one2many: {},
    });
  });

  it('evaluates invisibleExpr, readonlyExpr, and requiredExpr dynamically in MetadataFormView', async () => {
    const { container } = render(
      <MetadataFormView
        metadata={SAMPLE_META}
        recordId="inv-1"
        initialRecord={{
          id: 'inv-1',
          code: 'INV-0001',
          counterparty: 'Northstar',
          status: 'Draft',
          amount: 500,
          taxNotes: 'Exempt',
        }}
        onBackToList={() => {}}
        onNewRecord={() => {}}
        onSave={async () => {}}
        onRunAction={async () => {}}
        onPostChatterMessage={async () => {}}
        onScheduleActivity={async () => {}}
      />,
    );

    // Draft => taxNotes is invisible
    expect(screen.queryByLabelText(/Tax Notes/i)).not.toBeInTheDocument();

    // Switch stage to Approved => taxNotes becomes visible & required
    fireEvent.click(screen.getByRole('button', { name: 'Approved' }));
    const taxInputApproved = await screen.findByLabelText(/Tax Notes/i);
    expect(taxInputApproved).not.toBeDisabled();
    expect(taxInputApproved).toBeRequired();

    // Switch stage to Paid => taxNotes becomes readonly
    fireEvent.click(screen.getByRole('button', { name: 'Paid' }));
    const taxInputPaid = await screen.findByLabelText(/Tax Notes/i);
    expect(taxInputPaid).toBeDisabled();

    const axeResults = await axe(container);
    expect(axeResults).toHaveNoViolations();
  });
});
