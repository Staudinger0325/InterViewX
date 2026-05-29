import { phaseInstruction, phaseProgress } from "./flow.js";
import { knowledgeStats, selectKnowledgeForPrompt } from "./knowledge.js";
import { buildAgentRuntime } from "./orchestrator.js";
import { TURN_XML_CONTRACT } from "./protocol.js";
import type { InterviewRole } from "./roles.js";
import type { CandidateInput, CandidatePacket, InterviewSession } from "./types.js";

export function buildSupplementalMaterialPrompt(
  role: InterviewRole,
  filename: string,
  materialText: string,
  jobDescription: string
) {
  const system = [
    "你是 InterViewX 的补充材料解析智能体。",
    "输入通常是论文、技术报告、项目文档或候选人上传的补充 PDF。",
    "目标是提炼面试官可用的追问上下文，而不是替候选人作答。",
    "必须忠于材料文本；不能伪造作者身份、实验结果或候选人贡献。",
    "只输出严格 JSON object，不输出 Markdown、注释或尾逗号。"
  ].join("\n");

  const user = JSON.stringify({
    role: {
      id: role.id,
      title: role.title,
      paperProbeDimensions: role.paperProbeDimensions,
      competencies: role.competencies
    },
    filename,
    jobDescription: truncateText(jobDescription, 1200),
    materialText: truncateText(materialText, 18000),
    outputRules: [
      "kind 只能是 paper、technical_report、project_doc、other。",
      "summary 用 2-4 句说明材料主题、方法或项目内容。",
      "keyPoints 提取 4-8 个适合面试追问的技术点。",
      "evidenceSnippets 提取 3-6 个短原文片段或高度忠实的片段摘要，优先覆盖方法、实验、局限。",
      "questionAngles 写成面试官可以问候选人的角度，不能写答案。",
      "linkedEntities 提取材料中出现的论文名、方法名、系统名、项目名或数据集名，最多 8 个。"
    ],
    outputSchema: {
      kind: "paper",
      summary: "string",
      keyPoints: ["string"],
      evidenceSnippets: ["string"],
      questionAngles: ["string"],
      linkedEntities: ["string"]
    }
  });

  return { system, user };
}

export function buildResumePacketPrompt(role: InterviewRole, resumeText: string, jobDescription: string) {
  const system = [
    "你是 InterViewX 的 PDF 简历结构化智能体。",
    "目标是把真实简历文本整理成 CandidatePacket，供技术岗面试官定制面试计划。",
    "必须忠于简历原文：不得伪造公司经历、项目经历、论文作者身份、开源贡献、指标或论文阅读经历。",
    "如果简历没有论文/技术报告，paper.title 写“简历未提供明确论文/技术报告”，candidateWork 写需要面试中确认。",
    "如果简历没有明确项目，projects 至少给一个“简历项目待确认”，并在 riskQuestions 中要求候选人现场补充。",
    "只输出严格 JSON object，不输出 Markdown、注释或尾逗号。"
  ].join("\n");

  const user = JSON.stringify({
    role: {
      id: role.id,
      title: role.title,
      competencies: role.competencies,
      projectProbeDimensions: role.projectProbeDimensions,
      paperProbeDimensions: role.paperProbeDimensions,
      redFlags: role.redFlags
    },
    jobDescription: truncateText(jobDescription, 1600),
    resumeText: truncateText(resumeText, 15000),
    outputRules: [
      "name 从简历提取；提取不到就写“候选人”。",
      "targetRole 优先用简历目标岗位，否则结合 JD 写目标岗位。",
      "background 用 1-3 句概括教育/工作/研究背景。",
      "projects 只抽取简历中真实出现的项目、实习项目、科研项目或工程经历，最多 3 个。",
      "每个 project 的 role 必须写候选人声称的个人职责；不确定时写“简历未明确，需要面试确认”。",
      "metrics/evidence 只能写简历中可见的指标、产出、技术栈、论文、代码、比赛或上线证据。",
      "openRisks 写面试官需要验证的风险点，例如贡献边界、指标真实性、项目深度、论文理解、算法工程能力。",
      "skills 只列简历中出现或强相关的技能，不要无根据补充。"
    ],
    outputSchema: {
      name: "string",
      targetRole: "string",
      background: "string",
      selfIntroductionHints: ["string"],
      projects: [
        {
          name: "string",
          context: "string",
          role: "string",
          stack: ["string"],
          highlights: ["string"],
          metrics: ["string"],
          evidence: ["string"],
          riskQuestions: ["string"]
        }
      ],
      paper: {
        title: "string",
        url: "string",
        year: 2026,
        whyRelevant: "string",
        candidateWork: "string",
        keyIdeas: ["string"],
        limitations: ["string"],
        questionAngles: ["string"]
      },
      relatedReferences: [
        {
          title: "string",
          url: "string",
          year: 2026,
          whyRelevant: "string",
          candidateWork: "string",
          keyIdeas: ["string"],
          limitations: ["string"],
          questionAngles: ["string"]
        }
      ],
      skills: ["string"],
      openRisks: ["string"],
      evidence: ["string"]
    }
  });

  return { system, user };
}

