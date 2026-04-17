import "dotenv/config";
import express from "express";
import cors from "cors";
import transcriptRoutes from "./modules/transcripts/transcript.routes";
import taskRoutes from "./modules/tasks/task.routes";

const app = express();
const PORT = process.env.PORT ?? 4000;

app.use(cors());
app.use(express.json());

app.get("/", (_request, response) => {
  response.json({ ok: true, service: "ai-bridge-backend" });
});

app.get("/api/health", (_request, response) => {
  const geminiKey = process.env.GEMINI_API_KEY;
  response.json({
    ok: true,
    llm: {
      provider: process.env.LLM_PROVIDER ?? "gemini (default)",
      model: process.env.LLM_MODEL ?? "gemini-2.0-flash (default)",
      geminiKeyPresent: typeof geminiKey === "string" && geminiKey.length > 0,
      geminiKeyValid:
        typeof geminiKey === "string" &&
        geminiKey.length > 10 &&
        !geminiKey.startsWith("your-"),
      geminiKeyPrefix: typeof geminiKey === "string" ? geminiKey.slice(0, 8) + "..." : null,
    },
  });
});

app.use("/api/transcripts", transcriptRoutes);
app.use("/api/tasks", taskRoutes);

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Backend running on http://localhost:${PORT}`);
  });
}

export default app;
