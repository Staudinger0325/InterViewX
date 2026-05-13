import type { InterviewPhase, InterviewSession } from "./types.js";

export type KnowledgeCategory =
  | "transformer_foundation"
  | "sft_data"
  | "rlhf_reward"
  | "preference_optimization"
  | "peft_lora"
  | "evaluation"
  | "training_system"
  | "serving_deployment";

export interface KnowledgeItem {
  id: string;
  category: KnowledgeCategory;
  difficulty: "basic" | "medium" | "hard";
  phases: InterviewPhase[];
  question: string;
  answerKey: string[];
  followUps: string[];
  goodSignals: string[];
  weakSignals: string[];
}

export const KNOWLEDGE_SOURCES = [
  "Gank Interview: LLM 对齐、SFT/RLHF/DPO 与评测题库",
  "CSDN: RLHF 训练过程与 DPO 面试题",
  "美熙智能: 大模型算法工程师面试问题汇总",
  "Reddit MachineLearning: post-training focused interview topics"
];

export const POST_TRAINING_KNOWLEDGE_BANK: KnowledgeItem[] = [
  item("tf-001", "transformer_foundation", "basic", ["fundamentals_bridge"], "Self-Attention 的时间和显存复杂度是多少，长上下文下主要瓶颈在哪里？", ["标准全注意力对序列长度是 O(n^2) 计算和注意力矩阵显存。", "长上下文瓶颈来自 KV、attention score、激活保存和带宽。", "优化方向包括 FlashAttention、稀疏/滑窗注意力、GQA/MQA、KV cache 管理。"], ["如果训练和推理瓶颈不同，你会分别怎么优化？"], ["能区分训练 attention 和推理 KV cache。"], ["只背 O(n^2)，说不出显存和带宽瓶颈。"]),
  item("tf-002", "transformer_foundation", "basic", ["fundamentals_bridge"], "为什么 Decoder-only 模型适合自回归生成？mask 的作用是什么？", ["Decoder-only 用 causal mask 保证每个位置只看历史 token。", "训练时并行 teacher forcing，推理时逐 token 生成。", "mask 防止信息泄漏，保持训练目标和生成条件一致。"], ["如果 mask 错了，训练或评测会出现什么异常？"], ["能提到 teacher forcing 和 causal mask。"], ["只说 GPT 就是 Decoder，缺少机制解释。"]),
  item("tf-003", "transformer_foundation", "medium", ["fundamentals_bridge"], "RMSNorm 和 LayerNorm 的差异是什么，为什么大模型常用 RMSNorm？", ["LayerNorm 同时减均值和除方差，RMSNorm 只按均方根缩放。", "RMSNorm 计算更简单，常与 PreNorm 架构配合提升稳定性。", "效果取决于架构和训练规模，不应绝对化。"], ["PreNorm 和 PostNorm 稳定性差异是什么？"], ["能说清归一化公式差异和工程收益。"], ["把 RMSNorm 说成简单换名字。"]),
  item("tf-004", "transformer_foundation", "medium", ["fundamentals_bridge"], "RoPE 的直觉是什么，它为什么适合外推到更长上下文？", ["RoPE 用旋转把相对位置信息编码进 q/k 内积。", "天然表达相对位置差，但外推仍受频率、训练长度和缩放策略影响。", "常见扩展包括 NTK scaling、YaRN、位置插值。"], ["长上下文扩展会带来哪些退化？"], ["能提到相对位置和 scaling 局限。"], ["只说旋转位置编码效果好。"]),
  item("tf-005", "transformer_foundation", "medium", ["fundamentals_bridge"], "GQA/MQA 相比 MHA 解决了什么问题？代价是什么？", ["GQA/MQA 减少 K/V head 数，降低 KV cache 显存和带宽。", "推理吞吐和长上下文成本更好。", "代价是表达能力可能下降，需要在训练或微调中适配。"], ["如何判断一个线上服务是否应该启用 GQA/MQA 模型？"], ["能连接到 KV cache 和吞吐。"], ["只说省显存，不说为什么。"]),
  item("tf-006", "transformer_foundation", "medium", ["fundamentals_bridge"], "FlashAttention 为什么能提速，它改变了数学结果吗？", ["FlashAttention 通过 IO-aware 分块减少 HBM 读写。", "使用在线 softmax 保持精确 attention 结果。", "主要优化显存峰值和带宽，收益依赖序列长度和硬件。"], ["FlashAttention 对 dropout、causal mask 支持要注意什么？"], ["能说 IO-aware 和在线 softmax。"], ["误认为是近似 attention。"]),
  item("tf-007", "transformer_foundation", "hard", ["fundamentals_bridge"], "MoE 的负载均衡问题是什么，如何缓解 expert collapse？", ["路由可能集中到少数 expert，导致容量溢出和训练不均。", "使用 auxiliary load-balance loss、capacity factor、router z-loss、噪声路由。", "评估 token drop、expert utilization、通信开销和质量。"], ["线上推理 MoE 和 dense 模型的延迟差异怎么分析？"], ["能同时讲训练稳定性和系统开销。"], ["只知道 Mixtral/DeepSeek-MoE 名字。"]),
  item("tf-008", "transformer_foundation", "hard", ["fundamentals_bridge"], "Scaling Law 的局限是什么，后训练阶段为什么不能只看预训练 loss？", ["Scaling Law 主要描述预训练损失与规模/数据/算力关系。", "后训练目标是人类偏好、指令遵循、安全和特定任务表现。", "数据质量、分布匹配、评测污染和线上反馈会主导效果。"], ["如何设计后训练的 scaling 实验？"], ["能区分预训练 loss 与 alignment 指标。"], ["把模型越大越好当成唯一结论。"]),

  item("sft-001", "sft_data", "basic", ["fundamentals_bridge", "project_deep_dive"], "SFT 阶段为什么数据质量通常比数量更重要？", ["SFT 多是在激活和规范已有能力，不是从零注入世界知识。", "低质样本会让模型学习错误格式、啰嗦风格和幻觉模式。", "高质量覆盖、多样性、难例和一致模板比盲目堆量更关键。"], ["如何定义一条高质量指令样本？"], ["能给出清洗、分层和人工抽检策略。"], ["只说越多越好或只说越干净越好。"]),
  item("sft-002", "sft_data", "basic", ["project_deep_dive", "fundamentals_bridge"], "SFT 数据清洗通常包含哪些步骤？", ["去重、低质过滤、敏感/违法过滤、格式统一。", "任务类型分层、长度分桶、语言和领域配比。", "抽样人工复核、规则与模型打分结合。"], ["去重阈值怎么设，怎么避免误删长尾样本？"], ["能说出 pipeline 和指标。"], ["只说人工看看。"]),
  item("sft-003", "sft_data", "medium", ["project_deep_dive", "fundamentals_bridge"], "如何设计一个 SFT 数据配比实验？", ["先定义能力维度和目标指标。", "固定模型、训练步数和评测集，只改变数据配比。", "看总体指标、分项指标、badcase 和冲突能力退化。"], ["如果推理能力提升但安全拒答下降怎么办？"], ["能提到控制变量和分项评测。"], ["只看一个总分。"]),
  item("sft-004", "sft_data", "medium", ["project_deep_dive"], "多轮对话 SFT 数据相比单轮指令有什么额外风险？", ["上下文一致性、角色混淆、历史状态依赖。", "模板泄漏和 assistant/user 边界错误。", "长上下文下无关历史干扰和重复回答。"], ["如何构造多轮评测集？"], ["能提到角色 mask 和历史依赖。"], ["只说长度更长。"]),
  item("sft-005", "sft_data", "medium", ["project_deep_dive", "fundamentals_bridge"], "SFT 中如何处理拒答和安全边界样本？", ["区分应答、拒答和安全改写场景。", "拒答不能过宽，否则有用性下降；不能过窄，否则风险上升。", "需要分层评测安全性和过拒率。"], ["如何衡量过拒？"], ["能说出边界集和过拒指标。"], ["只说敏感内容都拒绝。"]),
  item("sft-006", "sft_data", "medium", ["project_deep_dive"], "如何判断 SFT 模型过拟合了训练模板？", ["训练/验证格式遵循差距异常。", "模型生成固定套话、重复模板或泄漏标注字段。", "换模板或 paraphrase 后性能明显下降。"], ["你会如何设计模板鲁棒性评测？"], ["能提出模板扰动实验。"], ["只看训练 loss。"]),
  item("sft-007", "sft_data", "hard", ["project_deep_dive", "fundamentals_bridge"], "如何平衡领域数据和通用能力数据，避免灾难性遗忘？", ["混合通用保留集和领域数据，控制采样比例。", "监控通用能力、领域能力和安全指标。", "可用 LoRA、冻结部分层、较小学习率和 replay 数据。"], ["领域能力提升但通用能力下降，怎么决策？"], ["能讲出保留集和多目标取舍。"], ["只说多训几轮。"]),
  item("sft-008", "sft_data", "hard", ["project_deep_dive"], "如何构建难例挖掘闭环？", ["从线上日志、人工评测、自动评测失败中收集 badcase。", "聚类、去重、归因，转为训练样本或评测样本。", "保留隔离评测集，防止把测试集训练进去。"], ["哪些 badcase 不应该直接进训练集？"], ["能讲数据闭环和污染隔离。"], ["把所有错题直接加入训练。"]),

  item("rm-001", "rlhf_reward", "basic", ["fundamentals_bridge", "paper_deep_dive"], "RLHF 的典型三阶段是什么？", ["SFT 冷启动策略模型。", "用偏好排序训练奖励模型。", "用 PPO 等 RL 方法优化策略并约束偏离参考模型。"], ["为什么不能直接跳过 SFT？"], ["能说清 SFT/RM/PPO 职责。"], ["把 RLHF 等同于人工打分。"]),
  item("rm-002", "rlhf_reward", "basic", ["fundamentals_bridge"], "奖励模型训练数据通常长什么样？", ["同一 prompt 下多个回答的 pairwise 或 listwise 偏好排序。", "标注依据包括有用性、真实性、安全、简洁性等 rubric。", "需要控制标注一致性和位置/长度偏置。"], ["如何估计标注一致性？"], ["能提到 pairwise/listwise 和标注偏差。"], ["只说人工给分。"]),
  item("rm-003", "rlhf_reward", "medium", ["fundamentals_bridge", "project_deep_dive"], "奖励模型为什么会被 reward hacking？", ["策略模型会利用奖励模型漏洞获取高分。", "奖励模型训练分布有限，无法覆盖所有生成模式。", "需要 KL 约束、在线监控、对抗评测和人工复核。"], ["发现 reward hacking 后如何回滚？"], ["能讲漏洞利用和防护。"], ["只说奖励模型不准。"]),
  item("rm-004", "rlhf_reward", "medium", ["fundamentals_bridge"], "PPO 式 RLHF 中 KL penalty 的作用是什么？", ["约束策略不要过度偏离参考/SFT 模型。", "降低语言质量崩坏和奖励过优化风险。", "KL 系数过大抑制学习，过小容易漂移。"], ["KL 爆炸时你会看哪些日志？"], ["能说明稳定性和取舍。"], ["只说防止过拟合。"]),
  item("rm-005", "rlhf_reward", "medium", ["fundamentals_bridge"], "为什么 PPO 训练大模型不稳定？", ["需要 actor、critic、reward、ref 多模型协同。", "采样、优势估计、KL、学习率、batch 都敏感。", "显存和吞吐压力大，reward 分布漂移会放大问题。"], ["如何做小规模 PPO sanity check？"], ["能结合算法和系统复杂度。"], ["只说强化学习都不稳定。"]),
  item("rm-006", "rlhf_reward", "hard", ["project_deep_dive", "fundamentals_bridge"], "如何评估奖励模型本身是否可靠？", ["看 held-out pairwise accuracy、校准、分领域表现。", "做人工复核和对抗样本测试。", "监控长度、格式、安全等 spurious correlation。"], ["RM 分数与人工偏好冲突怎么办？"], ["能讲校准和偏置分析。"], ["只看 accuracy。"]),
  item("rm-007", "rlhf_reward", "hard", ["fundamentals_bridge"], "RLAIF 与 RLHF 的差异和风险是什么？", ["RLAIF 用 AI 反馈替代或辅助人类偏好。", "成本低、规模大，但会继承 judge model 偏差。", "需要人工校准、judge ensemble 和抽样复核。"], ["哪些场景不适合完全 RLAIF？"], ["能说成本、规模和偏差。"], ["把 AI 标注当作绝对真值。"]),
  item("rm-008", "rlhf_reward", "hard", ["fundamentals_bridge"], "Outcome reward 和 process reward 在训练/评测中有什么差异？", ["Outcome reward 只评价最终答案，标注简单但归因弱。", "Process reward 评价中间步骤，适合推理但标注成本高。", "需要防止过程格式刷分和错误中间推理。"], ["数学推理任务会如何用 PRM？"], ["能联系推理任务和标注成本。"], ["只知道 PRM 名词。"]),

  item("dpo-001", "preference_optimization", "basic", ["paper_deep_dive", "fundamentals_bridge"], "DPO 相比 PPO 式 RLHF 简化了什么？", ["不显式训练 reward model，不做在线 PPO 采样。", "用 chosen/rejected 偏好对直接优化策略相对参考模型的 logprob 差。", "只需 policy 和 reference，工程更简单、稳定性更好。"], ["DPO 是否完全不需要参考模型？"], ["能说出 logprob 差和 reference。"], ["只说 DPO 更简单。"]),
  item("dpo-002", "preference_optimization", "medium", ["paper_deep_dive", "fundamentals_bridge"], "DPO 中 beta 的作用是什么？", ["控制偏好优化强度和相对 reference 的偏离。", "beta 过大可能过拟合偏好或输出风格漂移。", "beta 过小学习信号弱，需要结合验证集和回答长度监控。"], ["beta 怎么调参？"], ["能联系 KL 和输出分布。"], ["只说是超参数。"]),
  item("dpo-003", "preference_optimization", "medium", ["project_deep_dive", "fundamentals_bridge"], "偏好数据存在长度偏置时 DPO 会出现什么问题？", ["模型可能学到更长就是更好。", "自动 win rate 提升但人工觉得啰嗦。", "需要长度分桶、等长对照、重加权、长度控制评测。"], ["你会如何确认是数据偏置而非模型能力提升？"], ["能给出诊断实验。"], ["只说清洗数据。"]),
  item("dpo-004", "preference_optimization", "medium", ["paper_deep_dive"], "DPO 对 chosen/rejected 数据有什么要求？", ["同一 prompt 下可比较，偏好标注可靠。", "chosen/rejected 质量差异不能只由长度或格式造成。", "要覆盖任务类型和边界场景，并保留验证集。"], ["如果偏好对质量差异太大或太小会怎样？"], ["能讲数据可比性。"], ["把任意好坏样本拼成 pair。"]),
  item("dpo-005", "preference_optimization", "hard", ["paper_deep_dive", "fundamentals_bridge"], "DPO 为什么可以被看作隐式奖励建模？", ["KL 约束下最优策略与 reward 存在解析关系。", "reward 可由 policy/ref 的 logprob ratio 表示。", "DPO 直接优化偏好概率而非显式拟合 reward scalar。"], ["这个推导的关键假设是什么？"], ["能说出 log ratio 和 KL 约束。"], ["背公式但说不出直觉。"]),
  item("dpo-006", "preference_optimization", "hard", ["fundamentals_bridge"], "IPO/KTO/ORPO 与 DPO 关注的改进点分别是什么？", ["IPO 关注 DPO 偏好过拟合和目标形式。", "KTO 可用非成对好/坏反馈。", "ORPO 尝试把 SFT 与偏好优化合并，减少参考模型依赖。"], ["什么数据形态适合 KTO 而不是 DPO？"], ["能说方法适用数据形态。"], ["只堆名词。"]),
  item("dpo-007", "preference_optimization", "medium", ["fundamentals_bridge"], "DPO 训练后如何判断过拟合？", ["验证集偏好准确率先升后降。", "回答长度、模板化、拒答率异常漂移。", "通用能力和人工评测下降。"], ["你会如何早停？"], ["能提出多指标监控。"], ["只看 loss 下降。"]),
  item("dpo-008", "preference_optimization", "hard", ["project_deep_dive"], "什么时候 PPO/RLHF 可能仍优于 DPO？", ["需要在线探索、复杂奖励组合或多步任务时。", "偏好对不足但可用 reward model 给大量采样打分时。", "某些高上限任务 PPO 可持续优化，但系统成本高。"], ["如何在项目里选择 DPO 或 PPO？"], ["能讲选型边界。"], ["绝对化说 DPO 完全替代 PPO。"]),

  item("lora-001", "peft_lora", "basic", ["fundamentals_bridge"], "LoRA 的核心思想是什么？", ["冻结原模型权重，只训练低秩增量矩阵。", "用 BA 近似权重更新，降低显存和可训练参数。", "部署时可合并权重或动态加载 adapter。"], ["rank 变大一定更好吗？"], ["能讲低秩更新。"], ["只说省显存。"]),
  item("lora-002", "peft_lora", "medium", ["fundamentals_bridge", "project_deep_dive"], "LoRA 的 rank、alpha、dropout 分别影响什么？", ["rank 控制适配容量和参数量。", "alpha 缩放增量强度。", "dropout 影响正则化和小数据过拟合。"], ["如何做 LoRA 超参消融？"], ["能连接容量、稳定性和任务难度。"], ["把 alpha 当学习率。"]),
  item("lora-003", "peft_lora", "medium", ["fundamentals_bridge"], "QLoRA 相比 LoRA 主要节省什么？", ["基座模型 4-bit 量化，训练 LoRA adapter。", "NF4、double quantization、paged optimizer 降显存。", "需要关注量化误差和训练吞吐。"], ["QLoRA 是否会降低最终效果？"], ["能说基座量化和 adapter 训练。"], ["以为 adapter 也 4-bit 训练。"]),
  item("lora-004", "peft_lora", "hard", ["project_deep_dive", "fundamentals_bridge"], "全参微调、LoRA、QLoRA 如何选型？", ["全参容量最大但成本高、遗忘风险更大。", "LoRA 成本低，适合多任务 adapter 和快速迭代。", "QLoRA 适合显存受限，但要评估量化误差和吞吐。"], ["如果线上要支持多个客户模型，怎么部署 adapter？"], ["能结合成本、效果、部署。"], ["只说小卡用 QLoRA。"]),
  item("lora-005", "peft_lora", "medium", ["fundamentals_bridge"], "LoRA 合并权重和动态加载 adapter 各有什么优劣？", ["合并后推理简单，减少额外计算路径。", "动态加载方便多租户和快速切换。", "要权衡显存、加载延迟、并发和版本管理。"], ["vLLM/PEFT adapter 服务要注意什么？"], ["能讲多 adapter 场景。"], ["只说合并更快。"]),
  item("lora-006", "peft_lora", "hard", ["fundamentals_bridge"], "为什么 LoRA 有时会学不到领域能力？", ["数据量/质量不足或领域知识不在基座中。", "rank 太低、目标模块选择不足、学习率不合适。", "任务需要新知识时 RAG 或继续预训练可能更合适。"], ["如何区分格式学习失败和知识缺失？"], ["能联系基座能力和数据。"], ["只调大 rank。"]),

  item("eval-001", "evaluation", "basic", ["project_deep_dive", "fundamentals_bridge"], "后训练评测为什么不能只看一个自动分数？", ["自动分数可能与人类偏好不一致。", "不同能力维度会相互冲突。", "需要离线自动、人工评测、线上反馈和 badcase 结合。"], ["如果自动分提升但人工下降怎么办？"], ["能讲指标冲突。"], ["只看 benchmark。"]),
  item("eval-002", "evaluation", "medium", ["project_deep_dive", "fundamentals_bridge"], "如何构建一个后训练评测集？", ["按能力维度、任务类型、难度、风险场景分层。", "明确标注规范和评分 rubric。", "隔离训练集，做去重和污染检查。"], ["每个分层样本量怎么定？"], ["能说分层和污染控制。"], ["只随机抽题。"]),
  item("eval-003", "evaluation", "medium", ["project_deep_dive"], "如何防止评测集污染？", ["与训练数据做精确/近似去重。", "模板和 paraphrase 泄漏检查。", "评测集权限隔离、版本管理和线上 holdout。"], ["MinHash/simhash 阈值怎么取？"], ["能讲近重复和权限隔离。"], ["只说不放进训练。"]),
  item("eval-004", "evaluation", "medium", ["fundamentals_bridge"], "LLM-as-a-judge 有哪些风险？", ["judge 模型有位置、长度、风格和自偏好。", "可能被 prompt injection 或模板影响。", "需要人类校准、多 judge、盲评和一致性统计。"], ["如何评估 judge 的可靠性？"], ["能说偏置和校准。"], ["把 judge 当绝对真值。"]),
  item("eval-005", "evaluation", "hard", ["project_deep_dive", "fundamentals_bridge"], "如何分析离线评测和线上 A/B 冲突？", ["检查用户分布、任务分布和指标定义差异。", "看上线延迟、成本、拒答、满意度、留存等业务指标。", "抽样人工复核线上 badcase，必要时重建离线集。"], ["线上提升 2% 但成本上升 30% 怎么决策？"], ["能讲分布差异和业务成本。"], ["只相信线上或只相信离线。"]),
  item("eval-006", "evaluation", "medium", ["project_deep_dive"], "如何做 badcase 归因？", ["按能力、数据来源、prompt 模板、长度、语言、风险类型聚类。", "区分模型能力、数据缺口、解码参数和工具链问题。", "形成训练修复、提示修复或评测修复动作。"], ["badcase 进训练前要做什么检查？"], ["能说聚类和归因维度。"], ["只逐条看。"]),
  item("eval-007", "evaluation", "hard", ["fundamentals_bridge"], "事实性、遵循性、安全性指标冲突时怎么取舍？", ["先明确产品风险优先级和场景。", "设计红线指标和可优化指标。", "用分层评测和线上实验寻找 Pareto 改进。"], ["哪些场景安全性必须压倒有用性？"], ["能讲红线和 Pareto。"], ["只说都要提升。"]),
  item("eval-008", "evaluation", "medium", ["project_deep_dive"], "如何评估多轮对话能力？", ["上下文记忆、指代消解、状态更新、角色一致性。", "构造多轮任务和干扰历史。", "结合自动检查、人工评分和轨迹级 badcase。"], ["多轮评测如何防止答案泄漏？"], ["能说轨迹级评测。"], ["用单轮 QA 代替多轮。"]),

  item("sys-001", "training_system", "basic", ["fundamentals_bridge"], "数据并行、张量并行、流水并行分别解决什么问题？", ["数据并行复制模型切 batch。", "张量并行切单层矩阵计算。", "流水并行切层，缓解单卡放不下模型。"], ["ZeRO/FSDP 属于哪类优化？"], ["能区分切 batch/切参数/切层。"], ["概念混淆。"]),
  item("sys-002", "training_system", "medium", ["project_deep_dive", "fundamentals_bridge"], "DeepSpeed ZeRO 各阶段大致优化什么？", ["Stage 1 切 optimizer state。", "Stage 2 进一步切 gradient。", "Stage 3 切 parameter，并可 offload。"], ["ZeRO-3 为什么通信压力更大？"], ["能说 optimizer/grad/param。"], ["只说省显存。"]),
  item("sys-003", "training_system", "medium", ["fundamentals_bridge"], "混合精度训练中 FP16 和 BF16 的差异是什么？", ["BF16 指数位更大，动态范围更接近 FP32。", "FP16 常需要 loss scaling 防止 underflow。", "选择取决于硬件、稳定性和吞吐。"], ["梯度溢出时日志怎么看？"], ["能讲动态范围。"], ["只说 BF16 更好。"]),
  item("sys-004", "training_system", "medium", ["project_deep_dive"], "训练不稳定时你会先看哪些信号？", ["loss、grad norm、learning rate、loss scale、nan/inf。", "数据 batch 异常、长度分布、padding/mask。", "显存、通信错误、吞吐突变。"], ["如何快速定位是数据还是超参？"], ["能给排查顺序。"], ["只重启训练。"]),
  item("sys-005", "training_system", "hard", ["project_deep_dive", "fundamentals_bridge"], "如何设计大规模 SFT/DPO 训练的数据 pipeline？", ["离线清洗、去重、质量打分、分层采样。", "可追溯 dataset version 和样本 lineage。", "训练时流式读取、packing、长度分桶和监控。"], ["样本版本和模型版本如何关联？"], ["能讲工程可追溯。"], ["只说写个 dataloader。"]),
  item("sys-006", "training_system", "hard", ["fundamentals_bridge"], "梯度累积和 micro-batch 如何影响训练？", ["梯度累积扩大有效 batch，降低单步显存。", "micro-batch 影响吞吐、通信频率和归一化行为。", "学习率、warmup 和 loss scaling 要与有效 batch 匹配。"], ["有效 batch 翻倍后学习率怎么调？"], ["能说有效 batch。"], ["只说 batch 越大越好。"]),
  item("sys-007", "training_system", "hard", ["coding_oral"], "如何设计一个训练日志异常检测流程？", ["采集 loss、grad norm、lr、吞吐、显存、nan、数据统计。", "用滑窗阈值和同比对照检测突变。", "异常关联 batch 样本和 checkpoint，触发告警/暂停。"], ["伪代码如何组织状态？"], ["能提出数据结构和告警策略。"], ["只说看 TensorBoard。"]),
  item("sys-008", "training_system", "hard", ["fundamentals_bridge"], "如何做 DPO 训练的 sanity check？", ["小 batch overfit 检查 loss 下降。", "chosen/rejected logprob 差方向正确。", "ref logprob、mask、label shift、padding 全部校验。"], ["如果 loss 不降，你先查什么？"], ["能讲 logprob 和 mask 检查。"], ["只调学习率。"]),

  item("serve-001", "serving_deployment", "basic", ["fundamentals_bridge"], "KV cache 在推理中解决什么问题？", ["避免每步重复计算历史 token 的 K/V。", "显著降低自回归生成计算，但增加显存占用。", "长上下文和高并发下 KV cache 是核心瓶颈。"], ["如何估算 KV cache 显存？"], ["能讲计算换显存。"], ["只说缓存更快。"]),
  item("serve-002", "serving_deployment", "medium", ["fundamentals_bridge"], "prefill 和 decode 阶段的瓶颈有什么不同？", ["prefill 并行处理输入，计算密集。", "decode 逐 token，常受内存带宽和 KV cache 影响。", "优化策略分别是 batching、FlashAttention、paged KV、投机解码等。"], ["线上延迟 P95 高，如何区分瓶颈？"], ["能区分两个阶段。"], ["笼统说 GPU 慢。"]),
  item("serve-003", "serving_deployment", "medium", ["fundamentals_bridge"], "动态 batching 会带来什么收益和风险？", ["提高吞吐和 GPU 利用率。", "等待队列会增加首 token 延迟。", "需要按 SLA、长度和优先级调度。"], ["如何设计 batch scheduler？"], ["能讲吞吐/延迟取舍。"], ["只说 batch 越大越快。"]),
  item("serve-004", "serving_deployment", "medium", ["fundamentals_bridge"], "vLLM 的 PagedAttention 主要解决什么问题？", ["把 KV cache 按 block 管理，减少碎片。", "支持更高并发和更灵活的序列调度。", "仍需关注 block size、swap、长尾请求。"], ["长请求会如何影响短请求？"], ["能说 KV 内存管理。"], ["只知道 vLLM 快。"]),
  item("serve-005", "serving_deployment", "hard", ["fundamentals_bridge"], "量化 PTQ 和 QAT 有什么区别？", ["PTQ 训练后量化，成本低但精度风险更大。", "QAT 在训练中模拟量化误差，效果更稳但成本高。", "LLM 还需关注 activation outlier、KV cache 量化和硬件支持。"], ["INT8/INT4 量化如何验证质量？"], ["能讲成本和误差。"], ["只说量化省显存。"]),
  item("serve-006", "serving_deployment", "hard", ["project_deep_dive", "fundamentals_bridge"], "后训练模型上线后成本上升但满意度小幅提升，你怎么决策？", ["拆分成本来源：模型大小、上下文、decode 长度、并发。", "看分层用户收益和核心场景收益。", "可用路由、蒸馏、量化、adapter 或只对高价值流量启用。"], ["如何设计灰度实验？"], ["能讲业务收益和工程降本。"], ["只说不上线。"]),
  item("serve-007", "serving_deployment", "hard", ["fundamentals_bridge"], "如何监控线上大模型质量？", ["延迟、吞吐、错误率、成本、拒答率。", "用户反馈、人工抽检、自动 judge、漂移检测。", "分场景报表和回滚阈值。"], ["如何发现 prompt 分布漂移？"], ["能讲质量和系统双监控。"], ["只监控 QPS。"]),
  item("serve-008", "serving_deployment", "hard", ["coding_oral"], "口述设计一个高并发推理限流和降级策略。", ["按租户、优先级、请求长度和预算限流。", "降级路径包括小模型、短上下文、低 max_tokens、排队或拒绝。", "记录 SLA、成本和用户影响。"], ["数据结构怎么维护队列和预算？"], ["能给调度伪代码。"], ["只有加机器。"])
];