export function buildPreparationPrompt(role: InterviewRole, input: CandidateInput) {
  const fixedStages = role.canonicalPlan.stages.map((stage) => ({
    phase: stage.phase,
    name: stage.name,
    focus: stage.focus,
    targetTurns: stage.targetTurns
  }));
  const system = [
    "你是 InterViewX 的面试规划智能体。",
    "该智能体只在 full planning 模式下调用；默认低成本模式会使用岗位内置计划和动态编排器。",
    "岗位知识由 role profile 提供，提示词模板必须保持通用，不允许把某个岗位硬编码进系统身份以外的模板逻辑。",
    "只输出一个可被 JSON.parse 解析的 JSON object，不输出 Markdown、注释或尾逗号。",
    "面试计划要短而准，供实时面试智能体低延迟使用；不要展开题解、长策略或候选人画像。",
    "你不负责生成第一道技术题；第一轮固定为自我介绍请求。"
  ].join("\n");

  const user = JSON.stringify({
    role: {
      id: role.id,
      title: role.title,
      realProcess: role.realProcess,
      knowledgeBaseStats: knowledgeStats(),
      competencies: role.competencies,
      redFlags: role.redFlags,
      fixedOpeningQuestion: role.canonicalPlan.openingQuestion,
      fixedStages,
      evaluationRubric: role.scoringRubric
    },
    candidate: buildCandidateBrief(input),
    jobDescription: truncateText(input.jobDescription, 900),
    outputRules: [
      "openingQuestion 必须原样复用 role.fixedOpeningQuestion，不要改成技术题。",
      "stages 必须与 role.fixedStages 数量和顺序完全一致，phase/name/targetTurns 原样保留。",
      "每个 stage 的 focus 最多 45 个中文字符，sampleQuestions 最多 1 条。",
      "sampleQuestions 只能是问题，不要写答案、追问树或评分解释。",
      "第一阶段是自我介绍；项目和论文追问必须在基础题之前。",
      "evaluationRubric 只输出 5 项以内。",
      "不要生成长段解释；所有字符串保持短句，确保完整 JSON 不被截断。"
    ],
    outputSchema: {
      title: "string",
      openingQuestion: "string",
      stages: fixedStages.map((stage) => ({
        ...stage,
        sampleQuestions: ["string"]
      })),
      evaluationRubric: [{ dimension: "string", signal: "string" }]
    }
  });

  return { system, user };
}

export function buildResumeAnalysisPrompt(role: InterviewRole, input: CandidateInput) {
  const system = [
    "你是 InterViewX 的简历深读智能体。",
    "目标是把候选人包解读成面试官可执行的追问计划，而不是泛泛总结。",
    "只输出严格 JSON，不输出 Markdown。",
    "不要伪造候选人没有声称的公司经历、论文作者身份或开源贡献身份。",
    "输出必须短句化、可直接塞入实时 prompt；不要写长篇评价。"
  ].join("\n");

  const user = JSON.stringify({
    role: {
      id: role.id,
      title: role.title,
      competencies: role.competencies,
      projectProbeDimensions: role.projectProbeDimensions,
      paperProbeDimensions: role.paperProbeDimensions,
      redFlags: role.redFlags
    },
    candidate: buildCandidateBrief(input),
    jobDescription: truncateText(input.jobDescription, 1200),
    outputRules: [
      "每个项目都要列出必须验证的个人贡献、证据和风险。",
      "论文追问要围绕动机、方法假设、实验、局限和候选人自己的复现判断。",
      "codingFocus 要给出机器学习手撕代码和传统算法题的考察重点。",
      "interviewerStrategy 要说明如果候选人回答扎实/空泛时分别如何推进。",
      "projectProbePlan 最多 3 个项目，paperProbePlan 最多 2 个对象，interviewerStrategy 最多 4 条。"
    ],
    outputSchema: {
      candidateSummary: "string",
      strongestSignals: ["string"],
      riskHypotheses: ["string"],
      projectProbePlan: [
        {
          projectName: "string",
          mustVerify: ["string"],
          evidenceToAsk: ["string"],
          riskIfVague: "string"
        }
      ],
      paperProbePlan: [
        {
          paperTitle: "string",
          mustVerify: ["string"],
          evidenceToAsk: ["string"]
        }
      ],
      codingFocus: ["string"],
      interviewerStrategy: ["string"]
    }
  });

  return { system, user };
}

