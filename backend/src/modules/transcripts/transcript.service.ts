import { ConflictError, NotFoundError, UpstreamServiceError, ValidationError } from "../../shared/errors";
import { TranscriptRepository } from "./transcript.repository";
import { TaskRepository } from "../tasks/task.repository";
import { parseTranscript } from "./transcript-parser";
import { extractTasks } from "../ai/task-extractor";
import { findBestMatchingSegment } from "../tasks/segment-matcher";
import type {
  AnalyzeTranscriptResponse,
  CreateTranscriptResponse,
  PrepareTranscriptResponse,
  TranscriptDetailsDto,
} from "./transcript.contracts";

export class TranscriptService {
  constructor(
    private readonly transcriptRepository = new TranscriptRepository(),
    private readonly taskRepository = new TaskRepository(),
  ) {}

  async getTranscriptDetails(transcriptId: string): Promise<TranscriptDetailsDto> {
    const transcript = await this.transcriptRepository.findDetailsById(transcriptId);
    if (!transcript) {
      throw new NotFoundError("Транскрипт не найден.");
    }

    return {
      ...transcript,
      createdAt: transcript.createdAt.toISOString(),
    };
  }

  async createTranscript(rawText: string): Promise<CreateTranscriptResponse> {
    const text = rawText.trim();
    if (!text) {
      throw new ValidationError("Текст транскрипта обязателен.");
    }

    const transcript = await this.transcriptRepository.create(text);
    return { transcriptId: transcript.id };
  }

  async prepareTranscript(transcriptId: string): Promise<PrepareTranscriptResponse> {
    const transcript = await this.transcriptRepository.findById(transcriptId);
    if (!transcript) {
      throw new NotFoundError("Транскрипт не найден.");
    }

    const parsed = await parseTranscript(transcript.rawText);
    await this.transcriptRepository.replacePreparation(transcriptId, parsed);

    return {
      speakerCount: parsed.speakers.length,
      segmentCount: parsed.segments.length,
    };
  }

  async analyzeTranscript(transcriptId: string): Promise<AnalyzeTranscriptResponse> {
    const transcript = await this.transcriptRepository.findForAnalysis(transcriptId);
    if (!transcript) {
      throw new NotFoundError("Транскрипт не найден.");
    }

    if (transcript.segments.length === 0) {
      throw new ConflictError("Сначала подготовьте транскрипт перед запуском анализа.");
    }

    const extraction = await extractTasks(transcript.rawText);
    if (extraction.status === "not_configured") {
      throw new UpstreamServiceError(extraction.message, 503);
    }

    if (extraction.status === "provider_error" || extraction.status === "invalid_response") {
      throw new UpstreamServiceError(extraction.message, 502);
    }

    await this.taskRepository.replaceTranscriptTasks({
      transcriptId,
      tasks: extraction.tasks,
      bindSegmentId: (quote) => findBestMatchingSegment(quote, transcript.segments),
    });

    return {
      taskCount: extraction.tasks.length,
    };
  }
}
