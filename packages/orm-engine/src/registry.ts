import type { EntitySchema } from '@mikro-orm/core';
import type { FieldMetadata, ModelMetadata } from '@craft/contract';
import {
  compileEntitySchema,
  compileModelMetadata,
  defaultEntityNameForModel,
  defaultTableNameForModel,
  toFieldMetadataList,
} from './schemaCompiler';
import type {
  AddonModelBinding,
  CraftModelDef,
  ModelExtensionDescriptor,
  ModelMethodHandler,
  MroSuperFn,
  RegisteredModelBinding,
  SystemModelSchemas,
} from './types';

function isCraftModelDef(
  item: AddonModelBinding | CraftModelDef,
): item is CraftModelDef {
  return 'kind' in item && item.kind === 'craft.model';
}

/**
 * Composes an Odoo-style MRO override stack (`addon-base` -> `addon-domain` -> `_inherit` extensions)
 * so each override receives `(self, superFn, ...args)` and calls `superFn(...)` to delegate upward.
 */
export function composeMroMethod(
  handlers: ModelMethodHandler[],
): (self: any, ...args: unknown[]) => Promise<unknown> {
  return async (self, ...args) => {
    const dispatch = async (idx: number, callArgs: unknown[]): Promise<unknown> => {
      if (idx < 0) return undefined;
      const fn = handlers[idx];
      const superFn: MroSuperFn = (...nextArgs) =>
        dispatch(idx - 1, nextArgs.length > 0 ? nextArgs : callArgs);
      return await fn(self, superFn, ...callArgs);
    };
    return dispatch(handlers.length - 1, args);
  };
}

/**
 * Two-phase Odoo-parity ModelRegistry supporting:
 * 1) Base registration (`defineModel` or explicit `{ metadata, entity }`),
 * 2) Cross-addon `_inherit` merging (fields, actions, defaultValues, constraints, hooks, MRO methods),
 * 3) Auto-compilation of final MikroORM `EntitySchema`s incorporating all inherited columns.
 */
export class CraftModelRegistry {
  private readonly models = new Map<string, RegisteredModelBinding>();
  private readonly definitions = new Map<string, CraftModelDef>();
  private readonly pendingExtensions: ModelExtensionDescriptor[] = [];
  private readonly appliedExtensionsByModel = new Map<string, ModelExtensionDescriptor[]>();
  private systemSchemas: SystemModelSchemas = {};

  configureSystemSchemas(schemas: SystemModelSchemas): void {
    this.systemSchemas = { ...this.systemSchemas, ...schemas };
  }

  getSystemSchemas(): SystemModelSchemas {
    return this.systemSchemas;
  }

  registerAddonModel(
    entry: AddonModelBinding | CraftModelDef,
    addonName?: string,
  ): void {
    if (isCraftModelDef(entry)) {
      this.registerBaseModel({
        definition: entry,
        addonName: addonName ?? entry.addonName,
      });
      return;
    }

    if (entry.definition) {
      this.registerBaseModel({
        definition: entry.definition,
        entity: entry.entity,
        addonName: addonName ?? entry.definition.addonName,
        filter: entry.filter ?? entry.definition.filter,
        defaultValues: entry.defaultValues ?? entry.definition.defaultValues,
        companyScoped: entry.companyScoped ?? entry.definition.companyScoped,
        computeHook: entry.computeHook ?? entry.definition.computeHook,
        onchangeHook: entry.onchangeHook ?? entry.definition.onchangeHook,
      });
      return;
    }

    if (!entry.metadata || !entry.entity) {
      throw new Error('AddonModelBinding requires either a CraftModelDef or { metadata, entity }.');
    }

    this.registerBaseModel({
      metadata: entry.metadata,
      entity: entry.entity,
      addonName: addonName ?? entry.metadata.addonName,
      filter: entry.filter,
      defaultValues: entry.defaultValues,
      companyScoped: entry.companyScoped,
      computeHook: entry.computeHook,
      onchangeHook: entry.onchangeHook,
    });
  }

