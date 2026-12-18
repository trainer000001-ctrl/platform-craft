import { FieldMetadata } from './types';

export interface ValidationOutcome {
  valid: boolean;
  sanitized: Record<string, unknown>;
  errors: Record<string, string>;
}

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

/**
 * Validates and sanitizes an incoming record payload strictly against declarative
 * FieldMetadata definitions. Strips unknown keys, blocks prototype keys, and caps string lengths.
 */
export function validateRecordPayload(
  fields: FieldMetadata[],
  rawInput: Record<string, unknown>,
  options: { partial?: boolean } = {},
): ValidationOutcome {
  const sanitized: Record<string, unknown> = {};
  const errors: Record<string, string> = {};

  for (const field of fields) {
    if (field.readOnly || FORBIDDEN_KEYS.has(field.name)) continue;
    if (field.type === 'one2many') continue;

    const hasOwn = Object.prototype.hasOwnProperty.call(rawInput, field.name);
    if (options.partial && !hasOwn) {
      continue;
    }

    const raw = hasOwn ? rawInput[field.name] : undefined;

    if (field.type === 'many2many') {
      let arrRaw: unknown[] = [];
      if (Array.isArray(raw)) {
        arrRaw = raw;
      } else if (typeof raw === 'string' && raw.trim()) {
        const trimmed = raw.trim();
        if (trimmed.startsWith('[')) {
          try {
            const parsed = JSON.parse(trimmed);
            arrRaw = Array.isArray(parsed) ? parsed : [];
          } catch {
            arrRaw = [];
          }
        } else {
          arrRaw = trimmed.split(',').map((s) => s.trim());
        }
      }
      const cleaned = Array.from(
        new Set(
          arrRaw
            .map((v) => String(v ?? '').replace(CONTROL_CHARS_RE, '').trim())
            .filter(Boolean)
            .slice(0, 24),
        ),
      );
      if (field.required && cleaned.length === 0) {
        errors[field.name] = `${field.label} requires at least one selection.`;
        continue;
      }
      if (cleaned.some((item) => item.length > 80)) {
        errors[field.name] = `${field.label} tags must be at most 80 characters each.`;
        continue;
      }
      if (field.options && field.options.length > 0) {
        const allowed = new Set(field.options.map((o) => o.value));
        const invalid = cleaned.find((item) => !allowed.has(item));
        if (invalid) {
          errors[field.name] = `${field.label} contains invalid selection: ${invalid}.`;
          continue;
        }
      }
      sanitized[field.name] = cleaned;
      continue;
    }

    const hasValue = raw !== undefined && raw !== null && raw !== '';

    if (!hasValue) {
      if (!options.partial && field.defaultValue !== undefined) {
        sanitized[field.name] = field.defaultValue;
        continue;
      }
      if (field.required) {
        errors[field.name] = `${field.label} is required.`;
      }
      continue;
    }

    if (field.type === 'boolean') {
      if (typeof raw === 'boolean') {
        sanitized[field.name] = raw;
      } else if (raw === 'true' || raw === '1' || raw === 1) {
        sanitized[field.name] = true;
      } else if (raw === 'false' || raw === '0' || raw === 0) {
        sanitized[field.name] = false;
      } else {
        errors[field.name] = `${field.label} must be true or false.`;
      }
      continue;
    }

    if (
      field.type === 'number' ||
      field.type === 'currency' ||
      field.type === 'monetary' ||
      field.type === 'percentage'
    ) {
      const parsed = typeof raw === 'number' ? raw : Number(raw);
      if (Number.isNaN(parsed) || !Number.isFinite(parsed)) {
        errors[field.name] = `${field.label} must be a valid number.`;
        continue;
      }
      if (field.type === 'percentage' && (parsed < 0 || parsed > 100)) {
        errors[field.name] = `${field.label} must be between 0 and 100.`;
        continue;
      }
      sanitized[field.name] = parsed;
      continue;
    }

    if (field.type === 'json') {
      if (typeof raw === 'string') {
        try {
          JSON.parse(raw);
          sanitized[field.name] = raw;
        } catch {
          errors[field.name] = `${field.label} must be valid JSON.`;
        }
      } else {
        sanitized[field.name] = JSON.stringify(raw);
      }
      continue;
    }

    const strVal = String(raw).replace(CONTROL_CHARS_RE, '').trim();
    if (field.required && strVal.length === 0) {
      errors[field.name] = `${field.label} is required.`;
      continue;
    }

    const limit =
      field.maxLength ??
      (field.type === 'textarea' || field.type === 'html' ? 4000 : 200);
    if (strVal.length > limit) {
      errors[field.name] = `${field.label} must be at most ${limit} characters.`;
      continue;
    }

    if (
      (field.type === 'select' || field.type === 'status') &&
      field.options &&
      field.options.length > 0
    ) {
      const allowed = field.options.map((o) => o.value);
      if (!allowed.includes(strVal)) {
        errors[field.name] = `${field.label} must be one of: ${allowed.join(', ')}.`;
        continue;
      }
    }

    sanitized[field.name] = strVal;
  }

  return {
    valid: Object.keys(errors).length === 0,
    sanitized,
    errors,
  };
}
