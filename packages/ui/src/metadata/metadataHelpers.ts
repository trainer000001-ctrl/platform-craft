import type { FieldMetadata, RelationOptionDto } from '@craft/contract';

export function formatFieldValue(field: FieldMetadata, value: unknown): string {
  if (value === undefined || value === null || value === '') return '—';
  if (field.type === 'currency' || field.type === 'monetary') {
    const num = Number(value);
    return Number.isFinite(num)
      ? `$${num.toLocaleString('en-US')}`
      : String(value);
  }
  if (field.type === 'percentage') {
    return `${value}%`;
  }
  if (field.type === 'boolean') {
    return value ? 'Yes' : 'No';
  }
  return String(value);
}

export function isNumericFieldType(type: FieldMetadata['type']): boolean {
  return (
    type === 'number' ||
    type === 'currency' ||
    type === 'monetary' ||
    type === 'percentage'
  );
}

export function getStatusToneClass(val: string): string {
  const lower = val.toLowerCase();
  if (
    lower.includes('attention') ||
    lower.includes('pending') ||
    lower.includes('paused') ||
    lower.includes('draft')
  ) {
    return 'text-[var(--craft-accent-warning)]';
  }
  if (
    lower.includes('running') ||
    lower.includes('working') ||
    lower.includes('busy')
  ) {
    return 'text-[var(--craft-accent-primary)]';
  }
  return 'text-[var(--craft-accent-positive)]';
}

export function resolveFieldOptionLabel(
  metadata: { fields: FieldMetadata[] },
  relations: Record<string, RelationOptionDto[]>,
  relationLabelMap: Record<string, Record<string, string>>,
  fieldName: string,
  rawVal: unknown,
): string {
  if (rawVal === undefined || rawVal === null || rawVal === '') return '—';
  const key = String(rawVal);
  const fromMap = relationLabelMap[fieldName]?.[key];
  if (fromMap) return fromMap;
  const fromRelations = (relations[fieldName] ?? []).find(
    (o) => o.id === key,
  )?.label;
  if (fromRelations) return fromRelations;
  const fieldMeta = metadata.fields.find((f) => f.name === fieldName);
  const fromSelect = fieldMeta?.options?.find((o) => o.value === key)?.label;
  return fromSelect ?? key;
}
