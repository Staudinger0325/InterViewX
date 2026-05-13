import { STRONG_MODEL } from "./config.js";
import { completeCodingPhase, phaseTitle } from "./flow.js";
import { chatJson } from "./llm.js";
import type {
  CodingEvaluation,
  CodingHint,
  CodingQuestion,
  CodingState,
  InterviewSession
} from "./types.js";

const CODING_BANK: CodingQuestion[] = [
  {
    id: "ml-dpo-length-bias",
    kind: "ml_module",
    source: "InterViewX ML module bank",
    difficulty: "medium",
    title: "偏好样本长度偏置诊断",
    language: "python",
    timeLimitMinutes: 18,
    prompt:
      "实现 summarize_length_bias(pairs)。输入 pairs 是若干偏好样本，每个元素包含 prompt、chosen、rejected。请统计 chosen/rejected 的字符长度差、长度偏置比例，并返回最可疑的 top_k 样本索引。要求能处理空字符串、缺字段和重复 prompt。",
    starterCode: `from typing import Any, Dict, List\n\n\ndef summarize_length_bias(pairs: List[Dict[str, Any]], top_k: int = 5) -> Dict[str, Any]:\n    \"\"\"\n    Return a dict with:\n    - total: number of valid pairs\n    - avg_chosen_len, avg_rejected_len\n    - avg_len_gap: chosen_len - rejected_len\n    - biased_ratio: ratio where chosen is much longer than rejected\n    - suspicious_indices: top_k original indices sorted by suspiciousness\n    \"\"\"\n    # TODO: implement\n    pass\n`,
    constraints: [
      "不要依赖第三方库。",
      "缺字段时按空字符串处理。",
      "biased_ratio 可按 chosen_len > rejected_len * 1.25 且差值 >= 20 判断。",
      "suspicious_indices 要返回原始输入索引。"
    ],
    expectedSignals: [
      "能定义清晰的数据结构和边界行为。",
      "能处理空样本、重复 prompt、长度为 0 的样本。",
      "能解释为什么长度偏置会影响 DPO/RLHF 训练。"
    ]
  },
  {
    id: "ml-dpo-loss",
    kind: "ml_module",
    source: "InterViewX ML module bank",
    difficulty: "hard",
    title: "DPO Loss 手写",
    language: "python",
    timeLimitMinutes: 22,
    prompt:
      "用 PyTorch 实现 dpo_loss(policy_chosen_logps, policy_rejected_logps, ref_chosen_logps, ref_rejected_logps, beta)。返回 loss、chosen_rewards、rejected_rewards。重点说明 shape、数值稳定性和 beta 的影响。",
    starterCode: `import torch\nfrom typing import Tuple\n\n\ndef dpo_loss(\n    policy_chosen_logps: torch.Tensor,\n    policy_rejected_logps: torch.Tensor,\n    ref_chosen_logps: torch.Tensor,\n    ref_rejected_logps: torch.Tensor,\n    beta: float = 0.1,\n) -> Tuple[torch.Tensor, torch.Tensor, torch.Tensor]:\n    # TODO: implement\n    pass\n`,
    constraints: [
      "输入 shape 均为 [batch]。",
      "使用 torch.nn.functional.logsigmoid 或等价稳定实现。",
      "reward 建议 detach，避免误导调用方。"
    ],
    expectedSignals: [
      "能写出 policy/ref log-ratio 差。",
      "能说明 beta 与偏离 reference 的强度关系。",
      "能注意 tensor shape、device 和数值稳定性。"
    ]
  },
  {
    id: "lc-lru-cache",
    kind: "leetcode",
    source: "LeetCode Hot 100",
    difficulty: "medium",
    title: "LRU Cache",
    language: "python",
    timeLimitMinutes: 20,
    prompt:
      "实现 LRUCache，支持 get(key) 和 put(key, value)，要求平均 O(1)。容量满时淘汰最近最少使用的 key。请用 Python 写出完整类。",
    starterCode: `class LRUCache:\n    def __init__(self, capacity: int):\n        pass\n\n    def get(self, key: int) -> int:\n        pass\n\n    def put(self, key: int, value: int) -> None:\n        pass\n`,
    constraints: ["get/put 平均 O(1)。", "capacity >= 1。", "get 不存在返回 -1。"],
    expectedSignals: ["能用哈希表 + 双向链表或 OrderedDict。", "能正确更新最近使用顺序。", "能处理覆盖已有 key。"]
  },
  {
    id: "lc-longest-consecutive",
    kind: "leetcode",
    source: "LeetCode Hot 100",
    difficulty: "medium",
    title: "Longest Consecutive Sequence",
    language: "python",
    timeLimitMinutes: 15,
    prompt:
      "给定未排序整数数组 nums，返回最长连续序列长度，要求 O(n)。请写函数 longestConsecutive(nums)。",
    starterCode: `from typing import List\n\n\ndef longestConsecutive(nums: List[int]) -> int:\n    # TODO: implement\n    pass\n`,
    constraints: ["时间复杂度 O(n)。", "需要处理空数组、重复数字和负数。"],
    expectedSignals: ["能用 set 去重。", "只从序列起点开始扩展。", "能解释 O(n) 原因。"]
  }
];

