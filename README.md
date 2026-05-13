# InterViewX

AI 面试官本地 Demo。前端是 React + Three.js 三维数字人，后端是 Express 多智能体编排，并通过阿里云百炼 OpenAI 兼容接口调用千问模型。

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

打开 `http://localhost:5173`。

## 验证

```bash
npm run build
```

## 说明

- 当前 Demo 面向“大模型后训练算法岗”。
- 默认流程是 15 分钟精简一面：自我介绍、履历锚点、项目深挖、论文追问、基础补充、口述伪代码、候选人反问、评估报告。
- 候选人资料使用结构化 `CandidatePacket`，内置样例包含真实论文/开源生态引用：InstructGPT/RLHF、DPO、LoRA、QLoRA、OpenRLHF、LLaMA-Factory、TRL。样例只描述阅读、复现和小规模实验，不伪造公司经历或论文作者身份。
- 岗位知识库位于 `server/knowledge.ts`，当前包含 62 个“问题 + 答案要点 + 追问 + 优弱信号”的结构化题目，覆盖 Transformer 基础、SFT 数据、RLHF/奖励模型、DPO/偏好优化、LoRA/QLoRA、评测、训练系统和推理部署。
- 候选人通过文字输入回答；本轮不包含语音识别。
- 实时面试接口使用 SSE 流式输出；实时轮次限制 `max_tokens=360`，准备/评估分别限制在 850/900，默认关闭思考参数。
- Agent 提示词已拆成 `roles -> flow -> prompts -> XML protocol`：流程控制器显式维护 `opening_self_intro -> resume_anchor -> project_deep_dive -> paper_deep_dive -> fundamentals_bridge -> coding_oral -> candidate_questions -> final_report`，实时模型只在当前阶段内生成话术。
- 项目和论文阶段采用“先让候选人介绍，再递进追问”的规则；岗位八股题库只在基础补充、编码和必要追问中按阶段检索注入。
- XML 协议包含 `<phase/>`、`<interview_intent/>`、`<evidence_target/>`、`<resume_anchor/>` 和 `<avatar/>`，前端阶段进度、记忆锚点和数字人行为都由这些字段驱动。
- 数字人主形象已改为本地人物 GLB 资源 `public/models/interviewer-avatar.glb`，带 ARKit/Oculus viseme morph targets，用于口型、眨眼、微笑、皱眉和追问表情；素材来源为 MIT 许可的 Avatoon 示例资产，许可文件保存在 `public/models/AVATOON_LICENSE_MIT.txt`。
- 百炼 API 调用失败时会自动使用本地降级面试逻辑，便于现场演示不断流。
