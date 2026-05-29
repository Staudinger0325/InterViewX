import { STRONG_MODEL } from "./config.js";
import { CODING_BANK } from "./coding.js";
import { chatJson } from "./llm.js";
import { knowledgeBankForRole, type KnowledgeCategory, type KnowledgeItem } from "./knowledge.js";
import { getRole, roles } from "./roles.js";
import type {
  CandidatePacket,
  CodingQuestion,
  PracticeCatalogRole,
  PracticeModule,
  PracticeState,
  PracticeTurnFeedback,
  SupplementalMaterial
} from "./types.js";

interface PracticeRuntime {
  state: PracticeState;
  knowledgeItems: KnowledgeItem[];
  codingQuestions: CodingQuestion[];
  candidatePacket?: CandidatePacket;
  supplementalMaterials: SupplementalMaterial[];
}

const practiceSessions = new Map<string, PracticeRuntime>();
const SUPPORTED_PRACTICE_ROLE_IDS = [
  "post_training_algorithm",
  "rag_agent_algorithm",
  "pretraining_algorithm",
  "ai_infra",
  "backend_high_concurrency",
  "frontend_react_ts",
  "operator_cuda",
  "sre_devops",
  "system_architect",
  "database_engineer"
];

export function getPracticeCatalog(): PracticeCatalogRole[] {
  return SUPPORTED_PRACTICE_ROLE_IDS.filter((roleId) => roles[roleId]).map((roleId) => {
    const role = getRole(roleId);
    return {
      id: role.id,
      title: role.title,
      modules: practiceModulesForRole(role.id)
    };
  });
}

export function startPracticeSession(input: {
  roleId?: string;
  moduleId: string;
  candidatePacket?: CandidatePacket;
  supplementalMaterials?: SupplementalMaterial[];
}): PracticeState {
  const roleId = input.roleId ?? "post_training_algorithm";
  const module = resolveModule(roleId, input.moduleId);
  const knowledgeItems = selectPracticeKnowledge(module);
  const codingQuestions = selectPracticeCoding(module);
  const now = new Date().toISOString();
  const firstQuestion = firstPracticeQuestion(module, knowledgeItems, codingQuestions, input.candidatePacket);
  const state: PracticeState = {
    id: `practice_${crypto.randomUUID()}`,
    roleId,
    moduleId: module.id,
    moduleTitle: module.title,
    kind: module.kind,
    turn: 0,
    targetTurns: module.targetTurns,
    currentQuestion: firstQuestion,
    codingQuestion: codingQuestions[0],
    messages: [
      {
        role: "coach",
        content: firstQuestion,
        createdAt: now
      }
    ],
    scores: [],
    createdAt: now,
    updatedAt: now,
    done: false
  };
  practiceSessions.set(state.id, {
    state,
    knowledgeItems,
    codingQuestions,
    candidatePacket: input.candidatePacket,
    supplementalMaterials: input.supplementalMaterials ?? []
  });
  return state;
}

export function getPracticeSession(id: string): PracticeState | undefined {
  return practiceSessions.get(id)?.state;
}

export async function handlePracticeAnswer(
  id: string,
  answer: string
): Promise<{
  practice: PracticeState;
  feedback: PracticeTurnFeedback;
  providerStatus: "qwen" | "fallback";
  providerError?: string;
}> {
  const runtime = practiceSessions.get(id);
  if (!runtime) {
    throw new Error("Practice session not found.");
  }
  if (runtime.state.done) {
    const feedback = {
      feedback: "本专项练习已经完成。可以重新选择模块开始新一轮。",
      score: averageScore(runtime.state.scores),
      strengths: [],
      gaps: [],
      nextQuestion: "",
      done: true
    };
    return { practice: runtime.state, feedback, providerStatus: "fallback" };
  }

  const state = runtime.state;
  const questionIndex = state.turn;
  const currentKnowledge = runtime.knowledgeItems[questionIndex];
  const currentCoding = runtime.codingQuestions[questionIndex];
  const feedbackResult = await evaluatePracticeAnswer(runtime, answer, currentKnowledge, currentCoding);
  const now = new Date().toISOString();
  const nextTurn = state.turn + 1;
  const done = feedbackResult.feedback.done || nextTurn >= state.targetTurns;
  const nextKnowledge = runtime.knowledgeItems[nextTurn];
  const nextCoding = runtime.codingQuestions[nextTurn];
  const nextQuestion = done
    ? ""
    : nextPracticeQuestion(runtime, feedbackResult.feedback.nextQuestion, nextKnowledge, nextCoding);

  state.turn = nextTurn;
  state.done = done;
  state.updatedAt = now;
  state.scores.push(feedbackResult.feedback.score);
  state.currentQuestion = nextQuestion;
  state.codingQuestion = done ? undefined : nextCoding;
  state.messages.push(
    { role: "candidate", content: answer, createdAt: now },
    {
      role: "coach",
      content: done ? `${feedbackResult.feedback.feedback}\n专项练习结束。` : `${feedbackResult.feedback.feedback}\n\n下一题：${nextQuestion}`,
      createdAt: now
    }
  );

  return {
    practice: state,
    feedback: {
      ...feedbackResult.feedback,
      nextQuestion,
      done
    },
    providerStatus: feedbackResult.providerStatus,
    providerError: feedbackResult.providerError
  };
}

