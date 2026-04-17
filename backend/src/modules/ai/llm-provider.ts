export interface TaskExtractionProvider {
  isConfigured(): boolean;
  extract(transcriptText: string): Promise<string>;
}

export function isRealKey(key: string | undefined): key is string {
  return typeof key === "string" && key.length > 10 && !key.startsWith("your-");
}
