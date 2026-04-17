"use client";

import Link from "next/link";
import { ChangeEvent, FormEvent, useRef, useState } from "react";
import { ApiError } from "@/lib/api/client";
import { createTranscript } from "@/lib/api/transcripts";

const ACCEPTED_TYPES = ".txt,.md,.text";
const MAX_FILE_SIZE_MB = 2;

export default function HomePage() {
  const [transcript, setTranscript] = useState("");
  const [transcriptId, setTranscriptId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── File upload handler ───────────────────────────────────────────────────
  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    setFileError(null);
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      setFileError(`Файл слишком большой. Максимальный размер — ${MAX_FILE_SIZE_MB} МБ.`);
      event.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result;
      if (typeof text === "string") {
        setTranscript(text);
        setFileName(file.name);
        setTranscriptId(null);
        setError(null);
      }
    };
    reader.onerror = () => {
      setFileError("Не удалось прочитать файл. Попробуйте вставить текст вручную.");
      event.target.value = "";
    };
    reader.readAsText(file, "utf-8");
  }

  function clearFile() {
    setFileName(null);
    setFileError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  // ── Form submit ───────────────────────────────────────────────────────────
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTranscriptId(null);
    setError(null);

    if (!transcript.trim()) {
      setError("Вставьте транскрипт или загрузите файл.");
      return;
    }

    setIsSubmitting(true);

    try {
      const data = await createTranscript(transcript);
      setTranscriptId(data.transcriptId);
      setTranscript("");
      clearFile();
    } catch (error) {
      setError(
        error instanceof ApiError
          ? error.message
          : "Непредвиденная ошибка при отправке транскрипта.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="page-shell">
      <section className="card">
        <div className="stack">
          <span className="eyebrow">AI Bridge MVP</span>
          <h1>Новый транскрипт</h1>
          <p className="muted">
            Загрузите файл с транскриптом или вставьте текст ниже. AI
            автоматически извлечет задачи, ответственных и сроки.
          </p>
        </div>

        <form className="stack" onSubmit={handleSubmit}>

          {/* ── File upload ────────────────────────────────────────────── */}
          <div className="upload-area">
            <label className="upload-label" htmlFor="file-upload">
              {fileName ? (
                <span className="upload-label__filename">
                  📄 {fileName}
                  <button
                    type="button"
                    className="upload-label__clear"
                    onClick={(e) => { e.preventDefault(); clearFile(); setTranscript(""); }}
                    aria-label="Удалить файл"
                  >
                    ✕
                  </button>
                </span>
              ) : (
                <>
                  <span className="upload-label__icon">↑</span>
                  <span>Загрузить файл .txt или .md</span>
                </>
              )}
            </label>
            <input
              ref={fileInputRef}
              id="file-upload"
              type="file"
              accept={ACCEPTED_TYPES}
              className="upload-input"
              onChange={handleFileChange}
              disabled={isSubmitting}
            />
            {fileError && <p className="status error">{fileError}</p>}
          </div>

          <div className="upload-divider">
            <span>или вставьте текст ниже</span>
          </div>

          {/* ── Textarea ───────────────────────────────────────────────── */}
          <label className="field" htmlFor="transcript">
            <span className="sr-only">Текст транскрипта</span>
            <textarea
              id="transcript"
              name="transcript"
              placeholder="Вставьте сюда транскрипт встречи…"
              rows={14}
              value={transcript}
              onChange={(e) => { setTranscript(e.target.value); setFileName(null); }}
              disabled={isSubmitting}
            />
          </label>

          <button type="submit" disabled={isSubmitting || !transcript.trim()}>
            {isSubmitting ? "Отправка…" : "Сохранить транскрипт"}
          </button>

          {transcriptId && (
            <div className="stack">
              <p className="status success">Транскрипт успешно сохранен.</p>
              <Link className="text-link" href={`/transcripts/${transcriptId}`}>
                Открыть и проанализировать →
              </Link>
            </div>
          )}

          {error && <p className="status error">{error}</p>}
        </form>
      </section>
    </main>
  );
}