function practiceModulesForRole(roleId: string): PracticeModule[] {
  if (roleId === "rag_agent_algorithm") {
    return [
      module(roleId, "fundamentals_rag_agent", "RAG / Agent 八股", "检索、rerank、上下文压缩、Agent 工具调用、memory、安全和评测。", "fundamentals", 10),
      module(roleId, "project_rag_deep_dive", "RAG/Agent 项目深挖", "围绕知识库、工具链路、线上指标、badcase 和权限隔离做项目追问。", "project", 7),
      module(roleId, "system_rag_design", "RAG/Agent 系统设计", "练习企业知识库问答、Agent 工具平台、评测闭环和灰度上线方案。", "paper", 6),
      module(roleId, "coding_rag_metrics", "检索与工具调用代码", "练习 recall@k、MRR、chunking、混合排序和 tool schema 校验。", "coding_ml", 3),
      module(roleId, "coding_leetcode_hot100", "LeetCode Hot 100 算法题", "补充传统算法表达、复杂度和边界处理。", "coding_leetcode", 3)
    ];
  }
  if (roleId === "pretraining_algorithm") {
    return [
      module(roleId, "fundamentals_pretraining", "预训练基础八股", "覆盖 Transformer、Tokenizer、数据治理、长上下文、MoE、训练稳定性和评测污染。", "fundamentals", 10),
      module(roleId, "project_pretraining_deep_dive", "预训练项目深挖", "围绕数据 mixture、训练曲线、loss spike、评测和稳定性做追问。", "project", 7),
      module(roleId, "paper_pretraining_deep_dive", "预训练论文/技术报告", "练习讲解架构假设、scaling、实验设计、局限和复现判断。", "paper", 6),
      module(roleId, "coding_pretraining_module", "预训练模块代码", "练习 BPE、causal mask、近重复检测、batch sampler 和日志异常检测。", "coding_ml", 3),
      module(roleId, "coding_leetcode_hot100", "LeetCode Hot 100 算法题", "补充传统算法表达、复杂度和边界处理。", "coding_leetcode", 3)
    ];
  }
  if (roleId === "ai_infra") {
    return [
      module(roleId, "fundamentals_ai_infra", "AI Infra 八股", "覆盖 FSDP/ZeRO、NCCL、vLLM、KV cache、batching、量化、灰度和监控。", "fundamentals", 10),
      module(roleId, "project_ai_infra_deep_dive", "AI Infra 项目深挖", "围绕吞吐、P99、GPU 利用率、故障恢复、多租户和成本归因做追问。", "project", 7),
      module(roleId, "system_ai_infra_design", "AI Infra 系统设计", "练习训练平台、推理网关、GPU 调度、模型发布和可观测性方案。", "paper", 6),
      module(roleId, "coding_ai_infra_scheduler", "调度/限流/缓存代码", "练习 batch scheduler、token bucket、DAG 调度、日志异常和缓存。", "coding_ml", 3),
      module(roleId, "coding_leetcode_hot100", "LeetCode Hot 100 算法题", "补充传统算法表达、复杂度和边界处理。", "coding_leetcode", 3)
    ];
  }
  if (roleId === "backend_high_concurrency") {
    return [
      module(roleId, "fundamentals_backend", "后端高并发八股", "覆盖 Java/Go 并发、MySQL、Redis、MQ、分布式锁、限流熔断和一致性。", "fundamentals", 10),
      module(roleId, "project_backend_deep_dive", "后端项目深挖", "围绕 QPS、SLA、表结构、缓存、幂等、事故和压测做追问。", "project", 7),
      module(roleId, "system_backend_design", "后端系统设计", "练习秒杀、短链、订单、Feed、限流网关等高并发系统设计。", "paper", 6),
      module(roleId, "coding_backend_core", "后端核心编码", "练习 LRU、限流器、并发安全、TopK、DAG 和生产者消费者。", "coding_ml", 3),
      module(roleId, "coding_leetcode_hot100", "LeetCode Hot 100 算法题", "补充传统算法表达、复杂度和边界处理。", "coding_leetcode", 3)
    ];
  }
  if (roleId === "frontend_react_ts") {
    return [
      module(roleId, "fundamentals_frontend", "前端 React/TS 八股", "覆盖 JS、浏览器、React、TypeScript、安全、性能和工程化。", "fundamentals", 10),
      module(roleId, "project_frontend_deep_dive", "前端项目深挖", "围绕组件、状态、性能指标、监控、组件库和工程化做追问。", "project", 7),
      module(roleId, "system_frontend_design", "前端系统设计", "练习高性能表格、表单引擎、监控 SDK、权限路由和低代码渲染器。", "paper", 6),
      module(roleId, "coding_frontend_core", "前端核心编码", "练习 debounce、Promise pool、EventEmitter、虚拟列表、hooks 和类型工具。", "coding_ml", 3),
      module(roleId, "coding_leetcode_hot100", "LeetCode Hot 100 算法题", "补充传统算法表达、复杂度和边界处理。", "coding_leetcode", 3)
    ];
  }
  if (roleId === "operator_cuda") {
    return [
      module(roleId, "fundamentals_operator_cuda", "CUDA/Triton 算子八股", "覆盖并行模型、访存、shared memory、occupancy、Triton、PyTorch Extension、profile 和数值校验。", "fundamentals", 10),
      module(roleId, "project_operator_deep_dive", "算子项目深挖", "围绕目标算子、shape、dtype、profile、benchmark、端到端收益和 fallback 做追问。", "project", 7),
      module(roleId, "system_operator_design", "算子性能方案设计", "练习自定义算子、算子融合、框架接入、数值门禁、动态 shape 和发布回滚方案。", "paper", 6),
      module(roleId, "coding_operator_core", "算子工程编码", "练习 tiling 推导、profile 日志分析、误差统计和 shape 分桶。", "coding_ml", 3),
      module(roleId, "coding_leetcode_hot100", "LeetCode Hot 100 算法题", "补充传统算法表达、复杂度和边界处理。", "coding_leetcode", 3)
    ];
  }
  if (roleId === "sre_devops") {
    return [
      module(roleId, "fundamentals_sre_devops", "云原生/SRE 八股", "覆盖 Linux、网络、Kubernetes、Prometheus/OpenTelemetry、SLO、发布回滚和事故治理。", "fundamentals", 10),
      module(roleId, "project_sre_deep_dive", "SRE 项目/事故深挖", "围绕线上故障、止血定位、监控告警、自动化治理、容量和复盘做追问。", "project", 7),
      module(roleId, "system_sre_design", "稳定性方案设计", "练习 SLO、可观测性平台、发布系统、多集群容灾和容量治理方案。", "paper", 6),
      module(roleId, "coding_sre_automation", "运维自动化编码", "练习 burn rate、告警去重、滚动发布计划、日志分析和限流。", "coding_ml", 3),
      module(roleId, "coding_leetcode_hot100", "LeetCode Hot 100 算法题", "补充传统算法表达、复杂度和边界处理。", "coding_leetcode", 3)
    ];
  }
  if (roleId === "system_architect") {
    return [
      module(roleId, "fundamentals_architecture", "架构基础与治理", "覆盖系统设计、DDD、微服务、一致性、高可用、架构治理、成本和安全。", "fundamentals", 10),
      module(roleId, "project_architecture_deep_dive", "架构项目深挖", "围绕业务目标、领域边界、容量、一致性、演进路线和跨团队落地做追问。", "project", 7),
      module(roleId, "system_architecture_design", "系统架构设计", "练习订单、消息、配置中心、多租户、Feed、支付或平台化系统设计。", "paper", 6),
      module(roleId, "coding_architecture_tools", "架构辅助编码", "练习分片路由、幂等状态机、熔断器、服务依赖 DAG 和配置合并。", "coding_ml", 3),
      module(roleId, "coding_leetcode_hot100", "LeetCode Hot 100 算法题", "补充传统算法表达、复杂度和边界处理。", "coding_leetcode", 3)
    ];
  }
  if (roleId === "database_engineer") {
    return [
      module(roleId, "fundamentals_database", "数据库核心八股", "覆盖 MySQL/PostgreSQL 索引、MVCC、锁、执行计划、复制、WAL/binlog 和分布式事务。", "fundamentals", 10),
      module(roleId, "project_database_deep_dive", "数据库项目深挖", "围绕慢 SQL、索引、锁等待、复制延迟、DDL、灾备、迁移和数据校验做追问。", "project", 7),
      module(roleId, "system_database_design", "数据库系统设计", "练习高可用、分库分表、读写分离、HTAP、多租户和数据治理方案。", "paper", 6),
      module(roleId, "coding_database_tools", "数据库工程编码", "练习慢 SQL 分类、索引建议、分片路由、死锁检测和数据 diff。", "coding_ml", 3),
      module(roleId, "coding_leetcode_hot100", "LeetCode Hot 100 算法题", "补充传统算法表达、复杂度和边界处理。", "coding_leetcode", 3)
    ];
  }
  return [
    {
      id: "fundamentals_llm_ml",
      title: "基础八股：机器学习 + 大模型",
      description: "覆盖机器学习基础、Transformer、SFT、RLHF/DPO、LoRA/QLoRA、评测和系统基础。",
      kind: "fundamentals",
      targetTurns: 8,
      roleId
    },
    {
      id: "project_deep_dive",
      title: "项目深挖专项",
      description: "练习项目介绍、个人贡献、指标、实验配置、失败案例和复盘证据表达。",
      kind: "project",
      targetTurns: 6,
      roleId
    },
    {
      id: "paper_deep_dive",
      title: "论文/技术报告追问专项",
      description: "练习介绍论文动机、方法假设、实验设计、局限和与自身项目的连接。",
      kind: "paper",
      targetTurns: 6,
      roleId
    },
    {
      id: "coding_ml_module",
      title: "机器学习手撕代码",
      description: "偏好数据、奖励模型、评测污染、训练日志和数据 pipeline 等后训练工程代码题。",
      kind: "coding_ml",
      targetTurns: 3,
      roleId
    },
    {
      id: "coding_leetcode_hot100",
      title: "LeetCode Hot 100 算法题",
      description: "面向算法岗常见 Medium/Hard 传统算法题，练习复杂度和边界表达。",
      kind: "coding_leetcode",
      targetTurns: 3,
      roleId
    }
  ];
}

