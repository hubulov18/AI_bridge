import { notFound } from "next/navigation";
import { AnalyzeButton } from "./analyze-button";
import { TaskList } from "./task-list";
import { ExportButton } from "./export-button";
import { ApiError } from "@/lib/api/client";
import { fetchTranscriptDetails } from "@/lib/api/transcripts";

type TranscriptPageProps = {
  params: Promise<{
    transcriptId: string;
  }>;
};

export default async function TranscriptPage({
  params,
}: TranscriptPageProps) {
  const { transcriptId } = await params;

  let transcript;
  let backendError: string | null = null;
  try {
    transcript = await fetchTranscriptDetails(transcriptId);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      notFound();
    }

    if (error instanceof ApiError && error.status === 503) {
      backendError = error.message;
    }

    if (!backendError) {
      throw error;
    }
  }

  if (backendError) {
    return (
      <main className="page-shell">
        <section className="card stack transcript-card">
          <div className="stack transcript-hero">
            <span className="eyebrow">Детали транскрипта</span>
            <h1 className="transcript-title">{transcriptId}</h1>
            <p className="muted">Страница открылась, но backend сейчас недоступен.</p>
          </div>

          <p className="status warning">{backendError}</p>
          <p className="muted">
            Для Vercel нужно указать `NEXT_PUBLIC_BACKEND_URL` с публичным URL
            backend-сервиса. Сейчас frontend не может получить детали
            транскрипта.
          </p>
        </section>
      </main>
    );
  }

  if (!transcript) {
    throw new Error("Transcript details are missing.");
  }

  return (
    <main className="page-shell">
      <section className="card stack transcript-card">
        <div className="stack transcript-hero">
          <span className="eyebrow">Детали транскрипта</span>
          <h1 className="transcript-title">{transcript.id}</h1>
          <p className="muted">
            Создан {new Date(transcript.createdAt).toLocaleString("ru-RU")}
          </p>
        </div>

        <div className="action-grid">
          <AnalyzeButton
            transcriptId={transcript.id}
            alreadyPrepared={transcript.segments.length > 0}
          />
        </div>

        <div className="detail-grid">
          <div className="stack">
            <section className="panel stack">
              <div className="section-heading">
                <h2>Исходный транскрипт</h2>
                <span className="section-kicker">Исходный текст</span>
              </div>
              <pre className="transcript-block">{transcript.rawText}</pre>
            </section>

            <section className="panel stack">
              <div className="section-heading">
                <h2>Сегменты</h2>
                <span className="section-kicker">
                  {transcript.segments.length} шт.
                </span>
              </div>
              {transcript.segments.length > 0 ? (
                <div className="segment-list">
                  {transcript.segments.map((segment) => (
                    <article className="segment-card" key={segment.id}>
                      <div className="segment-header">
                        <span className="segment-order">#{segment.orderIndex}</span>
                        <strong>{segment.speaker.name}</strong>
                      </div>
                      <p className="segment-text">{segment.text}</p>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="muted">Сегменты еще не подготовлены.</p>
              )}
            </section>
          </div>

          <aside className="stack">
            <section className="panel stack task-panel">
              <div className="section-heading">
                <h2>Извлеченные задачи</h2>
                <span className="section-kicker">
                  {transcript.tasks.length} задач
                </span>
              </div>
              <TaskList tasks={transcript.tasks} segments={transcript.segments} />
              <ExportButton taskIds={transcript.tasks.map((t) => t.id)} />
            </section>
          </aside>
        </div>
      </section>
    </main>
  );
}
