export function parseMemberMap(): Record<string, string> {
  const raw = process.env.TRELLO_MEMBER_MAP;
  if (!raw) return {};

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      console.warn("[trello-member-map] TRELLO_MEMBER_MAP is not a JSON object — ignored");
      return {};
    }

    const map: Record<string, string> = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof value === "string") {
        map[key.trim().toLowerCase()] = value;
      }
    }
    return map;
  } catch {
    console.warn("[trello-member-map] Failed to parse TRELLO_MEMBER_MAP — ignored");
    return {};
  }
}

export function resolveMemberIds(
  assignee: string | null | undefined,
  map: Record<string, string>,
): string[] {
  if (!assignee) return [];
  const key = assignee.trim().toLowerCase();
  if (!key) return [];

  if (map[key]) return [map[key]];

  const partialKey = Object.keys(map).find(
    (candidate) => candidate.startsWith(key) || key.startsWith(candidate),
  );

  return partialKey ? [map[partialKey]] : [];
}
