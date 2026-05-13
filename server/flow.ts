import type {
  CandidatePacket,
  InterviewPhase,
  InterviewSession,
  InterviewTurnResult,
  FlowState
} from "./types.js";
import { fallbackKnowledgeQuestion } from "./knowledge.js";

export interface FlowStep {
  phase: InterviewPhase;
  title: string;
  goal: string;
  minAnswers: number;
  maxAnswers: number;
}

export const INTERVIEW_FLOW: FlowStep[] = [
  {
    phase: "opening_self_intro",
    title: "自我介绍",
    goal: "让候选人主动铺开研究/项目主线，面试官先听而不是抢先考八股。",
    minAnswers: 1,
    maxAnswers: 1
  },
  {
    phase: "resume_anchor",
    title: "履历锚点确认",
    goal: "从自我介绍里选择一个项目或论文锚点，明确候选人的真实贡献和可追问证据。",
    minAnswers: 1,
    maxAnswers: 1
  },
  {
    phase: "project_deep_dive",
    title: "项目深挖",
    goal: "围绕项目背景、个人贡献、指标、失败案例和复盘追问真实性。",
    minAnswers: 3,
    maxAnswers: 5
  },
  {
    phase: "paper_deep_dive",
    title: "论文追问",
    goal: "先让候选人介绍论文/技术报告，再围绕动机、方法假设、实验、局限和复现理解追问。",
    minAnswers: 2,
    maxAnswers: 4
  },
  {
    phase: "fundamentals_bridge",
    title: "基础补充",
    goal: "在项目和论文之后做独立八股理论考查，覆盖核心概念、方法对比、边界和系统权衡。",
    minAnswers: 4,
    maxAnswers: 6
  },
  {
    phase: "coding_oral",
    title: "算法编程",
    goal: "让候选人在网页工作区完成 1-3 道机器学习模块或 LeetCode 风格编程题，并按代码、用时和提示记录评估。",
    minAnswers: 1,
    maxAnswers: 1
  },
  {
    phase: "candidate_questions",
    title: "候选人反问",
    goal: "给候选人反问机会，观察岗位理解和沟通成熟度。",
    minAnswers: 1,
    maxAnswers: 1
  },
  {
    phase: "final_report",
    title: "评估报告",
    goal: "结束实时问答，进入评估报告生成。",
    minAnswers: 0,
    maxAnswers: 0
  }
];

export const OPENING_SELF_INTRO_QUESTION =
  "你好，我们开始这轮大模型后训练算法岗模拟面试。请先用 1-2 分钟做个自我介绍，重点说你的研究或项目主线、你最熟悉的一个项目，以及你读过或复现过的一篇相关论文。";

export function createInitialFlow(candidatePacket: CandidatePacket): FlowState {
  return {
    phase: "opening_self_intro",
    completedPhases: [],
    phaseAnswerCounts: {},
    coveredCompetencies: [],
    selfIntroSummary: "",
    selectedProjectAnchor: candidatePacket.projects[0]?.name ?? "",
    selectedPaperAnchor: candidatePacket.paper.title,
    unresolvedRisks: candidatePacket.openRisks.slice(0, 6)
  };
}

export function createFlowPlanStages() {
  return INTERVIEW_FLOW.filter((step) => step.phase !== "final_report").map((step) => ({
    phase: step.phase,
    name: step.title,
    focus: step.goal,
    targetTurns: step.maxAnswers,
    sampleQuestions: sampleQuestionsForPhase(step.phase)
  }));
}

export function currentPhaseStep(phase: InterviewPhase): FlowStep {
  return INTERVIEW_FLOW.find((step) => step.phase === phase) ?? INTERVIEW_FLOW[0];
}

export function phaseTitle(phase: InterviewPhase): string {
  return currentPhaseStep(phase).title;
}

export function advanceFlowAfterCandidateAnswer(session: InterviewSession, answer: string): void {
  const answeredPhase = findLastAssistantPhase(session) ?? session.flow.phase;
  const nextCount = (session.flow.phaseAnswerCounts[answeredPhase] ?? 0) + 1;
  session.flow.phaseAnswerCounts = {
    ...session.flow.phaseAnswerCounts,
    [answeredPhase]: nextCount
  };

  updateAnchors(session, answeredPhase, answer);

  const step = currentPhaseStep(answeredPhase);
  const mustAdvance = answeredPhase !== "final_report" && nextCount >= step.maxAnswers;
  if (mustAdvance) {
    session.flow.completedPhases = addUnique(session.flow.completedPhases, answeredPhase);
    session.flow.phase = nextPhase(answeredPhase);
  } else {
    session.flow.phase = answeredPhase;
  }

  if (session.turn + 1 >= session.maxTurns && session.flow.phase !== "final_report") {
    session.flow.phase = "candidate_questions";
  }
}

