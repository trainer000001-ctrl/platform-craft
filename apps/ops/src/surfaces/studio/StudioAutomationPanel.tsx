import React, { useState } from 'react';
import {
  Clock,
  Download,
  Edit2,
  Paperclip,
  Play,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import type { IrAttachmentDto, IrCronDto, IrSequenceDto } from '@craft/contract';
import { apiClient } from '../../lib/apiClient';

export interface StudioAutomationPanelProps {
  sequences: IrSequenceDto[];
  crons: IrCronDto[];
  attachments: IrAttachmentDto[];
  onSequencesChange: React.Dispatch<React.SetStateAction<IrSequenceDto[]>>;
  onCronsChange: React.Dispatch<React.SetStateAction<IrCronDto[]>>;
  onAttachmentsChange: React.Dispatch<React.SetStateAction<IrAttachmentDto[]>>;
  onRefreshAll: () => Promise<void>;
  onError: (message: string | null) => void;
}

export const StudioAutomationPanel: React.FC<StudioAutomationPanelProps> = ({
  sequences,
  crons,
  attachments,
  onSequencesChange,
  onCronsChange,
  onAttachmentsChange,
  onRefreshAll,
  onError,
}) => {
  const [editingSeqId, setEditingSeqId] = useState<string | null>(null);
  const [seqPrefix, setSeqPrefix] = useState('');
  const [seqPadding, setSeqPadding] = useState(4);
  const [seqNext, setSeqNext] = useState(1);
  const [savingSeq, setSavingSeq] = useState(false);

  const handleSaveSequence = async (seqId: string) => {
    setSavingSeq(true);
    onError(null);
    try {
      const updated = await apiClient.updateSequence(seqId, {
        prefix: seqPrefix,
        padding: Number(seqPadding),
        numberNext: Number(seqNext),
      });
      onSequencesChange((prev) =>
        prev.map((s) => (s.id === updated.id ? updated : s)),
      );
      setEditingSeqId(null);
    } catch (err) {
      onError(
        err instanceof Error
          ? err.message
          : 'Unable to update sequence counter.',
      );
    } finally {
      setSavingSeq(false);
    }
  };

  const handleRunCron = async (id: string) => {
    onError(null);
    try {
      const updated = await apiClient.runCronJob(id);
      onCronsChange((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    } catch (err) {
      onError(
        err instanceof Error ? err.message : 'Unable to execute scheduled cron.',
      );
    }
  };

  const handleDeleteAttachment = async (attId: string) => {
    onError(null);
    try {
      await apiClient.deleteAttachment(attId);
      onAttachmentsChange((prev) => prev.filter((a) => a.id !== attId));
    } catch (err) {
      onError(
        err instanceof Error ? err.message : 'Unable to delete attachment.',
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Sequences */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-2">
            <Clock
              className="w-4 h-4 text-[var(--craft-accent-primary)]"
              aria-hidden="true"
            />
            <h2 className="font-[var(--craft-font-display)] font-bold text-sm text-[var(--craft-text-primary)]">
              ir.sequence Numbering Counters ({sequences.length})
            </h2>
          </div>

          {sequences.map((seq) => {
            const isEditing = editingSeqId === seq.id;
            return (
              <div
                key={seq.id}
                className="p-3 rounded-lg bg-[var(--craft-surface-base)] border border-[color:var(--craft-border-subtle)] text-xs space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-[var(--craft-text-primary)]">
                      {seq.name}
                    </div>
                    <div className="font-mono text-[11px] text-[var(--craft-text-secondary)]">
                      {seq.code}
                    </div>
                  </div>
                  {!isEditing && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSeqId(seq.id);
                        setSeqPrefix(seq.prefix);
                        setSeqPadding(seq.padding);
                        setSeqNext(seq.numberNext);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-default)] text-[11px] text-[var(--craft-text-primary)] hover:border-[color:var(--craft-accent-telemetry)]"
                    >
                      <Edit2 className="w-3 h-3" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                  )}
                </div>

                {isEditing ? (
                  <div className="p-2.5 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-default)] space-y-2">
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label
                          htmlFor={`seq-prefix-${seq.id}`}
                          className="text-[10.5px] font-mono text-[var(--craft-text-secondary)] block mb-0.5"
                        >
                          Prefix
                        </label>
                        <input
                          id={`seq-prefix-${seq.id}`}
                          type="text"
                          value={seqPrefix}
                          onChange={(e) => setSeqPrefix(e.target.value)}
                          className="w-full px-2 py-1 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)] font-mono"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`seq-pad-${seq.id}`}
                          className="text-[10.5px] font-mono text-[var(--craft-text-secondary)] block mb-0.5"
                        >
                          Padding
                        </label>
                        <input
                          id={`seq-pad-${seq.id}`}
                          type="number"
                          min={1}
                          max={12}
                          value={seqPadding}
                          onChange={(e) => setSeqPadding(Number(e.target.value))}
                          className="w-full px-2 py-1 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)] font-mono tabular-nums"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`seq-next-${seq.id}`}
                          className="text-[10.5px] font-mono text-[var(--craft-text-secondary)] block mb-0.5"
                        >
                          Next #
                        </label>
                        <input
                          id={`seq-next-${seq.id}`}
                          type="number"
                          min={1}
                          value={seqNext}
                          onChange={(e) => setSeqNext(Number(e.target.value))}
                          className="w-full px-2 py-1 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)] font-mono tabular-nums"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingSeqId(null)}
                        className="px-2.5 py-1 rounded text-xs text-[var(--craft-text-secondary)]"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={savingSeq}
                        onClick={() => void handleSaveSequence(seq.id)}
                        className="px-3 py-1 chamfer-sm bg-[var(--craft-accent-primary)] text-[var(--craft-text-inverse)] text-xs font-bold"
                      >
                        {savingSeq ? 'Saving...' : 'Save'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between font-mono text-[11px] pt-1.5 border-t border-[color:var(--craft-border-subtle)]">
                    <span className="text-[var(--craft-text-secondary)]">
                      Prefix:{' '}
                      <span className="text-[var(--craft-text-primary)] font-bold">
                        {seq.prefix}
                      </span>{' '}
                      · Padding: {seq.padding}
                    </span>
                    <span className="text-[var(--craft-accent-primary)] font-bold tabular-nums">
                      Next #{seq.numberNext}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Crons */}
        <div className="space-y-2.5">
          <h2 className="font-[var(--craft-font-display)] font-bold text-sm text-[var(--craft-text-primary)]">
            ir.cron Scheduled Jobs ({crons.length})
          </h2>
          {crons.map((c) => (
            <div
              key={c.id}
              className="p-3 rounded-lg bg-[var(--craft-surface-base)] border border-[color:var(--craft-border-subtle)] flex items-center justify-between gap-3 text-xs"
            >
              <div className="min-w-0">
                <div className="font-semibold text-[var(--craft-text-primary)]">
                  {c.name}
                </div>
                <div className="font-mono text-[11px] text-[var(--craft-accent-telemetry)]">
                  {c.model}.{c.methodName}() · Every {c.intervalNumber}{' '}
                  {c.intervalType}
                </div>
                {c.lastStatus && (
                  <div className="text-[11px] text-[var(--craft-accent-positive)] mt-0.5">
                    {c.lastStatus}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => void handleRunCron(c.id)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[color:var(--craft-accent-primary)]/50 bg-[var(--craft-surface-elevated)] text-[var(--craft-accent-primary)] text-[11px] font-semibold shrink-0"
              >
                <Play className="w-3 h-3" aria-hidden="true" />
                <span>Run Now</span>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* ir.attachment Enterprise Drive */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-[var(--craft-font-display)] font-bold text-sm text-[var(--craft-text-primary)]">
              ir.attachment Enterprise Drive ({attachments.length})
            </h2>
            <p className="text-xs text-[var(--craft-text-secondary)]">
              Relational file storage indexed by target model and record ID
            </p>
          </div>
          <button
            type="button"
            onClick={() => void onRefreshAll()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)]"
          >
            <RefreshCw className="w-3 h-3" aria-hidden="true" />
            <span>Refresh</span>
          </button>
        </div>

        <div className="overflow-x-auto rounded-lg border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)]">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-elevated)] font-mono text-[11px] text-[var(--craft-text-secondary)]">
                <th scope="col" className="px-3.5 py-2.5">
                  File Name
                </th>
                <th scope="col" className="px-3.5 py-2.5">
                  Target Model
                </th>
                <th scope="col" className="px-3.5 py-2.5">
                  Record ID
                </th>
                <th scope="col" className="px-3.5 py-2.5 text-right">
                  File Size
                </th>
                <th scope="col" className="px-3.5 py-2.5">
                  Mime Type
                </th>
                <th scope="col" className="px-3.5 py-2.5 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[color:var(--craft-border-subtle)]">
              {attachments.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-[var(--craft-text-muted)] italic"
                  >
                    No enterprise attachments stored yet. Upload files from any Workbench record form.
                  </td>
                </tr>
              ) : (
                attachments.map((att) => (
                  <tr
                    key={att.id}
                    className="hover:bg-[var(--craft-surface-elevated)]/60"
                  >
                    <td className="px-3.5 py-2.5 font-medium text-[var(--craft-text-primary)]">
                      <div className="flex items-center gap-2">
                        <Paperclip
                          className="w-3.5 h-3.5 text-[var(--craft-accent-telemetry)] shrink-0"
                          aria-hidden="true"
                        />
                        <span className="truncate max-w-xs" title={att.name}>
                          {att.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-3.5 py-2.5 font-mono text-[11px] text-[var(--craft-accent-telemetry)]">
                      {att.resModel}
                    </td>
                    <td className="px-3.5 py-2.5 font-mono text-[11px] text-[var(--craft-text-secondary)]">
                      {att.resId}
                    </td>
                    <td className="px-3.5 py-2.5 font-mono tabular-nums text-right text-[var(--craft-text-primary)]">
                      {att.fileSize ? `${Math.round(att.fileSize / 1024)} KB` : '—'}
                    </td>
                    <td className="px-3.5 py-2.5 font-mono text-[11px] text-[var(--craft-text-secondary)]">
                      {att.mimetype}
                    </td>
                    <td className="px-3.5 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            void apiClient.downloadAttachment(att.id, att.name)
                          }
                          aria-label={`Download ${att.name}`}
                          className="p-1 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-default)] text-[var(--craft-text-secondary)] hover:text-[var(--craft-accent-telemetry)]"
                        >
                          <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteAttachment(att.id)}
                          aria-label={`Delete ${att.name}`}
                          className="p-1 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-default)] text-[var(--craft-text-muted)] hover:text-[var(--craft-accent-critical)]"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
