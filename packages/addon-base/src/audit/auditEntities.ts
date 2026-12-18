import { EntitySchema } from '@mikro-orm/core';
import type { FieldMetadata } from '@craft/contract';
import { formatAuditScalar, isSensitiveFieldName } from '../security/passwordHash';

export interface IrAuditLogRecord {
  id: string;
  timestamp: string;
  model: string;
  resId: string;
  recordName: string;
  method: 'create' | 'write' | 'unlink' | 'archive' | 'action';
  userId: string;
  userName: string;
  companyId: string;
  createdAt: number;
}

export const IrAuditLogSchema = new EntitySchema<IrAuditLogRecord>({
  name: 'IrAuditLog',
  tableName: 'ir_audit_log',
  properties: {
    id: { type: 'string', primary: true },
    timestamp: { type: 'string' },
    model: { type: 'string' },
    resId: { type: 'string' },
    recordName: { type: 'string' },
    method: { type: 'string' },
    userId: { type: 'string' },
    userName: { type: 'string' },
    companyId: { type: 'string' },
    createdAt: { type: 'number' },
  },
});

export interface IrAuditLogLineRecord {
  id: string;
  logId: string;
  fieldName: string;
  fieldLabel: string;
  fieldType: string;
  oldValue: string;
  newValue: string;
}

export const IrAuditLogLineSchema = new EntitySchema<IrAuditLogLineRecord>({
  name: 'IrAuditLogLine',
  tableName: 'ir_audit_log_line',
  properties: {
    id: { type: 'string', primary: true },
    logId: { type: 'string' },
    fieldName: { type: 'string' },
    fieldLabel: { type: 'string' },
    fieldType: { type: 'string' },
    oldValue: { type: 'string' },
    newValue: { type: 'string' },
  },
});

export interface ComputedFieldDiff {
  fieldName: string;
  fieldLabel: string;
  fieldType: string;
  oldValue: string;
  newValue: string;
  tracked: boolean;
}

/**
 * Computes field-level oldValue -> newValue diffs on create/write/unlink/archive.
 * Sensitive fields (passwords/tokens/secrets) are always redacted.
 */
export function computeFieldDiffs(
  fields: FieldMetadata[],
  before: Record<string, unknown> | null,
  after: Record<string, unknown> | null,
): ComputedFieldDiff[] {
  const diffs: ComputedFieldDiff[] = [];

  for (const field of fields) {
    if (field.type === 'one2many') continue;

    const prevRaw = before ? before[field.name] : undefined;
    const nextRaw = after ? after[field.name] : undefined;
    const oldValue = formatAuditScalar(field.name, prevRaw);
    const newValue = formatAuditScalar(field.name, nextRaw);

    if (before === null && newValue === '') continue;
    if (after === null && oldValue === '') continue;
    if (oldValue === newValue) continue;

    diffs.push({
      fieldName: field.name,
      fieldLabel: field.label,
      fieldType: field.type,
      oldValue: isSensitiveFieldName(field.name) ? '[REDACTED]' : oldValue,
      newValue: isSensitiveFieldName(field.name) ? '[REDACTED]' : newValue,
      tracked: Boolean(field.tracking),
    });
  }

  return diffs;
}