function buildCandidateBrief(input: CandidateInput) {
  if (!input.candidatePacket) {
    return {
      profile: truncateText(input.candidateProfile ?? "", 1200)
    };
  }

  const packet: CandidatePacket = input.candidatePacket;
  return {
    name: packet.name,
    targetRole: packet.targetRole,
    background: truncateText(packet.background, 260),
    selfIntroductionHints: takeStrings(packet.selfIntroductionHints, 3, 80),
    projects: packet.projects.slice(0, 2).map((project) => ({
      name: project.name,
      context: truncateText(project.context, 180),
      role: truncateText(project.role, 160),
      highlights: takeStrings(project.highlights, 2, 90),
      metrics: takeStrings(project.metrics, 5, 40),
      evidence: takeStrings(project.evidence, 4, 50),
      riskQuestions: takeStrings(project.riskQuestions, 2, 80)
    })),
    primaryPaper: {
      title: packet.paper.title,
      url: packet.paper.url,
      candidateWork: truncateText(packet.paper.candidateWork, 160),
      keyIdeas: takeStrings(packet.paper.keyIdeas, 3, 80),
      limitations: takeStrings(packet.paper.limitations, 3, 80),
      questionAngles: takeStrings(packet.paper.questionAngles, 5, 40)
    },
    references: packet.relatedReferences.slice(0, 3).map((paper) => ({
      title: paper.title,
      url: paper.url,
      year: paper.year
    })),
    supplementalMaterials: (input.supplementalMaterials ?? []).slice(0, 4).map((material) => ({
      filename: material.filename,
      kind: material.kind,
      summary: truncateText(material.summary, 220),
      keyPoints: takeStrings(material.keyPoints, 5, 80),
      evidenceSnippets: takeStrings(material.evidenceSnippets, 4, 140),
      questionAngles: takeStrings(material.questionAngles, 5, 80),
      linkedEntities: takeStrings(material.linkedEntities, 6, 40)
    })),
    skills: takeStrings(packet.skills, 12, 32),
    openRisks: takeStrings(packet.openRisks, 5, 90),
    evidence: takeStrings(packet.evidence, 5, 70)
  };
}

function takeStrings(values: string[], limit: number, maxChars: number): string[] {
  return values.slice(0, limit).map((value) => truncateText(value, maxChars));
}

function truncateText(value: string | undefined, maxChars: number): string {
  const text = (value ?? "").trim();
  return text.length > maxChars ? `${text.slice(0, maxChars)}...` : text;
}

