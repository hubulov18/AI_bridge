"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError } from "@/lib/api/client";
import { updateTask } from "@/lib/api/tasks";
import type { SegmentView } from "@/lib/contracts/transcripts";
import type { TaskView } from "@/lib/contracts/tasks";

type TaskListProps = {
  tasks: TaskView[];
  segments: SegmentView[];
};

type DraftState = {
  title: string;
  assignee: string;
  dueDateOrDueRaw: string;
  segmentId: string | null;
};

function buildDraft(task: TaskView): DraftState {
  return {
    title: task.title,
    assignee: task.assignee ?? "",
    dueDateOrDueRaw: task.dueDateOrDueRaw ?? "",
    segmentId: task.segmentId,
  };
}

// ---------------------------------------------------------------------------
// Highlight helpers — same normalization rules as segment-matcher (Step 12):
//   meaningful words = length ≥ 4 after lowercasing + stripping punctuation.
// ---------------------------------------------------------------------------

/** Build a set of meaningful words from the LLM quote for fast lookup. */
function buildQuoteWordSet(quote: string): Set<string> {
  return new Set(
    quote
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 4),
  );
}

/**
 * Render segment text with quote-matching words wrapped in <mark>.
 * Tokenizes on word/non-word boundaries so punctuation and spaces are
 * never modified — only word tokens that hit the quote word-set get a mark.
 */
function HighlightedText({
  text,
  quoteWords,
}: {
  text: string;
  quoteWords: Set<string>;
}) {
  // Split into alternating word and non-word (space/punctuation) tokens.
  const tokens = text.match(/[\p{L}\p{N}]+|[^\p{L}\p{N}]+/gu) ?? [];

  return (
    <>
      {tokens.map((token, i) => {
        const norm = token.toLowerCase();
        if (norm.length >= 4 && quoteWords.has(norm)) {
          return (
            <mark key={i} className="highlight">
              {token}
            </mark>
          );
        }
        return token;
      })}
    </>
  );
}

function segmentLabel(segment: SegmentView): string {
  const preview =
    segment.text.length > 60
      ? segment.text.slice(0, 60) + "…"
      : segment.text;
  return `#${segment.orderIndex} — ${segment.speaker.name}: ${preview}`;
}

