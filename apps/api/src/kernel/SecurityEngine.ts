import type { EntityManager } from '@mikro-orm/core';
import type { ModelPermissionsDto } from '@craft/contract';
import {
  AccessDeniedError,
  type AccessOperation,
  checkModelAcl as ormCheckModelAcl,
  CraftEnv,
  getApplicableRules as ormGetApplicableRules,
  getEffectiveModelPermissions as ormGetEffectiveModelPermissions,
  recordPassesRules,
  type SystemModelSchemas,
} from '@craft/orm-engine';
import {
  IrModelAccessSchema,
  type IrRuleRecord,
  IrRuleSchema,
} from '@craft/addon-base';

export { AccessDeniedError, recordPassesRules, type AccessOperation };

const SYSTEM_SECURITY_SCHEMAS: SystemModelSchemas = {
  irModelAccess: IrModelAccessSchema,
  irRule: IrRuleSchema,
};

export async function getEffectiveModelPermissions(
  em: EntityManager,
  env: CraftEnv,
  model: string,
): Promise<ModelPermissionsDto> {
  return ormGetEffectiveModelPermissions(
    em,
    env,
    model,
    SYSTEM_SECURITY_SCHEMAS.irModelAccess,
  );
}

export async function checkModelAcl(
  em: EntityManager,
  env: CraftEnv,
  model: string,
  op: AccessOperation,
): Promise<void> {
  return ormCheckModelAcl(em, env, model, op, SYSTEM_SECURITY_SCHEMAS);
}

export async function getApplicableRules(
  em: EntityManager,
  env: CraftEnv,
  model: string,
  op: AccessOperation,
): Promise<IrRuleRecord[]> {
  return (await ormGetApplicableRules(
    em,
    env,
    model,
    op,
    SYSTEM_SECURITY_SCHEMAS,
  )) as IrRuleRecord[];
}
