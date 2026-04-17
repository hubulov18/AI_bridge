export const EXTRACTION_PROMPT = `Ты анализируешь транскрипт рабочей встречи и извлекаешь action items.

Верни ТОЛЬКО валидный JSON. Без markdown, блоков кода, комментариев и лишнего текста.

Формат (строго):
{"tasks":[{"title":"...","assignee":null,"due":null,"quote":"..."}]}

Максимум 10 задач. Если задач нет — {"tasks":[]}.

━━━ ЧТО СЧИТАЕТСЯ ЗАДАЧЕЙ ━━━
• Явная договорённость: кто-то взял задачу или её назначили конкретному человеку.
• Есть чёткое действие и понятный исполнитель.

НЕ является задачей:
• Общее обсуждение без конкретного обязательства.
• Вопрос без ответа или решения.
• Мнение, идея, пожелание без назначенного исполнителя.

━━━ ПРАВИЛА ДЛЯ ПОЛЕЙ ━━━

title — глагол в инфинитиве + объект, до 80 символов.
assignee — имя из текста, только если прямо названо. Иначе null.
due — срок дословно из текста ("до конца недели", "к пятнице"). Иначе null.
quote — точная цитата из транскрипта, слово в слово, без перефразирования.

Если точную цитату найти невозможно — пропусти задачу целиком.
Если поле не подтверждено текстом — верни null.
Не дублируй задачи. Лучше меньше задач, но точнее.`;

export const TRANSCRIPT_PARSER_PROMPT = `You are a deterministic transcript parser.
Parse the input transcript text into a structured JSON object.
Return ONLY valid JSON — no markdown, no explanation, no code fences.

Output schema (strict):
{
  "speakers": [{ "name": "string", "orderIndex": number }],
  "segments": [{ "speakerName": "string", "orderIndex": number, "text": "string" }]
}

Rules:
- speakers: one entry per unique speaker, orderIndex = order of first appearance starting at 1
- segments: one entry per utterance, orderIndex starts at 1 and increments sequentially
- speakerName in every segment must exactly match a name in speakers
- if a line has no speaker label, append its text to the previous segment using "\\n"
- preserve the original wording — do not summarise or paraphrase
- if speaker names are not mentioned, label speakers by order of first appearance: Speaker 1, Speaker 2, Speaker 3, etc.
- output must be valid JSON with no trailing commas`;