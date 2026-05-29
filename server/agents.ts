import { AGENT_PLANNING_CALLS, STRONG_MODEL } from "./config.js";
import { candidatePacketToProfile, resolveCandidatePacket } from "./candidate.js";
import {
  advanceFlowAfterCandidateAnswer,
  createInitialFlow,
  ensureTurnMatchesPhase,
  fallbackTurnForCurrentPhase,
  phaseTitleForRole,
  phaseTitleForSession
} from "./flow.js";
import { chatJson, chatText, chatTextStream } from "./llm.js";
import { createLipCue } from "./lipsync.js";
import { buildEvaluationPrompt, buildPreparationPrompt, buildRealtimePrompt, buildResumeAnalysisPrompt } from "./prompts.js";
import { extractAvatarControl, extractSpeakFragment, normalizeBehavior, parseTurnXml } from "./protocol.js";
import { getRole } from "./roles.js";
import type {
  BehaviorSignal,
  CandidateInput,
  EvaluationReport,
  InterviewPhase,
  InterviewPlan,
  ResumeAnalysis,
  InterviewSession,
  InterviewTurnResult,
  MemoryState,
  ProviderStatus,
  TurnChunk
} from "./types.js";

export async function createSession(input: CandidateInput): Promise<{
  session: InterviewSession;
  firstQuestion: string;
  behavior: BehaviorSignal;
  lipCue: ReturnType<typeof createLipCue>;
  providerStatus: ProviderStatus;
  providerError?: string;
}> {
  const candidatePacket = resolveCandidatePacket(input);
  const candidateProfile = candidatePacketToProfile(candidatePacket);
  const normalizedInput: CandidateInput = {
    ...input,
    candidatePacket,
    candidateProfile,
    supplementalMaterials: input.supplementalMaterials ?? []
  };
  const role = getRole(input.roleId);
  const firstQuestion = role.canonicalPlan.openingQuestion;
  const flow = createInitialFlow(candidatePacket);
  const session: InterviewSession = {
    id: crypto.randomUUID(),
    roleId: role.id,
    candidateProfile,
    candidatePacket,
    jobDescription: input.jobDescription,
    maxTurns: clamp(input.maxTurns ?? 34, 16, 48),
    turn: 0,
    plan: clonePlan(role.canonicalPlan),
    flow,
    memory: createInitialMemory(fallbackResumeAnalysis(normalizedInput)),
    supplementalMaterials: normalizedInput.supplementalMaterials ?? [],
    messages: [
      {
        role: "assistant",
        content: firstQuestion,
        createdAt: new Date().toISOString(),
        behavior: "polite_ask",
        phase: "opening_self_intro",
        stage: phaseTitleForRole(role.id, "opening_self_intro"),
        interviewIntent: "listen_self_intro"
      }
    ],
    providerStatus: "qwen",
    createdAt: new Date().toISOString()
  };

  void enrichSessionPlanning(session, normalizedInput);

  return {
    session,
    firstQuestion,
    behavior: "polite_ask",
    lipCue: createLipCue(firstQuestion),
    providerStatus: "qwen"
  };
}

