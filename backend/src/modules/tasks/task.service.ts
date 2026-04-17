import { NotFoundError, ValidationError } from "../../shared/errors";
import { toOptionalString } from "../../shared/strings";
import { TaskRepository } from "./task.repository";
import type { UpdateTaskRequest } from "./task.contracts";
import { exportTasksToTrello } from "../integrations/trello/trello-exporter";

export class TaskService {
  constructor(
    private readonly taskRepository = new TaskRepository(),
  ) {}

  async updateTask(taskId: string, body: UpdateTaskRequest) {
    const data: UpdateTaskRequest = {};

    if ("title" in body) {
      const title = toOptionalString(body.title);
      if (!title) {
        throw new ValidationError("Название задачи не должно быть пустым.");
      }
      data.title = title;
    }

    if ("assignee" in body) {
      data.assignee = toOptionalString(body.assignee);
    }

    if ("dueDateOrDueRaw" in body) {
      data.dueDateOrDueRaw = toOptionalString(body.dueDateOrDueRaw);
    }

    if ("segmentId" in body) {
      const segmentId = body.segmentId ?? null;
      if (segmentId !== null) {
        const task = await this.taskRepository.findTranscriptId(taskId);
        if (!task) {
          throw new NotFoundError("Задача не найдена.");
        }

        const segment = await this.taskRepository.findSegmentTranscriptId(segmentId);
        if (!segment || segment.transcriptId !== task.transcriptId) {
          throw new ValidationError("Сегмент не принадлежит этому транскрипту.");
        }
      }

      data.segmentId = segmentId;
    }

    if (Object.keys(data).length === 0) {
      throw new ValidationError("Не переданы корректные поля для обновления.");
    }

    try {
      return await this.taskRepository.update(taskId, data);
    } catch {
      throw new NotFoundError("Задача не найдена.");
    }
  }

  async exportTasks(taskIds: unknown) {
    if (!Array.isArray(taskIds) || taskIds.length === 0) {
      throw new ValidationError("taskIds должен быть непустым массивом.");
    }

    const ids = taskIds.filter((id): id is string => typeof id === "string");
    if (ids.length === 0) {
      throw new ValidationError("taskIds должен содержать строковые значения.");
    }

    const tasks = await this.taskRepository.findByIds(ids);
    if (tasks.length === 0) {
      throw new NotFoundError("По переданным идентификаторам задачи не найдены.");
    }

    return exportTasksToTrello(tasks);
  }
}
