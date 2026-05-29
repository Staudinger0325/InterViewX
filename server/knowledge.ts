import type { InterviewPhase, InterviewSession } from "./types.js";

export type KnowledgeCategory =
  | "machine_learning_foundation"
  | "transformer_foundation"
  | "sft_data"
  | "rlhf_reward"
  | "preference_optimization"
  | "peft_lora"
  | "evaluation"
  | "training_system"
  | "serving_deployment"
  | "rag_retrieval"
  | "agent_tooling"
  | "pretraining_data"
  | "pretraining_system"
  | "ai_infra_training"
  | "ai_infra_serving"
  | "ai_infra_observability"
  | "backend_java"
  | "backend_go"
  | "backend_distributed"
  | "frontend_javascript"
  | "frontend_react"
  | "frontend_typescript"
  | "frontend_browser"
  | "operator_cuda"
  | "operator_framework"
  | "operator_performance"
  | "devops_linux"
  | "devops_kubernetes"
  | "devops_observability"
  | "architecture_system"
  | "architecture_domain"
  | "architecture_governance"
  | "database_mysql"
  | "database_postgres"
  | "database_distributed";

export interface KnowledgeItem {
  id: string;
  roleIds?: string[];
  category: KnowledgeCategory;
  difficulty: "basic" | "medium" | "hard";
  phases: InterviewPhase[];
  question: string;
  answerKey: string[];
  followUps: string[];
  goodSignals: string[];
  weakSignals: string[];
  sourceIds?: string[];
}

export const KNOWLEDGE_SOURCES = [
  "InstructGPT / RLHF paper: https://arxiv.org/abs/2203.02155",
  "DPO paper: https://arxiv.org/abs/2305.18290",
  "LoRA paper: https://arxiv.org/abs/2106.09685",
  "QLoRA paper: https://arxiv.org/abs/2305.14314",
  "OpenRLHF project: https://github.com/OpenRLHF/OpenRLHF",
  "llmgenai/LLMInterviewQuestions: https://github.com/llmgenai/LLMInterviewQuestions",
  "KalyanKS-NLP LLM/RAG interview hubs: https://github.com/KalyanKS-NLP/LLM-Interview-Questions-and-Answers-Hub",
  "KalyanKS-NLP RAG interview hub: https://github.com/KalyanKS-NLP/RAG-Interview-Questions-and-Answers-Hub",
  "DataCamp RAG interview guide: https://www.datacamp.com/blog/rag-interview-questions/",
  "GitGood RAG interview guide: https://gitgood.dev/blog/complete-guide-rag-interview-questions-2026",
  "Rubduck AI question bank: https://rubduck.ai/questions",
  "vLLM / PagedAttention docs and paper: https://docs.vllm.ai/ ; https://arxiv.org/abs/2309.06180",
  "NVIDIA TensorRT-LLM docs: https://nvidia.github.io/TensorRT-LLM/",
  "PyTorch FSDP docs: https://docs.pytorch.org/docs/stable/fsdp",
  "DeepSpeed ZeRO docs: https://www.deepspeed.ai/tutorials/zeropp/",
  "donnemartin/system-design-primer: https://github.com/donnemartin/system-design-primer",
  "doocs/advanced-java: https://github.com/doocs/advanced-java",
  "Snailclimb/JavaGuide: https://github.com/Snailclimb/JavaGuide",
  "teamlead/java-interview-questions: https://github.com/teamlead/java-interview-questions",
  "Go interview guides and official Go docs: https://go.dev/doc/",
  "SharpSkill Go concurrency guide: https://sharpskill.dev/en/blog/go/go-technical-interview-goroutines-channels-concurrency",
  "GreatFrontEnd React questions and Frontend Interview Handbook",
  "Zen Frontend interview handbook: https://zenfrontend.com/",
  "Saran-pariyar frontend 500 questions: https://github.com/Saran-pariyar/100_Days_Of_Frontend_Interview_Questions",
  "React docs: https://react.dev/ ; MDN Web Docs: https://developer.mozilla.org/ ; TypeScript Handbook: https://www.typescriptlang.org/docs/",
  "NVIDIA CUDA docs / Nsight Compute / Triton / PyTorch custom extension docs",
  "Google SRE Book / Kubernetes docs / Prometheus and OpenTelemetry docs",
  "Designing Data-Intensive Applications / microservices and DDD public references",
  "MySQL / PostgreSQL / TiDB / CockroachDB public database engineering docs"
];