function module(
  roleId: string,
  id: string,
  title: string,
  description: string,
  kind: PracticeModule["kind"],
  targetTurns: number
): PracticeModule {
  return { id, title, description, kind, targetTurns, roleId };
}

function resolveModule(roleId: string, moduleId: string): PracticeModule {
  const module = practiceModulesForRole(roleId).find((item) => item.id === moduleId);
  if (!module) {
    throw new Error("Unknown practice module.");
  }
  return module;
}

function selectPracticeKnowledge(module: PracticeModule): KnowledgeItem[] {
  if (module.kind !== "fundamentals") {
    return [];
  }
  const priority = practiceCategoryPriority(module.roleId);
  const bank = knowledgeBankForRole(module.roleId);
  const byCategory = priority.map((category) =>
    bank.filter(
      (item) => item.category === category && item.phases.includes("fundamentals_bridge")
    ).sort((a, b) => a.id.localeCompare(b.id))
  );
  const selected: KnowledgeItem[] = [];
  for (let round = 0; selected.length < module.targetTurns && round < 8; round += 1) {
    for (const items of byCategory) {
      const item = items[round];
      if (item) {
        selected.push(item);
      }
      if (selected.length >= module.targetTurns) {
        break;
      }
    }
  }
  return selected;
}

function selectPracticeCoding(module: PracticeModule): CodingQuestion[] {
  if (module.kind === "coding_ml") {
    return CODING_BANK.filter((question) => question.kind === "ml_module" && questionForRole(question, module.roleId))
      .sort((a, b) => roleSpecificRank(a, module.roleId) - roleSpecificRank(b, module.roleId))
      .slice(0, module.targetTurns);
  }
  if (module.kind === "coding_leetcode") {
    return CODING_BANK.filter((question) => question.kind === "leetcode" && questionForRole(question, module.roleId)).slice(
      0,
      module.targetTurns
    );
  }
  return [];
}