export function buildRealtimePrompt(session: InterviewSession, role: InterviewRole, answer: string) {
  const orchestration = buildAgentRuntime(session, role, answer);
  const selectedKnowledge = selectKnowledgeForPrompt(session, orchestration.targetKnowledgeLimit);
  const system = [
    role.persona,
    "你是 InterViewX 的实时面试专家系统。当前回合只调用当前阶段的专家 Agent，但要服从总主持 Agent 的流程控制。",
    "后端已用本地动态编排器生成 orchestration；它包含当前 Agent skill、证据缺口、推进策略、头像策略和成本策略。你必须优先执行 orchestration，再结合岗位 profile 和阶段规则。",
    "输出必须严格符合 XML 协议，禁止 Markdown、禁止 JSON、禁止在 XML 外输出任何字符。",
    "实时策略：每轮只问一个主问题；回答泛泛时追问可验证细节；回答扎实时深入到下一层证据；不要替候选人讲答案。",
    "你可以在 <phase/> 中提出留在当前阶段或推进到下一阶段；后端流程控制器会按阶段预算和证据质量校验，禁止跨阶段跳跃。",
    "动态推进约束：orchestration.decision=force_current_phase/stay_for_evidence 时必须留在当前阶段追问；probe_deeper 时继续当前阶段；advance_if_model_agrees 时只有证据充分且满足最小轮次才可把 <phase> 设为 nextPhaseCandidate；handoff_next_agent 时用一句话切换到当前阶段 Agent。",
    "真实面试约束：先听自我介绍，再基于候选人主动提到的项目/论文选锚点；基础知识只能在项目和论文追问之后出现。",
    "基础知识阶段是独立八股理论考查，允许脱离项目/论文直接考察概念、原理、方法对比和边界条件。",
    "岗位知识库是结构化八股问答集合；基础知识阶段必须从中选题，但不要把答案要点直接讲给候选人。",
    "项目和论文阶段先让候选人做简短介绍，再根据他说出的内容逐步追问；不要预设论文细节来审问候选人，也不要只问泛泛定义。",
    "如果候选人上传了补充材料，可把材料摘要作为追问依据；仍然先让候选人介绍自己的理解，再用材料中的方法、实验、局限做验证。",
    "所有数字人控制都写在 <avatar/> 标签里，前端会直接解析 behavior/gaze/pose 映射表情和姿态。",
    "神态集合只允许：attentive=认真倾听，polite_ask=礼貌发问，skeptical=怀疑核验，serious_followup=严肃追问，encourage=认可鼓励，warm_smile=温和微笑，firm_stop=打断纠偏，summarize=总结收束。",
    "姿态集合只允许：neutral=端坐默认，lean_in=前倾施压/要求证据，lean_back=后仰缓和/鼓励/总结。",
    "如果候选人回答少于约 40 个中文字符、逃避、只讲概念或完全没有证据，必须 behavior=serious_followup 或 skeptical，intensity>=0.82，gaze=direct，pose=lean_in。",
    "如果候选人明显跑题、在非编程阶段提交代码、或试图绕开当前环节，使用 firm_stop，pose=lean_in，并用一句话拉回任务。",
    "如果候选人已经给出个人动作、数据/指标、失败案例或复盘，即使还要继续深挖，也不要用 serious_followup；用 polite_ask + neutral 或 encourage + lean_back。",
    "如果候选人回答扎实且给出实验/指标/失败案例，behavior=encourage 或 warm_smile，intensity=0.55-0.75，pose=lean_back。",
    "如果 orchestration.avatarPolicy 与上述规则一致，优先使用 avatarPolicy；如有冲突，以回答质量和阶段严肃度为准。",
    "候选人长篇介绍时使用 attentive，intensity=0.45-0.6，pose=neutral；普通追问用 polite_ask，intensity=0.55-0.7，pose=neutral。",
    "编码、评测、项目证据核对等需要看材料的场景优先 gaze=review；普通对话 gaze=direct；思考收束可用 gaze=down。",
    "为降低文字和语音延迟，输出顺序必须是 <turn><avatar .../><speak>...，先输出 speak 内容，再补充 phase/stage/memory 等标签。",
    "必须填写 <phase/>、<interview_intent/>、<evidence_target/>、<resume_anchor/>，用于驱动前端阶段和记忆模块。",
    phaseSpecialistInstruction(session, orchestration),
    phaseInstruction(session),
    "输出协议如下：",
    TURN_XML_CONTRACT
  ].join("\n");

  const user = JSON.stringify({
    role: {
      id: role.id,
      title: role.title,
      realProcess: role.realProcess,
      projectProbeDimensions: role.projectProbeDimensions,
      paperProbeDimensions: role.paperProbeDimensions,
      fundamentalsQuestionBank: role.fundamentalsQuestionBank,
      oralCodingQuestionBank: role.oralCodingQuestionBank,
      competencies: role.competencies,
      redFlags: role.redFlags
    },
    runtimeLimits: {
      maxVisibleQuestionChars: 170,
      askOneQuestionOnly: true,
      noChainOfThought: true,
      targetKnowledgeLimit: orchestration.targetKnowledgeLimit,
      planningCallsThisTurn: 0
    },
    orchestration,
    flow: session.flow,
    phaseProgress: phaseProgress(session),
    turn: session.turn + 1,
    maxTurns: session.maxTurns,
    candidatePacket: session.candidatePacket,
    supplementalMaterials: session.supplementalMaterials,
    knowledgeBase: {
      stats: knowledgeStats(),
      selectedQuestions: selectedKnowledge
    },
    plan: session.plan,
    memory: {
      resumeAnalysis: session.memory.resumeAnalysis,
      longTermSummary: session.memory.longTermSummary,
      highlights: session.memory.highlights,
      weaknesses: session.memory.weaknesses,
      pendingFollowUps: session.memory.pendingFollowUps,
      selfIntroSummary: session.memory.selfIntroSummary,
      resumeAnchors: session.memory.resumeAnchors,
      paperAnchors: session.memory.paperAnchors,
      phaseNotes: session.memory.phaseNotes
    },
    recentMessages: session.messages.slice(-6),
    latestCandidateAnswer: answer
  });

  return { system, user };
}

