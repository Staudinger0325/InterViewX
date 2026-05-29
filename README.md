# InterViewX

可本地运行并可继续部署上线的模拟面试系统。前端是 React + Three.js 三维数字人，后端是 Express 多智能体编排，并通过阿里云百炼 OpenAI 兼容接口调用千问模型；接口失败时保留本地降级面试逻辑，便于演示和离线验收不断流。

## 启动

```bash
npm install
DASHSCOPE_API_KEY=你的百炼APIKey npm run dev
```

也可以复制 `.env.example` 为 `.env`，再注入 shell 后启动：

```bash
set -a
source .env
set +a
npm run dev
```

可通过 `INTERVIEWX_PLANNING_CALLS` 控制启动阶段的后台 Agent 调用：

- `lite`：默认值，只做 1 次简历深读，面试计划使用岗位内置阶段和本地动态编排。
- `full`：做简历深读 + 面试规划 2 次调用，适合正式长面试或高价值候选人。
- `off`：启动阶段 0 次模型调用，仅使用本地计划、简历包规则和实时编排，适合低成本测试。

打开 Vite 输出的本地地址，通常是 `http://localhost:5173`；如果端口被占用，Vite 会自动切到 `5174` 等后续端口。

内置本地账号：

- 用户名：`admin`
- 密码：`123456`

也可以在登录页选择游客模式。

## 验证

```bash
npm run build
```

## 说明

- 当前版本支持 10 个计算机技术岗：大模型后训练算法岗、大模型应用 / RAG / Agent 算法岗、大模型预训练 / 基座模型算法岗、AI Infra 工程师、后端开发工程师（Java / Go 高并发）、前端工程师（React / TypeScript / 工程化）、算子开发工程师（CUDA / Triton / 性能优化）、运维开发 / SRE / 云原生工程师、系统架构师（分布式 / 微服务 / 高可用）、数据库工程师（MySQL / PostgreSQL / 分布式数据库）。入口分为登录/游客、我的主页、完整面试、专项练习。
- 默认流程是一轮真实技术面试骨架：自我介绍、履历锚点、项目深挖、论文/技术报告或系统设计追问、基础八股、算法/专项编码、候选人反问、评估报告。
- 候选人资料使用结构化 `CandidatePacket`，内置样例包含真实论文/开源生态引用：InstructGPT/RLHF、DPO、LoRA、QLoRA、OpenRLHF、LLaMA-Factory、TRL。样例只描述阅读、复现和小规模实验，不伪造公司经历或论文作者身份。
- 岗位知识库位于 `server/knowledge.ts`，总量已扩展到 865 个结构化题目；后训练岗可检索 110 个基础/场景题，RAG、预训练、AI Infra、后端、前端岗位各 80 个以上，新加入的算子、SRE、架构、数据库岗位各 86 个“问题 + 答案要点 + 追问 + 优弱信号”的岗位题。题库来源包括 llmgenai/LLMInterviewQuestions、KalyanKS-NLP RAG/LLM hub、DataCamp/GitGood RAG 面试资料、vLLM/PagedAttention、TensorRT-LLM、PyTorch FSDP、DeepSpeed ZeRO、system-design-primer、Java/Go 公开高质量题库、React/MDN/TypeScript/GreatFrontEnd/Frontend Interview Handbook，以及 CUDA/Triton/PyTorch Extension、Google SRE、Kubernetes、Prometheus/OpenTelemetry、DDIA、MySQL/PostgreSQL/TiDB/CockroachDB 等公开资料体系。
- 专项练习支持先选岗位再选模块；每个岗位都有基础八股、项目深挖、论文/技术报告或系统/性能方案设计、岗位专项编码、LeetCode Hot 100，并会复用完整面试岗位题库和岗位专属编码题。
- 用户档案保存到本地后端 `data/` 目录，可保存暂停进度和最终回放；该目录已加入 `.gitignore`。
- 候选人可以直接文字输入，也可以使用浏览器本地 Web Speech API 语音输入；语音结果会写入同一个回答框，不需要切换输入模式。
- 实时面试接口使用 SSE 流式输出；实时轮次默认 `max_tokens=760`，规划/简历深读/材料/评估按任务控制在 1400-1500 左右，PDF 简历结构化保留到 3000，默认关闭思考参数。
- Agent 提示词已拆成 `roles -> flow -> orchestrator -> prompts -> XML protocol`：流程控制器显式维护 `opening_self_intro -> resume_anchor -> project_deep_dive -> paper_deep_dive -> fundamentals_bridge -> coding_oral -> candidate_questions -> final_report`，本地编排器按阶段、回答质量、证据缺口和预算选择对应 Agent skill，实时模型只在当前阶段内生成话术。
- 项目和论文/系统设计阶段采用“先让候选人介绍，再递进追问”的规则；岗位八股题库只在基础补充、编码和必要追问中按阶段检索注入。
- XML 协议包含 `<phase/>`、`<interview_intent/>`、`<evidence_target/>`、`<resume_anchor/>` 和 `<avatar/>`，前端阶段进度、记忆锚点和数字人行为都由这些字段驱动。
- 数字人主形象已改为本地人物 GLB 资源 `public/models/interviewer-avatar.glb`，带 ARKit/Oculus viseme morph targets，用于口型、眨眼、微笑、皱眉和追问表情；前端额外叠加了克制的桌面手势层，支持发问、追问、思考、鼓励、总结等姿态变化。素材来源为 MIT 许可的 Avatoon 示例资产，许可文件保存在 `public/models/AVATOON_LICENSE_MIT.txt`。
- 百炼 API 调用失败时会自动使用本地降级面试逻辑，便于现场演示不断流。

