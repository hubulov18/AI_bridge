import { Router } from "express";
import { sendError } from "../../shared/http";
import { TaskService } from "./task.service";
import type { UpdateTaskRequest } from "./task.contracts";

const taskService = new TaskService();
const router = Router();

router.post("/export", async (request, response) => {
  try {
    const result = await taskService.exportTasks((request.body as { taskIds?: unknown }).taskIds);
    response.json(result);
  } catch (error) {
    sendError(response, error);
  }
});

router.patch("/:taskId", async (request, response) => {
  try {
    const result = await taskService.updateTask(
      String(request.params.taskId),
      request.body as UpdateTaskRequest,
    );
    response.json(result);
  } catch (error) {
    sendError(response, error);
  }
});

export default router;
