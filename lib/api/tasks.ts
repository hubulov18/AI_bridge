import type { ExportResponse } from "../contracts/exports";
import type { TaskView, UpdateTaskRequest } from "../contracts/tasks";
import { requestJson } from "./client";

export function updateTask(taskId: string, body: UpdateTaskRequest) {
  return requestJson<TaskView>(`/api/tasks/${taskId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function exportTasks(taskIds: string[]) {
  return requestJson<ExportResponse>("/api/tasks/export", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ taskIds }),
  });
}
