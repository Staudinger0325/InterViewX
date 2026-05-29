import { INTERVIEW_FLOW, currentPhaseStep, phaseTitleForSession } from "./flow.js";
import type { InterviewRole } from "./roles.js";
import type { AvatarControl, InterviewPhase, InterviewSession } from "./types.js";

export type AgentDecision =
  | "force_current_phase"
  | "stay_for_evidence"
  | "probe_deeper"
  | "advance_if_model_agrees"
  | "handoff_next_agent"
  | "close";

export type AnswerQualityLevel = "empty" | "thin" | "partial" | "evidence_rich";

export interface AnswerQuality {
  level: AnswerQualityLevel;
  score: number;
  chars: number;
  signals: string[];
  weakSignals: string[];
}

export interface AgentRuntime {
  agentId: string;
  agentName: string;
  phase: InterviewPhase;
  phaseTitle: string;
  answeredPhase: InterviewPhase;
  answeredInPhase: number;
  phaseBudget: {
    minAnswers: number;
    maxAnswers: number;
    remainingBeforeForceAdvance: number;
  };
  decision: AgentDecision;
  answerQuality: AnswerQuality;
  evidenceGaps: string[];
  mustAsk: string[];
  mustNotAsk: string[];
  agentSkill: string[];
  questionStyle: string;
  targetKnowledgeLimit: number;
  nextPhaseCandidate?: InterviewPhase;
  avatarPolicy: AvatarControl;
  costPolicy: string[];
}

const PHASE_AGENTS: Record<InterviewPhase, { id: string; name: string; style: string; knowledgeLimit: number }> = {
  opening_self_intro: {
    id: "intake_agent",
    name: "Intake Agent / 自我介绍接待官",
    style: "先听主线，只做轻量澄清，提取项目、论文或系统问题锚点。",
    knowledgeLimit: 0
  },
  resume_anchor: {
    id: "anchor_agent",
    name: "Anchor Agent / 履历锚点官",
    style: "从候选人主动暴露的信息中选择最可验证的锚点，要求按背景、职责、结果和风险展开。",
    knowledgeLimit: 4
  },
  project_deep_dive: {
    id: "evidence_probe_agent",
    name: "Evidence Probe Agent / 项目证据官",
    style: "连续追问个人贡献、数据、指标、失败案例和上线边界，不让回答停在概念层。",
    knowledgeLimit: 6
  },
  paper_deep_dive: {
    id: "paper_design_agent",
    name: "Paper & Design Agent / 论文与方案官",
    style: "算法岗验证论文理解；工程岗验证系统方案，重点追问假设、实验、容量、故障和权衡。",
    knowledgeLimit: 6
  },
  fundamentals_bridge: {
    id: "fundamentals_examiner_agent",
    name: "Fundamentals Examiner Agent / 基础考官",
    style: "从岗位题库抽一道独立八股题，考概念边界、方法对比、失效场景和工程取舍。",
    knowledgeLimit: 16
  },
  coding_oral: {
    id: "coding_coordinator_agent",
    name: "Coding Coordinator Agent / 编程协调官",
    style: "引导进入代码工作区，说明评价维度，不在聊天里泄露题解。",
    knowledgeLimit: 0
  },
  candidate_questions: {
    id: "closing_host_agent",
    name: "Closing Host Agent / 反问收束官",
    style: "回应候选人反问，观察岗位理解，不再开启新的技术考察。",
    knowledgeLimit: 0
  },
  final_report: {
    id: "evaluator_agent",
    name: "Evaluator Agent / 评估官",
    style: "收束实时问答，后续进入结构化评估。",
    knowledgeLimit: 0
  }
};

const SYSTEM_DESIGN_ROLE_IDS = new Set([
  "ai_infra",
  "backend_high_concurrency",
  "frontend_react_ts",
  "operator_cuda",
  "sre_devops",
  "system_architect",
  "database_engineer"
]);

