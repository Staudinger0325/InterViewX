import {
  Bot,
  BrainCircuit,
  Archive,
  BookOpenCheck,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  FileText,
  Lightbulb,
  LogIn,
  MessageSquareText,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Save,
  Send,
  Square,
  Timer,
  Upload,
  User,
  Volume2,
  VolumeX
} from "lucide-react";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  finishCoding,
  finishInterview,
  getPracticeCatalog,
  listArchives,
  loginProfile,
  nextCodingQuestion,
  parseSupplementalMaterials,
  parseResumePdf,
  requestCodingHint,
  resumeArchive,
  saveArchive,
  sendPracticeAnswer,
  startCoding,
  startPractice,
  startSession,
  streamCandidateMessage,
  submitCoding,
  synthesizeSpeech
} from "./api";
import { AvatarStage } from "./AvatarStage";
import { DEFAULT_JD, EMPTY_LIP_CUE } from "./defaults";
import type {
  BehaviorSignal,
  ArchiveRecord,
  ArchiveSnapshot,
  AvatarControl,
  CandidatePacket,
  CodingState,
  EvaluationReport,
  FlowState,
  InterviewPlan,
  LipCue,
  MemoryState,
  PhaseProgressItem,
  PracticeCatalogRole,
  PracticeState,
  PracticeTurnFeedback,
  SupplementalMaterial,
  UiMessage,
  UserProfile
} from "./types";
import "./styles.css";

type SpeechInputTarget = "interview" | "practice";

interface SpeechInputControl {
  supported: boolean;
  active: boolean;
  disabled: boolean;
  interim: string;
  error: string | null;
  onToggle: () => void;
}

interface BrowserSpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface BrowserSpeechRecognitionConstructor {
  new (): BrowserSpeechRecognition;
}

interface BrowserSpeechRecognitionErrorEvent {
  error: string;
}

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      0?: {
        transcript: string;
      };
    };
  };
}

declare global {
  interface Window {
    SpeechRecognition?: BrowserSpeechRecognitionConstructor;
    webkitSpeechRecognition?: BrowserSpeechRecognitionConstructor;
  }
}