  registerBaseModel(input: {
    definition?: CraftModelDef;
    metadata?: ModelMetadata;
    entity?: EntitySchema<any>;
    addonName: string;
    filter?: Record<string, unknown>;
    defaultValues?: Record<string, unknown>;
    companyScoped?: boolean;
    computeHook?: RegisteredModelBinding['computeHooks'][number];
    onchangeHook?: RegisteredModelBinding['onchangeHooks'][number];
  }): void {
    const def = input.definition;
    const baseMeta = def ? compileModelMetadata(def) : input.metadata!;
    const key = baseMeta.model;

    if (this.models.has(key)) {
      throw new Error(
        `Duplicate base model "${key}" registered by "${input.addonName}". Use _inherit extension instead.`,
      );
    }

    const clonedMeta: ModelMetadata = {
      ...baseMeta,
      archetype: baseMeta.archetype ?? 'model',
      inherit: [...(baseMeta.inherit ?? [key])],
      inherits: baseMeta.inherits ? { ...baseMeta.inherits } : undefined,
      fields: baseMeta.fields.map((f) => ({ ...f })),
      actions: baseMeta.actions.map((a) => ({ ...a })),
      smartButtons: baseMeta.smartButtons ? baseMeta.smartButtons.map((b) => ({ ...b })) : undefined,
      view: { ...baseMeta.view },
    };

    const explicitEntity = input.entity ?? def?.entity;
    const initialEntity =
      explicitEntity ??
      compileEntitySchema(
        def ?? {
          model: key,
          tableName: defaultTableNameForModel(key),
          entityName: defaultEntityNameForModel(key),
          fields: {},
        },
        clonedMeta.fields,
      );

    const methodsMap = new Map<string, ModelMethodHandler[]>();
    if (def?.methods) {
      for (const [mName, fn] of Object.entries(def.methods)) {
        methodsMap.set(mName, [fn]);
      }
    }

    const binding: RegisteredModelBinding = {
      metadata: clonedMeta,
      entity: initialEntity,
      autoCompiledEntity: !explicitEntity && Boolean(def),
      tableName: def?.tableName ?? defaultTableNameForModel(key),
      entityName: def?.entityName ?? defaultEntityNameForModel(key),
      extraColumns: def?.extraColumns ? { ...def.extraColumns } : {},
      addonName: input.addonName,
      filter: input.filter ?? def?.filter ? { ...(input.filter ?? def?.filter) } : undefined,
      defaultValues: { ...(def?.defaultValues ?? {}), ...(input.defaultValues ?? {}) },
      companyScoped: (input.companyScoped ?? def?.companyScoped) !== false,
      computeHooks: [
        ...(def?.computeHook ? [def.computeHook] : []),
        ...(input.computeHook ? [input.computeHook] : []),
      ],
      onchangeHooks: [
        ...(def?.onchangeHook ? [def.onchangeHook] : []),
        ...(input.onchangeHook ? [input.onchangeHook] : []),
      ],
      beforePersistHooks: [
        ...(def?.beforePersistHook ? [def.beforePersistHook] : []),
      ],
      constrains: [...(def?.constrains ?? [])],
      methods: methodsMap,
      extensions: [],
    };

    if (def) {
      this.definitions.set(key, def);
    }
    this.models.set(key, binding);
    this.appliedExtensionsByModel.set(key, []);

    for (let i = this.pendingExtensions.length - 1; i >= 0; i--) {
      if (this.pendingExtensions[i].inheritModel === key) {
        const ext = this.pendingExtensions.splice(i, 1)[0];
        this.applyExtension(binding, ext);
      }
    }
  }

  registerExtension(ext: ModelExtensionDescriptor): void {
    const target = this.models.get(ext.inheritModel);
    if (!target) {
      this.pendingExtensions.push(ext);
      return;
    }
    this.applyExtension(target, ext);
  }

