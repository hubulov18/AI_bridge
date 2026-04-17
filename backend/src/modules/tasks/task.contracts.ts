export type UpdateTaskRequest = {
  title?: string;
  assignee?: string | null;
  dueDateOrDueRaw?: string | null;
  segmentId?: string | null;
};

export type TaskDto = {
  id: string;
  orderIndex: number;
  title: string;
  assignee: string | null;
  dueDateOrDueRaw: string | null;
  quote: string;
  segmentId: string | null;
};