export function buildAgentRuntime(
  session: InterviewSession,
  role: InterviewRole,
  latestCandidateAnswer: string
): AgentRuntime {
  const phase = session.flow.phase;
  const answeredPhase = latestAssistantPhase(session) ?? phase;
  const step = currentPhaseStep(phase);
  const answeredInPhase = session.flow.phaseAnswerCounts[phase] ?? 0;
  const quality = assessAnswerQuality(latestCandidateAnswer);
  const evidenceGaps = inferEvidenceGaps(session, role, phase, quality, latestCandidateAnswer);
  const decision = decideNextAction(session, phase, answeredPhase, answeredInPhase, quality, evidenceGaps);
  const phaseAgent = PHASE_AGENTS[phase];
  const nextPhaseCandidate = nextPhase(phase);

  return {
    agentId: phaseAgent.id,
    agentName: phaseAgent.name,
    phase,
    phaseTitle: phaseTitleForSession(session, phase),
    answeredPhase,
    answeredInPhase,
    phaseBudget: {
      minAnswers: step.minAnswers,
      maxAnswers: step.maxAnswers,
      remainingBeforeForceAdvance: Math.max(0, step.maxAnswers - answeredInPhase)
    },
    decision,
    answerQuality: quality,
    evidenceGaps,
    mustAsk: buildMustAsk(session, role, phase, quality, evidenceGaps),
    mustNotAsk: buildMustNotAsk(phase, role.id),
    agentSkill: buildAgentSkill(session, role, phase, phaseAgent.style, decision, evidenceGaps),
    questionStyle: buildQuestionStyle(phase, quality, decision),
    targetKnowledgeLimit: phaseAgent.knowledgeLimit,
    nextPhaseCandidate,
    avatarPolicy: avatarPolicyFor(phase, quality, decision),
    costPolicy: [
      "本轮不触发额外规划、检索或记忆模型调用；只使用当前 runtime、最近对话、简历包、补充材料和 selectedQuestions。",
      "只问一个主问题，<speak> 控制在 70-170 个中文字符；不输出答案要点，不输出思考过程。",
      "如果需要推进阶段，只在回答质量达到 partial/evidence_rich 且阶段最小轮次满足时提出。"
    ]
  };
}

function latestAssistantPhase(session: InterviewSession): InterviewPhase | undefined {
  return [...session.messages].reverse().find((message) => message.role === "assistant")?.phase;
}

function assessAnswerQuality(answer: string): AnswerQuality {
  const compact = answer.replace(/\s+/g, "");
  const signals = collectMatches(answer, [
    [/我(负责|实现|设计|主导|优化|排查|写了|接入|上线|复盘)/g, "个人动作"],
    [/(QPS|TPS|P99|P95|RT|latency|吞吐|延迟|GPU|显存|CPU|内存|IO|带宽)/gi, "系统指标"],
    [/(准确率|召回|AUC|F1|loss|BLEU|ROUGE|win rate|胜率|通过率|错误率|SLO|SLI)/gi, "效果指标"],
    [/(\d+(\.\d+)?%|\d+(\.\d+)?(ms|s|GB|MB|万|亿|k|K|qps|QPS))/g, "数字证据"],
    [/(对照|消融|ablation|baseline|实验组|验证集|灰度|A\/B|benchmark|profile|EXPLAIN)/gi, "验证方法"],
    [/(失败|回滚|事故|badcase|瓶颈|退化|异常|误差|偏差|冲突|锁等待|超时|OOM)/gi, "失败复盘"],
    [/(边界|取舍|权衡|风险|兜底|fallback|降级|幂等|一致性|安全|权限)/gi, "边界取舍"]
  ]);
  const weakSignals = collectMatches(answer, [
    [/(了解|熟悉|参与|接触过|大概|应该|可能|感觉|差不多|一些|相关)/g, "泛化措辞"],
    [/(没有太多|记不清|忘了|不确定|不好说|没细看)/g, "证据不足"]
  ]);
  const hasOwnership = signals.includes("个人动作");
  const base =
    compact.length >= 220 ? 4 :
      compact.length >= 120 ? 3 :
        compact.length >= 55 ? 2 :
          compact.length >= 18 ? 1 : 0;
  const score = clamp(base + unique(signals).length + (hasOwnership ? 1 : 0) - unique(weakSignals).length, 0, 10);
  const level: AnswerQualityLevel =
    compact.length < 12 ? "empty" :
      score <= 2 ? "thin" :
        score <= 5 ? "partial" : "evidence_rich";

  return {
    level,
    score,
    chars: compact.length,
    signals: unique(signals),
    weakSignals: unique(weakSignals)
  };
}