function questionForRole(question: CodingQuestion, roleId: string): boolean {
  if (!question.roleIds?.length) {
    return roleId === "post_training_algorithm" || question.kind === "leetcode";
  }
  return question.roleIds.includes(roleId);
}

function roleSpecificRank(question: CodingQuestion, roleId: string): number {
  if (question.roleIds?.length === 1 && question.roleIds[0] === roleId) {
    return 0;
  }
  return 1;
}

function practiceCategoryPriority(roleId: string): KnowledgeCategory[] {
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
  return [
    "machine_learning_foundation",
    "transformer_foundation",
    "sft_data",
    "preference_optimization",
    "rlhf_reward",
    "peft_lora",
    "evaluation",
    "training_system",
    "serving_deployment"
  ];
}

function firstPracticeQuestion(
  module: PracticeModule,
  knowledgeItems: KnowledgeItem[],
  codingQuestions: CodingQuestion[],
  candidatePacket?: CandidatePacket
): string {
  if (module.kind === "fundamentals") {
    return knowledgeItems[0]?.question ?? "请解释一个你最熟悉的岗位核心基础概念，并说明适用边界。";
  }
  if (module.kind === "project") {
    const projectName = candidatePacket?.projects[0]?.name ?? "你最熟悉的项目";
    return `请先用 2 分钟介绍「${projectName}」：背景、你的个人贡献、关键指标、一次失败实验或反例。`;
  }
  if (module.kind === "paper") {
    if (
      module.id.includes("system") ||
      module.roleId === "operator_cuda" ||
      module.roleId === "sre_devops" ||
      module.roleId === "system_architect" ||
      module.roleId === "database_engineer"
    ) {
      return `请围绕「${module.title}」先设计一个可落地方案：目标、容量或输入规模、核心链路、关键指标、失败模式和回滚策略。`;
    }
    const paperTitle = candidatePacket?.paper.title ?? "你最熟悉的一篇论文、技术报告或系统设计方案";
    return `请先介绍「${paperTitle}」：它解决什么问题、核心方案是什么、你读完、复现或落地后最大的判断是什么。`;
  }
  return codingQuestions[0]?.prompt ?? "请完成当前编程题。";
}

