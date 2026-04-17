export function parseDueDate(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const s = raw.trim().toLowerCase();

  const dmy = s.match(/\b(\d{1,2})[./](\d{1,2})[./](\d{4})\b/);
  if (dmy) {
    const [, d, m, y] = dmy;
    const date = new Date(Number(y), Number(m) - 1, Number(d), 23, 59, 0);
    if (isValidDate(date)) return date.toISOString();
  }

  const ymd = s.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (ymd) {
    const [, y, m, d] = ymd;
    const date = new Date(Number(y), Number(m) - 1, Number(d), 23, 59, 0);
    if (isValidDate(date)) return date.toISOString();
  }

  const dayNumber = matchDayOfWeek(s);
  if (dayNumber !== null) {
    return nextWeekday(dayNumber).toISOString();
  }

  if (
    /конец.*(недел|week)/.test(s) ||
    /end of.*(week)/.test(s) ||
    /до конца недел/.test(s)
  ) {
    return nextWeekday(0).toISOString();
  }

  if (
    /следующ.*недел/.test(s) ||
    /next week/.test(s) ||
    /на следующей недел/.test(s)
  ) {
    return nextWeekday(1).toISOString();
  }

  const weeks = s.match(/(?:через\s+|in\s+)?(\d+|одн|дв|тр|четыр|one|two|three|four)\s*(?:недел|week)/);
  if (weeks) {
    const count = wordToNumber(weeks[1]) ?? Number(weeks[1]);
    if (!Number.isNaN(count) && count > 0 && count <= 52) {
      return addDays(count * 7).toISOString();
    }
  }

  const days = s.match(/(?:через\s+|in\s+)?(\d+|одн|дв|тр|четыр|one|two|three|four|five|six|seven)\s*(?:дн|day)/);
  if (days) {
    const count = wordToNumber(days[1]) ?? Number(days[1]);
    if (!Number.isNaN(count) && count > 0 && count <= 365) {
      return addDays(count).toISOString();
    }
  }

  if (/\bзавтра\b/.test(s) || /\btomorrow\b/.test(s)) return addDays(1).toISOString();
  if (/\bпослезавтра\b/.test(s) || /\bday after tomorrow\b/.test(s)) return addDays(2).toISOString();
  if (/\bсегодня\b/.test(s) || /\btoday\b/.test(s)) return addDays(0).toISOString();

  return null;
}

function isValidDate(value: Date): boolean {
  return !Number.isNaN(value.getTime());
}

function addDays(days: number): Date {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(23, 59, 0, 0);
  return date;
}

function nextWeekday(target: number): Date {
  const now = new Date();
  const today = now.getDay();
  let delta = target - today;
  if (delta < 0) delta += 7;
  return addDays(delta);
}

const DAY_PATTERNS: [RegExp, number][] = [
  [/понедельник|monday/, 1],
  [/вторник|tuesday/, 2],
  [/среду?|wednesday/, 3],
  [/четверг|thursday/, 4],
  [/пятниц|friday/, 5],
  [/суббот|saturday/, 6],
  [/воскресень|воскресение|sunday/, 0],
];

function matchDayOfWeek(value: string): number | null {
  for (const [pattern, day] of DAY_PATTERNS) {
    if (pattern.test(value)) return day;
  }
  return null;
}

const WORD_NUMBERS: Record<string, number> = {
  одн: 1, one: 1,
  дв: 2, two: 2,
  тр: 3, three: 3,
  четыр: 4, four: 4,
  five: 5, six: 6, seven: 7,
};

function wordToNumber(word: string): number | null {
  const key = Object.keys(WORD_NUMBERS).find((candidate) => word.startsWith(candidate));
  return key !== undefined ? WORD_NUMBERS[key] : null;
}
