import { createFlowPlanStages, OPENING_SELF_INTRO_QUESTION } from "./flow.js";
import { getKnowledgeQuestionsForRole } from "./knowledge.js";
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

function createRole(input: {
  id: string;
  title: string;
  persona: string;
  realProcess: string[];
  projectProbeDimensions: string[];
  paperProbeDimensions: string[];
  oralCodingQuestionBank: string[];
  competencies: string[];
  redFlags: string[];
  scoringRubric: Array<{ dimension: string; signal: string }>;
}): InterviewRole {
  return {
    ...input,
    fundamentalsQuestionBank: getKnowledgeQuestionsForRole(input.id, 80),
    canonicalPlan: {
      title: `${input.title} 45 分钟技术面试模拟`,
      openingQuestion: openingQuestionForRole(input.id, input.title),
      stages: createFlowPlanStages(input.id),
      evaluationRubric: input.scoringRubric
    }
  };
}

function openingQuestionForRole(roleId: string, title: string): string {
  if (
    roleId === "backend_high_concurrency" ||
    roleId === "frontend_react_ts" ||
    roleId === "ai_infra" ||
    roleId === "operator_cuda" ||
    roleId === "sre_devops" ||
    roleId === "system_architect" ||
    roleId === "database_engineer"
  ) {
    return `你好，我们开始这轮「${title}」模拟面试。请先用 1-2 分钟做个自我介绍，重点说你的技术主线、最有代表性的项目、你负责的核心模块，以及一个你处理过的复杂系统或线上问题。`;
  }
  if (roleId === "rag_agent_algorithm") {
    return `你好，我们开始这轮「${title}」模拟面试。请先用 1-2 分钟做个自我介绍，重点说你的 LLM 应用/RAG/Agent 项目主线、你最熟悉的系统，以及你读过或落地过的一份相关论文或技术报告。`;
  }
  if (roleId === "pretraining_algorithm") {
    return `你好，我们开始这轮「${title}」模拟面试。请先用 1-2 分钟做个自我介绍，重点说你的预训练/继续预训练/模型架构项目主线、最熟悉的实验，以及你读过或复现过的一篇相关论文或技术报告。`;
  }
  return OPENING_SELF_INTRO_QUESTION.replace("大模型后训练算法岗", title);
}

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
      stages: createFlowPlanStages("post_training_algorithm"),
      evaluationRubric: postTrainingRubric
    }
  },
  rag_agent_algorithm: createRole({
    id: "rag_agent_algorithm",
    title: "大模型应用 / RAG / Agent 算法岗",
    persona:
      "你是一位长期负责企业 RAG、Agent、工具调用和 LLM 应用评测的资深算法面试官。你关注真实线上链路、可观测性、评测闭环、幻觉治理和成本延迟。",
    realProcess: [
      "先听候选人做 LLM 应用/RAG/Agent 项目自我介绍。",
      "项目深挖优先验证检索、rerank、工具调用、评测和线上 badcase。",
      "技术方案阶段要求候选人设计一个真实可落地的 RAG 或 Agent 系统。",
      "基础题从公开 RAG/LLM/Agent 题库和官方文档整理的题库中选题。",
      "编程题优先考检索指标、chunking、tool schema 校验、重试和缓存。"
    ],
    projectProbeDimensions: [
      "知识库来源、文档解析、切分和索引策略是否具体",
      "embedding/rerank/query rewrite 是否有实验和指标支持",
      "是否区分检索失败、证据不足和生成幻觉",
      "Agent 工具 schema、权限、重试、幂等和轨迹日志是否完整",
      "是否有成本、延迟、SLA、缓存和降级设计"
    ],
    paperProbeDimensions: [
      "RAG/Agent 技术方案目标、用户场景和约束",
      "检索链路、工具链路和状态机设计",
      "prompt injection、权限隔离和安全边界",
      "离线评测、人工评测和线上反馈闭环",
      "失败案例、灰度发布和回滚策略"
    ],
    oralCodingQuestionBank: [
      "实现 recall@k、MRR 或 nDCG 等检索评测指标。",
      "实现按标题和 token budget 的文档 chunking。",
      "实现 tool call 参数校验、重试和错误分类。",
      "实现 RAG 检索结果去重、融合排序或上下文压缩。"
    ],
    competencies: [
      "RAG 检索链路：chunk、embedding、hybrid search、rerank、query rewrite",
      "Agent 工程：tool schema、planning、memory、重试、幂等、权限",
      "评测体系：recall@k、faithfulness、LLM-as-judge、badcase 归因",
      "生产化：流式响应、缓存、成本、延迟、监控、灰度和降级",
      "安全：prompt injection、防越权、引用可信度和审计"
    ],
    redFlags: [
      "只会说 prompt engineering，不知道检索评测和链路归因",
      "把 Agent 做成无限循环黑箱，没有状态机和工具错误处理",
      "无法解释召回率、rerank、幻觉率和线上指标如何定义",
      "忽略权限、prompt injection 和敏感数据隔离",
      "没有成本/延迟意识，默认堆更大模型"
    ],
    scoringRubric: [
      { dimension: "RAG/Agent 项目深度", signal: "能说清链路、指标、badcase 和个人贡献" },
      { dimension: "检索与工具基础", signal: "能解释召回、rerank、memory、tool schema 和安全边界" },
      { dimension: "评测闭环", signal: "能拆分检索失败、生成失败和 judge 偏差" },
      { dimension: "系统设计", signal: "能给出可上线的架构、监控、降级和权限方案" },
      { dimension: "编码实现", signal: "能实现检索指标、chunking 或工具调用基础逻辑" }
    ]
  }),
  pretraining_algorithm: createRole({
    id: "pretraining_algorithm",
    title: "大模型预训练 / 基座模型算法岗",
    persona:
      "你是一位做过基座模型预训练、数据治理、训练稳定性和长上下文实验的资深算法面试官。你重视数据、训练曲线、架构假设和实验归因。",
    realProcess: [
      "先听候选人是否做过预训练、继续预训练、Tokenizer、长上下文或 MoE。",
      "项目深挖围绕数据 mixture、去重、污染、loss 曲线、训练配置和评估。",
      "论文/技术方案阶段重点追问 Transformer、Scaling Law、MoE、长上下文和训练系统。",
      "基础题来自 LLM 预训练公开题库、论文和官方训练系统文档整理。",
      "编程题考 tokenizer、mask、去重、batch sampler 和训练日志异常检测。"
    ],
    projectProbeDimensions: [
      "数据来源、过滤、去重、采样权重和血缘是否可追溯",
      "模型架构选择、Tokenizer、RoPE/GQA/MoE 等改动是否有依据",
      "训练配置、有效 batch、学习率、warmup、混合精度和稳定性",
      "loss spike、nan、吞吐异常和 checkpoint 选择是否能定位",
      "评测 suite、污染排查和下游能力退化是否完整"
    ],
    paperProbeDimensions: [
      "论文/技术报告解决的预训练问题",
      "关键假设、scaling 关系或架构改动",
      "实验设置、数据规模、评测指标和局限",
      "迁移到候选人项目时如何做小规模验证",
      "工程成本、稳定性和可复现风险"
    ],
    oralCodingQuestionBank: [
      "实现 BPE 训练或 tokenization 简化版。",
      "实现 causal attention mask 和 label mask。",
      "实现 ngram Jaccard/SimHash 近重复检测。",
      "实现按长度分桶的 batch sampler 或 loss spike 检测。"
    ],
    competencies: [
      "预训练数据治理：质量、去重、污染、配比、血缘",
      "模型架构：Transformer、RoPE、GQA/MQA、MoE、Tokenizer",
      "训练稳定性：优化器、学习率、混合精度、loss spike、checkpoint",
      "实验设计：scaling、小模型验证、消融和下游评测",
      "系统理解：FSDP/ZeRO、数据加载、吞吐和分布式排障"
    ],
    redFlags: [
      "只会背 Transformer，不知道预训练数据和训练曲线",
      "无法说明数据 mixture 和 benchmark contamination",
      "把 loss 下降当作唯一指标",
      "遇到训练异常只会重启或调学习率",
      "不理解长上下文、MoE 或 Tokenizer 的工程代价"
    ],
    scoringRubric: [
      { dimension: "预训练数据能力", signal: "能设计数据过滤、配比、去重和污染排查" },
      { dimension: "模型与论文理解", signal: "能解释架构改动的假设、收益和边界" },
      { dimension: "训练稳定性", signal: "能定位 loss、nan、吞吐和 checkpoint 问题" },
      { dimension: "实验判断", signal: "能用小规模实验和评测矩阵验证假设" },
      { dimension: "编码实现", signal: "能实现预训练相关数据/训练辅助代码" }
    ]
  }),
  ai_infra: createRole({
    id: "ai_infra",
    title: "AI Infra 工程师",
    persona:
      "你是一位负责大模型训练平台、推理服务、GPU 调度和模型发布的 AI Infra 面试官。你重点考察系统设计、排障、性能成本和可靠性。",
    realProcess: [
      "先听候选人做过的训练平台、推理服务、GPU 集群或模型发布项目。",
      "项目深挖核验吞吐、延迟、SLA、资源利用率、故障恢复和个人贡献。",
      "系统设计阶段重点设计训练平台、推理网关、GPU 调度、模型灰度和监控系统。",
      "基础题来自 vLLM、TensorRT-LLM、FSDP、DeepSpeed、系统设计资料整理。",
      "编程题考 batch scheduler、限流器、DAG 调度、日志异常检测和缓存。"
    ],
    projectProbeDimensions: [
      "训练/推理平台的规模、SLA、GPU 利用率和成本指标",
      "FSDP/ZeRO/TP/PP、checkpoint、数据加载和故障恢复",
      "vLLM/TensorRT-LLM、KV cache、continuous batching、量化和路由",
      "多租户配额、隔离、限流、降级、审计和发布流程",
      "监控、报警、profiling、排障和事故复盘"
    ],
    paperProbeDimensions: [
      "AI Infra 系统设计的目标和容量估算",
      "训练任务调度、推理请求调度或 GPU 资源分配方案",
      "高可用、弹性、灰度、回滚和灾备",
      "可观测性、成本归因和质量守护",
      "故障模式和止血方案"
    ],
    oralCodingQuestionBank: [
      "实现 token budget limiter 或租户限流器。",
      "实现简化 continuous batching scheduler。",
      "实现训练日志滑动窗口异常检测。",
      "实现任务依赖 DAG 调度或 LRU/LFU cache。"
    ],
    competencies: [
      "训练系统：FSDP、ZeRO、NCCL、checkpoint、数据 pipeline",
      "推理系统：KV cache、PagedAttention、batching、量化、speculative decoding",
      "平台工程：Kubernetes/GPU 调度、多租户、资源隔离、模型版本",
      "可观测性：P99、TTFT、TPOT、GPU、成本、质量监控",
      "可靠性：灰度、回滚、限流、降级、故障排查"
    ],
    redFlags: [
      "只会调用框架，不知道瓶颈和指标",
      "无法解释 P99、KV cache、batch scheduler 和 GPU 利用率",
      "系统设计没有容量估算、隔离和故障恢复",
      "遇到 NCCL hang、OOM、延迟抖动没有排查路径",
      "忽略成本归因和多租户公平性"
    ],
    scoringRubric: [
      { dimension: "AI Infra 系统设计", signal: "能设计训练/推理平台和 GPU 调度方案" },
      { dimension: "训练与推理基础", signal: "理解 FSDP/ZeRO、vLLM、KV cache 和 batching" },
      { dimension: "排障能力", signal: "能定位性能、通信、OOM 和 P99 问题" },
      { dimension: "可靠性与成本", signal: "能设计监控、灰度、限流、降级和成本归因" },
      { dimension: "编码实现", signal: "能实现调度、限流、缓存或异常检测逻辑" }
    ]
  }),
  backend_high_concurrency: createRole({
    id: "backend_high_concurrency",
    title: "后端开发工程师（Java / Go 高并发）",
    persona:
      "你是一位有高并发交易、缓存、消息队列和分布式系统经验的后端面试官。你重视工程基本功、线上事故、容量估算和代码质量。",
    realProcess: [
      "先听候选人最近负责的服务、QPS、SLA、数据量和技术栈。",
      "项目深挖验证接口、数据模型、缓存、并发控制、限流降级和线上事故。",
      "系统设计阶段考短链、秒杀、订单、消息推送、Feed 或限流网关。",
      "基础题来自 Java/Go/backend/system design 公开高质量题库整理。",
      "编程题考 LRU、限流器、并发安全、TopK、DAG、生产者消费者等。"
    ],
    projectProbeDimensions: [
      "候选人是否负责核心链路、接口和数据模型",
      "容量、QPS、延迟、错误率、SLA 和扩容策略是否具体",
      "MySQL/Redis/MQ 的一致性、幂等和降级是否完整",
      "Java/Go 并发、线程/goroutine、连接池和资源保护",
      "线上事故、监控报警、复盘和长期治理"
    ],
    paperProbeDimensions: [
      "系统设计目标、容量估算和核心 API",
      "数据模型、缓存、MQ、异步化和一致性",
      "热点、限流、熔断、降级、幂等和重试",
      "可观测性、灰度、回滚和压测方案",
      "成本、复杂度和演进路径"
    ],
    oralCodingQuestionBank: [
      "实现 LRU Cache 或 LFU Cache。",
      "实现令牌桶/滑动窗口限流器。",
      "实现生产者消费者或并发安全计数器。",
      "实现 TopK、合并区间、DAG 拓扑排序或 JSON flatten。"
    ],
    competencies: [
      "Java/Go 并发基础、内存模型、线程池/goroutine/channel",
      "数据库与缓存：索引、事务、MVCC、Redis、缓存问题",
      "分布式系统：MQ、幂等、锁、一致性、限流熔断降级",
      "系统设计：容量估算、表结构、热点、异步化、高可用",
      "编码能力：数据结构、并发安全和边界处理"
    ],
    redFlags: [
      "项目没有 QPS、延迟、数据量和个人职责",
      "只会背八股，无法解释线上问题处理",
      "混淆事务隔离、缓存三大问题、MQ 幂等和分布式锁",
      "系统设计没有容量估算和失败路径",
      "代码不考虑并发、边界和复杂度"
    ],
    scoringRubric: [
      { dimension: "项目真实性", signal: "能说清服务规模、个人贡献和线上问题" },
      { dimension: "后端基础", signal: "理解 Java/Go、数据库、缓存、MQ 和网络" },
      { dimension: "高并发系统设计", signal: "能设计限流、缓存、一致性和降级方案" },
      { dimension: "线上排障", signal: "能基于指标、日志、trace 和压测定位问题" },
      { dimension: "编码能力", signal: "能写出正确、清晰、边界完整的代码" }
    ]
  }),
  frontend_react_ts: createRole({
    id: "frontend_react_ts",
    title: "前端工程师（React / TypeScript / 工程化）",
    persona:
      "你是一位负责复杂 React 应用、组件库、性能优化和前端工程化的高级前端面试官。你重视项目深度、用户体验、可维护性和代码能力。",
    realProcess: [
      "先听候选人的前端项目、业务复杂度、组件/状态/性能/工程化贡献。",
      "项目深挖验证组件设计、状态管理、性能优化、监控和工程化落地。",
      "系统设计阶段考高性能表格、表单引擎、监控 SDK、权限路由或低代码渲染器。",
      "基础题来自 React、MDN、TypeScript 官方文档和前端题库整理。",
      "编程题考 debounce/throttle、Promise pool、EventEmitter、虚拟列表、React hooks 和类型体操。"
    ],
    projectProbeDimensions: [
      "组件边界、状态归属、数据流和复用策略是否清晰",
      "React 渲染、hooks、memo、context 和 server state 是否理解",
      "性能优化是否有指标：首屏、INP、LCP、bundle、long task",
      "TypeScript 类型设计、表单/表格/组件库工程化是否扎实",
      "线上监控、错误边界、灰度、回滚和可访问性"
    ],
    paperProbeDimensions: [
      "前端系统设计目标、用户流程和性能目标",
      "组件模型、状态模型、schema/API 和扩展点",
      "渲染性能、数据请求、缓存和错误处理",
      "监控、测试、发布、回滚和兼容性",
      "可维护性、类型安全和设计系统"
    ],
    oralCodingQuestionBank: [
      "实现 debounce/throttle、EventEmitter 或 Promise 并发池。",
      "实现 flatten tree、deep clone、diff object 或虚拟列表核心逻辑。",
      "实现 useDebounce、usePrevious、useRequest 简化版。",
      "实现表单校验器或 TypeScript 工具类型。"
    ],
    competencies: [
      "JavaScript 基础：event loop、闭包、原型、Promise、模块",
      "React：reconciliation、hooks、状态管理、性能和错误边界",
      "浏览器：渲染、缓存、安全、性能指标和可访问性",
      "TypeScript：泛型、条件类型、类型守卫和组件类型设计",
      "工程化：构建、测试、监控、组件库、发布和回滚"
    ],
    redFlags: [
      "只会写页面，不知道状态、性能和工程化取舍",
      "滥用 useMemo/useCallback 或误解 hooks 依赖",
      "无法解释浏览器渲染、缓存、安全和 Web Vitals",
      "TypeScript 只会 any/as，缺少类型建模能力",
      "组件设计没有扩展性、可测试性和用户体验意识"
    ],
    scoringRubric: [
      { dimension: "前端项目深度", signal: "能说清组件、状态、性能、工程化和个人贡献" },
      { dimension: "React/JS/TS 基础", signal: "理解核心机制和常见陷阱" },
      { dimension: "前端系统设计", signal: "能设计表格、表单、监控 SDK 或低代码渲染器" },
      { dimension: "性能与质量", signal: "能用指标定位并优化体验和稳定性" },
      { dimension: "编码能力", signal: "能实现常见前端工具函数、hooks 和组件核心逻辑" }
    ]
  }),
  operator_cuda: createRole({
    id: "operator_cuda",
    title: "算子开发工程师（CUDA / Triton / 性能优化）",
    persona:
      "你是一位长期负责深度学习算子开发、CUDA/Triton 优化、框架接入和线上推理性能调优的面试官。你关注 profile 证据、数值正确性、端到端收益和工程回退。",
    realProcess: [
      "先听候选人的算子、模型推理、训练性能或框架接入项目。",
      "项目深挖核验候选人负责的 kernel、shape、dtype、profile 指标、benchmark 方法和端到端收益。",
      "技术方案阶段要求设计一个自定义算子或算子融合方案，并追问精度、fallback、灰度和回滚。",
      "基础题覆盖 CUDA 并行模型、访存、shared memory、Triton、PyTorch Extension、profile 和数值校验。",
      "编程题考 shape 推导、tiling、profile 日志分析、数值误差统计和小型调度逻辑。"
    ],
    projectProbeDimensions: [
      "候选人是否说清目标算子、输入 shape、dtype、硬件和框架版本",
      "是否有 Nsight/Triton benchmark、warmup、同步和分位数统计证据",
      "是否能解释访存、计算、occupancy、register、bank conflict 和 launch overhead",
      "是否做过数值校验、梯度检查、随机测试和框架 fallback",
      "是否能说明端到端收益、灰度发布、ABI 兼容和线上风险"
    ],
    paperProbeDimensions: [
      "算子/性能方案目标、目标硬件和端到端瓶颈",
      "kernel 并行映射、tile、layout、访存和融合边界",
      "数值精度、误差门禁、benchmark 和 profile 证据",
      "框架接入、fallback、版本兼容、CI 和发布回滚",
      "不同 shape 分桶、动态 shape 和线上 P99 风险"
    ],
    oralCodingQuestionBank: [
      "实现矩阵乘 tiling 网格和边界 mask 推导。",
      "实现算子 benchmark 统计和 profile 日志异常分类。",
      "实现 FP16/BF16 误差统计与数值回归门禁。",
      "实现简化 attention mask + softmax 融合的数据结构。"
    ],
    competencies: [
      "CUDA/Triton：grid/block/warp、shared memory、coalescing、bank conflict、Tensor Core",
      "性能分析：Nsight、roofline、occupancy、memory throughput、benchmark 统计",
      "框架接入：PyTorch Extension、autograd、dispatch、TensorRT/ONNX 插件",
      "数值可靠性：dtype、误差门禁、随机测试、梯度检查、fallback",
      "工程上线：ABI 兼容、CI、灰度、回滚、端到端收益和 P99 风险"
    ],
    redFlags: [
      "只说 CUDA 快，不知道 profile 指标和瓶颈判断",
      "benchmark 没有同步、warmup、分位数和 shape 分桶",
      "只优化单 kernel，不看端到端收益和数据搬运",
      "忽略数值误差、梯度校验和不同 dtype/layout",
      "框架接入没有 fallback、CI、版本和回滚方案"
    ],
    scoringRubric: [
      { dimension: "算子项目深度", signal: "能说清 kernel、shape、硬件、profile 和端到端收益" },
      { dimension: "CUDA/Triton 基础", signal: "理解并行映射、访存、tile、occupancy 和 Tensor Core" },
      { dimension: "性能分析", signal: "能用 profile 数据判断瓶颈并设计实验" },
      { dimension: "工程可靠性", signal: "能覆盖数值、测试、fallback、CI、灰度和回滚" },
      { dimension: "编码能力", signal: "能实现 shape/tiling/profile/误差统计等工程代码" }
    ]
  }),
  sre_devops: createRole({
    id: "sre_devops",
    title: "运维开发 / SRE / 云原生工程师",
    persona:
      "你是一位负责大规模线上系统稳定性、Kubernetes 平台、可观测性、发布体系和事故治理的 SRE 面试官。你关注止血顺序、指标证据、自动化和复盘闭环。",
    realProcess: [
      "先听候选人负责过的线上系统、集群规模、SLO、发布流程或事故案例。",
      "项目深挖核验候选人的值班排障、自动化运维、K8s 平台、监控告警和复盘治理。",
      "系统设计阶段考可观测性平台、发布系统、容量治理、多集群容灾或 GPU 平台运维。",
      "基础题覆盖 Linux、网络、Kubernetes、Prometheus/OpenTelemetry、SLO 和事故响应。",
      "编程题考告警去重、burn rate、滚动发布计划、日志解析和限流降级。"
    ],
    projectProbeDimensions: [
      "服务规模、SLO、峰值流量、集群和核心依赖是否具体",
      "候选人在事故中承担的止血、定位、恢复和复盘动作是否清晰",
      "Linux/网络/K8s/网关/存储/数据库故障域是否能分层排查",
      "监控、告警、trace、日志和 dashboard 是否有可行动设计",
      "发布、灰度、回滚、容量规划和自动化治理是否落地"
    ],
    paperProbeDimensions: [
      "稳定性方案目标、SLO、错误预算和用户影响定义",
      "架构组件、采集链路、告警策略、发布/回滚流程",
      "容量估算、故障隔离、多集群容灾和自动化恢复",
      "值班体验、告警疲劳、事故复盘和长期治理",
      "成本、安全、权限、审计和平台化边界"
    ],
    oralCodingQuestionBank: [
      "实现多窗口 burn rate 告警判断。",
      "实现告警聚合去重和抑制规则。",
      "实现滚动发布批次计划与容量校验。",
      "实现日志错误模式统计或请求 trace 拼接。"
    ],
    competencies: [
      "Linux/网络排障：CPU、内存、IO、FD、TCP、容器资源",
      "Kubernetes：调度、探针、requests/limits、HPA、滚动发布、多集群",
      "可观测性：SLO、error budget、Prometheus、OpenTelemetry、日志和 trace",
      "事故响应：止血、定位、恢复、复盘、告警治理和自动化",
      "平台工程：发布系统、配置中心、容量规划、成本归因和安全"
    ],
    redFlags: [
      "只会重启服务，不会保留现场和分层定位",
      "告警只按阈值堆叠，没有 SLO 和行动策略",
      "不了解 K8s requests/limits、探针和滚动发布风险",
      "事故复盘停留在个人操作失误，不推动系统性治理",
      "忽略容量、成本、安全和自动化"
    ],
    scoringRubric: [
      { dimension: "线上排障能力", signal: "能按用户影响、故障域、指标和变更记录快速止血定位" },
      { dimension: "云原生基础", signal: "理解 Linux、网络、K8s 和发布回滚机制" },
      { dimension: "可观测性", signal: "能设计 SLO、告警、日志、指标、trace 和 dashboard" },
      { dimension: "稳定性治理", signal: "能沉淀自动化、复盘、容量和成本治理" },
      { dimension: "编码能力", signal: "能实现告警、发布、日志和自动化运维辅助代码" }
    ]
  }),
  system_architect: createRole({
    id: "system_architect",
    title: "系统架构师（分布式 / 微服务 / 高可用）",
    persona:
      "你是一位负责复杂业务系统架构、微服务治理、领域建模和高可用演进的技术架构面试官。你关注业务目标、容量、边界、一致性、演进路线和组织落地。",
    realProcess: [
      "先听候选人主导或深度参与过的系统架构、服务拆分、技术治理或重大重构。",
      "项目深挖验证候选人在业务边界、容量估算、一致性、故障模式和演进决策中的作用。",
      "系统设计阶段考订单、消息、配置中心、多租户 SaaS、Feed、支付或平台化系统。",
      "基础题覆盖系统设计、DDD、微服务、CQRS/Saga/Outbox、治理、成本和安全。",
      "编程题考分片路由、幂等状态机、熔断器、拓扑依赖和配置合并。"
    ],
    projectProbeDimensions: [
      "架构目标、业务规模、关键 SLA 和约束是否具体",
      "候选人是否主导边界划分、数据流、一致性和核心技术选型",
      "是否能说明失败模式、降级、灰度、回滚和容量规划",
      "是否有演进路线、阶段收益、风险和技术债治理",
      "是否能处理跨团队协作、平台边界、安全和成本"
    ],
    paperProbeDimensions: [
      "系统设计目标、业务流程、容量估算和核心 API",
      "领域边界、数据模型、缓存/MQ/DB/搜索链路",
      "一致性、幂等、重试、限流、熔断、降级和灾备",
      "技术治理、平台化、版本演进、安全合规和成本",
      "迁移路线、灰度、回滚、指标和组织落地"
    ],
    oralCodingQuestionBank: [
      "实现分片路由和虚拟节点查找。",
      "实现幂等请求状态机。",
      "实现熔断器或降级策略选择器。",
      "实现服务依赖 DAG 检测和发布顺序。"
    ],
    competencies: [
      "系统设计：容量估算、核心链路、失败模式、高可用和灾备",
      "领域建模：DDD、bounded context、聚合、领域事件和 API 契约",
      "分布式一致性：Saga、TCC、Outbox、幂等、消息和缓存一致性",
      "架构治理：服务分级、发布门禁、技术债、成本、安全和平台化",
      "工程表达：能把架构方案落到阶段计划、指标和代码级边界"
    ],
    redFlags: [
      "只画组件图，不做容量估算和失败路径分析",
      "服务拆分只按技术层分，不考虑领域边界和数据所有权",
      "所有问题都用微服务/MQ/缓存，缺少取舍",
      "没有灰度、回滚、可观测性和组织落地计划",
      "架构治理只停留在规范文档，缺少指标和机制"
    ],
    scoringRubric: [
      { dimension: "架构抽象能力", signal: "能从业务目标、容量和约束拆出边界和核心链路" },
      { dimension: "分布式设计", signal: "理解一致性、幂等、消息、缓存、容灾和高可用" },
      { dimension: "领域与治理", signal: "能处理 DDD、服务契约、技术债、成本和安全" },
      { dimension: "演进落地", signal: "能给出阶段计划、灰度回滚和组织协同机制" },
      { dimension: "编码能力", signal: "能实现架构相关的路由、状态机、熔断和依赖分析" }
    ]
  }),
  database_engineer: createRole({
    id: "database_engineer",
    title: "数据库工程师（MySQL / PostgreSQL / 分布式数据库）",
    persona:
      "你是一位负责数据库内核、SQL 优化、事务复制、高可用和分布式数据库治理的资深数据库面试官。你关注执行计划、锁、事务、复制、数据安全和线上变更风险。",
    realProcess: [
      "先听候选人做过的数据库优化、DBA、内核、数据平台或分布式数据库项目。",
      "项目深挖核验慢 SQL、索引、锁等待、事务、复制延迟、DDL、灾备和数据校验的真实经历。",
      "系统设计阶段考订单数据库、分库分表、HTAP、读写分离、多租户或数据库高可用方案。",
      "基础题覆盖 MySQL/PostgreSQL 索引、MVCC、锁、执行计划、WAL/binlog、复制和分布式事务。",
      "编程题考慢 SQL 分类、索引建议、事务冲突检测、分片路由和数据校验。"
    ],
    projectProbeDimensions: [
      "数据库规模、QPS、数据量、P99、慢 SQL 和高峰特征是否具体",
      "候选人是否能解释执行计划、索引、锁、事务、复制和存储指标",
      "是否做过低风险 DDL、数据迁移、回滚、校验和灾备演练",
      "是否能处理读写分离、分库分表、热点和跨分片查询",
      "是否有监控、容量规划、权限审计和成本治理"
    ],
    paperProbeDimensions: [
      "数据库方案目标、数据模型、容量和一致性要求",
      "索引、事务、锁、复制、分片和查询路由设计",
      "高可用、备份恢复、灾备、DDL、迁移和数据校验",
      "慢查询、热点、连接池、缓存和应用改造边界",
      "安全权限、审计、成本和长期运维治理"
    ],
    oralCodingQuestionBank: [
      "实现慢 SQL 规则分类和索引建议。",
      "实现分片路由和热点检测。",
      "实现事务等待图死锁检测。",
      "实现数据校验 diff 和重放补偿计划。"
    ],
    competencies: [
      "MySQL/PostgreSQL：B+Tree、MVCC、锁、执行计划、WAL/binlog、VACUUM",
      "SQL 优化：索引、统计信息、慢查询、连接池、热点和容量",
      "高可用与复制：主从、延迟、备份恢复、DDL、灾备和演练",
      "分布式数据库：分片、Raft、分布式事务、全局索引和 rebalance",
      "工程治理：数据校验、权限审计、迁移回滚、监控和成本"
    ],
    redFlags: [
      "只会加索引，不看执行计划、数据分布和锁等待",
      "不了解 MVCC、事务隔离和复制延迟的真实表现",
      "大表变更没有灰度、备份、回滚和校验",
      "分库分表只说中间件，不处理查询、事务和扩容",
      "忽略权限、审计、灾备和数据一致性"
    ],
    scoringRubric: [
      { dimension: "数据库项目深度", signal: "能说清规模、慢 SQL、索引、锁、复制和变更风险" },
      { dimension: "数据库基础", signal: "理解索引、事务、MVCC、WAL/binlog、执行计划和锁" },
      { dimension: "高可用与分布式", signal: "能设计复制、灾备、分片、事务和数据校验方案" },
      { dimension: "线上治理", signal: "能处理 DDL、迁移、权限、监控、容量和成本" },
      { dimension: "编码能力", signal: "能实现 SQL 分析、路由、死锁检测和数据校验辅助代码" }
    ]
  })
};

export function getRole(roleId = "post_training_algorithm"): InterviewRole {
  return roles[roleId] ?? roles.post_training_algorithm;
}