export function ensureTurnMatchesPhase(result: InterviewTurnResult, session: InterviewSession): InterviewTurnResult {
  const phase = resolveProposedPhase(result.phase, session);
  const weakAnswer = latestCandidateAnswer(session).replace(/\s+/g, "").length < 40;
  const fallbackAvatar = defaultAvatarForPhase(phase);
  const avatar = result.avatar ?? fallbackAvatar;
  const normalizedAvatar = {
    ...avatar,
    behavior: weakAnswer && phase !== "candidate_questions" && phase !== "final_report" ? "serious_followup" : avatar.behavior,
    intensity:
      weakAnswer && phase !== "candidate_questions" && phase !== "final_report"
        ? Math.max(0.82, avatar.intensity)
        : phase === "coding_oral" && avatar.gaze === "direct"
          ? Math.max(0.62, avatar.intensity)
          : avatar.intensity,
    gaze: phase === "coding_oral" && avatar.gaze === "direct" ? "review" : avatar.gaze,
    pose:
      weakAnswer && phase !== "candidate_questions" && phase !== "final_report"
        ? "lean_in" as const
        : avatar.pose ?? fallbackAvatar.pose
  };
  return {
    ...result,
    phase,
    stage: result.stage || phaseTitle(phase),
    interviewIntent: result.interviewIntent || defaultIntentForPhase(phase),
    evidenceTarget: result.evidenceTarget || defaultEvidenceTarget(session, phase),
    resumeAnchor: result.resumeAnchor || defaultAnchor(session, phase),
    avatar: normalizedAvatar,
    behavior: normalizedAvatar.behavior,
    isFollowUp: result.isFollowUp || weakAnswer,
    shouldFinish: result.shouldFinish || phase === "final_report"
  };
}

export function fallbackTurnForCurrentPhase(session: InterviewSession, answer: string): InterviewTurnResult {
  const phase = session.flow.phase;
  const weak = answer.trim().length < 60;
  const project = session.flow.selectedProjectAnchor || session.candidatePacket.projects[0]?.name || "你最熟悉的项目";
  const paper = session.flow.selectedPaperAnchor || session.candidatePacket.paper.title || "你提到的论文";
  const answeredInPhase = session.flow.phaseAnswerCounts[phase] ?? 0;
  const question = fallbackQuestion(phase, project, paper, weak, answeredInPhase);

  return {
    interviewerReply: question,
    isFollowUp: weak || phase === "project_deep_dive" || phase === "paper_deep_dive",
    stage: phaseTitle(phase),
    phase,
    interviewIntent: defaultIntentForPhase(phase),
    evidenceTarget: defaultEvidenceTarget(session, phase),
    resumeAnchor: defaultAnchor(session, phase),
    avatar: {
      behavior: weak ? "serious_followup" : phase === "final_report" ? "summarize" : phase === "candidate_questions" ? "encourage" : "polite_ask",
      intensity: weak ? 0.85 : phase === "candidate_questions" ? 0.55 : 0.65,
      gaze: phase === "coding_oral" ? "review" : weak ? "direct" : "direct",
      pose: weak ? "lean_in" : phase === "candidate_questions" || phase === "final_report" ? "lean_back" : "neutral"
    },
    behavior: weak ? "serious_followup" : phase === "final_report" ? "summarize" : phase === "candidate_questions" ? "encourage" : "polite_ask",
    shouldFinish: phase === "final_report",
    memoryNotes: {
      summaryDelta: `${phaseTitle(phase)}阶段：候选人回答长度 ${answer.length}，${weak ? "信息偏少，需要继续要证据。" : "可继续基于锚点追问。"}`,
      highlights: weak ? [] : [`在${phaseTitle(phase)}阶段提供了可继续验证的信息`],
      weaknesses: weak ? ["回答偏短，缺少个人贡献、指标或失败案例"] : [],
      pendingFollowUps: weak ? [defaultEvidenceTarget(session, phase)] : []
    }
  };
}

