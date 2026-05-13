export type BehaviorSignal =
  | "neutral_listen"
  | "polite_ask"
  | "thinking"
  | "serious_followup"
  | "encourage"
  | "summarize";

export type AvatarGaze = "direct" | "review" | "down";
export type AvatarPose = "neutral" | "lean_in" | "lean_back";

export interface AvatarControl {
  behavior: BehaviorSignal;
  intensity: number;
  gaze: AvatarGaze;
  pose: AvatarPose;
}

export type InterviewPhase =
  | "opening_self_intro"
  | "resume_anchor"
  | "project_deep_dive"
  | "paper_deep_dive"
  | "fundamentals_bridge"
  | "coding_oral"
  | "candidate_questions"
  | "final_report";

export interface LipCue {
  durationMs: number;
  cues: Array<{
    t: number;
    openness: number;
  }>;
}

export interface CandidateProject {
  name: string;
  context: string;
  role: string;
  stack: string[];
  highlights: string[];
  metrics: string[];
  evidence: string[];
  riskQuestions: string[];
}

export interface CandidatePaper {
  title: string;
  url: string;
  year: number;
  whyRelevant: string;
  candidateWork: string;
  keyIdeas: string[];
  limitations: string[];
  questionAngles: string[];
}

export interface CandidatePacket {
  name: string;
  targetRole: string;
  background: string;
  selfIntroductionHints: string[];
  projects: CandidateProject[];
  paper: CandidatePaper;
  relatedReferences: CandidatePaper[];
  skills: string[];
  openRisks: string[];
  evidence: string[];
}

export interface SupplementalMaterial {
  id: string;
  filename: string;
  kind: "paper" | "technical_report" | "project_doc" | "other";
  textPreview: string;
  summary: string;
  keyPoints: string[];
  evidenceSnippets: string[];
  questionAngles: string[];
  linkedEntities: string[];
}

export interface CandidateInput {
  candidateProfile?: string;
  candidatePacket?: CandidatePacket;
  supplementalMaterials?: SupplementalMaterial[];
  jobDescription: string;
  maxTurns?: number;
  roleId?: string;
}

export interface InterviewPlan {
  title: string;
  openingQuestion: string;
  stages: Array<{
    phase?: InterviewPhase;
    name: string;
    focus: string;
    targetTurns: number;
    sampleQuestions: string[];
  }>;
  evaluationRubric: Array<{
    dimension: string;
    signal: string;
  }>;
}

export interface ResumeAnalysis {
  candidateSummary: string;
  strongestSignals: string[];
  riskHypotheses: string[];
  projectProbePlan: Array<{
    projectName: string;
    mustVerify: string[];
    evidenceToAsk: string[];
    riskIfVague: string;
  }>;
  paperProbePlan: Array<{
    paperTitle: string;
    mustVerify: string[];
    evidenceToAsk: string[];
  }>;
  codingFocus: string[];
  interviewerStrategy: string[];
}

export interface ChatMessage {
  role: "assistant" | "candidate";
  content: string;
  createdAt: string;
  behavior?: BehaviorSignal;
  phase?: InterviewPhase;
  stage?: string;
  interviewIntent?: string;
}

export interface MemoryState {
  shortTerm: ChatMessage[];
  longTermSummary: string;
  highlights: string[];
  weaknesses: string[];
  pendingFollowUps: string[];
  selfIntroSummary: string;
  resumeAnchors: string[];
  paperAnchors: string[];
  phaseNotes: Partial<Record<InterviewPhase, string[]>>;
  resumeAnalysis?: ResumeAnalysis;
}

export type CodingQuestionKind = "ml_module" | "leetcode";
export type CodingDifficulty = "medium" | "hard";

export interface CodingQuestion {
  id: string;
  kind: CodingQuestionKind;
  source: string;
  difficulty: CodingDifficulty;
  title: string;
  prompt: string;
  language: "python";
  starterCode: string;
  constraints: string[];
  expectedSignals: string[];
  timeLimitMinutes: number;
}

export interface CodingHint {
  createdAt: string;
  elapsedSec: number;
  hint: string;
  nextStep: string;
  severity: "nudge" | "warning" | "intervention";
}

export interface CodingEvaluation {
  score: number;
  correctness: string;
  codeQuality: string;
  complexity: string;
  missingCases: string[];
  interviewerFeedback: string;
  followUpQuestion: string;
}

export interface CodingState {
  questions: CodingQuestion[];
  currentIndex: number;
  startedAt: string;
  updatedAt: string;
  code: string;
  elapsedSec: number;
  hints: CodingHint[];
  evaluations?: Record<string, CodingEvaluation>;
  evaluation?: CodingEvaluation;
}

export interface FlowState {
  phase: InterviewPhase;
  completedPhases: InterviewPhase[];
  phaseAnswerCounts: Partial<Record<InterviewPhase, number>>;
  coveredCompetencies: string[];
  selfIntroSummary: string;
  selectedProjectAnchor: string;
  selectedPaperAnchor: string;
  unresolvedRisks: string[];
}

export interface InterviewSession {
  id: string;
  roleId: string;
  candidateProfile: string;
  candidatePacket: CandidatePacket;
  jobDescription: string;
  maxTurns: number;
  turn: number;
  plan: InterviewPlan;
  flow: FlowState;
  memory: MemoryState;
  supplementalMaterials: SupplementalMaterial[];
  coding?: CodingState;
  messages: ChatMessage[];
  providerStatus: ProviderStatus;
  createdAt: string;
}

export type ProviderStatus = "qwen" | "fallback";

export interface InterviewTurnResult {
  interviewerReply: string;
  isFollowUp: boolean;
  stage: string;
  phase: InterviewPhase;
  interviewIntent: string;
  evidenceTarget: string;
  resumeAnchor: string;
  avatar: AvatarControl;
  behavior: BehaviorSignal;
  shouldFinish: boolean;
  memoryNotes: {
    summaryDelta: string;
    highlights: string[];
    weaknesses: string[];
    pendingFollowUps: string[];
  };
}

export interface TurnChunk {
  type: "token" | "avatar" | "final" | "error";
  token?: string;
  avatar?: AvatarControl;
  result?: InterviewTurnResult;
  providerStatus?: ProviderStatus;
  providerError?: string;
}

export interface EvaluationReport {
  overallScore: number;
  verdict: string;
  transcriptSummary: string;
  dimensionScores: Array<{
    dimension: string;
    score: number;
    evidence: string;
  }>;
  risks: string[];
  suggestions: string[];
}
