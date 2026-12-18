import { EntitySchema } from '@mikro-orm/core';

export interface ResGroupRecord {
  id: string;
  xmlId: string;
  name: string;
  category: string;
  comment: string;
}

export const ResGroupSchema = new EntitySchema<ResGroupRecord>({
  name: 'ResGroup',
  tableName: 'res_groups',
  properties: {
    id: { type: 'string', primary: true },
    xmlId: { type: 'string' },
    name: { type: 'string' },
    category: { type: 'string' },
    comment: { type: 'string' },
  },
});

export interface ResUserRecord {
  id: string;
  login: string;
  name: string;
  email: string;
  passwordHash: string;
  loginEnabled: boolean;
  companyId: string;
  allowedCompanyIdsJson: string;
  groupIdsJson: string;
  groupXmlIdsJson: string;
  active: boolean;
  lastLoginAt?: string;
  createDate: string;
  writeDate: string;
}

export const ResUserSchema = new EntitySchema<ResUserRecord>({
  name: 'ResUser',
  tableName: 'res_users',
  properties: {
    id: { type: 'string', primary: true },
    login: { type: 'string' },
    name: { type: 'string' },
    email: { type: 'string' },
    passwordHash: { type: 'string' },
    loginEnabled: { type: 'boolean' },
    companyId: { type: 'string' },
    allowedCompanyIdsJson: { type: 'string' },
    groupIdsJson: { type: 'string' },
    groupXmlIdsJson: { type: 'string' },
    active: { type: 'boolean' },
    lastLoginAt: { type: 'string', nullable: true },
    createDate: { type: 'string' },
    writeDate: { type: 'string' },
  },
});

export interface IrModelAccessRecord {
  id: string;
  name: string;
  model: string;
  groupId: string;
  groupXmlId: string;
  permRead: boolean;
  permWrite: boolean;
  permCreate: boolean;
  permUnlink: boolean;
}

export const IrModelAccessSchema = new EntitySchema<IrModelAccessRecord>({
  name: 'IrModelAccess',
  tableName: 'ir_model_access',
  properties: {
    id: { type: 'string', primary: true },
    name: { type: 'string' },
    model: { type: 'string' },
    groupId: { type: 'string' },
    groupXmlId: { type: 'string' },
    permRead: { type: 'boolean' },
    permWrite: { type: 'boolean' },
    permCreate: { type: 'boolean' },
    permUnlink: { type: 'boolean' },
  },
});

export interface IrRuleRecord {
  id: string;
  name: string;
  model: string;
  domainJson: string;
  groupsJson: string;
  permRead: boolean;
  permWrite: boolean;
  permCreate: boolean;
  permUnlink: boolean;
  global: boolean;
  active: boolean;
}

export const IrRuleSchema = new EntitySchema<IrRuleRecord>({
  name: 'IrRule',
  tableName: 'ir_rule',
  properties: {
    id: { type: 'string', primary: true },
    name: { type: 'string' },
    model: { type: 'string' },
    domainJson: { type: 'string' },
    groupsJson: { type: 'string' },
    permRead: { type: 'boolean' },
    permWrite: { type: 'boolean' },
    permCreate: { type: 'boolean' },
    permUnlink: { type: 'boolean' },
    global: { type: 'boolean' },
    active: { type: 'boolean' },
  },
});
