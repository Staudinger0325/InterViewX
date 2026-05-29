import type { CandidateInput, CandidatePacket, CandidatePaper, CandidateProject } from "./types.js";

const DEFAULT_PROJECTS: CandidateProject[] = [
  {
    name: "OpenRLHF 小规模 RLHF/DPO 复现实验",
    context:
      "基于 OpenRLHF/TRL 的公开流程，使用小规模偏好数据和 7B 级开源 chat model 做离线复现实验，目标是比较 SFT、DPO 与奖励模型排序信号的一致性。",
    role: "负责数据切分、偏好样本清洗、DPO 训练脚本适配、离线评测和 badcase 复盘；不声称参与 OpenRLHF 官方项目。",
    stack: ["PyTorch", "Transformers", "TRL", "OpenRLHF", "DeepSpeed", "W&B"],
    highlights: [
      "把偏好样本按任务类型和长度分桶，观察长度偏置对 win rate 的影响。",
      "记录 DPO beta、学习率、样本去重策略对回答长度和拒答边界的影响。"
    ],
    metrics: ["pairwise win rate", "MT-Bench 风格人工偏好", "拒答正确率", "平均回答长度", "badcase 占比"],
    evidence: ["实验配置表", "偏好样本清洗规则", "20 条人工复核 badcase", "训练日志和对照曲线"],
    riskQuestions: [
      "是否真正理解 DPO 的隐式奖励假设，而不是只会跑脚本？",
      "如何解释自动 win rate 提升但人工感觉变啰嗦？"
    ]
  },
  {
    name: "LLaMA-Factory/QLoRA 指令微调与评测集构建",
    context:
      "基于 LLaMA-Factory、PEFT 和 QLoRA 做低资源指令微调演示，重点不是追求大规模效果，而是验证数据质量、LoRA 配置和评测污染控制。",
    role: "负责指令样本模板统一、LoRA/QLoRA 配置对比、评测集分层和事实性/遵循性人工复核。",
    stack: ["LLaMA-Factory", "PEFT", "LoRA", "QLoRA", "vLLM", "Python"],
    highlights: [
      "将评测样本按事实问答、长文本摘要、拒答边界和代码解释分层。",
      "对比 rank、alpha、量化配置与显存占用、吞吐和效果的关系。"
    ],
    metrics: ["显存峰值", "tokens/s", "人工通过率", "事实性错误率", "格式遵循率"],
    evidence: ["评测集 schema", "数据去重脚本", "LoRA/QLoRA 配置对照", "推理吞吐记录"],
    riskQuestions: [
      "是否能解释 LoRA/QLoRA 参数变化背后的原因？",
      "是否知道评测集污染和模板泄漏怎么排查？"
    ]
  }
];

const MAIN_PAPER: CandidatePaper = {
  title: "Direct Preference Optimization: Your Language Model is Secretly a Reward Model",
  url: "https://arxiv.org/abs/2305.18290",
  year: 2023,
  whyRelevant: "DPO 是后训练算法岗常见追问点，适合验证候选人对偏好优化、隐式奖励和 RLHF 替代方案的理解。",
  candidateWork: "阅读论文并做过 toy-level DPO 复现实验，重点观察 beta、偏好数据质量和回答长度偏置，不声称论文作者身份。",
  keyIdeas: [
    "把偏好优化写成直接优化策略模型的目标，绕开显式奖励模型和 PPO 采样流程。",
    "利用 Bradley-Terry 偏好建模和 KL 约束下的解析关系，把 reward model 隐式写进策略概率差。",
    "工程上更简单，但仍依赖偏好数据质量、参考模型选择和超参稳定性。"
  ],
  limitations: [
    "偏好数据若有长度偏置或标注噪声，DPO 可能强化错误偏好。",
    "离线偏好提升不必然等价于真实线上满意度提升。",
    "对多轮复杂任务、工具调用和安全拒答的覆盖需要额外评测。"
  ],
  questionAngles: ["动机与 RLHF/PPO 差异", "隐式奖励推导直觉", "beta 与 KL 的作用", "偏好数据噪声", "实验局限和线上评测"]
};

