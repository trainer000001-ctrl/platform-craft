import crypto from 'node:crypto';
import type { EntityManager } from '@mikro-orm/core';
import type {
  FieldAuditLogDto,
  MailMessageDto,
  MailTrackingValueDto,
} from '@craft/contract';
import {
  applyMany2manyPersistence,
  computeFieldDiffs,
  CraftEnv,
  CraftModelRegistry,
  extractRecordName,
  formatSequenceNumber,
  hydrateMany2manyFields,
  type AddonModule,
  type RegisteredModelBinding,
} from '@craft/orm-engine';
import {
  IrAuditLogLineRecord,
  IrAuditLogLineSchema,
  IrAuditLogRecord,
  IrAuditLogSchema,
  IrModelDataSchema,
  IrModelFieldSchema,
  IrModelSchema,
  IrModuleSchema,
  IrSequenceSchema,
  MailMessageRecord,
  MailMessageSchema,
  MailTrackingValueRecord,
  MailTrackingValueSchema,
} from '@craft/addon-base';

export {
  applyMany2manyPersistence,
  extractRecordName,
  hydrateMany2manyFields,
};

export async function syncIrCatalog(
  em: EntityManager,
  orderedAddons: AddonModule[],
  registry: CraftModelRegistry,
): Promise<void> {
  const nowIso = new Date().toISOString();

  for (const addon of orderedAddons) {
    const modId = `mod-${addon.manifest.name}`;
    const extSummaries = registry
      .listValues()
      .flatMap((b) =>
        b.extensions
          .filter((ext) => ext.addonName === addon.manifest.name)
          .map((ext) => ({ baseModel: b.metadata.model, addedFields: ext.addedFields })),
      );

    const existingMod = await em.findOne(IrModuleSchema, { id: modId });
    if (existingMod) {
      existingMod.version = addon.manifest.version;
      existingMod.displayName = addon.manifest.displayName;
      existingMod.dependsJson = JSON.stringify(addon.manifest.depends);
      existingMod.modelsJson = JSON.stringify(addon.manifest.models);
      existingMod.extensionsJson = JSON.stringify(extSummaries);
      existingMod.writeDate = nowIso;
    } else {
      em.persist(
        em.create(IrModuleSchema, {
          id: modId,
          name: addon.manifest.name,
          displayName: addon.manifest.displayName,
          version: addon.manifest.version,
          category: addon.manifest.category,
          state: 'installed',
          dependsJson: JSON.stringify(addon.manifest.depends),
          modelsJson: JSON.stringify(addon.manifest.models),
          extensionsJson: JSON.stringify(extSummaries),
          companyId: 'rocksoul-dx',
          active: true,
          createDate: nowIso,
          writeDate: nowIso,
        }),
      );
    }
  }

  for (const [modelName, binding] of registry.entries()) {
    const modelId = `irm-${modelName.replace(/\./g, '_')}`;
    const existingModel = await em.findOne(IrModelSchema, { id: modelId });
    if (existingModel) {
      existingModel.name = binding.metadata.title;
      existingModel.fieldCount = binding.metadata.fields.length;
      existingModel.inheritsFromJson = JSON.stringify(binding.metadata.inherit ?? [modelName]);
      existingModel.hasThread = Boolean(binding.metadata.hasThread);
    } else {
      em.persist(
        em.create(IrModelSchema, {
          id: modelId,
          model: modelName,
          name: binding.metadata.title,
          addonName: binding.addonName,
          archetype: binding.metadata.archetype ?? 'model',
          inheritsFromJson: JSON.stringify(binding.metadata.inherit ?? [modelName]),
          fieldCount: binding.metadata.fields.length,
          hasThread: Boolean(binding.metadata.hasThread),
          companyId: 'rocksoul-dx',
          active: true,
        }),
      );
    }

    for (const f of binding.metadata.fields) {
      const fid = `irf-${modelName.replace(/\./g, '_')}-${f.name}`;
      const existingField = await em.findOne(IrModelFieldSchema, { id: fid });
      if (existingField) {
        existingField.fieldDescription = f.label;
        existingField.ttype = f.type;
        existingField.relation = f.relation;
        existingField.required = Boolean(f.required);
        existingField.readonly = Boolean(f.readOnly);
        existingField.tracking = Boolean(f.tracking);
        existingField.compute = f.compute;
        existingField.addedByAddon = f.addedByAddon ?? binding.addonName;
      } else {
        em.persist(
          em.create(IrModelFieldSchema, {
            id: fid,
            model: modelName,
            name: f.name,
            fieldDescription: f.label,
            ttype: f.type,
            relation: f.relation,
            required: Boolean(f.required),
            readonly: Boolean(f.readOnly),
            tracking: Boolean(f.tracking),
            compute: f.compute,
            addedByAddon: f.addedByAddon ?? binding.addonName,
          }),
        );
      }
    }

    const xmlDataId = `irmd-${binding.addonName}-${modelName.replace(/\./g, '_')}`;
    if (!(await em.findOne(IrModelDataSchema, { id: xmlDataId }))) {
      em.persist(
        em.create(IrModelDataSchema, {
          id: xmlDataId,
          module: binding.addonName,
          name: `model_${modelName.replace(/\./g, '_')}`,
          model: 'ir.model',
          resId: modelId,
          noupdate: true,
        }),
      );
    }
  }

  await em.flush();
}