  private applyExtension(
    target: RegisteredModelBinding,
    ext: ModelExtensionDescriptor,
  ): void {
    const addedFieldNames: string[] = [];

    const incomingFields: FieldMetadata[] = [
      ...(ext.addFields ?? []),
      ...(ext.fields ? toFieldMetadataList(ext.fields) : []),
    ];

    for (const incoming of incomingFields) {
      const idx = target.metadata.fields.findIndex((f) => f.name === incoming.name);
      const tagged: FieldMetadata = {
        ...incoming,
        addedByAddon: ext.addonName,
      };
      if (idx >= 0) {
        target.metadata.fields[idx] = {
          ...target.metadata.fields[idx],
          ...tagged,
        };
      } else {
        target.metadata.fields.push(tagged);
        addedFieldNames.push(incoming.name);
      }
    }

    for (const act of ext.addActions ?? []) {
      if (!target.metadata.actions.some((a) => a.name === act.name)) {
        target.metadata.actions.push({ ...act });
      }
    }

    for (const btn of ext.addSmartButtons ?? []) {
      const list = target.metadata.smartButtons ?? [];
      if (!list.some((b) => b.id === btn.id)) {
        list.push({ ...btn });
      }
      target.metadata.smartButtons = list;
    }

    if (ext.defaultValues) {
      Object.assign(target.defaultValues, ext.defaultValues);
    }
    if (ext.computeHook) {
      target.computeHooks.push(ext.computeHook);
    }
    if (ext.onchangeHook) {
      target.onchangeHooks.push(ext.onchangeHook);
    }
    if (ext.beforePersistHook) {
      target.beforePersistHooks.push(ext.beforePersistHook);
    }
    if (ext.constrains) {
      target.constrains.push(...ext.constrains);
    }
    if (ext.methods) {
      for (const [mName, fn] of Object.entries(ext.methods)) {
        const stack = target.methods.get(mName) ?? [];
        stack.push(fn);
        target.methods.set(mName, stack);
      }
    }

    const inheritsList = new Set(target.metadata.inherit ?? [target.metadata.model]);
    inheritsList.add(`${ext.addonName}:${ext.inheritModel}`);
    target.metadata.inherit = Array.from(inheritsList);

    target.extensions.push({
      addonName: ext.addonName,
      addedFields: addedFieldNames,
    });

    const extHistory = this.appliedExtensionsByModel.get(target.metadata.model) ?? [];
    extHistory.push(ext);
    this.appliedExtensionsByModel.set(target.metadata.model, extHistory);
  }

  /**
   * Finalizes phase 2 of model registration:
   * - Verifies all `_inherit` targets resolved cleanly,
   * - Re-compiles auto-generated MikroORM EntitySchemas so columns from `_inherit` extensions are present in SQL.
   */
  setupModels(): void {
    this.verifyNoDanglingExtensions();

    for (const [modelName, binding] of this.models.entries()) {
      if (!binding.autoCompiledEntity) continue;
      const def = this.definitions.get(modelName);
      if (!def) continue;
      const exts = this.appliedExtensionsByModel.get(modelName) ?? [];
      binding.entity = compileEntitySchema(def, binding.metadata.fields, exts);
    }
  }

  verifyNoDanglingExtensions(): void {
    if (this.pendingExtensions.length > 0) {
      const missing = this.pendingExtensions
        .map((e) => `${e.addonName} -> ${e.inheritModel}`)
        .join(', ');
      throw new Error(`Unresolved _inherit model extensions: ${missing}`);
    }
  }

  getAllEntities(extraEntities: EntitySchema<any>[] = []): EntitySchema<any>[] {
    const deduped: EntitySchema<any>[] = [];
    const seen = new Set<EntitySchema<any>>();
    const seenTables = new Set<string>();

    const pushEntity = (ent: EntitySchema<any>) => {
      if (seen.has(ent)) return;
      const table = (ent as unknown as { _meta?: { tableName?: string }; meta?: { tableName?: string } }).meta?.tableName;
      if (table && seenTables.has(table)) return;
      seen.add(ent);
      if (table) seenTables.add(table);
      deduped.push(ent);
    };

    for (const ent of extraEntities) {
      pushEntity(ent);
    }
    for (const binding of this.models.values()) {
      pushEntity(binding.entity);
    }
    return deduped;
  }

  get(model: string): RegisteredModelBinding | undefined {
    return this.models.get(model);
  }

  has(model: string): boolean {
    return this.models.has(model);
  }

  entries(): Array<[string, RegisteredModelBinding]> {
    return Array.from(this.models.entries());
  }

  listValues(): RegisteredModelBinding[] {
    return Array.from(this.models.values());
  }
}