async function enrichSessionPlanning(session: InterviewSession, input: CandidateInput): Promise<void> {
  try {
    if (AGENT_PLANNING_CALLS === "off") {
      session.memory.phaseNotes.opening_self_intro = mergeLimited(
        session.memory.phaseNotes.opening_self_intro ?? [],
        ["低成本模式：已跳过后台规划模型调用，使用岗位内置计划、本地动态编排和简历包规则。"],
        2
      );
      return;
    }

    const planPromise =
      AGENT_PLANNING_CALLS === "full"
        ? preparationAgent(input)
        : Promise.resolve({
            plan: clonePlan(session.plan),
            providerStatus: "fallback" as const,
            providerError: undefined
          });
    const resumePromise = resumeAnalysisAgent(input);
    const [planResult, resumeResult] = await Promise.all([planPromise, resumePromise]);

    if (AGENT_PLANNING_CALLS === "full" && planResult.plan) {
      session.plan = planResult.plan;
    }
    if (resumeResult.analysis) {
      session.memory.resumeAnalysis = resumeResult.analysis;
    }
    session.providerStatus =
      planResult.providerStatus === "qwen" || resumeResult.providerStatus === "qwen" ? "qwen" : "fallback";

    const providerError = [planResult.providerError, resumeResult.providerError].filter(Boolean).join("；");
    if (providerError) {
      session.memory.phaseNotes.opening_self_intro = mergeLimited(
        session.memory.phaseNotes.opening_self_intro ?? [],
        [`后台规划降级：${providerError.slice(0, 180)}`],
        2
      );
    } else if (AGENT_PLANNING_CALLS === "lite") {
      session.memory.phaseNotes.opening_self_intro = mergeLimited(
        session.memory.phaseNotes.opening_self_intro ?? [],
        ["低成本模式：启动阶段仅执行简历深读 1 次调用，面试计划沿用岗位内置阶段并由动态编排器逐轮控制。"],
        2
      );
    }
  } catch (error) {
    session.providerStatus = "fallback";
    session.memory.phaseNotes.opening_self_intro = mergeLimited(
      session.memory.phaseNotes.opening_self_intro ?? [],
      [`后台规划失败：${serializePlanningError(error).slice(0, 180)}`],
      2
    );
  }
}

export async function handleCandidateMessage(
  session: InterviewSession,
  answer: string
): Promise<{
  session: InterviewSession;
  reply: string;
  isFollowUp: boolean;
  stage: string;
  behavior: BehaviorSignal;
  shouldFinish: boolean;
  phase: InterviewPhase;
  interviewIntent: string;
  evidenceTarget: string;
  resumeAnchor: string;
  avatar: InterviewTurnResult["avatar"];
  lipCue: ReturnType<typeof createLipCue>;
  providerStatus: ProviderStatus;
  providerError?: string;
}> {
  if (session.flow.phase === "coding_oral") {
    const result = codingWorkspaceGuardTurn(session);
    return {
      session,
      reply: result.interviewerReply,
      isFollowUp: result.isFollowUp,
      stage: result.stage,
      phase: result.phase,
      interviewIntent: result.interviewIntent,
      evidenceTarget: result.evidenceTarget,
      resumeAnchor: result.resumeAnchor,
      avatar: result.avatar,
      behavior: result.behavior,
      shouldFinish: false,
      lipCue: createLipCue(result.interviewerReply),
      providerStatus: session.providerStatus
    };
  }

  appendCandidateMessage(session, answer);
  advanceFlowAfterCandidateAnswer(session, answer);

  const turnResult = await realtimeInterviewAgent(session, answer);
  commitAssistantTurn(session, answer, turnResult.result, turnResult.providerStatus);
  const behavior = normalizeBehavior(turnResult.result.behavior);

  return {
    session,
    reply: turnResult.result.interviewerReply,
    isFollowUp: turnResult.result.isFollowUp,
    stage: turnResult.result.stage,
    phase: turnResult.result.phase,
    interviewIntent: turnResult.result.interviewIntent,
    evidenceTarget: turnResult.result.evidenceTarget,
    resumeAnchor: turnResult.result.resumeAnchor,
    avatar: turnResult.result.avatar,
    behavior,
    shouldFinish: turnResult.result.shouldFinish || session.turn >= session.maxTurns,
    lipCue: createLipCue(turnResult.result.interviewerReply),
    providerStatus: turnResult.providerStatus,
    providerError: turnResult.providerError
  };
}