function App() {
  const [candidatePacketText, setCandidatePacketText] = useState("");
  const [jobDescription, setJobDescription] = useState(DEFAULT_JD);
  const [resumeFileName, setResumeFileName] = useState("");
  const [resumeText, setResumeText] = useState("");
  const [resumePreview, setResumePreview] = useState("");
  const [resumeWarnings, setResumeWarnings] = useState<string[]>([]);
  const [resumeParsing, setResumeParsing] = useState(false);
  const [resumeParsed, setResumeParsed] = useState(false);
  const [materials, setMaterials] = useState<SupplementalMaterial[]>([]);
  const [materialsParsing, setMaterialsParsing] = useState(false);
  const [materialWarnings, setMaterialWarnings] = useState<string[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [plan, setPlan] = useState<InterviewPlan | null>(null);
  const [flow, setFlow] = useState<FlowState | null>(null);
  const [phaseProgress, setPhaseProgress] = useState<PhaseProgressItem[]>([]);
  const [memory, setMemory] = useState<MemoryState | null>(null);
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [answer, setAnswer] = useState("");
  const [behavior, setBehavior] = useState<BehaviorSignal>("neutral_listen");
  const [avatarControl, setAvatarControl] = useState<AvatarControl>({
    behavior: "neutral_listen",
    intensity: 0.5,
    gaze: "direct",
    pose: "neutral"
  });
  const [lipCue, setLipCue] = useState<LipCue>(EMPTY_LIP_CUE);
  const [loading, setLoading] = useState(false);
  const [finished, setFinished] = useState(false);
  const [stage, setStage] = useState("准备中");
  const [report, setReport] = useState<EvaluationReport | null>(null);
  const [providerStatus, setProviderStatus] = useState<"qwen" | "fallback" | "idle">("idle");
  const [providerError, setProviderError] = useState<string | null>(null);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [speechInputSupported, setSpeechInputSupported] = useState(false);
  const [speechInputTarget, setSpeechInputTarget] = useState<SpeechInputTarget | null>(null);
  const [speechInputInterim, setSpeechInputInterim] = useState("");
  const [speechInputError, setSpeechInputError] = useState<string | null>(null);
  const [speechInputErrorTarget, setSpeechInputErrorTarget] = useState<SpeechInputTarget | null>(null);
  const [coding, setCoding] = useState<CodingState | null>(null);
  const [codeDraft, setCodeDraft] = useState("");
  const [codingElapsedSec, setCodingElapsedSec] = useState(0);
  const [codingBusy, setCodingBusy] = useState(false);
  const [codingError, setCodingError] = useState<string | null>(null);
  const [account, setAccount] = useState<UserProfile | null>(() => loadStoredProfile());
  const [view, setView] = useState<"dashboard" | "interview" | "practice">("dashboard");
  const [loginName, setLoginName] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [archives, setArchives] = useState<ArchiveRecord[]>([]);
  const [archiveBusy, setArchiveBusy] = useState(false);
  const [archiveMessage, setArchiveMessage] = useState<string | null>(null);
  const [practiceCatalog, setPracticeCatalog] = useState<PracticeCatalogRole[]>([]);
  const [selectedInterviewRole, setSelectedInterviewRole] = useState("post_training_algorithm");
  const [selectedPracticeRole, setSelectedPracticeRole] = useState("post_training_algorithm");
  const [selectedPracticeModule, setSelectedPracticeModule] = useState("");
  const [practice, setPractice] = useState<PracticeState | null>(null);
  const [practiceAnswer, setPracticeAnswer] = useState("");
  const [practiceFeedback, setPracticeFeedback] = useState<PracticeTurnFeedback | null>(null);
  const [practiceBusy, setPracticeBusy] = useState(false);
  const [practiceError, setPracticeError] = useState<string | null>(null);
  const speechQueueRef = useRef<string[]>([]);
  const speechBufferRef = useRef("");
  const speechSpeakingRef = useRef(false);
  const speechInputRef = useRef<BrowserSpeechRecognition | null>(null);
  const speechInputTargetRef = useRef<SpeechInputTarget | null>(null);
  const speechInputStopRequestedRef = useRef(false);
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);
  const currentAudioUrlRef = useRef<string | null>(null);
  const speechRunIdRef = useRef(0);
  const candidatePacketParse = useMemo(() => parseCandidatePacket(candidatePacketText), [candidatePacketText]);

  const canStart = Boolean(candidatePacketParse.packet) && resumeParsed && !loading && !resumeParsing && !materialsParsing;
  const inCodingPhase = flow?.phase === "coding_oral";
  const canSend = Boolean(sessionId) && !loading && !finished && !inCodingPhase && answer.trim().length > 0;
  const lastAssistantText = useMemo(
    () => [...messages].reverse().find((message) => message.role === "assistant")?.content ?? "",
    [messages]
  );
  const currentCodingQuestion = coding?.questions[coding.currentIndex] ?? null;
  const canFinishCoding = Boolean(coding?.evaluation);
  const selectedPracticeRoleConfig = practiceCatalog.find((role) => role.id === selectedPracticeRole);
  const selectedPracticeModules = selectedPracticeRoleConfig?.modules ?? [];

  useEffect(() => {
    setSpeechInputSupported(Boolean(getSpeechRecognitionConstructor()));
    return () => {
      stopSpeechInput();
    };
  }, []);

  useEffect(() => {
    getPracticeCatalog()
      .then((result) => {
        setPracticeCatalog(result.roles);
        const firstRole = result.roles[0];
        if (firstRole) {
          setSelectedInterviewRole((current) => (result.roles.some((role) => role.id === current) ? current : firstRole.id));
          setSelectedPracticeRole(firstRole.id);
          setSelectedPracticeModule(firstRole.modules[0]?.id ?? "");
        }
      })
      .catch((error) => setPracticeError(error instanceof Error ? error.message : String(error)));
  }, []);

  useEffect(() => {
    if (!account) {
      setArchives([]);
      return;
    }
    localStorage.setItem("interviewx_profile", JSON.stringify(account));
    void refreshArchives(account);
  }, [account?.id]);

  useEffect(() => {
    if (!sessionId || flow?.phase !== "coding_oral" || coding || codingBusy) {
      return;
    }
    void beginCoding();
  }, [sessionId, flow?.phase, coding, codingBusy]);

  useEffect(() => {
    if (!coding || coding.evaluation) {
      return;
    }
    const timer = window.setInterval(() => {
      setCodingElapsedSec((value) => value + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [coding?.startedAt, coding?.evaluation]);

  const signIn = async (mode: "user" | "guest") => {
    setArchiveBusy(true);
    setArchiveMessage(null);
    try {
      const result = await loginProfile({
        displayName: mode === "guest" ? "游客" : loginName,
        username: mode === "user" ? loginName : undefined,
        password: mode === "user" ? loginPassword : undefined,
        mode,
        userId: account?.mode === mode ? account.id : undefined
      });
      setAccount(result.profile);
      setLoginName("");
      setLoginPassword("");
      setView("dashboard");
      setArchiveMessage(mode === "guest" ? "已进入游客模式，可保存本机档案。" : "已登录。");
    } catch (error) {
      setArchiveMessage(error instanceof Error ? error.message : String(error));
    } finally {
      setArchiveBusy(false);
    }
  };

  const signOut = () => {
    clearSpeechQueue();
    localStorage.removeItem("interviewx_profile");
    setAccount(null);
    setArchives([]);
    setView("dashboard");
    setArchiveMessage(null);
  };

  const refreshArchives = async (profile = account) => {
    if (!profile) {
      return;
    }
    setArchiveBusy(true);
    try {
      const result = await listArchives(profile.id, profile.mode);
      setArchives(result.archives);
    } catch (error) {
      setArchiveMessage(error instanceof Error ? error.message : String(error));
    } finally {
      setArchiveBusy(false);
    }
  };

  const saveCurrentArchive = async (status: "paused" | "finished" = finished ? "finished" : "paused") => {
    if (!account) {
      setArchiveMessage("请先登录或选择游客模式，再保存档案。");
      return;
    }
    setArchiveBusy(true);
    setArchiveMessage(null);
    try {
      const snapshot = createArchiveSnapshot();
      const result = await saveArchive({
        ownerId: account.id,
        ownerMode: account.mode,
        title: archiveTitle(status),
        status,
        stage,
        roleId: selectedInterviewRole,
        sessionId,
        snapshot
      });
      setArchives((current) => [result.archive, ...current.filter((item) => item.id !== result.archive.id)]);
      setArchiveMessage(status === "finished" ? "面试回放已保存。" : "当前进度已暂停保存，可从档案恢复。");
    } catch (error) {
      setArchiveMessage(error instanceof Error ? error.message : String(error));
    } finally {
      setArchiveBusy(false);
    }
  };

  const restoreArchive = async (archive: ArchiveRecord) => {
    if (!account) {
      setArchiveMessage("请先登录或选择游客模式。");
      return;
    }
    setArchiveBusy(true);
    setArchiveMessage(null);
    try {
      const result = await resumeArchive(archive.id, account.id, account.mode);
      restoreSnapshot(result.archive.snapshot);
      setView("interview");
      setArchiveMessage(result.sessionRestored ? "已恢复面试进度，可以继续作答。" : "已加载面试回放。");
    } catch (error) {
      setArchiveMessage(error instanceof Error ? error.message : String(error));
    } finally {
      setArchiveBusy(false);
    }
  };

  const openNewInterview = () => {
    resetDemo();
    setJobDescription(DEFAULT_JD);
    setView("interview");
  };

  const openPractice = () => {
    setView("practice");
  };

  const createArchiveSnapshot = (): ArchiveSnapshot => ({
    appState: {
      candidatePacketText,
      jobDescription,
      selectedInterviewRole,
      resumeFileName,
      resumeText,
      resumePreview,
      resumeWarnings,
      resumeParsed,
      materials,
      sessionId,
      plan,
      flow,
      phaseProgress,
      memory,
      messages,
      behavior,
      avatarControl,
      lipCue,
      finished,
      stage,
      report,
      providerStatus,
      providerError,
      coding,
      codeDraft,
      codingElapsedSec
    },
    transcript: messages,
    report,
    savedAt: new Date().toISOString()
  });

  const restoreSnapshot = (snapshot: ArchiveSnapshot) => {
    clearSpeechQueue();
    const state = snapshot.appState as Partial<Record<string, unknown>>;
    setCandidatePacketText(asString(state.candidatePacketText));
    setJobDescription(asString(state.jobDescription) || DEFAULT_JD);
    setSelectedInterviewRole(asString(state.selectedInterviewRole) || "post_training_algorithm");
    setResumeFileName(asString(state.resumeFileName));
    setResumeText(asString(state.resumeText));
    setResumePreview(asString(state.resumePreview));
    setResumeWarnings(asStringArray(state.resumeWarnings));
    setResumeParsed(Boolean(state.resumeParsed));
    setMaterials(Array.isArray(state.materials) ? (state.materials as SupplementalMaterial[]) : []);
    setSessionId(asNullableString(state.sessionId));
    setPlan((state.plan as InterviewPlan | null) ?? null);
    setFlow((state.flow as FlowState | null) ?? null);
    setPhaseProgress(Array.isArray(state.phaseProgress) ? (state.phaseProgress as PhaseProgressItem[]) : []);
    setMemory((state.memory as MemoryState | null) ?? null);
    setMessages(Array.isArray(state.messages) ? (state.messages as UiMessage[]) : []);
    setBehavior((state.behavior as BehaviorSignal | undefined) ?? "neutral_listen");
    setAvatarControl((state.avatarControl as AvatarControl | undefined) ?? {
      behavior: "neutral_listen",
      intensity: 0.5,
      gaze: "direct",
      pose: "neutral"
    });
    setLipCue((state.lipCue as LipCue | undefined) ?? EMPTY_LIP_CUE);
    setFinished(Boolean(state.finished));
    setStage(asString(state.stage) || "已恢复");
    setReport((state.report as EvaluationReport | null) ?? snapshot.report ?? null);
    setProviderStatus((state.providerStatus as "qwen" | "fallback" | "idle" | undefined) ?? "idle");
    setProviderError(asNullableString(state.providerError));
    setCoding((state.coding as CodingState | null) ?? null);
    setCodeDraft(asString(state.codeDraft));
    setCodingElapsedSec(Number(state.codingElapsedSec ?? 0));
    setLoading(false);
    setResumeParsing(false);
    setMaterialsParsing(false);
    setCodingBusy(false);
    setCodingError(null);
  };

  const startPracticeModule = async () => {
    if (!selectedPracticeModule) {
      setPracticeError("请选择专项练习模块。");
      return;
    }
    setPracticeBusy(true);
    setPracticeError(null);
    setPracticeFeedback(null);
    stopSpeechInput();
    try {
      const result = await startPractice({
        roleId: selectedPracticeRole,
        moduleId: selectedPracticeModule,
        candidatePacket: candidatePacketParse.packet ?? undefined,
        supplementalMaterials: materials
      });
      setPractice(result.practice);
      setPracticeAnswer(result.practice.codingQuestion?.starterCode ?? "");
    } catch (error) {
      setPracticeError(error instanceof Error ? error.message : String(error));
    } finally {
      setPracticeBusy(false);
    }
  };

  const submitPracticeAnswer = async () => {
    if (!practice || !practiceAnswer.trim()) {
      return;
    }
    const answerText = mergeSpeechTranscript(
      practiceAnswer,
      speechInputTarget === "practice" ? speechInputInterim : ""
    );
    stopSpeechInput();
    setPracticeBusy(true);
    setPracticeError(null);
    try {
      const result = await sendPracticeAnswer(practice.id, answerText);
      setPractice(result.practice);
      setPracticeFeedback(result.feedback);
      setProviderStatus(result.providerStatus);
      setProviderError(result.providerError ?? null);
      setPracticeAnswer(result.practice.codingQuestion?.starterCode ?? "");
    } catch (error) {
      setPracticeError(error instanceof Error ? error.message : String(error));
    } finally {
      setPracticeBusy(false);
    }
  };

  const uploadResume = async (file: File | null) => {
    if (!file) {
      return;
    }
    setResumeParsing(true);
    setProviderError(null);
    setResumeWarnings([]);
    setResumeParsed(false);
    setResumeFileName(file.name);
    setCandidatePacketText("");
    setResumeText("");
    setResumePreview("");

    try {
      const result = await parseResumePdf(file, jobDescriptionForRole(selectedInterviewRole), selectedInterviewRole);
      setCandidatePacketText(JSON.stringify(result.candidatePacket, null, 2));
      setResumeText(result.resumeText);
      setResumePreview(result.textPreview);
      setResumeWarnings(result.warnings);
      setResumeParsed(true);
      setProviderStatus(result.providerStatus);
      setProviderError(result.providerError ?? null);
      setStage("简历已解析");
    } catch (error) {
      setProviderStatus("fallback");
      setProviderError(error instanceof Error ? error.message : String(error));
      setStage("简历解析失败");
    } finally {
      setResumeParsing(false);
    }
  };

  const uploadMaterials = async (fileList: FileList | null) => {
    const files = Array.from(fileList ?? []);
    if (!files.length) {
      return;
    }
    setMaterialsParsing(true);
    setProviderError(null);
    setMaterialWarnings([]);

    try {
      const result = await parseSupplementalMaterials(files, jobDescriptionForRole(selectedInterviewRole), selectedInterviewRole);
      setMaterials((current) => [...current, ...result.materials]);
      setMaterialWarnings(result.warnings);
      setProviderStatus(result.providerStatus);
      setProviderError(result.providerError ?? null);
      setStage("补充材料已解析");
    } catch (error) {
      setProviderStatus("fallback");
      setProviderError(error instanceof Error ? error.message : String(error));
      setStage("补充材料解析失败");
    } finally {
      setMaterialsParsing(false);
    }
  };

  const beginInterview = async () => {
    if (!candidatePacketParse.packet) {
      setProviderError(candidatePacketParse.error ?? "请先上传并解析 PDF 简历。");
      return;
    }
    if (!resumeParsed) {
      setProviderError("每次开始面试前需要先上传并解析 PDF 简历。");
      return;
    }

    setLoading(true);
    setProviderError(null);
    setReport(null);
    setFinished(false);
    setBehavior("thinking");
    setStage("生成面试计划");
    setMessages([]);

    try {
      const result = await startSession({
        candidatePacket: candidatePacketParse.packet,
        candidateProfile: resumeText || candidatePacketText,
        supplementalMaterials: materials,
        jobDescription: jobDescriptionForRole(selectedInterviewRole),
        maxTurns: 34,
        roleId: selectedInterviewRole
      });
      setSessionId(result.sessionId);
      setPlan(result.plan);
      setFlow(result.flow);
      setPhaseProgress(result.phaseProgress);
      setMemory(result.memory);
      setCoding(result.coding ?? null);
      setCodeDraft(result.coding?.code ?? "");
      setCodingElapsedSec(result.coding?.elapsedSec ?? 0);
      setCodingError(null);
      setMessages([
        {
          role: "assistant",
          content: result.firstQuestion,
          behavior: result.behavior,
          phase: result.phase,
          stage: result.stage
        }
      ]);
      setBehavior(result.behavior);
      setAvatarControl(withDefaultPose(result.avatar));
      setLipCue(result.lipCue);
      setStage(result.stage);
      setProviderStatus(result.providerStatus);
      setProviderError(result.providerError ?? null);
      speakImmediate(result.firstQuestion);
    } catch (error) {
      setBehavior("neutral_listen");
      setProviderError(error instanceof Error ? error.message : String(error));
    } finally {
      setLoading(false);
    }
  };

  const submitAnswer = async (event: FormEvent) => {
    event.preventDefault();
    if (!sessionId || !canSend) {
      return;
    }

    const currentAnswer = mergeSpeechTranscript(answer, speechInputTarget === "interview" ? speechInputInterim : "").trim();
    stopSpeechInput();
    setAnswer("");
    setLoading(true);
    setProviderError(null);
    setBehavior("thinking");
    setAvatarControl({ behavior: "thinking", intensity: 0.58, gaze: "down", pose: "neutral" });
    clearSpeechQueue();
    setMessages((current) => [
      ...current,
      { role: "candidate", content: currentAnswer, phase: flow?.phase, stage },
      { role: "assistant", content: "", behavior: "thinking", phase: flow?.phase, stage }
    ]);

    try {
      let streamedReply = "";
      await streamCandidateMessage(sessionId, currentAnswer, {
        onAvatar: (avatar) => {
          const normalizedAvatar = withDefaultPose(avatar);
          setBehavior(normalizedAvatar.behavior);
          setAvatarControl(normalizedAvatar);
        },
        onToken: (token) => {
          streamedReply += token;
          enqueueStreamingSpeech(token);
          setMessages((current) =>
            current.map((message, index) =>
              index === current.length - 1 ? { ...message, content: streamedReply || "..." } : message
            )
          );
        },
        onFinal: (result) => {
          setMessages((current) =>
            current.map((message, index) =>
              index === current.length - 1
                ? {
                    role: "assistant",
                    content: result.reply,
                    behavior: result.behavior,
                    phase: result.phase,
                    stage: result.stage
                  }
                : message
            )
          );
          setBehavior(result.behavior);
          setAvatarControl(withDefaultPose(result.avatar));
          setLipCue(result.lipCue);
          setMemory(result.memory);
          if (result.coding) {
            setCoding(result.coding);
            setCodeDraft(result.coding.code);
            setCodingElapsedSec(result.coding.elapsedSec);
          }
          setFlow(result.flow);
          setPhaseProgress(result.phaseProgress);
          setStage(result.stage);
          setProviderStatus(result.providerStatus);
          setProviderError(result.providerError ?? null);
          setFinished(result.shouldFinish);
          flushStreamingSpeech(result.reply, streamedReply);
        }
      });
    } catch (error) {
      setBehavior("neutral_listen");
      setProviderError(error instanceof Error ? error.message : String(error));
      setAnswer(currentAnswer);
      setMessages((current) => current.filter((_, index) => index < current.length - 1));
    } finally {
      setLoading(false);
    }
  };

  const endInterview = async () => {
    if (!sessionId || loading) {
      return;
    }
    stopSpeechInput();
    setLoading(true);
    setProviderError(null);
    setBehavior("thinking");
    setStage("生成评估报告");

    try {
      const result = await finishInterview(sessionId);
      const summary = `面试结束。综合评分 ${result.report.overallScore}/100。${result.report.verdict}`;
      setReport(result.report);
      setBehavior(result.behavior);
      setAvatarControl({ behavior: result.behavior, intensity: 0.62, gaze: "direct", pose: "lean_back" });
      setLipCue(result.lipCue);
      setFlow(result.flow);
      setPhaseProgress(result.phaseProgress);
      setProviderStatus(result.providerStatus);
      setProviderError(result.providerError ?? null);
      setFinished(true);
      setMessages((current) => [
        ...current,
        { role: "assistant", content: summary, behavior: result.behavior, phase: "final_report", stage: "评估报告" }
      ]);
      speakImmediate(summary);
    } catch (error) {
      setBehavior("neutral_listen");
      setProviderError(error instanceof Error ? error.message : String(error));
    } finally {
      setLoading(false);
    }
  };

  const resetDemo = () => {
    clearSpeechQueue();
    setSessionId(null);
    setPlan(null);
    setFlow(null);
    setPhaseProgress([]);
    setMemory(null);
    setMessages([]);
    setAnswer("");
    setBehavior("neutral_listen");
    setAvatarControl({ behavior: "neutral_listen", intensity: 0.5, gaze: "direct", pose: "neutral" });
    setLipCue(EMPTY_LIP_CUE);
    setLoading(false);
    setFinished(false);
    setStage("准备中");
    setReport(null);
    setProviderStatus("idle");
    setProviderError(null);
    setResumeFileName("");
    setResumeText("");
    setResumePreview("");
    setResumeWarnings([]);
    setResumeParsing(false);
    setResumeParsed(false);
    setMaterials([]);
    setMaterialsParsing(false);
    setMaterialWarnings([]);
    setCandidatePacketText("");
    setCoding(null);
    setCodeDraft("");
    setCodingElapsedSec(0);
    setCodingBusy(false);
    setCodingError(null);
  };

  const beginCoding = async () => {
    if (!sessionId || codingBusy) {
      return;
    }
    setCodingBusy(true);
    setCodingError(null);
    try {
      const result = await startCoding(sessionId);
      setCoding(result.coding);
      setCodeDraft(result.coding.code);
      setCodingElapsedSec(result.coding.elapsedSec);
    } catch (error) {
      setCodingError(error instanceof Error ? error.message : String(error));
    } finally {
      setCodingBusy(false);
    }
  };

  const askCodingHint = async () => {
    if (!sessionId || !coding || codingBusy) {
      return;
    }
    setCodingBusy(true);
    setCodingError(null);
    try {
      const result = await requestCodingHint(sessionId, codeDraft, codingElapsedSec);
      setCoding(result.coding);
      setCodeDraft(result.coding.code);
      setCodingElapsedSec(result.coding.elapsedSec);
    } catch (error) {
      setCodingError(error instanceof Error ? error.message : String(error));
    } finally {
      setCodingBusy(false);
    }
  };

  const submitCodingAnswer = async () => {
    if (!sessionId || !coding || codingBusy) {
      return;
    }
    setCodingBusy(true);
    setCodingError(null);
    try {
      const result = await submitCoding(sessionId, codeDraft, codingElapsedSec);
      setCoding(result.coding);
      setCodeDraft(result.coding.code);
      setCodingElapsedSec(result.coding.elapsedSec);
      const feedback = `编程题评估：${result.evaluation.score}/100。${result.evaluation.interviewerFeedback} 追问：${result.evaluation.followUpQuestion}`;
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: feedback,
          behavior: result.evaluation.score >= 75 ? "encourage" : "serious_followup",
          phase: "coding_oral",
          stage: "算法编程"
        }
      ]);
      setBehavior(result.evaluation.score >= 75 ? "encourage" : "serious_followup");
      setAvatarControl({
        behavior: result.evaluation.score >= 75 ? "encourage" : "serious_followup",
        intensity: result.evaluation.score >= 75 ? 0.62 : 0.84,
        gaze: "review",
        pose: result.evaluation.score >= 75 ? "lean_back" : "lean_in"
      });
      speakImmediate(feedback);
    } catch (error) {
      setCodingError(error instanceof Error ? error.message : String(error));
    } finally {
      setCodingBusy(false);
    }
  };

  const goNextCodingQuestion = async () => {
    if (!sessionId || !coding || codingBusy) {
      return;
    }
    setCodingBusy(true);
    setCodingError(null);
    try {
      const result = await nextCodingQuestion(sessionId);
      setCoding(result.coding);
      setCodeDraft(result.coding.code);
      setCodingElapsedSec(result.coding.elapsedSec);
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: `进入下一道编程题：${result.coding.questions[result.coding.currentIndex]?.title ?? "编程题"}。请继续在代码区作答。`,
          behavior: "polite_ask",
          phase: "coding_oral",
          stage: "算法编程"
        }
      ]);
    } catch (error) {
      setCodingError(error instanceof Error ? error.message : String(error));
    } finally {
      setCodingBusy(false);
    }
  };

  const finishCodingStage = async () => {
    if (!sessionId || !coding || codingBusy || !canFinishCoding) {
      return;
    }
    setCodingBusy(true);
    setCodingError(null);
    try {
      const result = await finishCoding(sessionId);
      setCoding(result.coding);
      setFlow(result.flow);
      setPhaseProgress(result.phaseProgress);
      setStage("候选人反问");
      setBehavior(result.behavior);
      setAvatarControl(withDefaultPose(result.avatar));
      setLipCue(result.lipCue);
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: result.reply,
          behavior: result.behavior,
          phase: "candidate_questions",
          stage: "候选人反问"
        }
      ]);
      speakImmediate(result.reply);
    } catch (error) {
      setCodingError(error instanceof Error ? error.message : String(error));
    } finally {
      setCodingBusy(false);
    }
  };

  const toggleVoice = () => {
    setVoiceEnabled((value) => {
      const next = !value;
      if (!next) {
        clearSpeechQueue();
      }
      return next;
    });
  };

  const toggleSpeechInput = (target: SpeechInputTarget) => {
    if (speechInputTarget === target) {
      stopSpeechInput();
      return;
    }
    startSpeechInput(target);
  };

  const startSpeechInput = (target: SpeechInputTarget) => {
    const SpeechRecognition = getSpeechRecognitionConstructor();
    if (!SpeechRecognition) {
      setSpeechInputSupported(false);
      setSpeechInputError("当前浏览器不支持语音输入");
      setSpeechInputErrorTarget(target);
      return;
    }

    speechInputRef.current?.abort();
    speechInputStopRequestedRef.current = false;
    speechInputTargetRef.current = target;
    setSpeechInputTarget(target);
    setSpeechInputInterim("");
    setSpeechInputError(null);
    setSpeechInputErrorTarget(null);

    const recognition = new SpeechRecognition();
    recognition.lang = preferredSpeechLanguage();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => {
      setSpeechInputTarget(target);
      setSpeechInputError(null);
    };
    recognition.onresult = (event) => {
      const activeTarget = speechInputTargetRef.current ?? target;
      let finalTranscript = "";
      let interimTranscript = "";
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        const transcript = result?.[0]?.transcript ?? "";
        if (!transcript.trim()) {
          continue;
        }
        if (result.isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }
      if (finalTranscript.trim()) {
        appendSpeechTranscript(activeTarget, finalTranscript);
      }
      setSpeechInputInterim(interimTranscript.trim());
    };
    recognition.onerror = (event) => {
      if (!speechInputStopRequestedRef.current && event.error !== "aborted") {
        setSpeechInputError(speechInputErrorLabel(event.error));
        setSpeechInputErrorTarget(target);
      }
    };
    recognition.onend = () => {
      if (speechInputRef.current === recognition) {
        speechInputRef.current = null;
        setSpeechInputTarget(null);
        setSpeechInputInterim("");
        speechInputTargetRef.current = null;
        speechInputStopRequestedRef.current = false;
      }
    };

    speechInputRef.current = recognition;
    try {
      recognition.start();
    } catch (error) {
      speechInputRef.current = null;
      speechInputTargetRef.current = null;
      setSpeechInputTarget(null);
      setSpeechInputError(error instanceof Error ? error.message : "语音输入启动失败");
    }
  };

  const stopSpeechInput = () => {
    const recognition = speechInputRef.current;
    speechInputStopRequestedRef.current = true;
    speechInputTargetRef.current = null;
    speechInputRef.current = null;
    recognition?.stop();
    setSpeechInputTarget(null);
    setSpeechInputInterim("");
    setSpeechInputError(null);
    setSpeechInputErrorTarget(null);
  };

  const appendSpeechTranscript = (target: SpeechInputTarget, transcript: string) => {
    if (target === "practice") {
      setPracticeAnswer((current) => mergeSpeechTranscript(current, transcript));
      return;
    }
    setAnswer((current) => mergeSpeechTranscript(current, transcript));
  };

  const clearSpeechQueue = () => {
    speechQueueRef.current = [];
    speechBufferRef.current = "";
    speechSpeakingRef.current = false;
    speechRunIdRef.current += 1;
    currentAudioRef.current?.pause();
    currentAudioRef.current = null;
    if (currentAudioUrlRef.current) {
      URL.revokeObjectURL(currentAudioUrlRef.current);
      currentAudioUrlRef.current = null;
    }
    window.speechSynthesis?.cancel();
  };

  const drainSpeechQueue = async () => {
    if (!voiceEnabled || speechSpeakingRef.current) {
      return;
    }
    const next = speechQueueRef.current.shift();
    if (!next) {
      return;
    }
    speechSpeakingRef.current = true;
    const runId = speechRunIdRef.current;
    try {
      const blob = await synthesizeSpeech(next, avatarControl.behavior);
      if (runId !== speechRunIdRef.current) {
        speechSpeakingRef.current = false;
        return;
      }
      const url = URL.createObjectURL(blob);
      currentAudioUrlRef.current = url;
      const audio = new Audio(url);
      audio.preload = "auto";
      currentAudioRef.current = audio;
      audio.onended = () => {
        URL.revokeObjectURL(url);
        if (currentAudioUrlRef.current === url) {
          currentAudioUrlRef.current = null;
        }
        speechSpeakingRef.current = false;
        void drainSpeechQueue();
      };
      audio.onerror = () => {
        URL.revokeObjectURL(url);
        if (currentAudioUrlRef.current === url) {
          currentAudioUrlRef.current = null;
        }
        void speakWithBrowserFallback(next).finally(() => {
          speechSpeakingRef.current = false;
          void drainSpeechQueue();
        });
      };
      await audio.play();
    } catch {
      if (runId !== speechRunIdRef.current) {
        speechSpeakingRef.current = false;
        return;
      }
      await speakWithBrowserFallback(next);
      speechSpeakingRef.current = false;
      void drainSpeechQueue();
    }
  };

  const enqueueSpeech = (text: string) => {
    const normalized = text.replace(/\s+/g, " ").trim();
    if (!voiceEnabled || !normalized) {
      return;
    }
    speechQueueRef.current.push(normalized);
    void drainSpeechQueue();
  };

  const speakImmediate = (text: string) => {
    clearSpeechQueue();
    enqueueSpeech(text);
  };

  const enqueueStreamingSpeech = (token: string) => {
    if (!voiceEnabled || !token) {
      return;
    }
    speechBufferRef.current += token;
    const { chunks, rest } = splitSpeechChunks(speechBufferRef.current, false);
    speechBufferRef.current = rest;
    chunks.forEach(enqueueSpeech);
  };

  const flushStreamingSpeech = (finalReply: string, streamedReply: string) => {
    if (!voiceEnabled) {
      return;
    }
    const { chunks } = splitSpeechChunks(speechBufferRef.current, true);
    speechBufferRef.current = "";
    if (chunks.length) {
      chunks.forEach(enqueueSpeech);
      return;
    }
    if (!streamedReply.trim()) {
      enqueueSpeech(finalReply);
    }
  };

  if (!account) {
    return (
      <LoginScreen
        username={loginName}
        password={loginPassword}
        busy={archiveBusy}
        message={archiveMessage}
        onUsernameChange={setLoginName}
        onPasswordChange={setLoginPassword}
        onSignIn={() => void signIn("user")}
        onGuest={() => void signIn("guest")}
      />
    );
  }

  if (view === "dashboard") {
    return (
      <main className="app-shell">
        <AppTopbar
          account={account}
          voiceEnabled={voiceEnabled}
          onToggleVoice={toggleVoice}
          onReset={resetDemo}
          onSignOut={signOut}
        />
        <DashboardPage
          account={account}
          archives={archives}
          busy={archiveBusy}
          message={archiveMessage}
          onNewInterview={openNewInterview}
          onPractice={openPractice}
          roles={practiceCatalog}
          selectedRole={selectedInterviewRole}
          onRoleChange={setSelectedInterviewRole}
          onRefresh={() => void refreshArchives()}
          onRestore={(archive) => void restoreArchive(archive)}
        />
      </main>
    );
  }

  if (view === "practice") {
    return (
      <main className="app-shell">
        <AppTopbar
          account={account}
          voiceEnabled={voiceEnabled}
          onToggleVoice={toggleVoice}
          onReset={resetDemo}
          onSignOut={signOut}
          onBack={() => setView("dashboard")}
        />
        <section className="single-view-panel">
          <PracticePanel
            roles={practiceCatalog}
            selectedRole={selectedPracticeRole}
            selectedModule={selectedPracticeModule}
            modules={selectedPracticeModules}
            practice={practice}
            answer={practiceAnswer}
            feedback={practiceFeedback}
            busy={practiceBusy}
            error={practiceError}
            speechInput={{
              supported: speechInputSupported,
              active: speechInputTarget === "practice",
              interim: speechInputTarget === "practice" ? speechInputInterim : "",
              error: speechInputErrorTarget === "practice" ? speechInputError : null,
              disabled: practiceBusy || !practice || practice.done,
              onToggle: () => toggleSpeechInput("practice")
            }}
            onRoleChange={(roleId) => {
              setSelectedPracticeRole(roleId);
              const nextRole = practiceCatalog.find((role) => role.id === roleId);
              setSelectedPracticeModule(nextRole?.modules[0]?.id ?? "");
            }}
            onModuleChange={setSelectedPracticeModule}
            onStart={() => void startPracticeModule()}
            onAnswerChange={setPracticeAnswer}
            onSubmit={() => void submitPracticeAnswer()}
          />
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <AppTopbar
        account={account}
        voiceEnabled={voiceEnabled}
        onToggleVoice={toggleVoice}
        onReset={resetDemo}
        onSignOut={signOut}
        onBack={() => setView("dashboard")}
      />
      <section className="interview-toolbar">
        <div>
          <strong>完整面试</strong>
          <span>岗位：{roleTitle(selectedInterviewRole)}</span>
        </div>
        <div>
          <button className="secondary-button" type="button" onClick={() => void saveCurrentArchive("paused")} disabled={archiveBusy || !sessionId || finished}>
            <Save size={16} />
            <span>暂停保存</span>
          </button>
          <button className="secondary-button" type="button" onClick={() => void saveCurrentArchive("finished")} disabled={archiveBusy || !sessionId}>
            <ClipboardCheck size={16} />
            <span>保存回放</span>
          </button>
        </div>
        {archiveMessage && <p>{archiveMessage}</p>}
      </section>

      <section className="workspace">
        <aside className="setup-panel" aria-label="面试配置">
          <div className="panel-heading">
            <Upload size={18} />
            <h2>PDF 简历</h2>
          </div>
          <div className="resume-upload-box">
            <label className="resume-upload-button">
              <Upload size={17} />
              <span>{resumeParsing ? "解析中" : "上传 PDF 简历"}</span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                disabled={resumeParsing || loading}
                onChange={(event) => void uploadResume(event.target.files?.[0] ?? null)}
              />
            </label>
            <div className="resume-upload-meta">
              <strong>{resumeFileName || "尚未上传简历"}</strong>
              <span>{resumeParsed ? "已结构化为候选人包" : "开始面试前必须先上传真实 PDF 简历"}</span>
            </div>
          </div>

          {candidatePacketParse.packet ? (
            <CandidatePacketSummary packet={candidatePacketParse.packet} />
          ) : candidatePacketParse.error ? (
            <div className="error-box">{candidatePacketParse.error}</div>
          ) : null}
          {resumeWarnings.map((warning) => (
            <div className="warning-box" key={warning}>
              {warning}
            </div>
          ))}
          {resumePreview && (
            <details className="resume-preview">
              <summary>查看 PDF 提取文本预览</summary>
              <p>{resumePreview}</p>
            </details>
          )}

          <div className="panel-heading compact">
            <FileText size={18} />
            <h2>补充材料</h2>
          </div>
          <div className="material-upload-box">
            <label className="material-upload-button">
              <Upload size={16} />
              <span>{materialsParsing ? "解析中" : "上传论文/报告 PDF"}</span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                multiple
                disabled={materialsParsing || loading}
                onChange={(event) => {
                  void uploadMaterials(event.target.files);
                  event.currentTarget.value = "";
                }}
              />
            </label>
            <span>{materials.length ? `${materials.length} 份材料已加入上下文` : "可选：上传简历提到的论文、技术报告或项目材料"}</span>
          </div>
          {materialWarnings.map((warning) => (
            <div className="warning-box" key={warning}>
              {warning}
            </div>
          ))}
          {materials.length > 0 && (
            <div className="material-list">
              {materials.map((material) => (
                <article key={material.id}>
                  <div>
                    <strong>{material.filename}</strong>
                    <button
                      type="button"
                      onClick={() => setMaterials((current) => current.filter((item) => item.id !== material.id))}
                    >
                      移除
                    </button>
                  </div>
                  <p>{material.summary}</p>
                  <div className="packet-tags">
                    {material.linkedEntities.slice(0, 4).map((entity) => (
                      <span key={entity}>{entity}</span>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}
          <textarea
            className="profile-input packet-input"
            value={candidatePacketText}
            onChange={(event) => setCandidatePacketText(event.target.value)}
            placeholder="上传 PDF 简历后，这里会生成可编辑的结构化候选人包。手动修改后请确认 JSON 有效，再开始面试。"
            spellCheck={false}
          />

          <button className="primary-button start-button" type="button" onClick={beginInterview} disabled={!canStart}>
            <Play size={18} />
            <span>{sessionId ? "重新开始" : resumeParsing ? "等待简历解析" : materialsParsing ? "等待材料解析" : "开始面试"}</span>
          </button>

          <div className="provider-strip">
            <span className={`provider-pill provider-${providerStatus}`}>{providerLabel(providerStatus)}</span>
            <span>{stage}</span>
          </div>
          {providerError && <div className="error-box">{providerError}</div>}
        </aside>

        <section className="avatar-panel" aria-label="数字面试官">
          <AvatarStage
            behavior={behavior}
            intensity={avatarControl.intensity}
            gaze={avatarControl.gaze}
            pose={avatarControl.pose}
            lipCue={lipCue}
            active={messages.length > 0}
          />
          <div className="assistant-current">
            <div className="panel-heading">
              <Bot size={18} />
              <h2>面试官</h2>
            </div>
            <p>{lastAssistantText || "准备开始面试。"}</p>
          </div>
        </section>

        <section className="interview-panel" aria-label="面试对话">
          <div className="panel-heading">
            <MessageSquareText size={18} />
            <h2>实时面试</h2>
          </div>

          <div className="chat-log">
            {messages.length === 0 ? (
              <div className="empty-chat">点击开始面试后，问题会出现在这里。</div>
            ) : (
              messages.map((message, index) => (
                <article className={`message-row message-${message.role}`} key={`${message.role}-${index}`}>
                  <div className="message-role">{message.role === "assistant" ? "AI 面试官" : "候选人"}</div>
                  {message.stage && <div className="message-phase">{message.stage}</div>}
                  <p>{message.content}</p>
                </article>
              ))
            )}
          </div>

          <form className="answer-form" onSubmit={submitAnswer}>
            {inCodingPhase && (
              <div className="coding-chat-lock">
                <Code2 size={16} />
                <span>当前处于算法编程环节。请在下方专用代码编辑器中作答；聊天框不会提交代码或推进编程进度。</span>
              </div>
            )}
            <textarea
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              placeholder={inCodingPhase ? "编程环节请使用下方代码编辑器" : sessionId ? "输入候选人回答" : "先开始面试"}
              disabled={!sessionId || loading || finished || inCodingPhase}
            />
            <SpeechInputBar
              supported={speechInputSupported}
              active={speechInputTarget === "interview"}
              disabled={!sessionId || loading || finished || inCodingPhase}
              interim={speechInputTarget === "interview" ? speechInputInterim : ""}
              error={speechInputErrorTarget === "interview" ? speechInputError : null}
              onToggle={() => toggleSpeechInput("interview")}
            />
            <div className="form-actions">
              <button className="secondary-button" type="button" onClick={endInterview} disabled={!sessionId || loading}>
                <Square size={17} />
                <span>结束面试</span>
              </button>
              <button className="primary-button" type="submit" disabled={!canSend}>
                <Send size={17} />
                <span>{loading ? "等待中" : "发送"}</span>
              </button>
            </div>
          </form>
        </section>
      </section>

      {flow?.phase === "coding_oral" && (
        <section className="coding-dock" aria-label="独立算法编程区">
          {coding ? (
            <CodingWorkspace
              coding={coding}
              question={currentCodingQuestion}
              code={codeDraft}
              elapsedSec={codingElapsedSec}
              busy={codingBusy}
              error={codingError}
              onCodeChange={setCodeDraft}
              onHint={askCodingHint}
              onSubmit={submitCodingAnswer}
              onNext={goNextCodingQuestion}
              onFinish={finishCodingStage}
              canFinish={canFinishCoding}
            />
          ) : (
            <div className="coding-empty">
              <Code2 size={18} />
              <span>已进入算法编程环节。编程区独立展开，对话记录仍可在右侧完整回看。</span>
              <button className="secondary-button" type="button" onClick={beginCoding} disabled={codingBusy}>
                <Play size={16} />
                <span>{codingBusy ? "生成中" : "生成编程题"}</span>
              </button>
            </div>
          )}
        </section>
      )}

      <section className="bottom-panels">
        <section className="plan-panel">
          <div className="panel-heading">
            <BrainCircuit size={18} />
            <h2>面试计划</h2>
          </div>
          {plan ? (
            <div className="plan-grid">
              {plan.stages.map((item) => (
                <article
                  className={`plan-item ${item.phase && phaseProgress.find((phase) => phase.phase === item.phase)?.current ? "plan-item-current" : ""}`}
                  key={item.name}
                >
                  <strong>{item.name}</strong>
                  {item.phase && <span>{phaseProgressLabel(phaseProgress, item.phase)}</span>}
                  <p>{item.focus}</p>
                </article>
              ))}
            </div>
          ) : (
            <p className="muted">等待生成。</p>
          )}
        </section>

        <section className="memory-panel">
          <div className="panel-heading">
            <FileText size={18} />
            <h2>记忆摘要</h2>
          </div>
          {memory ? (
            <div className="memory-grid">
              <SummaryText title="简历深读" text={memory.resumeAnalysis?.candidateSummary ?? ""} />
              <SummaryText title="自我介绍" text={memory.selfIntroSummary} />
              {memory.resumeAnalysis && <ResumeAnalysisDetails analysis={memory.resumeAnalysis} />}
              <SummaryList title="简历风险假设" items={memory.resumeAnalysis?.riskHypotheses ?? []} />
              <SummaryList title="编程考察重点" items={memory.resumeAnalysis?.codingFocus ?? []} />
              <SummaryList title="锚点" items={[...memory.resumeAnchors, ...memory.paperAnchors]} />
              <SummaryList title="亮点" items={memory.highlights} />
              <SummaryList title="风险" items={memory.weaknesses} />
              <SummaryList title="追问线索" items={memory.pendingFollowUps} />
            </div>
          ) : (
            <p className="muted">等待候选人回答。</p>
          )}
        </section>

        <section className="report-panel">
          <div className="panel-heading">
            <FileText size={18} />
            <h2>评估报告</h2>
          </div>
          {report ? (
            <div className="report-content">
              <div className="score-line">
                <strong>{report.overallScore}</strong>
                <span>/100</span>
                <p>{report.verdict}</p>
              </div>
              <div className="dimension-list">
                {report.dimensionScores.map((item) => (
                  <article className="dimension-item" key={item.dimension}>
                    <span>{item.dimension}</span>
                    <strong>{item.score}</strong>
                    <p>{item.evidence}</p>
                  </article>
                ))}
              </div>
              <SummaryList title="建议" items={report.suggestions} />
            </div>
          ) : (
            <p className="muted">结束面试后生成。</p>
          )}
        </section>
      </section>
    </main>
  );
}

function AppTopbar({
  account,
  voiceEnabled,
  onToggleVoice,
  onReset,
  onSignOut,
  onBack
}: {
  account: UserProfile;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  onReset: () => void;
  onSignOut: () => void;
  onBack?: () => void;
}) {
  return (
    <section className="topbar" aria-label="InterViewX">
        <div>
          <div className="eyebrow">InterViewX</div>
          <h1>多岗位技术岗 AI 面试官</h1>
        </div>
      <div className="topbar-actions">
        <div className="account-badge">
          <User size={16} />
          <span>{account.mode === "guest" ? "游客" : "用户"} · {account.displayName}</span>
        </div>
        {onBack && (
          <button className="secondary-button" type="button" onClick={onBack}>
            <Archive size={17} />
            <span>我的</span>
          </button>
        )}
        <button className="icon-button" type="button" onClick={onToggleVoice}>
          {voiceEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
          <span>{voiceEnabled ? "朗读开" : "朗读关"}</span>
        </button>
        <button className="secondary-button" type="button" onClick={onReset}>
          <Square size={17} />
          <span>重置</span>
        </button>
        <button className="secondary-button" type="button" onClick={onSignOut}>
          <LogIn size={17} />
          <span>退出</span>
        </button>
      </div>
    </section>
  );
}

function LoginScreen({
  username,
  password,
  busy,
  message,
  onUsernameChange,
  onPasswordChange,
  onSignIn,
  onGuest
}: {
  username: string;
  password: string;
  busy: boolean;
  message: string | null;
  onUsernameChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onSignIn: () => void;
  onGuest: () => void;
}) {
  return (
    <main className="login-shell">
      <section className="login-panel">
        <div>
          <div className="eyebrow">InterViewX</div>
          <h1>AI 面试官系统</h1>
          <p>登录后进入个人主页，查看历史档案、专项练习和完整面试入口。</p>
        </div>
        <div className="login-form">
          <label>
            <span>用户名</span>
            <input value={username} onChange={(event) => onUsernameChange(event.target.value)} placeholder="admin" />
          </label>
          <label>
            <span>密码</span>
            <input
              value={password}
              onChange={(event) => onPasswordChange(event.target.value)}
              placeholder="123456"
              type="password"
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  onSignIn();
                }
              }}
            />
          </label>
          <div className="login-actions">
            <button className="primary-button" type="button" onClick={onSignIn} disabled={busy}>
              <LogIn size={17} />
              <span>{busy ? "登录中" : "登录"}</span>
            </button>
            <button className="secondary-button" type="button" onClick={onGuest} disabled={busy}>
              <User size={17} />
              <span>游客模式</span>
            </button>
          </div>
          <div className="login-hint">内置账号：admin / 123456</div>
          {message && <div className={message.includes("错误") || message.includes("请输入") ? "error-box" : "archive-message"}>{message}</div>}
        </div>
      </section>
    </main>
  );
}

function DashboardPage({
  account,
  archives,
  busy,
  message,
  onNewInterview,
  onPractice,
  roles,
  selectedRole,
  onRoleChange,
  onRefresh,
  onRestore
}: {
  account: UserProfile;
  archives: ArchiveRecord[];
  busy: boolean;
  message: string | null;
  onNewInterview: () => void;
  onPractice: () => void;
  roles: PracticeCatalogRole[];
  selectedRole: string;
  onRoleChange: (value: string) => void;
  onRefresh: () => void;
  onRestore: (archive: ArchiveRecord) => void;
}) {
  const finishedCount = archives.filter((archive) => archive.status === "finished").length;
  const pausedCount = archives.filter((archive) => archive.status === "paused").length;
  const roleCount = new Set(archives.map((archive) => archive.roleId)).size;
  const roleStats = Array.from(
    archives.reduce<Map<string, number>>((map, archive) => {
      map.set(archive.roleId, (map.get(archive.roleId) ?? 0) + 1);
      return map;
    }, new Map())
  );
  const latest = archives[0];
  return (
    <section className="dashboard-grid">
      <section className="profile-hero">
        <div>
          <div className="eyebrow">我的</div>
          <h2>{account.displayName}</h2>
          <p>{account.mode === "guest" ? "游客模式会在本机保存档案。" : `账号：${account.username ?? account.displayName}`}</p>
        </div>
        <div className="dashboard-actions">
          <label className="dashboard-role-select">
            <span>目标岗位</span>
            <select value={selectedRole} onChange={(event) => onRoleChange(event.target.value)}>
              {roles.length ? (
                roles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.title}
                  </option>
                ))
              ) : (
                <option value="post_training_algorithm">大模型后训练算法岗</option>
              )}
            </select>
          </label>
          <button className="primary-button" type="button" onClick={onNewInterview}>
            <Play size={17} />
            <span>开始完整面试</span>
          </button>
          <button className="secondary-button" type="button" onClick={onPractice}>
            <BookOpenCheck size={17} />
            <span>专项练习</span>
          </button>
        </div>
      </section>

      <RoleBriefPanel roleId={selectedRole} />

      <section className="stats-row">
        <StatCard title="总面试次数" value={archives.length} detail={latest ? `最近：${latest.stage}` : "暂无记录"} />
        <StatCard title="完成回放" value={finishedCount} detail="可查看最终结果和记录" />
        <StatCard title="暂存进度" value={pausedCount} detail="可继续正在进行的面试" />
        <StatCard title="覆盖岗位" value={roleCount} detail={`当前支持 ${roles.length || 10} 个岗位方向`} />
      </section>

      <section className="role-stat-panel">
        <div className="panel-heading">
          <ClipboardCheck size={18} />
          <h2>岗位统计</h2>
        </div>
        {roleStats.length ? (
          <div className="role-stat-list">
            {roleStats.map(([roleId, count]) => (
              <article key={roleId}>
                <strong>{roleTitle(roleId)}</strong>
                <span>{count} 次</span>
              </article>
            ))}
          </div>
        ) : (
          <p className="muted">还没有完整面试或暂存进度。</p>
        )}
      </section>

      <ArchivePanel
        archives={archives}
        busy={busy}
        message={message}
        onRefresh={onRefresh}
        onRestore={onRestore}
      />
    </section>
  );
}

function RoleBriefPanel({ roleId, compact = false }: { roleId: string; compact?: boolean }) {
  const brief = roleBrief(roleId);
  return (
    <section className={`role-brief-panel ${compact ? "role-brief-compact" : ""}`}>
      <div>
        <span>{brief.family}</span>
        <strong>{roleTitle(roleId)}</strong>
        <p>{brief.positioning}</p>
      </div>
      <div className="role-brief-grid">
        {brief.tracks.map((track) => (
          <article key={track.title}>
            <strong>{track.title}</strong>
            <span>{track.detail}</span>
          </article>
        ))}
      </div>
    </section>
  );
}

function StatCard({ title, value, detail }: { title: string; value: number; detail: string }) {
  return (
    <article className="stat-card">
      <span>{title}</span>
      <strong>{value}</strong>
      <p>{detail}</p>
    </article>
  );
}

function CodingWorkspace({
  coding,
  question,
  code,
  elapsedSec,
  busy,
  error,
  onCodeChange,
  onHint,
  onSubmit,
  onNext,
  onFinish,
  canFinish
}: {
  coding: CodingState;
  question: CodingState["questions"][number] | null;
  code: string;
  elapsedSec: number;
  busy: boolean;
  error: string | null;
  onCodeChange: (value: string) => void;
  onHint: () => void;
  onSubmit: () => void;
  onNext: () => void;
  onFinish: () => void;
  canFinish: boolean;
}) {
  const canNext = Boolean(coding.evaluation) && coding.currentIndex < coding.questions.length - 1;
  const lastHint = coding.hints[coding.hints.length - 1];
  if (!question) {
    return null;
  }

  return (
    <section className="coding-workspace" aria-label="算法编程工作区">
      <div className="coding-header">
        <div>
          <div className="coding-kicker">
            <Code2 size={15} />
            <span>
              {coding.currentIndex + 1}/{coding.questions.length} · {question.kind === "ml_module" ? "专项代码" : question.source}
            </span>
          </div>
          <h3>{question.title}</h3>
        </div>
        <div className="coding-timer">
          <Timer size={16} />
          <span>{formatDuration(elapsedSec)}</span>
          <small>/ {question.timeLimitMinutes} min</small>
        </div>
      </div>

      <p className="coding-prompt">{question.prompt}</p>
      <div className="coding-tags">
        {question.constraints.map((constraint) => (
          <span key={constraint}>{constraint}</span>
        ))}
      </div>

      <textarea
        className="code-input"
        value={code}
        onChange={(event) => onCodeChange(event.target.value)}
        spellCheck={false}
        aria-label="代码输入"
      />

      {lastHint && (
        <div className={`coding-hint hint-${lastHint.severity}`}>
          <div>
            <Lightbulb size={16} />
            <strong>提示 · {formatDuration(lastHint.elapsedSec)}</strong>
          </div>
          <p>{lastHint.hint}</p>
          <small>{lastHint.nextStep}</small>
        </div>
      )}

      {coding.evaluation && (
        <div className="coding-evaluation">
          <div>
            <CheckCircle2 size={16} />
            <strong>{coding.evaluation.score}/100</strong>
            <span>{coding.evaluation.correctness}</span>
          </div>
          <p>{coding.evaluation.interviewerFeedback}</p>
          <small>追问：{coding.evaluation.followUpQuestion}</small>
        </div>
      )}

      {error && <div className="error-box">{error}</div>}

      <div className="coding-actions">
        <button className="secondary-button" type="button" onClick={onHint} disabled={busy}>
          <Lightbulb size={16} />
          <span>{busy ? "分析中" : "请求提示"}</span>
        </button>
        <button className="primary-button" type="button" onClick={onSubmit} disabled={busy}>
          <CheckCircle2 size={16} />
          <span>{busy ? "评估中" : "提交评估"}</span>
        </button>
        <button className="secondary-button" type="button" onClick={onNext} disabled={busy || !canNext}>
          <Play size={16} />
          <span>下一题</span>
        </button>
        <button className="secondary-button coding-finish-button" type="button" onClick={onFinish} disabled={busy || !canFinish}>
          <MessageSquareText size={16} />
          <span>完成编程环节</span>
        </button>
      </div>
    </section>
  );
}

function ArchivePanel({
  archives,
  busy,
  message,
  onRefresh,
  onRestore
}: {
  archives: ArchiveRecord[];
  busy: boolean;
  message: string | null;
  onRefresh: () => void;
  onRestore: (archive: ArchiveRecord) => void;
}) {
  return (
    <section className="archive-panel">
      <div className="panel-heading">
        <Archive size={18} />
        <h2>档案与回放</h2>
      </div>
      <div className="archive-actions">
        <button className="icon-button" type="button" onClick={onRefresh} disabled={busy}>
          <RotateCcw size={16} />
          <span>刷新</span>
        </button>
      </div>
      {message && <div className={message.includes("失败") || message.includes("请先") ? "warning-box" : "archive-message"}>{message}</div>}
      <div className="archive-list">
        {archives.length ? (
          archives.map((archive) => (
            <article key={archive.id}>
              <div>
                <strong>{archive.title}</strong>
                <span className={`archive-status archive-${archive.status}`}>{archive.status === "finished" ? "回放" : "进度"}</span>
              </div>
              <p>{archive.summary}</p>
              <small>
                {archive.stage} · {formatArchiveTime(archive.updatedAt)}
              </small>
              <button className="secondary-button" type="button" onClick={() => onRestore(archive)} disabled={busy}>
                <Play size={15} />
                <span>{archive.status === "paused" ? "恢复" : "查看"}</span>
              </button>
            </article>
          ))
        ) : (
          <p className="muted">暂无保存的面试档案。</p>
        )}
      </div>
    </section>
  );
}

function SpeechInputBar({
  supported,
  active,
  disabled,
  interim,
  error,
  onToggle
}: SpeechInputControl) {
  const unavailable = !supported;
  const buttonDisabled = disabled || unavailable;
  const status = unavailable ? "当前浏览器不支持语音输入" : active ? interim || "正在听" : error;
  return (
    <div className={`speech-input-bar${active ? " speech-input-active" : ""}`}>
      <button
        className={`icon-button speech-input-button${active ? " is-active" : ""}`}
        type="button"
        onClick={onToggle}
        disabled={buttonDisabled}
        aria-pressed={active}
        title={active ? "停止语音输入" : "开始语音输入"}
      >
        {active ? <MicOff size={16} /> : <Mic size={16} />}
        <span>{active ? "停止语音" : "语音输入"}</span>
      </button>
      {status && (
        <span className={error || unavailable ? "speech-input-status speech-input-error" : "speech-input-status"} aria-live="polite">
          {status}
        </span>
      )}
    </div>
  );
}

function PracticePanel({
  roles,
  selectedRole,
  selectedModule,
  modules,
  practice,
  answer,
  feedback,
  busy,
  error,
  speechInput,
  onRoleChange,
  onModuleChange,
  onStart,
  onAnswerChange,
  onSubmit
}: {
  roles: PracticeCatalogRole[];
  selectedRole: string;
  selectedModule: string;
  modules: PracticeCatalogRole["modules"];
  practice: PracticeState | null;
  answer: string;
  feedback: PracticeTurnFeedback | null;
  busy: boolean;
  error: string | null;
  speechInput: SpeechInputControl;
  onRoleChange: (value: string) => void;
  onModuleChange: (value: string) => void;
  onStart: () => void;
  onAnswerChange: (value: string) => void;
  onSubmit: () => void;
}) {
  const module = modules.find((item) => item.id === selectedModule);
  const isCodingPractice = practice?.kind === "coding_ml" || practice?.kind === "coding_leetcode";
  return (
    <section className="practice-panel">
      <div className="panel-heading">
        <BookOpenCheck size={18} />
        <h2>专项练习</h2>
      </div>
      <div className="practice-selectors">
        <label>
          <span>岗位</span>
          <select value={selectedRole} onChange={(event) => onRoleChange(event.target.value)}>
            {roles.map((role) => (
              <option key={role.id} value={role.id}>
                {role.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>模块</span>
          <select value={selectedModule} onChange={(event) => onModuleChange(event.target.value)}>
            {modules.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title}
              </option>
            ))}
          </select>
        </label>
        <button className="primary-button" type="button" onClick={onStart} disabled={busy || !selectedModule}>
          <Play size={16} />
          <span>{practice ? "重新练习" : "开始练习"}</span>
        </button>
      </div>
      <RoleBriefPanel roleId={selectedRole} compact />
      {module && <p className="practice-module-desc">{module.description}</p>}
      {practice ? (
        <div className="practice-workspace">
          <div className="practice-question">
            <span>
              {practice.moduleTitle} · {Math.min(practice.turn + 1, practice.targetTurns)}/{practice.targetTurns}
            </span>
            <p>{practice.done ? "本轮专项练习已完成。" : practice.currentQuestion}</p>
            {practice.codingQuestion && (
              <div className="coding-tags">
                <span>{practice.codingQuestion.source}</span>
                <span>{practice.codingQuestion.difficulty}</span>
                <span>{practice.codingQuestion.timeLimitMinutes} min</span>
              </div>
            )}
          </div>
          <textarea
            className={isCodingPractice ? "practice-answer code-input" : "practice-answer"}
            value={answer}
            onChange={(event) => onAnswerChange(event.target.value)}
            placeholder={isCodingPractice ? "在这里写 Python 代码" : "输入本模块练习回答"}
            spellCheck={false}
            disabled={busy || practice.done}
          />
          {!isCodingPractice && (
            <SpeechInputBar
              supported={speechInput.supported}
              active={speechInput.active}
              disabled={speechInput.disabled}
              interim={speechInput.interim}
              error={speechInput.error}
              onToggle={speechInput.onToggle}
            />
          )}
          <div className="practice-actions">
            <button className="primary-button" type="button" onClick={onSubmit} disabled={busy || practice.done || !answer.trim()}>
              <Send size={16} />
              <span>{busy ? "评估中" : "提交练习"}</span>
            </button>
          </div>
          {feedback && (
            <div className="practice-feedback">
              <div>
                <strong>{feedback.score}/100</strong>
                <span>{feedback.done ? "已完成" : "继续练习"}</span>
              </div>
              <p>{feedback.feedback}</p>
              <SummaryList title="亮点" items={feedback.strengths} />
              <SummaryList title="薄弱点" items={feedback.gaps} />
              {feedback.solutionGuide?.length ? <SummaryList title="题解要点" items={feedback.solutionGuide} /> : null}
            </div>
          )}
        </div>
      ) : (
        <p className="muted">先选择岗位和模块；不同岗位会有不同专项模块。</p>
      )}
      {error && <div className="error-box">{error}</div>}
    </section>
  );
}

function SummaryList({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="summary-list">
      <strong>{title}</strong>
      {items.length ? (
        <ul>
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : (
        <p className="muted">暂无</p>
      )}
    </div>
  );
}

function SummaryText({ title, text }: { title: string; text: string }) {
  return (
    <div className="summary-list">
      <strong>{title}</strong>
      <p className="muted">{text || "暂无"}</p>
    </div>
  );
}

function ResumeAnalysisDetails({ analysis }: { analysis: NonNullable<MemoryState["resumeAnalysis"]> }) {
  return (
    <div className="resume-analysis-details">
      {analysis.projectProbePlan.slice(0, 2).map((project) => (
        <article key={project.projectName}>
          <strong>项目验证 · {project.projectName}</strong>
          <p>{project.riskIfVague}</p>
          <ul>
            {project.mustVerify.slice(0, 3).map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </article>
      ))}
      {analysis.paperProbePlan.slice(0, 1).map((paper) => (
        <article key={paper.paperTitle}>
          <strong>论文验证 · {paper.paperTitle}</strong>
          <ul>
            {paper.mustVerify.slice(0, 4).map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </article>
      ))}
    </div>
  );
}

function CandidatePacketSummary({ packet }: { packet: CandidatePacket }) {
  return (
    <div className="packet-summary">
      <div>
        <strong>{packet.name}</strong>
        <span>{packet.targetRole}</span>
      </div>
      <p>{packet.background}</p>
      <div className="packet-tags">
        {packet.projects.slice(0, 2).map((project) => (
          <span key={project.name}>{project.name}</span>
        ))}
        <span>{packet.paper.title}</span>
      </div>
    </div>
  );
}

function parseCandidatePacket(text: string): { packet: CandidatePacket | null; error?: string } {
  if (!text.trim()) {
    return { packet: null };
  }
  try {
    const parsed = JSON.parse(text) as CandidatePacket;
    if (!parsed.name || !parsed.targetRole || !Array.isArray(parsed.projects) || !parsed.paper?.title) {
      return { packet: null, error: "候选人包需要包含 name、targetRole、projects 和 paper。" };
    }
    return { packet: parsed };
  } catch (error) {
    return { packet: null, error: error instanceof Error ? error.message : String(error) };
  }
}

function phaseProgressLabel(progress: PhaseProgressItem[], phase: PhaseProgressItem["phase"]): string {
  const item = progress.find((entry) => entry.phase === phase);
  if (!item) {
    return "未开始";
  }
  if (item.completed) {
    return "已完成";
  }
  if (item.current) {
    return `当前 ${item.answered}/${item.target}`;
  }
  return "待进行";
}

function formatDuration(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function getSpeechRecognitionConstructor(): BrowserSpeechRecognitionConstructor | undefined {
  if (typeof window === "undefined") {
    return undefined;
  }
  return window.SpeechRecognition ?? window.webkitSpeechRecognition;
}

function preferredSpeechLanguage(): string {
  const language = typeof navigator !== "undefined" ? navigator.language : "";
  return language && language.toLowerCase().startsWith("zh") ? language : "zh-CN";
}

function mergeSpeechTranscript(current: string, transcript: string): string {
  const addition = transcript.replace(/\s+/g, " ").trim();
  if (!addition) {
    return current;
  }
  const base = current.trimEnd();
  if (!base) {
    return addition;
  }
  const separator = /[\s\n，,。.!！?？；;：:]$/.test(base) ? "" : " ";
  return `${base}${separator}${addition}`;
}

function speechInputErrorLabel(error: string): string {
  const labels: Record<string, string> = {
    "not-allowed": "麦克风权限被拒绝",
    "service-not-allowed": "语音服务不可用",
    "audio-capture": "没有检测到可用麦克风",
    network: "语音识别网络异常",
    "no-speech": "没有检测到语音",
    aborted: "语音输入已停止"
  };
  return labels[error] ?? "语音输入中断";
}

function providerLabel(providerStatus: "qwen" | "fallback" | "idle"): string {
  if (providerStatus === "qwen") {
    return "百炼在线";
  }
  if (providerStatus === "fallback") {
    return "本地降级";
  }
  return "未连接";
}

function loadStoredProfile(): UserProfile | null {
  try {
    const raw = localStorage.getItem("interviewx_profile");
    return raw ? (JSON.parse(raw) as UserProfile) : null;
  } catch {
    return null;
  }
}

function archiveTitle(status: "paused" | "finished"): string {
  const now = new Date();
  const stamp = `${now.getMonth() + 1}-${now.getDate()} ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  return status === "finished" ? `完整面试回放 ${stamp}` : `暂停进度 ${stamp}`;
}

function formatArchiveTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return `${date.getMonth() + 1}-${date.getDate()} ${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function roleTitle(roleId: string): string {
  const titles: Record<string, string> = {
    post_training_algorithm: "大模型后训练算法岗",
    rag_agent_algorithm: "大模型应用 / RAG / Agent 算法岗",
    pretraining_algorithm: "大模型预训练 / 基座模型算法岗",
    ai_infra: "AI Infra 工程师",
    backend_high_concurrency: "后端开发工程师（Java / Go 高并发）",
    frontend_react_ts: "前端工程师（React / TypeScript / 工程化）",
    operator_cuda: "算子开发工程师（CUDA / Triton / 性能优化）",
    sre_devops: "运维开发 / SRE / 云原生工程师",
    system_architect: "系统架构师（分布式 / 微服务 / 高可用）",
    database_engineer: "数据库工程师（MySQL / PostgreSQL / 分布式数据库）"
  };
  return titles[roleId] ?? roleId;
}

function jobDescriptionForRole(roleId: string): string {
  const title = roleTitle(roleId);
  const descriptions: Record<string, string> = {
    post_training_algorithm:
      "岗位：大模型后训练算法岗。重点考察 SFT、RLHF/DPO、偏好数据、评测体系、LoRA/QLoRA、训练与部署工程能力。",
    rag_agent_algorithm:
      "岗位：大模型应用 / RAG / Agent 算法岗。重点考察 RAG 检索链路、Agent 工具调用、LLM 应用评测、幻觉治理、权限安全和生产化落地。",
    pretraining_algorithm:
      "岗位：大模型预训练 / 基座模型算法岗。重点考察预训练数据治理、Transformer 架构、Tokenizer、长上下文、MoE、训练稳定性和评测污染。",
    ai_infra:
      "岗位：AI Infra 工程师。重点考察训练平台、推理服务、GPU 调度、vLLM/TensorRT-LLM、FSDP/ZeRO、模型发布、监控和故障排查。",
    backend_high_concurrency:
      "岗位：后端开发工程师（Java / Go 高并发）。重点考察 Java/Go 并发、MySQL、Redis、MQ、分布式一致性、限流熔断、高并发系统设计和编码能力。",
    frontend_react_ts:
      "岗位：前端工程师（React / TypeScript / 工程化）。重点考察 JavaScript、React、TypeScript、浏览器、性能优化、组件设计、工程化和前端系统设计。",
    operator_cuda:
      "岗位：算子开发工程师（CUDA / Triton / 性能优化）。重点考察 CUDA/Triton 并行模型、访存优化、shared memory、Tensor Core、PyTorch Extension、profile、数值校验、算子融合和上线 fallback。",
    sre_devops:
      "岗位：运维开发 / SRE / 云原生工程师。重点考察 Linux/网络、Kubernetes、Prometheus/OpenTelemetry、SLO/error budget、灰度发布、故障排查、事故复盘和自动化运维。",
    system_architect:
      "岗位：系统架构师（分布式 / 微服务 / 高可用）。重点考察业务建模、容量估算、DDD、微服务边界、一致性、高可用、架构治理、成本、安全和演进落地。",
    database_engineer:
      "岗位：数据库工程师（MySQL / PostgreSQL / 分布式数据库）。重点考察索引、MVCC、锁、执行计划、WAL/binlog、复制、高可用、分库分表、分布式事务、迁移和数据校验。"
  };
  return descriptions[roleId] ?? `岗位：${title}。请基于候选人简历定制真实技术面试。`;
}

function roleBrief(roleId: string): {
  family: string;
  positioning: string;
  tracks: Array<{ title: string; detail: string }>;
} {
  const briefs: Record<
    string,
    {
      family: string;
      positioning: string;
      tracks: Array<{ title: string; detail: string }>;
    }
  > = {
    post_training_algorithm: {
      family: "算法 · 后训练",
      positioning: "从项目、论文、八股、手撕代码到评估报告，重点验证 SFT、DPO/RLHF、评测和上线闭环。",
      tracks: [
        { title: "项目深挖", detail: "数据、实验、指标、badcase" },
        { title: "论文追问", detail: "DPO/RLHF/LoRA 机制与局限" },
        { title: "编码", detail: "偏好数据、评测污染、训练日志" }
      ]
    },
    rag_agent_algorithm: {
      family: "算法 · LLM 应用",
      positioning: "面向企业 RAG/Agent 落地，拆检索、工具、评测、安全、成本和线上 badcase。",
      tracks: [
        { title: "检索链路", detail: "chunk、embedding、rerank、query rewrite" },
        { title: "Agent 工程", detail: "tool schema、权限、幂等、轨迹" },
        { title: "评测闭环", detail: "faithfulness、recall、LLM-as-judge" }
      ]
    },
    pretraining_algorithm: {
      family: "算法 · 基座模型",
      positioning: "聚焦预训练数据、模型架构、训练稳定性、scaling 和污染排查。",
      tracks: [
        { title: "数据治理", detail: "mixture、去重、血缘、污染" },
        { title: "模型机制", detail: "Tokenizer、RoPE、GQA、MoE" },
        { title: "训练系统", detail: "loss spike、FSDP/ZeRO、吞吐" }
      ]
    },
    ai_infra: {
      family: "工程 · AI Infra",
      positioning: "验证训练平台、推理服务、GPU 调度、发布回滚和多租户成本治理。",
      tracks: [
        { title: "Serving", detail: "KV cache、batching、TTFT/TPOT" },
        { title: "训练平台", detail: "NCCL、checkpoint、调度" },
        { title: "可靠性", detail: "灰度、限流、成本归因" }
      ]
    },
    backend_high_concurrency: {
      family: "工程 · 后端",
      positioning: "围绕 QPS、SLA、数据库、缓存、MQ、限流降级和线上事故验证工程深度。",
      tracks: [
        { title: "高并发", detail: "限流、缓存、幂等、锁" },
        { title: "语言基础", detail: "Java/JMM、Go/GMP、线程池" },
        { title: "系统设计", detail: "秒杀、短链、订单、Feed" }
      ]
    },
    frontend_react_ts: {
      family: "工程 · 前端",
      positioning: "验证复杂 React 应用、组件设计、TypeScript 建模、Web Vitals 和工程化质量。",
      tracks: [
        { title: "React", detail: "hooks、状态、渲染性能" },
        { title: "浏览器", detail: "渲染、安全、缓存、监控" },
        { title: "编码", detail: "Promise pool、虚拟列表、类型工具" }
      ]
    },
    operator_cuda: {
      family: "工程 · 算子性能",
      positioning: "围绕 CUDA/Triton kernel、profile、数值门禁、框架接入和端到端收益做高强度核验。",
      tracks: [
        { title: "CUDA/Triton", detail: "warp、tile、访存、shared memory" },
        { title: "Profile", detail: "Nsight、roofline、occupancy、P99" },
        { title: "工程化", detail: "Extension、fallback、CI、灰度" }
      ]
    },
    sre_devops: {
      family: "工程 · SRE",
      positioning: "从线上事故、SLO、Kubernetes、可观测性和发布体系判断稳定性工程能力。",
      tracks: [
        { title: "排障", detail: "Linux、网络、故障域、止血" },
        { title: "云原生", detail: "K8s、HPA、探针、多集群" },
        { title: "可观测性", detail: "SLO、告警、trace、复盘" }
      ]
    },
    system_architect: {
      family: "工程 · 架构",
      positioning: "从业务目标、领域边界、容量、一致性、高可用和治理机制验证架构判断。",
      tracks: [
        { title: "系统设计", detail: "容量、链路、故障、演进" },
        { title: "领域建模", detail: "DDD、事件、聚合、契约" },
        { title: "治理", detail: "服务分级、成本、安全、技术债" }
      ]
    },
    database_engineer: {
      family: "工程 · 数据库",
      positioning: "深挖索引、事务、锁、执行计划、复制、高可用、分片和数据迁移风险。",
      tracks: [
        { title: "SQL 优化", detail: "索引、执行计划、慢查询" },
        { title: "事务复制", detail: "MVCC、锁、WAL/binlog、延迟" },
        { title: "分布式", detail: "分片、全局索引、灾备校验" }
      ]
    }
  };
  return briefs[roleId] ?? briefs.post_training_algorithm;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asNullableString(value: unknown): string | null {
  return typeof value === "string" && value ? value : null;
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function withDefaultPose(avatar: AvatarControl): AvatarControl {
  return {
    ...avatar,
    pose: avatar.pose ?? "neutral"
  };
}

function speakWithBrowserFallback(text: string): Promise<void> {
  return new Promise((resolve) => {
    if (!("speechSynthesis" in window)) {
      resolve();
      return;
    }
    const utterance = createUtterance(text);
    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();
    window.speechSynthesis.speak(utterance);
  });
}

function createUtterance(text: string) {
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "zh-CN";
  utterance.rate = 1.18;
  utterance.pitch = 0.78;
  const voices = window.speechSynthesis?.getVoices?.() ?? [];
  const preferred =
    voices.find((voice) => /zh|Chinese|普通话|Mandarin/i.test(`${voice.lang} ${voice.name}`) && /male|男|yunxi|kangkang|yaoyao/i.test(voice.name)) ??
    voices.find((voice) => /zh|Chinese|普通话|Mandarin/i.test(`${voice.lang} ${voice.name}`));
  if (preferred) {
    utterance.voice = preferred;
  }
  return utterance;
}

function splitSpeechChunks(text: string, flush: boolean): { chunks: string[]; rest: string } {
  const chunks: string[] = [];
  let start = 0;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const currentLength = index - start + 1;
    const hardBoundary = /[。！？!?；;]/.test(char);
    const softBoundary = /[，、,：:]/.test(char);
    const longEnough = currentLength >= 96;

    if ((hardBoundary && currentLength >= 18) || (softBoundary && currentLength >= 44) || longEnough) {
      const chunk = text.slice(start, index + 1).trim();
      if (chunk) {
        chunks.push(chunk);
      }
      start = index + 1;
    }
  }

  const rest = text.slice(start);
  if (flush && rest.trim()) {
    chunks.push(rest.trim());
    return { chunks, rest: "" };
  }

  return { chunks, rest };
}

export default App;
