import { TRANSCRIPT_PARSER_PROMPT } from "../ai/llm-prompt";

export type ParsedSpeaker = {
  name: string;
  orderIndex: number;
};

export type ParsedSegment = {
  speakerName: string;
  orderIndex: number;
  text: string;
};

export type ParsedTranscript = {
  speakers: ParsedSpeaker[];
  segments: ParsedSegment[];
};

const SPEAKER_LINE_PATTERN = /^([^:\n]+):\s*(.+)$/;


function parseWithRegex(rawText: string): ParsedTranscript {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const speakers: ParsedSpeaker[] = [];
  const speakerIndexByName = new Map<string, number>();
  const segments: ParsedSegment[] = [];

  for (const line of lines) {
    const match = line.match(SPEAKER_LINE_PATTERN);

    if (match) {
      const speakerName = match[1].trim();
      const utterance = match[2].trim();

      if (!speakerIndexByName.has(speakerName)) {
        speakerIndexByName.set(speakerName, speakers.length);
        speakers.push({
          name: speakerName,
          orderIndex: speakers.length + 1,
        });
      }

      segments.push({
        speakerName,
        orderIndex: segments.length + 1,
        text: utterance,
      });
      continue;
    }

    const previousSegment = segments.at(-1);
    if (previousSegment) {
      previousSegment.text = `${previousSegment.text}\n${line}`;
    }
  }

  if (segments.length === 0 && lines.length > 0) {
    return {
      speakers: [{ name: "Спикер 1", orderIndex: 1 }],
      segments: [{ speakerName: "Спикер 1", orderIndex: 1, text: lines.join("\n") }],
    };
  }

  return { speakers, segments };
}

function isRealKey(key: string | undefined): key is string {
  return typeof key === "string" && key.length > 10 && !key.startsWith("your-");
}

function isValidTranscript(value: unknown): value is ParsedTranscript {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;

  if (!Array.isArray(record.speakers) || !Array.isArray(record.segments)) {
    return false;
  }

  for (const speaker of record.speakers as unknown[]) {
    if (
      typeof (speaker as ParsedSpeaker).name !== "string" ||
      typeof (speaker as ParsedSpeaker).orderIndex !== "number"
    ) {
      return false;
    }
  }

  for (const segment of record.segments as unknown[]) {
    if (
      typeof (segment as ParsedSegment).speakerName !== "string" ||
      typeof (segment as ParsedSegment).orderIndex !== "number" ||
      typeof (segment as ParsedSegment).text !== "string"
    ) {
      return false;
    }
  }

  return true;
}

async function parseWithGemini(rawText: string): Promise<ParsedTranscript | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!isRealKey(apiKey)) return null;

  const model = process.env.LLM_MODEL ?? "gemini-2.0-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: TRANSCRIPT_PARSER_PROMPT }] },
      contents: [{ role: "user", parts: [{ text: rawText }] }],
      generationConfig: {
        temperature: 0,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Gemini ${response.status}: ${await response.text().catch(() => "")}`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };

  const content = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
  return parseLlmPayload(content);
}

async function parseWithGrok(rawText: string): Promise<ParsedTranscript | null> {
  const apiKey = process.env.XAI_API_KEY;
  if (!isRealKey(apiKey)) return null;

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
      max_tokens: 2048,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: TRANSCRIPT_PARSER_PROMPT },
        { role: "user", content: rawText },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`Grok ${response.status}: ${await response.text().catch(() => "")}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };

  const content = data.choices?.[0]?.message?.content ?? "";
  return parseLlmPayload(content);
}

function parseLlmPayload(content: string): ParsedTranscript | null {
  if (!content.trim()) {
    return null;
  }

  const cleaned = content
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    return null;
  }

  if (!isValidTranscript(parsed)) {
    return null;
  }

  parsed.speakers.forEach((speaker, index) => {
    speaker.orderIndex = index + 1;
  });
  parsed.segments.forEach((segment, index) => {
    segment.orderIndex = index + 1;
  });

  return parsed;
}

async function parseWithLlm(rawText: string): Promise<ParsedTranscript | null> {
  const provider = (process.env.LLM_PROVIDER ?? "gemini").toLowerCase();
  switch (provider) {
    case "grok":
      return parseWithGrok(rawText);
    default:
      return parseWithGemini(rawText);
  }
}

export async function parseTranscript(rawText: string): Promise<ParsedTranscript> {
  try {
    const llmResult = await parseWithLlm(rawText);
    if (llmResult !== null) {
      return llmResult;
    }
  } catch (error) {
    console.warn("[transcript-parser] LLM parse failed, falling back to regex:", error);
  }

  return parseWithRegex(rawText);
}
