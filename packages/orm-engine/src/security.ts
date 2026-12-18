import type { EntityManager, EntitySchema } from '@mikro-orm/core';
import type { ModelPermissionsDto } from '@craft/contract';
import type { CraftEnv } from './craftEnv';
import { matchesDomain } from './domainCompiler';
import { AccessDeniedError, AccessOperation, SystemModelSchemas } from './types';

export interface IrModelAccessRow {
  model: string;
  groupXmlId: string;
  permRead: boolean;
  permWrite: boolean;
  permCreate: boolean;
  permUnlink: boolean;
}

export interface IrRuleRow {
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

function parseJsonArray(raw: string): unknown[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function getEffectiveModelPermissions(
  em: EntityManager,
  env: CraftEnv,
  model: string,
  irModelAccessSchema?: EntitySchema<any>,
): Promise<ModelPermissionsDto> {
  if (env.isAdmin() || !irModelAccessSchema) {
    return { read: true, write: true, create: true, unlink: true };
  }

  const acls = (await em.find(irModelAccessSchema, { model })) as IrModelAccessRow[];
  const result: ModelPermissionsDto = {
    read: false,
    write: false,
    create: false,
    unlink: false,
  };

  for (const acl of acls) {
    if (env.groupXmlIds.includes(acl.groupXmlId)) {
      if (acl.permRead) result.read = true;
      if (acl.permWrite) result.write = true;
      if (acl.permCreate) result.create = true;
      if (acl.permUnlink) result.unlink = true;
    }
  }
  return result;
}

export async function checkModelAcl(
  em: EntityManager,
  env: CraftEnv,
  model: string,
  op: AccessOperation,
  schemas?: SystemModelSchemas,
): Promise<void> {
  if (env.su || env.isAdmin() || !schemas?.irModelAccess) return;
  const perms = await getEffectiveModelPermissions(
    em,
    env,
    model,
    schemas.irModelAccess,
  );
  if (!perms[op]) {
    throw new AccessDeniedError(
      `Access denied: role groups (${env.groupXmlIds.join(', ')}) lack "${op}" permission on model "${model}".`,
    );
  }
}

function ruleAppliesToOp(rule: IrRuleRow, op: AccessOperation): boolean {
  if (op === 'read') return rule.permRead;
  if (op === 'write') return rule.permWrite;
  if (op === 'create') return rule.permCreate;
  return rule.permUnlink;
}

export async function getApplicableRules(
  em: EntityManager,
  env: CraftEnv,
  model: string,
  op: AccessOperation,
  schemas?: SystemModelSchemas,
): Promise<IrRuleRow[]> {
  if (env.su || !schemas?.irRule) return [];
  const allRules = (await em.find(schemas.irRule, { active: true })) as IrRuleRow[];
  return allRules.filter((rule) => {
    if (rule.model !== '*' && rule.model !== model) return false;
    if (!ruleAppliesToOp(rule, op)) return false;
    if (rule.global) return true;
    const ruleGroups = parseJsonArray(rule.groupsJson).map(String);
    if (ruleGroups.length === 0) return true;
    return ruleGroups.some((g) => env.groupXmlIds.includes(g));
  });
}

export function recordPassesRules(
  record: Record<string, unknown>,
  rules: IrRuleRow[],
  env: CraftEnv,
  companyScoped = true,
): boolean {
  if (env.su) {
    if (companyScoped && record.companyId !== undefined && record.companyId !== null) {
      return String(record.companyId) === env.companyId;
    }
    return true;
  }

  for (const rule of rules) {
    if (rule.model === '*' && !companyScoped) continue;
    const domain = parseJsonArray(rule.domainJson);
    if (!matchesDomain(record, domain, { env })) {
      return false;
    }
  }
  return true;
}
