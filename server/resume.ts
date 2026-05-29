import { PDFParse } from "pdf-parse";
import { STRONG_MODEL } from "./config.js";
import { chatJson } from "./llm.js";
import { buildResumePacketPrompt } from "./prompts.js";
import { getRole } from "./roles.js";
import type { CandidatePacket, CandidatePaper, CandidateProject, ProviderStatus } from "./types.js";

export interface ResumeParseResult {
  candidatePacket: CandidatePacket;
  resumeText: string;
  textPreview: string;
  providerStatus: ProviderStatus;
  providerError?: string;
  warnings: string[];
}

export async function parseResumePdf(params: {
  buffer: Buffer;
  filename: string;
  jobDescription: string;
  roleId?: string;
}): Promise<ResumeParseResult> {
  const warnings: string[] = [];
  const resumeText = normalizeResumeText(await extractPdfText(params.buffer));
  if (resumeText.length < 80) {
    warnings.push("PDF 文本较短，可能是扫描件或图片型简历；建议换成可复制文本的 PDF。");
  }

  const role = getRole(params.roleId);
  const prompt = buildResumePacketPrompt(role, resumeText, params.jobDescription);
  const response = await chatJson<CandidatePacket>({
    model: STRONG_MODEL,
    system: prompt.system,
    user: prompt.user,
    temperature: 0.08,
    topP: 0.55,
    maxTokens: 3000,
    enableThinking: false,
    timeoutMs: 60000
  });

  const candidatePacket =
    response.ok && response.data
      ? repairCandidatePacket(response.data, resumeText, params.jobDescription)
      : fallbackCandidatePacketFromResume(resumeText, params.jobDescription);

  if (!response.ok) {
    warnings.push("模型结构化简历失败，已使用本地规则生成基础候选人包。");
  }

  return {
    candidatePacket,
    resumeText,
    textPreview: resumeText.slice(0, 1200),
    providerStatus: response.ok ? "qwen" : "fallback",
    providerError: response.error,
    warnings
  };
}

async function extractPdfText(buffer: Buffer): Promise<string> {
  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText();
    return result.text ?? "";
  } finally {
    await parser.destroy();
  }
}

function repairCandidatePacket(value: Partial<CandidatePacket>, resumeText: string, jobDescription: string): CandidatePacket {
  const fallback = fallbackCandidatePacketFromResume(resumeText, jobDescription);
  return {
    name: nonEmpty(value.name, fallback.name),
    targetRole: nonEmpty(value.targetRole, fallback.targetRole),
    background: nonEmpty(value.background, fallback.background),
    selfIntroductionHints: stringsOr(value.selfIntroductionHints, fallback.selfIntroductionHints, 5),
    projects: normalizeProjects(value.projects, fallback.projects),
    paper: normalizePaper(value.paper, fallback.paper),
    relatedReferences: Array.isArray(value.relatedReferences)
      ? value.relatedReferences.map((paper) => normalizePaper(paper, fallback.paper)).slice(0, 5)
      : [],
    skills: stringsOr(value.skills, fallback.skills, 18),
    openRisks: stringsOr(value.openRisks, fallback.openRisks, 10),
    evidence: stringsOr(value.evidence, fallback.evidence, 10)
  };
}

function fallbackCandidatePacketFromResume(resumeText: string, jobDescription: string): CandidatePacket {
  const name = inferName(resumeText);
  const skills = inferSkills(resumeText);
  const targetRole = inferTargetRole(resumeText, jobDescription);
  const projectName = inferProjectName(resumeText);
  return {
    name,
    targetRole,
    background: summarizeResume(resumeText),
    selfIntroductionHints: [
      "请围绕教育/工作背景、最能代表能力的项目、算法或工程能力主线做自我介绍。",
      `请优先展开「${projectName}」或你最熟悉的真实项目。`,
      "如果有论文、技术报告或复现经历，请主动说明阅读深度和个人判断。"
    ],
    projects: [
      {
        name: projectName,
        context: "从 PDF 简历中抽取到的项目线索有限，面试中需要候选人补充项目背景、任务目标和业务/研究价值。",
        role: "简历未明确完整贡献边界，需要面试确认候选人的个人职责、代码/实验模块和协作范围。",
        stack: skills.slice(0, 8),
        highlights: ["需要候选人现场补充关键成果、指标或产出。"],
        metrics: [],
        evidence: extractEvidence(resumeText),
        riskQuestions: [
          "请说明这个项目中你亲自负责的模块、代码或实验是什么？",
          "项目最关键的指标、对照组和失败案例分别是什么？",
          "哪些内容是团队已有基础，哪些是你独立完成或主导推进的？"
        ]
      }
    ],
    paper: noPaperFallback(),
    relatedReferences: [],
    skills,
    openRisks: [
      "PDF 简历结构化信息有限，需要验证项目贡献边界。",
      "需要确认是否有论文/技术报告阅读、复现或实验分析经历。",
      "需要通过基础题和编程题验证算法工程能力，而不是只依据简历关键词。"
    ],
    evidence: extractEvidence(resumeText)
  };
}

