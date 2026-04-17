-- CreateTable
CREATE TABLE "ExtractedTask" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "transcriptId" TEXT NOT NULL,
    "orderIndex" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "assignee" TEXT,
    "dueDateOrDueRaw" TEXT,
    "quote" TEXT NOT NULL,
    CONSTRAINT "ExtractedTask_transcriptId_fkey" FOREIGN KEY ("transcriptId") REFERENCES "Transcript" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "ExtractedTask_transcriptId_orderIndex_idx" ON "ExtractedTask"("transcriptId", "orderIndex");
