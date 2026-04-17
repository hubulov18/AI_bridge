import "dotenv/config";
import path from "node:path";
import { PrismaLibSQL } from "@prisma/adapter-libsql";
import { PrismaClient } from "@prisma/client";

function createPrisma(url: string, authToken?: string) {
  const adapter = new PrismaLibSQL(
    {
      url,
      authToken,
    },
    {
      timestampFormat: "unixepoch-ms",
    },
  );

  return new PrismaClient({ adapter, log: ["error"] });
}

async function main() {
  const tursoUrl = process.env.TURSO_DATABASE_URL;
  if (!tursoUrl) {
    throw new Error("TURSO_DATABASE_URL is missing.");
  }

  const localPath = path.resolve(process.cwd(), "../prisma/dev.db");
  const localUrl = `file:${localPath}`;

  const local = createPrisma(localUrl);
  const remote = createPrisma(tursoUrl, process.env.TURSO_AUTH_TOKEN);

  try {
    const [transcripts, speakers, segments, tasks] = await Promise.all([
      local.transcript.findMany(),
      local.speaker.findMany(),
      local.transcriptSegment.findMany(),
      local.extractedTask.findMany(),
    ]);

    await remote.extractedTask.deleteMany();
    await remote.transcriptSegment.deleteMany();
    await remote.speaker.deleteMany();
    await remote.transcript.deleteMany();

    if (transcripts.length > 0) {
      await remote.transcript.createMany({ data: transcripts });
    }

    if (speakers.length > 0) {
      await remote.speaker.createMany({ data: speakers });
    }

    if (segments.length > 0) {
      await remote.transcriptSegment.createMany({ data: segments });
    }

    if (tasks.length > 0) {
      await remote.extractedTask.createMany({ data: tasks });
    }

    console.log(
      `Synced ${transcripts.length} transcripts, ${speakers.length} speakers, ${segments.length} segments, ${tasks.length} tasks to Turso.`,
    );
  } finally {
    await Promise.all([local.$disconnect(), remote.$disconnect()]);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
