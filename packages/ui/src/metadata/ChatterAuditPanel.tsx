import React, { useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  History,
  MessageSquarePlus,
  Send,
} from 'lucide-react';
import type { RecordChatterDto } from '@craft/contract';
import { computeDueDate } from './fieldExprEvaluator';

export interface ChatterAuditPanelProps {
  chatter: RecordChatterDto | null;
  hasThread?: boolean;
  onPostMessage: (body: string) => Promise<void>;
  onScheduleActivity: (input: {
    activityType: string;
    summary: string;
    dueDate: string;
    note?: string;
  }) => Promise<void>;
}

export const ChatterAuditPanel: React.FC<ChatterAuditPanelProps> = ({
  chatter,
  hasThread = true,
  onPostMessage,
  onScheduleActivity,
}) => {
  const [noteBody, setNoteBody] = useState('');
  const [posting, setPosting] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [activitySummary, setActivitySummary] = useState('');
  const [activityDueDate, setActivityDueDate] = useState(() =>
    computeDueDate(3),
  );
  const [scheduling, setScheduling] = useState(false);
  const [tab, setTab] = useState<'all' | 'diffs'>('all');

  if (!hasThread) return null;

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteBody.trim()) return;
    setPosting(true);
    try {
      await onPostMessage(noteBody.trim());
      setNoteBody('');
    } finally {
      setPosting(false);
    }
  };

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activitySummary.trim()) return;
    setScheduling(true);
    try {
      await onScheduleActivity({
        activityType: 'Follow-Up',
        summary: activitySummary.trim(),
        dueDate: activityDueDate,
      });
      setActivitySummary('');
      setActivityOpen(false);
    } finally {
      setScheduling(false);
    }
  };

  const messages = chatter?.messages ?? [];
  const activities = chatter?.activities ?? [];
  const fieldAudits = chatter?.fieldAudits ?? [];

  return (
    <aside
      aria-label="Record Chatter and Audit Timeline"
      className="rounded-lg border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)] flex flex-col min-h-[380px]"
    >
      {/* Header & Tabs */}
      <div className="px-3.5 py-2.5 border-b border-[color:var(--craft-border-subtle)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <History className="w-3.5 h-3.5 text-[var(--craft-accent-telemetry)]" />
          <span className="font-[var(--craft-font-display)] font-bold text-xs uppercase tracking-wider text-[var(--craft-text-primary)]">
            Chatter &amp; Audit
          </span>
        </div>
        <div
          role="tablist"
          aria-label="Chatter stream view"
          className="inline-flex rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)] p-0.5 text-[10.5px]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'all'}
            onClick={() => setTab('all')}
            className={`px-2 py-0.5 rounded font-semibold transition-colors ${
              tab === 'all'
                ? 'bg-[var(--craft-accent-primary)] text-[var(--craft-text-inverse)]'
                : 'text-[var(--craft-text-secondary)] hover:text-[var(--craft-text-primary)]'
            }`}
          >
            Thread ({messages.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'diffs'}
            onClick={() => setTab('diffs')}
            className={`px-2 py-0.5 rounded font-semibold transition-colors ${
              tab === 'diffs'
                ? 'bg-[var(--craft-accent-telemetry)] text-[var(--craft-text-inverse)]'
                : 'text-[var(--craft-text-secondary)] hover:text-[var(--craft-text-primary)]'
            }`}
          >
            Field Diffs ({fieldAudits.length})
          </button>
        </div>
      </div>

      {/* Composer */}
      <div className="p-3 border-b border-[color:var(--craft-border-subtle)] space-y-2">
        <form onSubmit={handlePost} className="space-y-2">
          <textarea
            rows={2}
            value={noteBody}
            onChange={(e) => setNoteBody(e.target.value)}
            placeholder="Log an internal Chatter note or decision rationale..."
            aria-label="Chatter internal note"
            className="w-full px-2.5 py-1.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)] placeholder:text-[var(--craft-text-muted)] focus:outline-none focus:border-[color:var(--craft-accent-telemetry)] resize-none"
          />
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setActivityOpen((v) => !v)}
              aria-expanded={activityOpen}
              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[color:var(--craft-border-default)] text-[11px] text-[var(--craft-text-secondary)] hover:text-[var(--craft-text-primary)] hover:border-[color:var(--craft-accent-telemetry)]/60 transition-colors"
            >
              <CalendarClock className="w-3 h-3 text-[var(--craft-accent-warning)]" />
              <span>Schedule Activity</span>
            </button>
            <button
              type="submit"
              disabled={posting || !noteBody.trim()}
              className="inline-flex items-center gap-1 px-2.5 py-1 chamfer-sm bg-[var(--craft-accent-primary)] hover:bg-[var(--craft-accent-primary-hover)] disabled:opacity-50 text-[var(--craft-text-inverse)] text-[11px] font-bold"
            >
              <Send className="w-3 h-3" />
              <span>{posting ? 'Posting...' : 'Log Note'}</span>
            </button>
          </div>
        </form>

        {activityOpen && (
          <form
            onSubmit={handleSchedule}
            className="p-2.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-accent-warning)]/40 space-y-2"
          >
            <input
              type="text"
              value={activitySummary}
              onChange={(e) => setActivitySummary(e.target.value)}
              placeholder="Activity summary (e.g. Confirm wire transfer)"
              aria-label="Activity summary"
              className="w-full px-2.5 py-1 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)]"
            />
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={activityDueDate}
                onChange={(e) => setActivityDueDate(e.target.value)}
                aria-label="Activity due date"
                className="flex-1 px-2 py-1 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)]"
              />
              <button
                type="submit"
                disabled={scheduling || !activitySummary.trim()}
                className="px-2.5 py-1 rounded bg-[var(--craft-accent-warning)] text-[var(--craft-text-inverse)] text-[11px] font-bold disabled:opacity-50"
              >
                {scheduling ? 'Saving...' : 'Schedule'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Planned Activities Strip */}
      {activities.length > 0 && (
        <div className="px-3 py-2 border-b border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-elevated)] space-y-1.5">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--craft-accent-warning)]">
            Planned Activities ({activities.length})
          </div>
          {activities.map((act) => (
            <div
              key={act.id}
              className="flex items-start justify-between gap-2 text-[11px] p-2 rounded bg-[var(--craft-surface-base)] border border-[color:var(--craft-border-subtle)]"
            >
              <div className="min-w-0">
                <div className="font-semibold text-[var(--craft-text-primary)] truncate">
                  {act.summary}
                </div>
                <div className="text-[10px] text-[var(--craft-text-muted)] font-mono">
                  Due {act.dueDate} · {act.assignedUserName}
                </div>
              </div>
              <CheckCircle2 className="w-3.5 h-3.5 text-[var(--craft-accent-warning)] shrink-0 mt-0.5" />
            </div>
          ))}
        </div>
      )}

      {/* Timeline Stream */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5 max-h-[540px]">
        {tab === 'diffs' ? (
          fieldAudits.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--craft-text-muted)]">
              No field change diffs logged on this record yet.
            </div>
          ) : (
            fieldAudits.map((log) => (
              <div
                key={log.id}
                className="p-2.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)] space-y-1.5"
              >
                <div className="flex items-center justify-between text-[10px] font-mono text-[var(--craft-text-muted)]">
                  <span className="text-[var(--craft-accent-telemetry)] uppercase">
                    {log.method}
                  </span>
                  <span>{log.userName}</span>
                </div>
                <div className="space-y-1">
                  {log.lines.map((line) => (
                    <div
                      key={line.id}
                      className="flex flex-wrap items-center gap-1.5 text-[11px]"
                    >
                      <span className="font-semibold text-[var(--craft-text-secondary)]">
                        {line.fieldLabel}:
                      </span>
                      <span className="font-mono text-[var(--craft-accent-critical)] line-through">
                        {line.oldValue || '∅'}
                      </span>
                      <ArrowRight className="w-3 h-3 text-[var(--craft-text-muted)]" />
                      <span className="font-mono text-[var(--craft-accent-primary)]">
                        {line.newValue || '∅'}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="text-[10px] font-mono text-[var(--craft-text-muted)]">
                  {new Date(log.timestamp).toLocaleString()}
                </div>
              </div>
            ))
          )
        ) : messages.length === 0 ? (
          <div className="py-8 text-center text-xs text-[var(--craft-text-muted)] space-y-1">
            <MessageSquarePlus className="w-5 h-5 mx-auto text-[var(--craft-text-muted)]" />
            <div>Save record or post a note to start audit Chatter.</div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className="p-2.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)] space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2 text-[10.5px]">
                <span className="font-semibold text-[var(--craft-text-primary)]">
                  {msg.authorName}
                </span>
                <span className="font-mono text-[10px] text-[var(--craft-text-muted)]">
                  {msg.subtype} · {new Date(msg.createdAt).toLocaleTimeString()}
                </span>
              </div>
              <p className="text-xs text-[var(--craft-text-secondary)] leading-relaxed">
                {msg.body}
              </p>
              {msg.trackingValues.length > 0 && (
                <div className="pt-1.5 border-t border-[color:var(--craft-border-subtle)] space-y-1">
                  {msg.trackingValues.map((tv) => (
                    <div
                      key={tv.id}
                      className="flex flex-wrap items-center gap-1.5 text-[11px]"
                    >
                      <span className="text-[var(--craft-text-muted)]">
                        {tv.fieldDesc}:
                      </span>
                      <span className="font-mono text-[var(--craft-accent-critical)] line-through">
                        {tv.oldValue || '∅'}
                      </span>
                      <ArrowRight className="w-3 h-3 text-[var(--craft-text-muted)]" />
                      <span className="font-mono text-[var(--craft-accent-positive)] font-semibold">
                        {tv.newValue || '∅'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </aside>
  );
};
