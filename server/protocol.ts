import { phaseTitleForSession } from "./flow.js";
import type {
  AvatarControl,
  AvatarGaze,
  AvatarPose,
  BehaviorSignal,
  InterviewPhase,
  InterviewSession,
  InterviewTurnResult
} from "./types.js";

const behaviorValues: BehaviorSignal[] = [
  "neutral_listen",
  "attentive",
  "polite_ask",
  "thinking",
  "skeptical",
  "serious_followup",
  "encourage",
  "warm_smile",
  "firm_stop",
  "summarize"
];

export const TURN_XML_CONTRACT = `<turn>
  <avatar behavior="attentive|polite_ask|skeptical|serious_followup|encourage|warm_smile|firm_stop|summarize" intensity="0.0-1.0" gaze="direct|review|down" pose="neutral|lean_in|lean_back"/>
  <speak>面试官对候选人说的话。只问一个主问题，80-180字，禁止讲课式长答案。为了低延迟，必须紧跟 avatar 之后输出。</speak>
  <phase>opening_self_intro|resume_anchor|project_deep_dive|paper_deep_dive|fundamentals_bridge|coding_oral|candidate_questions|final_report</phase>
  <stage>当前面试阶段中文名，必须与 phase 对应</stage>
  <interview_intent>本轮面试意图，例如 verify_project_depth / verify_paper_understanding</interview_intent>
  <evidence_target>本轮想验证的证据，例如个人贡献、指标、失败案例、论文局限、代码边界与复杂度</evidence_target>
  <resume_anchor>本轮追问锚点，可为空；优先填项目名或论文名</resume_anchor>
  <follow_up>true|false</follow_up>
  <should_finish>true|false</should_finish>
  <memory>
    <summary_delta>一句话记录本轮有效信息或风险</summary_delta>
    <highlight>可为空；候选人亮点</highlight>
    <weakness>可为空；候选人弱点</weakness>
    <pending_follow_up>可为空；后续追问线索</pending_follow_up>
  </memory>
</turn>`;

export function parseTurnXml(xml: string, session: InterviewSession): InterviewTurnResult {
  const speak = pickTag(xml, "speak") || extractLooseSpeech(xml);
  const phase = normalizePhase(pickTag(xml, "phase"), session.flow.phase);
  const stage = pickTag(xml, "stage") || phaseTitleForSession(session, phase);
  const avatar = extractAvatarControl(xml);
  const behavior = avatar.behavior;
  const isFollowUp = parseBoolean(pickTag(xml, "follow_up"), behavior === "serious_followup");
  const shouldFinish = parseBoolean(pickTag(xml, "should_finish"), false);

  return {
    interviewerReply: speak || "我需要追问一个关键点：请你用一个具体实验说明你的判断依据、指标和复盘结论。",
    isFollowUp,
    stage,
    phase,
    interviewIntent: pickTag(xml, "interview_intent"),
    evidenceTarget: pickTag(xml, "evidence_target"),
    resumeAnchor: pickTag(xml, "resume_anchor"),
    avatar,
    behavior,
    shouldFinish,
    memoryNotes: {
      summaryDelta: pickTag(xml, "summary_delta") || "",
      highlights: collectTags(xml, "highlight"),
      weaknesses: collectTags(xml, "weakness"),
      pendingFollowUps: collectTags(xml, "pending_follow_up")
    }
  };
}

export function extractAvatarControl(xml: string): AvatarControl {
  const behavior = normalizeBehavior(pickAttr(xml, "avatar", "behavior"));
  return {
    behavior,
    intensity: normalizeIntensity(pickAttr(xml, "avatar", "intensity")),
    gaze: normalizeGaze(pickAttr(xml, "avatar", "gaze")),
    pose: normalizePose(pickAttr(xml, "avatar", "pose"), behavior)
  };
}

function normalizeIntensity(value: string | undefined): number {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return 0.65;
  }
  return Math.max(0, Math.min(1, numeric));
}

function normalizeGaze(value: string | undefined): AvatarGaze {
  return value === "review" || value === "down" || value === "direct" ? value : "direct";
}

function normalizePose(value: string | undefined, behavior: BehaviorSignal): AvatarPose {
  if (value === "lean_in" || value === "lean_back" || value === "neutral") {
    return value;
  }
  if (behavior === "serious_followup") {
    return "lean_in";
  }
  if (behavior === "encourage" || behavior === "warm_smile" || behavior === "summarize") {
    return "lean_back";
  }
  if (behavior === "firm_stop" || behavior === "skeptical") {
    return "lean_in";
  }
  return "neutral";
}

export function normalizeBehavior(value: string | undefined): BehaviorSignal {
  return behaviorValues.includes(value as BehaviorSignal) ? (value as BehaviorSignal) : "polite_ask";
}

export function currentStage(session: InterviewSession): string {
  return phaseTitleForSession(session);
}

export function extractSpeakFragment(buffer: string): string {
  const start = buffer.indexOf("<speak>");
  if (start < 0) {
    return "";
  }
  const textStart = start + "<speak>".length;
  const end = buffer.indexOf("</speak>", textStart);
  const openTagAfterText = buffer.indexOf("<", textStart);
  const textEnd = end >= 0 ? end : openTagAfterText >= 0 ? openTagAfterText : buffer.length;
  return decodeXmlEntities(buffer.slice(textStart, textEnd));
}

function pickTag(xml: string, tag: string): string {
  const match = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i"));
  return match ? decodeXmlEntities(match[1].trim()) : "";
}

function collectTags(xml: string, tag: string): string[] {
  const matches = [...xml.matchAll(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "gi"))];
  return matches.map((match) => decodeXmlEntities(match[1].trim())).filter(Boolean).slice(0, 5);
}

function pickAttr(xml: string, tag: string, attr: string): string | undefined {
  const tagMatch = xml.match(new RegExp(`<${tag}\\s+([^>]*)>`, "i"));
  if (!tagMatch) {
    return undefined;
  }
  const attrMatch = tagMatch[1].match(new RegExp(`${attr}=["']([^"']+)["']`, "i"));
  return attrMatch?.[1];
}

function parseBoolean(value: string, fallback: boolean): boolean {
  if (/^true$/i.test(value.trim())) {
    return true;
  }
  if (/^false$/i.test(value.trim())) {
    return false;
  }
  return fallback;
}

function normalizePhase(value: string, fallback: InterviewPhase): InterviewPhase {
  const phases: InterviewPhase[] = [
    "opening_self_intro",
    "resume_anchor",
    "project_deep_dive",
    "paper_deep_dive",
    "fundamentals_bridge",
    "coding_oral",
    "candidate_questions",
    "final_report"
  ];
  return phases.includes(value as InterviewPhase) ? (value as InterviewPhase) : fallback;
}

function extractLooseSpeech(xml: string): string {
  return xml
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 260);
}

function decodeXmlEntities(value: string): string {
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}
