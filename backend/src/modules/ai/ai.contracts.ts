export type ExtractedTaskCandidate = {
  title: string;
  assignee: string | null;
  due: string | null;
  quote: string;
};

export type TaskExtractionResult =
  | { status: "success"; tasks: ExtractedTaskCandidate[] }
  | { status: "not_configured"; message: string }
  | { status: "provider_error"; message: string }
  | { status: "invalid_response"; message: string };
