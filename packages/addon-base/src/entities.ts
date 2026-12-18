import { EntitySchema } from '@mikro-orm/core';
import {
  DEFAULT_COMPANY_ID,
  MAGIC_PROPERTY_DEFS,
  type MagicAuditFields,
} from '@craft/orm-engine';

export interface OrganizationRecord {
  id: string;
  name: string;
  tagline: string;
  revenueBase: number;
  revenueGrowth: number;
  customersBase: number;
  customersGrowth: number;
  utilizationBase: number;
  utilizationGrowth: number;
  throughputBase: number;
  throughputGrowth: number;
}

export const OrganizationSchema = new EntitySchema<OrganizationRecord>({
  name: 'Organization',
  tableName: 'craft_organization',
  properties: {
    id: { type: 'string', primary: true },
    name: { type: 'string' },
    tagline: { type: 'string' },
    revenueBase: { type: 'number' },
    revenueGrowth: { type: 'number' },
    customersBase: { type: 'number' },
    customersGrowth: { type: 'number' },
    utilizationBase: { type: 'number' },
    utilizationGrowth: { type: 'number' },
    throughputBase: { type: 'number' },
    throughputGrowth: { type: 'number' },
  },
});

export interface WorkspaceRecord extends Partial<MagicAuditFields> {
  id: string;
  name: string;
  icon: 'company' | 'engineering' | 'product' | 'operations' | 'growth' | 'finance';
  memberCount: number;
  activeTasks: number;
}

export const WorkspaceSchema = new EntitySchema<WorkspaceRecord>({
  name: 'Workspace',
  tableName: 'craft_workspace',
  properties: {
    id: { type: 'string', primary: true },
    name: { type: 'string' },
    icon: { type: 'string' },
    memberCount: { type: 'number' },
    activeTasks: { type: 'number' },
    ...MAGIC_PROPERTY_DEFS,
  },
});

export interface ActivityEventRecord extends Partial<MagicAuditFields> {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  category: 'business' | 'agent' | 'system';
  accent: 'amber' | 'cyan' | 'magenta' | 'lime' | 'blue';
  iconType: 'workflow' | 'agent' | 'customer' | 'resource' | 'finance' | 'system';
  createdAt: number;
}

export const ActivityEventSchema = new EntitySchema<ActivityEventRecord>({
  name: 'ActivityEvent',
  tableName: 'craft_activity_event',
  properties: {
    id: { type: 'string', primary: true },
    title: { type: 'string' },
    detail: { type: 'string' },
    timestamp: { type: 'string' },
    category: { type: 'string' },
    accent: { type: 'string' },
    iconType: { type: 'string' },
    createdAt: { type: 'number' },
    ...MAGIC_PROPERTY_DEFS,
  },
});

export interface HealthSubsystemRecord extends Partial<MagicAuditFields> {
  id: string;
  name: string;
  status: 'healthy' | 'attention';
  detail: string;
  latencyMs: number;
  uptime: string;
  weight: number;
}

export interface NotificationRecord extends Partial<MagicAuditFields> {
  id: string;
  title: string;
  detail: string;
  time: string;
  read: boolean;
  severity: 'info' | 'warning' | 'success';
}

export const NotificationSchema = new EntitySchema<NotificationRecord>({
  name: 'Notification',
  tableName: 'craft_notification',
  properties: {
    id: { type: 'string', primary: true },
    title: { type: 'string' },
    detail: { type: 'string' },
    time: { type: 'string' },
    read: { type: 'boolean' },
    severity: { type: 'string' },
    ...MAGIC_PROPERTY_DEFS,
  },
});

export interface DecisionAuditRecord extends Partial<MagicAuditFields> {
  id: string;
  timestamp: string;
  actor: string;
  sourceType: 'agent' | 'workflow' | 'finance' | 'governance';
  domainId: string;
  actionTitle: string;
  citationsJson: string;
  ontologyNodesJson: string;
  matrixScore: number;
  grade: 'S' | 'A' | 'B' | 'C' | 'D';
  verdict: 'APPROVED' | 'REVIEW_REQUIRED' | 'BLOCKED';
  rationale: string;
  aiModel?: string;
  createdAt: number;
}

export const DecisionAuditSchema = new EntitySchema<DecisionAuditRecord>({
  name: 'DecisionAudit',
  tableName: 'craft_decision_audit',
  properties: {
    id: { type: 'string', primary: true },
    timestamp: { type: 'string' },
    actor: { type: 'string' },
    sourceType: { type: 'string' },
    domainId: { type: 'string' },
    actionTitle: { type: 'string' },
    citationsJson: { type: 'string' },
    ontologyNodesJson: { type: 'string' },
    matrixScore: { type: 'number' },
    grade: { type: 'string' },
    verdict: { type: 'string' },
    rationale: { type: 'string' },
    aiModel: { type: 'string', nullable: true },
    createdAt: { type: 'number' },
    ...MAGIC_PROPERTY_DEFS,
  },
});

export { DEFAULT_COMPANY_ID, MAGIC_PROPERTY_DEFS, type MagicAuditFields };
