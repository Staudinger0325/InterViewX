import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import type {
  ArchiveSnapshot,
  InterviewArchive,
  InterviewSession,
  OwnerMode,
  UserProfile
} from "./types.js";

const DATA_DIR = path.join(process.cwd(), "data");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const ARCHIVES_FILE = path.join(DATA_DIR, "archives.json");

interface LoginInput {
  displayName?: string;
  username?: string;
  password?: string;
  mode?: OwnerMode;
  userId?: string;
}

interface StoredUser extends UserProfile {
  passwordHash?: string;
}

export async function loginProfile(input: LoginInput): Promise<UserProfile> {
  const mode: OwnerMode = input.mode === "guest" ? "guest" : "user";
  const users = await readJson<StoredUser[]>(USERS_FILE, []);
  let seeded = ensureSeedUsers(users);
  const now = new Date().toISOString();

  if (mode === "user") {
    const username = cleanUsername(input.username || input.displayName);
    const password = input.password ?? "";
    if (!username || !password) {
      throw new Error("请输入用户名和密码。");
    }

    const user = users.find((item) => item.mode === "user" && item.username === username);
    if (!user || user.passwordHash !== hashPassword(password)) {
      throw new Error("用户名或密码错误。");
    }
    user.displayName = input.displayName ? normalizeDisplayName(input.displayName, mode) : user.displayName;
    user.lastActiveAt = now;
    await writeJson(USERS_FILE, users);
    return stripPrivateUser(user);
  }

  const displayName = normalizeDisplayName(input.displayName, mode);
  const existing =
    input.userId && users.find((user) => user.id === input.userId && user.mode === mode);

  if (existing) {
    existing.displayName = displayName;
    existing.lastActiveAt = now;
    await writeJson(USERS_FILE, users);
    return stripPrivateUser(existing);
  }

  const user: StoredUser = {
    id: `${mode}_${crypto.randomUUID()}`,
    mode,
    displayName,
    createdAt: now,
    lastActiveAt: now
  };
  users.push(user);
  seeded = true;
  if (seeded) {
    await writeJson(USERS_FILE, users);
  }
  return stripPrivateUser(user);
}

export async function saveArchive(input: {
  ownerId: string;
  ownerMode: OwnerMode;
  title?: string;
  roleId?: string;
  status: "paused" | "finished";
  stage?: string;
  summary?: string;
  snapshot: ArchiveSnapshot;
  serverSession?: InterviewSession;
  archiveId?: string;
}): Promise<InterviewArchive> {
  const archives = await readJson<InterviewArchive[]>(ARCHIVES_FILE, []);
  const now = new Date().toISOString();
  const existing = input.archiveId
    ? archives.find((archive) => archive.id === input.archiveId && archive.ownerId === input.ownerId)
    : undefined;
  const title = cleanText(input.title) || defaultArchiveTitle(input.status, now);
  const summary = cleanText(input.summary) || summarizeSnapshot(input.snapshot);

  if (existing) {
    existing.title = title;
    existing.roleId = input.roleId ?? existing.roleId;
    existing.status = input.status;
    existing.stage = cleanText(input.stage) || existing.stage;
    existing.summary = summary;
    existing.updatedAt = now;
    existing.snapshot = input.snapshot;
    existing.serverSession = input.serverSession;
    await writeJson(ARCHIVES_FILE, archives);
    return existing;
  }

  const archive: InterviewArchive = {
    id: `archive_${crypto.randomUUID()}`,
    ownerId: input.ownerId,
    ownerMode: input.ownerMode,
    title,
    roleId: input.roleId ?? input.serverSession?.roleId ?? "post_training_algorithm",
    status: input.status,
    stage: cleanText(input.stage) || "未命名阶段",
    summary,
    createdAt: now,
    updatedAt: now,
    snapshot: input.snapshot,
    serverSession: input.serverSession
  };
  archives.unshift(archive);
  await writeJson(ARCHIVES_FILE, archives.slice(0, 200));
  return archive;
}

export async function listArchives(ownerId: string, ownerMode: OwnerMode): Promise<InterviewArchive[]> {
  const archives = await readJson<InterviewArchive[]>(ARCHIVES_FILE, []);
  return archives
    .filter((archive) => archive.ownerId === ownerId && archive.ownerMode === ownerMode)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getArchive(
  archiveId: string,
  ownerId: string,
  ownerMode: OwnerMode
): Promise<InterviewArchive | undefined> {
  const archives = await listArchives(ownerId, ownerMode);
  return archives.find((archive) => archive.id === archiveId);
}

export function toArchiveRecord(archive: InterviewArchive) {
  return {
    id: archive.id,
    ownerId: archive.ownerId,
    ownerMode: archive.ownerMode,
    title: archive.title,
    roleId: archive.roleId,
    status: archive.status,
    stage: archive.stage,
    summary: archive.summary,
    createdAt: archive.createdAt,
    updatedAt: archive.updatedAt
  };
}

export function toArchiveDetail(archive: InterviewArchive) {
  return {
    ...toArchiveRecord(archive),
    snapshot: archive.snapshot,
    hasServerSession: Boolean(archive.serverSession)
  };
}

function normalizeDisplayName(value: string | undefined, mode: OwnerMode): string {
  const cleaned = cleanText(value);
  if (cleaned) {
    return cleaned.slice(0, 32);
  }
  return mode === "guest" ? "游客" : "面试者";
}

function ensureSeedUsers(users: StoredUser[]): boolean {
  if (users.some((user) => user.mode === "user" && user.username === "admin")) {
    return false;
  }
  const now = new Date().toISOString();
  users.unshift({
    id: "user_admin",
    mode: "user",
    username: "admin",
    displayName: "admin",
    passwordHash: hashPassword("123456"),
    createdAt: now,
    lastActiveAt: now
  });
  return true;
}

function cleanUsername(value: string | undefined): string {
  return (value ?? "").trim().toLowerCase();
}

function hashPassword(password: string): string {
  return createHash("sha256").update(`interviewx:${password}`).digest("hex");
}

function stripPrivateUser(user: StoredUser): UserProfile {
  return {
    id: user.id,
    mode: user.mode,
    username: user.username,
    displayName: user.displayName,
    createdAt: user.createdAt,
    lastActiveAt: user.lastActiveAt
  };
}

function defaultArchiveTitle(status: "paused" | "finished", iso: string): string {
  const date = new Date(iso);
  const stamp = Number.isNaN(date.getTime())
    ? iso
    : `${date.getMonth() + 1}-${date.getDate()} ${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
  return status === "finished" ? `完整面试回放 ${stamp}` : `暂停进度 ${stamp}`;
}

function summarizeSnapshot(snapshot: ArchiveSnapshot): string {
  const lastAssistant = [...snapshot.transcript]
    .reverse()
    .find((message) => message.role === "assistant" && typeof message.content === "string");
  return cleanText(lastAssistant?.content as string | undefined).slice(0, 120) || "已保存面试状态，可用于回放或恢复。";
}

function cleanText(value: string | undefined): string {
  return (value ?? "").replace(/\s+/g, " ").trim();
}

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    const raw = await readFile(file, "utf8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJson(file: string, value: unknown): Promise<void> {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(file, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}
