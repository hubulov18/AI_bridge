import type { TaskView } from "./tasks";

export type SegmentView = {
  id: string;
  orderIndex: number;
  text: string;
  speaker: {
    name: string;
  };
};

export type TranscriptDetails = {
  id: string;
  rawText: string;
  createdAt: string;
  segments: SegmentView[];
  tasks: TaskView[];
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