export async function* handleCandidateMessageStream(
  session: InterviewSession,
  answer: string
): AsyncGenerator<TurnChunk, void, void> {
  if (session.flow.phase === "coding_oral") {
    const result = codingWorkspaceGuardTurn(session);
    yield { type: "avatar", avatar: result.avatar };
    yield { type: "token", token: result.interviewerReply };
    yield { type: "final", result, providerStatus: session.providerStatus };
    return;
  }

  appendCandidateMessage(session, answer);
  advanceFlowAfterCandidateAnswer(session, answer);
  const role = getRole(session.roleId);
  const prompt = buildRealtimePrompt(session, role, answer);
  let buffer = "";
  let visibleSent = 0;
  let avatarSent = false;
  let providerStatus: ProviderStatus = "qwen";
  let providerError: string | undefined;

  for await (const event of chatTextStream({
    model: STRONG_MODEL,
    system: prompt.system,
    user: prompt.user,
    temperature: 0.18,
    topP: 0.68,
    maxTokens: 760,
    enableThinking: false,
    timeoutMs: 42000
  })) {
    if (event.type === "error") {
      providerStatus = "fallback";
      providerError = event.error;
      break;
    }

    buffer += event.token;
    if (!avatarSent && /<avatar\s+[^>]*>/i.test(buffer)) {
      avatarSent = true;
      yield { type: "avatar", avatar: extractAvatarControl(buffer) };
    }
    const visible = extractSpeakFragment(buffer);
    if (visible.length > visibleSent) {
      const token = visible.slice(visibleSent);
      visibleSent = visible.length;
      yield { type: "token", token };
    }
  }

  const parsed =
    providerStatus === "qwen" && buffer.trim()
      ? ensureTurnMatchesPhase(normalizeTurnResult(parseTurnXml(buffer, session), session), session)
      : fallbackTurn(session, answer);

  if (visibleSent === 0) {
    yield { type: "token", token: parsed.interviewerReply };
  }

  commitAssistantTurn(session, answer, parsed, providerStatus);
  yield {
    type: "final",
    result: parsed,
    providerStatus,
    providerError
  };
}

export async function finishSession(session: InterviewSession): Promise<{
  report: EvaluationReport;
  behavior: BehaviorSignal;
  lipCue: ReturnType<typeof createLipCue>;
  providerStatus: ProviderStatus;
  providerError?: string;
}> {
  const result = await evaluationAgent(session);
  const closing = `面试结束。综合评分 ${result.report.overallScore}/100。${result.report.verdict}`;
  session.messages.push({
    role: "assistant",
    content: closing,
    createdAt: new Date().toISOString(),
    behavior: "summarize",
    phase: "final_report",
    stage: phaseTitleForSession(session, "final_report"),
    interviewIntent: "evaluation_summary"
  });
  session.flow.phase = "final_report";
  session.providerStatus = result.providerStatus;

  return {
    report: result.report,
    behavior: "summarize",
    lipCue: createLipCue(closing),
    providerStatus: result.providerStatus,
    providerError: result.providerError
  };
}

async function preparationAgent(input: CandidateInput): Promise<{
  plan: InterviewPlan;
  providerStatus: ProviderStatus;
  providerError?: string;
}> {
  const role = getRole(input.roleId);
  const prompt = buildPreparationPrompt(role, input);

  const response = await chatJson<InterviewPlan>({
    model: STRONG_MODEL,
    system: prompt.system,
    user: prompt.user,
    temperature: 0.1,
    topP: 0.62,
    maxTokens: 1400,
    enableThinking: false,
    timeoutMs: 42000
  });

  if (response.ok && response.data) {
    return { plan: normalizePlan(response.data), providerStatus: "qwen" };
  }

  return {
    plan: role.canonicalPlan,
    providerStatus: "fallback",
    providerError: response.error
  };
}

async function resumeAnalysisAgent(input: CandidateInput): Promise<{
  analysis: ResumeAnalysis;
  providerStatus: ProviderStatus;
  providerError?: string;
}> {
  const role = getRole(input.roleId);
  const prompt = buildResumeAnalysisPrompt(role, input);
  const response = await chatJson<ResumeAnalysis>({
    model: STRONG_MODEL,
    system: prompt.system,
    user: prompt.user,
    temperature: 0.12,
    topP: 0.62,
    maxTokens: 1500,
    enableThinking: false,
    timeoutMs: 42000
  });

  if (response.ok && response.data) {
    return {
      analysis: normalizeResumeAnalysis(response.data, input),
      providerStatus: "qwen"
    };
  }

  return {
    analysis: fallbackResumeAnalysis(input),
    providerStatus: "fallback",
    providerError: response.error
  };
}

