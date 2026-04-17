import { EXTRACTION_PROMPT } from "./llm-prompt";
import { isRealKey, type TaskExtractionProvider } from "./llm-provider";

export class GrokProvider implements TaskExtractionProvider {
  isConfigured(): boolean {
    return isRealKey(process.env.XAI_API_KEY);
  }

  async extract(transcriptText: string): Promise<string> {
    const apiKey = process.env.XAI_API_KEY;
    if (!isRealKey(apiKey)) {
      throw new Error("XAI_API_KEY не настроен.");
    }

    const model = process.env.LLM_MODEL ?? "grok-3-mini";

    const response = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0,
        max_tokens: 1024,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: EXTRACTION_PROMPT },
          { role: "user", content: transcriptText },
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "неизвестная ошибка");
      throw new Error(`Ошибка Grok API ${response.status}: ${errorText}`);
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };

    const content = data.choices?.[0]?.message?.content;
    if (typeof content !== "string" || content.trim() === "") {
      throw new Error("Grok вернул пустой ответ.");
    }

    return content;
  }
}
