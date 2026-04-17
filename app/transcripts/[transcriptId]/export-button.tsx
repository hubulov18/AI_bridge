"use client";

import { useState } from "react";
import { ApiError } from "@/lib/api/client";
import { exportTasks } from "@/lib/api/tasks";
import type { ExportResponse, TrelloCardPayload, TrelloSuccess, TrelloFailed } from "@/lib/contracts/exports";

// ---------------------------------------------------------------------------
// State model
// ---------------------------------------------------------------------------

type ExportStatus = "idle" | "loading" | "success" | "partial" | "error";

function deriveStatus(data: ExportResponse): ExportStatus {
  if (data.mode === "mock") return "success";
  if (data.success.length > 0 && data.failed.length === 0) return "success";
  if (data.success.length > 0 && data.failed.length > 0) return "partial";
  return "error";
}

// ---------------------------------------------------------------------------
// Small primitives
// ---------------------------------------------------------------------------

function Spinner() {
  return <span className="eb-spinner" aria-hidden />;
}

function SectionDivider() {
  return <hr className="eb-divider" />;
}

// ---------------------------------------------------------------------------
// Banner
// ---------------------------------------------------------------------------

const BANNER_CONFIG = {
  success: { label: "Экспорт выполнен", icon: "✓" },
  partial: { label: "Экспорт выполнен частично", icon: "⚠" },
  error:   { label: "Экспорт не выполнен",      icon: "✕" },
  loading: { label: "", icon: "" },
  idle:    { label: "", icon: "" },
} satisfies Record<ExportStatus, { label: string; icon: string }>;

