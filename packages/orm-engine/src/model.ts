import type {
  CraftModelDef,
  FieldDescriptor,
  ModelExtensionDescriptor,
} from './types';

export type DefineModelConfig = Omit<CraftModelDef, 'kind'>;

/**
 * Odoo-inspired `Model` declaration helper (`_name`, `_inherit`, `fields.*`, views, actions, MRO methods).
 * Auto-compiles both `@craft/contract` ModelMetadata and MikroORM v7 `EntitySchema`.
 */
export function defineModel(config: DefineModelConfig): CraftModelDef {
  return {
    ...config,
    kind: 'craft.model',
  };
}

export interface ExtendModelConfig
  extends Omit<ModelExtensionDescriptor, 'kind' | 'inheritModel' | 'addFields'> {
  fields?: Record<string, FieldDescriptor>;
  addFields?: ModelExtensionDescriptor['addFields'];
}

/**
 * Odoo-inspired cross-addon `_inherit` extension declaration helper.
 * Adds fields, actions, defaultValues, constraints, onchange hooks, and MRO method overrides onto a target model.
 */
export function extendModel(
  inheritModel: string,
  config: ExtendModelConfig,
): ModelExtensionDescriptor {
  return {
    ...config,
    kind: 'craft.model.extension',
    inheritModel,
  };
}
