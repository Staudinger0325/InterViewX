import cors from "cors";
import express from "express";
import multer from "multer";
import { SERVER_PORT } from "./config.js";
import { createSession, finishSession, handleCandidateMessage, handleCandidateMessageStream } from "./agents.js";
import { getArchive, listArchives, loginProfile, saveArchive, toArchiveDetail, toArchiveRecord } from "./archive.js";
import { advanceCodingQuestion, finishCodingPhase, requestCodingHint, startCodingQuestion, submitCodingAnswer } from "./coding.js";
import { phaseProgress } from "./flow.js";
import { createLipCue } from "./lipsync.js";
import { parseSupplementalMaterialPdfs } from "./materials.js";
import { getPracticeCatalog, handlePracticeAnswer, startPracticeSession } from "./practice.js";
import { parseResumePdf } from "./resume.js";
import { synthesizeSpeech } from "./tts.js";
import type { ArchiveSnapshot, CandidateInput, InterviewSession, OwnerMode } from "./types.js";

const app = express();
const sessions = new Map<string, InterviewSession>();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 12 * 1024 * 1024
  }
});

app.use(cors());
app.use(express.json({ limit: "5mb" }));

app.get("/api/health", (_request, response) => {
  response.json({ ok: true, service: "interviewx-api" });
});

app.post("/api/auth/login", async (request, response) => {
  try {
    const profile = await loginProfile({
      displayName: typeof request.body?.displayName === "string" ? request.body.displayName : undefined,
      username: typeof request.body?.username === "string" ? request.body.username : undefined,
      password: typeof request.body?.password === "string" ? request.body.password : undefined,
      mode: request.body?.mode === "guest" ? "guest" : "user",
      userId: typeof request.body?.userId === "string" ? request.body.userId : undefined
    });
    response.json({ profile });
  } catch (error) {
    response.status(500).json({ error: serializeError(error) });
  }
});

app.get("/api/archive", async (request, response) => {
  try {
    const ownerId = String(request.query.ownerId ?? "");
    const ownerMode = normalizeOwnerMode(String(request.query.ownerMode ?? "user"));
    if (!ownerId) {
      response.status(400).json({ error: "ownerId is required." });
      return;
    }
    const archives = await listArchives(ownerId, ownerMode);
    response.json({ archives: archives.map(toArchiveRecord) });
  } catch (error) {
    response.status(500).json({ error: serializeError(error) });
  }
});

app.post("/api/archive/save", async (request, response) => {
  try {
    const ownerId = String(request.body?.ownerId ?? "");
    const ownerMode = normalizeOwnerMode(String(request.body?.ownerMode ?? "user"));
    const snapshot = request.body?.snapshot as ArchiveSnapshot | undefined;
    if (!ownerId || !snapshot?.appState || !Array.isArray(snapshot.transcript)) {
      response.status(400).json({ error: "ownerId and snapshot are required." });
      return;
    }
    const sessionId =
      typeof snapshot.appState.sessionId === "string"
        ? snapshot.appState.sessionId
        : typeof request.body?.sessionId === "string"
          ? request.body.sessionId
          : "";
    const serverSession = sessionId ? sessions.get(sessionId) : undefined;
    const archive = await saveArchive({
      ownerId,
      ownerMode,
      archiveId: typeof request.body?.archiveId === "string" ? request.body.archiveId : undefined,
      title: typeof request.body?.title === "string" ? request.body.title : undefined,
      roleId: typeof request.body?.roleId === "string" ? request.body.roleId : serverSession?.roleId,
      status: request.body?.status === "finished" ? "finished" : "paused",
      stage: typeof request.body?.stage === "string" ? request.body.stage : undefined,
      summary: typeof request.body?.summary === "string" ? request.body.summary : undefined,
      snapshot,
      serverSession
    });
    response.json({ archive: toArchiveRecord(archive) });
  } catch (error) {
    response.status(500).json({ error: serializeError(error) });
  }
});

app.get("/api/archive/:archiveId", async (request, response) => {
  try {
    const ownerId = String(request.query.ownerId ?? "");
    const ownerMode = normalizeOwnerMode(String(request.query.ownerMode ?? "user"));
    if (!ownerId) {
      response.status(400).json({ error: "ownerId is required." });
      return;
    }
    const archive = await getArchive(request.params.archiveId, ownerId, ownerMode);
    if (!archive) {
      response.status(404).json({ error: "Archive not found." });
      return;
    }
    response.json({ archive: toArchiveDetail(archive) });
  } catch (error) {
    response.status(500).json({ error: serializeError(error) });
  }
});