const RELATED_REFERENCES: CandidatePaper[] = [
  {
    title: "Training language models to follow instructions with human feedback",
    url: "https://arxiv.org/abs/2203.02155",
    year: 2022,
    whyRelevant: "InstructGPT/RLHF 是 SFT、奖励模型和 PPO 式后训练流程的经典基线。",
    candidateWork: "阅读并整理 RLHF 三阶段流程及标注规范，不声称论文作者身份。",
    keyIdeas: ["SFT 冷启动", "奖励模型学习人类排序", "PPO 优化策略"],
    limitations: ["标注成本高", "奖励黑客", "线上偏好与离线排序可能不一致"],
    questionAngles: ["RLHF 三阶段", "奖励模型偏差", "人工标注一致性"]
  },
  {
    title: "LoRA: Low-Rank Adaptation of Large Language Models",
    url: "https://arxiv.org/abs/2106.09685",
    year: 2021,
    whyRelevant: "LoRA 是后训练工程落地中常用的参数高效微调方法。",
    candidateWork: "在小模型上对比过不同 rank/alpha 对效果和显存的影响。",
    keyIdeas: ["低秩增量矩阵", "冻结主干参数", "降低训练显存和存储成本"],
    limitations: ["rank 选择依赖任务", "与量化/并行策略组合时有工程复杂度"],
    questionAngles: ["rank/alpha 选择", "与全参微调比较", "合并权重和部署"]
  },
  {
    title: "QLoRA: Efficient Finetuning of Quantized LLMs",
    url: "https://arxiv.org/abs/2305.14314",
    year: 2023,
    whyRelevant: "QLoRA 连接低资源微调、量化和工程部署约束。",
    candidateWork: "用 QLoRA 做过低显存指令微调演示并记录吞吐/显存。",
    keyIdeas: ["4-bit NormalFloat", "double quantization", "paged optimizers"],
    limitations: ["训练吞吐和量化误差需要权衡", "并非所有任务都适合低比特微调"],
    questionAngles: ["NF4", "显存节省来源", "量化误差和部署取舍"]
  }
];

export const DEFAULT_CANDIDATE_PACKET: CandidatePacket = {
  name: "林泽宇",
  targetRole: "大模型后训练算法工程师",
  background:
    "机器学习方向硕士，做过公开生态下的大模型后训练阅读、复现和小规模实验；样例资料不伪造具体公司经历，也不声称参与论文或开源项目官方开发。",
  selfIntroductionHints: [
    "研究主线：指令微调、偏好优化、评测集构建和后训练工程落地。",
    "最熟悉项目：OpenRLHF 小规模 RLHF/DPO 复现实验。",
    "可展开论文：DPO、InstructGPT/RLHF、LoRA、QLoRA。"
  ],
  projects: DEFAULT_PROJECTS,
  paper: MAIN_PAPER,
  relatedReferences: RELATED_REFERENCES,
  skills: ["PyTorch", "Transformers", "PEFT", "TRL", "OpenRLHF", "LLaMA-Factory", "DeepSpeed", "vLLM", "W&B"],
  openRisks: [
    "复现实验规模较小，需要验证是否能迁移到真实业务和更大模型。",
    "奖励模型和 PPO 经验可能不如 DPO/LoRA/评测熟练。",
    "线上 A/B、灰度发布和监控经验需要进一步追问。"
  ],
  evidence: [
    "偏好数据清洗规则和冲突样本列表",
    "DPO beta/学习率对照实验记录",
    "LoRA/QLoRA 显存与吞吐对比表",
    "分层评测集 schema 和人工复核样本"
  ]
};

export function resolveCandidatePacket(input: CandidateInput): CandidatePacket {
  const candidateFromBody = normalizePacket(input.candidatePacket);
  if (candidateFromBody) {
    return candidateFromBody;
  }

  const parsed = parseCandidateProfileJson(input.candidateProfile);
  if (parsed) {
    return parsed;
  }

  if (input.candidateProfile?.trim()) {
    const targetRole = inferTargetRoleFromJob(input.jobDescription);
    return {
      ...DEFAULT_CANDIDATE_PACKET,
      targetRole,
      background: `目标岗位：${targetRole}。用户补充资料：${input.candidateProfile.trim()}`
    };
  }

  return DEFAULT_CANDIDATE_PACKET;
}

function inferTargetRoleFromJob(jobDescription: string | undefined): string {
  const role = jobDescription?.match(/岗位[:：]\s*([^。\n]+)/)?.[1]?.trim();
  return role || DEFAULT_CANDIDATE_PACKET.targetRole;
}