function nextPracticeQuestion(
  runtime: PracticeRuntime,
  modelNextQuestion: string,
  nextKnowledge?: KnowledgeItem,
  nextCoding?: CodingQuestion
): string {
  if (runtime.state.kind === "fundamentals") {
    return nextKnowledge?.question ?? modelNextQuestion;
  }
  if (runtime.state.kind === "coding_ml" || runtime.state.kind === "coding_leetcode") {
    return nextCoding?.prompt ?? modelNextQuestion;
  }
  return cleanText(modelNextQuestion) || "请继续补充一个更具体、可验证的例子。";
}

async function evaluatePracticeAnswer(
  runtime: PracticeRuntime,
  answer: string,
  currentKnowledge?: KnowledgeItem,
  currentCoding?: CodingQuestion
): Promise<{
  feedback: PracticeTurnFeedback;
  providerStatus: "qwen" | "fallback";
  providerError?: string;
}> {
  const role = getRole(runtime.state.roleId);
  const response = await chatJson<PracticeTurnFeedback>({
    model: STRONG_MODEL,
    system: [
      "你是 InterViewX 的专项练习教练。",
      "你要像对应岗位的技术面试官一样评估回答质量，但反馈要服务于练习提升。",
      "专项 Agent skill：基础模块考概念边界和适用条件；项目模块追个人贡献、指标和失败复盘；论文/方案模块追假设、实验、容量、故障和权衡；编码模块追正确性、复杂度和边界。",
      "低成本规则：不要生成长篇题解，不做额外追问树；反馈聚焦 1 个最关键缺口和 1 个下一步问题。",
      "只输出严格 JSON，不输出 Markdown、代码块或尾逗号。",
      "feedback 用 2-4 句中文，先指出最关键问题，再给可执行改进建议。",
      "score 是 0-100 的整数。nextQuestion 只问一个问题。"
    ].join("\n"),
    user: JSON.stringify({
      module: {
        id: runtime.state.moduleId,
        title: runtime.state.moduleTitle,
        kind: runtime.state.kind,
        turn: runtime.state.turn + 1,
        targetTurns: runtime.state.targetTurns
      },
      role: {
        id: role.id,
        title: role.title,
        competencies: role.competencies.slice(0, 6),
        redFlags: role.redFlags.slice(0, 5)
      },
      candidatePacket: runtime.candidatePacket,
      supplementalMaterials: runtime.supplementalMaterials,
      currentQuestion: runtime.state.currentQuestion,
      answer,
      reference:
        runtime.state.kind === "fundamentals"
          ? currentKnowledge
          : runtime.state.kind === "coding_ml" || runtime.state.kind === "coding_leetcode"
            ? currentCoding
            : undefined,
      outputSchema: {
        feedback: "中文反馈",
        score: 75,
        strengths: ["中文亮点"],
        gaps: ["中文薄弱点"],
        nextQuestion: "下一题或追问，只问一个问题",
        done: false,
        solutionGuide: ["仅编程题可给题解要点；非编程题可省略"]
      }
    }),
    temperature: 0.16,
    topP: 0.68,
    maxTokens: 1000,
    enableThinking: false,
    timeoutMs: 42000
  });

  if (response.ok && response.data) {
    return {
      feedback: normalizeFeedback(response.data, currentCoding),
      providerStatus: "qwen"
    };
  }

  return {
    feedback: fallbackPracticeFeedback(runtime, currentKnowledge, currentCoding, answer),
    providerStatus: "fallback",
    providerError: response.error
  };
}