export async function nextSequenceNumber(
  em: EntityManager,
  code: string,
  companyId: string,
): Promise<string> {
  const seq =
    (await em.findOne(IrSequenceSchema, { code, companyId, active: true })) ??
    (await em.findOne(IrSequenceSchema, { code, active: true }));
  if (!seq) {
    return `SEQ-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
  }
  const currentNum = seq.numberNext;
  seq.numberNext = currentNum + Math.max(1, seq.numberIncrement);
  await em.flush();
  return formatSequenceNumber(seq, currentNum);
}

export async function recordFieldAuditAndChatter(
  em: EntityManager,
  input: {
    env: CraftEnv;
    binding: RegisteredModelBinding;
    resId: string;
    recordName: string;
    method: 'create' | 'write' | 'unlink' | 'archive' | 'action';
    before: Record<string, unknown> | null;
    after: Record<string, unknown> | null;
    subtype?: string;
    note?: string;
  },
): Promise<void> {
  const hydratedBefore = input.before
    ? hydrateMany2manyFields(input.binding.metadata.fields, input.before)
    : null;
  const hydratedAfter = input.after
    ? hydrateMany2manyFields(input.binding.metadata.fields, input.after)
    : null;
  const diffs = computeFieldDiffs(
    input.binding.metadata.fields,
    hydratedBefore,
    hydratedAfter,
  );
  const now = Date.now();
  const timestamp = new Date(now).toISOString();

  if (diffs.length > 0 || input.method === 'unlink' || input.method === 'archive' || input.method === 'action') {
    const logId = `flog-${crypto.randomUUID().slice(0, 8)}`;
    const auditLog: IrAuditLogRecord = {
      id: logId,
      timestamp,
      model: input.binding.metadata.model,
      resId: input.resId,
      recordName: input.recordName,
      method: input.method,
      userId: input.env.uid,
      userName: input.env.userName,
      companyId: input.env.companyId,
      createdAt: now,
    };
    em.persist(em.create(IrAuditLogSchema, auditLog));

    for (const d of diffs) {
      const line: IrAuditLogLineRecord = {
        id: `fline-${crypto.randomUUID().slice(0, 8)}`,
        logId,
        fieldName: d.fieldName,
        fieldLabel: d.fieldLabel,
        fieldType: d.fieldType,
        oldValue: d.oldValue,
        newValue: d.newValue,
      };
      em.persist(em.create(IrAuditLogLineSchema, line));
    }
  }

  const trackedDiffs = diffs.filter((d) => d.tracked);
  if (
    input.binding.metadata.hasThread &&
    (trackedDiffs.length > 0 || input.note || input.method === 'create' || input.method === 'archive')
  ) {
    const msgId = `msg-${crypto.randomUUID().slice(0, 8)}`;
    const body =
      input.note ??
      (input.method === 'create'
        ? `${input.binding.metadata.singularTitle} ${input.recordName} created.`
        : input.method === 'archive'
        ? `${input.binding.metadata.singularTitle} ${input.recordName} archived.`
        : `Updated ${trackedDiffs.map((t) => t.fieldLabel).join(', ')}.`);

    const msg: MailMessageRecord = {
      id: msgId,
      model: input.binding.metadata.model,
      resId: input.resId,
      authorId: input.env.uid,
      authorName: input.env.userName,
      messageType: 'tracking',
      subtype: input.subtype ?? `${input.method.toUpperCase()}`,
      body,
      companyId: input.env.companyId,
      createdAt: timestamp,
      createdAtMs: now,
    };
    em.persist(em.create(MailMessageSchema, msg));

    for (const td of trackedDiffs) {
      const trk: MailTrackingValueRecord = {
        id: `trk-${crypto.randomUUID().slice(0, 8)}`,
        messageId: msgId,
        fieldName: td.fieldName,
        fieldDesc: td.fieldLabel,
        fieldType: td.fieldType,
        oldValue: td.oldValue,
        newValue: td.newValue,
      };
      em.persist(em.create(MailTrackingValueSchema, trk));
    }
  }

  await em.flush();
}

export async function hydrateChatterMessages(
  em: EntityManager,
  model: string,
  resId: string,
): Promise<MailMessageDto[]> {
  const messages = await em.find(
    MailMessageSchema,
    { model, resId },
    { orderBy: { createdAtMs: 'DESC' } },
  );
  if (messages.length === 0) return [];
  const trackings = await em.find(MailTrackingValueSchema, {
    messageId: { $in: messages.map((m) => m.id) },
  });
  const byMsg = new Map<string, MailTrackingValueDto[]>();
  for (const t of trackings) {
    const arr = byMsg.get(t.messageId) ?? [];
    arr.push({
      id: t.id,
      fieldName: t.fieldName,
      fieldDesc: t.fieldDesc,
      fieldType: t.fieldType,
      oldValue: t.oldValue,
      newValue: t.newValue,
    });
    byMsg.set(t.messageId, arr);
  }
  return messages.map((m) => ({
    id: m.id,
    model: m.model,
    resId: m.resId,
    authorId: m.authorId,
    authorName: m.authorName,
    messageType: m.messageType,
    subtype: m.subtype,
    body: m.body,
    createdAt: m.createdAt,
    trackingValues: byMsg.get(m.id) ?? [],
  }));
}

function escapeCsvCell(raw: unknown): string {
  const str = String(raw ?? '');
  const formulaSafe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  const escaped = formulaSafe.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function serializeFieldAuditsCsv(rows: FieldAuditLogDto[]): string {
  const header = [
    'logId',
    'timestamp',
    'companyId',
    'userName',
    'model',
    'resId',
    'recordName',
    'method',
    'fieldName',
    'fieldLabel',
    'oldValue',
    'newValue',
  ];
  const lines = [header.join(',')];
  for (const log of rows) {
    if (log.lines.length === 0) {
      lines.push(
        [
          log.id,
          log.timestamp,
          log.companyId,
          log.userName,
          log.model,
          log.resId,
          log.recordName,
          log.method,
          '',
          '',
          '',
          '',
        ]
          .map(escapeCsvCell)
          .join(','),
      );
      continue;
    }
    for (const line of log.lines) {
      lines.push(
        [
          log.id,
          log.timestamp,
          log.companyId,
          log.userName,
          log.model,
          log.resId,
          log.recordName,
          log.method,
          line.fieldName,
          line.fieldLabel,
          line.oldValue,
          line.newValue,
        ]
          .map(escapeCsvCell)
          .join(','),
      );
    }
  }
  return lines.join('\n');
}
