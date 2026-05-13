import type { CandidatePacket } from "./types";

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
  projects: [
    {
      name: "OpenRLHF 小规模 RLHF/DPO 复现实验",
      context:
        "基于 OpenRLHF/TRL 的公开流程，使用小规模偏好数据和 7B 级开源 chat model 做离线复现实验，比较 SFT、DPO 与奖励模型排序信号的一致性。",
      role: "负责数据切分、偏好样本清洗、DPO 训练脚本适配、离线评测和 badcase 复盘；不声称参与 OpenRLHF 官方项目。",
      stack: ["PyTorch", "Transformers", "TRL", "OpenRLHF", "DeepSpeed", "W&B"],
      highlights: ["观察长度偏置对 win rate 的影响。", "记录 DPO beta、学习率、去重策略对拒答边界的影响。"],
      metrics: ["pairwise win rate", "人工偏好", "拒答正确率", "平均回答长度", "badcase 占比"],
      evidence: ["实验配置表", "偏好样本清洗规则", "人工复核 badcase", "训练日志和对照曲线"],
      riskQuestions: ["是否真正理解 DPO 的隐式奖励假设？", "如何解释 win rate 提升但人工感觉变啰嗦？"]
    },
    {
      name: "LLaMA-Factory/QLoRA 指令微调与评测集构建",
      context:
        "基于 LLaMA-Factory、PEFT 和 QLoRA 做低资源指令微调演示，验证数据质量、LoRA 配置和评测污染控制。",
      role: "负责指令样本模板统一、LoRA/QLoRA 配置对比、评测集分层和事实性/遵循性人工复核。",
      stack: ["LLaMA-Factory", "PEFT", "LoRA", "QLoRA", "vLLM", "Python"],
      highlights: ["按事实问答、长文本摘要、拒答边界和代码解释分层评测。", "对比 rank、alpha、量化配置与显存/吞吐/效果的关系。"],
      metrics: ["显存峰值", "tokens/s", "人工通过率", "事实性错误率", "格式遵循率"],
      evidence: ["评测集 schema", "数据去重脚本", "LoRA/QLoRA 配置对照", "推理吞吐记录"],
      riskQuestions: ["是否能解释 LoRA/QLoRA 参数变化背后的原因？", "是否知道评测集污染和模板泄漏怎么排查？"]
    }
  ],
  paper: {
    title: "Direct Preference Optimization: Your Language Model is Secretly a Reward Model",
    url: "https://arxiv.org/abs/2305.18290",
    year: 2023,
    whyRelevant: "DPO 是后训练算法岗常见追问点，适合验证候选人对偏好优化、隐式奖励和 RLHF 替代方案的理解。",
    candidateWork: "阅读论文并做过 toy-level DPO 复现实验，重点观察 beta、偏好数据质量和回答长度偏置，不声称论文作者身份。",
    keyIdeas: ["直接优化策略模型", "Bradley-Terry 偏好建模", "KL 约束下的隐式奖励关系"],
    limitations: ["偏好数据噪声会被强化", "离线偏好提升不必然等价于线上满意度", "复杂多轮任务需要额外评测"],
    questionAngles: ["动机与 RLHF/PPO 差异", "隐式奖励推导直觉", "beta 与 KL 的作用", "偏好数据噪声", "实验局限"]
  },
  relatedReferences: [
    {
      title: "Training language models to follow instructions with human feedback",
      url: "https://arxiv.org/abs/2203.02155",
      year: 2022,
      whyRelevant: "InstructGPT/RLHF 是 SFT、奖励模型和 PPO 式后训练流程的经典基线。",
      candidateWork: "阅读并整理 RLHF 三阶段流程及标注规范。",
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
  ],
  skills: ["PyTorch", "Transformers", "PEFT", "TRL", "OpenRLHF", "LLaMA-Factory", "DeepSpeed", "vLLM", "W&B"],
  openRisks: ["复现实验规模较小，需要验证是否能迁移到真实业务和更大模型。", "奖励模型和 PPO 经验可能不如 DPO/LoRA/评测熟练。", "线上 A/B、灰度发布和监控经验需要进一步追问。"],
  evidence: ["偏好数据清洗规则", "DPO beta/学习率对照记录", "LoRA/QLoRA 显存与吞吐对比表", "分层评测集 schema"]
};

export const DEFAULT_CANDIDATE_PACKET_TEXT = JSON.stringify(DEFAULT_CANDIDATE_PACKET, null, 2);

export const DEFAULT_JD = `岗位：大模型后训练算法工程师
核心职责：
- 负责通用/垂直大模型的 SFT、偏好优化、RLHF/DPO、数据生产与质量控制。
- 建设多维评测体系，分析模型在事实性、遵循性、安全性、工具使用、长上下文等方面的问题。
- 推动训练方案上线，关注推理延迟、成本、稳定性和线上反馈闭环。
能力要求：
- 熟悉 Transformer、LLM 后训练流程、指令数据和偏好数据构造。
- 理解 PPO、DPO、奖励模型、拒答策略、评测污染和数据泄漏风险。
- 能独立拆解问题、设计实验、分析 badcase，并与工程系统协作落地。`;

export const EMPTY_LIP_CUE = {
  durationMs: 900,
  cues: [{ t: 0, openness: 0.08 }]
};