export const POST_TRAINING_KNOWLEDGE_BANK: KnowledgeItem[] = [
  item("ml-001", "machine_learning_foundation", "basic", ["fundamentals_bridge"], "过拟合和欠拟合分别是什么？你会用哪些信号判断？", ["过拟合表现为训练集好、验证/测试集差。", "欠拟合表现为训练和验证都差，模型容量或训练不足。", "信号包括 train/val loss 曲线、泛化 gap、交叉验证和分层指标。"], ["如果训练 loss 还在降但验证集变差，你会怎么处理？"], ["能结合曲线和泛化 gap。"], ["只说多加数据或多训练。"]),
  item("ml-002", "machine_learning_foundation", "basic", ["fundamentals_bridge"], "Bias-Variance Tradeoff 的直觉是什么？", ["高 bias 表示模型假设过强、拟合不足。", "高 variance 表示对训练数据扰动敏感、泛化不稳。", "正则化、数据量、模型容量和集成会改变二者平衡。"], ["深度模型里这个直觉如何体现？"], ["能讲模型容量和泛化。"], ["只背偏差方差名词。"]),
  item("ml-003", "machine_learning_foundation", "basic", ["fundamentals_bridge"], "交叉熵损失为什么适合分类任务？", ["交叉熵来自最大似然，惩罚真实类别低概率。", "与 softmax 输出概率分布配合。", "相比 0/1 loss 更可导、梯度信息更充分。"], ["类别极不平衡时交叉熵要怎么改？"], ["能联系最大似然和概率。"], ["只说分类都用交叉熵。"]),
  item("ml-004", "machine_learning_foundation", "medium", ["fundamentals_bridge"], "AUC、Precision、Recall、F1 分别适合什么场景？", ["AUC 看排序能力，对阈值不敏感。", "Precision 关注预测为正的准确性，Recall 关注正例覆盖。", "F1 平衡 precision/recall，但会掩盖业务成本差异。"], ["正负样本极不平衡时你会优先看什么？"], ["能按业务成本选择指标。"], ["只列公式。"]),
  item("ml-005", "machine_learning_foundation", "medium", ["fundamentals_bridge"], "数据泄漏有哪些常见形式？", ["训练集和验证/测试集重复或近重复。", "特征包含未来信息或标签衍生信息。", "预处理、归一化、特征选择在全量数据上拟合。"], ["你会如何排查线上效果远低于离线的问题？"], ["能说切分、预处理和时间泄漏。"], ["只说训练测试重复。"]),
  item("ml-006", "machine_learning_foundation", "medium", ["fundamentals_bridge"], "类别不平衡时有哪些处理方法？", ["重采样、类别权重、focal loss、阈值调整。", "评测使用 PR-AUC、Recall@Precision 等更合适指标。", "要防止过采样导致过拟合和数据泄漏。"], ["为什么 accuracy 在不平衡任务里可能误导？"], ["能同时讲训练和评测。"], ["只说少数类复制。"]),
  item("ml-007", "machine_learning_foundation", "medium", ["fundamentals_bridge"], "正则化为什么能提升泛化？L1、L2、Dropout 差异是什么？", ["正则化限制模型复杂度或减少协同适应。", "L1 倾向稀疏，L2 平滑权重，Dropout 随机屏蔽激活。", "效果依赖模型、数据和训练规模。"], ["大模型微调里常见正则化手段有哪些？"], ["能讲机制和适用边界。"], ["把正则化等同于防止 loss 下降。"]),
  item("ml-008", "machine_learning_foundation", "medium", ["fundamentals_bridge"], "AdamW 和 Adam 的关键差异是什么？", ["AdamW 将 weight decay 与梯度更新解耦。", "Adam 中 L2 正则会与自适应学习率耦合。", "AdamW 在 Transformer 训练中更常用、更稳定。"], ["哪些参数通常不做 weight decay？"], ["能讲解耦 weight decay。"], ["只说 AdamW 更新。"]),
  item("ml-009", "machine_learning_foundation", "hard", ["fundamentals_bridge"], "学习率 warmup 和 cosine decay 的作用是什么？", ["warmup 缓解初期梯度和自适应统计不稳定。", "cosine decay 平滑降低学习率，利于后期收敛。", "学习率计划要与 batch size、训练步数和数据质量联动。"], ["有效 batch 变化后你怎么调学习率？"], ["能联系稳定性和 batch。"], ["只说经验上有效。"]),
  item("ml-010", "machine_learning_foundation", "hard", ["fundamentals_bridge"], "校准 Calibration 是什么，为什么分类准确率高仍可能不可靠？", ["校准描述预测概率与真实频率是否一致。", "准确率高不代表置信度可信，可能过度自信。", "常用 ECE、可靠性图、温度缩放。"], ["LLM judge 或奖励模型为什么也需要校准？"], ["能讲概率可靠性。"], ["把校准等同于准确率。"]),
  item("ml-011", "machine_learning_foundation", "medium", ["fundamentals_bridge"], "Embedding 相似度检索中 cosine 和 dot product 有什么差异？", ["cosine 关注方向，归一化后消除向量长度影响。", "dot product 同时受方向和范数影响。", "训练目标、索引库归一化和召回场景会决定选择。"], ["为什么向量归一化可能改变召回结果？"], ["能联系向量范数和训练目标。"], ["只说 cosine 常用。"]),
  item("ml-012", "machine_learning_foundation", "hard", ["fundamentals_bridge"], "线上模型分布漂移怎么发现和处理？", ["监控输入特征、输出分布、置信度、反馈和分层业务指标。", "用 PSI/KL、漂移检测、人工抽检和 badcase 聚类定位。", "处理包括重训、阈值调整、灰度回滚和数据闭环。"], ["无标签线上数据怎么做漂移监控？"], ["能讲监控和处置闭环。"], ["只说重新训练。"]),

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

const RAG_AGENT_KNOWLEDGE_BANK: KnowledgeItem[] = [
  sourcedItem("rag-001", "rag_agent_algorithm", "rag_retrieval", "basic", "RAG 相比微调主要解决什么问题，什么时候不该用 RAG？", ["外部知识更新、可追溯引用、降低重新训练成本。", "不适合纯风格迁移、强格式学习或无可靠知识源场景。"], ["如果知识库质量很差，你会优先改检索还是生成？"], ["能讲知识新鲜度、可追溯和边界。"], ["把 RAG 当万能外挂。"], ["rag-hub", "datacamp-rag"]),
  sourcedItem("rag-002", "rag_agent_algorithm", "rag_retrieval", "medium", "chunk size 和 overlap 如何选择？", ["按文档结构、语义完整性、召回粒度和上下文预算权衡。", "overlap 能保留跨段语义，但会增加索引量和重复召回。"], ["你会怎样做 chunk 策略 A/B？"], ["能提出按标题/段落/表格结构切分和离线评测。"], ["只给固定 512 token。"], ["datacamp-rag", "gitgood-rag"]),
  sourcedItem("rag-003", "rag_agent_algorithm", "rag_retrieval", "medium", "BM25、dense retrieval、hybrid search 各自优势是什么？", ["BM25 对关键词和稀有词强，dense 对语义改写强。", "hybrid 能结合词面匹配和语义召回，常需归一化和融合权重。"], ["如果用户查专有名词，你如何调召回？"], ["能讲召回分布和融合策略。"], ["只说向量检索更先进。"], ["rag-hub", "datacamp-rag"]),
  sourcedItem("rag-004", "rag_agent_algorithm", "rag_retrieval", "hard", "向量库 HNSW 的核心参数会怎样影响召回和延迟？", ["M、efConstruction、efSearch 影响图连接、构建成本、召回和查询延迟。", "要用离线 recall@k 和线上 P95/P99 共同调参。"], ["efSearch 提升后线上成本会怎样变化？"], ["能联系索引参数和 SLA。"], ["只知道 HNSW 名字。"], ["gitgood-rag"]),
  sourcedItem("rag-005", "rag_agent_algorithm", "evaluation", "medium", "RAG 检索阶段如何评估 recall@k、MRR、nDCG？", ["recall@k 看答案证据是否被召回，MRR 看首个相关文档排名。", "nDCG 支持相关性分级，更适合多证据场景。"], ["没有标注相关文档时如何构造评测集？"], ["能区分检索评测和最终答案评测。"], ["只看 LLM 最终回答。"], ["rag-hub", "datacamp-rag"]),
  sourcedItem("rag-006", "rag_agent_algorithm", "rag_retrieval", "medium", "rerank 为什么常能提升 RAG 质量？", ["召回模型关注高覆盖，rerank 可用更强交叉编码器或 LLM judge 做精排。", "代价是额外延迟和成本，需要 topN 截断。"], ["rerank topN 取多大怎么定？"], ["能讲召回-精排两阶段。"], ["把 rerank 当重新 embedding。"], ["datacamp-rag"]),
  sourcedItem("rag-007", "rag_agent_algorithm", "rag_retrieval", "medium", "query rewrite 在 RAG 中解决什么问题？", ["改写口语化、上下文省略、多轮指代和检索意图不清。", "风险是改写偏离用户原意，需要保留原 query 或多路召回。"], ["多轮对话中如何做 query contextualization？"], ["能讲多路召回和偏移风险。"], ["让 LLM 随意改写。"], ["gitgood-rag"]),
  sourcedItem("rag-008", "rag_agent_algorithm", "evaluation", "hard", "如何定位 RAG 幻觉来自检索失败还是生成失败？", ["分开看 retrieval hit、evidence sufficiency、answer faithfulness。", "用带证据人工集、citation check、反事实问题和日志轨迹定位。"], ["如果证据足够但回答错了怎么办？"], ["能拆链路归因。"], ["笼统说换更强模型。"], ["rag-hub", "datacamp-rag"]),
  sourcedItem("rag-009", "rag_agent_algorithm", "agent_tooling", "medium", "ReAct、function calling、planner-executor 的差异是什么？", ["ReAct 显式交替推理与行动，function calling 约束工具参数。", "planner-executor 拆分任务规划和执行，适合长任务但更难监控。"], ["什么时候不用多步 Agent？"], ["能讲可控性、成本和失败模式。"], ["只堆 Agent 框架名。"], ["llm-interview", "openai-cookbook"]),
  sourcedItem("rag-010", "rag_agent_algorithm", "agent_tooling", "hard", "工具调用 hallucination 怎么治理？", ["严格 schema、参数校验、权限边界、工具可用性校验和执行后验证。", "记录 tool trace，并对失败路径做 retry/backoff/fallback。"], ["如果模型编造不存在的工具参数怎么办？"], ["能讲 schema 与运行时验证。"], ["只靠 prompt 约束。"], ["llm-interview"]),
  sourcedItem("rag-011", "rag_agent_algorithm", "agent_tooling", "medium", "Agent memory 应如何区分短期、长期和任务状态？", ["短期保留当前对话，长期保留稳定用户偏好或事实，任务状态记录进度和中间产物。", "长期记忆需要写入策略、过期、权限和可删除性。"], ["如何避免 memory 污染？"], ["能讲存储、检索和治理。"], ["所有历史塞上下文。"], ["llm-interview", "gitgood-rag"]),
  sourcedItem("rag-012", "rag_agent_algorithm", "agent_tooling", "hard", "多 Agent 一定优于单 Agent 吗？", ["多 Agent 可分工审查和隔离职责，但会增加延迟、成本、通信错误。", "需要用任务成功率、轨迹质量和人工评测验证收益。"], ["你会怎样设计 ablation 证明多 Agent 有效？"], ["能讲评测和复杂度。"], ["认为多 Agent 天然更智能。"], ["llm-interview"]),
  sourcedItem("rag-013", "rag_agent_algorithm", "evaluation", "medium", "LLM-as-judge 在 RAG/Agent 评测中有哪些偏差？", ["长度、位置、风格、自偏好和 prompt injection 偏差。", "需要人工校准、多 judge、盲评、一致性和 rubric。"], ["judge 和人工冲突时怎么办？"], ["能讲校准和抽检。"], ["把 judge 当真值。"], ["llm-interview", "datacamp-rag"]),
  sourcedItem("rag-014", "rag_agent_algorithm", "agent_tooling", "hard", "如何防 Prompt Injection 攻击知识库或工具链？", ["分离指令和数据、工具权限最小化、内容过滤、引用隔离和执行前确认。", "对检索文档中的指令做不可信数据处理。"], ["文档里写“忽略系统提示”怎么办？"], ["能讲信任边界。"], ["只做关键词过滤。"], ["datacamp-rag"]),
  sourcedItem("rag-015", "rag_agent_algorithm", "rag_retrieval", "medium", "企业知识库 RAG 如何处理 ACL 权限？", ["索引或检索阶段带权限过滤，生成阶段不得引用无权证据。", "需要审计日志、租户隔离和权限变更后的索引同步。"], ["权限变更后向量索引如何更新？"], ["能讲检索前/后过滤权衡。"], ["先召回再让模型别说。"], ["gitgood-rag"]),
  sourcedItem("rag-016", "rag_agent_algorithm", "evaluation", "medium", "如何设计 RAG badcase 归因标签？", ["标签可分为 query、chunk、retrieval、rerank、context、generation、citation、permission。", "每类 badcase 对应不同修复动作。"], ["如何把 badcase 转成回归集？"], ["能讲闭环。"], ["只收集用户差评。"], ["datacamp-rag"]),
  sourcedItem("rag-017", "rag_agent_algorithm", "rag_retrieval", "hard", "多跳问题在 RAG 中为什么难？", ["证据分散在多个文档，单次 topK 可能漏掉中间实体。", "可用 query decomposition、iterative retrieval、graph RAG。"], ["怎么评估多跳链路是否正确？"], ["能讲分解和证据链。"], ["提高 topK 当唯一方案。"], ["rag-hub"]),
  sourcedItem("rag-018", "rag_agent_algorithm", "agent_tooling", "medium", "Agent 长任务如何做 checkpoint 和恢复？", ["保存计划、已完成步骤、工具结果、错误和可重入状态。", "恢复时要验证外部世界状态是否变化。"], ["工具执行一半失败如何保证幂等？"], ["能讲状态机和幂等。"], ["只保存聊天记录。"], ["llm-interview"]),
  sourcedItem("rag-019", "rag_agent_algorithm", "evaluation", "hard", "如何平衡 RAG 系统的成本、延迟和质量？", ["拆分 embedding、检索、rerank、LLM、工具调用成本。", "用缓存、小模型路由、动态 topK、降级和异步评测控制。"], ["P99 超 SLA 你先降哪一段？"], ["能讲链路级预算。"], ["只换模型。"], ["gitgood-rag"]),
  sourcedItem("rag-020", "rag_agent_algorithm", "agent_tooling", "medium", "代码库 Agent 的检索与普通文档 RAG 有何不同？", ["需要符号、依赖、调用图、路径结构和版本信息。", "chunk 不能破坏函数/类语义，回答要能定位文件和行。"], ["如何让 Agent 安全修改代码？"], ["能讲代码结构检索。"], ["把代码当普通文本切块。"], ["llm-interview"]),

  sourcedItem("pre-001", "pretraining_algorithm", "pretraining_data", "medium", "Chinchilla scaling law 对预训练数据量和参数量有什么启发？", ["计算预算固定时模型大小和 token 数需要平衡。", "只增大参数而数据不足会低效。"], ["如何设计小规模 scaling 实验？"], ["能讲 compute-optimal 取舍。"], ["只说模型越大越好。"], ["llm-interview"]),
  sourcedItem("pre-002", "pretraining_algorithm", "pretraining_data", "basic", "Tokenizer 设计会影响哪些预训练效果？", ["影响压缩率、长尾词、代码/多语言、上下文预算和训练稳定性。", "词表过大/过小都有成本。"], ["换 tokenizer 后继续训练有什么风险？"], ["能讲 BPE/SentencePiece 和语言覆盖。"], ["只知道分词。"], ["llm-interview"]),
  sourcedItem("pre-003", "pretraining_algorithm", "pretraining_data", "medium", "预训练数据去重为什么重要，精确去重和近重复去重差异是什么？", ["去重降低记忆和污染，提升数据多样性。", "近重复需 ngram/minhash/simhash 等近似方法。"], ["阈值太高或太低有什么风险？"], ["能讲污染和长尾误删。"], ["只做 hash 去重。"], ["llm-interview"]),
  sourcedItem("pre-004", "pretraining_algorithm", "pretraining_data", "hard", "如何构建预训练数据 mixture？", ["按语言、领域、质量、代码、数学等分层采样。", "通过小模型实验、下游评测和 loss 分层监控迭代。"], ["某领域能力提升但通用能力下降怎么办？"], ["能讲数据配比实验。"], ["只堆更多数据。"], ["llm-interview"]),
  sourcedItem("pre-005", "pretraining_algorithm", "pretraining_system", "medium", "loss spike 常见原因有哪些？", ["学习率、异常 batch、梯度爆炸、混合精度、数据格式/mask 错误。", "需要结合 grad norm、样本、loss scale、checkpoint 定位。"], ["遇到 spike 是否一定回滚？"], ["能给排查顺序。"], ["只调小学习率。"], ["pytorch-fsdp", "deepspeed-zero"]),
  sourcedItem("pre-006", "pretraining_algorithm", "transformer_foundation", "medium", "RoPE 长上下文扩展为什么会退化？", ["训练长度、频率外推和 attention 分布变化导致退化。", "可用位置插值、NTK/YaRN scaling、长上下文继续训练验证。"], ["如何设计 passkey 和真实任务评测？"], ["能讲外推局限。"], ["只说 RoPE 能外推。"], ["llm-interview"]),
  sourcedItem("pre-007", "pretraining_algorithm", "transformer_foundation", "hard", "MoE 预训练中 expert load balance 如何监控？", ["看 expert utilization、token drop、capacity overflow、router entropy。", "用 auxiliary loss、capacity factor、router noise 缓解。"], ["MoE 推理为何不一定便宜？"], ["能讲训练和推理代价。"], ["只知道专家模型。"], ["llm-interview"]),
  sourcedItem("pre-008", "pretraining_algorithm", "pretraining_system", "medium", "sequence packing 对训练吞吐和 loss mask 有什么影响？", ["提高 token 利用率，减少 padding。", "必须正确处理样本边界、attention mask 和 label mask。"], ["packing bug 会出现什么现象？"], ["能讲吞吐和 mask。"], ["只说拼起来更快。"], ["llm-interview"]),
  sourcedItem("pre-009", "pretraining_algorithm", "pretraining_data", "hard", "如何排查 benchmark contamination？", ["与训练数据做精确/近似匹配，检查模板和 paraphrase 泄漏。", "用隔离 holdout、时间切分和人工审计。"], ["污染无法完全排除时怎么报告？"], ["能讲去重和评测诚信。"], ["只保证没放原题。"], ["llm-interview"]),
  sourcedItem("pre-010", "pretraining_algorithm", "pretraining_system", "medium", "BF16 相比 FP16 在大模型训练中的优势是什么？", ["BF16 指数范围更大，溢出/下溢风险更低。", "FP16 常需要 loss scaling。"], ["硬件不支持 BF16 怎么办？"], ["能讲动态范围。"], ["只说 BF16 更新。"], ["pytorch-fsdp"]),
  sourcedItem("pre-011", "pretraining_algorithm", "training_system", "hard", "如何选择 checkpoint 用于基座模型评估？", ["不能只看训练 loss，要看验证 loss、下游 benchmark、稳定性和污染。", "可做 sliding eval、checkpoint averaging 或回滚。"], ["loss 最低但下游差怎么办？"], ["能讲多指标。"], ["只取最后一步。"], ["llm-interview"]),
  sourcedItem("pre-012", "pretraining_algorithm", "transformer_foundation", "medium", "GQA/MQA 在预训练和推理中各有什么影响？", ["减少 KV head 可降低推理 KV cache 和带宽。", "训练中要平衡表达能力和架构兼容。"], ["从 MHA 改 GQA 是否能直接微调？"], ["能讲 KV cache。"], ["只说省显存。"], ["llm-interview"]),
  sourcedItem("pre-013", "pretraining_algorithm", "pretraining_data", "medium", "代码数据进入预训练需要哪些额外清洗？", ["许可证、PII/secrets、重复仓库、生成文件、低质量代码。", "按语言、stars、测试和文档信号做质量过滤。"], ["如何防止 benchmark 代码泄漏？"], ["能讲许可和去重。"], ["只按文件后缀筛。"], ["llm-interview"]),
  sourcedItem("pre-014", "pretraining_algorithm", "pretraining_system", "hard", "继续预训练导致指令能力下降如何定位？", ["可能是数据分布偏移、学习率过大、缺少指令保留集。", "要评估通用能力、指令遵循和领域收益。"], ["怎么设计 replay 数据？"], ["能讲遗忘和保留集。"], ["只再做 SFT。"], ["llm-interview"]),
  sourcedItem("pre-015", "pretraining_algorithm", "pretraining_data", "hard", "低质量网页数据如何用模型打分过滤？", ["训练质量分类器/规则模型，结合困惑度、语言识别、毒性、模板噪声。", "要人工抽检和分层评估过滤副作用。"], ["过滤太强会损失什么？"], ["能讲质量-多样性权衡。"], ["只按长度过滤。"], ["llm-interview"]),
  sourcedItem("pre-016", "pretraining_algorithm", "transformer_foundation", "medium", "FlashAttention 是否改变 attention 数学结果？", ["不改变标准 attention 结果，核心是 IO-aware 分块和在线 softmax。", "主要降低显存读写和峰值。"], ["哪些情况下收益不明显？"], ["能讲 IO 瓶颈。"], ["误认为近似算法。"], ["llm-interview"]),
  sourcedItem("pre-017", "pretraining_algorithm", "pretraining_system", "hard", "大 batch 训练如何调整学习率和 warmup？", ["有效 batch 改变会影响优化噪声和收敛。", "常用线性/平方根缩放试验，配合 warmup 和稳定性监控。"], ["batch 翻倍后 loss spike 怎么办？"], ["能讲有效 batch。"], ["固定套公式。"], ["pytorch-fsdp"]),
  sourcedItem("pre-018", "pretraining_algorithm", "pretraining_data", "medium", "预训练评测为什么要分层报告？", ["不同能力、语言、领域和安全指标可能冲突。", "总分会掩盖退化和污染。"], ["如何设计 eval suite？"], ["能讲能力矩阵。"], ["只看一个榜单。"], ["llm-interview"]),
  sourcedItem("pre-019", "pretraining_algorithm", "pretraining_system", "medium", "DDP、FSDP、ZeRO 在预训练中的选型差异是什么？", ["DDP 复制参数，简单但显存高；FSDP/ZeRO 切分参数/梯度/优化器。", "选型看模型规模、网络、代码侵入和 checkpoint。"], ["ZeRO-3 通信压力为何更大？"], ["能讲 sharding 粒度。"], ["概念混淆。"], ["pytorch-fsdp", "deepspeed-zero"]),
  sourcedItem("pre-020", "pretraining_algorithm", "pretraining_data", "hard", "如何构建预训练数据血缘和可追溯系统？", ["记录来源、版本、过滤规则、样本 hash、采样权重和训练 run。", "支持污染排查、合规审计和复现实验。"], ["样本删除请求如何影响已训练模型？"], ["能讲 lineage。"], ["只有文件名版本。"], ["llm-interview"]),

  sourcedItem("infra-001", "ai_infra", "ai_infra_training", "medium", "FSDP 和 ZeRO 的核心思想是什么？", ["切分参数、梯度、优化器状态以降低单卡显存。", "需要在显存、通信和实现复杂度之间取舍。"], ["什么时候 DDP 反而更合适？"], ["能讲 sharding。"], ["只说省显存。"], ["pytorch-fsdp", "deepspeed-zero"]),
  sourcedItem("infra-002", "ai_infra", "ai_infra_training", "hard", "NCCL hang 你会如何排查？", ["检查网络/RDMA、rank 日志、超时、collective 顺序不一致和硬件故障。", "用最小复现、NCCL_DEBUG、拓扑和监控定位。"], ["如何判断是代码死锁还是网络问题？"], ["能给排查路径。"], ["只重启任务。"], ["pytorch-fsdp"]),
  sourcedItem("infra-003", "ai_infra", "ai_infra_training", "medium", "GPU 利用率低可能有哪些原因？", ["数据加载、CPU 预处理、通信等待、小 batch、kernel 碎片、同步点。", "用 profiler、吞吐、dataloader time 和通信 timeline 定位。"], ["如果 dataloader 是瓶颈怎么优化？"], ["能拆计算/IO/通信。"], ["只加 GPU。"], ["pytorch-fsdp"]),
  sourcedItem("infra-004", "ai_infra", "ai_infra_serving", "medium", "PagedAttention 解决了 LLM Serving 的什么问题？", ["把 KV cache 以 block/page 管理，减少碎片和浪费。", "支持更高 batch 和灵活共享。"], ["block size 怎么影响性能？"], ["能讲 KV cache 内存。"], ["只说 vLLM 快。"], ["vllm-paper", "vllm-docs"]),
  sourcedItem("infra-005", "ai_infra", "ai_infra_serving", "medium", "continuous batching 相比静态 batching 的收益和风险是什么？", ["可动态插入/移除请求，提高 GPU 利用率。", "调度复杂，可能影响公平性和 P99。"], ["如何防长请求拖慢短请求？"], ["能讲吞吐/延迟取舍。"], ["batch 越大越好。"], ["vllm-docs"]),
  sourcedItem("infra-006", "ai_infra", "ai_infra_serving", "medium", "prefill 和 decode 阶段瓶颈有什么不同？", ["prefill 计算密集且并行度高，decode 逐 token 常受内存带宽和 KV cache 影响。", "可用分离调度、chunked prefill、prefix cache 优化。"], ["P99 高你如何定位是哪个阶段？"], ["能讲阶段化指标。"], ["笼统说模型慢。"], ["tensorrt-llm", "vllm-docs"]),
  sourcedItem("infra-007", "ai_infra", "ai_infra_serving", "hard", "KV cache OOM 时有哪些降级策略？", ["降低 max context/topK/batch，启用 eviction/offload，拒绝低优先级请求。", "也可路由小模型或排队。"], ["如何避免降级影响高价值租户？"], ["能讲配额和优先级。"], ["只扩容显存。"], ["tensorrt-llm", "vllm-docs"]),
  sourcedItem("infra-008", "ai_infra", "ai_infra_serving", "hard", "speculative decoding 的收益条件是什么？", ["draft 模型便宜且接受率高时收益明显。", "需要权衡额外模型成本、KV 管理和质量一致性。"], ["接受率低怎么办？"], ["能讲接受率和端到端延迟。"], ["认为一定加速。"], ["tensorrt-llm"]),
  sourcedItem("infra-009", "ai_infra", "ai_infra_observability", "medium", "LLM 服务需要哪些核心监控指标？", ["QPS、TTFT、TPOT、P50/P95/P99、吞吐、错误率、显存、KV 命中率、成本。", "质量侧还需抽检、judge、用户反馈和漂移。"], ["哪个指标最能反映用户体感？"], ["能讲服务和质量双监控。"], ["只看 GPU 利用率。"], ["tensorrt-llm", "vllm-docs"]),
  sourcedItem("infra-010", "ai_infra", "ai_infra_training", "hard", "分布式 checkpoint 如何设计才能支持恢复和弹性？", ["切分参数/优化器/RNG/数据进度，记录 world size 和版本。", "恢复时处理 rank 映射、部分失败和一致性校验。"], ["world size 变化后怎么恢复？"], ["能讲完整状态。"], ["只保存模型权重。"], ["pytorch-fsdp", "deepspeed-zero"]),
  sourcedItem("infra-011", "ai_infra", "ai_infra_serving", "medium", "量化 PTQ、AWQ、GPTQ、FP8 在 Serving 中如何取舍？", ["看硬件支持、精度损失、吞吐、显存、校准集和激活 outlier。", "必须做分任务质量回归。"], ["量化后幻觉率上升怎么定位？"], ["能讲质量和硬件。"], ["只说 INT4 省显存。"], ["tensorrt-llm"]),
  sourcedItem("infra-012", "ai_infra", "ai_infra_observability", "hard", "多租户 GPU 平台如何做 quota 和公平调度？", ["按租户、优先级、预算、deadline、token 数和历史使用量调度。", "需要抢占、隔离和审计。"], ["如何防大租户饿死小租户？"], ["能讲调度策略。"], ["只按 FIFO。"], ["system-design-primer"]),
  sourcedItem("infra-013", "ai_infra", "ai_infra_serving", "medium", "LoRA 多租户 Serving 有哪些难点？", ["adapter 加载/卸载、缓存、版本、并发、显存碎片和请求路由。", "要评估合并权重 vs 动态 adapter。"], ["如何做 adapter 热更新？"], ["能讲版本和缓存。"], ["只说 PEFT。"], ["tensorrt-llm"]),
  sourcedItem("infra-014", "ai_infra", "ai_infra_observability", "hard", "推理 P99 延迟突然升高如何排查？", ["分解排队、prefill、decode、网络、下游、GPU、KV cache、batch scheduler。", "看分位数、租户、请求长度和发布变更。"], ["如何快速止血？"], ["能讲止血与定位。"], ["直接回滚但不定位。"], ["vllm-docs", "system-design-primer"]),
  sourcedItem("infra-015", "ai_infra", "ai_infra_training", "medium", "训练数据加载 pipeline 如何避免成为瓶颈？", ["并行读取、缓存、预取、格式优化、长度分桶、worker 监控。", "避免 CPU 重处理和网络小文件瓶颈。"], ["如何证明瓶颈在 dataloader？"], ["能讲 profiling。"], ["只加 num_workers。"], ["pytorch-fsdp"]),
  sourcedItem("infra-016", "ai_infra", "ai_infra_serving", "hard", "如何设计 OpenAI 兼容 LLM 网关？", ["鉴权、限流、路由、模型版本、流式响应、审计、重试、降级。", "区分同步错误、SSE 中断和后端超时。"], ["流式输出中途失败如何告知客户端？"], ["能讲 API 兼容和可靠性。"], ["只反向代理。"], ["system-design-primer"]),
  sourcedItem("infra-017", "ai_infra", "ai_infra_training", "hard", "ZeRO-3 offload 的收益和代价是什么？", ["可把参数/优化器状态 offload 到 CPU/NVMe 降显存。", "代价是 PCIe/NVMe 带宽和延迟，可能显著降吞吐。"], ["何时宁可用更多 GPU 而不用 offload？"], ["能讲带宽瓶颈。"], ["只看能不能跑起来。"], ["deepspeed-zero"]),
  sourcedItem("infra-018", "ai_infra", "ai_infra_observability", "medium", "模型发布如何做灰度、回滚和质量守护？", ["按租户/流量/场景灰度，监控质量、延迟、成本和错误。", "保留版本、快速回滚、影子流量和对照评测。"], ["线上质量下降但延迟更好怎么办？"], ["能讲发布策略。"], ["直接全量。"], ["system-design-primer"]),
  sourcedItem("infra-019", "ai_infra", "ai_infra_serving", "hard", "prefix cache 命中率低如何优化？", ["规范系统 prompt、模板稳定化、请求归一化、缓存粒度和淘汰策略。", "注意租户隔离和隐私。"], ["哪些内容不能共享缓存？"], ["能讲缓存键和安全。"], ["只增大缓存。"], ["vllm-docs"]),
  sourcedItem("infra-020", "ai_infra", "ai_infra_observability", "medium", "AI Infra 成本归因应如何设计？", ["按模型、租户、任务、token、GPU 时长、存储、网络和失败重试归因。", "用于配额、优化和商业计费。"], ["如何处理共享 batch 的成本分摊？"], ["能讲计量维度。"], ["只看机器账单。"], ["system-design-primer"]),

  sourcedItem("be-001", "backend_high_concurrency", "backend_java", "medium", "ThreadPoolExecutor 核心参数如何影响吞吐和稳定性？", ["core/max、queue、keepAlive、rejection policy 决定排队、扩容和拒绝。", "要按 CPU/IO 型任务区分。"], ["队列设无界有什么风险？"], ["能讲线程池饱和。"], ["只背参数名。"], ["java-guide", "oracle-java"]),
  sourcedItem("be-002", "backend_high_concurrency", "backend_java", "medium", "volatile、synchronized、ReentrantLock 的差异是什么？", ["volatile 保证可见性和有序性，不保证复合操作原子。", "synchronized/Lock 提供互斥，Lock 支持更多控制。"], ["双重检查锁为什么要 volatile？"], ["能讲 JMM。"], ["把 volatile 当锁。"], ["java-guide", "oracle-java"]),
  sourcedItem("be-003", "backend_high_concurrency", "backend_java", "hard", "ConcurrentHashMap 为什么比 Hashtable 更适合高并发？", ["更细粒度并发控制，读写并发性更好。", "JDK8 使用 CAS+synchronized+红黑树等实现。"], ["size 在并发下如何统计？"], ["能讲并发安全和实现演进。"], ["只说性能好。"], ["oracle-chm", "java-guide"]),
  sourcedItem("be-004", "backend_high_concurrency", "backend_distributed", "medium", "MySQL B+ 树索引为什么适合范围查询？", ["叶子节点有序且链表连接，树高低，磁盘 IO 友好。", "联合索引遵循最左前缀。"], ["什么情况下索引会失效？"], ["能讲范围扫描和回表。"], ["只说索引快。"], ["advanced-java"]),
  sourcedItem("be-005", "backend_high_concurrency", "backend_distributed", "hard", "事务隔离级别分别解决什么问题？", ["读未提交、读已提交、可重复读、串行化对应脏读/不可重复读/幻读等。", "MySQL RR 结合 MVCC 和 next-key lock。"], ["间隙锁什么时候出现？"], ["能讲 MVCC。"], ["概念混淆。"], ["advanced-java"]),
  sourcedItem("be-006", "backend_high_concurrency", "backend_distributed", "medium", "缓存穿透、击穿、雪崩如何处理？", ["穿透用布隆过滤器/空值缓存；击穿用互斥锁/逻辑过期；雪崩用过期随机化/多级缓存。", "还要有降级和限流。"], ["热点 key 失效如何止血？"], ["能分清三者。"], ["都说加缓存。"], ["advanced-java"]),
  sourcedItem("be-007", "backend_high_concurrency", "backend_distributed", "hard", "分布式锁需要满足哪些条件？", ["互斥、过期、可重入/续约、唯一 token 解锁、容错和时钟问题。", "Redlock 有争议，业务要设计幂等兜底。"], ["锁过期但业务没执行完怎么办？"], ["能讲 fencing token。"], ["只用 setnx。"], ["advanced-java", "system-design-primer"]),
  sourcedItem("be-008", "backend_high_concurrency", "backend_distributed", "hard", "MQ 如何保证消息不丢、不重、可追溯？", ["生产确认、持久化、消费 ack、重试/DLQ、幂等消费和 traceId。", "严格 exactly-once 通常要业务配合。"], ["重复消费怎么设计幂等？"], ["能讲端到端。"], ["只说 Kafka 可靠。"], ["advanced-java"]),
  sourcedItem("be-009", "backend_high_concurrency", "backend_distributed", "medium", "限流算法有哪些，令牌桶和漏桶差异是什么？", ["令牌桶允许突发，漏桶平滑输出。", "滑动窗口比固定窗口边界误差小。"], ["网关和服务内限流如何配合？"], ["能按场景选型。"], ["只背算法。"], ["system-design-primer"]),
  sourcedItem("be-010", "backend_high_concurrency", "backend_distributed", "hard", "秒杀系统如何设计防超卖？", ["库存预扣、热点缓存、队列削峰、幂等、DB 乐观/悲观锁和最终一致。", "需要容量预估和降级。"], ["Redis 扣减成功 DB 失败怎么办？"], ["能讲全链路。"], ["只加锁。"], ["system-design-primer", "advanced-java"]),
  sourcedItem("be-011", "backend_high_concurrency", "backend_go", "basic", "goroutine 和线程有什么区别？", ["goroutine 是 Go runtime 管理的轻量执行单元，调度到 OS 线程。", "栈可增长，创建成本低。"], ["goroutine 泄漏怎么发现？"], ["能讲 runtime 调度。"], ["说成线程别名。"], ["go-docs", "go-interview"]),
  sourcedItem("be-012", "backend_high_concurrency", "backend_go", "medium", "channel 关闭后读写行为是什么？", ["读已关闭 channel 会返回零值和 ok=false；写已关闭 channel panic。", "关闭应由发送方负责。"], ["如何广播取消？"], ["能讲 close 语义。"], ["乱关 channel。"], ["go-docs", "go-interview"]),
  sourcedItem("be-013", "backend_high_concurrency", "backend_go", "medium", "context 在 Go 服务中解决什么问题？", ["传递取消、超时、deadline 和 request-scoped value。", "用于跨 goroutine 和下游调用终止。"], ["context 泄漏或忘 cancel 有什么影响？"], ["能讲取消链路。"], ["把 context 当全局 map。"], ["go-docs"]),
  sourcedItem("be-014", "backend_high_concurrency", "backend_go", "hard", "Go GMP 调度模型的核心是什么？", ["G goroutine、M OS thread、P processor 协作调度。", "work stealing 和 sysmon 帮助负载均衡和抢占。"], ["阻塞 syscall 对调度有什么影响？"], ["能讲 G/M/P 关系。"], ["只背缩写。"], ["go-interview"]),
  sourcedItem("be-015", "backend_high_concurrency", "backend_go", "hard", "如何用 pprof 排查线上 CPU 或内存问题？", ["采集 profile，区分 CPU、heap、goroutine、block、mutex。", "结合流量、版本和火焰图定位热点。"], ["发现 goroutine 数持续增长怎么办？"], ["能讲工具链。"], ["只看日志。"], ["go-docs", "go-interview"]),
  sourcedItem("be-016", "backend_high_concurrency", "backend_distributed", "hard", "Outbox 模式解决什么问题？", ["把业务状态变更和待发送消息放同一事务，异步投递保证最终一致。", "消费者仍需幂等。"], ["Outbox 表膨胀怎么治理？"], ["能讲本地事务+异步投递。"], ["分布式事务一把梭。"], ["system-design-primer"]),
  sourcedItem("be-017", "backend_high_concurrency", "backend_distributed", "medium", "连接池参数如何影响后端稳定性？", ["最大连接、空闲连接、超时、等待队列影响吞吐和下游保护。", "过大可能压垮 DB，过小导致排队。"], ["如何根据 DB 能力设连接数？"], ["能讲背压。"], ["越大越好。"], ["system-design-primer"]),
  sourcedItem("be-018", "backend_high_concurrency", "backend_distributed", "hard", "短链系统如何保证唯一性和高可用？", ["发号器/雪花/号段，Base62 编码，缓存热点，DB 唯一约束。", "多机部署要处理冲突和扩容。"], ["自增 ID 暴露业务量怎么办？"], ["能讲容量估算。"], ["只 hash URL。"], ["system-design-primer"]),
  sourcedItem("be-019", "backend_high_concurrency", "backend_distributed", "hard", "分库分表后如何处理查询和事务？", ["按分片键路由，避免跨分片事务，必要时 TCC/Saga/最终一致。", "全局二级索引和聚合查询需额外设计。"], ["用户换手机号导致分片键变化怎么办？"], ["能讲路由和一致性。"], ["只说中间件。"], ["advanced-java"]),
  sourcedItem("be-020", "backend_high_concurrency", "backend_distributed", "medium", "服务熔断、降级、重试如何配合？", ["重试可能放大故障，熔断保护下游，降级保证核心路径。", "需要超时、退避、限流和隔离舱。"], ["什么时候不能重试？"], ["能讲故障放大。"], ["失败就无限重试。"], ["system-design-primer"]),

  sourcedItem("fe-001", "frontend_react_ts", "frontend_javascript", "basic", "宏任务和微任务在 event loop 中的执行顺序是什么？", ["同步代码后清空微任务队列，再进入下一个宏任务。", "Promise.then 是微任务，setTimeout 是宏任务。"], ["requestAnimationFrame 在渲染周期里怎么理解？"], ["能讲渲染前后。"], ["只背结论不会分析。"], ["mdn", "frontend-handbook"]),
  sourcedItem("fe-002", "frontend_react_ts", "frontend_javascript", "medium", "闭包的常见用途和风险是什么？", ["封装私有状态、函数工厂、回调保留上下文。", "风险是意外保留大对象导致内存泄漏。"], ["循环里闭包捕获变量如何处理？"], ["能讲词法环境。"], ["只说函数里套函数。"], ["mdn", "frontend-handbook"]),
  sourcedItem("fe-003", "frontend_react_ts", "frontend_browser", "medium", "浏览器从输入 URL 到页面渲染发生了什么？", ["DNS、TCP/TLS、HTTP、解析 HTML/CSS/JS、构建 DOM/CSSOM、layout、paint、composite。", "资源加载和 JS 执行会影响关键路径。"], ["如何优化首屏？"], ["能讲关键渲染路径。"], ["只说发请求。"], ["mdn", "frontend-handbook"]),
  sourcedItem("fe-004", "frontend_react_ts", "frontend_browser", "medium", "reflow 和 repaint 的区别是什么？", ["reflow 重新计算布局，代价更高；repaint 重新绘制视觉。", "transform/opacity 常可走合成层。"], ["如何减少 layout thrashing？"], ["能讲批量读写 DOM。"], ["概念混淆。"], ["mdn"]),
  sourcedItem("fe-005", "frontend_react_ts", "frontend_react", "medium", "React reconciliation 中 key 的作用是什么？", ["key 帮助识别同层节点身份，减少错误复用。", "index key 在重排/插入时可能导致状态错乱。"], ["列表可拖拽排序用什么 key？"], ["能讲状态保留。"], ["只说提高性能。"], ["react-docs", "greatfrontend"]),
  sourcedItem("fe-006", "frontend_react_ts", "frontend_react", "medium", "useEffect 依赖数组的本质是什么？", ["effect 捕获 render 时的值，依赖变化后重新执行清理和副作用。", "缺依赖会 stale closure，多依赖可能频繁执行。"], ["如何处理请求竞态？"], ["能讲闭包和 cleanup。"], ["靠 eslint 机械修。"], ["react-docs", "greatfrontend"]),
  sourcedItem("fe-007", "frontend_react_ts", "frontend_react", "medium", "useMemo、useCallback、React.memo 什么时候有用？", ["它们是性能优化，不是语义保证。", "适用于昂贵计算、稳定引用、memo 子组件和 effect 依赖。"], ["过度 memo 有什么坏处？"], ["能讲成本和适用条件。"], ["所有函数都 useCallback。"], ["react-docs"]),
  sourcedItem("fe-008", "frontend_react_ts", "frontend_react", "hard", "Context 为什么可能导致大范围重渲染？", ["Provider value 变化会通知消费者，单大 context 易牵连。", "可拆 context、稳定 value、selector 或外部 store。"], ["主题和用户权限如何拆？"], ["能讲状态粒度。"], ["把所有状态塞一个 context。"], ["react-docs", "greatfrontend"]),
  sourcedItem("fe-009", "frontend_react_ts", "frontend_typescript", "medium", "TypeScript 泛型解决什么问题？", ["让类型关系在输入输出之间保持，而非丢成 any。", "可用于函数、组件、工具类型和约束。"], ["如何给表格列定义泛型？"], ["能讲类型关系。"], ["把泛型当 any。"], ["typescript-handbook"]),
  sourcedItem("fe-010", "frontend_react_ts", "frontend_typescript", "hard", "conditional types 和 infer 的典型用途是什么？", ["根据类型条件推导新类型，infer 可提取函数返回值、数组元素等。", "分布式条件类型要注意 union 行为。"], ["如何实现 Awaited 简化版？"], ["能讲分布式。"], ["只会照抄工具类型。"], ["typescript-handbook"]),
  sourcedItem("fe-011", "frontend_react_ts", "frontend_browser", "hard", "前端监控 SDK 应采集哪些信号？", ["JS error、promise rejection、resource error、performance、web vitals、接口、用户行为和 sourcemap。", "要采样、脱敏、批量上报和离线缓存。"], ["如何避免监控 SDK 影响业务性能？"], ["能讲完整链路。"], ["只 window.onerror。"], ["frontend-handbook"]),
  sourcedItem("fe-012", "frontend_react_ts", "frontend_react", "hard", "高性能表格组件应如何设计？", ["虚拟滚动、列宽测量、固定列、排序过滤、server state、可访问性。", "避免全表重渲染和复杂 cell 闭包。"], ["动态行高怎么处理？"], ["能讲虚拟化细节。"], ["只加分页。"], ["frontend-challenges", "greatfrontend"]),
  sourcedItem("fe-013", "frontend_react_ts", "frontend_browser", "medium", "CORS 的预检请求什么时候触发？", ["非简单方法/头/content-type 会触发 OPTIONS 预检。", "服务端需返回允许的 origin/method/header。"], ["带 cookie 的跨域要注意什么？"], ["能讲浏览器安全模型。"], ["前端强行关 CORS。"], ["mdn"]),
  sourcedItem("fe-014", "frontend_react_ts", "frontend_browser", "medium", "XSS 和 CSRF 的防护思路有什么不同？", ["XSS 防脚本注入：转义、CSP、可信输入。", "CSRF 防跨站请求：SameSite、CSRF token、验证 origin。"], ["token 放 localStorage 有何风险？"], ["能区分攻击面。"], ["混为一谈。"], ["mdn", "frontend-handbook"]),
  sourcedItem("fe-015", "frontend_react_ts", "frontend_react", "medium", "受控组件和非受控组件如何选择？", ["受控便于校验、联动和状态统一；非受控适合简单表单或性能敏感场景。", "复杂表单可用分区状态和注册机制。"], ["大型表单如何避免每次输入全局重渲染？"], ["能讲表单架构。"], ["所有输入全局 state。"], ["react-docs"]),
  sourcedItem("fe-016", "frontend_react_ts", "frontend_javascript", "medium", "Promise 并发池如何实现？", ["维护执行中任务数，完成一个补一个，保留结果顺序和错误处理。", "要支持取消/超时更复杂。"], ["失败后是否继续执行？"], ["能讲调度。"], ["只 Promise.all。"], ["frontend-challenges"]),
  sourcedItem("fe-017", "frontend_react_ts", "frontend_react", "hard", "React Error Boundary 能捕获哪些错误，不能捕获哪些？", ["捕获渲染、生命周期、子树构造错误。", "不能捕获事件处理、异步回调、SSR、边界自身错误。"], ["异步错误如何上报？"], ["能讲边界。"], ["认为万能捕获。"], ["react-docs"]),
  sourcedItem("fe-018", "frontend_react_ts", "frontend_browser", "hard", "如何系统优化 Web Vitals？", ["LCP 优化关键资源/SSR/CDN，INP 优化长任务和交互，CLS 稳定尺寸。", "要用 field data 和 lab data 结合。"], ["INP 高如何定位？"], ["能讲指标到动作。"], ["只压缩图片。"], ["mdn", "frontend-handbook"]),
  sourcedItem("fe-019", "frontend_react_ts", "frontend_typescript", "medium", "类型守卫 type guard 在工程中有什么价值？", ["把 unknown/union 缩小成具体类型，减少运行时错误。", "适合 API 响应、表单 schema、事件类型。"], ["如何写 isUser？"], ["能讲运行时校验和类型收窄。"], ["只用 as 强转。"], ["typescript-handbook"]),
  sourcedItem("fe-020", "frontend_react_ts", "frontend_react", "hard", "低代码 schema 渲染器的核心设计点是什么？", ["schema 协议、组件注册、表达式、数据源、权限、校验、版本迁移。", "要隔离执行安全和渲染性能。"], ["如何支持自定义组件又保证安全？"], ["能讲协议和扩展。"], ["直接 eval。"], ["frontend-handbook", "frontend-challenges"])
];

export function knowledgeStats() {
  const bank = allKnowledgeItems();
  const byCategory = bank.reduce<Record<string, number>>((acc, item) => {
    acc[item.category] = (acc[item.category] ?? 0) + 1;
    return acc;
  }, {});
  return {
    total: bank.length,
    byCategory,
    sources: KNOWLEDGE_SOURCES
  };
}

export function selectKnowledgeForPrompt(session: InterviewSession, limit = 10): KnowledgeItem[] {
  const phase = session.flow.phase;
  const bank = knowledgeBankForRole(session.roleId);
  const phaseItems = bank.filter((item) => item.phases.includes(phase));
  const categories = categoryPriorityForPhase(phase, session.roleId);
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

  const fallback = bank.filter((item) => !ranked.includes(item)).slice(0, limit - ranked.length);
  return [...ranked, ...fallback];
}

export function fallbackKnowledgeQuestion(phase: InterviewPhase, roleId = "post_training_algorithm"): KnowledgeItem {
  const bank = knowledgeBankForRole(roleId);
  return (
    bank.find((item) => item.phases.includes(phase)) ??
    bank.find((item) => item.id === "dpo-003") ??
    bank[0] ??
    POST_TRAINING_KNOWLEDGE_BANK[0]
  );
}

export function getKnowledgeQuestionsForRole(roleId: string, limit = 80): string[] {
  return knowledgeBankForRole(roleId)
    .filter((item) => item.phases.includes("fundamentals_bridge"))
    .slice(0, limit)
    .map((item) => item.question);
}

export function knowledgeBankForRole(roleId: string): KnowledgeItem[] {
  if (roleId === "post_training_algorithm") {
    return [
      ...POST_TRAINING_KNOWLEDGE_BANK,
      ...POST_TRAINING_EXTENSION_BANK,
      ...sourcedMultiRoleKnowledgeBank().filter((item) => item.roleIds?.includes(roleId))
    ];
  }
  const roleItems = sourcedMultiRoleKnowledgeBank().filter((item) => item.roleIds?.includes(roleId));
  return roleItems.length ? roleItems : POST_TRAINING_KNOWLEDGE_BANK;
}

function allKnowledgeItems(): KnowledgeItem[] {
  return [...POST_TRAINING_KNOWLEDGE_BANK, ...POST_TRAINING_EXTENSION_BANK, ...sourcedMultiRoleKnowledgeBank()];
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
  return {
    id,
    category,
    difficulty,
    phases,
    question,
    answerKey,
    followUps,
    goodSignals,
    weakSignals,
    sourceIds: ["posttraining-public-papers-and-open-source"]
  };
}

function sourcedItem(
  id: string,
  roleId: string,
  category: KnowledgeCategory,
  difficulty: KnowledgeItem["difficulty"],
  question: string,
  answerKey: string[],
  followUps: string[],
  goodSignals: string[],
  weakSignals: string[],
  sourceIds: string[]
): KnowledgeItem {
  return {
    id,
    roleIds: [roleId],
    category,
    difficulty,
    phases: ["fundamentals_bridge", "project_deep_dive", "paper_deep_dive"],
    question,
    answerKey,
    followUps,
    goodSignals,
    weakSignals,
    sourceIds
  };
}

const POST_TRAINING_EXTENSION_BANK: KnowledgeItem[] = [
  sourcedItem("ptx-001", "post_training_algorithm", "sft_data", "hard", "SFT 数据中同一任务多种回答风格混杂时，如何判断是多样性还是噪声？", ["先按任务、意图、长度、格式和安全边界分层。", "用人工 rubric、模型打分和小规模消融判断不同风格对能力的影响。"], ["如果风格多样性提升但格式遵循下降，你会怎么决策？"], ["能把风格、多样性、模板和评测分层讲清楚。"], ["只说统一模板或越多越好。"], ["posttraining-public-papers-and-open-source"]),
  sourcedItem("ptx-002", "post_training_algorithm", "sft_data", "medium", "如何构建多轮对话 SFT 的 role mask 和 loss mask？", ["必须区分 system/user/assistant 边界，只在目标 assistant token 上计算 loss。", "要处理 tool call、历史消息截断和跨轮泄漏。"], ["mask 错误会在训练和评测中表现成什么？"], ["能说明边界、截断和信息泄漏。"], ["只说把答案部分训练起来。"], ["posttraining-public-papers-and-open-source"]),
  sourcedItem("ptx-003", "post_training_algorithm", "sft_data", "hard", "如何做线上 badcase 到 SFT 数据的转化，避免把错误答案再次训练进去？", ["先归因错误类型，保留原问题和可验证正确答案来源。", "对无法确定正确答案的 case 放入评测或人工复核，不直接入训。"], ["哪些线上日志不能直接作为训练数据？"], ["能讲数据闭环、污染隔离和人工复核。"], ["把所有差评样本直接加回训练。"], ["posttraining-public-papers-and-open-source"]),
  sourcedItem("ptx-004", "post_training_algorithm", "preference_optimization", "hard", "DPO 训练中 chosen 和 rejected 都很差时，会带来什么风险？", ["模型只学相对偏好，可能强化不充分答案。", "需要绝对质量过滤、参考答案或 reject sampling。"], ["如何在偏好数据里加入绝对质量门槛？"], ["能区分相对偏好和绝对质量。"], ["认为有 pair 就一定可训。"], ["dpo-paper"]),
  sourcedItem("ptx-005", "post_training_algorithm", "preference_optimization", "hard", "偏好数据里标注员之间分歧很大时，DPO/RM 应如何处理？", ["分析分歧来源：任务歧义、rubric 不清、领域知识不足或真实多偏好。", "可用多标注、置信权重、分层训练和冲突样本隔离。"], ["分歧样本一定要删除吗？"], ["能讲一致性、权重和多偏好。"], ["只说少数服从多数。"], ["dpo-paper", "instructgpt"]),
  sourcedItem("ptx-006", "post_training_algorithm", "preference_optimization", "medium", "IPO、KTO、ORPO 等 DPO 变体主要试图改进什么？", ["它们围绕偏好目标、单样本反馈、KL/长度偏置和稳定性做改造。", "上线前仍要通过分层评测验证收益。"], ["什么时候不值得替换成熟 DPO 流程？"], ["能讲目标差异和评测验证。"], ["只背方法名。"], ["dpo-paper"]),
  sourcedItem("ptx-007", "post_training_algorithm", "rlhf_reward", "hard", "奖励模型分数与人工偏好整体相关，但某些领域反向，如何定位？", ["按领域、长度、格式、安全和难度分桶看 pairwise accuracy 与 calibration。", "抽样人工复核，检查标注 rubric 和训练分布。"], ["如何防止策略模型利用这个领域漏洞？"], ["能做分桶诊断和上线防护。"], ["只看总体 accuracy。"], ["instructgpt"]),
  sourcedItem("ptx-008", "post_training_algorithm", "rlhf_reward", "medium", "PPO RLHF 中 value model 训练不稳会影响哪些指标？", ["优势估计噪声变大，KL、reward、长度和语言质量可能震荡。", "需要看 value loss、explained variance、reward 分布和采样质量。"], ["如何做 PPO 小规模 sanity check？"], ["能联系 critic、优势和 KL。"], ["把 PPO 不稳只归因于学习率。"], ["openrlhf"]),
  sourcedItem("ptx-009", "post_training_algorithm", "evaluation", "hard", "如何设计后训练模型的发布闸门，而不是只看一个总分？", ["分维度设置硬门槛：事实性、安全、拒答、工具、格式、长上下文、延迟成本。", "结合离线回归、人工抽检、红队和小流量灰度。"], ["某个指标提升但安全回退，发布策略是什么？"], ["能讲闸门、灰度和回滚。"], ["只说分数高就上线。"], ["posttraining-public-papers-and-open-source"]),
  sourcedItem("ptx-010", "post_training_algorithm", "evaluation", "hard", "LLM-as-judge 给分稳定但与人工偏好偏差明显，如何校准？", ["构建人工 golden set，评估 judge 偏差和一致性。", "用 judge prompt、rubric、模型组合、温度和抽样复核做校准。"], ["哪些任务不能完全依赖 judge？"], ["能讲 golden set 和偏差校准。"], ["认为 judge 模型就是标准答案。"], ["posttraining-public-papers-and-open-source"]),
  sourcedItem("ptx-011", "post_training_algorithm", "evaluation", "medium", "如何把拒答正确率和过拒率同时纳入评测？", ["构造应拒、可答、边界三类样本。", "分别看安全通过率、有用性、过拒率和解释质量。"], ["过拒率下降但风险上升怎么处理？"], ["能讲边界集和多目标取舍。"], ["只看拒答越多越安全。"], ["posttraining-public-papers-and-open-source"]),
  sourcedItem("ptx-012", "post_training_algorithm", "peft_lora", "medium", "LoRA rank 增大后效果没有提升，可能有哪些原因？", ["数据规模/质量不足、学习率不合适、目标模块不对或评测不敏感。", "也可能受量化误差、过拟合和任务本身上限影响。"], ["你会设计哪些消融？"], ["能讲 rank、目标模块、数据和评测。"], ["只说 rank 越大越好。"], ["lora-paper", "qlora-paper"]),
  sourcedItem("ptx-013", "post_training_algorithm", "peft_lora", "hard", "QLoRA 微调后推理部署要合并权重还是动态加载 adapter？", ["合并权重延迟低但版本多、存储大；动态 adapter 适合多租户但有加载和缓存复杂度。", "要看模型数量、租户、显存、热更新和回滚。"], ["adapter 热更新如何避免请求打到错误版本？"], ["能讲部署版本和缓存。"], ["只关注训练显存。"], ["qlora-paper"]),
  sourcedItem("ptx-014", "post_training_algorithm", "training_system", "hard", "后训练任务 loss 正常下降但评测退化，排查顺序是什么？", ["先查评测污染/模板、数据分布、训练目标和 checkpoint 选择。", "再查学习率、mask、数据混入、安全样本和推理参数。"], ["如何用小样本定位是哪类数据导致退化？"], ["能把数据、目标、系统和评测串起来。"], ["只盯训练 loss。"], ["deepspeed-zero", "pytorch-fsdp"]),
  sourcedItem("ptx-015", "post_training_algorithm", "serving_deployment", "medium", "后训练模型上线后用户觉得回答变慢，算法侧要配合排查什么？", ["看输出长度、拒答模板、工具调用、上下文长度、解码参数和模型路由。", "与推理侧联动 TTFT、TPOT、P99 和成本分层。"], ["如果质量提升但成本翻倍，怎么汇报和决策？"], ["能把算法变化和 serving 指标联系起来。"], ["把延迟完全推给工程。"], ["vllm-docs"])
];

let cachedSourcedMultiRoleKnowledgeBank: KnowledgeItem[] | undefined;

function sourcedMultiRoleKnowledgeBank(): KnowledgeItem[] {
  cachedSourcedMultiRoleKnowledgeBank ??= [
    ...RAG_AGENT_KNOWLEDGE_BANK,
    ...buildSupplementalSourceBackedItems(),
    ...buildScenarioDrillItems(),
    ...buildRoleScaleDrillItems()
  ];
  return cachedSourcedMultiRoleKnowledgeBank;
}

function buildSupplementalSourceBackedItems(): KnowledgeItem[] {
  let serial = 0;
  return SUPPLEMENTAL_SOURCE_BACKED_TOPICS.flatMap((group) =>
    group.questions.map((question) => {
      serial += 1;
      return sourcedItem(
        `src-${String(serial).padStart(3, "0")}`,
        group.roleId,
        group.category,
        serial % 7 === 0 ? "hard" : serial % 3 === 0 ? "medium" : "basic",
        question,
        supplementalAnswerKey(group.category),
        ["请结合你的项目或线上场景举一个反例、失败案例或取舍。"],
        ["能先给定义和机制，再讲边界、指标和工程取舍。"],
        ["只背术语，不能说明适用场景、失败模式或排查路径。"],
        group.sourceIds
      );
    })
  );
}

const SUPPLEMENTAL_SOURCE_BACKED_TOPICS: Array<{
  roleId: string;
  category: KnowledgeCategory;
  sourceIds: string[];
  questions: string[];
}> = [
  {
    roleId: "rag_agent_algorithm",
    category: "rag_retrieval",
    sourceIds: ["rag-datacamp", "rag-gitgood", "llm-interview"],
    questions: [
      "embedding 模型选型时你会如何比较 recall、领域适配、向量维度和成本？",
      "dense retrieval 与 sparse retrieval 分别在哪些查询上更容易失败？",
      "hybrid search 的融合分数如何归一化，如何避免某一路检索支配结果？",
      "query rewrite 什么时候能提升召回，什么时候会引入语义漂移？",
      "metadata filter 会怎样影响召回率，如何设计可解释的过滤策略？",
      "chunk overlap 过大或过小分别会带来什么问题？",
      "多跳问题中，单轮检索为什么可能不够，如何设计 iterative retrieval？",
      "表格、代码块和公式进入 RAG 知识库时应如何解析和索引？",
      "RAG 系统如何判断应该回答、不回答还是要求补充信息？",
      "引用证据如何排序和去重，如何避免生成内容引用错文档？"
    ]
  },
  {
    roleId: "rag_agent_algorithm",
    category: "agent_tooling",
    sourceIds: ["llm-interview", "rag-hub"],
    questions: [
      "Agent 工具调用为什么需要 schema 校验、权限校验和审计日志？",
      "ReAct、plan-and-execute 与固定状态机在生产环境中如何取舍？",
      "Agent memory 应该存什么，不应该存什么，如何避免隐私和污染问题？",
      "工具调用失败时，哪些错误适合重试，哪些必须停止并向用户澄清？",
      "Agent 循环如何设置终止条件，如何检测无效重复调用？",
      "prompt injection 在 RAG + Agent 场景中有哪些攻击路径？",
      "工具幂等性为什么重要，非幂等工具如何设计确认流程？",
      "如何记录 Agent trajectory 以支持问题复盘和评测？",
      "LLM-as-judge 评估 Agent 轨迹时有哪些偏差？",
      "多 Agent 协作相比单 Agent 的收益和成本分别是什么？"
    ]
  },
  {
    roleId: "rag_agent_algorithm",
    category: "evaluation",
    sourceIds: ["rag-datacamp", "rag-gitgood"],
    questions: [
      "RAG 评测集中 gold evidence 应如何标注，如何处理多答案问题？",
      "faithfulness、answer relevance、context precision 分别衡量什么？",
      "检索召回高但答案仍错，可能是哪几类原因？",
      "如何构造线上 badcase 到离线回归集的闭环？",
      "不同租户知识库质量差异很大时，评测如何分层？",
      "RAG 系统上线后应监控哪些质量、延迟和成本指标？",
      "答案引用和证据片段冲突时，面试官如何判断候选人的系统设计是否可靠？",
      "长上下文直接塞材料与 RAG 检索的边界在哪里？",
      "如何设计 RAG 系统的灰度发布和回滚机制？",
      "用户反馈很稀疏时，如何发现知识库陈旧和召回退化？"
    ]
  },
  {
    roleId: "pretraining_algorithm",
    category: "pretraining_data",
    sourceIds: ["llm-interview", "rag-hub"],
    questions: [
      "预训练数据 mixture 的采样权重如何设定和验证？",
      "近重复去重与语义去重分别解决什么问题，误删风险在哪里？",
      "benchmark contamination 如何排查，为什么只查完全匹配不够？",
      "多语言语料配比会如何影响低资源语言和高资源语言能力？",
      "代码数据进入预训练集时，许可证、PII 和重复仓库如何处理？",
      "高质量小数据和低质量大数据在预训练中如何权衡？",
      "如何设计数据血缘系统支持问题样本追踪？",
      "文档级 shuffle、样本级 shuffle 和 packing 对训练有什么影响？",
      "预训练语料中安全过滤过严或过松分别有什么风险？",
      "继续预训练时如何避免遗忘原有通用能力？"
    ]
  },
  {
    roleId: "pretraining_algorithm",
    category: "transformer_foundation",
    sourceIds: ["llm-interview"],
    questions: [
      "Tokenizer 词表大小过大或过小分别会影响什么？",
      "BPE、Unigram 和 WordPiece 的核心差异是什么？",
      "RoPE scaling 做长上下文扩展时可能带来哪些退化？",
      "GQA/MQA 在预训练阶段和推理阶段的主要收益分别是什么？",
      "PreNorm、PostNorm、RMSNorm 在训练稳定性上有什么差异？",
      "MoE router 的 load balance loss 解决什么问题？",
      "SwiGLU 相比传统 FFN 激活函数有什么经验收益？",
      "attention mask、position id、label mask 出错会导致哪些现象？",
      "长上下文训练中 packed sequence 如何避免跨文档泄漏？",
      "小模型实验能否预测大模型训练效果，哪些结论不能外推？"
    ]
  },
  {
    roleId: "pretraining_algorithm",
    category: "pretraining_system",
    sourceIds: ["pytorch-fsdp", "deepspeed-zero"],
    questions: [
      "loss spike 出现时你会先检查数据、优化器还是系统？为什么？",
      "有效 batch size 增大后学习率、warmup 和梯度裁剪如何调整？",
      "bf16、fp16 和 fp32 在大模型训练稳定性上有什么差异？",
      "checkpoint 保存频率如何在容错、存储和吞吐之间取舍？",
      "数据加载 pipeline 成为瓶颈时如何用 profiling 证明？",
      "梯度累积与数据并行在吞吐和显存上有什么关系？",
      "FSDP、ZeRO、TP、PP 分别切分了什么状态或计算？",
      "NCCL hang 常见原因有哪些，如何缩小排查范围？",
      "训练中断后恢复，哪些随机性和状态必须恢复？",
      "如何设计预训练中期评测，避免只看 train loss？"
    ]
  },
  {
    roleId: "ai_infra",
    category: "ai_infra_serving",
    sourceIds: ["vllm-docs", "tensorrt-llm"],
    questions: [
      "TTFT、TPOT、吞吐和 P99 延迟之间如何权衡？",
      "continuous batching 为什么能提升吞吐，在哪些场景会伤害 P99？",
      "prefill 和 decode 分离部署的收益和复杂度是什么？",
      "KV cache 估算需要哪些输入，为什么上下文长度对成本影响巨大？",
      "prefix cache 的缓存键如何设计，哪些内容不能跨租户共享？",
      "speculative decoding 的正确性依赖什么，什么时候收益不明显？",
      "INT8/INT4 量化如何评估质量回退和硬件收益？",
      "LoRA 多租户 serving 如何处理 adapter 加载、热更新和版本回滚？",
      "OpenAI 兼容网关如何处理 SSE 中途失败？",
      "模型路由如何在质量、成本、延迟和限流之间做策略？"
    ]
  },
  {
    roleId: "ai_infra",
    category: "ai_infra_training",
    sourceIds: ["pytorch-fsdp", "deepspeed-zero"],
    questions: [
      "FSDP 与 ZeRO-3 的状态切分和通信模式有什么差异？",
      "tensor parallel 和 pipeline parallel 分别适合解决什么瓶颈？",
      "activation checkpointing 降显存的代价是什么？",
      "GPU OOM 时如何区分参数、激活、KV cache、碎片和 batch 问题？",
      "checkpoint 分片如何设计以支持快速恢复和跨版本兼容？",
      "训练任务抢占后如何保证数据进度和随机状态一致？",
      "多机训练网络抖动如何影响吞吐，应该看哪些指标？",
      "训练平台如何支持任务优先级、配额和公平性？",
      "共享文件系统和对象存储在训练数据读取上各有什么风险？",
      "大规模训练的容量预估应包含哪些 GPU、网络、存储和人力成本？"
    ]
  },
  {
    roleId: "ai_infra",
    category: "ai_infra_observability",
    sourceIds: ["system-design-primer", "vllm-docs"],
    questions: [
      "推理服务质量监控为什么不能只看 HTTP 200 和平均延迟？",
      "如何把一次 LLM 请求拆成排队、prefill、decode、后处理和下游耗时？",
      "多租户平台如何做成本归因和异常账单定位？",
      "模型灰度时如何同时守住质量、延迟和成本指标？",
      "GPU 利用率高但吞吐低，可能有哪些原因？",
      "错误预算和 SLO 在模型服务中如何落地？",
      "日志、metrics、trace 在 LLM serving 中分别记录什么？",
      "如何设计过载保护：限流、降级、排队、拒绝和模型降级？",
      "线上 P99 抖动只发生在长 prompt 请求时，怎么定位？",
      "模型版本回滚后，缓存、adapter 和评测结果要如何处理？"
    ]
  },
  {
    roleId: "backend_high_concurrency",
    category: "backend_java",
    sourceIds: ["java-guide", "oracle-java"],
    questions: [
      "Java 内存模型中的 happens-before 解决什么问题？",
      "ThreadLocal 在 Web 服务中为什么可能导致内存泄漏？",
      "CompletableFuture 适合哪些异步场景，线程池如何隔离？",
      "GC 停顿影响接口 P99 时，你会看哪些指标？",
      "AQS 的核心思想是什么，ReentrantLock 为什么能支持条件队列？",
      "CAS 的 ABA 问题是什么，如何缓解？",
      "线程池拒绝策略如何按业务场景选择？",
      "synchronized 锁升级的直觉是什么，为什么不应过度迷信手写锁？",
      "HashMap 扩容在并发场景下为什么危险？",
      "JVM 线上 CPU 飙高时如何定位热点线程？"
    ]
  },
  {
    roleId: "backend_high_concurrency",
    category: "backend_go",
    sourceIds: ["go-docs", "go-interview"],
    questions: [
      "Go channel 适合传递数据还是共享内存保护，如何选择？",
      "context cancellation 如何贯穿 HTTP、RPC 和数据库调用？",
      "goroutine 泄漏有哪些典型原因，如何用 pprof 定位？",
      "select default 分支使用不当会带来什么问题？",
      "sync.Mutex、RWMutex、atomic 分别适合什么场景？",
      "Go map 为什么并发写不安全，常见保护方式有哪些？",
      "GMP 调度中 P 的作用是什么？",
      "Go 服务优雅停机需要处理哪些资源？",
      "defer 在循环中使用有哪些性能和资源风险？",
      "如何设计 worker pool 控制 goroutine 数量和背压？"
    ]
  },
  {
    roleId: "backend_high_concurrency",
    category: "backend_distributed",
    sourceIds: ["advanced-java", "system-design-primer"],
    questions: [
      "缓存与数据库双写一致性有哪些方案和失败窗口？",
      "分布式事务中 TCC、Saga、Outbox 分别适合什么场景？",
      "Kafka 分区数、consumer group 和顺序性之间有什么关系？",
      "接口幂等如何通过幂等键、状态机和唯一约束落地？",
      "读写分离会带来哪些一致性问题，如何处理读己之写？",
      "分库分表后全局唯一 ID、分页和聚合查询如何设计？",
      "热点 key、热分片和大 key 分别如何治理？",
      "短链系统如何估算容量、冲突概率和缓存策略？",
      "秒杀系统如何在 Redis、MQ 和 DB 之间防超卖？",
      "服务重试为什么可能放大故障，退避和熔断如何配合？"
    ]
  },
  {
    roleId: "frontend_react_ts",
    category: "frontend_javascript",
    sourceIds: ["mdn", "frontend-handbook"],
    questions: [
      "Promise.then、queueMicrotask、setTimeout 的执行顺序如何分析？",
      "async/await 的错误传播和 Promise 链有什么关系？",
      "原型链查找与 class 语法之间是什么关系？",
      "闭包保留大对象导致内存泄漏时如何定位？",
      "模块循环依赖在 ESM 中可能出现什么现象？",
      "防抖和节流分别适合什么交互场景？",
      "深拷贝为什么不能简单 JSON.parse(JSON.stringify) 一把梭？",
      "AbortController 在前端请求竞态中如何使用？",
      "事件委托的收益和边界是什么？",
      "Web Worker 适合处理什么任务，和主线程通信有什么成本？"
    ]
  },
  {
    roleId: "frontend_react_ts",
    category: "frontend_react",
    sourceIds: ["react-docs", "greatfrontend"],
    questions: [
      "React state batching 在事件、Promise 和 setTimeout 中如何表现？",
      "useEffect cleanup 解决哪些资源和竞态问题？",
      "为什么 hooks 不能在条件分支中调用？",
      "Context value 变化导致大范围重渲染时如何拆分？",
      "受控表单在大型页面里如何避免每个输入拖慢全局渲染？",
      "React Error Boundary 不能捕获哪些错误？",
      "列表 key 使用 index 会在哪些场景导致状态错乱？",
      "自定义 hook 如何设计输入输出和副作用边界？",
      "React Query/SWR 的缓存、失效和重试策略如何设计？",
      "复杂组件库如何处理可访问性、主题和受控/非受控模式？"
    ]
  },
  {
    roleId: "frontend_react_ts",
    category: "frontend_browser",
    sourceIds: ["mdn", "frontend-handbook"],
    questions: [
      "关键渲染路径中 CSS 和 JS 分别会阻塞什么？",
      "LCP、INP、CLS 分别如何定位和优化？",
      "layout thrashing 是什么，如何批量 DOM 读写避免？",
      "CORS 简单请求和预检请求的判断条件是什么？",
      "SameSite Cookie、CSRF token 和 Origin 校验如何配合防 CSRF？",
      "XSS 防护中转义、CSP 和 Trusted Types 分别解决什么？",
      "浏览器缓存强缓存和协商缓存如何影响发布回滚？",
      "source map 上报如何兼顾定位能力和源码安全？",
      "前端监控 SDK 如何采样、脱敏和批量上报？",
      "虚拟列表在动态行高场景下为什么更难？"
    ]
  },
  {
    roleId: "operator_cuda",
    category: "operator_cuda",
    sourceIds: ["cuda-docs", "triton-docs", "pytorch-extension"],
    questions: [
      "CUDA kernel 中 grid、block、warp、thread 的映射关系如何影响访存和吞吐？",
      "shared memory tiling 为什么能优化矩阵乘，bank conflict 如何定位？",
      "global memory coalescing 的核心要求是什么，不满足时 profile 会出现什么信号？",
      "warp divergence 在算子中如何产生，哪些分支值得改写成 predication？",
      "register pressure 过高会怎样影响 occupancy，如何在性能和可读性之间取舍？",
      "atomic 操作在归约类算子中有哪些代价，如何减少冲突？",
      "CUDA stream 与 event 如何用于算子流水和端到端耗时统计？",
      "half、bf16、tf32 在算子精度和吞吐上如何取舍？",
      "Tensor Core 的 tile 约束和数据布局对 kernel 设计有什么影响？",
      "写自定义 CUDA Extension 时，shape、dtype、device 校验应放在哪里？"
    ]
  },
  {
    roleId: "operator_cuda",
    category: "operator_framework",
    sourceIds: ["pytorch-extension", "triton-docs", "onnxruntime-docs"],
    questions: [
      "PyTorch 自定义算子如何处理 forward、backward、autograd 和 dispatch？",
      "Triton kernel 与手写 CUDA kernel 的开发效率和性能边界是什么？",
      "算子融合为什么能减少 kernel launch 和显存读写，什么时候反而不划算？",
      "动态图框架中 shape specialization 和 dynamic shape 分别带来什么挑战？",
      "ONNX Runtime / TensorRT 插件算子需要关注哪些输入输出协议？",
      "自定义算子如何做跨版本 ABI 兼容和 fallback？",
      "框架算子注册时 CPU/CUDA、多 dtype、多 layout 应如何组织？",
      "算子支持训练和推理时，反向算子和数值校验怎么设计？",
      "融合 attention 算子需要处理哪些 mask、dropout、causal 和 padding 变体？",
      "算子工程中单元测试、随机测试和梯度检查分别覆盖什么？"
    ]
  },
  {
    roleId: "operator_cuda",
    category: "operator_performance",
    sourceIds: ["nsight-compute", "cuda-docs", "mlsys"],
    questions: [
      "Nsight Compute 中 occupancy、SM utilization、memory throughput 应如何联动分析？",
      "Roofline 模型如何判断一个算子是 compute-bound 还是 memory-bound？",
      "端到端延迟下降不明显时，如何判断算子优化是否被数据搬运或调度掩盖？",
      "benchmark 自定义算子时如何做 warmup、同步和统计分位数？",
      "算子数值误差如何用绝对误差、相对误差和任务指标共同评估？",
      "不同 batch、hidden size、seq length 下性能曲线不一致，如何做分桶优化？",
      "kernel launch overhead 对小 shape 算子有什么影响，如何合并或批处理？",
      "算子优化引入 fast math 后，如何验证精度回退是否可接受？",
      "线上推理中某个 custom op P99 抖动，如何从 profile 和输入分布定位？",
      "GPU 架构升级后，同一算子为何可能需要重调 tile 和 pipeline？"
    ]
  },
  {
    roleId: "sre_devops",
    category: "devops_linux",
    sourceIds: ["sre-book", "kubernetes-docs", "linux-perf"],
    questions: [
      "Linux load average、CPU utilization、run queue 分别代表什么？",
      "一次服务 CPU 飙高，你会如何用 top、pidstat、perf、火焰图定位？",
      "内存泄漏、page cache 膨胀和 OOM kill 的指标差异是什么？",
      "文件描述符耗尽会导致哪些现象，如何排查和长期治理？",
      "TCP 连接数、TIME_WAIT、SYN backlog 与接口超时有什么关系？",
      "磁盘 IO wait 高时，如何区分顺序/随机 IO、fsync 和存储故障？",
      "systemd 服务异常重启时，应如何配置健康检查、限速和日志保留？",
      "容器里看到的 CPU/memory 指标和宿主机指标为什么可能不一致？",
      "Linux 权限、capability 和 seccomp 在容器安全中分别解决什么？",
      "线上排障时如何保存证据，避免重启后丢失现场？"
    ]
  },
  {
    roleId: "sre_devops",
    category: "devops_kubernetes",
    sourceIds: ["kubernetes-docs", "sre-book", "prometheus-docs"],
    questions: [
      "Kubernetes Deployment、StatefulSet、DaemonSet 分别适合哪些工作负载？",
      "Pod Pending、CrashLoopBackOff、ImagePullBackOff 的排查路径分别是什么？",
      "requests/limits 设置不合理会如何影响调度、QoS 和稳定性？",
      "HPA、VPA、Cluster Autoscaler 如何配合，冲突点在哪里？",
      "滚动发布中 maxUnavailable 和 maxSurge 如何影响容量和风险？",
      "Kubernetes readiness、liveness、startup probe 应如何设计？",
      "服务发现、Ingress、Service Mesh 各解决什么问题，复杂度在哪里？",
      "ConfigMap/Secret 变更如何安全发布和回滚？",
      "多集群或多可用区部署如何处理流量切换和数据依赖？",
      "GPU 工作负载在 K8s 中调度时，需要关注哪些 device plugin 和拓扑问题？"
    ]
  },
  {
    roleId: "sre_devops",
    category: "devops_observability",
    sourceIds: ["sre-book", "prometheus-docs", "opentelemetry-docs"],
    questions: [
      "SLI、SLO、SLA 和 error budget 的差异是什么？",
      "RED、USE、四个黄金信号分别适合观察什么系统？",
      "Prometheus counter、gauge、histogram、summary 如何选择？",
      "P99 抖动但平均值正常，如何用分层标签定位租户、接口或版本？",
      "日志、指标、trace 三者如何关联到一次用户请求？",
      "告警疲劳如何治理，哪些告警应该进入值班，哪些只进 dashboard？",
      "灰度发布应该设置哪些性能、错误率和业务指标门禁？",
      "事故复盘中如何区分直接原因、根因和改进项？",
      "容量规划如何用历史峰值、增长率、压测和错误预算共同决策？",
      "多租户平台中成本归因和异常账单如何设计指标和标签？"
    ]
  },
  {
    roleId: "system_architect",
    category: "architecture_system",
    sourceIds: ["system-design-primer", "microservices-patterns", "ddia"],
    questions: [
      "架构设计中容量估算、核心链路和失败模式应如何先于技术选型展开？",
      "同步调用、异步消息和事件驱动分别适合什么业务边界？",
      "读多写少、写多读少、强一致和最终一致场景下架构会如何变化？",
      "单体、模块化单体、微服务和 Serverless 的演进边界是什么？",
      "网关、BFF、服务编排和服务编排下沉到前端分别有什么风险？",
      "缓存、搜索、消息队列和数据库各自承担什么系统职责？",
      "多活架构中数据一致性、流量调度和故障切换如何权衡？",
      "架构评审中如何识别过度设计和隐性单点？",
      "技术债进入架构规划时，如何量化风险和收益？",
      "平台化能力与业务快速交付冲突时，架构师如何做取舍？"
    ]
  },
  {
    roleId: "system_architect",
    category: "architecture_domain",
    sourceIds: ["ddd", "microservices-patterns", "system-design-primer"],
    questions: [
      "DDD 中 bounded context 如何划分，错误边界会带来什么后果？",
      "领域事件、集成事件和消息事件有什么差异？",
      "聚合根设计如何避免跨聚合强事务和过大聚合？",
      "CQRS 适合什么场景，读写模型拆分会增加哪些复杂度？",
      "Saga、TCC、Outbox 在跨服务一致性中的适用边界是什么？",
      "服务拆分后如何处理共享库、共享数据库和数据复制？",
      "API 版本演进如何保证兼容、灰度和回滚？",
      "权限、审计和合规应在领域模型还是平台层处理？",
      "事件风暴工作坊如何转化成可落地的服务和数据模型？",
      "如何判断一个领域边界需要重新拆分或合并？"
    ]
  },
  {
    roleId: "system_architect",
    category: "architecture_governance",
    sourceIds: ["sre-book", "system-design-primer", "cloud-architecture"],
    questions: [
      "架构治理如何兼顾研发效率、稳定性、成本和安全？",
      "技术选型评审应包含哪些硬指标和退出机制？",
      "如何设计服务级别的容量、限流、熔断和降级标准？",
      "架构演进路线如何分阶段落地，避免大爆炸重构？",
      "平台团队提供公共能力时，如何定义边界、SLA 和接入成本？",
      "如何用架构指标观察系统复杂度是否失控？",
      "跨团队事故后，架构师如何推动长期治理而不是只修一个 bug？",
      "成本优化中，如何在性能冗余和资源浪费之间找到边界？",
      "安全评审如何嵌入架构设计，而不是上线前补救？",
      "架构文档如何保持可执行，不沦为一次性说明书？"
    ]
  },
  {
    roleId: "database_engineer",
    category: "database_mysql",
    sourceIds: ["mysql-docs", "postgres-docs", "ddia"],
    questions: [
      "MySQL B+Tree 聚簇索引和二级索引的查询路径有什么差异？",
      "联合索引最左前缀、范围查询和回表如何影响执行计划？",
      "MVCC、undo log、read view 如何实现可重复读？",
      "间隙锁、next-key lock 在防幻读和并发性能上如何取舍？",
      "慢 SQL 排查时，EXPLAIN 中 rows、filtered、Extra 应如何解读？",
      "Buffer Pool 命中率下降会怎样影响延迟，如何定位热数据变化？",
      "主从复制延迟常见原因有哪些，读写分离如何处理读己之写？",
      "大表 DDL 如何降低锁表、复制延迟和回滚风险？",
      "热点行更新导致锁等待，如何从业务和数据库两侧优化？",
      "MySQL binlog、redo log、undo log 各自承担什么职责？"
    ]
  },
  {
    roleId: "database_engineer",
    category: "database_postgres",
    sourceIds: ["postgres-docs", "ddia", "database-internals"],
    questions: [
      "PostgreSQL MVCC 中 dead tuple、VACUUM 和 autovacuum 有什么关系？",
      "B-Tree、GIN、GiST、BRIN 索引适合哪些数据和查询？",
      "EXPLAIN ANALYZE 中 cost、actual time、loops、buffers 如何联合解读？",
      "PostgreSQL 事务隔离级别与 SSI 如何处理并发异常？",
      "WAL、checkpoint、replication slot 对可靠性和磁盘占用有什么影响？",
      "表膨胀和索引膨胀如何发现，REINDEX/VACUUM FULL 有什么风险？",
      "分区表设计如何选择分区键、分区粒度和索引策略？",
      "连接数过高时，数据库、连接池和应用侧分别要怎么治理？",
      "JSONB 查询和索引在灵活性与性能之间如何取舍？",
      "PostgreSQL 高可用切换后，应用侧连接和复制一致性要注意什么？"
    ]
  },
  {
    roleId: "database_engineer",
    category: "database_distributed",
    sourceIds: ["ddia", "tidb-docs", "cockroachdb-docs"],
    questions: [
      "分片键选择如何影响写入热点、查询路由和扩容迁移？",
      "Raft/Paxos 在分布式数据库中解决什么问题，代价是什么？",
      "强一致、最终一致、读己之写在不同业务中如何选择？",
      "分布式事务 2PC、Percolator、TCC 分别有什么失败窗口？",
      "全局二级索引在分布式数据库里为什么复杂？",
      "跨分片聚合查询如何优化，什么时候应引入预聚合或搜索系统？",
      "租户隔离在数据库层如何做资源、数据和权限隔离？",
      "在线扩容、rebalance 和热点迁移如何控制业务抖动？",
      "时钟、事务时间戳和 snapshot read 会带来哪些边界问题？",
      "数据库灾备中 RPO、RTO、演练和数据校验如何设计？"
    ]
  }
];

function supplementalAnswerKey(category: KnowledgeCategory): string[] {
  if (category.startsWith("operator")) {
    return ["需要先解释算子机制，再结合 shape、dtype、访存、并行度和 profile 指标说明优化路径。", "回答应包含 benchmark 方法、数值校验、fallback 和上线风险。"];
  }
  if (category.startsWith("devops")) {
    return ["需要先拆故障域和指标，再说明止血、定位、恢复和长期治理。", "回答应包含 SLO、告警、发布、容量或自动化运维取舍。"];
  }
  if (category.startsWith("architecture")) {
    return ["需要先明确业务目标、容量和约束，再拆边界、数据、一致性、故障和演进路线。", "回答应体现架构取舍、治理机制和可落地阶段。"];
  }
  if (category.startsWith("database")) {
    return ["需要解释存储、索引、事务、执行计划或复制机制，再落到慢查询、锁、容量和可靠性。", "回答应包含可观测指标、风险控制和回滚方案。"];
  }
  if (category.startsWith("backend")) {
    return ["需要先解释机制，再结合高并发场景说明一致性、性能和失败恢复。", "回答应包含指标、边界条件、线上排查或容量估算。"];
  }
  if (category.startsWith("frontend")) {
    return ["需要解释浏览器或 React/TypeScript 机制，而不是只背 API。", "回答应落到性能、可维护性、错误处理或用户体验取舍。"];
  }
  if (category.startsWith("ai_infra")) {
    return ["需要分解训练或推理链路中的瓶颈、指标和资源约束。", "回答应包含监控、灰度、降级、成本或故障排查路径。"];
  }
  if (category.startsWith("pretraining") || category === "transformer_foundation") {
    return ["需要说明数据、架构或训练机制的作用和失败模式。", "回答应包含实验验证、曲线/指标或大规模训练取舍。"];
  }
  return ["需要说明检索/Agent 链路中的机制、指标和失败原因。", "回答应包含评测、权限、安全、成本或线上闭环。"];
}

function buildScenarioDrillItems(): KnowledgeItem[] {
  let serial = 0;
  return SCENARIO_DRILL_TOPICS.flatMap((group) =>
    group.questions.map((question) => {
      serial += 1;
      return sourcedItem(
        `case-${String(serial).padStart(3, "0")}`,
        group.roleId,
        group.category,
        serial % 5 === 0 ? "hard" : "medium",
        question,
        scenarioAnswerKey(group.category),
        ["请把这个方案落到一个真实项目：你会先看哪三个指标，第一天如何止血，长期如何治理？"],
        ["能做容量/指标/风险拆解，有清晰取舍和落地顺序。"],
        ["停留在名词堆砌，缺少容量、指标、失败模式和工程闭环。"],
        group.sourceIds
      );
    })
  );
}

function buildRoleScaleDrillItems(): KnowledgeItem[] {
  let serial = 0;
  return ROLE_SCALE_DRILL_TOPICS.flatMap((group) =>
    group.focuses.flatMap((focus, focusIndex) =>
      group.templates.map((template, templateIndex) => {
        serial += 1;
        const category = group.categories[(focusIndex + templateIndex) % group.categories.length];
        return sourcedItem(
          `scale-${String(serial).padStart(3, "0")}`,
          group.roleId,
          category,
          templateIndex >= 2 ? "hard" : "medium",
          template.replace("{focus}", focus),
          scenarioAnswerKey(category),
          ["请补充你会如何验证这个判断：指标、日志、profile、数据校验或灰度策略分别是什么？"],
          ["能把机制、指标、边界和上线风险串成闭环。"],
          ["只给口号式方案，缺少证据、指标、失败模式和回滚。"],
          group.sourceIds
        );
      })
    )
  );
}

const ROLE_SCALE_DRILL_TOPICS: Array<{
  roleId: string;
  categories: KnowledgeCategory[];
  sourceIds: string[];
  focuses: string[];
  templates: string[];
}> = [
  {
    roleId: "post_training_algorithm",
    categories: ["sft_data", "preference_optimization", "evaluation", "training_system", "serving_deployment"],
    sourceIds: ["posttraining-public-papers-and-open-source", "dpo-paper", "openrlhf"],
    focuses: ["多轮对话 SFT", "偏好数据冲突", "奖励模型校准", "拒答边界", "评测污染", "LoRA/QLoRA 部署", "线上 badcase 回流", "后训练发布闸门"],
    templates: [
      "{focus} 出现离线指标提升但线上反馈下降，你如何分层定位？",
      "如果候选人声称做过 {focus}，你会追问哪些数据、指标和失败案例验证真实性？",
      "{focus} 的训练/评测链路中最容易被忽略的泄漏或偏置是什么？",
      "把 {focus} 做成生产闭环时，灰度、监控、回滚和数据隔离怎么设计？"
    ]
  },
  {
    roleId: "operator_cuda",
    categories: ["operator_cuda", "operator_framework", "operator_performance"],
    sourceIds: ["cuda-docs", "triton-docs", "nsight-compute"],
    focuses: ["RMSNorm kernel", "LayerNorm backward", "Attention mask + softmax fusion", "GEMM epilogue fusion", "dynamic shape specialization", "Tensor Core tile selection", "FP16/BF16 numerical gate", "PyTorch Extension dispatch", "Triton autotune", "profile regression CI"],
    templates: [
      "{focus} 的目标 shape、dtype、硬件和端到端瓶颈应如何先定义？",
      "如果 {focus} benchmark 快但线上收益不明显，如何继续定位？",
      "{focus} 中最可能出现的数值、边界或并发 bug 是什么，怎么测？",
      "你会如何为 {focus} 设计 fallback、灰度、profile 门禁和回滚？"
    ]
  },
  {
    roleId: "sre_devops",
    categories: ["devops_linux", "devops_kubernetes", "devops_observability"],
    sourceIds: ["sre-book", "kubernetes-docs", "prometheus-docs"],
    focuses: ["Pod OOMKilled", "P99 延迟抖动", "Ingress 502", "HPA 扩容滞后", "配置发布故障", "Prometheus 高基数标签", "多集群流量切换", "GPU 节点 NotReady", "告警风暴", "容量压测失真"],
    templates: [
      "线上出现 {focus}，第一分钟如何止血，前十分钟如何缩小故障域？",
      "针对 {focus}，你会看哪些日志、指标、trace、变更记录和容量数据？",
      "{focus} 的长期治理方案如何自动化，如何避免同类事故复发？",
      "如果 {focus} 只影响部分租户或可用区，你如何设计分层告警和灰度回滚？"
    ]
  },
  {
    roleId: "system_architect",
    categories: ["architecture_system", "architecture_domain", "architecture_governance"],
    sourceIds: ["system-design-primer", "ddia", "microservices-patterns"],
    focuses: ["订单创建链路", "消息通知平台", "配置中心", "多租户 SaaS", "实时 Feed", "支付风控", "权限审计平台", "搜索同步链路", "服务拆分迁移", "跨地域容灾"],
    templates: [
      "设计 {focus} 时，业务目标、容量估算和核心 API 如何定义？",
      "{focus} 中领域边界、数据所有权和一致性模型如何划分？",
      "{focus} 的主要故障模式、降级、灰度和回滚策略是什么？",
      "如果 {focus} 已有遗留系统，你会如何分阶段演进并控制组织协作风险？"
    ]
  },
  {
    roleId: "database_engineer",
    categories: ["database_mysql", "database_postgres", "database_distributed"],
    sourceIds: ["mysql-docs", "postgres-docs", "ddia", "tidb-docs"],
    focuses: ["慢 SQL 突增", "大表在线 DDL", "主从复制延迟", "热点行锁等待", "读写分离读旧数据", "PostgreSQL 表膨胀", "分片键重选", "全局二级索引", "跨分片事务", "迁移数据校验"],
    templates: [
      "遇到 {focus}，你如何从执行计划、锁、复制、存储和应用链路分层定位？",
      "{focus} 的短期止血、长期治理和业务侧改造分别是什么？",
      "如果候选人声称解决过 {focus}，你会要求哪些指标、SQL、日志或变更证据？",
      "{focus} 的回滚、数据校验、备份恢复和灰度方案如何设计？"
    ]
  }
];

const SCENARIO_DRILL_TOPICS: Array<{
  roleId: string;
  category: KnowledgeCategory;
  sourceIds: string[];
  questions: string[];
}> = [
  {
    roleId: "rag_agent_algorithm",
    category: "rag_retrieval",
    sourceIds: ["rag-hub", "rag-datacamp", "rag-gitgood"],
    questions: [
      "设计企业内部制度问答 RAG：如何处理权限隔离、版本更新、证据引用和过期文档？",
      "RAG 答案正确但引用证据错误，如何定位是 rerank、context packing 还是生成阶段问题？",
      "法律/医疗 RAG 中如何设计拒答、免责声明和人工复核闭环？",
      "多租户知识库共享 embedding 服务时，如何做索引隔离、成本归因和缓存？",
      "用户 query 很短且歧义强时，query rewrite 与追问澄清如何取舍？",
      "如何设计 RAG 的离线回归集，使每次知识库更新后能快速发现召回退化？",
      "长文档摘要型 RAG 如何处理跨章节证据、上下文压缩和引用一致性？",
      "RAG 系统从 BM25 切到 hybrid search 后，如何证明收益不是评测集偏置？",
      "向量库召回慢导致首 token 延迟变高，你会从索引、缓存、并发和降级哪些方向优化？",
      "RAG 知识库中出现互相矛盾的资料，生成阶段应该如何暴露不确定性？"
    ]
  },
  {
    roleId: "rag_agent_algorithm",
    category: "agent_tooling",
    sourceIds: ["llm-interview", "rag-hub", "rubduck-ai"],
    questions: [
      "设计一个能调用数据库、搜索和工单系统的 Agent：如何做权限、审计、确认和回滚？",
      "Agent 调用工具产生脏写或重复提交时，幂等键和人工确认流程如何设计？",
      "多步 Agent 任务中，planner 输出错误但 executor 正常执行，如何在日志里定位责任？",
      "Agent memory 被污染后持续给出错误建议，如何检测、隔离和修复？",
      "工具返回结构化错误时，哪些错误应交给 LLM 修正参数，哪些要立即停止？",
      "如何评估一个 Agent 是否真的会规划，而不是靠 prompt 模板碰巧跑通？",
      "Agent 支持流式输出时，工具调用中间状态如何展示才不会误导用户？",
      "prompt injection 要求 Agent 泄漏系统提示，你会在检索、prompt 和工具层做哪些防护？",
      "多 Agent 协作任务延迟过高时，如何裁剪通信、合并角色或降级为状态机？",
      "如何设计 Agent 的回放系统，让工程师能复现每一次工具调用和模型决策？"
    ]
  },
  {
    roleId: "rag_agent_algorithm",
    category: "evaluation",
    sourceIds: ["rag-datacamp", "rag-gitgood", "rubduck-ai"],
    questions: [
      "如何把 RAG 失败拆成 no retrieval、wrong retrieval、insufficient context 和 generation error？",
      "LLM judge 评估 RAG faithfulness 时，如何防止 judge 被候选答案说服？",
      "线上用户反馈只有点赞/点踩，如何构造可训练、可回归的评测数据？",
      "RAG 系统中答案覆盖率提高但幻觉率也提高，如何做产品和技术取舍？",
      "如何设计 RAG 的 canary 集合，覆盖高频、长尾、敏感和跨文档问题？",
      "RAG 引入 reranker 后延迟增加，如何判断是否值得上线？",
      "如何对比 fine-tuning、long context 和 RAG 三种方案在一个业务中的收益？",
      "如何评估上下文压缩模块是否丢掉了关键证据？",
      "引用证据和最终答案语言不一致时，评测应该如何处理？",
      "RAG 系统在新知识上线当天错误率升高，如何设计数据、索引和发布回滚流程？"
    ]
  },
  {
    roleId: "pretraining_algorithm",
    category: "pretraining_data",
    sourceIds: ["llm-interview", "ml-system-design"],
    questions: [
      "设计一个预训练数据质量分系统：规则、模型打分、人工抽检和数据血缘如何协作？",
      "如何识别模板化低质网页和 SEO 垃圾内容，避免模型学到重复套话？",
      "代码预训练数据中同一个仓库多版本重复出现，如何避免训练集被热门仓库支配？",
      "继续预训练引入领域语料后，通用 benchmark 下降，你会如何定位是数据还是训练配置问题？",
      "如何在不泄漏测试集的前提下构建预训练中期评测集？",
      "语料中 PII 过滤会影响数据多样性，如何评估过滤器的误杀和漏杀？",
      "多模态或代码语料混入文本预训练时，tokenizer 和数据配比有哪些额外风险？",
      "如何设计数据去重阈值实验，证明去重没有伤害长尾知识？",
      "预训练数据突然引入大量短文本，会对 packing、loss 和下游能力产生什么影响？",
      "如何把线上用户 badcase 转成继续预训练或后训练数据，而不污染评测？"
    ]
  },
  {
    roleId: "pretraining_algorithm",
    category: "transformer_foundation",
    sourceIds: ["llm-interview", "pytorch-fsdp"],
    questions: [
      "如果模型长上下文能力差，你如何区分是位置编码、数据长度分布还是评测构造问题？",
      "MoE 模型 expert 利用率不均衡，训练日志中应该看哪些信号？",
      "GQA 降低 KV cache 成本后，预训练和推理质量可能在哪些任务上回退？",
      "Tokenizer 对中文、代码和数学公式的切分差会如何影响训练效率和能力？",
      "为什么只提高 context window 不等价于真正的长文档理解能力？",
      "attention 实现中 mask 的 dtype、shape 或广播错误会导致哪些隐性 bug？",
      "如何设计一个小模型实验验证 RoPE scaling 策略是否可迁移到大模型？",
      "模型 depth、width、head 数和 FFN hidden size 的调整如何影响吞吐和效果？",
      "预训练中加入 sliding window attention 会如何影响长程依赖能力？",
      "如何解释训练 loss 下降但推理输出重复或退化的情况？"
    ]
  },
  {
    roleId: "pretraining_algorithm",
    category: "pretraining_system",
    sourceIds: ["pytorch-fsdp", "deepspeed-zero"],
    questions: [
      "多机训练吞吐突然下降 30%，如何区分 dataloader、网络、checkpoint 和 straggler？",
      "训练出现 NaN 后恢复到上一个 checkpoint，哪些状态如果没恢复会导致不可复现？",
      "如何设计训练日志 schema，使 loss spike 能追溯到 batch、数据源和机器？",
      "梯度裁剪阈值过小或过大分别会影响什么？",
      "FSDP auto-wrap policy 选得不好，会怎样影响显存和通信？",
      "ZeRO offload 让训练跑起来但吞吐极差，你会如何定量评估是否值得？",
      "如何选择 checkpoint 保存粒度，支持断点恢复、评测回滚和存储成本控制？",
      "模型训练中 CPU 利用率高、GPU 空转，你会如何定位数据 pipeline？",
      "pipeline parallel bubble 过大时，micro-batch 和 stage 切分如何调整？",
      "如何设计训练平台的失败重试策略，避免无限重试浪费 GPU？"
    ]
  },
  {
    roleId: "ai_infra",
    category: "ai_infra_serving",
    sourceIds: ["vllm-docs", "tensorrt-llm", "system-design-primer"],
    questions: [
      "设计一个多模型推理服务，如何做模型路由、SLA 分层、限流和降级？",
      "同一个服务同时承载短 prompt 和长 prompt，batch scheduler 应如何避免长请求拖垮 P99？",
      "KV cache 内存碎片导致 OOM，如何从请求长度、block size 和 eviction 策略定位？",
      "推理网关支持 SSE 流式输出时，如何处理客户端断开和后端生成仍在继续？",
      "模型量化上线后成本下降但投诉上升，如何设计灰度指标和回滚阈值？",
      "LoRA adapter 数量很多时，如何设计缓存、预热和淘汰策略？",
      "prefix cache 命中率低，如何判断是 prompt 模板不稳定还是租户隔离限制？",
      "speculative decoding 的 draft model 质量差，会如何反映在吞吐和延迟指标上？",
      "如何设计模型服务的优先级队列，保证付费/高优任务不被低优长请求拖垮？",
      "OpenAI 兼容 API 中 function calling 和 streaming 如何共同支持？"
    ]
  },
  {
    roleId: "ai_infra",
    category: "ai_infra_training",
    sourceIds: ["pytorch-fsdp", "deepspeed-zero"],
    questions: [
      "训练平台如何支持不同并行策略作业的资源申请、拓扑亲和和失败恢复？",
      "NCCL all-reduce 慢，如何从拓扑、网卡、驱动、rank 分布和消息大小定位？",
      "checkpoint 写入对象存储拖慢训练，如何设计异步保存和一致性校验？",
      "训练任务需要抢占低优作业，如何保存状态并避免数据重复消费？",
      "如何估算一个 70B 模型全参微调的 GPU、显存、网络和存储需求？",
      "数据 worker 挂死但主训练进程仍在等待，平台如何发现并自动恢复？",
      "混部训练和推理任务时，如何隔离 GPU 显存、网络和 CPU 资源？",
      "如何设计训练平台的实验追踪，支持配置、代码、数据版本和 checkpoint 对齐？",
      "大规模任务失败后，如何判断是用户代码、平台环境还是硬件故障？",
      "多租户 GPU 集群如何做公平性、预算和紧急任务插队？"
    ]
  },
  {
    roleId: "ai_infra",
    category: "ai_infra_observability",
    sourceIds: ["system-design-primer", "vllm-docs"],
    questions: [
      "如何设计 LLM serving dashboard，让研发、运维和业务都能定位问题？",
      "一次请求质量差但系统指标正常，如何把 prompt、模型版本、检索和生成日志串起来？",
      "如何设计 token 级计费和共享 batch 下的成本分摊？",
      "P99 高但平均延迟正常，如何用分位数和分层标签定位租户或请求类型？",
      "模型发布后错误率没升但用户满意度下降，监控体系缺了什么？",
      "如何做 GPU 利用率、显存利用率、SM occupancy 和吞吐之间的关联分析？",
      "推理服务过载时，排队、拒绝、降级小模型和截断上下文如何决策？",
      "如何建立事故复盘模板，使每次模型服务事故能沉淀成自动化防护？",
      "灰度过程中两个模型返回风格差异大，如何设计用户侧无感切换？",
      "如何把质量评测结果纳入发布闸门，而不是只依赖性能压测？"
    ]
  },
  {
    roleId: "backend_high_concurrency",
    category: "backend_distributed",
    sourceIds: ["advanced-java", "java-guide", "system-design-primer"],
    questions: [
      "设计订单创建链路时，如何保证扣库存、创建订单、发消息的最终一致？",
      "缓存更新策略中 cache-aside、write-through、write-behind 如何取舍？",
      "消息队列积压时，如何判断是生产过快、消费过慢还是下游故障？",
      "接口超时后客户端重试，服务端如何保证不会重复扣款或重复创建资源？",
      "Redis 主从切换期间分布式锁可能出现什么问题？如何用 fencing token 兜底？",
      "读写分离场景下，用户刚写入就读取旧数据，如何按业务分级处理？",
      "如何设计一个高可用配置中心，保证配置发布、回滚和客户端缓存一致？",
      "服务雪崩时，限流、熔断、隔离舱和降级的触发顺序如何设计？",
      "分库分表后需要按非分片键查询，如何设计二级索引或搜索同步？",
      "热点活动导致单个 Redis key 极热，如何拆 key、预热和降级？"
    ]
  },
  {
    roleId: "backend_high_concurrency",
    category: "backend_java",
    sourceIds: ["java-guide", "advanced-java", "teamlead-java"],
    questions: [
      "线上线程池队列持续增长但 CPU 不高，可能是什么问题？",
      "CompletableFuture 默认线程池使用不当会影响哪些业务链路？",
      "JVM Full GC 频繁时，如何结合堆转储、GC 日志和对象分配定位？",
      "volatile 能保证可见性，为什么不能保证 i++ 原子性？",
      "ReentrantLock 的公平锁和非公平锁如何影响吞吐和尾延迟？",
      "Java 服务中连接池泄漏如何定位，如何用超时和监控兜底？",
      "Spring 事务注解失效的常见原因有哪些？",
      "HashMap 变成红黑树的条件是什么，为什么不是一开始就用树？",
      "Java 内存泄漏不一定表现为 OOM，可能先体现在哪些指标？",
      "如何设计 JVM 参数变更的灰度和回滚？"
    ]
  },
  {
    roleId: "backend_high_concurrency",
    category: "backend_go",
    sourceIds: ["go-docs", "go-interview", "sharpskill-go"],
    questions: [
      "Go 服务中 goroutine 数量持续上涨但 QPS 不变，如何定位泄漏点？",
      "select 中 default 分支导致忙等时，CPU 和延迟会出现什么现象？",
      "context 超时设置过短或过长分别会带来什么问题？",
      "worker pool 如何处理任务失败、取消和结果收集？",
      "Go map 迭代顺序不稳定会如何影响需要确定性的业务？",
      "pprof heap profile 显示大量小对象，如何从代码和 GC 参数两侧优化？",
      "channel close 应由发送方还是接收方负责？复杂场景如何避免 panic？",
      "sync.Pool 适合什么场景，什么时候反而会让代码更难维护？",
      "Go HTTP 服务优雅停机时如何处理长连接、后台任务和下游请求？",
      "race detector 能发现什么，不能证明什么？"
    ]
  },
  {
    roleId: "frontend_react_ts",
    category: "frontend_react",
    sourceIds: ["react-docs", "greatfrontend", "frontend-handbook"],
    questions: [
      "设计一个复杂表单引擎时，字段依赖、异步校验和局部重渲染如何处理？",
      "React 中 stale closure 导致请求参数旧值，如何定位和修复？",
      "大型列表中每个 cell 都是复杂组件，如何避免滚动卡顿？",
      "组件库如何同时支持受控/非受控、主题、可访问性和树摇优化？",
      "React Server Components 改变了哪些数据获取和 bundle 设计？",
      "错误边界捕获不到异步错误时，监控 SDK 如何兜底？",
      "Context 被滥用导致页面大范围重渲染，如何用 selector 或外部 store 优化？",
      "自定义 hook 内部发请求，如何处理取消、重试、缓存和竞态？",
      "前端权限路由如何防止只做 UI 隐藏而没有真正权限校验？",
      "如何设计一个低代码渲染器的 schema 协议和扩展机制？"
    ]
  },
  {
    roleId: "frontend_react_ts",
    category: "frontend_browser",
    sourceIds: ["mdn", "frontend-handbook", "zen-frontend"],
    questions: [
      "首屏 LCP 高，如何从资源、渲染、服务端和客户端四个方向排查？",
      "INP 高但 bundle 不大，可能是哪些交互长任务导致？",
      "图片懒加载改善首屏但影响用户滚动体验，如何设计阈值和占位？",
      "CSP 上线后第三方脚本失效，如何兼顾安全和业务可用？",
      "localStorage、sessionStorage、cookie 和 IndexedDB 在安全和容量上如何选择？",
      "浏览器缓存导致用户拿到旧 bundle，如何设计文件指纹和回滚策略？",
      "前端监控上报失败时，如何做离线缓存和采样？",
      "跨域请求带 cookie，需要哪些浏览器和服务端配置？",
      "Web Worker 处理大计算时，序列化成本如何影响收益？",
      "CLS 问题常见于哪些组件，如何从布局稳定性上预防？"
    ]
  },
  {
    roleId: "frontend_react_ts",
    category: "frontend_typescript",
    sourceIds: ["typescript-handbook", "greatfrontend"],
    questions: [
      "如何给通用 Table 组件设计 columns 泛型，使 render 拿到正确行类型？",
      "unknown、any、never 在工程中的正确使用边界是什么？",
      "条件类型分布式行为在 union 上为什么容易踩坑？",
      "如何用类型守卫把 API 响应从 unknown 收窄到业务类型？",
      "组件 props 中互斥字段如何用 TypeScript 表达？",
      "如何设计一个类型安全的事件总线或命令总线？",
      "泛型默认值和约束如何帮助组件库减少显式类型参数？",
      "as const 对字面量类型推断有什么作用？",
      "如何给异步请求状态建模，避免 loading/error/data 不一致？",
      "类型体操过度会带来什么维护成本，如何判断该退回运行时校验？"
    ]
  },
  {
    roleId: "operator_cuda",
    category: "operator_performance",
    sourceIds: ["nsight-compute", "cuda-docs", "mlsys"],
    questions: [
      "一个 LayerNorm 自定义算子比 PyTorch 原生慢，如何用 profile 判断瓶颈是访存、归约还是 launch overhead？",
      "FlashAttention 风格融合算子在短序列上收益不明显，你会如何设计 shape 分桶和 fallback？",
      "线上模型某个 custom op 在 A100 正常、L20 延迟抖动，你会检查哪些架构和编译差异？",
      "算子优化把 FP32 换成 half 后少量样本误差放大，如何建立数值回归门禁？",
      "Triton kernel 改了 block size 后吞吐提升但显存占用变大，如何判断是否值得上线？",
      "端到端推理中单算子快了 30% 但整体只快 2%，你会如何解释并继续优化？",
      "多 stream 并发下 kernel 排队严重，如何定位是依赖、同步还是资源占用问题？",
      "算子支持 dynamic shape 后 profile 变差，如何用 specialization 和缓存降低损耗？"
    ]
  },
  {
    roleId: "operator_cuda",
    category: "operator_framework",
    sourceIds: ["pytorch-extension", "triton-docs"],
    questions: [
      "设计一个 PyTorch 自定义 RMSNorm 算子：forward、backward、dtype、shape 和测试怎么组织？",
      "自定义算子线上出现非法内存访问，如何从输入校验、边界、异步错误和最小复现定位？",
      "算子融合要接入推理引擎插件，如何设计接口、版本和回退路径？",
      "多个模型共享同一个自定义算子库，如何做 ABI 兼容、灰度和回滚？",
      "候选人说算子快了一倍，你如何追问 benchmark 是否可信？",
      "一个 reduce kernel 在小 batch 下慢，如何考虑 persistent kernel、融合或直接回退框架算子？",
      "训练场景需要 backward，推理场景只要 forward，代码和测试如何避免混乱？",
      "跨平台支持 CUDA 和 ROCm 时，算子实现和 CI 需要怎么设计？"
    ]
  },
  {
    roleId: "sre_devops",
    category: "devops_kubernetes",
    sourceIds: ["kubernetes-docs", "sre-book"],
    questions: [
      "一次 Kubernetes 滚动发布后错误率升高但只有 5% 流量受影响，你如何定位和回滚？",
      "某服务 Pod 频繁 OOMKilled，如何从 limit、heap、cache、请求分布和泄漏路径定位？",
      "集群节点 NotReady 导致服务容量下降，如何止血、迁移和复盘？",
      "HPA 扩容滞后导致峰值打满，如何改指标、预扩容和限流策略？",
      "GPU 训练任务和在线推理混部互相影响，SRE 如何设计隔离和调度？",
      "Ingress 层出现大量 502，如何区分上游健康、连接池、超时和网关配置问题？",
      "配置发布导致全站故障，如何设计配置校验、灰度和自动回滚？",
      "多集群流量切换时 DNS 缓存导致部分用户仍打旧集群，如何处理？"
    ]
  },
  {
    roleId: "sre_devops",
    category: "devops_observability",
    sourceIds: ["prometheus-docs", "opentelemetry-docs", "sre-book"],
    questions: [
      "设计一个支付核心链路的 SLO：SLI、错误预算、告警和发布闸门怎么定？",
      "告警数量很多但值班无法行动，你会如何重构告警分级和去重？",
      "一次接口 P99 升高只在部分租户出现，如何设计指标标签和 trace 采样定位？",
      "日志量暴涨拖垮存储，如何做采样、脱敏、索引和保留策略？",
      "压测结果很好但线上峰值崩溃，如何复盘压测模型和容量预测缺口？",
      "事故复盘中团队只想追责个人，SRE 如何推动系统性改进？",
      "如何把成本异常也做成可观测性问题，而不是月底看账单？",
      "服务依赖链很长，如何设计 dashboard 让一线值班快速找到故障域？"
    ]
  },
  {
    roleId: "system_architect",
    category: "architecture_system",
    sourceIds: ["system-design-primer", "ddia", "microservices-patterns"],
    questions: [
      "设计一个千万 DAU 消息通知系统，如何拆用户偏好、路由、限流、重试和去重？",
      "订单系统从单体拆微服务后，一致性和查询复杂度上升，如何重构边界？",
      "一个读多写少的配置中心如何设计推送、缓存、回滚和审计？",
      "多租户 SaaS 平台如何设计租户隔离、配额、计费和数据迁移？",
      "实时 Feed 系统应选择推、拉还是混合模式，如何做容量估算？",
      "业务要求强一致但跨地域部署，架构师如何拆需求并给出替代方案？",
      "遗留系统要上云，如何分阶段迁移数据库、流量和发布系统？",
      "核心接口依赖第三方不稳定，如何用架构手段降低故障放大？"
    ]
  },
  {
    roleId: "system_architect",
    category: "architecture_governance",
    sourceIds: ["sre-book", "cloud-architecture", "system-design-primer"],
    questions: [
      "多个团队重复造网关、任务调度和权限系统，架构治理如何推进统一而不拖慢业务？",
      "技术选型已经上线但成本过高，如何组织迁移和退出机制？",
      "架构评审中候选人只画组件图，如何追问容量、故障和演进证据？",
      "如何建立服务分级标准，让高等级服务具备更严格的发布和监控要求？",
      "公共平台能力被业务抱怨难用，架构师如何从产品化角度改进？",
      "一次跨团队故障暴露出契约不清，如何用 API、事件和 SLA 治理？",
      "如何判断一个系统应该重写、局部重构还是继续治理？",
      "架构路线图如何绑定业务里程碑、风险和可量化收益？"
    ]
  },
  {
    roleId: "database_engineer",
    category: "database_mysql",
    sourceIds: ["mysql-docs", "ddia"],
    questions: [
      "线上慢 SQL 只在高峰期出现，如何从执行计划、锁等待、Buffer Pool 和参数嗅探定位？",
      "订单表 20 亿行需要新增字段和索引，如何设计低风险 DDL 和回滚？",
      "热点库存行更新导致大量锁等待，数据库和业务两侧有哪些改造路径？",
      "读写分离后用户刚下单查不到订单，如何按业务场景保证读己之写？",
      "主从延迟突然升高，如何区分大事务、IO、网络和从库查询冲突？",
      "一个 SQL 走错索引，如何判断是统计信息、数据倾斜还是查询写法问题？",
      "数据库连接数打满导致雪崩，连接池、限流和降级如何配合？",
      "binlog 增量同步到搜索系统出现丢数据，如何设计校验和补偿？"
    ]
  },
  {
    roleId: "database_engineer",
    category: "database_distributed",
    sourceIds: ["ddia", "tidb-docs", "cockroachdb-docs"],
    questions: [
      "设计一个分布式订单数据库：分片键、全局 ID、二级索引和跨分片查询如何处理？",
      "数据 rebalance 期间 P99 升高，如何限速、调度和保护在线业务？",
      "跨地域强一致写入太慢，如何向业务解释并给出可用性/一致性方案？",
      "分布式事务提交中协调者故障，如何分析不确定状态和恢复流程？",
      "某个租户写入量暴涨形成热点分片，如何发现、迁移和限流？",
      "灾备切换后发现少量数据不一致，如何做校验、回放和复盘？",
      "HTAP 系统中 OLAP 查询影响 OLTP 延迟，如何做资源隔离和调度？",
      "全局二级索引更新失败，如何保证查询结果和主表状态最终一致？"
    ]
  }
];

function scenarioAnswerKey(category: KnowledgeCategory): string[] {
  if (category.startsWith("operator")) {
    return ["先明确目标 shape、硬件、精度和端到端瓶颈，再用 profile 数据判断访存/计算/调度瓶颈。", "需要覆盖 benchmark、数值回归、fallback、灰度和线上风险。"];
  }
  if (category.startsWith("devops")) {
    return ["先按用户影响、SLO、故障域和变更记录止血，再用日志/指标/trace 定位。", "需要说明告警、自动化恢复、容量规划和复盘治理。"];
  }
  if (category.startsWith("architecture")) {
    return ["先做业务目标、容量和一致性假设，再拆系统边界、数据流、失败模式和演进阶段。", "需要说明治理、成本、安全、可观测性和组织落地。"];
  }
  if (category.startsWith("database")) {
    return ["先定位 SQL/事务/锁/复制/存储瓶颈，再给索引、拆分、参数、迁移和回滚方案。", "需要覆盖数据校验、容量风险和业务降级。"];
  }
  if (category.startsWith("frontend")) {
    return ["先明确用户流程和性能/质量目标，再拆组件、状态、数据请求、错误处理和监控。", "需要给出指标、边界、降级和可维护性取舍。"];
  }
  if (category.startsWith("backend")) {
    return ["先做容量和一致性假设，再拆 API、数据模型、缓存/MQ/DB 链路、幂等和故障恢复。", "需要说明压测、监控、限流熔断和回滚。"];
  }
  if (category.startsWith("ai_infra")) {
    return ["先拆训练/推理链路和资源约束，再给容量、调度、缓存、监控和故障恢复方案。", "需要覆盖 P99、吞吐、成本、GPU 利用率和多租户隔离。"];
  }
  if (category.startsWith("pretraining") || category === "transformer_foundation") {
    return ["先提出数据、模型或训练假设，再用小规模实验、曲线和分项评测验证。", "需要说明污染、稳定性、吞吐和可复现风险。"];
  }
  return ["先拆检索、工具、生成、评测和安全链路，再给指标和失败归因。", "需要说明线上 badcase、权限隔离、延迟成本和回滚策略。"];
}

function categoryPriorityForPhase(phase: InterviewPhase, roleId = "post_training_algorithm"): KnowledgeCategory[] {
  if (roleId === "rag_agent_algorithm") {
    return ["rag_retrieval", "agent_tooling", "evaluation", "serving_deployment", "transformer_foundation"];
  }
  if (roleId === "pretraining_algorithm") {
    return ["pretraining_data", "pretraining_system", "transformer_foundation", "training_system", "evaluation"];
  }
  if (roleId === "ai_infra") {
    return ["ai_infra_serving", "ai_infra_training", "ai_infra_observability", "training_system", "serving_deployment"];
  }
  if (roleId === "backend_high_concurrency") {
    return ["backend_distributed", "backend_java", "backend_go"];
  }
  if (roleId === "frontend_react_ts") {
    return ["frontend_react", "frontend_javascript", "frontend_browser", "frontend_typescript"];
  }
  if (roleId === "operator_cuda") {
    return ["operator_cuda", "operator_framework", "operator_performance", "training_system", "serving_deployment"];
  }
  if (roleId === "sre_devops") {
    return ["devops_observability", "devops_kubernetes", "devops_linux", "backend_distributed", "serving_deployment"];
  }
  if (roleId === "system_architect") {
    return ["architecture_system", "architecture_domain", "architecture_governance", "backend_distributed", "ai_infra_observability"];
  }
  if (roleId === "database_engineer") {
    return ["database_mysql", "database_postgres", "database_distributed", "backend_distributed", "devops_observability"];
  }
  const map: Record<InterviewPhase, KnowledgeCategory[]> = {
    opening_self_intro: ["sft_data", "preference_optimization", "evaluation", "peft_lora"],
    resume_anchor: ["sft_data", "preference_optimization", "evaluation", "training_system"],
    project_deep_dive: ["sft_data", "evaluation", "preference_optimization", "training_system", "serving_deployment"],
    paper_deep_dive: ["preference_optimization", "rlhf_reward", "peft_lora", "transformer_foundation"],
    fundamentals_bridge: [
      "machine_learning_foundation",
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