export function TaskList({ tasks, segments }: TaskListProps) {
  const router = useRouter();

  // ── State ──────────────────────────────────────────────────────────────────
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [draft, setDraft] = useState<DraftState | null>(null);
  const [savingTaskId, setSavingTaskId] = useState<string | null>(null);
  const [rebindingTaskId, setRebindingTaskId] = useState<string | null>(null);
  const [rebindPendingId, setRebindPendingId] = useState<string | null>(null);
  const [errorByTaskId, setErrorByTaskId] = useState<Record<string, string>>({});

  // ── State transitions ──────────────────────────────────────────────────────
  // Each transition clears the sibling mode first so edit and rebind can never
  // be active on the same task simultaneously.

  function startEditing(task: TaskView) {
    setRebindingTaskId(null);      // always exit rebind mode first
    setEditingTaskId(task.id);
    setDraft(buildDraft(task));
    setErrorByTaskId((c) => ({ ...c, [task.id]: "" }));
  }

  function cancelEditing() {
    setEditingTaskId(null);
    setDraft(null);
  }

  function startRebinding(taskId: string) {
    setEditingTaskId(null);        // always exit edit mode first
    setDraft(null);
    setRebindingTaskId(taskId);
    setErrorByTaskId((c) => ({ ...c, [taskId]: "" }));
  }

  function cancelRebinding() {
    setRebindingTaskId(null);
  }

  // ── API calls ──────────────────────────────────────────────────────────────

  async function patchSegmentId(taskId: string, segmentId: string | null) {
    setRebindPendingId(taskId);
    setErrorByTaskId((c) => ({ ...c, [taskId]: "" }));

    try {
      await updateTask(taskId, { segmentId });

      cancelRebinding();
      router.refresh();
    } catch (error) {
      setErrorByTaskId((c) => ({
        ...c,
        [taskId]:
          error instanceof ApiError
            ? error.message
            : "Непредвиденная ошибка при изменении привязки сегмента.",
      }));
    } finally {
      setRebindPendingId(null);
    }
  }

  async function saveTask(taskId: string) {
    if (!draft) return;

    setSavingTaskId(taskId);
    setErrorByTaskId((c) => ({ ...c, [taskId]: "" }));

    try {
      await updateTask(taskId, draft);

      cancelEditing();
      router.refresh();
    } catch (error) {
      setErrorByTaskId((c) => ({
        ...c,
        [taskId]:
          error instanceof ApiError
            ? error.message
            : "Непредвиденная ошибка при сохранении задачи.",
      }));
    } finally {
      setSavingTaskId(null);
    }
  }

  if (tasks.length === 0) {
    return (
      <div className="empty-state">
        <p className="muted">Результатов анализа пока нет.</p>
        <p className="hint">
          Подготовьте транскрипт и запустите анализ, чтобы получить черновик
          задач для следующего шага.
        </p>
      </div>
    );
  }

  const segmentById = Object.fromEntries(segments.map((s) => [s.id, s]));

  return (
    <div className="task-list">
      {tasks.map((task) => {
        const isEditing = editingTaskId === task.id && draft !== null;
        const isRebinding = rebindingTaskId === task.id;
        const isRebindPending = rebindPendingId === task.id;
        const isSaving = savingTaskId === task.id;
        // A task is "busy" if any network request is in-flight for it.
        const isAnyPending = isSaving || isRebindPending;
        const error = errorByTaskId[task.id];
        const boundSegment = task.segmentId ? segmentById[task.segmentId] : null;
        const quoteWords = boundSegment ? buildQuoteWordSet(task.quote) : null;

        // CSS class reflects the current mode so styles can key off it.
        const cardClass = [
          "task-card",
          isEditing ? "task-card--editing" : "",
          isRebinding ? "task-card--rebinding" : "",
        ]
          .filter(Boolean)
          .join(" ");

        return (
          <article className={cardClass} key={task.id}>
            <div className="task-card-top">
              <span className="task-badge">Задача #{task.orderIndex}</span>
              {isEditing ? (
                <span className="task-mode-label">Редактирование</span>
              ) : (
                <button
                  className="secondary-button"
                  type="button"
                  disabled={isRebindPending}
                  onClick={() => startEditing(task)}
                >
                  Изменить
                </button>
              )}
            </div>

            {isEditing ? (
              <div className="task-edit-form">
                <label className="edit-field">
                  <span>Название</span>
                  <input
                    type="text"
                    value={draft.title}
                    onChange={(event) =>
                      setDraft((current) =>
                        current
                          ? { ...current, title: event.target.value }
                          : current,
                      )
                    }
                    disabled={isSaving}
                  />
                </label>

                <div className="task-meta-grid">
                  <label className="edit-field task-meta-card">
                    <span>Ответственный</span>
                    <input
                      type="text"
                      value={draft.assignee}
                      onChange={(event) =>
                        setDraft((current) =>
                          current
                            ? { ...current, assignee: event.target.value }
                            : current,
                        )
                      }
                      disabled={isSaving}
                    />
                  </label>

                  <label className="edit-field task-meta-card">
                    <span>Срок</span>
                    <input
                      type="text"
                      value={draft.dueDateOrDueRaw}
                      onChange={(event) =>
                        setDraft((current) =>
                          current
                            ? {
                                ...current,
                                dueDateOrDueRaw: event.target.value,
                              }
                            : current,
                        )
                      }
                      disabled={isSaving}
                    />
                  </label>
                </div>

                <label className="edit-field">
                  <span>Связанный сегмент</span>
                  <select
                    value={draft.segmentId ?? ""}
                    onChange={(event) =>
                      setDraft((current) =>
                        current
                          ? {
                              ...current,
                              segmentId: event.target.value || null,
                            }
                          : current,
                      )
                    }
                    disabled={isSaving || segments.length === 0}
                  >
                    <option value="">— Не выбран —</option>
                    {segments.map((segment) => (
                      <option key={segment.id} value={segment.id}>
                        {segmentLabel(segment)}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="task-edit-actions">
                  <button type="button" onClick={() => saveTask(task.id)} disabled={isSaving}>
                    {isSaving ? "Сохранение..." : "Сохранить"}
                  </button>
                  <button
                    className="secondary-button"
                    type="button"
                    onClick={cancelEditing}
                    disabled={isSaving}
                  >
                    Отмена
                  </button>
                </div>

                {error ? <p className="status error">{error}</p> : null}
              </div>
            ) : (
              <>
                <div className="task-title-block">
                  <h3>{task.title}</h3>
                </div>

                <dl className="task-meta-grid">
                  <div className="task-meta-card">
                    <dt>Ответственный</dt>
                    <dd>{task.assignee ?? "—"}</dd>
                  </div>
                  <div className="task-meta-card">
                    <dt>Срок</dt>
                    <dd>{task.dueDateOrDueRaw ?? "—"}</dd>
                  </div>
                </dl>

                {boundSegment ? (
                  <div className="task-evidence-block">
                    <div className="evidence-header">
                      <span className="evidence-label">Связанный фрагмент</span>
                      <span className="evidence-meta">
                        Сегмент #{boundSegment.orderIndex} &mdash; {boundSegment.speaker.name}
                      </span>
                      <div className="evidence-actions">
                        <button
                          className="rebind-button"
                          type="button"
                          disabled={isAnyPending}
                          onClick={() =>
                            isRebinding
                              ? cancelRebinding()
                              : startRebinding(task.id)
                          }
                        >
                          {isRebinding ? "Отмена" : "Изменить"}
                        </button>
                        <button
                          className="rebind-button rebind-unlink"
                          type="button"
                          disabled={isAnyPending}
                          onClick={() => patchSegmentId(task.id, null)}
                        >
                          Отвязать
                        </button>
                      </div>
                    </div>

                    <p className="evidence-text">
                      <HighlightedText
                        text={boundSegment.text}
                        quoteWords={quoteWords!}
                      />
                    </p>

                    {rebindingTaskId === task.id ? (
                      <div className="segment-picker">
                        <p className="segment-picker-hint">
                          Выберите сегмент для привязки:
                        </p>
                        <div className="segment-picker-list">
                          {segments.map((seg) => (
                            <button
                              key={seg.id}
                              type="button"
                              className={`segment-picker-item${seg.id === task.segmentId ? " is-current" : ""}`}
                              disabled={rebindPendingId === task.id}
                              onClick={() => patchSegmentId(task.id, seg.id)}
                            >
                              <span className="picker-meta">
                                #{seg.orderIndex} &mdash; {seg.speaker.name}
                              </span>
                              <span className="picker-preview">
                                {seg.text.length > 80
                                  ? seg.text.slice(0, 80) + "…"
                                  : seg.text}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <div className="task-quote-block">
                    <span className="quote-label">Цитата из LLM</span>
                    <p className="task-quote">{task.quote}</p>
                  </div>
                )}

                {error ? (
                  <p className="status error">{error}</p>
                ) : null}
              </>
            )}

          </article>
        );
      })}
    </div>
  );
}