export function candidatePacketToProfile(packet: CandidatePacket): string {
  const projects = packet.projects
    .map((project, index) => `${index + 1}. ${project.name}：${project.context} 个人角色：${project.role}`)
    .join("\n");
  const references = [packet.paper, ...packet.relatedReferences]
    .map((paper) => `${paper.title} (${paper.year}) ${paper.url}`)
    .join("\n");
  return [
    `候选人：${packet.name}`,
    `目标岗位：${packet.targetRole}`,
    `背景：${packet.background}`,
    `自我介绍引导：${packet.selfIntroductionHints.join("；")}`,
    `项目：\n${projects}`,
    `主论文/技术报告：${packet.paper.title}。${packet.paper.candidateWork}`,
    `真实引用：\n${references}`,
    `技能：${packet.skills.join("、")}`,
    `待验证点：${packet.openRisks.join("；")}`,
    `可追问证据：${packet.evidence.join("；")}`
  ].join("\n");
}

function parseCandidateProfileJson(profile: string | undefined): CandidatePacket | null {
  if (!profile?.trim().startsWith("{")) {
    return null;
  }

  try {
    return normalizePacket(JSON.parse(profile)) ?? null;
  } catch {
    return null;
  }
}

function normalizePacket(value: unknown): CandidatePacket | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const packet = value as Partial<CandidatePacket>;
  if (!isNonEmptyString(packet.name) || !isNonEmptyString(packet.targetRole)) {
    return null;
  }

  return {
    name: packet.name.trim(),
    targetRole: packet.targetRole.trim(),
    background: textOr(packet.background, DEFAULT_CANDIDATE_PACKET.background),
    selfIntroductionHints: stringsOr(packet.selfIntroductionHints, DEFAULT_CANDIDATE_PACKET.selfIntroductionHints),
    projects: normalizeProjects(packet.projects),
    paper: normalizePaper(packet.paper, MAIN_PAPER),
    relatedReferences: Array.isArray(packet.relatedReferences)
      ? packet.relatedReferences.map((paper) => normalizePaper(paper, MAIN_PAPER)).slice(0, 5)
      : RELATED_REFERENCES,
    skills: stringsOr(packet.skills, DEFAULT_CANDIDATE_PACKET.skills),
    openRisks: stringsOr(packet.openRisks, DEFAULT_CANDIDATE_PACKET.openRisks),
    evidence: stringsOr(packet.evidence, DEFAULT_CANDIDATE_PACKET.evidence)
  };
}

function normalizeProjects(projects: unknown): CandidateProject[] {
  if (!Array.isArray(projects) || projects.length === 0) {
    return DEFAULT_PROJECTS;
  }
  return projects
    .map((item, index) => {
      const project = item as Partial<CandidateProject>;
      return {
        name: textOr(project.name, DEFAULT_PROJECTS[index]?.name ?? "候选人项目"),
        context: textOr(project.context, DEFAULT_PROJECTS[index]?.context ?? ""),
        role: textOr(project.role, DEFAULT_PROJECTS[index]?.role ?? ""),
        stack: stringsOr(project.stack, DEFAULT_PROJECTS[index]?.stack ?? []),
        highlights: stringsOr(project.highlights, DEFAULT_PROJECTS[index]?.highlights ?? []),
        metrics: stringsOr(project.metrics, DEFAULT_PROJECTS[index]?.metrics ?? []),
        evidence: stringsOr(project.evidence, DEFAULT_PROJECTS[index]?.evidence ?? []),
        riskQuestions: stringsOr(project.riskQuestions, DEFAULT_PROJECTS[index]?.riskQuestions ?? [])
      };
    })
    .slice(0, 3);
}

function normalizePaper(value: unknown, fallback: CandidatePaper): CandidatePaper {
  const paper = value as Partial<CandidatePaper> | undefined;
  return {
    title: textOr(paper?.title, fallback.title),
    url: textOr(paper?.url, fallback.url),
    year: typeof paper?.year === "number" ? paper.year : fallback.year,
    whyRelevant: textOr(paper?.whyRelevant, fallback.whyRelevant),
    candidateWork: textOr(paper?.candidateWork, fallback.candidateWork),
    keyIdeas: stringsOr(paper?.keyIdeas, fallback.keyIdeas),
    limitations: stringsOr(paper?.limitations, fallback.limitations),
    questionAngles: stringsOr(paper?.questionAngles, fallback.questionAngles)
  };
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function textOr(value: unknown, fallback: string): string {
  return isNonEmptyString(value) ? value.trim() : fallback;
}

function stringsOr(value: unknown, fallback: string[]): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => isNonEmptyString(item)).map((item) => item.trim()).slice(0, 12)
    : fallback;
}
