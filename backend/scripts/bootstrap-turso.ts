import "dotenv/config";
import fs from "node:fs/promises";
import path from "node:path";
import { PrismaLibSQL } from "@prisma/adapter-libsql";
import { PrismaClient } from "@prisma/client";

function splitSqlStatements(sql: string) {
  return sql
    .split(/;\s*\n/g)
    .map((statement) => statement.trim())
    .filter(Boolean);
}

async function main() {
  const tursoUrl = process.env.TURSO_DATABASE_URL;
  if (!tursoUrl) {
    throw new Error("TURSO_DATABASE_URL is missing.");
  }

  const adapter = new PrismaLibSQL(
    {
      url: tursoUrl,
      authToken: process.env.TURSO_AUTH_TOKEN,
    },
    {
      timestampFormat: "unixepoch-ms",
    },
  );

  const prisma = new PrismaClient({ adapter, log: ["error"] });

  try {
    const migrationsRoot = path.resolve(process.cwd(), "../prisma/migrations");
    const migrationDirs = (await fs.readdir(migrationsRoot)).sort();

    for (const dir of migrationDirs) {
      const migrationPath = path.join(migrationsRoot, dir, "migration.sql");
      const sql = await fs.readFile(migrationPath, "utf8");
      const statements = splitSqlStatements(sql);

      for (const statement of statements) {
        try {
          await prisma.$executeRawUnsafe(statement);
        } catch (error) {
          const message =
            error instanceof Error ? error.message : "Unknown SQL error";

          if (
            message.includes("already exists") ||
            message.includes("duplicate column name")
          ) {
            continue;
          }

          throw error;
        }
      }
    }

    console.log("Turso schema bootstrap completed.");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