async function realtimeInterviewAgent(
  session: InterviewSession,
  answer: string
): Promise<{
  result: InterviewTurnResult;
  providerStatus: ProviderStatus;
  providerError?: string;
}> {
  const role = getRole(session.roleId);
  const prompt = buildRealtimePrompt(session, role, answer);

  const response = await chatText({
    model: STRONG_MODEL,
    system: prompt.system,
    user: prompt.user,
    temperature: 0.18,
    topP: 0.68,
    maxTokens: 760,
    enableThinking: false,
    timeoutMs: 42000
  });

  if (response.ok && response.data) {
    return {
      result: ensureTurnMatchesPhase(normalizeTurnResult(parseTurnXml(response.data, session), session), session),
      providerStatus: "qwen"
    };
  }

  return {
    result: fallbackTurn(session, answer),
    providerStatus: "fallback",
    providerError: response.error
  };
}

function memoryAgent(memory: MemoryState, answer: string, turn: InterviewTurnResult): MemoryState {
  const summaryLine = [
    turn.memoryNotes.summaryDelta,
    `候选人本轮回答摘要：${answer.slice(0, 160)}`
  ]
    .filter(Boolean)
    .join(" ");

  return {
    shortTerm: memory.shortTerm,
    longTermSummary: [memory.longTermSummary, summaryLine]
      .filter(Boolean)
      .join("\n")
      .slice(-2400),
    highlights: mergeLimited(memory.highlights, turn.memoryNotes.highlights, 8),
    weaknesses: mergeLimited(memory.weaknesses, turn.memoryNotes.weaknesses, 8),
    pendingFollowUps: mergeLimited([], turn.memoryNotes.pendingFollowUps, 4),
    selfIntroSummary: memory.selfIntroSummary,
    resumeAnchors: mergeLimited(memory.resumeAnchors, turn.resumeAnchor ? [turn.resumeAnchor] : [], 6),
    paperAnchors: mergeLimited(memory.paperAnchors, turn.phase === "paper_deep_dive" ? [turn.resumeAnchor] : [], 6),
    phaseNotes: {
      ...memory.phaseNotes,
      [turn.phase]: mergeLimited(memory.phaseNotes[turn.phase] ?? [], [summaryLine], 4)
    }
  };
}

async function evaluationAgent(session: InterviewSession): Promise<{
  report: EvaluationReport;
  providerStatus: ProviderStatus;
  providerError?: string;
}> {
  const role = getRole(session.roleId);
  const prompt = buildEvaluationPrompt(session, role);

  const response = await chatJson<EvaluationReport>({
    model: STRONG_MODEL,
    system: prompt.system,
    user: prompt.user,
    temperature: 0.18,
    topP: 0.72,
    maxTokens: 1400,
    enableThinking: false,
    timeoutMs: 42000
  });

  if (response.ok && response.data) {
    return {
      report: normalizeReport(response.data),
      providerStatus: "qwen"
    };
  }

  return {
    report: fallbackReport(session),
    providerStatus: "fallback",
    providerError: response.error
  };
}

function createInitialMemory(resumeAnalysis?: ResumeAnalysis): MemoryState {
  return {
    shortTerm: [],
    longTermSummary: "",
    highlights: [],
    weaknesses: [],
    pendingFollowUps: [],
    selfIntroSummary: "",
    resumeAnchors: [],
    paperAnchors: [],
    phaseNotes: {},
    resumeAnalysis
  };
}

function fallbackPlan(): InterviewPlan {
  return getRole().canonicalPlan;
}

function clonePlan(plan: InterviewPlan): InterviewPlan {
  return JSON.parse(JSON.stringify(plan)) as InterviewPlan;
}

function fallbackTurn(session: InterviewSession, answer: string): InterviewTurnResult {
  return fallbackTurnForCurrentPhase(session, answer);
}