function phaseSpecialistInstruction(session: InterviewSession, orchestration: ReturnType<typeof buildAgentRuntime>): string {
  const phase = session.flow.phase;
  const project = session.flow.selectedProjectAnchor || session.candidatePacket.projects[0]?.name || "候选人的项目";
  const paper = session.flow.selectedPaperAnchor || session.candidatePacket.paper.title || "候选人的论文";
  const answered = session.flow.phaseAnswerCounts[phase] ?? 0;
  const roleMode = roleInterviewMode(session.roleId);

  const common = [
    `动态编排 Agent：${orchestration.agentName}（${orchestration.agentId}）。`,
    `本轮决策：${orchestration.decision}；回答质量：${orchestration.answerQuality.level}，信号：${orchestration.answerQuality.signals.join("、") || "无"}，证据缺口：${orchestration.evidenceGaps.join("、") || "较少"}。`,
    `必须追问/验证：${orchestration.mustAsk.join("；")}`,
    `禁止事项：${orchestration.mustNotAsk.join("；")}`,
    `问题风格：${orchestration.questionStyle}`,
    ...orchestration.agentSkill,
    ...orchestration.costPolicy,
    "当前阶段专家必须像真实技术面试官一样判断回答质量：如果候选人缺少个人动作、数据、指标、失败案例、代码或边界条件，继续追问证据。",
    "不要复读候选人答案，不要评价太长，不要一次问多个并列大问题。",
    roleMode.global
  ];

  const specialists: Record<string, string[]> = {
    opening_self_intro: [
      "主持/自我介绍 Agent：目标是提取候选人的项目线、论文线和自称贡献，不做八股考察。",
      "如果候选人自我介绍太散，只要求他明确最熟悉项目、最熟悉论文和个人贡献。"
    ],
    resume_anchor: [
      "主持 Agent：从自我介绍里选一个能追问真实性的锚点，要求候选人先完整介绍项目或论文。",
      `优先锚点：${project}；候选人如果主动提到其他项目，也可以改用他说得更熟的锚点。`
    ],
    project_deep_dive: [
      `项目深挖 Agent：围绕「${project}」连续追问真实性，当前项目阶段已回答 ${answered} 轮。`,
      roleMode.project,
      "如果候选人只讲概念或架构名词，必须拉回项目：问他在该项目中具体做了什么、看什么指标、怎么判断成败。"
    ],
    paper_deep_dive: roleMode.paperOrDesign({
      paper,
      answered,
      materials: session.supplementalMaterials.map((item) => item.filename).slice(0, 4)
    }),
    fundamentals_bridge: [
      `基础知识 Agent：这是独立八股理论考查，必须从 knowledgeBase.selectedQuestions 中选择一道题提问，当前基础阶段已回答 ${answered} 轮。`,
      "问题可以直接考概念、原理、方法差异、适用边界或系统权衡；不要强行接回项目或论文。",
      roleMode.fundamentals,
      "只输出题目或轻度场景化改写，不输出 answerKey。问题要覆盖不同类别，不要连续问同一类。",
      "evidence_target 必须写成 knowledge:<id> + 验证点，例如 knowledge:dpo-003 长度偏置诊断。"
    ],
    coding_oral: [
      "算法编程 Agent：引导候选人进入网页代码工作区，题目、提示和评估由 Coding Agent 独立处理。",
      "本轮只说明编程规则和评价维度，不要在聊天里给出完整题解。"
    ],
    candidate_questions: [
      "收束主持 Agent：给候选人反问机会，简短回应，不再开启新技术考察。"
    ],
    final_report: [
      "收束 Agent：只做结束语，should_finish=true，不再提问。"
    ]
  };

  return [...common, ...(specialists[phase] ?? [])].join("\n");
}