export function phaseInstruction(session: InterviewSession): string {
  const phase = session.flow.phase;
  const project = session.flow.selectedProjectAnchor || session.candidatePacket.projects[0]?.name || "候选人的项目";
  const paper = session.flow.selectedPaperAnchor || session.candidatePacket.paper.title || "候选人的论文";
  const answeredInPhase = session.flow.phaseAnswerCounts[phase] ?? 0;

  const common = [
    `当前候选阶段：${phase}（${phaseTitle(phase)}），本阶段已回答 ${answeredInPhase} 轮，阶段预算 ${currentPhaseStep(phase).minAnswers}-${currentPhaseStep(phase).maxAnswers} 轮。`,
    "你可以生成当前阶段的下一句追问；如果本阶段已达到最小轮次且证据充分，可以把 <phase> 设置为下一阶段来推进。",
    "没有达到最小轮次、回答空泛、缺少证据时必须留在当前阶段继续追问。",
    "每轮只问一个主问题，不讲课，不替候选人回答。"
  ];

  const phaseRules: Record<InterviewPhase, string[]> = {
    opening_self_intro: [
      "本阶段只用于自我介绍。除非候选人完全跑题，否则不要问技术八股。",
      "如果需要补充，只让候选人聚焦项目主线、论文/技术报告和个人贡献。"
    ],
    resume_anchor: [
      "先承接候选人的自我介绍，再选择一个项目或论文作为后续追问锚点。",
      "不要急着考知识点；先让候选人用项目介绍的方式说清背景、个人贡献、关键结果和失败案例。"
    ],
    project_deep_dive: [
      `围绕项目锚点「${project}」追问。`,
      answeredInPhase === 0
        ? "如果候选人上一轮还没有完整介绍项目，先请他补一个 1 分钟项目介绍：背景、个人贡献、指标和失败案例。"
        : "基于候选人上一轮项目介绍逐步追问，不要重复让他从头讲。",
      "优先问个人贡献、数据来源与清洗、实验配置、指标变化、失败案例、复盘结论。",
      "不得脱离项目直接问 SFT/DPO 定义题。"
    ],
    paper_deep_dive: [
      `围绕论文/技术报告锚点「${paper}」追问。`,
      answeredInPhase === 0
        ? "第一问只让候选人先介绍论文/技术报告：它解决什么问题、核心思路是什么、候选人读完或复现后最大的判断是什么。"
        : "候选人已经介绍过论文，现在再逐步追问动机、核心假设、方法差异、实验设计、局限和复现判断。",
      "问题必须能判断候选人是否真读过，而不是背过摘要。"
    ],
    fundamentals_bridge: [
      "基础题必须后置，但本阶段是独立八股理论考查，不需要强行接到前面的项目或论文锚点。",
      "必须从岗位知识库 selectedQuestions 中选择一道题提问；不要给答案要点。",
      "每轮覆盖不同类别，优先 SFT、DPO/RLHF、LoRA/QLoRA、评测污染、偏好数据噪声、训练/推理系统。",
      "问题可以是直接理论题、方法对比题或轻度场景题，并在 evidence_target 里写 knowledge:<题目id>。"
    ],
    coding_oral: [
      "进入网页编程题环节。请候选人阅读右侧/下方编程题工作区并开始写 Python 代码。",
      "不要要求候选人口述伪代码；提醒他可以在卡壳时点击“请求提示”，你会结合代码和用时给提示。"
    ],
    candidate_questions: [
      "留给候选人反问。可以简短回应候选人的问题，但不要再开启新的技术考察。",
      "如果候选人没有问题，请请他总结这轮面试中最想补充的一点。"
    ],
    final_report: [
      "实时问答已结束。用一句话收束，不再提出新的技术题，并设置 should_finish=true。"
    ]
  };

  return [...common, ...phaseRules[phase]].join("\n");
}

export function phaseProgress(session: InterviewSession) {
  return INTERVIEW_FLOW.map((step) => ({
    phase: step.phase,
    title: step.title,
    goal: step.goal,
    completed: session.flow.completedPhases.includes(step.phase),
    current: session.flow.phase === step.phase,
    answered: session.flow.phaseAnswerCounts[step.phase] ?? 0,
    target: step.maxAnswers
  }));
}

export function completeCodingPhase(session: InterviewSession): void {
  session.flow.phaseAnswerCounts = {
    ...session.flow.phaseAnswerCounts,
    coding_oral: Math.max(1, session.flow.phaseAnswerCounts.coding_oral ?? 0)
  };
  session.flow.completedPhases = addUnique(session.flow.completedPhases, "coding_oral");
  session.flow.phase = "candidate_questions";
}