app.post("/api/archive/:archiveId/resume", async (request, response) => {
  try {
    const ownerId = String(request.body?.ownerId ?? "");
    const ownerMode = normalizeOwnerMode(String(request.body?.ownerMode ?? "user"));
    if (!ownerId) {
      response.status(400).json({ error: "ownerId is required." });
      return;
    }
    const archive = await getArchive(request.params.archiveId, ownerId, ownerMode);
    if (!archive) {
      response.status(404).json({ error: "Archive not found." });
      return;
    }
    if (archive.serverSession) {
      sessions.set(archive.serverSession.id, archive.serverSession);
    }
    response.json({ archive: toArchiveDetail(archive), sessionRestored: Boolean(archive.serverSession) });
  } catch (error) {
    response.status(500).json({ error: serializeError(error) });
  }
});

app.get("/api/practice/catalog", (_request, response) => {
  response.json({ roles: getPracticeCatalog() });
});

app.post("/api/practice/session", (request, response) => {
  try {
    const practice = startPracticeSession({
      roleId: typeof request.body?.roleId === "string" ? request.body.roleId : "post_training_algorithm",
      moduleId: String(request.body?.moduleId ?? ""),
      candidatePacket: request.body?.candidatePacket,
      supplementalMaterials: Array.isArray(request.body?.supplementalMaterials) ? request.body.supplementalMaterials : []
    });
    response.json({ practice });
  } catch (error) {
    response.status(500).json({ error: serializeError(error) });
  }
});

app.post("/api/practice/:practiceId/message", async (request, response) => {
  try {
    const answer = String(request.body?.answer ?? "").trim();
    if (!answer) {
      response.status(400).json({ error: "answer is required." });
      return;
    }
    const result = await handlePracticeAnswer(request.params.practiceId, answer);
    response.json(result);
  } catch (error) {
    response.status(500).json({ error: serializeError(error) });
  }
});

app.post("/api/resume/parse", upload.single("resume"), async (request, response) => {
  try {
    if (!request.file) {
      response.status(400).json({ error: "resume PDF file is required." });
      return;
    }
    const isPdf =
      request.file.mimetype === "application/pdf" ||
      request.file.originalname.toLowerCase().endsWith(".pdf") ||
      request.file.buffer.subarray(0, 4).toString("utf8") === "%PDF";
    if (!isPdf) {
      response.status(400).json({ error: "Only PDF resumes are supported." });
      return;
    }

    const result = await parseResumePdf({
      buffer: request.file.buffer,
      filename: request.file.originalname,
      jobDescription: String(request.body?.jobDescription ?? ""),
      roleId: String(request.body?.roleId ?? "post_training_algorithm")
    });

    response.json({
      candidatePacket: result.candidatePacket,
      resumeText: result.resumeText,
      textPreview: result.textPreview,
      providerStatus: result.providerStatus,
      providerError: result.providerError,
      warnings: result.warnings
    });
  } catch (error) {
    response.status(500).json({ error: serializeError(error) });
  }
});

app.post("/api/materials/parse", upload.array("materials", 8), async (request, response) => {
  try {
    const files = Array.isArray(request.files) ? request.files : [];
    if (!files.length) {
      response.status(400).json({ error: "At least one supplemental PDF file is required." });
      return;
    }
    const invalid = files.find((file) => !isPdfUpload(file));
    if (invalid) {
      response.status(400).json({ error: `Only PDF materials are supported: ${invalid.originalname}` });
      return;
    }

    const result = await parseSupplementalMaterialPdfs({
      files: files.map((file) => ({ buffer: file.buffer, filename: file.originalname })),
      jobDescription: String(request.body?.jobDescription ?? ""),
      roleId: String(request.body?.roleId ?? "post_training_algorithm")
    });

    response.json({
      materials: result.materials,
      providerStatus: result.providerStatus,
      providerError: result.providerError,
      warnings: result.warnings
    });
  } catch (error) {
    response.status(500).json({ error: serializeError(error) });
  }
});

app.post("/api/tts", async (request, response) => {
  try {
    const text = String(request.body?.text ?? "").trim();
    if (!text) {
      response.status(400).json({ error: "text is required." });
      return;
    }

    const result = await synthesizeSpeech({
      text,
      behavior: typeof request.body?.behavior === "string" ? request.body.behavior : undefined
    });
    if (!result.ok || !result.audio) {
      response.status(502).json({ error: result.error ?? "TTS failed." });
      return;
    }

    response.setHeader("Content-Type", result.contentType ?? "audio/mpeg");
    response.setHeader("Cache-Control", "no-store");
    if (result.requestId) {
      response.setHeader("X-TTS-Request-ID", result.requestId);
    }
    if (result.firstPacketMs !== undefined) {
      response.setHeader("X-TTS-First-Packet-Ms", String(result.firstPacketMs));
    }
    response.send(result.audio);
  } catch (error) {
    response.status(500).json({ error: serializeError(error) });
  }
});

