export type TrelloCardPayload = {
  name: string;
  desc: string;
  due: null;
  idMembers: string[];
};

export type TrelloSuccess = {
  taskId: string;
  cardId: string;
  url: string;
};

export type TrelloFailed = {
  taskId: string;
  error: string;
};

export type ExportResponse =
  | { mode: "mock"; payload: TrelloCardPayload[] }
  | { mode: "real"; success: TrelloSuccess[]; failed: TrelloFailed[] };