function normalizeProjects(projects: unknown, fallback: CandidateProject[]): CandidateProject[] {
  if (!Array.isArray(projects) || !projects.length) {
    return fallback;
  }
  return projects
    .map((item, index) => {
      const project = item as Partial<CandidateProject>;
      const fallbackProject = fallback[index] ?? fallback[0];
      return {
        name: nonEmpty(project.name, fallbackProject.name),
        context: nonEmpty(project.context, fallbackProject.context),
        role: nonEmpty(project.role, fallbackProject.role),
        stack: stringsOr(project.stack, fallbackProject.stack, 10),
        highlights: stringsOr(project.highlights, fallbackProject.highlights, 8),
        metrics: stringsOr(project.metrics, fallbackProject.metrics, 8),
        evidence: stringsOr(project.evidence, fallbackProject.evidence, 8),
        riskQuestions: stringsOr(project.riskQuestions, fallbackProject.riskQuestions, 8)
      };
    })
    .slice(0, 3);
}

function normalizePaper(value: unknown, fallback: CandidatePaper): CandidatePaper {
  const paper = value as Partial<CandidatePaper> | undefined;
  return {
    title: nonEmpty(paper?.title, fallback.title),
    url: typeof paper?.url === "string" ? paper.url.trim() : fallback.url,
    year: Number.isFinite(Number(paper?.year)) ? Number(paper?.year) : fallback.year,
    whyRelevant: nonEmpty(paper?.whyRelevant, fallback.whyRelevant),
    candidateWork: nonEmpty(paper?.candidateWork, fallback.candidateWork),
    keyIdeas: stringsOr(paper?.keyIdeas, fallback.keyIdeas, 8),
    limitations: stringsOr(paper?.limitations, fallback.limitations, 8),
    questionAngles: stringsOr(paper?.questionAngles, fallback.questionAngles, 8)
  };
}

function noPaperFallback(): CandidatePaper {
  return {
    title: "简历未提供明确论文/技术报告",
    url: "",
    year: new Date().getFullYear(),
    whyRelevant: "论文/技术报告经历未在简历中明确出现，面试中需要确认候选人的阅读、复现和方法理解深度。",
    candidateWork: "简历未明确论文/技术报告相关个人工作，需要面试中确认。",
    keyIdeas: ["待候选人在自我介绍或论文追问阶段补充。"],
    limitations: ["不能基于简历判断论文理解深度。"],
    questionAngles: ["是否读过或复现过相关论文", "能否说明方法动机和局限", "能否把论文方法迁移到项目问题"]
  };
}

function normalizeResumeText(text: string): string {
  return text
    .replace(/\u0000/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function inferName(text: string): string {
  const firstLines = text
    .split(/\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 10);
  const labeled = text.match(/(?:姓名|Name)[:：\s]+([A-Za-z\u4e00-\u9fa5·]{2,24})/i)?.[1];
  if (labeled) {
    return labeled.trim();
  }
  const candidate = firstLines.find((line) => /^[\u4e00-\u9fa5·]{2,6}$/.test(line) || /^[A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,2}$/.test(line));
  return candidate ?? "候选人";
}

function inferTargetRole(text: string, jobDescription: string): string {
  const target = text.match(/(?:求职意向|目标岗位|应聘岗位)[:：\s]+(.{2,40})/)?.[1];
  if (target) {
    return target.replace(/\s+/g, " ").trim();
  }
  return jobDescription.match(/岗位[:：]\s*(.+)/)?.[1]?.trim() || "大模型后训练算法工程师";
}

function inferProjectName(text: string): string {
  const projectLine = text
    .split(/\n/)
    .map((line) => line.trim())
    .find((line) => /(项目|Project|课题|系统|平台|模型|算法)/i.test(line) && line.length >= 4 && line.length <= 60);
  return projectLine ?? "简历项目待确认";
}

function summarizeResume(text: string): string {
  const compact = text.replace(/\s+/g, " ").slice(0, 320);
  return compact || "PDF 简历未能提取出足够文本，需要候选人现场补充背景。";
}

function inferSkills(text: string): string[] {
  const known = [
    "Python",
    "PyTorch",
    "TensorFlow",
    "Transformers",
    "LLM",
    "RAG",
    "SFT",
    "DPO",
    "RLHF",
    "LoRA",
    "QLoRA",
    "DeepSpeed",
    "vLLM",
    "CUDA",
    "Triton",
    "C++",
    "Java",
    "Go",
    "SQL",
    "MySQL",
    "PostgreSQL",
    "Redis",
    "Kafka",
    "Spark",
    "Docker",
    "Kubernetes",
    "Prometheus",
    "OpenTelemetry",
    "Terraform",
    "Linux"
  ];
  const hits = known.filter((skill) => new RegExp(skill.replace("+", "\\+"), "i").test(text));
  return hits.length ? hits : ["Python", "机器学习", "算法工程"];
}

function extractEvidence(text: string): string[] {
  const lines = text
    .split(/\n/)
    .map((line) => line.trim())
    .filter((line) => /(论文|专利|GitHub|开源|竞赛|比赛|指标|准确率|召回|AUC|F1|上线|实习|项目|paper|github|award)/i.test(line))
    .slice(0, 8);
  return lines.length ? lines : ["PDF 简历原文可作为追问依据，但可验证证据需要面试中补充。"];
}

function stringsOr(value: unknown, fallback: string[], limit: number): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0).map((item) => item.trim()).slice(0, limit)
    : fallback;
}

function nonEmpty(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : fallback;
}
