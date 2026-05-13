import { DASHSCOPE_API_KEY, DASHSCOPE_BASE_URL } from "./config.js";

export interface LlmJsonResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
  raw?: string;
}

interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface ChatCompletionChoice {
  finish_reason?: string;
  message?: {
    content?: string;
  };
}

interface ChatCompletionPayload {
  choices?: ChatCompletionChoice[];
  usage?: unknown;
}

export async function chatJson<T>(options: {
  model: string;
  system: string;
  user: string;
  temperature?: number;
  topP?: number;
  maxTokens?: number;
  enableThinking?: boolean;
  timeoutMs?: number;
}): Promise<LlmJsonResult<T>> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 25000);

  const messages: ChatMessage[] = [
    { role: "system", content: options.system },
    { role: "user", content: options.user }
  ];

  try {
    const requestBody: Record<string, unknown> = {
      model: options.model,
      messages,
      temperature: options.temperature ?? 0.45,
      top_p: options.topP ?? 0.8,
      max_tokens: options.maxTokens ?? 700,
      enable_thinking: options.enableThinking ?? false,
      response_format: { type: "json_object" }
    };

    let completion = await postChatCompletion(requestBody, controller.signal);
    if (!completion.response.ok && isJsonModeUnsupported(completion.body)) {
      const retryBody = { ...requestBody };
      delete retryBody.response_format;
      completion = await postChatCompletion(retryBody, controller.signal);
    }

    if (!completion.response.ok) {
      return { ok: false, error: `DashScope ${completion.response.status}: ${completion.body.slice(0, 500)}` };
    }

    const payload = JSON.parse(completion.body) as ChatCompletionPayload;
    const choice = payload.choices?.[0];
    const content = choice?.message?.content ?? "";
    const parsed = parseJsonObject<T>(content, choice?.finish_reason);
    if (!parsed.ok) {
      return { ok: false, error: parsed.error, raw: content };
    }
    return { ok: true, data: parsed.data, raw: content };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, error: message };
  } finally {
    clearTimeout(timeout);
  }
}

async function postChatCompletion(body: Record<string, unknown>, signal: AbortSignal) {
  const response = await fetch(`${DASHSCOPE_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${DASHSCOPE_API_KEY}`
    },
    body: JSON.stringify(body),
    signal
  });
  return {
    response,
    body: await response.text()
  };
}

function isJsonModeUnsupported(body: string): boolean {
  return /response_format|json_object/i.test(body) && /unsupported|invalid|unknown|not support|不支持/i.test(body);
}

export async function chatText(options: {
  model: string;
  system: string;
  user: string;
  temperature?: number;
  topP?: number;
  maxTokens?: number;
  enableThinking?: boolean;
  timeoutMs?: number;
}): Promise<LlmJsonResult<string>> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 18000);

  try {
    const response = await fetch(`${DASHSCOPE_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${DASHSCOPE_API_KEY}`
      },
      body: JSON.stringify({
        model: options.model,
        messages: [
          { role: "system", content: options.system },
          { role: "user", content: options.user }
        ],
        temperature: options.temperature ?? 0.35,
        top_p: options.topP ?? 0.75,
        max_tokens: options.maxTokens ?? 420,
        enable_thinking: options.enableThinking ?? false
      }),
      signal: controller.signal
    });

    if (!response.ok) {
      const body = await response.text();
      return { ok: false, error: `DashScope ${response.status}: ${body.slice(0, 500)}` };
    }

    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return { ok: true, data: payload.choices?.[0]?.message?.content ?? "" };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, error: message };
  } finally {
    clearTimeout(timeout);
  }
}

export async function* chatTextStream(options: {
  model: string;
  system: string;
  user: string;
  temperature?: number;
  topP?: number;
  maxTokens?: number;
  enableThinking?: boolean;
  timeoutMs?: number;
}): AsyncGenerator<{ type: "token"; token: string } | { type: "error"; error: string }, void, void> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 20000);

  try {
    const response = await fetch(`${DASHSCOPE_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${DASHSCOPE_API_KEY}`
      },
      body: JSON.stringify({
        model: options.model,
        messages: [
          { role: "system", content: options.system },
          { role: "user", content: options.user }
        ],
        temperature: options.temperature ?? 0.35,
        top_p: options.topP ?? 0.75,
        max_tokens: options.maxTokens ?? 420,
        enable_thinking: options.enableThinking ?? false,
        stream: true,
        stream_options: {
          include_usage: true
        }
      }),
      signal: controller.signal
    });

    if (!response.ok || !response.body) {
      const body = await response.text().catch(() => "");
      yield { type: "error", error: `DashScope ${response.status}: ${body.slice(0, 500)}` };
      return;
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
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith("data:")) {
          continue;
        }
        const data = trimmed.slice(5).trim();
        if (!data || data === "[DONE]") {
          continue;
        }
        try {
          const payload = JSON.parse(data) as {
            choices?: Array<{ delta?: { content?: string }; message?: { content?: string } }>;
          };
          const token = payload.choices?.[0]?.delta?.content ?? payload.choices?.[0]?.message?.content ?? "";
          if (token) {
            yield { type: "token", token };
          }
        } catch {
          continue;
        }
      }
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    yield { type: "error", error: message };
  } finally {
    clearTimeout(timeout);
  }
}

function parseJsonObject<T>(content: string, finishReason?: string): LlmJsonResult<T> {
  const cleaned = content
    .replace(/^\s*```(?:json)?\s*/i, "")
    .replace(/\s*```\s*$/i, "")
    .trim();

  const objectText = extractFirstJsonObject(cleaned);
  if (!objectText) {
    if (finishReason === "length") {
      return {
        ok: false,
        error: "Invalid JSON from model: response was truncated because max_tokens was reached."
      };
    }
    return { ok: false, error: "Model response did not contain a JSON object." };
  }

  const attempts = uniqueAttempts([objectText, repairCommonJsonSyntax(objectText)]);
  let lastError = "";
  for (const attempt of attempts) {
    try {
      return { ok: true, data: JSON.parse(attempt) as T };
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
    }
  }

  const finishDetail = finishReason ? ` finish_reason=${finishReason}.` : "";
  const truncationHint =
    finishReason === "length" ? " The model hit max_tokens before completing JSON; reduce requested output or increase max_tokens." : "";
  return { ok: false, error: `Invalid JSON from model:${finishDetail} ${lastError}.${truncationHint}`.trim() };
}

function extractFirstJsonObject(text: string): string | null {
  const start = text.indexOf("{");
  if (start < 0) {
    return null;
  }

  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let index = start; index < text.length; index += 1) {
    const char = text[index];

    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (char === "\\") {
        escaped = true;
      } else if (char === "\"") {
        inString = false;
      }
      continue;
    }

    if (char === "\"") {
      inString = true;
    } else if (char === "{") {
      depth += 1;
    } else if (char === "}") {
      depth -= 1;
      if (depth === 0) {
        return text.slice(start, index + 1);
      }
    }
  }

  return null;
}

function repairCommonJsonSyntax(text: string): string {
  return text
    .replace(/^\uFEFF/, "")
    .replace(/[“”]/g, "\"")
    .replace(/[‘’]/g, "'")
    .replace(/,\s*([}\]])/g, "$1");
}

function uniqueAttempts(attempts: string[]): string[] {
  return attempts.filter((attempt, index) => attempt.length > 0 && attempts.indexOf(attempt) === index);
}
