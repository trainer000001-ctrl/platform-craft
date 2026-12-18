import { EntitySchema } from '@mikro-orm/core';

export interface MailMessageRecord {
  id: string;
  model: string;
  resId: string;
  authorId: string;
  authorName: string;
  messageType: 'comment' | 'notification' | 'tracking';
  subtype: string;
  body: string;
  companyId: string;
  createdAt: string;
  createdAtMs: number;
}

export const MailMessageSchema = new EntitySchema<MailMessageRecord>({
  name: 'MailMessage',
  tableName: 'mail_message',
  properties: {
    id: { type: 'string', primary: true },
    model: { type: 'string' },
    resId: { type: 'string' },
    authorId: { type: 'string' },
    authorName: { type: 'string' },
    messageType: { type: 'string' },
    subtype: { type: 'string' },
    body: { type: 'string' },
    companyId: { type: 'string' },
    createdAt: { type: 'string' },
    createdAtMs: { type: 'number' },
  },
});

export interface MailTrackingValueRecord {
  id: string;
  messageId: string;
  fieldName: string;
  fieldDesc: string;
  fieldType: string;
  oldValue: string;
  newValue: string;
}

export const MailTrackingValueSchema = new EntitySchema<MailTrackingValueRecord>({
  name: 'MailTrackingValue',
  tableName: 'mail_tracking_value',
  properties: {
    id: { type: 'string', primary: true },
    messageId: { type: 'string' },
    fieldName: { type: 'string' },
    fieldDesc: { type: 'string' },
    fieldType: { type: 'string' },
    oldValue: { type: 'string' },
    newValue: { type: 'string' },
  },
});

export interface MailActivityRecord {
  id: string;
  model: string;
  resId: string;
  activityType: string;
  summary: string;
  note: string;
  dueDate: string;
  assignedUserName: string;
  state: 'planned' | 'done';
  companyId: string;
  createdAt: string;
}

export const MailActivitySchema = new EntitySchema<MailActivityRecord>({
  name: 'MailActivity',
  tableName: 'mail_activity',
  properties: {
    id: { type: 'string', primary: true },
    model: { type: 'string' },
    resId: { type: 'string' },
    activityType: { type: 'string' },
    summary: { type: 'string' },
    note: { type: 'string' },
    dueDate: { type: 'string' },
    assignedUserName: { type: 'string' },
    state: { type: 'string' },
    companyId: { type: 'string' },
    createdAt: { type: 'string' },
  },
});
