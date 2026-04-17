export type TranscriptSegmentDto = {
  id: string;
  orderIndex: number;
  text: string;
  speaker: {
    name: string;
  };
};

export type ExtractedTaskDto = {
  id: string;
  orderIndex: number;
  title: string;
  assignee: string | null;
  dueDateOrDueRaw: string | null;
  quote: string;
  segmentId: string | null;
};

export type TranscriptDetailsDto = {
  id: string;
  rawText: string;
  createdAt: string;
  segments: TranscriptSegmentDto[];
  tasks: ExtractedTaskDto[];
};

export type CreateTranscriptRequest = {
  text?: string;
};

export type CreateTranscriptResponse = {
  transcriptId: string;
};

export type PrepareTranscriptResponse = {
  speakerCount: number;
  segmentCount: number;
};

export type AnalyzeTranscriptResponse = {
  taskCount: number;
};