export function startCodingQuestion(session: InterviewSession): CodingState {
  if (session.coding) {
    return session.coding;
  }
  const questions = selectQuestions(session);
  const now = new Date().toISOString();
  session.coding = {
    questions,
    currentIndex: 0,
    startedAt: now,
    updatedAt: now,
    code: questions[0]?.starterCode ?? "",
    elapsedSec: 0,
    hints: [],
    evaluations: {}
  };
  return session.coding;
}

export function advanceCodingQuestion(session: InterviewSession): CodingState {
  const coding = startCodingQuestion(session);
  const nextIndex = Math.min(coding.currentIndex + 1, coding.questions.length - 1);
  if (nextIndex === coding.currentIndex) {
    return coding;
  }

  const nextQuestion = coding.questions[nextIndex];
  const now = new Date().toISOString();
  coding.currentIndex = nextIndex;
  coding.startedAt = now;
  coding.updatedAt = now;
  coding.code = nextQuestion.starterCode;
  coding.elapsedSec = 0;
  coding.hints = [];
  coding.evaluation = coding.evaluations?.[nextQuestion.id];
  return coding;
}

export function finishCodingPhase(session: InterviewSession): { coding: CodingState; reply: string } {
  const coding = startCodingQuestion(session);
  const evaluatedCount = Object.keys(coding.evaluations ?? {}).length;
  if (!coding.evaluation) {
    throw new Error("请先提交当前编程题评估，再结束编程环节。");
  }

  completeCodingPhase(session);
  const reply =
    evaluatedCount >= 2
      ? "编程环节先到这里。你已经完成了多道题的实现和评估，最后留一点时间给你反问。"
      : "编程环节先到这里。我们已经记录了这道题的代码和评估结果，最后留一点时间给你反问。";
  session.messages.push({
    role: "assistant",
    content: reply,
    createdAt: new Date().toISOString(),
    behavior: "encourage",
    phase: "candidate_questions",
    stage: phaseTitle("candidate_questions"),
    interviewIntent: "candidate_reverse_question"
  });
  session.providerStatus = "qwen";
  return { coding, reply };
}

export async function requestCodingHint(session: InterviewSession, code: string, elapsedSec: number): Promise<CodingHint> {
  const coding = startCodingQuestion(session);
  coding.code = code;
  coding.elapsedSec = elapsedSec;
  coding.updatedAt = new Date().toISOString();
  const question = coding.questions[coding.currentIndex];

  const response = await chatJson<Omit<CodingHint, "createdAt" | "elapsedSec">>({
    model: STRONG_MODEL,
    system: [
      "你是算法面试中的编程题提示智能体。",
      "目标是结合候选人当前代码和用时给思路点拨，不直接给完整答案。",
      "只输出 JSON。",
      "JSON 字符串内容必须使用中文自然语言；不要在字符串里使用 Markdown、代码块、编号列表或英文追问。"
    ].join("\n"),
    user: JSON.stringify({
      question,
      elapsedSec,
      code,
      hintCount: coding.hints.length,
      resumeAnalysis: session.memory.resumeAnalysis,
      outputSchema: {
        hint: "中文短句，指出当前代码最关键的缺口，但不要给完整答案",
        nextStep: "中文短句，说明下一步该补哪一块",
        severity: "nudge|warning|intervention"
      }
    }),
    temperature: 0.18,
    topP: 0.65,
    maxTokens: 700,
    enableThinking: false,
    timeoutMs: 30000
  });

  const hint: CodingHint = {
    createdAt: new Date().toISOString(),
    elapsedSec,
    hint: cleanText(response.ok && response.data?.hint ? response.data.hint : fallbackHint(question, code)),
    nextStep: cleanText(response.ok && response.data?.nextStep ? response.data.nextStep : "先补齐核心数据结构，再处理边界样例。"),
    severity:
      response.ok &&
      (response.data?.severity === "warning" || response.data?.severity === "intervention" || response.data?.severity === "nudge")
        ? response.data.severity
        : elapsedSec > question.timeLimitMinutes * 45
          ? "warning"
          : "nudge"
  };
  coding.hints.push(hint);
  return hint;
}

