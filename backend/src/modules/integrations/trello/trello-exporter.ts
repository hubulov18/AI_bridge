import type { ExportResponse, TrelloCardPayload, TrelloFailed, TrelloSuccess } from "./trello.contracts";
import { parseDueDate } from "./due-date-parser";
import { parseMemberMap, resolveMemberIds } from "./member-map";

type ExportableTask = {
  id: string;
  title: string;
  quote: string;
  transcriptId: string;
  assignee: string | null;
  dueDateOrDueRaw: string | null;
};

function isRealCredential(value: string | undefined): boolean {
  return typeof value === "string" && value.length > 4 && !value.startsWith("your-");
}

const TRELLO_TIMEOUT_MS = 9_000;

function buildDescription(task: ExportableTask): string {
  const lines = [
    `Цитата: "${task.quote}"`,
    "",
    `ID транскрипта: ${task.transcriptId}`,
  ];

  if (task.assignee) lines.push("", `Ответственный: ${task.assignee}`);
  if (task.dueDateOrDueRaw) lines.push("", `Срок: ${task.dueDateOrDueRaw}`);
  lines.push("", `ExportMeta: TaskID: ${task.id}`);

  return lines.join("\n");
}

async function createCard(params: {
  apiKey: string;
  token: string;
  listId: string;
  name: string;
  desc: string;
  due?: string;
  memberIds?: string[];
}): Promise<{ id: string; url: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TRELLO_TIMEOUT_MS);

  try {
    const url = new URL("https://api.trello.com/1/cards");
    url.searchParams.set("key", params.apiKey);
    url.searchParams.set("token", params.token);
    url.searchParams.set("idList", params.listId);
    url.searchParams.set("name", params.name);
    url.searchParams.set("desc", params.desc);

    if (params.due) url.searchParams.set("due", params.due);
    if (params.memberIds && params.memberIds.length > 0) {
      url.searchParams.set("idMembers", params.memberIds.join(","));
    }

    const response = await fetch(url.toString(), {
      method: "POST",
      signal: controller.signal,
    });

    if (!response.ok) {
      const text = await response.text().catch(() => "(пустой ответ)");
      throw new Error(`Ошибка Trello API (${response.status}): ${text}`);
    }

    const data = (await response.json()) as { id: string; shortUrl: string };
    return { id: data.id, url: data.shortUrl };
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error(`Таймаут запроса к Trello после ${TRELLO_TIMEOUT_MS / 1000} сек.`);
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

export async function exportTasksToTrello(tasks: ExportableTask[]): Promise<ExportResponse> {
  const apiKey = process.env.TRELLO_API_KEY;
  const token = process.env.TRELLO_TOKEN ?? process.env.TRELLO_API_TOKEN;
  const listId = process.env.TRELLO_LIST_ID;

  const hasCredentials =
    isRealCredential(apiKey) &&
    isRealCredential(token) &&
    isRealCredential(listId);

  if (!hasCredentials) {
    const payload: TrelloCardPayload[] = tasks.map((task) => ({
      name: task.title,
      desc: buildDescription(task),
      due: null,
      idMembers: [],
    }));

    return { mode: "mock", payload };
  }

  const memberMap = parseMemberMap();
  const success: TrelloSuccess[] = [];
  const failed: TrelloFailed[] = [];

  for (const task of tasks) {
    try {
      const due = parseDueDate(task.dueDateOrDueRaw) ?? undefined;
      const memberIds = resolveMemberIds(task.assignee, memberMap);
      const card = await createCard({
        apiKey: apiKey!,
        token: token!,
        listId: listId!,
        name: task.title,
        desc: buildDescription(task),
        ...(due !== undefined && { due }),
        ...(memberIds.length > 0 && { memberIds }),
      });

      success.push({ taskId: task.id, cardId: card.id, url: card.url });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Неизвестная ошибка";
      console.error("[EXPORT] failed", { taskId: task.id, error: message });
      failed.push({ taskId: task.id, error: message });
    }
  }

  return { mode: "real", success, failed };
}
