import {
  Bot,
  BrainCircuit,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  FileText,
  Lightbulb,
  MessageSquareText,
  Play,
  Send,
  Square,
  Timer,
  Upload,
  Volume2,
  VolumeX
} from "lucide-react";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  finishCoding,
  finishInterview,
  nextCodingQuestion,
  parseSupplementalMaterials,
  parseResumePdf,
  requestCodingHint,
  startCoding,
  startSession,
  streamCandidateMessage,
  submitCoding,
  synthesizeSpeech
} from "./api";
import { AvatarStage } from "./AvatarStage";
import { DEFAULT_JD, EMPTY_LIP_CUE } from "./defaults";
import type {
  BehaviorSignal,
  AvatarControl,
  CandidatePacket,
  CodingState,
  EvaluationReport,
  FlowState,
  InterviewPlan,
  LipCue,
  MemoryState,
  PhaseProgressItem,
  SupplementalMaterial,
  UiMessage
} from "./types";
import "./styles.css";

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
  const [coding, setCoding] = useState<CodingState | null>(null);
  const [codeDraft, setCodeDraft] = useState("");
  const [codingElapsedSec, setCodingElapsedSec] = useState(0);
  const [codingBusy, setCodingBusy] = useState(false);
  const [codingError, setCodingError] = useState<string | null>(null);
  const speechQueueRef = useRef<string[]>([]);
  const speechBufferRef = useRef("");
  const speechSpeakingRef = useRef(false);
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
      const result = await parseResumePdf(file, jobDescription);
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
      const result = await parseSupplementalMaterials(files, jobDescription);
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
        jobDescription,
        maxTurns: 22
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

    const currentAnswer = answer.trim();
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

  return (
    <main className="app-shell">
      <section className="topbar" aria-label="InterViewX">
        <div>
          <div className="eyebrow">InterViewX</div>
          <h1>大模型后训练算法岗 AI 面试官</h1>
        </div>
        <div className="topbar-actions">
          <button className="icon-button" type="button" onClick={toggleVoice}>
            {voiceEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
            <span>{voiceEnabled ? "朗读开" : "朗读关"}</span>
          </button>
          <button className="secondary-button" type="button" onClick={resetDemo}>
            <Square size={17} />
            <span>重置</span>
          </button>
        </div>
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

          <div className="panel-heading compact">
            <BrainCircuit size={18} />
            <h2>岗位 JD</h2>
          </div>
          <textarea
            className="jd-input"
            value={jobDescription}
            onChange={(event) => setJobDescription(event.target.value)}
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
              {coding.currentIndex + 1}/{coding.questions.length} · {question.kind === "ml_module" ? "机器学习模块" : question.source}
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
        aria-label="Python 代码输入"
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

function providerLabel(providerStatus: "qwen" | "fallback" | "idle"): string {
  if (providerStatus === "qwen") {
    return "百炼在线";
  }
  if (providerStatus === "fallback") {
    return "本地降级";
  }
  return "未连接";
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
