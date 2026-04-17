import type { ExtractedTaskCandidate } from "./ai.contracts";

const NULL_LIKE = new Set([
  "null", "none", "n/a",
  "не указан", "не указано", "неизвестно",
  "unknown", "-", "",
]);

function toNullableString(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return NULL_LIKE.has(trimmed.toLowerCase()) ? null : trimmed || null;
}

function stripCodeFences(raw: string): string {
  return raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
}

export function parseLLMResponse(content: string): ExtractedTaskCandidate[] {
  const cleaned = stripCodeFences(content);

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error("LLM вернул ответ не в формате JSON.");
  }

  if (
    typeof parsed !== "object" ||
    parsed === null ||
    !Array.isArray((parsed as Record<string, unknown>).tasks)
  ) {
    throw new Error("В ответе LLM отсутствует массив tasks.");
  }

  const rawTasks = (parsed as { tasks: unknown[] }).tasks;
  const tasks: ExtractedTaskCandidate[] = [];
  const seenTitles = new Set<string>();

  for (const item of rawTasks) {
    if (typeof item !== "object" || item === null) continue;

    const task = item as Record<string, unknown>;
    const title = typeof task.title === "string" ? task.title.trim().slice(0, 120) : "";
    const quote = typeof task.quote === "string" ? task.quote.trim() : "";

    if (!title || !quote) continue;
    if (quote.split(/\s+/).length < 4) continue;

    const titleKey = title.toLowerCase();
    if (seenTitles.has(titleKey)) continue;
    seenTitles.add(titleKey);

    tasks.push({
      title,
      assignee: toNullableString(task.assignee),
      due: toNullableString(task.due),
      quote,
    });
  }

  return tasks;
}
