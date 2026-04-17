import type { Response } from "express";
import { AppError } from "./errors";

export function sendError(response: Response, error: unknown) {
  if (error instanceof AppError) {
    response.status(error.statusCode).json({ error: error.message });
    return;
  }

  response.status(500).json({ error: "Внутренняя ошибка сервера." });
}
