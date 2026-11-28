import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  MonitorPlay,
  Radio,
  Star,
  CheckCircle2,
  XCircle,
  Clock,
  BookOpen,
  User,
  Award,
  Sparkles,
  BarChart3,
  Calendar,
  MessageSquare,
  RefreshCw,
  Code2,
  PenTool,
  Mic,
  GraduationCap,
  Hand,
  Send,
  BookOpenCheck,
  Copy,
  ExternalLink,
  Download,
  FileText,
  HelpCircle,
  Check,
  Upload,
  Paperclip,
  Image as ImageIcon,
  FolderCheck,
  Link as LinkIcon,
} from "lucide-react";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import Badge from "../../components/ui/Badge";
import {
  getActiveLecture,
  getActivities,
  getStudentActivities,
  updateActivity,
} from "../../services/classroomService";
import { useAuth } from "../../contexts/AuthContext";
import toast from "react-hot-toast";

function StudentClassroom() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [activeLecture, setActiveLecture] = useState(null);
  const [myLiveActivity, setMyLiveActivity] = useState(null);
  const [pastActivities, setPastActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Hand raise state
  const [isHandRaised, setIsHandRaised] = useState(() => {
    return localStorage.getItem("sms_student_hand_raised") === "true";
  });

  // Broadcasted question & challenge state
  const [activeBroadcast, setActiveBroadcast] = useState(() => {
    try {
      const q =
        localStorage.getItem("sms_active_live_broadcast") ||
        localStorage.getItem("sms_active_live_question");
      return q ? JSON.parse(q) : null;
    } catch {
      return null;
    }
  });

  // Live takeaways state
  const [liveTakeaways, setLiveTakeaways] = useState(() => {
    try {
      const saved = localStorage.getItem("sms_active_lecture_takeaways");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Assigned tasks by criterion (from lecture or localStorage)
  const [criterionTasks, setCriterionTasks] = useState(() => {
    try {
      const saved = localStorage.getItem("sms_active_criterion_tasks");
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Student Task Submission State
  const [submissionNotes, setSubmissionNotes] = useState({});
  const [submissionLinks, setSubmissionLinks] = useState({});
  const [submissionFiles, setSubmissionFiles] = useState({});
  const [uploadingCriterion, setUploadingCriterion] = useState("");

  const [studentAnswer, setStudentAnswer] = useState("");
  const [submittedAnswer, setSubmittedAnswer] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [submittedQuiz, setSubmittedQuiz] = useState(false);
  const [quizScore, setQuizScore] = useState(0);

  useEffect(() => {
    const handleStorage = () => {
      try {
        const q =
          localStorage.getItem("sms_active_live_broadcast") ||
          localStorage.getItem("sms_active_live_question");
        setActiveBroadcast(q ? JSON.parse(q) : null);
        setIsHandRaised(localStorage.getItem("sms_student_hand_raised") === "true");
        const t = localStorage.getItem("sms_active_lecture_takeaways");
        setLiveTakeaways(t ? JSON.parse(t) : null);
        const tasks = localStorage.getItem("sms_active_criterion_tasks");
        setCriterionTasks(tasks ? JSON.parse(tasks) : {});
      } catch {}
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const handleCopyCode = (code) => {
    if (!code) return;
    navigator.clipboard.writeText(code);
    setCopiedCode(true);
    toast.success("Starter code copied to clipboard!");
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleToggleHandRaise = () => {
    const next = !isHandRaised;
    setIsHandRaised(next);
    localStorage.setItem("sms_student_hand_raised", String(next));
    window.dispatchEvent(new Event("storage"));
    if (next) {
      toast.success("Hand raised! Your instructor has been notified.");
    } else {
      toast("Hand lowered.");
    }
  };

  const handleSubmitLiveAnswer = async (e) => {
    e.preventDefault();
    if (!studentAnswer.trim()) return;

    try {
      setSubmittedAnswer(true);
      const isCoding = activeBroadcast?.type === "coding";
      if (myLiveActivity?.id) {
        const payload = isCoding
          ? {
              coding_answer: true,
              participation_score: Math.min(100, (myLiveActivity.participation_score || 50) + 25),
            }
          : {
              written_answer: true,
              participation_score: Math.min(100, (myLiveActivity.participation_score || 50) + 20),
            };

        await updateActivity(myLiveActivity.id, payload).catch(() => {});
        setMyLiveActivity((prev) => (prev ? { ...prev, ...payload } : prev));
      }
      toast.success(
        isCoding
          ? "Coding solution submitted! +25 Participation Points Awarded"
          : "Answer submitted to instructor! +20 Participation Points Awarded"
      );
    } catch (err) {
      console.error(err);
      toast.error("Failed to submit response.");
    }
  };

  const handleSubmitQuiz = async () => {
    const questions = activeBroadcast?.questions || [];
    if (questions.length === 0) return;

    let correctCount = 0;
    questions.forEach((q, idx) => {
      if (quizAnswers[idx] === q.answer) {
        correctCount += 1;
      }
    });

    setQuizScore(correctCount);
    setSubmittedQuiz(true);

    if (myLiveActivity?.id) {
      const addedPoints = Math.round((correctCount / questions.length) * 20);
      const payload = {
        written_answer: true,
        participation_score: Math.min(100, (myLiveActivity.participation_score || 50) + addedPoints),
      };
      await updateActivity(myLiveActivity.id, payload).catch(() => {});
      setMyLiveActivity((prev) => (prev ? { ...prev, ...payload } : prev));
    }
    toast.success(`Quiz submitted! Scored ${correctCount}/${questions.length} questions correctly.`);
  };

  const handleStudentFileUpload = (e, critId) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result;
      setSubmissionFiles((prev) => ({
        ...prev,
        [critId]: {
          name: file.name,
          size: (file.size / 1024).toFixed(1) + " KB",
          type: file.type || "application/octet-stream",
          data: base64,
        },
      }));
      toast.success(`Attached "${file.name}"`);
    };
    reader.readAsDataURL(file);
  };

  const handleStudentSubmitCriterionTask = async (critId) => {
    if (!myLiveActivity?.id) {
      toast.error("You are not registered in this active lecture session.");
      return;
    }

    const note = submissionNotes[critId] || "";
    const link = submissionLinks[critId] || "";
    const file = submissionFiles[critId] || null;

    if (!note.trim() && !link.trim() && !file) {
      toast.error("Please enter solution notes, code, an online link, or upload a file.");
      return;
    }

    try {
      setUploadingCriterion(critId);
      const currentSubs = { ...(myLiveActivity.submissions || {}) };
      currentSubs[critId] = {
        submitted_at: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        text: note.trim(),
        link: link.trim(),
        file_name: file?.name || "",
        file_size: file?.size || "",
        file_type: file?.type || "",
        file_data: file?.data || "",
      };

      const payload = {
        submissions: currentSubs,
      };

      if (critId === "coding") payload.coding_answer = true;
      if (critId === "written") payload.written_answer = true;
      if (critId === "homework") payload.homework_completed = true;

      const updated = await updateActivity(myLiveActivity.id, payload);
      setMyLiveActivity((prev) => (prev ? { ...prev, ...payload, ...updated } : prev));
      window.dispatchEvent(new Event("storage"));
      toast.success("Task submitted to faculty! Your instructor can now review and grade your work.");
    } catch (err) {
      console.error("Task submission error:", err);
      toast.error("Failed to submit task.");
    } finally {
      setUploadingCriterion("");
    }
  };

  useEffect(() => {
    loadClassroomData();
    // Poll active lecture every 15s
    const interval = setInterval(loadClassroomData, 15000);
    return () => clearInterval(interval);
  }, []);

  const loadClassroomData = async (isManual = false) => {
    try {
      if (isManual) setRefreshing(true);
      else if (!activeLecture) setLoading(true);

      const [active, past] = await Promise.all([
        getActiveLecture().catch(() => null),
        getStudentActivities().catch(() => []),
      ]);

      setActiveLecture(active);
      if (active?.criterion_tasks && typeof active.criterion_tasks === "object" && Object.keys(active.criterion_tasks).length > 0) {
        setCriterionTasks(active.criterion_tasks);
        localStorage.setItem("sms_active_criterion_tasks", JSON.stringify(active.criterion_tasks));
      } else {
        const saved = localStorage.getItem("sms_active_criterion_tasks");
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            if (parsed && typeof parsed === "object") setCriterionTasks(parsed);
          } catch {}
        }
      }
      const pastList = Array.isArray(past) ? past : past?.results || [];
      setPastActivities(pastList);

      if (active) {
        // Fetch activity for current student in this lecture
        const lectureActivities = await getActivities(active.id).catch(() => []);
        const list = Array.isArray(lectureActivities) ? lectureActivities : lectureActivities?.results || [];
        // Match by student id or user student_id
        const myAct = list.find(
          (a) =>
            a.student?.id === user?.student_id ||
            a.student?.name === user?.name ||
            a.student?.roll_no === user?.username
        );
        setMyLiveActivity(myAct || null);
      } else {
        setMyLiveActivity(null);
      }
    } catch (err) {
      console.error("Failed to load student classroom data:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Metrics from past activities
  const totalLectures = pastActivities.length;
  const avgScore =
    totalLectures > 0
      ? Math.round(
          pastActivities.reduce((acc, a) => acc + (a.participation_score || 0), 0) /
            totalLectures
        )
      : 0;
  const codingAnswers = pastActivities.filter((a) => a.coding_answer).length;
  const oralAnswers = pastActivities.filter((a) => a.oral_answer).length;

  return (
    <div className="space-y-6 sm:space-y-7 w-full max-w-full">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-100">
            <Radio size={13} className={activeLecture ? "animate-pulse text-emerald-600" : "text-slate-400"} />
            <span>{activeLecture ? "Live Session In Progress" : "Interactive Classroom Hub"}</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
            Live Classroom & Participation
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Track real-time teacher evaluations, active class participation scores, and lecture learning history.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          icon={RefreshCw}
          loading={refreshing}
          onClick={() => loadClassroomData(true)}
          className="self-start sm:self-auto font-semibold shadow-xs"
        >
          Refresh Live Status
        </Button>
      </div>

      {/* ========================================================
          ACTIVE LIVE LECTURE CARD (IF RUNNING)
      ======================================================== */}
      {activeLecture ? (
        <div className="relative overflow-hidden rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-emerald-950 via-slate-900 to-indigo-950 p-6 sm:p-8 text-white shadow-xl animate-fade-in">
          {/* Subtle glow */}
          <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-emerald-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-indigo-500/20 blur-3xl" />

          <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300 border border-emerald-500/30">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
                <span>NOW STREAMING LIVE</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                {activeLecture.subject_name || "Live Subject"}
              </h2>
              <p className="text-sm sm:text-base text-slate-300 font-medium">
                Topic: <span className="text-white font-bold">{activeLecture.topic}</span>
              </p>
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 pt-1">
                <span className="inline-flex items-center gap-1.5">
                  <User size={13} className="text-emerald-400" />
                  <span>Faculty: <strong>{activeLecture.faculty_name}</strong></span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen size={13} className="text-emerald-400" />
                  <span>{activeLecture.department} • {activeLecture.year} Div {activeLecture.division}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock size={13} className="text-emerald-400" />
                  <span>Started {new Date(activeLecture.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </span>
              </div>
            </div>

            {/* Participation score badge & Raise Hand action */}
            <div className="flex flex-col items-center gap-3 shrink-0">
              <div className="rounded-2xl border border-white/10 bg-white/10 p-5 backdrop-blur-md text-center min-w-[180px]">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                  Live Score
                </span>
                <p className="mt-1 text-4xl sm:text-5xl font-black text-white">
                  {myLiveActivity?.participation_score ?? "—"}
                </p>
                <span className="mt-1 text-[11px] font-medium text-slate-300 block">
                  {myLiveActivity ? "Calculated live" : "Evaluating in progress..."}
                </span>
              </div>

              {/* Interactive Raise Hand Button */}
              <button
                type="button"
                onClick={handleToggleHandRaise}
                className={`w-full py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer shadow-md ${
                  isHandRaised
                    ? "bg-amber-400 text-slate-900 ring-4 ring-amber-400/30 animate-pulse"
                    : "bg-white/15 hover:bg-white/25 text-white border border-white/20"
                }`}
              >
                <Hand size={15} />
                <span>{isHandRaised ? "Hand Raised ✋ (Lower)" : "Raise Hand to Speak"}</span>
              </button>
            </div>
          </div>

          {/* Student's live activity breakdown */}
          {myLiveActivity && (
            <div className="relative z-10 mt-6 pt-6 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl bg-white/5 p-3 border border-white/10">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span>Attendance</span>
                  {myLiveActivity.attendance === "Present" ? (
                    <CheckCircle2 size={15} className="text-emerald-400" />
                  ) : (
                    <XCircle size={15} className="text-rose-400" />
                  )}
                </div>
                <p className="mt-1 font-bold text-sm text-white">{myLiveActivity.attendance}</p>
              </div>

              <div className="rounded-xl bg-white/5 p-3 border border-white/10">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span>Oral Answer</span>
                  {myLiveActivity.oral_answer ? (
                    <CheckCircle2 size={15} className="text-emerald-400" />
                  ) : (
                    <span className="text-[11px] text-slate-400">None</span>
                  )}
                </div>
                <p className="mt-1 font-bold text-sm text-white">
                  {myLiveActivity.oral_answer ? "+20 Pts" : "0 Pts"}
                </p>
              </div>

              <div className="rounded-xl bg-white/5 p-3 border border-white/10">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span>Coding Answer</span>
                  {myLiveActivity.coding_answer ? (
                    <CheckCircle2 size={15} className="text-emerald-400" />
                  ) : (
                    <span className="text-[11px] text-slate-400">None</span>
                  )}
                </div>
                <p className="mt-1 font-bold text-sm text-white">
                  {myLiveActivity.coding_answer ? "+25 Pts" : "0 Pts"}
                </p>
              </div>

              <div className="rounded-xl bg-white/5 p-3 border border-white/10">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span>Homework Task</span>
                  {myLiveActivity.homework_completed ? (
                    <CheckCircle2 size={15} className="text-emerald-400" />
                  ) : (
                    <span className="text-[11px] text-slate-400">Pending</span>
                  )}
                </div>
                <p className="mt-1 font-bold text-sm text-white">
                  {myLiveActivity.homework_completed ? "+15 Pts" : "0 Pts"}
                </p>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* NO LIVE LECTURE BANNER */
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-500/20">
                <MonitorPlay size={24} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-800">
                  No Live Lecture Active Right Now
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-slate-500 max-w-xl">
                  When your faculty starts a live classroom session for your branch and division, real-time participation indicators and evaluation updates will automatically display here.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 shrink-0">
              <Clock size={13} className="text-slate-400" />
              <span>Standby Mode</span>
            </span>
          </div>
        </div>
      )}

      {/* ========================================================
          LIVE BROADCAST: CODING CHALLENGE, QUIZ, OR RESOURCE
      ======================================================== */}
      {activeLecture && activeBroadcast && (
        <div className="rounded-3xl border-2 border-indigo-500/40 bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-900 p-5 sm:p-7 text-white shadow-xl animate-fade-in space-y-4">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-ping shrink-0" />
              <div className="flex items-center gap-2 flex-wrap">
                <span className="rounded-md bg-indigo-500/30 border border-indigo-400/30 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-indigo-300">
                  {activeBroadcast.type === "coding"
                    ? "Live Coding Challenge"
                    : activeBroadcast.type === "quiz"
                    ? "Live Classroom Quiz"
                    : activeBroadcast.type === "file"
                    ? "Classroom Resource File"
                    : "Classroom Question"}
                </span>
                <h3 className="text-sm sm:text-base font-bold text-white">
                  {activeBroadcast.title || activeBroadcast.question}
                </h3>
              </div>
            </div>
            <span className="text-[11px] text-indigo-300 font-semibold font-mono self-start sm:self-auto">
              Sent at {activeBroadcast.timestamp}
            </span>
          </div>

          {/* 1. CODING CHALLENGE MODE */}
          {activeBroadcast.type === "coding" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-mono font-semibold text-emerald-300 border border-white/10">
                  <Code2 size={13} className="text-emerald-400" />
                  Language: <strong>{activeBroadcast.language?.toUpperCase() || "PYTHON"}</strong>
                </span>
                {activeBroadcast.code && (
                  <button
                    type="button"
                    onClick={() => handleCopyCode(activeBroadcast.code)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 px-3 py-1 text-xs font-semibold text-white transition border border-white/15 cursor-pointer shadow-xs"
                  >
                    <Copy size={12} />
                    <span>{copiedCode ? "Copied!" : "Copy Starter Code"}</span>
                  </button>
                )}
              </div>

              {/* Formatted Code Block */}
              {activeBroadcast.code && (
                <div className="relative rounded-2xl bg-black/60 p-4 font-mono text-xs sm:text-sm text-emerald-400 overflow-x-auto max-h-60 border border-white/10 shadow-inner">
                  <pre className="whitespace-pre">{activeBroadcast.code}</pre>
                </div>
              )}

              {/* Action Links & File Download */}
              <div className="flex flex-wrap items-center gap-2.5">
                {activeBroadcast.link && (
                  <a
                    href={activeBroadcast.link}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white px-3.5 py-2 text-xs font-bold transition shadow-xs"
                  >
                    <ExternalLink size={13} />
                    <span>Open Problem in LeetCode / GitHub ↗</span>
                  </a>
                )}
                {activeBroadcast.file && (
                  <a
                    href={activeBroadcast.file.data}
                    download={activeBroadcast.file.name}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-2 text-xs font-bold transition shadow-xs"
                  >
                    <Download size={13} />
                    <span>Download Starter File: {activeBroadcast.file.name} ({activeBroadcast.file.size})</span>
                  </a>
                )}
              </div>

              {/* Student Code Submission Section */}
              <div className="pt-2 border-t border-white/10">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-300 block mb-2">
                  Submit Your Code / Solution
                </span>
                {submittedAnswer ? (
                  <div className="rounded-xl bg-emerald-500/20 border border-emerald-500/40 p-4 flex items-center gap-2.5 text-emerald-200 text-xs font-semibold">
                    <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
                    <span>Your solution has been submitted to faculty! +25 Coding Participation Points awarded.</span>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitLiveAnswer} className="space-y-2.5">
                    <textarea
                      rows={4}
                      value={studentAnswer}
                      onChange={(e) => setStudentAnswer(e.target.value)}
                      placeholder="Paste your solution code, function implementation, or explanation here..."
                      className="w-full rounded-xl border border-white/15 bg-black/40 p-3 font-mono text-xs text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                    />
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold px-4 py-2 text-xs transition shadow-md cursor-pointer"
                      >
                        <Send size={13} /> Submit Code Solution
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          )}

          {/* 2. LIVE QUIZ MODE */}
          {activeBroadcast.type === "quiz" && (
            <div className="space-y-4">
              {activeBroadcast.questions && activeBroadcast.questions.length > 0 && (
                <div className="space-y-3">
                  {activeBroadcast.questions.map((q, idx) => (
                    <div key={idx} className="rounded-2xl bg-white/5 border border-white/10 p-4 space-y-2.5">
                      <p className="text-xs sm:text-sm font-bold text-white">
                        Question {idx + 1}: {q.question}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options?.map((opt, oIdx) => {
                          const isSelected = quizAnswers[idx] === oIdx;
                          return (
                            <button
                              key={oIdx}
                              type="button"
                              disabled={submittedQuiz}
                              onClick={() => setQuizAnswers({ ...quizAnswers, [idx]: oIdx })}
                              className={`flex items-center justify-between p-2.5 rounded-xl border text-xs text-left transition cursor-pointer ${
                                isSelected
                                  ? "bg-indigo-600 border-indigo-400 text-white font-bold ring-2 ring-indigo-400/50"
                                  : "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                              }`}
                            >
                              <span>{String.fromCharCode(65 + oIdx)}. {opt}</span>
                              {isSelected && <Check size={14} className="shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}

                  {submittedQuiz ? (
                    <div className="rounded-xl bg-emerald-500/20 border border-emerald-500/40 p-4 text-emerald-200 text-xs font-semibold flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={18} className="text-emerald-400" />
                        <span>Quiz completed! You scored {quizScore} / {activeBroadcast.questions.length} correct.</span>
                      </div>
                      <span className="font-bold text-white bg-emerald-600/40 px-2 py-0.5 rounded-md">
                        +20 Participation Pts
                      </span>
                    </div>
                  ) : (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleSubmitQuiz}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-4 py-2 text-xs transition shadow-md cursor-pointer"
                      >
                        <Check size={14} /> Submit Quiz Answers
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Online Quiz Links & Files */}
              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                {activeBroadcast.link && (
                  <a
                    href={activeBroadcast.link}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white px-3.5 py-2 text-xs font-bold transition shadow-xs"
                  >
                    <ExternalLink size={13} />
                    <span>Open Live Quiz (Google Form / Quizizz) ↗</span>
                  </a>
                )}
                {activeBroadcast.file && (
                  <a
                    href={activeBroadcast.file.data}
                    download={activeBroadcast.file.name}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white px-3.5 py-2 text-xs font-bold transition shadow-xs"
                  >
                    <Download size={13} />
                    <span>Download Question Paper ({activeBroadcast.file.name})</span>
                  </a>
                )}
              </div>
            </div>
          )}

          {/* 3. STUDY RESOURCE / FILE MODE */}
          {activeBroadcast.type === "file" && (
            <div className="space-y-3">
              {activeBroadcast.description && (
                <p className="text-xs sm:text-sm text-slate-300">{activeBroadcast.description}</p>
              )}
              <div className="flex flex-wrap items-center gap-2.5">
                {activeBroadcast.file && (
                  <a
                    href={activeBroadcast.file.data}
                    download={activeBroadcast.file.name}
                    className="inline-flex items-center gap-2 rounded-xl bg-white text-slate-900 px-4 py-2.5 text-xs font-bold hover:bg-slate-100 transition shadow-md"
                  >
                    <FileText size={15} className="text-indigo-600" />
                    <span>Download Attached File: {activeBroadcast.file.name} ({activeBroadcast.file.size})</span>
                    <Download size={13} className="ml-1 text-slate-600" />
                  </a>
                )}
                {activeBroadcast.link && (
                  <a
                    href={activeBroadcast.link}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white px-3.5 py-2 text-xs font-bold transition shadow-xs"
                  >
                    <ExternalLink size={13} />
                    <span>Open Resource Cloud Link ↗</span>
                  </a>
                )}
              </div>
            </div>
          )}

          {/* 4. QUICK POLL / PROMPT MODE */}
          {(!activeBroadcast.type || activeBroadcast.type === "poll" || activeBroadcast.type === "question") && (
            <div className="space-y-3">
              <p className="text-sm sm:text-base font-semibold text-indigo-100 bg-white/5 p-4 rounded-xl border border-white/10">
                "{activeBroadcast.prompt || activeBroadcast.question}"
              </p>

              {submittedAnswer ? (
                <div className="rounded-xl bg-emerald-500/20 border border-emerald-500/40 p-3.5 flex items-center gap-2 text-emerald-200 text-xs font-semibold">
                  <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                  <span>Your response has been delivered to the instructor! Real-time participation points awarded.</span>
                </div>
              ) : (
                <form onSubmit={handleSubmitLiveAnswer} className="space-y-2.5">
                  <textarea
                    rows={2}
                    value={studentAnswer}
                    onChange={(e) => setStudentAnswer(e.target.value)}
                    placeholder="Type your answer, solution explanation, or code output here..."
                    className="w-full rounded-xl border border-white/15 bg-white/10 p-3 text-xs text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="btn btn-primary btn-sm flex items-center gap-1.5 font-bold"
                    >
                      <Send size={13} /> Submit Live Answer
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      )}

      {/* ========================================================
          ASSIGNED TASKS & MATERIALS BY EVALUATION CRITERIA
          (Student can view materials & submit work for specific criteria)
      ======================================================== */}
      {Object.keys(criterionTasks).length > 0 && (
        <div className="rounded-3xl border border-indigo-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Paperclip size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <span>Assigned Tasks & Materials by Evaluation Criteria</span>
                  <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                    Faculty Assigned
                  </span>
                </h3>
                <p className="text-[11px] text-slate-400">
                  Review task instructions, reference images, files, or external links attached by your faculty. Submit your work below to be reviewed and graded.
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-slate-600 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200 self-start sm:self-auto">
              {Object.keys(criterionTasks).length} Active Criteria Tasks
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Object.values(criterionTasks).map((task) => {
              const critId = task.criterion_id;
              const sub = myLiveActivity?.submissions?.[critId];
              const score = myLiveActivity?.custom_scores?.[critId];
              const isSubmitting = uploadingCriterion === critId;

              return (
                <div
                  key={critId}
                  className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50/70 p-4 sm:p-5 shadow-2xs space-y-3.5 flex flex-col justify-between"
                >
                  <div className="space-y-2.5">
                    {/* Header */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg bg-indigo-600 text-white px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide">
                          {task.criterion_name}
                        </span>
                        <span className="text-xs font-bold text-indigo-700">
                          {task.max_marks} pts max
                        </span>
                      </div>

                      {sub ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                          <CheckCircle2 size={12} className="text-emerald-500" />
                          <span>Submitted</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
                          <Clock size={12} className="text-amber-500" />
                          <span>Pending</span>
                        </span>
                      )}
                    </div>

                    {/* Task Title & Instructions */}
                    <div>
                      <h4 className="font-bold text-sm text-slate-900">{task.title}</h4>
                      {task.instructions && (
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed whitespace-pre-wrap">
                          {task.instructions}
                        </p>
                      )}
                    </div>

                    {/* Faculty Attached Reference Materials */}
                    {(task.images?.length > 0 || task.files?.length > 0 || task.links?.length > 0) && (
                      <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2 text-xs">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                          Faculty Attached Materials:
                        </span>

                        {/* Images */}
                        {task.images?.length > 0 && (
                          <div className="flex flex-wrap items-center gap-2">
                            {task.images.map((img, idx) => (
                              <a
                                key={idx}
                                href={img.data}
                                target="_blank"
                                rel="noreferrer"
                                className="group relative rounded-lg border border-slate-200 overflow-hidden block"
                              >
                                <img
                                  src={img.data}
                                  alt="Reference diagram"
                                  className="h-12 w-16 object-cover group-hover:scale-105 transition"
                                />
                                <span className="absolute bottom-0 inset-x-0 bg-slate-900/60 text-white text-[8px] truncate px-1 text-center">
                                  {img.name}
                                </span>
                              </a>
                            ))}
                          </div>
                        )}

                        {/* Files & Links */}
                        <div className="flex flex-wrap items-center gap-2">
                          {task.files?.map((f, idx) => (
                            <a
                              key={idx}
                              href={f.data}
                              download={f.name}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-1 text-xs font-semibold hover:bg-blue-100 transition shadow-2xs"
                            >
                              <Download size={11} />
                              <span className="truncate max-w-[120px]">{f.name}</span>
                            </a>
                          ))}
                          {task.links?.map((l, idx) => (
                            <a
                              key={idx}
                              href={l}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 px-2.5 py-1 text-xs font-semibold hover:bg-indigo-100 transition shadow-2xs"
                            >
                              <ExternalLink size={11} />
                              <span>Online Resource ↗</span>
                            </a>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* If Already Submitted */}
                    {sub && (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-emerald-900 flex items-center gap-1">
                            <CheckCircle2 size={13} className="text-emerald-600" />
                            Your Submitted Solution
                          </span>
                          <span className="text-[10px] text-emerald-600 font-mono">
                            {sub.submitted_at}
                          </span>
                        </div>

                        {sub.text && (
                          <div className="rounded-lg bg-white p-2 font-mono text-[11px] text-slate-800 max-h-32 overflow-y-auto border border-emerald-100">
                            {sub.text}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2">
                          {sub.link && (
                            <a
                              href={sub.link}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 bg-white border border-blue-200 px-2 py-0.5 rounded-md hover:underline"
                            >
                              <ExternalLink size={10} />
                              <span>View My Submitted Link</span>
                            </a>
                          )}
                          {sub.file_data && (
                            <a
                              href={sub.file_data}
                              download={sub.file_name || "my_submission"}
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-white border border-emerald-200 px-2 py-0.5 rounded-md hover:underline"
                            >
                              <Download size={10} />
                              <span>{sub.file_name}</span>
                            </a>
                          )}
                        </div>

                        {/* Grade result if faculty reviewed */}
                        {score !== undefined && (
                          <div className="pt-1.5 border-t border-emerald-200/80 flex items-center justify-between text-xs">
                            <span className="font-bold text-emerald-900">
                              Faculty Awarded Score:
                            </span>
                            <span className="font-extrabold text-sm text-emerald-800 bg-white px-2.5 py-0.5 rounded-lg border border-emerald-300">
                              {score} / {task.max_marks} pts
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Student Task Submission Form */}
                  <div className="pt-2 border-t border-slate-100 space-y-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 block">
                      {sub ? "Update or Re-submit Work:" : "Submit Your Task Solution:"}
                    </span>

                    {/* Solution notes or code */}
                    <textarea
                      rows={2}
                      value={submissionNotes[critId] || ""}
                      onChange={(e) =>
                        setSubmissionNotes({ ...submissionNotes, [critId]: e.target.value })
                      }
                      placeholder="Paste your solution code, answer text, or explanation..."
                      className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-white focus:border-indigo-500 focus:outline-hidden"
                    />

                    {/* Online Link & Local File Attachment */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div className="relative">
                        <LinkIcon size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="url"
                          value={submissionLinks[critId] || ""}
                          onChange={(e) =>
                            setSubmissionLinks({ ...submissionLinks, [critId]: e.target.value })
                          }
                          placeholder="GitHub repo, Drive, or Demo link..."
                          className="w-full rounded-xl border border-slate-200 bg-white pl-7 pr-2.5 py-1.5 text-xs text-slate-800 focus:border-indigo-500 outline-none"
                        />
                      </div>

                      <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-dashed border-indigo-200 bg-indigo-50/40 hover:bg-indigo-50 text-indigo-700 text-xs font-semibold cursor-pointer truncate transition">
                        <Upload size={12} className="shrink-0" />
                        <span className="truncate">
                          {submissionFiles[critId] ? submissionFiles[critId].name : "Attach Local File / Image"}
                        </span>
                        <input
                          type="file"
                          onChange={(e) => handleStudentFileUpload(e, critId)}
                          className="hidden"
                        />
                      </label>
                    </div>

                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => handleStudentSubmitCriterionTask(critId)}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 text-xs transition shadow-xs cursor-pointer active:scale-95 disabled:opacity-50"
                    >
                      <Send size={12} />
                      <span>{sub ? "Update Submission" : `Submit Task for ${task.criterion_name}`}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Live / Recent Lecture Key Takeaways & Assigned Homework */}
      {liveTakeaways && (
        <div className="rounded-2xl border border-indigo-200/90 bg-white p-5 sm:p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3 mb-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <BookOpen size={18} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <span>Lecture Summary & Homework Notes</span>
                  <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                    Instructor Takeaways
                  </span>
                </h3>
                <p className="text-[11px] text-slate-400">
                  {liveTakeaways.subject || "Course"} • {liveTakeaways.topic || "Lecture"} • Published {liveTakeaways.updatedAt}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate("/student/diary")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-1.5 text-xs font-bold transition shadow-xs cursor-pointer self-start sm:self-auto"
            >
              <span>Log in Study Diary</span>
              <BookOpenCheck size={14} />
            </button>
          </div>

          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-wrap bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/70">
            {liveTakeaways.notes}
          </p>
        </div>
      )}

      {/* ========================================================
          KPIS & PARTICIPATION SUMMARY
      ======================================================== */}
      <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Lectures</span>
            <div className="rounded-xl bg-indigo-50 p-2 text-indigo-600">
              <MonitorPlay size={16} />
            </div>
          </div>
          <p className="mt-3 text-2xl font-black text-slate-800 sm:text-3xl">{totalLectures}</p>
          <span className="text-[11px] font-medium text-slate-400">Classroom sessions tracked</span>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Avg. Score</span>
            <div className="rounded-xl bg-emerald-50 p-2 text-emerald-600">
              <Award size={16} />
            </div>
          </div>
          <p className="mt-3 text-2xl font-black text-emerald-600 sm:text-3xl">{avgScore} / 100</p>
          <span className="text-[11px] font-medium text-slate-400">Overall participation</span>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Coding Solutions</span>
            <div className="rounded-xl bg-violet-50 p-2 text-violet-600">
              <Code2 size={16} />
            </div>
          </div>
          <p className="mt-3 text-2xl font-black text-violet-600 sm:text-3xl">{codingAnswers}</p>
          <span className="text-[11px] font-medium text-slate-400">Coding answers verified</span>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Oral Answers</span>
            <div className="rounded-xl bg-amber-50 p-2 text-amber-600">
              <Mic size={16} />
            </div>
          </div>
          <p className="mt-3 text-2xl font-black text-amber-600 sm:text-3xl">{oralAnswers}</p>
          <span className="text-[11px] font-medium text-slate-400">Active class responses</span>
        </div>
      </div>

      {/* ========================================================
          HISTORICAL PARTICIPATION RECORD TABLE
      ======================================================== */}
      <Card padding="none" className="overflow-hidden w-full">
        <div className="border-b border-slate-100 p-4 sm:p-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-800">
              Classroom Lecture Participation History
            </h2>
            <p className="text-xs text-slate-500">
              Review your attendance, activity scores, and behavioral ratings for all lectures
            </p>
          </div>
          <span className="text-xs font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-xl self-start sm:self-auto">
            {pastActivities.length} Sessions Logged
          </span>
        </div>

        <div className="overflow-x-auto w-full -webkit-overflow-scrolling-touch">
          {loading ? (
            <div className="py-16 text-center text-slate-400">
              <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
              <p className="mt-3 text-xs font-medium">Loading lecture history...</p>
            </div>
          ) : pastActivities.length === 0 ? (
            <div className="py-16 text-center text-slate-400 px-4">
              <MonitorPlay size={36} className="mx-auto text-slate-300" />
              <h4 className="mt-3 text-sm font-bold text-slate-700">No participation history yet</h4>
              <p className="mt-1 text-xs text-slate-500">
                Your evaluations will appear here once classroom lectures are conducted.
              </p>
            </div>
          ) : (
            <table className="table-premium w-full text-left">
              <thead>
                <tr>
                  <th className="whitespace-nowrap">Date</th>
                  <th className="whitespace-nowrap">Subject & Topic</th>
                  <th className="whitespace-nowrap">Faculty</th>
                  <th className="whitespace-nowrap">Attendance</th>
                  <th className="whitespace-nowrap">Participation Score</th>
                  <th className="whitespace-nowrap">Activities Completed</th>
                  <th className="whitespace-nowrap">Behavior / Soft Skills</th>
                  <th className="whitespace-nowrap">Faculty Remarks</th>
                </tr>
              </thead>
              <tbody>
                {pastActivities.map((act) => (
                  <tr key={act.id} className="hover:bg-slate-50/80 transition">
                    <td className="whitespace-nowrap">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                        <Calendar size={13} className="text-slate-400 shrink-0" />
                        <span>{act.lecture_date || "—"}</span>
                      </div>
                    </td>

                    <td className="whitespace-nowrap">
                      <div>
                        <span className="font-bold text-xs text-indigo-900 block">
                          {act.subject_name || "Lecture"}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {act.lecture_topic || "General Session"}
                        </span>
                      </div>
                    </td>

                    <td className="whitespace-nowrap text-xs text-slate-700 font-medium">
                      {act.faculty_name || "Faculty Member"}
                    </td>

                    <td className="whitespace-nowrap">
                      <Badge
                        color={
                          act.attendance === "Present"
                            ? "emerald"
                            : act.attendance === "Late"
                            ? "amber"
                            : "rose"
                        }
                        size="sm"
                        dot={true}
                      >
                        {act.attendance}
                      </Badge>
                    </td>

                    <td className="whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-700 border border-indigo-100">
                        <Award size={12} className="text-indigo-600" />
                        {act.participation_score} / 100
                      </span>
                    </td>

                    <td className="whitespace-nowrap">
                      <div className="flex items-center gap-1.5 text-xs">
                        {act.oral_answer && (
                          <span className="inline-flex items-center gap-1 rounded bg-blue-50 px-1.5 py-0.5 text-[11px] font-bold text-blue-700">
                            Oral
                          </span>
                        )}
                        {act.coding_answer && (
                          <span className="inline-flex items-center gap-1 rounded bg-violet-50 px-1.5 py-0.5 text-[11px] font-bold text-violet-700">
                            Code
                          </span>
                        )}
                        {act.written_answer && (
                          <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-bold text-amber-700">
                            Written
                          </span>
                        )}
                        {act.homework_completed && (
                          <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-bold text-emerald-700">
                            HW
                          </span>
                        )}
                        {!act.oral_answer && !act.coding_answer && !act.written_answer && !act.homework_completed && (
                          <span className="text-slate-400 text-xs">—</span>
                        )}
                      </div>
                    </td>

                    <td className="whitespace-nowrap">
                      <div className="flex items-center gap-1 text-amber-500">
                        <Star size={13} className="fill-amber-400 text-amber-400" />
                        <span className="text-xs font-bold text-slate-700">
                          {((act.confidence + act.communication + act.understanding + act.behaviour) / 4 || 0).toFixed(1)}
                        </span>
                        <span className="text-[10px] text-slate-400">/ 5</span>
                      </div>
                    </td>

                    <td className="max-w-xs truncate text-xs text-slate-600">
                      {act.remarks || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>
    </div>
  );
}

export default StudentClassroom;