function findLastAssistantPhase(session: InterviewSession): InterviewPhase | undefined {
  return [...session.messages].reverse().find((message) => message.role === "assistant")?.phase;
}

function latestCandidateAnswer(session: InterviewSession): string {
  return [...session.messages].reverse().find((message) => message.role === "candidate")?.content ?? "";
}

function nextPhase(phase: InterviewPhase): InterviewPhase {
  const index = INTERVIEW_FLOW.findIndex((step) => step.phase === phase);
  return INTERVIEW_FLOW[Math.min(index + 1, INTERVIEW_FLOW.length - 1)].phase;
}

function resolveProposedPhase(proposed: InterviewPhase | undefined, session: InterviewSession): InterviewPhase {
  const current = session.flow.phase;
  if (!proposed || proposed === current) {
    return current;
  }

  const proposedIndex = INTERVIEW_FLOW.findIndex((step) => step.phase === proposed);
  const currentIndex = INTERVIEW_FLOW.findIndex((step) => step.phase === current);
  if (proposedIndex < 0 || currentIndex < 0) {
    return current;
  }

  const step = currentPhaseStep(current);
  const count = session.flow.phaseAnswerCounts[current] ?? 0;
  const canAdvanceOneStep = proposedIndex === currentIndex + 1 && count >= step.minAnswers;
  if (canAdvanceOneStep) {
    return proposed;
  }
  if (count >= step.maxAnswers && proposedIndex >= currentIndex + 1) {
    return INTERVIEW_FLOW[Math.min(currentIndex + 1, INTERVIEW_FLOW.length - 1)].phase;
  }
  return current;
}

function updateAnchors(session: InterviewSession, answeredPhase: InterviewPhase, answer: string): void {
  if (answeredPhase === "opening_self_intro") {
    const summary = answer.replace(/\s+/g, " ").slice(0, 220);
    session.flow.selfIntroSummary = summary;
    session.memory.selfIntroSummary = summary;
  }

  const projectHit = session.candidatePacket.projects.find((project) => answer.includes(project.name.slice(0, 6)));
  if (projectHit) {
    session.flow.selectedProjectAnchor = projectHit.name;
    session.memory.resumeAnchors = addUnique(session.memory.resumeAnchors, projectHit.name).slice(-4);
  }

  const paperTitle = session.candidatePacket.paper.title;
  const mentionsPaper =
    answer.includes("DPO") ||
    answer.includes("InstructGPT") ||
    answer.includes("QLoRA") ||
    answer.includes("LoRA") ||
    answer.includes(paperTitle.slice(0, 12));
  if (mentionsPaper) {
    session.flow.selectedPaperAnchor = paperTitle;
    session.memory.paperAnchors = addUnique(session.memory.paperAnchors, paperTitle).slice(-4);
  }
}

function fallbackQuestion(
  phase: InterviewPhase,
  project: string,
  paper: string,
  weak: boolean,
  answeredInPhase: number
): string {
  if (weak && phase !== "paper_deep_dive" && phase !== "candidate_questions" && phase !== "final_report") {
    return "你的回答还比较概括。我先不换题，请补充一个可验证细节：你亲自做了什么、用什么指标判断有效、有没有失败或反例？";
  }

  const questions: Record<InterviewPhase, string> = {
    opening_self_intro: OPENING_SELF_INTRO_QUESTION,
    resume_anchor: `谢谢。你自我介绍里我先抓一个锚点：请选「${project}」或你更熟悉的项目，按背景、你的个人贡献、最关键指标和一个失败案例展开说一下。`,
    project_deep_dive: `继续深挖「${project}」。这个项目里最容易被误判为“有效”的实验现象是什么？你当时怎样用数据切分、对照实验或人工评测排除偶然提升？`,
    paper_deep_dive: answeredInPhase === 0
        ? `我们切到论文追问。请先用一分钟介绍「${paper}」：它解决什么问题、核心思路是什么，以及你读完或复现后最大的判断是什么？`
        : `我们切到论文追问。以「${paper}」为例，请你说明它相对 PPO/RLHF 或 SFT 解决了什么问题，核心假设是什么，以及你认为最容易失效的场景。`,
    fundamentals_bridge: `下面进入基础知识考查。${fallbackKnowledgeQuestion("fundamentals_bridge").question}`,
    coding_oral: "下面进入算法编程环节。请阅读页面里的 Python 编程题，先写代码；如果卡住可以请求提示，提交后我会按正确性、复杂度、边界和代码质量评估。",
    candidate_questions: "技术问题先到这里。最后留一点时间给你反问：关于这个岗位、后训练团队的工作方式或评估标准，你有什么想了解的？",
    final_report: "我先简短回应到这里。本轮实时面试结束，接下来我会基于刚才的证据生成结构化评估报告。"
  };
  return questions[phase];
}