function normalizeFeedback(value: PracticeTurnFeedback, currentCoding?: CodingQuestion): PracticeTurnFeedback {
  return {
    feedback: cleanText(value.feedback) || "回答已记录。下一步请补充更具体的证据和边界条件。",
    score: Math.max(0, Math.min(100, Math.round(Number(value.score) || 60))),
    strengths: takeClean(value.strengths, 4),
    gaps: takeClean(value.gaps, 4),
    nextQuestion: cleanText(value.nextQuestion),
    done: Boolean(value.done),
    solutionGuide: currentCoding ? takeClean(value.solutionGuide?.length ? value.solutionGuide : currentCoding.solutionGuide, 6) : undefined
  };
}

function fallbackPracticeFeedback(
  runtime: PracticeRuntime,
  currentKnowledge: KnowledgeItem | undefined,
  currentCoding: CodingQuestion | undefined,
  answer: string
): PracticeTurnFeedback {
  const short = answer.replace(/\s+/g, "").length < 80;
  if (runtime.state.kind === "fundamentals" && currentKnowledge) {
    return {
      feedback: short
        ? "回答偏短，建议先给定义，再补适用边界、失效场景和一个工程例子。"
        : "回答覆盖了部分要点，下一步要把概念和具体工程判断连接起来。",
      score: short ? 45 : 68,
      strengths: short ? [] : ["能围绕题目给出基本解释"],
      gaps: currentKnowledge.weakSignals.slice(0, 2),
      nextQuestion: currentKnowledge.followUps[0] ?? "",
      done: false
    };
  }
  if (currentCoding) {
    return {
      feedback: short ? "代码内容不足，先补核心数据结构和边界处理。" : "代码已有雏形，请继续核对复杂度和边界样例。",
      score: short ? 35 : 62,
      strengths: short ? [] : ["已经开始实现核心逻辑"],
      gaps: ["需要明确复杂度", "需要覆盖空输入和极端输入"],
      nextQuestion: "",
      done: false,
      solutionGuide: currentCoding.solutionGuide
    };
  }
  return {
    feedback: short
      ? "介绍还不够可验证。请补充你亲自负责的动作、指标、失败案例或复盘结论。"
      : "回答可以继续深挖。下一步请把经历拆成背景、动作、结果和反思四部分。",
    score: short ? 42 : 70,
    strengths: short ? [] : ["能给出一定项目或论文上下文"],
    gaps: short ? ["缺少可验证证据"] : ["还需要更具体的指标或反例"],
    nextQuestion: "请补充一个最能证明你个人贡献的细节：你做了什么、为什么这样做、结果如何？",
    done: false
  };
}

function averageScore(scores: number[]): number {
  if (!scores.length) {
    return 0;
  }
  return Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length);
}

function cleanText(value: string | undefined): string {
  return (value ?? "").replace(/\s+/g, " ").trim();
}

function takeClean(values: string[] | undefined, limit: number): string[] {
  return Array.isArray(values) ? values.map(cleanText).filter(Boolean).slice(0, limit) : [];
}