function Banner({
  status,
  summary,
}: {
  status: ExportStatus;
  summary: string;
}) {
  const { label, icon } = BANNER_CONFIG[status];
  return (
    <div className={`eb-banner eb-banner--${status}`} role="status">
      <span className="eb-banner__icon">{icon}</span>
      <div className="eb-banner__body">
        <span className="eb-banner__label">{label}</span>
        {summary && <span className="eb-banner__summary">{summary}</span>}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Success section
// ---------------------------------------------------------------------------

function SuccessSection({ items }: { items: TrelloSuccess[] }) {
  if (items.length === 0) return null;
  return (
    <div className="eb-section">
      <p className="eb-section__title eb-section__title--success">
        Создано карточек: {items.length}
      </p>
      <ul className="eb-card-list">
        {items.map((item, idx) => (
          <li key={item.cardId} className="eb-card-item">
            <span className="eb-card-item__index">{idx + 1}</span>
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="eb-card-item__link"
              title={item.url}
            >
              {item.url}
            </a>
            <span className="eb-card-item__arrow">↗</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Failed section
// ---------------------------------------------------------------------------

function FailedSection({ items }: { items: TrelloFailed[] }) {
  if (items.length === 0) return null;
  return (
    <div className="eb-section">
      <p className="eb-section__title eb-section__title--error">
        Ошибок экспорта: {items.length}
      </p>
      <ul className="eb-failed-list">
        {items.map((item) => (
          <li key={item.taskId} className="eb-failed-item">
            <span className="eb-failed-item__error">{item.error}</span>
            <span className="eb-failed-item__id">{item.taskId}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Mock section
// ---------------------------------------------------------------------------

function MockSection({ payload }: { payload: TrelloCardPayload[] }) {
  return (
    <div className="eb-section">
      <p className="eb-section__title">
        Карточек в mock preview: {payload.length}
        <span className="eb-section__title-note">Укажите TRELLO_API_KEY для реального экспорта</span>
      </p>
      <pre className="eb-payload">{JSON.stringify(payload, null, 2)}</pre>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Result footer (retry area)
// ---------------------------------------------------------------------------

function ResultFooter({
  status,
  onRetry,
  onClear,
}: {
  status: ExportStatus;
  onRetry: () => void;
  onClear: () => void;
}) {
  const hint =
    status === "partial"
      ? "Некоторые карточки не удалось создать. Можно повторить попытку для неуспешных задач."
      : "Экспорт не завершился. Проверьте учетные данные Trello и попробуйте снова.";

  return (
    <div className="eb-result-footer">
      <p className="eb-result-footer__hint">{hint}</p>
      <div className="eb-result-footer__actions">
        <button
          type="button"
          className="eb-action-button eb-action-button--retry"
          onClick={onRetry}
        >
          Повторить
        </button>
        <button
          type="button"
          className="eb-action-button eb-action-button--clear"
          onClick={onClear}
        >
          Очистить
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export function ExportButton({ taskIds }: { taskIds: string[] }) {
  const [status, setStatus]             = useState<ExportStatus>("idle");
  const [result, setResult]             = useState<ExportResponse | null>(null);
  const [networkError, setNetworkError] = useState<string | null>(null);

  const hasTasks  = taskIds.length > 0;
  const isLoading = status === "loading";
  const isDone    = status === "success" || status === "partial" || status === "error";
  const showRetry = status === "partial" || status === "error";

  async function runExport() {
    setStatus("loading");
    setResult(null);
    setNetworkError(null);

    try {
      const data = await exportTasks(taskIds);
      setResult(data);
      setStatus(deriveStatus(data));
    } catch (error) {
      setNetworkError(
        error instanceof ApiError
          ? error.message
          : "Сетевая ошибка. Попробуйте еще раз.",
      );
      setStatus("error");
    }
  }

  function reset() {
    setStatus("idle");
    setResult(null);
    setNetworkError(null);
  }

  // Summary line shown inside the banner
  let summary = "";
  if (result) {
    if (result.mode === "mock") {
      summary = `Подготовлено карточек: ${result.payload.length}`;
    } else {
      const s = result.success.length;
      const f = result.failed.length;
      if (status === "success") summary = `Создано карточек: ${s}`;
      else if (status === "partial") summary = `Создано: ${s} · Ошибок: ${f}`;
      else if (status === "error")   summary = `Ошибок: ${f}`;
    }
  }

  // ── Empty state ─────────────────────────────────────────────────────────
  if (!hasTasks) {
    return (
      <div className="eb-root">
        <div className="eb-toolbar">
          <button type="button" className="eb-primary-button" disabled>
            Экспорт в Trello
          </button>
          <span className="eb-toolbar__hint">Нет выбранных задач</span>
        </div>
      </div>
    );
  }

  return (
    <div className="eb-root">
      {/* ── Toolbar ──────────────────────────────────────────────────────── */}
      <div className="eb-toolbar">
        {!isDone ? (
          <button
            type="button"
            className="eb-primary-button"
            disabled={isLoading}
            onClick={runExport}
          >
            {isLoading ? (
              <>
                <Spinner />
                Экспорт…
              </>
            ) : (
              "Экспорт в Trello"
            )}
          </button>
        ) : (
          <button
            type="button"
            className="eb-primary-button eb-primary-button--ghost"
            onClick={reset}
          >
            Очистить результат
          </button>
        )}
      </div>

      {/* ── Result panel ────────────────────────────────────────────────── */}
      {isDone && (
        <div className="eb-result">
          <Banner status={status} summary={summary} />

          {networkError && (
            <p className="eb-network-error">{networkError}</p>
          )}

          {result && result.mode === "real" && result.success.length > 0 && (
            <>
              <SectionDivider />
              <SuccessSection items={result.success} />
            </>
          )}

          {result && result.mode === "real" && result.failed.length > 0 && (
            <>
              <SectionDivider />
              <FailedSection items={result.failed} />
            </>
          )}

          {result && result.mode === "mock" && (
            <>
              <SectionDivider />
              <MockSection payload={result.payload} />
            </>
          )}

          {showRetry && (
            <>
              <SectionDivider />
              <ResultFooter
                status={status}
                onRetry={runExport}
                onClear={reset}
              />
            </>
          )}
        </div>
      )}
    </div>
  );
}
