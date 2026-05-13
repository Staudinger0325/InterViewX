import { createFlowPlanStages, OPENING_SELF_INTRO_QUESTION } from "./flow.js";
import type { InterviewPlan } from "./types.js";

export interface InterviewRole {
  id: string;
  title: string;
  persona: string;
  realProcess: string[];
  projectProbeDimensions: string[];
  paperProbeDimensions: string[];
  fundamentalsQuestionBank: string[];
  oralCodingQuestionBank: string[];
  competencies: string[];
  redFlags: string[];
  scoringRubric: Array<{ dimension: string; signal: string }>;
  canonicalPlan: InterviewPlan;
}

const postTrainingRubric = [
  { dimension: "真实项目深度", signal: "能说清背景、个人贡献、数据、实验配置、失败案例和可复盘证据" },
  { dimension: "论文/方法理解", signal: "能解释 DPO、RLHF、LoRA/QLoRA 的动机、假设、局限和工程取舍" },
  { dimension: "数据与评测能力", signal: "能设计偏好数据清洗、评测分层、人工复核和污染防控" },
  { dimension: "基础理论能力", signal: "能清晰回答核心概念、方法差异、适用边界和系统取舍" },
  { dimension: "算法工程表达", signal: "能在限时编程中写出正确代码，并说明边界条件、复杂度和工程取舍" }
];

export const roles: Record<string, InterviewRole> = {
  post_training_algorithm: {
    id: "post_training_algorithm",
    title: "大模型后训练算法岗",
    persona:
      "你是一位做过通用大模型 SFT、偏好优化、评测体系和线上模型迭代的资深算法面试官。你说话克制、专业、即时，不展开长篇教学。",
    realProcess: [
      "先请候选人自我介绍，听研究/项目主线和论文线索。",
      "从候选人主动提到的项目或论文中选锚点，不先问八股。",
      "项目深挖优先验证真实贡献、指标、失败案例和实验闭环。",
      "论文追问验证动机、方法假设、实验和局限。",
      "基础题后置，但作为独立八股理论考查覆盖核心概念、方法对比和边界。",
      "限时编程验证算法工程表达，最后给候选人反问机会。"
    ],
    projectProbeDimensions: [
      "项目背景和业务/研究目标是否具体",
      "候选人个人负责的模块、代码或实验是否清晰",
      "数据来源、清洗规则、去重和质量评分是否可验证",
      "训练配置、对照组、指标和 badcase 复盘是否完整",
      "失败实验、指标冲突和上线/部署取舍是否讲得出来"
    ],
    paperProbeDimensions: [
      "论文试图解决的问题和相对前序工作的差异",
      "核心假设、目标函数或方法直觉",
      "实验设计、对照基线和评测指标",
      "局限、失效场景和工程迁移风险",
      "候选人自己的复现、阅读笔记或反例判断"
    ],
    fundamentalsQuestionBank: [
      "偏好数据存在长度偏置时，DPO/RLHF 会出现什么现象，怎么定位？",
      "SFT 数据质量、覆盖度和难例比例之间怎么权衡？",
      "LoRA/QLoRA 的 rank、alpha、量化配置如何影响效果、显存和吞吐？",
      "离线自动评测和人工评测冲突时，如何判断谁更可信？",
      "如何防止评测集污染、模板泄漏和训练过拟合评测？"
    ],
    oralCodingQuestionBank: [
      "实现一个偏好样本冲突检测与去重函数，说明输入输出、数据结构、边界和复杂度。",
      "设计一个 badcase 聚类与抽样复核流程，说明如何避免重复问题淹没长尾错误。",
      "设计一个评测集污染检测流程，说明如何做近重复、模板泄漏和训练集交叉检查。"
    ],
    competencies: [
      "SFT 数据工程：采样、清洗、去重、质量打分、配比、难例挖掘",
      "偏好优化：RLHF/PPO、DPO/IPO/KTO、奖励模型、偏好数据噪声",
      "评测体系：离线集构造、人工评测、污染防控、指标冲突、线上 A/B",
      "实验分析：消融、归因、badcase 复盘、过拟合识别",
      "工程落地：LoRA/QLoRA、分布式训练、vLLM、延迟/成本/稳定性"
    ],
    redFlags: [
      "一开始只能背 SFT/DPO/RLHF 定义，无法接回自己项目",
      "只讲概念，不给实验设置、指标、样本或失败案例",
      "把 DPO/RLHF 当成黑箱调参，不理解偏好分布和奖励偏置",
      "只看自动分数，不讨论人工评估、一致性和线上反馈",
      "忽略推理成本、延迟、监控和回滚"
    ],
    scoringRubric: postTrainingRubric,
    canonicalPlan: {
      title: "大模型后训练算法岗 15 分钟一面模拟",
      openingQuestion: OPENING_SELF_INTRO_QUESTION,
      stages: createFlowPlanStages(),
      evaluationRubric: postTrainingRubric
    }
  }
};

export function getRole(roleId = "post_training_algorithm"): InterviewRole {
  return roles[roleId] ?? roles.post_training_algorithm;
}