function codingWorkspaceGuardTurn(session: InterviewSession): InterviewTurnResult {
  return {
    interviewerReply: "当前是算法编程环节。请不要在聊天框里提交代码；请在下方专用代码编辑器完成实现，点击“提交评估”后再选择下一题或完成编程环节。",
    isFollowUp: false,
    stage: phaseTitleForSession(session, "coding_oral"),
    phase: "coding_oral",
    interviewIntent: "guard_coding_workspace",
    evidenceTarget: "专用代码编辑器中的代码、用时、提示和评估结果",
    resumeAnchor: "",
    avatar: {
      behavior: "firm_stop",
      intensity: 0.62,
      gaze: "review",
      pose: "neutral"
    },
    behavior: "firm_stop",
    shouldFinish: false,
    memoryNotes: {
      summaryDelta: "候选人尝试通过聊天框提交编程内容，系统未推进面试流程。",
      highlights: [],
      weaknesses: [],
      pendingFollowUps: []
    }
  };
}

function fallbackReport(session: InterviewSession): EvaluationReport {
  const candidateTurns = session.messages.filter((message) => message.role === "candidate");
  const avgLength =
    candidateTurns.reduce((sum, message) => sum + message.content.length, 0) /
    Math.max(1, candidateTurns.length);
  const score = Math.max(58, Math.min(86, Math.round(62 + avgLength / 18)));

  return {
    overallScore: score,
    verdict:
      score >= 80
        ? "候选人在项目、论文和后训练方法上有较清晰表达，可以进入更深入的技术复试。"
        : "候选人展示了一定基础，但需要继续验证真实项目深度、论文理解和实验闭环能力。",
    transcriptSummary:
      session.memory.longTermSummary ||
      "候选人完成了自我介绍、履历锚点、项目深挖、论文追问、基础补充、算法编程和反问环节。",
    dimensionScores: [
      {
        dimension: "项目真实性",
        score,
        evidence: "能围绕项目背景、个人贡献和实验指标进行回答，但部分细节仍需追问验证。"
      },
      {
        dimension: "论文与方法理解",
        score: Math.max(55, score - 5),
        evidence: "回答涉及 DPO/RLHF/LoRA/QLoRA 等方法，但需要继续验证假设、局限和复现深度。"
      },
      {
        dimension: "算法工程表达",
        score: Math.max(55, score - 8),
        evidence: session.coding?.evaluation
          ? `编程题评分 ${session.coding.evaluation.score}/100：${session.coding.evaluation.correctness}`
          : "代码实现证据不足，复杂度、异常输入和工程落地仍需细化。"
      }
    ],
    risks: session.memory.weaknesses.length
      ? session.memory.weaknesses
      : ["部分回答可能停留在概念层，缺少实验数据和失败案例。"],
    suggestions: [
      "补充一个完整项目复盘，包括背景、个人贡献、数据、训练配置、评测、失败案例和复盘结论。",
      "准备 DPO/RLHF、LoRA/QLoRA、偏好数据噪声和评测泄漏的论文级追问答案。",
      "练习限时 Python 编程，明确输入输出、边界、复杂度和可落地的数据结构。"
    ]
  };
}

function normalizePlan(plan: InterviewPlan): InterviewPlan {
  const fallback = getRole().canonicalPlan;
  const incomingStages = Array.isArray(plan.stages) ? plan.stages : [];
  return {
    title: nonEmpty(plan.title, fallback.title),
    openingQuestion: fallback.openingQuestion,
    stages: fallback.stages.map((stage, index) => {
      const incoming = incomingStages[index];
      return {
        ...stage,
        name: nonEmpty(incoming?.name, stage.name),
        focus: nonEmpty(incoming?.focus, stage.focus),
        sampleQuestions: safeStringArray(incoming?.sampleQuestions, 4).length
          ? safeStringArray(incoming?.sampleQuestions, 4)
          : stage.sampleQuestions
      };
    }),
    evaluationRubric:
      Array.isArray(plan.evaluationRubric) && plan.evaluationRubric.length
        ? plan.evaluationRubric.slice(0, 8)
        : fallback.evaluationRubric
  };
}