function inferEvidenceGaps(
  session: InterviewSession,
  role: InterviewRole,
  phase: InterviewPhase,
  quality: AnswerQuality,
  answer: string
): string[] {
  const signals = new Set(quality.signals);
  const compact = answer.replace(/\s+/g, "");
  const gaps: string[] = [];
  const addIfMissing = (hasSignal: boolean, gap: string) => {
    if (!hasSignal) {
      gaps.push(gap);
    }
  };
  const hasKeyword = (pattern: RegExp) => pattern.test(answer);
  const project = session.flow.selectedProjectAnchor || session.candidatePacket.projects[0]?.name || "候选人项目";
  const paper = session.flow.selectedPaperAnchor || session.candidatePacket.paper.title || "论文/技术报告";
  const isDesign = SYSTEM_DESIGN_ROLE_IDS.has(role.id);

  if (quality.level === "empty" || quality.level === "thin") {
    gaps.push("回答过短，需要候选人补充可验证事实");
  }

  if (phase === "opening_self_intro") {
    addIfMissing(compact.length >= 80, "技术主线不清楚");
    addIfMissing(hasKeyword(/项目|系统|平台|服务|实验|模型|算子|数据库|前端|后端|运维|架构/), "缺少可追问项目或系统锚点");
    addIfMissing(hasKeyword(/论文|报告|方案|复现|设计|事故|上线/), "缺少论文、技术方案或复杂问题锚点");
    return unique(gaps).slice(0, 5);
  }

  if (phase === "resume_anchor") {
    addIfMissing(hasKeyword(new RegExp(escapeRegex(project.slice(0, Math.min(project.length, 8))))), "没有明确选择最熟悉锚点");
    addIfMissing(signals.has("个人动作"), "缺少个人负责边界");
    addIfMissing(signals.has("数字证据") || signals.has("效果指标") || signals.has("系统指标"), "缺少结果指标或规模证据");
    addIfMissing(signals.has("失败复盘"), "缺少失败案例或反例");
    return unique(gaps).slice(0, 6);
  }

  if (phase === "project_deep_dive") {
    addIfMissing(signals.has("个人动作"), `没有说清在「${project}」中的个人动作`);
    addIfMissing(signals.has("数字证据") || signals.has("效果指标") || signals.has("系统指标"), "缺少数据、规模、指标或 profile 证据");
    addIfMissing(signals.has("验证方法"), "缺少对照实验、压测、执行计划或诊断方法");
    addIfMissing(signals.has("失败复盘"), "缺少失败案例、线上问题或 badcase 复盘");
    addIfMissing(signals.has("边界取舍"), "缺少上线边界、回滚、降级或取舍");
    return unique(gaps).slice(0, 7);
  }

  if (phase === "paper_deep_dive") {
    if (isDesign) {
      addIfMissing(hasKeyword(/目标|场景|用户|业务|需求/), "缺少业务目标或设计目标");
      addIfMissing(signals.has("数字证据") || signals.has("系统指标"), "缺少容量、QPS、P99、数据量或硬件约束");
      addIfMissing(hasKeyword(/链路|模块|组件|表|接口|状态|数据流|拓扑/), "缺少核心链路、组件边界或数据模型");
      addIfMissing(signals.has("失败复盘") || signals.has("边界取舍"), "缺少故障模式、降级、回滚或一致性取舍");
    } else {
      addIfMissing(
        hasKeyword(new RegExp(escapeRegex(paper.slice(0, Math.min(paper.length, 10))))) ||
          hasKeyword(/论文|方法|模型|算法|假设/),
        "没有明确论文或方法对象"
      );
      addIfMissing(hasKeyword(/动机|问题|解决|假设/), "缺少论文动机和核心假设");
      addIfMissing(signals.has("验证方法") || signals.has("效果指标"), "缺少实验设计、基线或指标");
      addIfMissing(signals.has("失败复盘") || signals.has("边界取舍"), "缺少局限、失效场景或迁移风险");
    }
    return unique(gaps).slice(0, 7);
  }

  if (phase === "fundamentals_bridge") {
    addIfMissing(hasKeyword(/因为|所以|本质|原理|机制|公式|复杂度|一致性|隔离级别|调度/), "缺少原理解释");
    addIfMissing(hasKeyword(/相比|区别|差异|取舍|适合|不适合/), "缺少方法对比和适用边界");
    addIfMissing(signals.has("失败复盘") || signals.has("边界取舍"), "缺少失效场景或工程风险");
    return unique(gaps).slice(0, 5);
  }

  return unique(gaps).slice(0, 4);
}

