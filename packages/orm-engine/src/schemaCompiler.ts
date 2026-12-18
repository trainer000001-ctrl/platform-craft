import { EntitySchema } from '@mikro-orm/core';
import type { FieldMetadata, ModelMetadata } from '@craft/contract';
import {
  CraftModelDef,
  FieldDescriptor,
  MAGIC_PROPERTY_DEFS,
  ModelExtensionDescriptor,
} from './types';

function toPascalCase(raw: string): string {
  return raw
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

export function defaultTableNameForModel(model: string): string {
  return `craft_${model.replace(/\./g, '_')}`;
}

export function defaultEntityNameForModel(model: string): string {
  return toPascalCase(model);
}

export function toFieldMetadataList(
  fieldsMap: Record<string, FieldDescriptor>,
): FieldMetadata[] {
  return Object.entries(fieldsMap).map(([name, desc]) => {
    const { nullable: _n, columnKey: _ck, ...rest } = desc;
    return {
      ...rest,
      name: desc.name ?? name,
    };
  });
}

export function compileModelMetadata(def: CraftModelDef): ModelMetadata {
  return {
    model: def.model,
    addonName: def.addonName,
    navId: def.navId,
    title: def.title,
    singularTitle: def.singularTitle,
    subtitle: def.subtitle,
    layer: def.layer,
    accent: def.accent,
    icon: def.icon,
    archetype: def.archetype ?? 'model',
    inherit: def.inherit ? [...def.inherit] : [def.model],
    inherits: def.inherits ? { ...def.inherits } : undefined,
    sequenceCode: def.sequenceCode,
    hasThread: def.hasThread ?? true,
    supportsArchive: def.supportsArchive ?? true,
    fields: toFieldMetadataList(def.fields),
    view: {
      ...def.view,
      supportedModes: [...def.view.supportedModes],
      searchFields: [...def.view.searchFields],
      searchFilters: def.view.searchFilters ? [...def.view.searchFilters] : undefined,
      groupByOptions: def.view.groupByOptions ? [...def.view.groupByOptions] : undefined,
    },
    actions: (def.actions ?? []).map((a) => ({ ...a })),
    smartButtons: def.smartButtons ? def.smartButtons.map((b) => ({ ...b })) : undefined,
  };
}

function mikroTypeForField(type: FieldMetadata['type']): 'string' | 'number' | 'boolean' {
  if (
    type === 'number' ||
    type === 'currency' ||
    type === 'monetary' ||
    type === 'percentage'
  ) {
    return 'number';
  }
  if (type === 'boolean') return 'boolean';
  return 'string';
}

export function compileEntitySchema(
  def: Pick<CraftModelDef, 'model' | 'tableName' | 'entityName' | 'extraColumns' | 'filter' | 'fields'>,
  mergedFields?: FieldMetadata[],
  extensions: ModelExtensionDescriptor[] = [],
): EntitySchema<any> {
  const properties: Record<string, Record<string, unknown>> = {
    id: { type: 'string', primary: true },
  };

  if (def.extraColumns) {
    for (const [colName, colDef] of Object.entries(def.extraColumns)) {
      properties[colName] = { ...colDef };
    }
  }

  if (def.filter) {
    for (const [filterKey, filterVal] of Object.entries(def.filter)) {
      if (!properties[filterKey]) {
        properties[filterKey] = {
          type:
            typeof filterVal === 'number'
              ? 'number'
              : typeof filterVal === 'boolean'
              ? 'boolean'
              : 'string',
        };
      }
    }
  }

  const descriptorLookup = new Map<string, FieldDescriptor>(
    Object.entries(def.fields),
  );
  for (const ext of extensions) {
    if (ext.fields) {
      for (const [fname, desc] of Object.entries(ext.fields)) {
        descriptorLookup.set(fname, desc);
      }
    }
  }

  const fieldsToCompile = mergedFields ?? toFieldMetadataList(def.fields);

  for (const field of fieldsToCompile) {
    if (field.type === 'one2many') continue;
    if (field.related && !field.store) continue;

    const desc = descriptorLookup.get(field.name);
    if (field.type === 'many2many') {
      const colKey = desc?.columnKey ?? `${field.name}Json`;
      properties[colKey] = { type: 'string', nullable: true };
      continue;
    }

    const colType = mikroTypeForField(field.type);
    const colDef: Record<string, unknown> = { type: colType };
    const isNullable =
      desc?.nullable !== undefined ? desc.nullable : !field.required;
    if (isNullable) {
      colDef.nullable = true;
    }
    properties[desc?.columnKey ?? field.name] = colDef;
  }

  for (const [magicKey, magicDef] of Object.entries(MAGIC_PROPERTY_DEFS)) {
    if (!properties[magicKey]) {
      properties[magicKey] = { ...magicDef };
    }
  }

  return new EntitySchema({
    name: def.entityName ?? defaultEntityNameForModel(def.model),
    tableName: def.tableName ?? defaultTableNameForModel(def.model),
    properties: properties as any,
  });
}