## 题库来源

- 后训练：`https://arxiv.org/abs/2203.02155`、`https://arxiv.org/abs/2305.18290`、`https://arxiv.org/abs/2106.09685`、`https://arxiv.org/abs/2305.14314`、`https://github.com/OpenRLHF/OpenRLHF`
- LLM/RAG：`https://github.com/llmgenai/LLMInterviewQuestions`、`https://github.com/KalyanKS-NLP/LLM-Interview-Questions-and-Answers-Hub`、`https://github.com/KalyanKS-NLP/RAG-Interview-Questions-and-Answers-Hub`、`https://www.datacamp.com/blog/rag-interview-questions/`、`https://gitgood.dev/blog/complete-guide-rag-interview-questions-2026`、`https://rubduck.ai/questions`
- AI Infra：`https://docs.vllm.ai/`、`https://arxiv.org/abs/2309.06180`、`https://nvidia.github.io/TensorRT-LLM/`、`https://docs.pytorch.org/docs/stable/fsdp`、`https://www.deepspeed.ai/tutorials/zeropp/`
- 后端/系统设计：`https://github.com/donnemartin/system-design-primer`、`https://github.com/doocs/advanced-java`、`https://github.com/Snailclimb/JavaGuide`、`https://github.com/teamlead/java-interview-questions`、`https://go.dev/doc/`、`https://sharpskill.dev/en/blog/go/go-technical-interview-goroutines-channels-concurrency`
- 前端：`https://react.dev/`、`https://developer.mozilla.org/`、`https://www.typescriptlang.org/docs/`、`https://zenfrontend.com/`、`https://github.com/Saran-pariyar/100_Days_Of_Frontend_Interview_Questions`、GreatFrontEnd、Frontend Interview Handbook。
- 算子 / SRE / 架构 / 数据库：NVIDIA CUDA / Nsight Compute、Triton、PyTorch Extension、Google SRE Book、Kubernetes、Prometheus、OpenTelemetry、DDIA、MySQL、PostgreSQL、TiDB、CockroachDB 公开文档与工程实践资料。
