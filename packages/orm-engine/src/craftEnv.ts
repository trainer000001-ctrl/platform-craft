import type { EntityManager } from '@mikro-orm/core';
import type { CraftEnvDto } from '@craft/contract';
import type { CraftModelRegistry } from './registry';
import { CraftRecordset } from './recordset';
import type { ActivityLoggerFn } from './types';

export interface CraftEnvInit {
  uid: string;
  userLogin: string;
  userName: string;
  companyId: string;
  allowedCompanyIds: string[];
  groupXmlIds: string[];
  su?: boolean;
  context?: Record<string, unknown>;
  em?: EntityManager;
  registry?: CraftModelRegistry;
  activityLogger?: ActivityLoggerFn;
}

/**
 * Immutable Odoo-style Environment encapsulating user identity, active company,
 * multi-company scope, security groups, superuser elevation, EntityManager, and ModelRegistry.
 * Calling `env.model('finance.invoice')` returns a bound `CraftRecordset` (equivalent to `env['...']`).
 */
export class CraftEnv {
  public readonly uid: string;
  public readonly userLogin: string;
  public readonly userName: string;
  public readonly companyId: string;
  public readonly allowedCompanyIds: readonly string[];
  public readonly groupXmlIds: readonly string[];
  public readonly su: boolean;
  public readonly context: Readonly<Record<string, unknown>>;
  public readonly em?: EntityManager;
  public readonly registry?: CraftModelRegistry;
  public readonly activityLogger?: ActivityLoggerFn;

  constructor(init: CraftEnvInit) {
    this.uid = init.uid;
    this.userLogin = init.userLogin;
    this.userName = init.userName;
    this.companyId = init.companyId;
    this.allowedCompanyIds = Object.freeze([...init.allowedCompanyIds]);
    this.groupXmlIds = Object.freeze([...init.groupXmlIds]);
    this.su = Boolean(init.su);
    this.context = Object.freeze({ ...(init.context ?? {}) });
    this.em = init.em;
    this.registry = init.registry;
    this.activityLogger = init.activityLogger;
  }

  static system(companyId = 'rocksoul-dx'): CraftEnv {
    return new CraftEnv({
      uid: 'user-system',
      userLogin: 'system@craft.local',
      userName: 'CRAFT Kernel',
      companyId,
      allowedCompanyIds: ['rocksoul-dx', 'novalabs', 'hyperion-ops'],
      groupXmlIds: ['group_admin'],
      su: true,
    });
  }

  private clone(overrides: Partial<CraftEnvInit>): CraftEnv {
    return new CraftEnv({
      uid: overrides.uid ?? this.uid,
      userLogin: overrides.userLogin ?? this.userLogin,
      userName: overrides.userName ?? this.userName,
      companyId: overrides.companyId ?? this.companyId,
      allowedCompanyIds: overrides.allowedCompanyIds ?? [...this.allowedCompanyIds],
      groupXmlIds: overrides.groupXmlIds ?? [...this.groupXmlIds],
      su: overrides.su ?? this.su,
      context: overrides.context ?? { ...this.context },
      em: overrides.em ?? this.em,
      registry: overrides.registry ?? this.registry,
      activityLogger: overrides.activityLogger ?? this.activityLogger,
    });
  }

  hasGroup(xmlId: string): boolean {
    if (this.su) return true;
    return this.groupXmlIds.includes('group_admin') || this.groupXmlIds.includes(xmlId);
  }

  isAdmin(): boolean {
    return this.su || this.groupXmlIds.includes('group_admin');
  }

  sudo(flag = true): CraftEnv {
    return this.clone({ su: flag });
  }

  withCompany(companyId: string): CraftEnv {
    if (!this.su && !this.allowedCompanyIds.includes(companyId)) {
      throw new Error(`Access denied for company "${companyId}".`);
    }
    return this.clone({ companyId });
  }

  withContext(patch: Record<string, unknown>): CraftEnv {
    return this.clone({ context: { ...this.context, ...patch } });
  }

  withUser(user: {
    uid: string;
    userLogin?: string;
    userName?: string;
    groupXmlIds?: string[];
  }): CraftEnv {
    return this.clone({
      uid: user.uid,
      userLogin: user.userLogin,
      userName: user.userName,
      groupXmlIds: user.groupXmlIds,
      su: false,
    });
  }

  withEm(em: EntityManager): CraftEnv {
    return this.clone({ em });
  }

  withRegistry(registry: CraftModelRegistry): CraftEnv {
    return this.clone({ registry });
  }

  withEngine(
    em: EntityManager,
    registry: CraftModelRegistry,
    activityLogger?: ActivityLoggerFn,
  ): CraftEnv {
    return this.clone({ em, registry, activityLogger });
  }

  /**
   * Odoo `env['model.name']` entry point returning an empty Recordset bound to this environment.
   */
  model(modelName: string): CraftRecordset {
    if (!this.registry) {
      throw new Error(`Cannot access model "${modelName}": CraftEnv has no registry bound.`);
    }
    if (!this.registry.has(modelName)) {
      throw new Error(`Unknown model: ${modelName}`);
    }
    return new CraftRecordset(this, modelName, []);
  }

  /**
   * Odoo `env.ref('module.xml_id')` helper resolving external identifiers via `ir_model_data`.
   */
  async ref(xmlId: string): Promise<CraftRecordset | null> {
    if (!this.em || !this.registry) {
      throw new Error(`Cannot resolve xmlId "${xmlId}": CraftEnv lacks EntityManager/registry.`);
    }
    const irModelDataSchema = this.registry.getSystemSchemas().irModelData;
    if (!irModelDataSchema) {
      throw new Error('irModelData schema is not configured on CraftModelRegistry.');
    }
    const parts = xmlId.split('.');
    const where =
      parts.length >= 2
        ? { module: parts[0], name: parts.slice(1).join('.') }
        : { name: xmlId };
    const row = (await this.em.findOne(irModelDataSchema, where)) as
      | { model?: string; resId?: string }
      | null;
    if (!row || !row.model || !row.resId) return null;
    return this.model(row.model).browse(row.resId);
  }

  toDto(): CraftEnvDto {
    return {
      uid: this.uid,
      userLogin: this.userLogin,
      userName: this.userName,
      companyId: this.companyId,
      allowedCompanyIds: [...this.allowedCompanyIds],
      groupXmlIds: [...this.groupXmlIds],
      su: this.su,
    };
  }
}
