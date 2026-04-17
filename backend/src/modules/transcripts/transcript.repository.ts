import type { Prisma } from "@prisma/client";
import { prisma } from "../../shared/prisma";
import type { ParsedTranscript } from "./transcript-parser";

const transcriptDetailsSelect = {
  id: true,
  rawText: true,
  createdAt: true,
  segments: {
    orderBy: { orderIndex: "asc" },
    select: {
      id: true,
      orderIndex: true,
      text: true,
      speaker: {
        select: {
          name: true,
        },
      },
    },
  },
  tasks: {
    orderBy: { orderIndex: "asc" },
    select: {
      id: true,
      orderIndex: true,
      title: true,
      assignee: true,
      dueDateOrDueRaw: true,
      quote: true,
      segmentId: true,
    },
  },
} satisfies Prisma.TranscriptSelect;

export class TranscriptRepository {
  async create(rawText: string) {
    return prisma.transcript.create({
      data: { rawText },
      select: { id: true },
    });
  }

  async findById(id: string) {
    return prisma.transcript.findUnique({
      where: { id },
      select: {
        id: true,
        rawText: true,
      },
    });
  }

  async findDetailsById(id: string) {
    return prisma.transcript.findUnique({
      where: { id },
      select: transcriptDetailsSelect,
    });
  }

  async findForAnalysis(id: string) {
    return prisma.transcript.findUnique({
      where: { id },
      select: {
        id: true,
        rawText: true,
        segments: {
          orderBy: { orderIndex: "asc" },
          select: {
            id: true,
            text: true,
            orderIndex: true,
          },
        },
      },
    });
  }

  async replacePreparation(transcriptId: string, parsed: ParsedTranscript) {
    await prisma.$transaction(async (tx) => {
      await tx.transcriptSegment.deleteMany({ where: { transcriptId } });
      await tx.speaker.deleteMany({ where: { transcriptId } });

      if (parsed.speakers.length === 0) {
        return;
      }

      const createdSpeakers = await Promise.all(
        parsed.speakers.map((speaker) =>
          tx.speaker.create({
            data: {
              transcriptId,
              name: speaker.name,
              orderIndex: speaker.orderIndex,
            },
            select: { id: true, name: true },
          }),
        ),
      );

      const speakerIdByName = new Map(
        createdSpeakers.map((speaker) => [speaker.name, speaker.id]),
      );

      await tx.transcriptSegment.createMany({
        data: parsed.segments.map((segment) => ({
          transcriptId,
          speakerId: speakerIdByName.get(segment.speakerName)!,
          orderIndex: segment.orderIndex,
          text: segment.text,
        })),
      });
    });
  }
}
