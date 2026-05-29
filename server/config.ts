export const SERVER_PORT = Number(process.env.PORT ?? 8787);

export const DASHSCOPE_API_KEY = process.env.DASHSCOPE_API_KEY ?? "";

export const DASHSCOPE_BASE_URL =
  process.env.DASHSCOPE_BASE_URL ?? "https://dashscope.aliyuncs.com/compatible-mode/v1";

export const FAST_MODEL = process.env.DASHSCOPE_FAST_MODEL ?? "qwen3.6-flash";
export const STRONG_MODEL = process.env.DASHSCOPE_STRONG_MODEL ?? "qwen3.6-plus";

export type AgentPlanningCallMode = "off" | "lite" | "full";

export const AGENT_PLANNING_CALLS: AgentPlanningCallMode = normalizePlanningCallMode(
  process.env.INTERVIEWX_PLANNING_CALLS
);

export const COSYVOICE_WS_URL =
  process.env.COSYVOICE_WS_URL ?? "wss://dashscope.aliyuncs.com/api-ws/v1/inference";
export const COSYVOICE_MODEL = process.env.COSYVOICE_MODEL ?? "cosyvoice-v3-flash";
export const COSYVOICE_VOICE = process.env.COSYVOICE_VOICE ?? "longanyang";

function normalizePlanningCallMode(value: string | undefined): AgentPlanningCallMode {
  if (value === "off" || value === "full") {
    return value;
  }
  return "lite";
}