function normalizeTurnResult(result: InterviewTurnResult, session: InterviewSession): InterviewTurnResult {
  const fallback = fallbackTurn(session, "");
  return {
    interviewerReply: nonEmpty(result.interviewerReply, fallback.interviewerReply),
    isFollowUp: Boolean(result.isFollowUp),
    stage: nonEmpty(result.stage, fallback.stage),
    phase: result.phase ?? session.flow.phase,
    interviewIntent: nonEmpty(result.interviewIntent, fallback.interviewIntent),
    evidenceTarget: nonEmpty(result.evidenceTarget, fallback.evidenceTarget),
    resumeAnchor: typeof result.resumeAnchor === "string" ? result.resumeAnchor.trim() : fallback.resumeAnchor,
    avatar: {
      behavior: normalizeBehavior(result.avatar?.behavior ?? result.behavior),
      intensity: normalizeIntensity(result.avatar?.intensity, fallback.avatar.intensity),
      gaze: result.avatar?.gaze === "review" || result.avatar?.gaze === "down" || result.avatar?.gaze === "direct"
        ? result.avatar.gaze
        : fallback.avatar.gaze,
      pose:
        result.avatar?.pose === "lean_in" || result.avatar?.pose === "lean_back" || result.avatar?.pose === "neutral"
          ? result.avatar.pose
          : fallback.avatar.pose
    },
    behavior: normalizeBehavior(result.behavior),
    shouldFinish: Boolean(result.shouldFinish),
    memoryNotes: {
      summaryDelta: result.memoryNotes?.summaryDelta ?? "",
      highlights: safeStringArray(result.memoryNotes?.highlights, 4),
      weaknesses: safeStringArray(result.memoryNotes?.weaknesses, 4),
      pendingFollowUps: safeStringArray(result.memoryNotes?.pendingFollowUps, 4)
    }
  };
}

function normalizeReport(report: EvaluationReport): EvaluationReport {
  return {
    overallScore: clamp(Math.round(Number(report.overallScore) || 70), 0, 100),
    verdict: nonEmpty(report.verdict, "已完成面试评估。"),
    transcriptSummary: nonEmpty(report.transcriptSummary, "本次面试覆盖大模型后训练核心能力。"),
    dimensionScores: Array.isArray(report.dimensionScores) ? report.dimensionScores.slice(0, 8) : [],
    risks: safeStringArray(report.risks, 8),
    suggestions: safeStringArray(report.suggestions, 8)
  };
}

function normalizeResumeAnalysis(analysis: ResumeAnalysis, input: CandidateInput): ResumeAnalysis {
  return {
    candidateSummary: nonEmpty(analysis.candidateSummary, fallbackResumeAnalysis(input).candidateSummary),
    strongestSignals: safeStringArray(analysis.strongestSignals, 6),
    riskHypotheses: safeStringArray(analysis.riskHypotheses, 8),
    projectProbePlan: Array.isArray(analysis.projectProbePlan)
      ? analysis.projectProbePlan.slice(0, 4).map((item) => ({
          projectName: nonEmpty(item.projectName, "候选人项目"),
          mustVerify: safeStringArray(item.mustVerify, 6),
          evidenceToAsk: safeStringArray(item.evidenceToAsk, 6),
          riskIfVague: nonEmpty(item.riskIfVague, "如果缺少证据，需要继续追问个人贡献和指标。")
        }))
      : fallbackResumeAnalysis(input).projectProbePlan,
    paperProbePlan: Array.isArray(analysis.paperProbePlan)
      ? analysis.paperProbePlan.slice(0, 4).map((item) => ({
          paperTitle: nonEmpty(item.paperTitle, input.candidatePacket?.paper.title ?? "候选人论文"),
          mustVerify: safeStringArray(item.mustVerify, 6),
          evidenceToAsk: safeStringArray(item.evidenceToAsk, 6)
        }))
      : fallbackResumeAnalysis(input).paperProbePlan,
    codingFocus: safeStringArray(analysis.codingFocus, 6),
    interviewerStrategy: safeStringArray(analysis.interviewerStrategy, 6)
  };
}

