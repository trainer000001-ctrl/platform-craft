import type { FieldMetadata, ModelMetadata } from '@craft/contract';

const SENSITIVE_FIELD_RE = /(password|secret|token|hash|apikey|api_key|credential)/i;

export function isSensitiveFieldName(fieldName: string): boolean {
  return SENSITIVE_FIELD_RE.test(fieldName);
}

export function formatAuditScalar(fieldName: string, value: unknown): string {
  if (isSensitiveFieldName(fieldName)) return '[REDACTED]';
  if (value === undefined || value === null || value === '') return '';
  if (Array.isArray(value)) {
    return value.length === 0 ? '' : value.map(String).join(', ');
  }
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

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

export function hydrateMany2manyFields(
  fields: FieldMetadata[],
  record: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...record };
  for (const field of fields) {
    if (field.type !== 'many2many') continue;
    const direct = out[field.name];
    if (Array.isArray(direct)) {
      out[field.name] = direct.map(String);
      continue;
    }
    const jsonKey = `${field.name}Json`;
    const rawJson = out[jsonKey];
    if (typeof rawJson === 'string' && rawJson.trim()) {
      try {
        const parsed = JSON.parse(rawJson);
        out[field.name] = Array.isArray(parsed) ? parsed.map(String) : [];
      } catch {
        out[field.name] = [];
      }
    } else {
      out[field.name] = [];
    }
  }
  return out;
}

export function applyMany2manyPersistence(
  fields: FieldMetadata[],
  values: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...values };
  for (const field of fields) {
    if (field.type !== 'many2many') continue;
    if (!Object.prototype.hasOwnProperty.call(out, field.name)) continue;
    const arr = Array.isArray(out[field.name])
      ? (out[field.name] as unknown[]).map(String)
      : [];
    out[`${field.name}Json`] = JSON.stringify(arr);
    out[field.name] = arr;
  }
  return out;
}

export function extractRecordName(
  metadata: ModelMetadata,
  record: Record<string, unknown>,
): string {
  return String(
    record.code ??
      record.title ??
      record.name ??
      record.repo ??
      record.login ??
      record.id ??
      metadata.singularTitle,
  );
}

export function formatSequenceNumber(
  seq: { prefix: string; suffix: string; padding: number },
  num: number,
): string {
  const padded = String(num).padStart(Math.max(1, seq.padding), '0');
  return `${seq.prefix}${padded}${seq.suffix}`;
}
