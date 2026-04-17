import { EXTRACTION_PROMPT } from "./llm-prompt";
import { isRealKey, type TaskExtractionProvider } from "./llm-provider";

export class GeminiProvider implements TaskExtractionProvider {
  isConfigured(): boolean {
    return isRealKey(process.env.GEMINI_API_KEY);
  }

  async extract(transcriptText: string): Promise<string> {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!isRealKey(apiKey)) {
      throw new Error("GEMINI_API_KEY не настроен.");
    }

    const model = process.env.LLM_MODEL ?? "gemini-2.0-flash";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: transcriptText }] }],
        systemInstruction: { parts: [{ text: EXTRACTION_PROMPT }] },
        generationConfig: {
          temperature: 0,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "неизвестная ошибка");
      throw new Error(`Ошибка Gemini API ${response.status}: ${errorText}`);
    }

    const data = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const content = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof content !== "string" || content.trim() === "") {
      throw new Error("Gemini вернул пустой ответ.");
    }

    return content;
  }
}
