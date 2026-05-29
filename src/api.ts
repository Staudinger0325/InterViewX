import type {
  AvatarControl,
  ArchiveDetailResponse,
  ArchiveListResponse,
  ArchiveSaveResponse,
  ArchiveSnapshot,
  CandidatePacket,
  CodingHintResponse,
  CodingFinishResponse,
  CodingNextResponse,
  CodingStartResponse,
  CodingSubmitResponse,
  FinishResponse,
  MaterialsParseResponse,
  MessageResponse,
  OwnerMode,
  PracticeCatalogResponse,
  PracticeStartResponse,
  PracticeTurnResponse,
  ResumeParseResponse,
  SessionResponse,
  SupplementalMaterial,
  UserProfile
} from "./types";

async function postJson<T>(url: string, body?: unknown): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(payload?.error ?? `Request failed with status ${response.status}`);
  }

  return (await response.json()) as T;
}

export function startSession(input: {
  candidateProfile?: string;
  candidatePacket?: CandidatePacket;
  supplementalMaterials?: SupplementalMaterial[];
  jobDescription: string;
  maxTurns: number;
  roleId?: string;
}): Promise<SessionResponse> {
  return postJson<SessionResponse>("/api/interview/session", input);
}

export function loginProfile(input: {
  displayName?: string;
  username?: string;
  password?: string;
  mode: OwnerMode;
  userId?: string;
}): Promise<{ profile: UserProfile }> {
  return postJson<{ profile: UserProfile }>("/api/auth/login", input);
}

export async function listArchives(ownerId: string, ownerMode: OwnerMode): Promise<ArchiveListResponse> {
  const params = new URLSearchParams({ ownerId, ownerMode });
  const response = await fetch(`/api/archive?${params.toString()}`);
  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(payload?.error ?? `Archive list failed with status ${response.status}`);
  }
  return (await response.json()) as ArchiveListResponse;
}

export function saveArchive(input: {
  ownerId: string;
  ownerMode: OwnerMode;
  title?: string;
  status: "paused" | "finished";
  stage: string;
  roleId: string;
  snapshot: ArchiveSnapshot;
  sessionId?: string | null;
}): Promise<ArchiveSaveResponse> {
  return postJson<ArchiveSaveResponse>("/api/archive/save", input);
}

export function resumeArchive(
  archiveId: string,
  ownerId: string,
  ownerMode: OwnerMode
): Promise<ArchiveDetailResponse> {
  return postJson<ArchiveDetailResponse>(`/api/archive/${archiveId}/resume`, { ownerId, ownerMode });
}

export async function getPracticeCatalog(): Promise<PracticeCatalogResponse> {
  const response = await fetch("/api/practice/catalog");
  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(payload?.error ?? `Practice catalog failed with status ${response.status}`);
  }
  return (await response.json()) as PracticeCatalogResponse;
}

export function startPractice(input: {
  roleId: string;
  moduleId: string;
  candidatePacket?: CandidatePacket;
  supplementalMaterials?: SupplementalMaterial[];
}): Promise<PracticeStartResponse> {
  return postJson<PracticeStartResponse>("/api/practice/session", input);
}

export function sendPracticeAnswer(practiceId: string, answer: string): Promise<PracticeTurnResponse> {
  return postJson<PracticeTurnResponse>(`/api/practice/${practiceId}/message`, { answer });
}

export async function parseResumePdf(file: File, jobDescription: string, roleId: string): Promise<ResumeParseResponse> {
  const formData = new FormData();
  formData.append("resume", file);
  formData.append("jobDescription", jobDescription);
  formData.append("roleId", roleId);

  const response = await fetch("/api/resume/parse", {
    method: "POST",
    body: formData
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(payload?.error ?? `Resume parse failed with status ${response.status}`);
  }

  return (await response.json()) as ResumeParseResponse;
}

export async function parseSupplementalMaterials(
  files: File[],
  jobDescription: string,
  roleId: string
): Promise<MaterialsParseResponse> {
  const formData = new FormData();
  files.forEach((file) => formData.append("materials", file));
  formData.append("jobDescription", jobDescription);
  formData.append("roleId", roleId);

  const response = await fetch("/api/materials/parse", {
    method: "POST",
    body: formData
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(payload?.error ?? `Materials parse failed with status ${response.status}`);
  }

  return (await response.json()) as MaterialsParseResponse;
}

export function sendCandidateMessage(sessionId: string, answer: string): Promise<MessageResponse> {
  return postJson<MessageResponse>(`/api/interview/${sessionId}/message`, { answer });
}

export async function streamCandidateMessage(
  sessionId: string,
  answer: string,
  callbacks: {
    onAvatar?: (avatar: AvatarControl) => void;
    onToken: (token: string) => void;
    onFinal: (payload: MessageResponse) => void;
  }
): Promise<void> {
  const response = await fetch(`/api/interview/${sessionId}/message/stream`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ answer })
  });

  if (!response.ok || !response.body) {
    const payload = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(payload?.error ?? `Request failed with status ${response.status}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    buffer += decoder.decode(value, { stream: true });
    const frames = buffer.split("\n\n");
    buffer = frames.pop() ?? "";

    for (const frame of frames) {
      const event = parseSseFrame(frame);
      if (!event) {
        continue;
      }
      if (event.event === "token") {
        callbacks.onToken(String(event.data.token ?? ""));
      }
      if (event.event === "avatar") {
        callbacks.onAvatar?.(event.data.avatar as AvatarControl);
      }
      if (event.event === "final") {
        callbacks.onFinal(event.data as unknown as MessageResponse);
      }
      if (event.event === "error") {
        throw new Error(String(event.data.error ?? "Stream error"));
      }
    }
  }
}

export function finishInterview(sessionId: string): Promise<FinishResponse> {
  return postJson<FinishResponse>(`/api/interview/${sessionId}/finish`);
}

export function startCoding(sessionId: string): Promise<CodingStartResponse> {
  return postJson<CodingStartResponse>(`/api/interview/${sessionId}/coding/start`);
}

export function requestCodingHint(sessionId: string, code: string, elapsedSec: number): Promise<CodingHintResponse> {
  return postJson<CodingHintResponse>(`/api/interview/${sessionId}/coding/hint`, { code, elapsedSec });
}

export function submitCoding(sessionId: string, code: string, elapsedSec: number): Promise<CodingSubmitResponse> {
  return postJson<CodingSubmitResponse>(`/api/interview/${sessionId}/coding/submit`, { code, elapsedSec });
}

export function nextCodingQuestion(sessionId: string): Promise<CodingNextResponse> {
  return postJson<CodingNextResponse>(`/api/interview/${sessionId}/coding/next`);
}

export function finishCoding(sessionId: string): Promise<CodingFinishResponse> {
  return postJson<CodingFinishResponse>(`/api/interview/${sessionId}/coding/finish`);
}

export async function synthesizeSpeech(text: string, behavior?: string): Promise<Blob> {
  const response = await fetch("/api/tts", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ text, behavior })
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(payload?.error ?? `TTS failed with status ${response.status}`);
  }

  return response.blob();
}

function parseSseFrame(frame: string): { event: string; data: Record<string, unknown> } | null {
  const eventLine = frame
    .split("\n")
    .find((line) => line.startsWith("event:"))
    ?.slice("event:".length)
    .trim();
  const dataLine = frame
    .split("\n")
    .find((line) => line.startsWith("data:"))
    ?.slice("data:".length)
    .trim();

  if (!eventLine || !dataLine) {
    return null;
  }

  return {
    event: eventLine,
    data: JSON.parse(dataLine) as Record<string, unknown>
  };
}
