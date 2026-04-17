# AI Bridge MVP

MVP для обработки текстовых транскриптов встреч:

- frontend: `Next.js`
- backend: отдельный `Express + TypeScript`
- БД: `Prisma + SQLite` локально
- AI-анализ: внешний LLM API
- экспорт: `Trello` или mock-режим

## Архитектура

Проект разделен на две части:

- root: frontend на `Next.js`
- `backend/`: отдельный backend

Frontend не использует `app/api` routes и обращается к backend по `NEXT_PUBLIC_BACKEND_URL`.

Каноническая Prisma schema:

```bash
prisma/schema.prisma
```

## Локальный запуск

### 1. Frontend

```bash
npm install
cp .env.example .env
```

В `.env`:

```bash
NEXT_PUBLIC_BACKEND_URL="http://localhost:4000"
```

### 2. База

```bash
npm run db:setup
```

### 3. Backend

```bash
cd backend
npm install
cp .env.example .env
npm run prisma:generate
npm run dev
```

### 4. Запуск frontend

В корне проекта:

```bash
npm run dev
```

Адреса:

- frontend: `http://localhost:3000`
- backend: `http://localhost:4000`

## Основные env

### Frontend

```bash
NEXT_PUBLIC_BACKEND_URL="http://localhost:4000"
```

### Backend

Минимально для локальной работы:

```bash
DATABASE_URL="file:../prisma/dev.db"
GEMINI_API_KEY="..."
```

Дополнительно:

```bash
LLM_PROVIDER="gemini"
LLM_MODEL="gemini-2.0-flash"
TRELLO_API_KEY="..."
TRELLO_TOKEN="..."
TRELLO_LIST_ID="..."
TRELLO_MEMBER_MAP='{"Маша":"member_id"}'
```

## Полезные команды

### Root

```bash
npm run dev
npm run build
npm run db:setup
npm run db:migrate
npm run prisma:generate
```

### Backend

```bash
cd backend
npm run dev
npm run build
npm run start
```