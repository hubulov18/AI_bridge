"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError } from "@/lib/api/client";
import { analyzeTranscript, prepareTranscript } from "@/lib/api/transcripts";

type AnalyzeButtonProps = {
  transcriptId: string;
  /** Pass true when segments already exist so we skip the prepare step. */
  alreadyPrepared: boolean;
};

type Phase = "idle" | "preparing" | "analyzing" | "done" | "error";

export function AnalyzeButton({ transcriptId, alreadyPrepared }: AnalyzeButtonProps) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("idle");
  const [taskCount, setTaskCount] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleAnalyze() {
    setPhase("idle");
    setError(null);
    setTaskCount(null);

    // ── Step 1: Prepare (parse transcript into speaker segments) ───────────
    // Skip if already prepared (segments exist from a previous run).
    if (!alreadyPrepared) {
      setPhase("preparing");

      try {
        const prepData = await prepareTranscript(transcriptId);

        if ((prepData.segmentCount ?? 0) === 0) {
          setError(
            "Не удалось определить спикеров в этом транскрипте. " +
            "Проверьте формат текста и попробуйте снова.",
          );
          setPhase("error");
          return;
        }
      } catch (error) {
        setError(
          error instanceof ApiError
            ? error.message
            : "Непредвиденная ошибка при подготовке транскрипта.",
        );
        setPhase("error");
        return;
      }
    }

    // ── Step 2: Analyze (extract tasks via LLM) ────────────────────────────
    setPhase("analyzing");

    try {
      const analyzeData = await analyzeTranscript(transcriptId);
      setTaskCount(analyzeData.taskCount);
      setPhase("done");
      router.refresh();
    } catch (error) {
      setError(
        error instanceof ApiError
          ? error.message
          : "Непредвиденная ошибка при извлечении задач.",
      );
      setPhase("error");
    }
  }

  const isRunning = phase === "preparing" || phase === "analyzing";

  const buttonLabel =
    phase === "preparing" ? "Подготовка транскрипта…" :
    phase === "analyzing" ? "Извлечение задач…" :
    "Запустить анализ";

  return (
    <div className="stack">
      <button type="button" onClick={handleAnalyze} disabled={isRunning}>
        {buttonLabel}
      </button>

      {phase === "done" && taskCount !== null && (
        taskCount > 0 ? (
          <p className="status success">
            Готово — извлечено задач: {taskCount}.
          </p>
        ) : (
          <p className="status warning">
            Задачи не найдены. Проверьте, что настроен{" "}
            <code>GEMINI_API_KEY</code>, а в транскрипте есть явные action items.
          </p>
        )
      )}

      {phase === "error" && error && (
        <p className="status error">{error}</p>
      )}
    </div>
  );
}
