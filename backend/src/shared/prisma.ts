import "dotenv/config";
import { PrismaLibSQL } from "@prisma/adapter-libsql";
import { PrismaClient } from "@prisma/client";

function resolveDatabaseUrl() {
  return process.env.TURSO_DATABASE_URL ?? process.env.DATABASE_URL;
}

const databaseUrl = resolveDatabaseUrl();

if (!databaseUrl) {
  throw new Error(
    "Database URL is missing. Set TURSO_DATABASE_URL or DATABASE_URL.",
  );
}

const adapter = new PrismaLibSQL(
  {
    url: databaseUrl,
    authToken: process.env.TURSO_AUTH_TOKEN,
  },
  {
    // Preserve compatibility with the existing local SQLite data layout.
    timestampFormat: "unixepoch-ms",
  },
);

export const prisma = new PrismaClient({
  adapter,
  log: ["error"],
});
