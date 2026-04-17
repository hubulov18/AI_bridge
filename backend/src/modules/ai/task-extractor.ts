import { parseLLMResponse } from "./llm-parser";
import { GeminiProvider } from "./llm-gemini";
import { GrokProvider } from "./llm-grok";
import type { TaskExtractionProvider } from "./llm-provider";
import type { TaskExtractionResult } from "./ai.contracts";

function createProvider(): TaskExtractionProvider {
  const providerName = (process.env.LLM_PROVIDER ?? "gemini").toLowerCase();
  switch (providerName) {
    case "grok":
      return new GrokProvider();
    default:
      return new GeminiProvider();
  }
}

const provider = createProvider();

export async function extractTasks(transcriptText: string): Promise<TaskExtractionResult> {
  if (!provider.isConfigured()) {
    return {
      status: "not_configured",
      message: "LLM-провайдер не настроен.",
    };
  }

  let content: string;
  try {
    content = await provider.extract(transcriptText);
  } catch (error) {
    return {
      status: "provider_error",
      message: error instanceof Error ? error.message : "Ошибка запроса к LLM-провайдеру.",
    };
  }

  try {
    return {
      status: "success",
      tasks: parseLLMResponse(content),
    };
  } catch (error) {
    return {
      status: "invalid_response",
      message: error instanceof Error ? error.message : "LLM вернул некорректный ответ.",
    };
  }
}
