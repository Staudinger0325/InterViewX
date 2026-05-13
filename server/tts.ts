import WebSocket from "ws";
import {
  COSYVOICE_MODEL,
  COSYVOICE_VOICE,
  COSYVOICE_WS_URL,
  DASHSCOPE_API_KEY
} from "./config.js";

export interface TtsResult {
  ok: boolean;
  audio?: Buffer;
  contentType?: string;
  error?: string;
  requestId?: string;
  firstPacketMs?: number;
}

interface TtsOptions {
  text: string;
  behavior?: string;
  timeoutMs?: number;
}

export async function synthesizeSpeech({ text, behavior, timeoutMs = 18000 }: TtsOptions): Promise<TtsResult> {
  const normalized = normalizeTtsText(text);
  if (!normalized) {
    return { ok: false, error: "TTS text is empty." };
  }

  const taskId = crypto.randomUUID().replace(/-/g, "");
  const startedAt = Date.now();
  const chunks: Buffer[] = [];

  return new Promise<TtsResult>((resolve) => {
    let settled = false;
    let taskStarted = false;
    let requestId = "";
    let firstPacketMs: number | undefined;

    const finish = (result: TtsResult) => {
      if (settled) {
        return;
      }
      settled = true;
      clearTimeout(timer);
      ws.close();
      resolve(result);
    };

    const timer = setTimeout(() => {
      finish({ ok: false, error: "CosyVoice TTS timeout." });
    }, timeoutMs);

    const ws = new WebSocket(COSYVOICE_WS_URL, {
      headers: {
        Authorization: `Bearer ${DASHSCOPE_API_KEY}`,
        "user-agent": "InterViewX/0.1"
      }
    });

    ws.on("open", () => {
      ws.send(
        JSON.stringify({
          header: {
            action: "run-task",
            task_id: taskId,
            streaming: "duplex"
          },
          payload: {
            task_group: "audio",
            task: "tts",
            function: "SpeechSynthesizer",
            model: COSYVOICE_MODEL,
            parameters: {
              text_type: "PlainText",
              voice: COSYVOICE_VOICE,
              format: "mp3",
              sample_rate: 24000,
              volume: 62,
              rate: 1.18,
              pitch: pitchForBehavior(behavior)
            },
            input: {}
          }
        })
      );
    });

    ws.on("message", (data, isBinary) => {
      if (isBinary) {
        if (firstPacketMs === undefined) {
          firstPacketMs = Date.now() - startedAt;
        }
        chunks.push(rawDataToBuffer(data));
        return;
      }

      const message = parseMessage(data.toString());
      const event = message?.header?.event;
      requestId = message?.header?.request_id ?? requestId;

      if (event === "task-started" && !taskStarted) {
        taskStarted = true;
        ws.send(
          JSON.stringify({
            header: {
              action: "continue-task",
              task_id: taskId,
              streaming: "duplex"
            },
            payload: {
              input: {
                text: normalized
              }
            }
          })
        );
        ws.send(
          JSON.stringify({
            header: {
              action: "finish-task",
              task_id: taskId,
              streaming: "duplex"
            },
            payload: {
              input: {}
            }
          })
        );
        return;
      }

      if (event === "task-finished") {
        const audio = Buffer.concat(chunks);
        finish(
          audio.length
            ? { ok: true, audio, contentType: "audio/mpeg", requestId, firstPacketMs }
            : { ok: false, error: "CosyVoice returned no audio.", requestId, firstPacketMs }
        );
        return;
      }

      if (event === "task-failed") {
        finish({
          ok: false,
          error: message?.header?.error_message ?? message?.header?.message ?? "CosyVoice task failed.",
          requestId,
          firstPacketMs
        });
      }
    });

    ws.on("error", (error) => {
      finish({ ok: false, error: error.message, requestId, firstPacketMs });
    });

    ws.on("close", () => {
      if (!settled && chunks.length > 0) {
        finish({ ok: true, audio: Buffer.concat(chunks), contentType: "audio/mpeg", requestId, firstPacketMs });
      } else if (!settled) {
        finish({ ok: false, error: "CosyVoice connection closed before audio was produced.", requestId, firstPacketMs });
      }
    });
  });
}

function rawDataToBuffer(data: WebSocket.RawData): Buffer {
  if (Buffer.isBuffer(data)) {
    return data;
  }
  if (Array.isArray(data)) {
    return Buffer.concat(data);
  }
  return Buffer.from(data);
}

function normalizeTtsText(text: string): string {
  return text
    .replace(/<[^>]*>/g, "")
    .replace(/[`*_#>{}\[\]]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 420);
}

function pitchForBehavior(behavior: string | undefined): number {
  if (behavior === "serious_followup") {
    return 0.88;
  }
  if (behavior === "encourage") {
    return 0.94;
  }
  return 0.9;
}

function parseMessage(text: string): { header?: { event?: string; request_id?: string; error_message?: string; message?: string } } | null {
  try {
    return JSON.parse(text) as { header?: { event?: string; request_id?: string; error_message?: string; message?: string } };
  } catch {
    return null;
  }
}