app.post("/api/interview/session", async (request, response) => {
  try {
    const input = request.body as Partial<CandidateInput>;
    if (!input.jobDescription || (!input.candidateProfile && !input.candidatePacket)) {
      response.status(400).json({ error: "candidateProfile or candidatePacket, and jobDescription are required." });
      return;
    }

    const result = await createSession({
      candidateProfile: input.candidateProfile === undefined ? undefined : String(input.candidateProfile),
      candidatePacket: input.candidatePacket,
      supplementalMaterials: Array.isArray(input.supplementalMaterials) ? input.supplementalMaterials : [],
      jobDescription: String(input.jobDescription),
      maxTurns: Number(input.maxTurns ?? 22),
      roleId: String(input.roleId ?? "post_training_algorithm")
    });
    sessions.set(result.session.id, result.session);

    response.json({
      sessionId: result.session.id,
      plan: result.session.plan,
      candidatePacket: result.session.candidatePacket,
      firstQuestion: result.firstQuestion,
      phase: result.session.flow.phase,
      stage: result.session.plan.stages[0]?.name ?? "自我介绍",
      memory: result.session.memory,
      flow: result.session.flow,
      phaseProgress: phaseProgress(result.session),
      avatar: { behavior: result.behavior, intensity: 0.62, gaze: "direct", pose: "neutral" },
      behavior: result.behavior,
      lipCue: result.lipCue,
      providerStatus: result.providerStatus,
      providerError: result.providerError
    });
  } catch (error) {
    response.status(500).json({ error: serializeError(error) });
  }
});

app.post("/api/interview/:sessionId/message/stream", async (request, response) => {
  try {
    const session = sessions.get(request.params.sessionId);
    if (!session) {
      response.status(404).json({ error: "Session not found." });
      return;
    }

    const answer = String(request.body?.answer ?? "").trim();
    if (!answer) {
      response.status(400).json({ error: "answer is required." });
      return;
    }

    response.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no"
    });

    for await (const event of handleCandidateMessageStream(session, answer)) {
      if (event.type === "token") {
        writeSse(response, "token", { token: event.token });
      } else if (event.type === "avatar" && event.avatar) {
        writeSse(response, "avatar", { avatar: event.avatar, behavior: event.avatar.behavior });
      } else if (event.type === "final" && event.result) {
        sessions.set(session.id, session);
        writeSse(response, "final", {
          reply: event.result.interviewerReply,
          isFollowUp: event.result.isFollowUp,
          stage: event.result.stage,
          phase: event.result.phase,
          interviewIntent: event.result.interviewIntent,
          evidenceTarget: event.result.evidenceTarget,
          resumeAnchor: event.result.resumeAnchor,
          avatar: event.result.avatar,
          behavior: event.result.behavior,
          shouldFinish: event.result.shouldFinish || session.turn >= session.maxTurns,
          lipCue: createLipCue(event.result.interviewerReply),
          memory: session.memory,
          coding: session.coding,
          flow: session.flow,
          phaseProgress: phaseProgress(session),
          providerStatus: event.providerStatus,
          providerError: event.providerError
        });
      } else if (event.type === "error") {
        writeSse(response, "error", { error: event.providerError ?? "stream error" });
      }
    }
    response.end();
  } catch (error) {
    if (!response.headersSent) {
      response.status(500).json({ error: serializeError(error) });
      return;
    }
    writeSse(response, "error", { error: serializeError(error) });
    response.end();
  }
});

app.post("/api/interview/:sessionId/message", async (request, response) => {
  try {
    const session = sessions.get(request.params.sessionId);
    if (!session) {
      response.status(404).json({ error: "Session not found." });
      return;
    }

    const answer = String(request.body?.answer ?? "").trim();
    if (!answer) {
      response.status(400).json({ error: "answer is required." });
      return;
    }

    const result = await handleCandidateMessage(session, answer);
    sessions.set(session.id, result.session);
    response.json({
      reply: result.reply,
      isFollowUp: result.isFollowUp,
      stage: result.stage,
      phase: result.phase,
      interviewIntent: result.interviewIntent,
      evidenceTarget: result.evidenceTarget,
      resumeAnchor: result.resumeAnchor,
      avatar: result.avatar,
      behavior: result.behavior,
      shouldFinish: result.shouldFinish,
      lipCue: result.lipCue,
      memory: result.session.memory,
      coding: result.session.coding,
      flow: result.session.flow,
      phaseProgress: phaseProgress(result.session),
      providerStatus: result.providerStatus,
      providerError: result.providerError
    });
  } catch (error) {
    response.status(500).json({ error: serializeError(error) });
  }
});