export async function submitCodingAnswer(
  session: InterviewSession,
  code: string,
  elapsedSec: number
): Promise<CodingEvaluation> {
  const coding = startCodingQuestion(session);
  coding.code = code;
  coding.elapsedSec = elapsedSec;
  coding.updatedAt = new Date().toISOString();
  const question = coding.questions[coding.currentIndex];

  const response = await chatJson<CodingEvaluation>({
    model: STRONG_MODEL,
    system: [
      "你是算法面试编程题评估智能体。",
      "对于机器学习模块代码，重点评估接口、边界、数据结构、复杂度和后训练业务理解。",
      "对于 LeetCode 题，重点评估正确性、复杂度和边界条件。",
      "只输出 JSON，不要输出 Markdown。",
      "JSON 字符串内容必须全部使用中文；followUpQuestion 也必须是中文技术追问。"
    ].join("\n"),
    user: JSON.stringify({
      question,
      elapsedSec,
      code,
      hintsGiven: coding.hints,
      outputSchema: {
        score: 78,
        correctness: "中文正确性判断",
        codeQuality: "中文代码质量评价",
        complexity: "中文复杂度评价",
        missingCases: ["中文缺失边界"],
        interviewerFeedback: "中文面试官反馈",
        followUpQuestion: "中文追问"
      }
    }),
    temperature: 0.12,
    topP: 0.62,
    maxTokens: 1100,
    enableThinking: false,
    timeoutMs: 42000
  });

  const evaluation = response.ok && response.data ? normalizeEvaluation(response.data) : fallbackEvaluation(question, code);
  coding.evaluations = {
    ...(coding.evaluations ?? {}),
    [question.id]: evaluation
  };
  coding.evaluation = evaluation;
  return evaluation;
}

function selectQuestions(session: InterviewSession): CodingQuestion[] {
  const focus = session.memory.resumeAnalysis?.codingFocus.join(" ") ?? "";
  const wantsMl = /DPO|偏好|评测|后训练|LoRA|数据/i.test(focus + session.candidateProfile);
  const primary = wantsMl ? CODING_BANK.filter((item) => item.kind === "ml_module") : CODING_BANK.filter((item) => item.kind === "leetcode");
  const secondary = CODING_BANK.filter((item) => !primary.includes(item));
  return [...primary.slice(0, 2), ...secondary.slice(0, 1)];
}

function normalizeEvaluation(value: CodingEvaluation): CodingEvaluation {
  return {
    score: Math.max(0, Math.min(100, Math.round(Number(value.score) || 60))),
    correctness: cleanText(value.correctness || "未能判断完整正确性。"),
    codeQuality: cleanText(value.codeQuality || "代码质量需要进一步说明。"),
    complexity: cleanText(value.complexity || "复杂度未说明清楚。"),
    missingCases: Array.isArray(value.missingCases) ? value.missingCases.slice(0, 6).map(cleanText) : [],
    interviewerFeedback: cleanText(value.interviewerFeedback || "请补充边界条件和复杂度分析。"),
    followUpQuestion: cleanText(value.followUpQuestion || "你会如何为这段代码设计单元测试？")
  };
}

function cleanText(value: string): string {
  return value
    .replace(/```[\s\S]*?```/g, "")
    .replace(/\*\*/g, "")
    .replace(/^\s*[-*]\s+/gm, "")
    .replace(/^\s*\d+[.)、]\s*/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

function fallbackHint(question: CodingQuestion, code: string): string {
  if (question.id === "lc-lru-cache") {
    return "先明确 O(1) 的核心结构：dict 负责按 key 定位节点，双向链表负责维护最近使用顺序。";
  }
  if (question.id === "lc-longest-consecutive") {
    return "先把 nums 放进 set，只从 num - 1 不存在的位置开始向后扩展。";
  }
  if (!code.trim() || code.includes("pass")) {
    return "先把返回结构和核心统计变量写出来，再处理缺字段和空样本。";
  }
  return "你的方向可以继续，但下一步要补齐边界条件，并说明时间复杂度。";
}

function fallbackEvaluation(question: CodingQuestion, code: string): CodingEvaluation {
  const hasCode = code.replace(/\s+/g, "").length > question.starterCode.replace(/\s+/g, "").length + 20;
  return {
    score: hasCode ? 62 : 35,
    correctness: hasCode ? "已有部分实现，但需要人工继续核验关键边界。" : "基本未完成核心实现。",
    codeQuality: hasCode ? "结构初步可读，仍需补充异常输入处理。" : "代码结构尚未展开。",
    complexity: "需要候选人明确时间和空间复杂度。",
    missingCases: ["空输入", "重复样本", "极端长度差"],
    interviewerFeedback: "请补充核心逻辑、边界处理和复杂度说明。",
    followUpQuestion: "如果输入规模扩大到百万级，你会如何优化内存和耗时？"
  };
}