function defaultIntentForPhase(phase: InterviewPhase): string {
  const intents: Record<InterviewPhase, string> = {
    opening_self_intro: "listen_self_intro",
    resume_anchor: "select_resume_anchor",
    project_deep_dive: "verify_project_depth",
    paper_deep_dive: "verify_paper_understanding",
    fundamentals_bridge: "verify_independent_fundamentals",
    coding_oral: "coding_workspace_probe",
    candidate_questions: "candidate_reverse_question",
    final_report: "close_realtime_interview"
  };
  return intents[phase];
}

function defaultAvatarForPhase(phase: InterviewPhase) {
  if (phase === "candidate_questions") {
    return { behavior: "encourage" as const, intensity: 0.55, gaze: "direct" as const, pose: "lean_back" as const };
  }
  if (phase === "final_report") {
    return { behavior: "summarize" as const, intensity: 0.6, gaze: "direct" as const, pose: "lean_back" as const };
  }
  if (phase === "coding_oral") {
    return { behavior: "polite_ask" as const, intensity: 0.62, gaze: "review" as const, pose: "neutral" as const };
  }
  return { behavior: "polite_ask" as const, intensity: 0.65, gaze: "direct" as const, pose: "neutral" as const };
}

function defaultEvidenceTarget(session: InterviewSession, phase: InterviewPhase): string {
  const project = session.flow.selectedProjectAnchor || session.candidatePacket.projects[0]?.name || "项目";
  const paper = session.flow.selectedPaperAnchor || session.candidatePacket.paper.title || "论文";
  const targets: Record<InterviewPhase, string> = {
    opening_self_intro: "候选人主动提供的项目、论文和个人贡献线索",
    resume_anchor: "项目背景、个人贡献、结果指标、失败案例",
    project_deep_dive: `${project} 的数据、实验、指标、失败复盘`,
    paper_deep_dive: `${paper} 的动机、假设、实验和局限`,
    fundamentals_bridge: "独立八股理论知识、方法对比和适用边界",
    coding_oral: "代码正确性、边界条件、复杂度、工程可实现性",
    candidate_questions: "候选人的岗位理解和反问质量",
    final_report: "整轮面试证据"
  };
  return targets[phase];
}

function defaultAnchor(session: InterviewSession, phase: InterviewPhase): string {
  if (phase === "paper_deep_dive") {
    return session.flow.selectedPaperAnchor || session.candidatePacket.paper.title;
  }
  if (phase === "project_deep_dive" || phase === "resume_anchor") {
    return session.flow.selectedProjectAnchor || session.candidatePacket.projects[0]?.name || "";
  }
  return session.flow.selectedProjectAnchor || session.flow.selectedPaperAnchor || "";
}

function sampleQuestionsForPhase(phase: InterviewPhase): string[] {
  const samples: Record<InterviewPhase, string[]> = {
    opening_self_intro: ["请用 1-2 分钟介绍你的研究/项目主线、最熟悉项目和一篇相关论文。"],
    resume_anchor: ["你刚才提到的项目里，哪一部分是你亲自负责并且最能体现技术判断的？"],
    project_deep_dive: ["这个项目的核心指标怎么定义？失败过的实验是什么，后来怎么复盘？"],
    paper_deep_dive: [
      "请先介绍这篇论文/技术报告解决的问题、核心思路和你读完或复现后的判断。",
      "这篇论文的核心假设是什么？它在哪些数据分布或场景下可能失效？"
    ],
    fundamentals_bridge: ["DPO 相比 PPO 式 RLHF 简化了什么？它的关键假设和局限是什么？"],
    coding_oral: ["完成一道偏好数据处理或 LeetCode Hot 100 风格 Python 编程题。"],
    candidate_questions: ["你有什么想反问岗位或团队的问题？"],
    final_report: []
  };
  return samples[phase];
}

function addUnique<T>(existing: T[], value: T): T[] {
  return existing.includes(value) ? existing : [...existing, value];
}