app.post("/api/interview/:sessionId/coding/start", async (request, response) => {
  try {
    const session = sessions.get(request.params.sessionId);
    if (!session) {
      response.status(404).json({ error: "Session not found." });
      return;
    }
    if (!ensureCodingPhase(session, response)) {
      return;
    }
    const coding = startCodingQuestion(session);
    sessions.set(session.id, session);
    response.json({ coding });
  } catch (error) {
    response.status(500).json({ error: serializeError(error) });
  }
});

app.post("/api/interview/:sessionId/coding/hint", async (request, response) => {
  try {
    const session = sessions.get(request.params.sessionId);
    if (!session) {
      response.status(404).json({ error: "Session not found." });
      return;
    }
    if (!ensureCodingPhase(session, response)) {
      return;
    }
    const code = String(request.body?.code ?? "");
    const elapsedSec = Number(request.body?.elapsedSec ?? 0);
    const hint = await requestCodingHint(session, code, elapsedSec);
    sessions.set(session.id, session);
    response.json({ coding: session.coding, hint });
  } catch (error) {
    response.status(500).json({ error: serializeError(error) });
  }
});

app.post("/api/interview/:sessionId/coding/submit", async (request, response) => {
  try {
    const session = sessions.get(request.params.sessionId);
    if (!session) {
      response.status(404).json({ error: "Session not found." });
      return;
    }
    if (!ensureCodingPhase(session, response)) {
      return;
    }
    const code = String(request.body?.code ?? "");
    const elapsedSec = Number(request.body?.elapsedSec ?? 0);
    const evaluation = await submitCodingAnswer(session, code, elapsedSec);
    sessions.set(session.id, session);
    response.json({ coding: session.coding, evaluation });
  } catch (error) {
    response.status(500).json({ error: serializeError(error) });
  }
});

app.post("/api/interview/:sessionId/coding/next", async (request, response) => {
  try {
    const session = sessions.get(request.params.sessionId);
    if (!session) {
      response.status(404).json({ error: "Session not found." });
      return;
    }
    if (!ensureCodingPhase(session, response)) {
      return;
    }
    const coding = advanceCodingQuestion(session);
    sessions.set(session.id, session);
    response.json({ coding });
  } catch (error) {
    response.status(500).json({ error: serializeError(error) });
  }
});

app.post("/api/interview/:sessionId/coding/finish", async (request, response) => {
  try {
    const session = sessions.get(request.params.sessionId);
    if (!session) {
      response.status(404).json({ error: "Session not found." });
      return;
    }
    if (!ensureCodingPhase(session, response)) {
      return;
    }
    const result = finishCodingPhase(session);
    sessions.set(session.id, session);
    response.json({
      coding: result.coding,
      reply: result.reply,
      behavior: "encourage",
      avatar: { behavior: "encourage", intensity: 0.58, gaze: "direct", pose: "lean_back" },
      lipCue: createLipCue(result.reply),
      flow: session.flow,
      phaseProgress: phaseProgress(session)
    });
  } catch (error) {
    response.status(500).json({ error: serializeError(error) });
  }
});

app.post("/api/interview/:sessionId/finish", async (request, response) => {
  try {
    const session = sessions.get(request.params.sessionId);
    if (!session) {
      response.status(404).json({ error: "Session not found." });
      return;
    }

    const result = await finishSession(session);
    sessions.set(session.id, session);
    response.json({
      report: result.report,
      behavior: result.behavior,
      avatar: { behavior: result.behavior, intensity: 0.62, gaze: "direct", pose: "lean_back" },
      lipCue: result.lipCue,
      flow: session.flow,
      phaseProgress: phaseProgress(session),
      providerStatus: result.providerStatus,
      providerError: result.providerError
    });
  } catch (error) {
    response.status(500).json({ error: serializeError(error) });
  }
});

app.listen(SERVER_PORT, () => {
  console.log(`InterViewX API listening on http://localhost:${SERVER_PORT}`);
});

function serializeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function isPdfUpload(file: Express.Multer.File): boolean {
  return (
    file.mimetype === "application/pdf" ||
    file.originalname.toLowerCase().endsWith(".pdf") ||
    file.buffer.subarray(0, 4).toString("utf8") === "%PDF"
  );
}

function ensureCodingPhase(session: InterviewSession, response: express.Response): boolean {
  if (session.flow.phase === "coding_oral") {
    return true;
  }
  response.status(409).json({ error: "当前不在算法编程环节，不能操作编程题。" });
  return false;
}

function normalizeOwnerMode(value: string): OwnerMode {
  return value === "guest" ? "guest" : "user";
}

function writeSse(response: express.Response, event: string, data: unknown): void {
  response.write(`event: ${event}\n`);
  response.write(`data: ${JSON.stringify(data)}\n\n`);
}
