import { PDFParse } from "pdf-parse";
import { STRONG_MODEL } from "./config.js";
import { chatJson } from "./llm.js";
import { buildSupplementalMaterialPrompt } from "./prompts.js";
import { getRole } from "./roles.js";
import type { ProviderStatus, SupplementalMaterial } from "./types.js";

interface MaterialAnalysis {
  kind: SupplementalMaterial["kind"];
  summary: string;
  keyPoints: string[];
  evidenceSnippets: string[];
  questionAngles: string[];
  linkedEntities: string[];
}

export interface MaterialsParseResult {
  materials: SupplementalMaterial[];
  providerStatus: ProviderStatus;
  providerError?: string;
  warnings: string[];
}

export async function parseSupplementalMaterialPdfs(params: {
  files: Array<{ buffer: Buffer; filename: string }>;
  jobDescription: string;
  roleId?: string;
}): Promise<MaterialsParseResult> {
  const warnings: string[] = [];
  const role = getRole(params.roleId);

  const results = await Promise.all(
    params.files.map(async (file) => {
      const text = normalizeMaterialText(await extractPdfText(file.buffer));
      if (text.length < 160) {
        warnings.push(`${file.filename} 文本较短，可能是扫描件或图片型 PDF。`);
      }

      const prompt = buildSupplementalMaterialPrompt(role, file.filename, text, params.jobDescription);
      const response = await chatJson<MaterialAnalysis>({
        model: STRONG_MODEL,
        system: prompt.system,
        user: prompt.user,
        temperature: 0.08,
        topP: 0.55,
        maxTokens: 1400,
        enableThinking: false,
        timeoutMs: 60000
      });

      if (!response.ok) {
        warnings.push(`${file.filename} 模型摘要失败，已使用本地规则生成材料卡片。`);
      }

      return {
        material: buildMaterial(file.filename, text, response.data),
        providerStatus: response.ok ? "qwen" as const : "fallback" as const,
        providerError: response.error
      };
    })
  );

  const providerErrors = results.map((item) => item.providerError).filter(Boolean);
  return {
    materials: results.map((item) => item.material),
    providerStatus: results.some((item) => item.providerStatus === "qwen") ? "qwen" : "fallback",
    providerError: providerErrors.length ? providerErrors.join("；") : undefined,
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

function buildMaterial(
  filename: string,
  text: string,
  analysis: Partial<MaterialAnalysis> | undefined
): SupplementalMaterial {
  const fallback = fallbackAnalysis(filename, text);
  return {
    id: crypto.randomUUID(),
    filename,
    kind: normalizeKind(analysis?.kind ?? fallback.kind),
    textPreview: text.slice(0, 1200),
    summary: nonEmpty(analysis?.summary, fallback.summary),
    keyPoints: stringsOr(analysis?.keyPoints, fallback.keyPoints, 8),
    evidenceSnippets: stringsOr(analysis?.evidenceSnippets, fallback.evidenceSnippets, 6),
    questionAngles: stringsOr(analysis?.questionAngles, fallback.questionAngles, 8),
    linkedEntities: stringsOr(analysis?.linkedEntities, fallback.linkedEntities, 8)
  };
}

function fallbackAnalysis(filename: string, text: string): MaterialAnalysis {
  const title = inferTitle(filename, text);
  return {
    kind: /paper|论文|arxiv|proceedings|conference/i.test(`${filename}\n${text.slice(0, 800)}`) ? "paper" : "other",
    summary: `${title} 的 PDF 已提取文本，可作为论文/技术报告追问材料；模型摘要不可用时，面试官应先让候选人自行介绍材料主线。`,
    keyPoints: extractCandidateLines(text, /(abstract|introduction|method|experiment|limitation|摘要|引言|方法|实验|局限|结论)/i),
    evidenceSnippets: extractCandidateLines(text, /(method|approach|experiment|result|limitation|方法|实验|结果|局限|消融|ablation)/i),
    questionAngles: [
      "请先概括这份材料解决的问题和核心方法。",
      "材料中的实验设置、对照组和局限分别是什么？",
      "你如何把这份材料的方法或结论迁移到自己的项目？"
    ],
    linkedEntities: extractEntities(text)
  };
}

function normalizeMaterialText(text: string): string {
  return text
    .replace(/\u0000/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function normalizeKind(kind: unknown): SupplementalMaterial["kind"] {
  return kind === "paper" || kind === "technical_report" || kind === "project_doc" || kind === "other"
    ? kind
    : "other";
}

function inferTitle(filename: string, text: string): string {
  const firstLine = text
    .split(/\n/)
    .map((line) => line.trim())
    .find((line) => line.length >= 8 && line.length <= 120);
  return firstLine ?? filename.replace(/\.pdf$/i, "");
}

function extractCandidateLines(text: string, pattern: RegExp): string[] {
  const lines = text
    .split(/\n/)
    .map((line) => line.trim())
    .filter((line) => line.length >= 12 && line.length <= 160 && pattern.test(line))
    .slice(0, 6);
  return lines.length ? lines : ["材料文本已提取，但关键点需要候选人现场说明。"];
}

function extractEntities(text: string): string[] {
  const hits = [
    ...text.matchAll(/\b(?:DPO|RLHF|PPO|SFT|LoRA|QLoRA|RAG|Transformer|InstructGPT|OpenRLHF|LLaMA-Factory|TRL|vLLM)\b/g)
  ].map((match) => match[0]);
  return [...new Set(hits)].slice(0, 8);
}

function stringsOr(value: unknown, fallback: string[], limit: number): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0).slice(0, limit)
    : fallback.slice(0, limit);
}

function nonEmpty(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : fallback;
}
