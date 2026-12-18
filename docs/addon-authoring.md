---
id: DOC-ADDON-AUTHORING
title: Addon Authoring Guide (Odoo-Style Slim DSL)
category: guide
status: Active
owner: Enterprise Kernel Team
updatedAt: 2026-12-18T02:40:00Z
planRefs: ["PLAN-2026-001", "PLAN-2026-007", "PLAN-2026-008"]
adrRefs: ["ADR-0002", "ADR-0007", "ADR-0008"]
corpusAnchors: ["QUR-067-003", "QUR-002-282", "INJ-LUK-16-10"]
ontologyNodes: ["ONT-ITQAN", "ONT-KITABAH", "ONT-AMANAH"]
---

# Addon Authoring Guide (Odoo-Style Slim DSL)

In CRAFT Company OS, every domain feature lives inside its own package under `packages/addon-<name>`. Using `@craft/orm-engine`, addon authors define models once using `fields.*` and `defineModel()`—`CraftModelRegistry` automatically compiles both the MikroORM v7 `EntitySchema` (with magic audit columns and relational joins) and the `ModelMetadata` UI contract with zero duplicate boilerplate.

## 1. Package Layout

```text
packages/addon-inventory/
├── package.json          # "@craft/addon-inventory" (depends on @craft/orm-engine)
└── src/
    └── index.ts          # Exports AddonModule + optional _inherit extensions
```

## 2. Declare a Slim Model with `@craft/orm-engine`

Define your TypeScript interface and pass a single `defineModel()` descriptor. Notice that `id`, `companyId`, `active`, `createUid`, `createDate`, `writeUid`, and `writeDate` are injected automatically by `CraftModelRegistry`:

```ts
import {
  defineModel,
  extendModel,
  compileEntitySchema,
  fields,
  type AddonModule,
  type BaseMagicFields,
} from '@craft/orm-engine';

export interface InventoryItemRecord extends BaseMagicFields {
  sku: string;
  name: string;
  quantity: number;
  status: string;
  tagIds?: string[];
}

export const inventoryModel = defineModel<InventoryItemRecord>({
  model: 'inventory.item',
  entityName: 'InventoryItem',
  tableName: 'craft_inventory_item',
  addonName: 'addon-inventory',
  navId: 'resources',
  title: 'Inventory OS',
  singularTitle: 'Inventory Item',
  subtitle: 'Warehouse stock & SKU tracking (Addon: addon-inventory)',
  layer: 'record',
  accent: 'cyan',
  icon: 'boxes',
  fields: {
    sku: fields.char({ label: 'SKU', required: true, tracking: true }),
    name: fields.char({ label: 'Item Name', required: true, tracking: true }),
    quantity: fields.integer({ label: 'Qty', default: 10, tracking: true }),
    status: fields.status({
      label: 'Status',
      default: 'Active',
      tracking: true,
      options: [
        { value: 'Active', label: 'Active' },
        { value: 'Pending', label: 'Pending' },
        { value: 'Attention', label: 'Attention' },
      ],
    }),
    tagIds: fields.many2many({ label: 'Tags', relation: 'inventory.tag' }),
  },
  view: {
    defaultMode: 'list',
    supportedModes: ['list', 'kanban', 'form', 'schema'],
    kanbanGroupBy: 'status',
    searchFields: ['sku', 'name', 'status'],
    emptyTitle: 'No inventory items yet',
    emptyDescription: 'Create an inventory SKU using the metadata form.',
  },
  actions: [{ name: 'restock', label: 'Restock +10', scope: 'row', variant: 'accent' }],
  methods: {
    async restock(self) {
      const rec = self.first();
      if (!rec) return null;
      const nextQty = Number(rec.quantity ?? 0) + 10;
      const updated = await self.write({ quantity: nextQty, status: 'Active' });
      return updated.first() ?? null;
    },
  },
});

export const InventoryItemSchema = compileEntitySchema(inventoryModel);
```

## 3. Extend Another Addon's Model (`_inherit`)

Any addon can safely inject fields, computed hooks, constraints, or `super()` method overrides onto another addon's model using `extendModel()`:

```ts
export const invoiceRiskExtension = extendModel({
  inherit: 'finance.invoice',
  addonName: 'addon-intelligence',
  fields: {
    corpusRiskLevel: fields.char({ label: 'Corpus Risk Level', tracking: true }),
  },
  methods: {
    async approve_invoice(self, superCall) {
      const result = await superCall();
      return result;
    },
  },
});
```

Register extensions on `AddonModule.modelExtensions: [invoiceRiskExtension]`. During boot, `AddonKernel` runs two-phase registry compilation (`setupModels()`) so extended columns appear automatically in MikroORM and the Operations Console UI.

## 4. Export the `AddonModule` & Register in `AddonKernel`

Include `modelConfigs: [inventoryModel]` (plus optional `modelExtensions` and idempotent `seed(em, env)` using `env?.registry?.get('inventory.item')?.entity ?? InventoryItemSchema`). Add the package alias in `tsconfig.json` and `vite.config.ts`, then register the module inside `DEFAULT_ADDONS` in `apps/api/src/kernel/AddonKernel.ts`.

## References

- [System Architecture Specification](architecture.md)
- [ADR-0008: Dedicated ORM Engine Package](adr/ADR-0008-dedicated-orm-engine-package.md)
- [Odoo Addon & MikroORM Rulebook](../.agents/rules/02-addon-and-mikroorm.md)