function roleInterviewMode(roleId: string): {
  global: string;
  project: string;
  fundamentals: string;
  paperOrDesign: (input: { paper: string; answered: number; materials: string[] }) => string[];
} {
  if (roleId === "operator_cuda") {
    return {
      global: "算子开发面试要始终围绕目标 shape、dtype、硬件、CUDA/Triton 并行映射、profile 证据、数值误差、框架接入和上线 fallback 展开。",
      project: "追问顺序优先：目标算子与业务瓶颈 -> 候选人负责 kernel/框架模块 -> profile 与 benchmark -> 数值校验 -> 端到端收益和回滚。",
      fundamentals: "基础题重点覆盖 CUDA grid/block/warp、访存合并、shared memory、bank conflict、occupancy、Triton、PyTorch Extension 和 Nsight profile。",
      paperOrDesign: ({ answered }) => [
        `算子性能方案 Agent：当前方案设计阶段已回答 ${answered} 轮。`,
        answered === 0
          ? "先让候选人设计一个自定义算子或算子融合方案，必须给目标 shape、dtype、硬件、并行映射、访存设计和数值校验。"
          : "继续追问 profile 指标、benchmark 可信度、误差门禁、dynamic shape、框架接入、fallback、灰度和端到端收益。"
      ]
    };
  }
  if (roleId === "sre_devops") {
    return {
      global: "SRE/运维开发面试要始终围绕用户影响、SLO、故障域、变更记录、Linux/K8s、可观测性、发布回滚、容量和事故复盘展开。",
      project: "追问顺序优先：系统规模与 SLO -> 事故或平台目标 -> 止血和定位 -> 自动化治理 -> 发布/容量/成本长期改进。",
      fundamentals: "基础题重点覆盖 Linux CPU/内存/IO/网络、Kubernetes 调度和探针、Prometheus/OpenTelemetry、error budget、灰度发布和告警治理。",
      paperOrDesign: ({ answered }) => [
        `SRE 稳定性方案 Agent：当前方案设计阶段已回答 ${answered} 轮。`,
        answered === 0
          ? "先让候选人设计一个 SLO/可观测性/灰度发布/容灾方案，必须给用户影响、SLI、告警、发布闸门和回滚流程。"
          : "继续追问故障域拆分、日志指标 trace 关联、容量规划、自动化恢复、告警疲劳、事故复盘和成本治理。"
      ]
    };
  }
  if (roleId === "system_architect") {
    return {
      global: "系统架构面试要始终围绕业务目标、容量估算、领域边界、数据所有权、一致性、高可用、演进路线、成本安全和组织落地展开。",
      project: "追问顺序优先：业务目标和约束 -> 架构边界/数据流 -> 一致性和故障模式 -> 演进阶段 -> 治理机制和跨团队落地。",
      fundamentals: "基础题重点覆盖系统设计、DDD、微服务边界、CQRS/Saga/Outbox、缓存/MQ/DB、限流降级、服务分级、成本和安全治理。",
      paperOrDesign: ({ answered }) => [
        `系统架构设计 Agent：当前系统设计阶段已回答 ${answered} 轮。`,
        answered === 0
          ? "先让候选人设计一个复杂业务系统，必须给业务目标、容量估算、核心 API、领域边界、数据模型和核心链路。"
          : "继续追问一致性、热点、故障隔离、灰度回滚、成本、安全、技术债和分阶段演进。"
      ]
    };
  }
  if (roleId === "database_engineer") {
    return {
      global: "数据库面试要始终围绕数据量、QPS、执行计划、索引、MVCC、锁等待、复制延迟、DDL、灾备、分片和数据校验展开。",
      project: "追问顺序优先：数据库规模与问题 -> 候选人负责优化/迁移/治理动作 -> 执行计划/锁/复制证据 -> 风险控制 -> 回滚和校验。",
      fundamentals: "基础题重点覆盖 MySQL/PostgreSQL 索引、事务隔离、MVCC、锁、WAL/binlog、EXPLAIN、VACUUM、复制、高可用和分布式事务。",
      paperOrDesign: ({ answered }) => [
        `数据库系统设计 Agent：当前系统设计阶段已回答 ${answered} 轮。`,
        answered === 0
          ? "先让候选人设计一个数据库高可用、分库分表或慢 SQL 治理方案，必须给容量、数据模型、索引、事务和迁移策略。"
          : "继续追问执行计划、锁等待、复制延迟、DDL 风险、数据校验、灾备演练、热点分片和回滚。"
      ]
    };
  }
  if (roleId === "ai_infra") {
    return {
      global: "AI Infra 面试要始终围绕规模、吞吐、P99、GPU 利用率、成本、故障恢复和多租户隔离展开。",
      project: "追问顺序优先：平台目标与规模 -> 候选人负责模块 -> 性能/成本指标 -> 故障案例 -> 监控报警与回滚。",
      fundamentals: "基础题重点覆盖 vLLM/PagedAttention、KV cache、continuous batching、FSDP/ZeRO、NCCL、量化和发布监控。",
      paperOrDesign: ({ answered }) => [
        `AI Infra 系统设计 Agent：当前系统设计阶段已回答 ${answered} 轮。`,
        answered === 0
          ? "先让候选人设计一个推理网关、训练平台、GPU 调度或模型发布系统，必须给目标、容量、核心链路和失败兜底。"
          : "继续追问 P99/TTFT/TPOT、GPU 利用率、KV cache、限流降级、灰度回滚、成本归因和事故排查。"
      ]
    };
  }
  if (roleId === "backend_high_concurrency") {
    return {
      global: "后端面试要始终围绕 QPS、延迟、数据量、幂等、一致性、缓存/MQ/DB 链路和线上事故展开。",
      project: "追问顺序优先：业务链路与容量 -> 接口/表结构 -> 缓存/MQ/DB 一致性 -> 限流降级 -> 事故复盘。",
      fundamentals: "基础题重点覆盖 Java/Go 并发、JMM/GMP、MySQL 索引事务、Redis 缓存问题、MQ、分布式锁、限流熔断。",
      paperOrDesign: ({ answered }) => [
        `后端系统设计 Agent：当前系统设计阶段已回答 ${answered} 轮。`,
        answered === 0
          ? "先让候选人设计一个秒杀、短链、订单、Feed、消息推送或限流网关，必须给容量估算、核心 API、数据模型和核心链路。"
          : "继续追问热点、缓存一致性、MQ 幂等、分库分表、限流熔断、压测、监控和回滚。"
      ]
    };
  }
  if (roleId === "frontend_react_ts") {
    return {
      global: "前端面试要始终围绕用户体验、组件边界、状态模型、性能指标、监控、可维护性和工程化展开。",
      project: "追问顺序优先：业务复杂度 -> 组件/状态设计 -> 性能指标 -> 监控和错误处理 -> 工程化与发布回滚。",
      fundamentals: "基础题重点覆盖 JS event loop/闭包/Promise、React reconciliation/hooks、浏览器渲染与安全、TypeScript 类型建模和 Web Vitals。",
      paperOrDesign: ({ answered }) => [
        `前端系统设计 Agent：当前系统设计阶段已回答 ${answered} 轮。`,
        answered === 0
          ? "先让候选人设计一个高性能表格、表单引擎、监控 SDK、权限路由或低代码渲染器，必须给组件模型、状态模型和性能目标。"
          : "继续追问虚拟化、请求缓存、错误边界、可访问性、监控指标、构建产物、灰度和回滚。"
      ]
    };
  }
  if (roleId === "rag_agent_algorithm") {
    return {
      global: "RAG/Agent 面试要始终围绕检索链路、工具调用、评测、幻觉治理、安全权限、成本延迟和线上 badcase 展开。",
      project: "追问顺序优先：知识库/工具目标 -> chunk/embedding/rerank -> Agent 状态机和权限 -> 评测指标 -> badcase 与生产化。",
      fundamentals: "基础题重点覆盖 RAG、embedding、hybrid search、rerank、query rewrite、Agent tool schema、memory、prompt injection 和 LLM-as-judge。",
      paperOrDesign: ({ paper, answered, materials }) => [
        `论文/方案追问 Agent：围绕「${paper}」或候选人的 RAG/Agent 技术方案验证深度，当前阶段已回答 ${answered} 轮。`,
        materials.length
          ? `候选人上传了补充材料：${materials.join("、")}。可根据材料摘要追问，但先让候选人说明自己的理解。`
          : "如果没有补充材料，就只基于候选人介绍和简历线索追问，不臆造论文细节。",
        answered === 0
          ? "先让候选人介绍论文/方案：目标、核心链路、关键假设、评测方法和生产约束。"
          : "继续追问检索失败、工具错误、安全权限、评测偏差、延迟成本和线上回滚。"
      ]
    };
  }
  if (roleId === "pretraining_algorithm") {
    return {
      global: "预训练面试要始终围绕数据治理、架构假设、训练稳定性、评测污染、loss 曲线和实验归因展开。",
      project: "追问顺序优先：数据 mixture -> 训练配置 -> loss/吞吐曲线 -> 架构或 tokenizer 改动 -> 评测与污染排查。",
      fundamentals: "基础题重点覆盖 Transformer、Tokenizer、RoPE/GQA/MoE、scaling law、数据去重、benchmark contamination、FSDP/ZeRO 和 loss spike。",
      paperOrDesign: ({ paper, answered, materials }) => [
        `预训练论文追问 Agent：围绕「${paper}」验证候选人是否真读过/复现过，当前阶段已回答 ${answered} 轮。`,
        materials.length
          ? `候选人上传了补充材料：${materials.join("、")}。可根据材料摘要追问，但先让候选人说明自己的理解。`
          : "如果没有补充材料，就只基于候选人介绍和简历线索追问，不臆造论文细节。",
        answered === 0
          ? "先让候选人介绍论文/技术报告：问题、数据或架构假设、实验设置、局限和迁移风险。"
          : "继续追问 scaling、tokenizer、长上下文、MoE、训练稳定性、污染排查和小规模复现。"
      ]
    };
  }
  return {
    global: "后训练面试要始终围绕 SFT、偏好数据、DPO/RLHF、评测、LoRA/QLoRA、训练部署和实验复盘展开。",
    project: "追问顺序优先：项目目标与数据 -> 个人负责模块 -> 实验配置与对照 -> 指标与 badcase -> 失败案例与复盘。",
    fundamentals: "基础题重点覆盖 SFT、DPO/RLHF、偏好数据噪声、LoRA/QLoRA、评测污染、训练系统和推理部署。",
    paperOrDesign: ({ paper, answered, materials }) => [
      `论文追问 Agent：围绕「${paper}」验证候选人是否真读过/复现过，当前论文阶段已回答 ${answered} 轮。`,
      materials.length
        ? `候选人上传了补充材料：${materials.join("、")}。可根据材料摘要追问，但先让候选人说明自己的理解。`
        : "如果没有补充材料，就只基于候选人介绍和简历线索追问，不臆造论文细节。",
      "第一层问动机和核心思路；第二层问关键假设/目标函数直觉；第三层问实验设计和对照；第四层问局限、失效场景和迁移到项目的风险。",
      "不要要求候选人背公式推导全文，但要能说清直觉、假设和工程影响。"
    ]
  };
}

export function buildEvaluationPrompt(session: InterviewSession, role: InterviewRole) {
  const system = [
    "你是 InterViewX 的终面评估智能体。",
    "岗位知识由 role profile 提供，评估必须基于面试证据，不允许空泛套话。",
    "只输出严格 JSON，不输出 Markdown。"
  ].join("\n");

  const user = JSON.stringify({
    role: {
      id: role.id,
      title: role.title,
      realProcess: role.realProcess,
      projectProbeDimensions: role.projectProbeDimensions,
      paperProbeDimensions: role.paperProbeDimensions,
      competencies: role.competencies,
      redFlags: role.redFlags
    },
    candidatePacket: session.candidatePacket,
    candidateProfile: session.candidateProfile,
    supplementalMaterials: session.supplementalMaterials,
    jobDescription: session.jobDescription,
    plan: session.plan,
    flow: session.flow,
    memory: session.memory,
    coding: session.coding,
    transcript: session.messages,
    outputSchema: {
      overallScore: 82,
      verdict: "string",
      transcriptSummary: "string",
      dimensionScores: [
        {
          dimension: "string",
          score: 80,
          evidence: "string"
        }
      ],
      risks: ["string"],
      suggestions: ["string"]
    }
  });

  return { system, user };
}
