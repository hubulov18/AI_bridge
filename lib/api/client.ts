function getApiBaseUrl(): string {
  const configuredUrl = process.env.NEXT_PUBLIC_BACKEND_URL?.trim();
  if (configuredUrl) {
    return configuredUrl;
  }

  if (process.env.VERCEL) {
    throw new ApiError(
      "Не задан NEXT_PUBLIC_BACKEND_URL для production-окружения Vercel.",
      503,
    );
  }

  return "http://localhost:4000";
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function apiUrl(path: string): string {
  return `${getApiBaseUrl()}${path}`;
}

export async function requestJson<TResponse>(
  path: string,
  init?: RequestInit,
): Promise<TResponse> {
  let response: Response;
  try {
    response = await fetch(apiUrl(path), init);
  } catch {
    throw new ApiError("Backend недоступен. Проверьте NEXT_PUBLIC_BACKEND_URL.", 503);
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const message =
      typeof payload === "object" &&
      payload !== null &&
      "error" in payload &&
      typeof (payload as { error: unknown }).error === "string"
        ? (payload as { error: string }).error
        : "Запрос завершился с ошибкой.";

    throw new ApiError(message, response.status);
  }

  return payload as TResponse;
}
