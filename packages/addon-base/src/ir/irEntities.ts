import { EntitySchema } from '@mikro-orm/core';

export interface IrModuleRecord {
  id: string;
  name: string;
  displayName: string;
  version: string;
  category: string;
  state: 'installed' | 'uninstalled';
  dependsJson: string;
  modelsJson: string;
  extensionsJson: string;
  companyId: string;
  active: boolean;
  createDate: string;
  writeDate: string;
}

export const IrModuleSchema = new EntitySchema<IrModuleRecord>({
  name: 'IrModule',
  tableName: 'ir_module_module',
  properties: {
    id: { type: 'string', primary: true },
    name: { type: 'string' },
    displayName: { type: 'string' },
    version: { type: 'string' },
    category: { type: 'string' },
    state: { type: 'string' },
    dependsJson: { type: 'string' },
    modelsJson: { type: 'string' },
    extensionsJson: { type: 'string' },
    companyId: { type: 'string' },
    active: { type: 'boolean' },
    createDate: { type: 'string' },
    writeDate: { type: 'string' },
  },
});

export interface IrModelRecord {
  id: string;
  model: string;
  name: string;
  addonName: string;
  archetype: 'model' | 'transient' | 'abstract';
  inheritsFromJson: string;
  fieldCount: number;
  hasThread: boolean;
  companyId: string;
  active: boolean;
}

export const IrModelSchema = new EntitySchema<IrModelRecord>({
  name: 'IrModel',
  tableName: 'ir_model',
  properties: {
    id: { type: 'string', primary: true },
    model: { type: 'string' },
    name: { type: 'string' },
    addonName: { type: 'string' },
    archetype: { type: 'string' },
    inheritsFromJson: { type: 'string' },
    fieldCount: { type: 'number' },
    hasThread: { type: 'boolean' },
    companyId: { type: 'string' },
    active: { type: 'boolean' },
  },
});

export interface IrModelFieldRecord {
  id: string;
  model: string;
  name: string;
  fieldDescription: string;
  ttype: string;
  relation?: string;
  required: boolean;
  readonly: boolean;
  tracking: boolean;
  compute?: string;
  addedByAddon: string;
}

export const IrModelFieldSchema = new EntitySchema<IrModelFieldRecord>({
  name: 'IrModelField',
  tableName: 'ir_model_fields',
  properties: {
    id: { type: 'string', primary: true },
    model: { type: 'string' },
    name: { type: 'string' },
    fieldDescription: { type: 'string' },
    ttype: { type: 'string' },
    relation: { type: 'string', nullable: true },
    required: { type: 'boolean' },
    readonly: { type: 'boolean' },
    tracking: { type: 'boolean' },
    compute: { type: 'string', nullable: true },
    addedByAddon: { type: 'string' },
  },
});

export interface IrModelDataRecord {
  id: string;
  module: string;
  name: string;
  model: string;
  resId: string;
  noupdate: boolean;
}

export const IrModelDataSchema = new EntitySchema<IrModelDataRecord>({
  name: 'IrModelData',
  tableName: 'ir_model_data',
  properties: {
    id: { type: 'string', primary: true },
    module: { type: 'string' },
    name: { type: 'string' },
    model: { type: 'string' },
    resId: { type: 'string' },
    noupdate: { type: 'boolean' },
  },
});

export interface IrSequenceRecord {
  id: string;
  code: string;
  name: string;
  prefix: string;
  suffix: string;
  padding: number;
  numberNext: number;
  numberIncrement: number;
  companyId: string;
  active: boolean;
}

export const IrSequenceSchema = new EntitySchema<IrSequenceRecord>({
  name: 'IrSequence',
  tableName: 'ir_sequence',
  properties: {
    id: { type: 'string', primary: true },
    code: { type: 'string' },
    name: { type: 'string' },
    prefix: { type: 'string' },
    suffix: { type: 'string' },
    padding: { type: 'number' },
    numberNext: { type: 'number' },
    numberIncrement: { type: 'number' },
    companyId: { type: 'string' },
    active: { type: 'boolean' },
  },
});

export function formatSequenceNumber(seq: IrSequenceRecord, num: number): string {
  const padded = String(num).padStart(Math.max(1, seq.padding), '0');
  return `${seq.prefix}${padded}${seq.suffix}`;
}

export interface IrCronRecord {
  id: string;
  name: string;
  model: string;
  methodName: string;
  intervalNumber: number;
  intervalType: 'minutes' | 'hours' | 'days';
  active: boolean;
  lastRunAt?: string;
  lastStatus?: string;
  companyId: string;
}

export const IrCronSchema = new EntitySchema<IrCronRecord>({
  name: 'IrCron',
  tableName: 'ir_cron',
  properties: {
    id: { type: 'string', primary: true },
    name: { type: 'string' },
    model: { type: 'string' },
    methodName: { type: 'string' },
    intervalNumber: { type: 'number' },
    intervalType: { type: 'string' },
    active: { type: 'boolean' },
    lastRunAt: { type: 'string', nullable: true },
    lastStatus: { type: 'string', nullable: true },
    companyId: { type: 'string' },
  },
});

export interface IrAttachmentRecord {
  id: string;
  name: string;
  resModel: string;
  resId: string;
  mimetype: string;
  fileSize: number;
  checksum: string;
  contentBase64?: string;
  companyId: string;
  createDate: string;
}

export const IrAttachmentSchema = new EntitySchema<IrAttachmentRecord>({
  name: 'IrAttachment',
  tableName: 'ir_attachment',
  properties: {
    id: { type: 'string', primary: true },
    name: { type: 'string' },
    resModel: { type: 'string' },
    resId: { type: 'string' },
    mimetype: { type: 'string' },
    fileSize: { type: 'number' },
    checksum: { type: 'string' },
    contentBase64: { type: 'string', nullable: true },
    companyId: { type: 'string' },
    createDate: { type: 'string' },
  },
});
