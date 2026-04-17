import { Router } from "express";
import { sendError } from "../../shared/http";
import { TranscriptService } from "./transcript.service";
import type { CreateTranscriptRequest } from "./transcript.contracts";

const transcriptService = new TranscriptService();
const router = Router();

router.get("/:transcriptId", async (request, response) => {
  try {
    const transcript = await transcriptService.getTranscriptDetails(String(request.params.transcriptId));
    response.json(transcript);
  } catch (error) {
    sendError(response, error);
  }
});

router.post("/", async (request, response) => {
  try {
    const body = request.body as CreateTranscriptRequest;
    const result = await transcriptService.createTranscript(body.text ?? "");
    response.status(201).json(result);
  } catch (error) {
    sendError(response, error);
  }
});

router.post("/:transcriptId/prepare", async (request, response) => {
  try {
    const result = await transcriptService.prepareTranscript(String(request.params.transcriptId));
    response.json(result);
  } catch (error) {
    sendError(response, error);
  }
});

router.post("/:transcriptId/analyze", async (request, response) => {
  try {
    const result = await transcriptService.analyzeTranscript(String(request.params.transcriptId));
    response.json(result);
  } catch (error) {
    sendError(response, error);
  }
});

export default router;