function decideNextAction(
  session: InterviewSession,
  phase: InterviewPhase,
  answeredPhase: InterviewPhase,
  answeredInPhase: number,
  quality: AnswerQuality,
  gaps: string[]
): AgentDecision {
  if (phase === "final_report") {
    return "close";
  }
  if (phase === "coding_oral" || phase === "candidate_questions") {
    return "handoff_next_agent";
  }
  if (phase !== answeredPhase) {
    return "handoff_next_agent";
  }

  const step = currentPhaseStep(phase);
  const minSatisfied = answeredInPhase >= step.minAnswers;
  const maxReached = answeredInPhase >= step.maxAnswers;
  const weak = quality.level === "empty" || quality.level === "thin";
  if (maxReached) {
    return "advance_if_model_agrees";
  }
  if (weak || gaps.length >= 4) {
    return minSatisfied ? "stay_for_evidence" : "force_current_phase";
  }
  if (minSatisfied && (quality.level === "evidence_rich" || gaps.length <= 2)) {
    return "advance_if_model_agrees";
  }
  return "probe_deeper";
}

function buildMustAsk(
  session: InterviewSession,
  role: InterviewRole,
  phase: InterviewPhase,
  quality: AnswerQuality,
  gaps: string[]
): string[] {
  const project = session.flow.selectedProjectAnchor || session.candidatePacket.projects[0]?.name || "你最熟悉的项目";
  const paper = session.flow.selectedPaperAnchor || session.candidatePacket.paper.title || "论文/技术报告";
  const isDesign = SYSTEM_DESIGN_ROLE_IDS.has(role.id);
  const topGap = gaps[0];

  if (phase === "opening_self_intro") {
    return ["让候选人明确技术主线、最熟悉项目/系统、个人负责模块，以及可继续追问的论文、方案或线上问题。"];
  }
  if (phase === "resume_anchor") {
    return [`要求候选人从「${project}」或他更熟悉的经历中选一个锚点，并按背景、个人贡献、指标、失败案例展开。`];
  }
  if (phase === "project_deep_dive") {
    return [
      topGap ? `围绕「${project}」补齐证据缺口：${topGap}。` : `继续验证「${project}」的个人贡献、指标和失败复盘。`,
      quality.level === "evidence_rich" ? "基于上一轮的具体数字或失败案例追问下一层原因，不重复让候选人从头讲。" : "如果候选人仍然空泛，要求给出一个具体样本、日志、指标或决策记录。"
    ];
  }
  if (phase === "paper_deep_dive") {
    return [
      isDesign
        ? `让候选人把方案落到目标、容量、核心链路、故障模式和取舍；优先补齐：${topGap ?? "容量或故障边界"}。`
        : `围绕「${paper}」验证动机、假设、实验和局限；优先补齐：${topGap ?? "实验和局限证据"}。`
    ];
  }
  if (phase === "fundamentals_bridge") {
    return ["从 knowledgeBase.selectedQuestions 中选一道未覆盖的题；只问题目或场景化追问，不输出 answerKey。"];
  }
  if (phase === "coding_oral") {
    return ["引导候选人进入代码工作区完成题目，并说明可请求提示和提交评估。"];
  }
  if (phase === "candidate_questions") {
    return ["给候选人反问机会；如对方没有问题，请他补充本轮最想强调的一点。"];
  }
  return ["结束实时问答，进入结构化评估。"];
}