export function knowledgeStats() {
  const byCategory = POST_TRAINING_KNOWLEDGE_BANK.reduce<Record<string, number>>((acc, item) => {
    acc[item.category] = (acc[item.category] ?? 0) + 1;
    return acc;
  }, {});
  return {
    total: POST_TRAINING_KNOWLEDGE_BANK.length,
    byCategory,
    sources: KNOWLEDGE_SOURCES
  };
}

export function selectKnowledgeForPrompt(session: InterviewSession, limit = 10): KnowledgeItem[] {
  const phase = session.flow.phase;
  const phaseItems = POST_TRAINING_KNOWLEDGE_BANK.filter((item) => item.phases.includes(phase));
  const categories = categoryPriorityForPhase(phase);
  const ranked = [...phaseItems].sort((a, b) => {
    const categoryDelta = categories.indexOf(a.category) - categories.indexOf(b.category);
    if (categoryDelta !== 0) {
      return categoryDelta;
    }
    return difficultyRank(a.difficulty) - difficultyRank(b.difficulty);
  });

  if (ranked.length >= limit) {
    return rotateByPhaseProgress(ranked, session).slice(0, limit);
  }

  const fallback = POST_TRAINING_KNOWLEDGE_BANK.filter((item) => !ranked.includes(item)).slice(0, limit - ranked.length);
  return [...ranked, ...fallback];
}

