import type {
  AnalyzeTranscriptResponse,
  CreateTranscriptResponse,
  PrepareTranscriptResponse,
  TranscriptDetails,
} from "../contracts/transcripts";
import { requestJson } from "./client";

export function createTranscript(text: string) {
  return requestJson<CreateTranscriptResponse>("/api/transcripts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
}

export function fetchTranscriptDetails(transcriptId: string) {
  return requestJson<TranscriptDetails>(`/api/transcripts/${transcriptId}`, {
    cache: "no-store",
  });
}

export function prepareTranscript(transcriptId: string) {
  return requestJson<PrepareTranscriptResponse>(
    `/api/transcripts/${transcriptId}/prepare`,
    { method: "POST" },
  );
}

export function analyzeTranscript(transcriptId: string) {
  return requestJson<AnalyzeTranscriptResponse>(
    `/api/transcripts/${transcriptId}/analyze`,
    { method: "POST" },
  );
}