function fallbackResumeAnalysis(input: CandidateInput): ResumeAnalysis {
  const packet = input.candidatePacket;
  const materials = input.supplementalMaterials ?? [];
  return {
    candidateSummary: packet
      ? `${packet.name} 的资料集中在 ${packet.targetRole}，${materials.length ? `并上传了 ${materials.length} 份补充材料；` : ""}需要重点验证项目、论文和基础能力是否有真实证据闭环。`
      : "需要在自我介绍中先确认候选人的项目、论文和个人贡献。",
    strongestSignals: packet?.evidence.slice(0, 4) ?? [],
    riskHypotheses: packet?.openRisks.slice(0, 6) ?? ["简历证据不足，需要追问项目细节。"],
    projectProbePlan:
      packet?.projects.slice(0, 3).map((project) => ({
        projectName: project.name,
        mustVerify: project.riskQuestions.slice(0, 4),
        evidenceToAsk: project.evidence.slice(0, 4),
        riskIfVague: "如果不能说清个人负责模块、指标和失败案例，项目真实性存疑。"
      })) ?? [],
    paperProbePlan: packet
      ? [
          {
            paperTitle: packet.paper.title,
            mustVerify: [
              ...packet.paper.questionAngles.slice(0, 4),
              ...materials.flatMap((material) => material.questionAngles.slice(0, 2))
            ].slice(0, 6),
            evidenceToAsk: [
              ...packet.paper.limitations.slice(0, 3),
              ...materials.flatMap((material) => [...material.keyPoints.slice(0, 2), ...material.evidenceSnippets.slice(0, 1)])
            ].slice(0, 6)
          }
        ]
      : [],
    codingFocus: ["偏好数据处理", "DPO/评测相关 Python 函数", "LeetCode Hot 100 中等算法题"],
    interviewerStrategy: ["回答扎实时提前推进到下一阶段", "回答空泛时继续追问证据、指标和失败案例"]
  };
}

function safeStringArray(value: unknown, limit: number): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0).slice(0, limit)
    : [];
}

function mergeLimited(existing: string[], incoming: string[], limit: number): string[] {
  const seen = new Set<string>();
  const merged: string[] = [];
  for (const item of [...existing, ...incoming]) {
    const trimmed = item.trim();
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      merged.push(trimmed);
    }
  }
  return merged.slice(-limit);
}

function nonEmpty(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function normalizeIntensity(value: unknown, fallback: number): number {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? clamp(numeric, 0, 1) : fallback;
}

function serializePlanningError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function appendCandidateMessage(session: InterviewSession, answer: string): void {
  const previousAssistant = [...session.messages].reverse().find((message) => message.role === "assistant");
  const candidateMessage = {
    role: "candidate" as const,
    content: answer,
    createdAt: new Date().toISOString(),
    phase: previousAssistant?.phase ?? session.flow.phase,
    stage: previousAssistant?.stage ?? phaseTitleForSession(session)
  };
  session.messages.push(candidateMessage);
  session.memory.shortTerm.push(candidateMessage);
  session.memory.shortTerm = session.memory.shortTerm.slice(-8);
}

function commitAssistantTurn(
  session: InterviewSession,
  answer: string,
  result: InterviewTurnResult,
  providerStatus: ProviderStatus
): void {
  const previousPhase = session.flow.phase;
  if (result.phase !== previousPhase) {
    session.flow.completedPhases = mergeLimited(session.flow.completedPhases, [previousPhase], 8) as InterviewPhase[];
    session.flow.phase = result.phase;
  }
  const behavior = normalizeBehavior(result.behavior);
  const assistantMessage = {
    role: "assistant" as const,
    content: result.interviewerReply,
    createdAt: new Date().toISOString(),
    behavior,
    phase: result.phase,
    stage: result.stage,
    interviewIntent: result.interviewIntent
  };
  session.messages.push(assistantMessage);
  session.memory.shortTerm.push(assistantMessage);
  session.memory.shortTerm = session.memory.shortTerm.slice(-8);
  session.turn += 1;
  session.providerStatus = providerStatus;
  session.memory = memoryAgent(session.memory, answer, result);
  session.flow.coveredCompetencies = mergeLimited(session.flow.coveredCompetencies, [result.evidenceTarget], 10);
}
