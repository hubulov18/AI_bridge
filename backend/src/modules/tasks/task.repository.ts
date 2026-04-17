import { prisma } from "../../shared/prisma";
import type { ExtractedTaskCandidate } from "../ai/ai.contracts";

export class TaskRepository {
  async replaceTranscriptTasks(params: {
    transcriptId: string;
    tasks: ExtractedTaskCandidate[];
    bindSegmentId: (quote: string) => string | null;
  }) {
    const { transcriptId, tasks, bindSegmentId } = params;

    await prisma.$transaction(async (tx) => {
      await tx.extractedTask.deleteMany({
        where: { transcriptId },
      });

      if (tasks.length === 0) {
        return;
      }

      await tx.extractedTask.createMany({
        data: tasks.map((task, index) => ({
          transcriptId,
          orderIndex: index + 1,
          title: task.title,
          assignee: task.assignee,
          dueDateOrDueRaw: task.due,
          quote: task.quote,
          segmentId: bindSegmentId(task.quote),
        })),
      });
    });
  }

  async findByIds(ids: string[]) {
    return prisma.extractedTask.findMany({
      where: { id: { in: ids } },
      select: {
        id: true,
        title: true,
        quote: true,
        transcriptId: true,
        assignee: true,
        dueDateOrDueRaw: true,
      },
      orderBy: { orderIndex: "asc" },
    });
  }

  async findTranscriptId(taskId: string) {
    return prisma.extractedTask.findUnique({
      where: { id: taskId },
      select: { transcriptId: true },
    });
  }

  async findSegmentTranscriptId(segmentId: string) {
    return prisma.transcriptSegment.findUnique({
      where: { id: segmentId },
      select: { transcriptId: true },
    });
  }

  async update(taskId: string, data: {
    title?: string;
    assignee?: string | null;
    dueDateOrDueRaw?: string | null;
    segmentId?: string | null;
  }) {
    return prisma.extractedTask.update({
      where: { id: taskId },
      data,
      select: {
        id: true,
        orderIndex: true,
        title: true,
        assignee: true,
        dueDateOrDueRaw: true,
        quote: true,
        segmentId: true,
      },
    });
  }
}