function buildMustNotAsk(phase: InterviewPhase, roleId: string): string[] {
  const common = [
    "不要一次问多个并列大问题。",
    "不要替候选人回答，不要输出评分细则或答案要点。",
    "不要重复上一轮已经问过且候选人已经回答的原问题。"
  ];
  const phaseRules: Partial<Record<InterviewPhase, string[]>> = {
    opening_self_intro: ["不要在自我介绍阶段考独立八股。"],
    resume_anchor: ["不要还没选锚点就切基础题。"],
    project_deep_dive: ["不要脱离候选人的项目直接背题库定义。"],
    paper_deep_dive: SYSTEM_DESIGN_ROLE_IDS.has(roleId)
      ? ["不要把系统设计岗误当论文背诵；必须考目标、容量、链路、故障和取舍。"]
      : ["不要臆造论文细节；先让候选人说明自己的理解。"],
    fundamentals_bridge: ["不要接着项目聊天；这是独立基础题，不要透露 answerKey。"],
    candidate_questions: ["不要再开启新技术考察。"],
    final_report: ["不要再提问。"]
  };
  return [...common, ...(phaseRules[phase] ?? [])];
}

function buildAgentSkill(
  session: InterviewSession,
  role: InterviewRole,
  phase: InterviewPhase,
  style: string,
  decision: AgentDecision,
  gaps: string[]
): string[] {
  const roleSignals = role.competencies.slice(0, 4).join("；");
  const redFlags = role.redFlags.slice(0, 3).join("；");
  return [
    `当前 Agent 定位：${style}`,
    `岗位核心能力：${roleSignals}`,
    `主要风险信号：${redFlags}`,
    `流程决策：${decision}。阶段为 ${phaseTitleForSession(session, phase)}，证据缺口 ${gaps.length ? gaps.slice(0, 3).join("；") : "较少"}。`,
    "追问方法：先承接一个事实，再只问一个最能验证真实性的问题；要求候选人给出个人动作、指标、样本、失败或边界。"
  ];
}

function buildQuestionStyle(phase: InterviewPhase, quality: AnswerQuality, decision: AgentDecision): string {
  if (decision === "handoff_next_agent") {
    return "先用一句话切换到新环节，再问本阶段第一道问题。";
  }
  if (quality.level === "empty" || quality.level === "thin") {
    return "语气严肃但克制，明确要求补一个可验证细节。";
  }
  if (phase === "fundamentals_bridge") {
    return "直接、短句、独立八股，不铺垫答案。";
  }
  if (quality.level === "evidence_rich") {
    return "认可一个具体证据后深入下一层原因或边界。";
  }
  return "承接候选人上一句，补齐一个证据缺口。";
}

function avatarPolicyFor(phase: InterviewPhase, quality: AnswerQuality, decision: AgentDecision): AvatarControl {
  if (phase === "candidate_questions") {
    return { behavior: "warm_smile", intensity: 0.56, gaze: "direct", pose: "lean_back" };
  }
  if (phase === "final_report") {
    return { behavior: "summarize", intensity: 0.6, gaze: "direct", pose: "lean_back" };
  }
  if (phase === "coding_oral") {
    return { behavior: "polite_ask", intensity: 0.62, gaze: "review", pose: "neutral" };
  }
  if (quality.level === "empty" || quality.level === "thin" || decision === "stay_for_evidence") {
    return { behavior: "serious_followup", intensity: 0.86, gaze: "direct", pose: "lean_in" };
  }
  if (quality.level === "evidence_rich" && decision === "advance_if_model_agrees") {
    return { behavior: "encourage", intensity: 0.64, gaze: "direct", pose: "lean_back" };
  }
  return { behavior: "polite_ask", intensity: 0.66, gaze: "direct", pose: "neutral" };
}

function nextPhase(phase: InterviewPhase): InterviewPhase | undefined {
  const index = INTERVIEW_FLOW.findIndex((step) => step.phase === phase);
  return index >= 0 ? INTERVIEW_FLOW[Math.min(index + 1, INTERVIEW_FLOW.length - 1)].phase : undefined;
}

function collectMatches(answer: string, patterns: Array<[RegExp, string]>): string[] {
  const matches: string[] = [];
  for (const [pattern, label] of patterns) {
    pattern.lastIndex = 0;
    if (pattern.test(answer)) {
      matches.push(label);
    }
  }
  return matches;
}

function unique<T>(values: T[]): T[] {
  return Array.from(new Set(values));
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