export function fallbackKnowledgeQuestion(phase: InterviewPhase): KnowledgeItem {
  return (
    POST_TRAINING_KNOWLEDGE_BANK.find((item) => item.phases.includes(phase)) ??
    POST_TRAINING_KNOWLEDGE_BANK.find((item) => item.id === "dpo-003") ??
    POST_TRAINING_KNOWLEDGE_BANK[0]
  );
}

function item(
  id: string,
  category: KnowledgeCategory,
  difficulty: KnowledgeItem["difficulty"],
  phases: InterviewPhase[],
  question: string,
  answerKey: string[],
  followUps: string[],
  goodSignals: string[],
  weakSignals: string[]
): KnowledgeItem {
  return { id, category, difficulty, phases, question, answerKey, followUps, goodSignals, weakSignals };
}

function categoryPriorityForPhase(phase: InterviewPhase): KnowledgeCategory[] {
  const map: Record<InterviewPhase, KnowledgeCategory[]> = {
    opening_self_intro: ["sft_data", "preference_optimization", "evaluation", "peft_lora"],
    resume_anchor: ["sft_data", "preference_optimization", "evaluation", "training_system"],
    project_deep_dive: ["sft_data", "evaluation", "preference_optimization", "training_system", "serving_deployment"],
    paper_deep_dive: ["preference_optimization", "rlhf_reward", "peft_lora", "transformer_foundation"],
    fundamentals_bridge: [
      "preference_optimization",
      "rlhf_reward",
      "sft_data",
      "evaluation",
      "peft_lora",
      "transformer_foundation",
      "training_system",
      "serving_deployment"
    ],
    coding_oral: ["training_system", "serving_deployment", "evaluation", "sft_data"],
    candidate_questions: ["serving_deployment", "evaluation", "training_system"],
    final_report: ["evaluation", "sft_data", "preference_optimization"]
  };
  return map[phase];
}

function rotateByPhaseProgress(items: KnowledgeItem[], session: InterviewSession): KnowledgeItem[] {
  if (items.length === 0) {
    return items;
  }
  const answered = session.flow.phaseAnswerCounts[session.flow.phase] ?? 0;
  const offset = session.flow.phase === "fundamentals_bridge" ? (answered * 7) % items.length : 0;
  return [...items.slice(offset), ...items.slice(0, offset)];
}

function difficultyRank(difficulty: KnowledgeItem["difficulty"]): number {
  if (difficulty === "basic") {
    return 0;
  }
  if (difficulty === "medium") {
    return 1;
  }
  return 2;
}
