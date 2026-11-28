import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Play,
  Presentation,
  RefreshCw,
  Radio,
  BookOpen,
  Layers,
  Clock,
  Send,
  HelpCircle,
  Hand,
  CheckCircle2,
  Sparkles,
  Award,
  Sliders,
  Check,
  Plus,
  ChevronRight,
  Code2,
  FileText,
  Link as LinkIcon,
  Upload,
  Download,
  Copy,
  ExternalLink,
  Trash2,
  Paperclip,
  Eye,
  FileCode,
  FileSpreadsheet,
  Image as ImageIcon,
  FolderCheck,
} from "lucide-react";
import toast from "react-hot-toast";

import Card from "../../components/ui/Card";
import LectureHeader from "../../components/classroom/LectureHeader";
import LiveStats from "../../components/classroom/LiveStats";
import StartLectureModal from "../../components/classroom/StartLectureModal";
import LiveStudentTable from "../../components/classroom/LiveStudentTable";
import RubricSettingsModal from "../../components/classroom/RubricSettingsModal";
import ReviewSubmissionModal from "../../components/classroom/ReviewSubmissionModal";
import {
  endLecture,
  getActivities,
  getActiveLecture,
  updateActivity,
  updateLecture,
  getSubjectRubric,
} from "../../services/classroomService";
import { getMySubjects, getSubjects } from "../../services/subjectService";
import { useAuth } from "../../contexts/AuthContext";
import { getActiveCriteria } from "../../utils/rubricUtils";

function LiveClassroom() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isFaculty = user?.role === "FACULTY";

  const [open, setOpen] = useState(false);
  const [currentLecture, setCurrentLecture] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  // Available subjects for subject-level rubric customization
  const [subjects, setSubjects] = useState([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState(() => {
    return localStorage.getItem("sms_faculty_active_subject_id") || "";
  });

  // Subject Scoring Rubric state
  const [rubricModalOpen, setRubricModalOpen] = useState(false);
  const [subjectRubric, setSubjectRubric] = useState(null);

  // Live lecture duration stopwatch
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Live Broadcast & Resource Attachment Hub state
  const [broadcastType, setBroadcastType] = useState("coding"); // "coding" | "quiz" | "file" | "poll"
  const [broadcastPrompt, setBroadcastPrompt] = useState("");
  const [activeBroadcast, setActiveBroadcast] = useState(() => {
    try {
      const saved =
        localStorage.getItem("sms_active_live_broadcast") ||
        localStorage.getItem("sms_active_live_question");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Coding Challenge State
  const [codingTitle, setCodingTitle] = useState("Two Sum Algorithm Practice");
  const [codingLanguage, setCodingLanguage] = useState("python");
  const [codingCode, setCodingCode] = useState(
`def two_sum(nums, target):
    # Complete this function and submit
    lookup = {}
    for i, num in enumerate(nums):
        diff = target - num
        if diff in lookup:
            return [lookup[diff], i]
        lookup[num] = i
    return []`
  );
  const [codingLink, setCodingLink] = useState("");
  const [codingFile, setCodingFile] = useState(null);

  // Live Quiz State
  const [quizTitle, setQuizTitle] = useState("Quick Concept Review Quiz");
  const [quizLink, setQuizLink] = useState("");
  const [quizFile, setQuizFile] = useState(null);
  const [quizQuestions, setQuizQuestions] = useState([
    {
      question: "What is the time complexity of searching in a Balanced Binary Search Tree (BST)?",
      options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"],
      answer: 1,
    },
  ]);

  // Classroom Resource / File Attachment State
  const [resourceTitle, setResourceTitle] = useState("");
  const [resourceDesc, setResourceDesc] = useState("");
  const [resourceLink, setResourceLink] = useState("");
  const [resourceFile, setResourceFile] = useState(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Criterion Tasks & Materials (Faculty assigns files/links/images to specific criteria)
  const [criterionTasks, setCriterionTasks] = useState(() => {
    try {
      const saved = localStorage.getItem("sms_active_criterion_tasks");
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [taskCriterionId, setTaskCriterionId] = useState("");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskInstructions, setTaskInstructions] = useState("");
  const [taskLinks, setTaskLinks] = useState([]);
  const [taskLinkInput, setTaskLinkInput] = useState("");
  const [taskFiles, setTaskFiles] = useState([]);
  const [taskImages, setTaskImages] = useState([]);
  const [reviewingSubmissionActivity, setReviewingSubmissionActivity] = useState(null);
  const [expandedTaskRoster, setExpandedTaskRoster] = useState({});

  const toggleTaskRoster = (critId) => {
    setExpandedTaskRoster((prev) => ({
      ...prev,
      [critId]: !prev[critId],
    }));
  };

  const handleDeleteTaskSubmissionInLive = async (act, criterionId) => {
    const studentName = act.student?.name || act.student_name || "this student";
    if (
      !window.confirm(
        `Are you sure you want to delete the submission for "${criterionId}" by ${studentName}? This will reset the marks and clear the student's submission.`
      )
    ) {
      return;
    }

    try {
      const updatedSubmissions = { ...(act.submissions || {}) };
      delete updatedSubmissions[criterionId];

      const updatedScores = { ...(act.custom_scores || {}) };
      delete updatedScores[criterionId];

      let newTotal = 0;
      activeCriteria.forEach((c) => {
        newTotal += Number(updatedScores[c.id] || 0);
      });

      const payload = {
        submissions: updatedSubmissions,
        custom_scores: updatedScores,
        participation_score: newTotal,
      };

      if (criterionId === "coding") payload.coding_answer = false;
      if (criterionId === "written") payload.written_answer = false;
      if (criterionId === "homework") payload.homework_completed = false;
      if (criterionId === "oral") payload.oral_answer = false;

      const updated = await updateActivity(act.id, payload);
      toast.success(`Submission deleted and marks reset for ${studentName}.`);

      setActivities((prev) =>
        prev.map((a) => (a.id === act.id ? { ...a, ...payload, ...updated } : a))
      );
    } catch (err) {
      console.error("Delete task submission error:", err);
      toast.error("Failed to delete submission.");
    }
  };

  // Raised hands simulation / state
  const [raisedHandsCount, setRaisedHandsCount] = useState(() => {
    return localStorage.getItem("sms_student_hand_raised") === "true" ? 1 : 0;
  });

  // Lecture Key Takeaways & Notes
  const [lectureNotes, setLectureNotes] = useState(() => {
    try {
      const saved = localStorage.getItem("sms_active_lecture_takeaways");
      return saved ? JSON.parse(saved)?.notes || "" : "";
    } catch {
      return "";
    }
  });

  // Load available subjects
  useEffect(() => {
    const loadSubjectsList = async () => {
      try {
        let list = [];
        if (isFaculty) {
          try {
            list = await getMySubjects();
          } catch {
            list = [];
          }
        }
        if (!list || list.length === 0) {
          const all = await getSubjects();
          list = Array.isArray(all) ? all : all.results || [];
        }
        const flatList = Array.isArray(list) ? list : list.results || [];
        setSubjects(flatList);

        if (flatList.length > 0 && !selectedSubjectId) {
          const firstId = String(flatList[0].id);
          setSelectedSubjectId(firstId);
          localStorage.setItem("sms_faculty_active_subject_id", firstId);
        }
      } catch (err) {
        console.error("Failed to load subjects:", err);
      }
    };
    loadSubjectsList();
  }, [isFaculty]);

  // Load rubric whenever effective subject ID changes
  const effectiveSubjectId = currentLecture
    ? typeof currentLecture.subject === "object"
      ? currentLecture.subject?.id
      : currentLecture.subject
    : selectedSubjectId;

  const selectedSubject = subjects.find(
    (s) => String(s.id) === String(effectiveSubjectId)
  );

  useEffect(() => {
    if (!effectiveSubjectId) return;

    getSubjectRubric(effectiveSubjectId)
      .then((rub) => {
        setSubjectRubric(rub);
      })
      .catch((err) => {
        console.warn("Could not load rubric for subject:", err);
        setSubjectRubric(null);
      });

    // Load subject-specific criterion tasks if lecture does not override
    if (!currentLecture || !currentLecture.criterion_tasks || Object.keys(currentLecture.criterion_tasks).length === 0) {
      const subjectSaved = localStorage.getItem(`sms_subject_${effectiveSubjectId}_criterion_tasks`);
      if (subjectSaved) {
        try {
          const parsed = JSON.parse(subjectSaved);
          if (parsed && typeof parsed === "object") {
            setCriterionTasks(parsed);
            localStorage.setItem("sms_active_criterion_tasks", subjectSaved);
          }
        } catch {}
      }
    }
  }, [effectiveSubjectId, currentLecture]);

  useEffect(() => {
    let timer = null;
    if (currentLecture) {
      timer = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      setElapsedSeconds(0);
    }
    return () => clearInterval(timer);
  }, [currentLecture]);

  // Sync hand raise event listener
  useEffect(() => {
    const handleHandEvent = () => {
      const isRaised = localStorage.getItem("sms_student_hand_raised") === "true";
      setRaisedHandsCount(isRaised ? 1 : 0);
    };
    window.addEventListener("storage", handleHandEvent);
    return () => window.removeEventListener("storage", handleHandEvent);
  }, []);

  const formatTimer = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleEndLecture = async () => {
    if (!currentLecture) return;

    try {
      const endedId = currentLecture.id;
      await endLecture(endedId);
      setCurrentLecture(null);
      setActivities([]);
      localStorage.removeItem("sms_active_live_broadcast");
      localStorage.removeItem("sms_active_live_question");
      window.dispatchEvent(new Event("storage"));
      setActiveBroadcast(null);
      toast.success("Lecture ended and archived successfully!");
      // Automatically redirect to Lecture History to view student details & marks
      navigate(isFaculty ? `/faculty/history?lecture=${endedId}` : `/admin/history?lecture=${endedId}`);
    } catch (err) {
      console.error("End lecture error:", err);
      toast.error("Failed to end lecture.");
    }
  };

  const handleFileUpload = (e, target) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result;
      const filePayload = {
        name: file.name,
        size: (file.size / 1024).toFixed(1) + " KB",
        type: file.type || "application/octet-stream",
        data: base64,
      };

      if (target === "coding") {
        setCodingFile(filePayload);
        const textReader = new FileReader();
        textReader.onload = () => {
          if (typeof textReader.result === "string") {
            setCodingCode(textReader.result);
          }
        };
        textReader.readAsText(file);
      } else if (target === "quiz") {
        setQuizFile(filePayload);
      } else if (target === "resource") {
        setResourceFile(filePayload);
      }
      toast.success(`Attached file: ${file.name}`);
    };
    reader.readAsDataURL(file);
  };

  const handlePublishBroadcast = (e) => {
    if (e) e.preventDefault();

    let payload = {
      id: Date.now(),
      type: broadcastType,
      lectureId: currentLecture?.id,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    if (broadcastType === "coding") {
      if (!codingTitle.trim()) {
        toast.error("Please enter a coding challenge title.");
        return;
      }
      payload = {
        ...payload,
        title: codingTitle.trim(),
        language: codingLanguage,
        code: codingCode,
        link: codingLink.trim(),
        file: codingFile,
        question: `[Coding Challenge] ${codingTitle.trim()}`,
      };
    } else if (broadcastType === "quiz") {
      if (!quizTitle.trim() && !quizLink.trim() && !quizFile) {
        toast.error("Please enter quiz details, link, or upload a quiz file.");
        return;
      }
      payload = {
        ...payload,
        title: quizTitle.trim() || "Live Classroom Quiz",
        link: quizLink.trim(),
        file: quizFile,
        questions: quizQuestions,
        question: `[Live Quiz] ${quizTitle.trim() || "Interactive Quiz"}`,
      };
    } else if (broadcastType === "file") {
      if (!resourceTitle.trim() && !resourceFile && !resourceLink.trim()) {
        toast.error("Please provide a title, upload a file, or enter an online link.");
        return;
      }
      payload = {
        ...payload,
        title: resourceTitle.trim() || resourceFile?.name || "Classroom Resource File",
        description: resourceDesc.trim(),
        link: resourceLink.trim(),
        file: resourceFile,
        question: `[Study Resource] ${resourceTitle.trim() || resourceFile?.name}`,
      };
    } else {
      // Poll / Prompt
      if (!broadcastPrompt.trim()) {
        toast.error("Please enter a question or prompt.");
        return;
      }
      payload = {
        ...payload,
        title: "Classroom Check-in Poll",
        prompt: broadcastPrompt.trim(),
        question: broadcastPrompt.trim(),
      };
    }

    localStorage.setItem("sms_active_live_broadcast", JSON.stringify(payload));
    localStorage.setItem("sms_active_live_question", JSON.stringify(payload));
    window.dispatchEvent(new Event("storage"));
    setActiveBroadcast(payload);
    if (!currentLecture) {
      toast.success("Challenge staged! It will automatically broadcast live when the lecture starts.");
    } else {
      toast.success("Broadcasted live to student screens!");
    }
  };

  const handleClearBroadcast = () => {
    localStorage.removeItem("sms_active_live_broadcast");
    localStorage.removeItem("sms_active_live_question");
    window.dispatchEvent(new Event("storage"));
    setActiveBroadcast(null);
    toast.success("Active live broadcast cleared.");
  };

  const handleCopyCode = (text) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedCode(true);
    toast.success("Code copied to clipboard!");
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleTaskMediaUpload = (e, mediaType) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result;
      const fileObj = {
        name: file.name,
        size: (file.size / 1024).toFixed(1) + " KB",
        type: file.type || (mediaType === "image" ? "image/png" : "application/octet-stream"),
        data: base64,
      };

      if (mediaType === "image") {
        setTaskImages((prev) => [...prev, fileObj]);
        toast.success(`Image "${file.name}" attached.`);
      } else {
        setTaskFiles((prev) => [...prev, fileObj]);
        toast.success(`File "${file.name}" attached.`);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddLink = () => {
    if (!taskLinkInput.trim()) return;
    let url = taskLinkInput.trim();
    if (!url.startsWith("http://") && !url.startsWith("https://")) {
      url = "https://" + url;
    }
    setTaskLinks((prev) => [...prev, url]);
    setTaskLinkInput("");
    toast.success("External online link added.");
  };

  const handleAssignCriterionTask = async (e) => {
    if (e) e.preventDefault();
    const effectiveCritId = taskCriterionId || activeCriteria[0]?.id;
    const targetCriterion = activeCriteria.find((c) => c.id === effectiveCritId) || activeCriteria[0];
    if (!targetCriterion) {
      toast.error("Please select an evaluation criterion.");
      return;
    }

    if (
      !taskTitle.trim() &&
      !taskInstructions.trim() &&
      taskFiles.length === 0 &&
      taskImages.length === 0 &&
      taskLinks.length === 0
    ) {
      toast.error("Please enter a task title, instructions, link, or upload files.");
      return;
    }

    const newTask = {
      criterion_id: targetCriterion.id,
      criterion_name: targetCriterion.name,
      max_marks: targetCriterion.max_marks,
      title: taskTitle.trim() || `${targetCriterion.name} Task`,
      instructions: taskInstructions.trim(),
      links: taskLinks.filter(Boolean),
      files: taskFiles,
      images: taskImages,
      assigned_at: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const updated = {
      ...criterionTasks,
      [targetCriterion.id]: newTask,
    };

    setCriterionTasks(updated);
    localStorage.setItem("sms_active_criterion_tasks", JSON.stringify(updated));
    if (effectiveSubjectId) {
      localStorage.setItem(`sms_subject_${effectiveSubjectId}_criterion_tasks`, JSON.stringify(updated));
    }
    window.dispatchEvent(new Event("storage"));

    if (currentLecture?.id) {
      updateLecture(currentLecture.id, { criterion_tasks: updated }).catch((err) =>
        console.warn("Could not save tasks to lecture archive:", err)
      );
    }

    toast.success(`Task & materials assigned under "${targetCriterion.name}"!`);
    setTaskTitle("");
    setTaskInstructions("");
    setTaskFiles([]);
    setTaskImages([]);
    setTaskLinks([]);
    setTaskLinkInput("");
  };

  const handleRemoveCriterionTask = (critId) => {
    const updated = { ...criterionTasks };
    delete updated[critId];
    setCriterionTasks(updated);
    localStorage.setItem("sms_active_criterion_tasks", JSON.stringify(updated));
    if (effectiveSubjectId) {
      localStorage.setItem(`sms_subject_${effectiveSubjectId}_criterion_tasks`, JSON.stringify(updated));
    }
    window.dispatchEvent(new Event("storage"));
    if (currentLecture?.id) {
      updateLecture(currentLecture.id, { criterion_tasks: updated }).catch(() => {});
    }
    toast.success("Criterion task removed.");
  };

  const handleMarkAllPresent = async () => {
    if (!activities.length) return;
    try {
      const updated = activities.map((a) => ({
        ...a,
        attendance: "Present",
        participation_score: Math.max(a.participation_score || 50, 60),
      }));
      setActivities(updated);

      for (const act of activities.slice(0, 5)) {
        if (act.id) {
          updateActivity(act.id, { attendance: "Present" }).catch(() => {});
        }
      }
      toast.success(`Marked all ${activities.length} students as Present!`);
    } catch (err) {
      console.error(err);
      toast.error("Failed to mark all present.");
    }
  };

  const handleSaveTakeaways = () => {
    if (!lectureNotes.trim()) {
      toast.error("Please enter lecture notes or takeaways.");
      return;
    }
    const payload = {
      lectureId: currentLecture?.id,
      topic: currentLecture?.topic || "Today's Lecture",
      subject: currentLecture?.subject_name || "Course Subject",
      notes: lectureNotes.trim(),
      updatedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    localStorage.setItem("sms_active_lecture_takeaways", JSON.stringify(payload));
    window.dispatchEvent(new Event("storage"));
    toast.success("Lecture takeaways published to all enrolled students!");
  };

  const loadActivities = async (lectureId) => {
    try {
      const data = await getActivities(lectureId);
      setActivities(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Activities error:", err);
      setActivities([]);
    }
  };

  const loadCurrentLecture = async () => {
    try {
      setLoading(true);
      const lecture = await getActiveLecture();

      if (!lecture || !lecture.id) {
        setCurrentLecture(null);
        setActivities([]);
        return;
      }

      setCurrentLecture(lecture);
      await loadActivities(lecture.id);

      if (lecture.criterion_tasks && typeof lecture.criterion_tasks === "object") {
        setCriterionTasks(lecture.criterion_tasks);
        localStorage.setItem("sms_active_criterion_tasks", JSON.stringify(lecture.criterion_tasks));
      }

      const subId = typeof lecture.subject === "object" ? lecture.subject?.id : lecture.subject;
      if (subId) {
        try {
          const rub = await getSubjectRubric(subId);
          setSubjectRubric(rub);
        } catch (rErr) {
          console.error("Rubric load error:", rErr);
        }
      }
    } catch (err) {
      console.error("Load active lecture error:", err);
      setCurrentLecture(null);
      setActivities([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCurrentLecture();
  }, []);

  const activeCriteria = getActiveCriteria(subjectRubric);
  const totalMaxMarks = activeCriteria.reduce(
    (sum, c) => sum + Number(c.max_marks || 0),
    0
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <LectureHeader
        hasLecture={currentLecture !== null}
        onStart={() => setOpen(true)}
        onEnd={handleEndLecture}
        onConfigureRubric={() => setRubricModalOpen(true)}
      />

      {/* =========================================================
          ACTIVE LECTURE RUNNING BANNER
      ========================================================= */}
      {currentLecture && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 p-5 text-white shadow-lg shadow-blue-500/15">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm">
              <Radio size={24} className="animate-pulse text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-white/20 px-2 py-0.5 text-xs font-bold uppercase tracking-wider">
                  Active Session
                </span>
                <span className="text-sm font-semibold opacity-90">
                  {currentLecture.subject_name ||
                    (typeof currentLecture.subject === "object"
                      ? currentLecture.subject.name
                      : `Subject #${currentLecture.subject}`)}
                </span>
              </div>
              <p className="mt-0.5 text-lg font-bold">
                {currentLecture.topic || "Classroom Discussion & Activity"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold flex-wrap">
            {/* Live Stopwatch Timer */}
            <div className="flex items-center gap-1.5 rounded-xl bg-white/20 px-3.5 py-1.5 font-mono text-xs backdrop-blur-md border border-white/25">
              <Clock size={14} className="animate-spin text-emerald-300" />
              <span>Session: <strong>{formatTimer(elapsedSeconds)}</strong></span>
            </div>

            {/* Hand-raise badge */}
            {raisedHandsCount > 0 && (
              <span className="flex items-center gap-1.5 rounded-xl bg-amber-400 text-slate-900 px-3 py-1.5 font-bold animate-bounce shadow-md">
                <Hand size={14} />
                <span>{raisedHandsCount} Hand Raised</span>
              </span>
            )}

            <span className="rounded-lg bg-white/15 px-3 py-1.5 backdrop-blur-sm">
              Dept: {currentLecture.department || "All"}
            </span>
            <span className="rounded-lg bg-white/15 px-3 py-1.5 backdrop-blur-sm">
              {currentLecture.year || "—"} Div {currentLecture.division || "A"}
            </span>
            <span className="rounded-lg bg-white/15 px-3 py-1.5 backdrop-blur-sm">
              Students: {activities.length}
            </span>

            {/* Prominent Custom Scoring Rubric Config Button */}
            <button
              type="button"
              onClick={() => setRubricModalOpen(true)}
              className="flex items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-900 px-3.5 py-1.5 font-bold shadow-md transition cursor-pointer"
              title="Configure evaluation parameters and score distribution for this subject"
            >
              <Sliders size={14} />
              <span>Evaluation Criteria & Marks ({activeCriteria.length} active)</span>
            </button>
          </div>
        </div>
      )}

      {/* =========================================================
          SUBJECT ASSESSMENT & MARKS CRITERIA CONTROL PANEL
          (Visible when NO lecture is active, so faculty can view/edit
          evaluation criteria anytime!)
      ========================================================= */}
      {!currentLecture && (
        <Card className="!p-5 sm:!p-6 border-blue-200/90 bg-gradient-to-br from-blue-50/40 via-white to-indigo-50/30 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200/80 pb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 text-blue-800 px-2.5 py-0.5 text-xs font-bold mb-1 border border-blue-200">
                <Sliders size={12} />
                <span>Custom assessment criteria & marks distribution</span>
              </div>
              <h2 className="text-lg font-bold text-slate-800">
                Evaluation setup for {selectedSubject?.name || "Java Programming"}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 max-w-2xl">
                Choose which criteria to grade (coding, homework, oral, written, quizzes, custom), adjust the maximum marks per component, or remove what you don't need.
              </p>
            </div>

            {/* Subject Dropdown & Actions */}
            <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
              <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-3 py-1.5 shadow-2xs">
                <BookOpen size={14} className="text-blue-600 shrink-0" />
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">SUBJECT</span>
                <select
                  value={selectedSubjectId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedSubjectId(id);
                    localStorage.setItem("sms_faculty_active_subject_id", id);
                  }}
                  className="text-xs font-bold text-slate-800 bg-transparent outline-none cursor-pointer"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code ? `[${s.code}] ` : ""}{s.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => setRubricModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-blue-500/20 hover:bg-blue-700 active:scale-95 transition cursor-pointer"
              >
                <Sliders size={14} />
                <span>Configure evaluation criteria</span>
              </button>
            </div>
          </div>

          {/* Active Evaluation Components Showcase */}
          <div className="pt-4">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                ACTIVE CRITERIA · {activeCriteria.length} COMPONENTS · {totalMaxMarks} MAX MARKS
              </span>
              <span className="text-[11px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                Template: {subjectRubric?.subject_type || "custom"}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
              {activeCriteria.map((c) => (
                <div
                  key={c.id}
                  className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs flex flex-col justify-between hover:border-blue-400 hover:shadow-xs transition"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800 leading-snug" title={c.name}>
                      {c.name}
                    </span>
                    {c.canDelete === false ? (
                      <span className="text-[10px] font-extrabold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md shrink-0">
                        REQ
                      </span>
                    ) : (
                      <span className="text-[10px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-md uppercase shrink-0">
                        {c.type === "score" ? "SCORE" : c.type?.toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex items-baseline justify-between border-t border-slate-100 pt-2">
                    <span className="text-xs text-slate-400 font-medium">Max marks</span>
                    <span className="text-base font-extrabold text-blue-700">{c.max_marks} pts</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl bg-slate-50 p-3 border border-slate-200 text-xs">
              <span className="text-slate-600">
                Need to add a presentation, lab task or mini project? Or drop coding for a theory course?
              </span>
              <button
                type="button"
                onClick={() => setRubricModalOpen(true)}
                className="font-bold text-blue-600 hover:text-blue-800 hover:underline cursor-pointer self-start sm:self-auto shrink-0"
              >
                Customize criteria →
              </button>
            </div>
          </div>
        </Card>
      )}

      {/* Dynamic Assessment Metrics - Displays ONLY the cards matching configured evaluation criteria */}
      <LiveStats criteria={activeCriteria} activities={activities} />

      {/* Live Classroom Interactive Controls & Broadcast Panel (Visible before and during lecture) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Interactive Challenges & Resources Broadcasting Hub */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 border-b border-slate-100 pb-2.5">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                <Sparkles size={16} />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-slate-800">
                  Live Challenge & Resources Hub
                </h3>
                <p className="text-[11px] text-slate-400">
                  Prepare coding problems, quizzes, files, or links live or before starting the lecture
                </p>
              </div>
            </div>

            {activeBroadcast ? (
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
                  {currentLecture ? "Live Broadcast Active" : "Prepared Challenge Staged"}
                </span>
                <button
                  type="button"
                  onClick={handleClearBroadcast}
                  className="text-[11px] font-bold text-rose-600 hover:text-rose-700 hover:underline cursor-pointer"
                >
                  Clear Broadcast
                </button>
              </div>
            ) : !currentLecture ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 rounded-full">
                ⚡ Pre-Lecture Staging Mode
              </span>
            ) : null}
          </div>

            {/* Active Live Broadcast Showcase Card */}
            {activeBroadcast ? (
              <div className="space-y-3 rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/60 via-white to-blue-50/40 p-4 text-xs shadow-2xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-indigo-600 px-2 py-0.5 text-[10px] font-extrabold uppercase text-white tracking-wider">
                      {activeBroadcast.type || "Live Prompt"}
                    </span>
                    <h4 className="font-bold text-sm text-slate-900">
                      {activeBroadcast.title || activeBroadcast.question}
                    </h4>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">
                    Broadcasted at {activeBroadcast.timestamp}
                  </span>
                </div>

                {/* If Coding Challenge */}
                {activeBroadcast.type === "coding" && (
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md font-mono">
                        <Code2 size={12} className="text-indigo-600" />
                        Language: {activeBroadcast.language?.toUpperCase() || "PYTHON"}
                      </span>
                      {activeBroadcast.code && (
                        <button
                          type="button"
                          onClick={() => handleCopyCode(activeBroadcast.code)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 hover:text-indigo-900 bg-white border border-indigo-200 px-2.5 py-0.5 rounded-md transition shadow-2xs cursor-pointer"
                        >
                          <Copy size={11} />
                          <span>{copiedCode ? "Copied!" : "Copy Code"}</span>
                        </button>
                      )}
                    </div>

                    {activeBroadcast.code && (
                      <div className="relative rounded-xl bg-slate-900 p-3 text-slate-100 font-mono text-[11px] overflow-x-auto max-h-48 border border-slate-800 shadow-inner">
                        <pre className="whitespace-pre">{activeBroadcast.code}</pre>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {activeBroadcast.link && (
                        <a
                          href={activeBroadcast.link}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 text-white px-3 py-1.5 text-xs font-bold hover:bg-indigo-700 shadow-xs transition"
                        >
                          <ExternalLink size={12} />
                          <span>Open Problem Online ({activeBroadcast.link.replace(/^https?:\/\//, '').split('/')[0]})</span>
                        </a>
                      )}
                      {activeBroadcast.file && (
                        <a
                          href={activeBroadcast.file.data}
                          download={activeBroadcast.file.name}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 text-white px-3 py-1.5 text-xs font-bold hover:bg-emerald-700 shadow-xs transition"
                        >
                          <Download size={12} />
                          <span>Download Starter Code: {activeBroadcast.file.name} ({activeBroadcast.file.size})</span>
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {/* If Live Quiz */}
                {activeBroadcast.type === "quiz" && (
                  <div className="space-y-2 pt-1">
                    {activeBroadcast.questions && activeBroadcast.questions.length > 0 && (
                      <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                        {activeBroadcast.questions.map((q, qIdx) => (
                          <div key={qIdx} className="p-3 bg-white rounded-xl border border-slate-200">
                            <p className="font-bold text-slate-800 text-xs mb-2">
                              Q{qIdx + 1}: {q.question}
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                              {q.options?.map((opt, oIdx) => (
                                <div
                                  key={oIdx}
                                  className={`px-2.5 py-1.5 rounded-lg border text-xs flex items-center justify-between ${
                                    q.answer === oIdx
                                      ? "bg-emerald-50 border-emerald-300 text-emerald-800 font-bold"
                                      : "bg-slate-50 border-slate-200 text-slate-600"
                                  }`}
                                >
                                  <span>{String.fromCharCode(65 + oIdx)}. {opt}</span>
                                  {q.answer === oIdx && (
                                    <span className="text-[10px] text-emerald-600 font-extrabold uppercase tracking-wide">
                                      Key ✓
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {activeBroadcast.link && (
                        <a
                          href={activeBroadcast.link}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 text-white px-3 py-1.5 text-xs font-bold hover:bg-blue-700 shadow-xs transition"
                        >
                          <ExternalLink size={12} />
                          <span>Launch Online Quiz / Google Form ↗</span>
                        </a>
                      )}
                      {activeBroadcast.file && (
                        <a
                          href={activeBroadcast.file.data}
                          download={activeBroadcast.file.name}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 text-white px-3 py-1.5 text-xs font-bold hover:bg-purple-700 shadow-xs transition"
                        >
                          <Download size={12} />
                          <span>Download Quiz Paper ({activeBroadcast.file.name})</span>
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {/* If Study Resource / File */}
                {activeBroadcast.type === "file" && (
                  <div className="space-y-2 pt-1">
                    {activeBroadcast.description && (
                      <p className="text-slate-600 text-xs">{activeBroadcast.description}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-2">
                      {activeBroadcast.file && (
                        <a
                          href={activeBroadcast.file.data}
                          download={activeBroadcast.file.name}
                          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 text-white px-3.5 py-2 text-xs font-bold hover:bg-slate-800 shadow-xs transition"
                        >
                          <FileText size={14} className="text-blue-400" />
                          <span>Download: {activeBroadcast.file.name} ({activeBroadcast.file.size})</span>
                          <Download size={12} className="ml-1" />
                        </a>
                      )}
                      {activeBroadcast.link && (
                        <a
                          href={activeBroadcast.link}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 text-white px-3 py-2 text-xs font-bold hover:bg-blue-700 shadow-xs transition"
                        >
                          <ExternalLink size={13} />
                          <span>Open Resource Link</span>
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {/* If Poll / Prompt */}
                {activeBroadcast.type === "poll" && (
                  <div className="bg-white p-3 rounded-xl border border-slate-200">
                    <p className="font-semibold text-slate-800 text-xs leading-relaxed">
                      "{activeBroadcast.prompt || activeBroadcast.question}"
                    </p>
                  </div>
                )}
              </div>
            ) : (
              /* BROADCAST CREATION WORKBENCH */
              <div className="space-y-3">
                {/* Mode Selector Tabs */}
                <div className="flex items-center gap-1.5 border-b border-slate-100 pb-2 overflow-x-auto">
                  <button
                    type="button"
                    onClick={() => setBroadcastType("coding")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer shrink-0 ${
                      broadcastType === "coding"
                        ? "bg-indigo-600 text-white shadow-xs"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    <Code2 size={13} />
                    <span>Coding Task</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBroadcastType("quiz")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer shrink-0 ${
                      broadcastType === "quiz"
                        ? "bg-indigo-600 text-white shadow-xs"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    <HelpCircle size={13} />
                    <span>Live Quiz / MCQ</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBroadcastType("file")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer shrink-0 ${
                      broadcastType === "file"
                        ? "bg-indigo-600 text-white shadow-xs"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    <Paperclip size={13} />
                    <span>Upload Resource / File</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBroadcastType("poll")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer shrink-0 ${
                      broadcastType === "poll"
                        ? "bg-indigo-600 text-white shadow-xs"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    <Send size={13} />
                    <span>Quick Poll / Prompt</span>
                  </button>
                </div>

                {/* TAB 1: CODING CHALLENGE */}
                {broadcastType === "coding" && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                          Problem Title / Objective
                        </label>
                        <input
                          type="text"
                          value={codingTitle}
                          onChange={(e) => setCodingTitle(e.target.value)}
                          placeholder="e.g. Implement Binary Search, Two Sum, Reverse Linked List"
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                          Programming Language
                        </label>
                        <select
                          value={codingLanguage}
                          onChange={(e) => setCodingLanguage(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 focus:bg-white focus:border-indigo-500 focus:outline-hidden cursor-pointer"
                        >
                          <option value="python">Python</option>
                          <option value="java">Java</option>
                          <option value="cpp">C++</option>
                          <option value="javascript">JavaScript</option>
                          <option value="sql">SQL</option>
                          <option value="csharp">C#</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          Problem Code / Starter Boilerplate
                        </label>
                        <span className="text-[10px] text-slate-400">
                          Students will see and can copy this code snippet
                        </span>
                      </div>
                      <textarea
                        rows={4}
                        value={codingCode}
                        onChange={(e) => setCodingCode(e.target.value)}
                        placeholder="Write or paste starter code, function signatures, or instructions here..."
                        className="w-full rounded-xl border border-slate-200 bg-slate-900 p-3 font-mono text-xs text-emerald-400 focus:border-indigo-500 focus:outline-hidden shadow-inner"
                      />
                    </div>

                    {/* Attachment Row (File Upload & Online Link) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-slate-100">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                          Upload Code File from Device (.py, .java, .cpp, .js)
                        </label>
                        <div className="flex items-center gap-2">
                          <label className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-dashed border-indigo-300 bg-indigo-50/50 hover:bg-indigo-100/60 text-indigo-700 text-xs font-bold cursor-pointer transition">
                            <Upload size={13} />
                            <span>{codingFile ? "Change File" : "Choose Code File"}</span>
                            <input
                              type="file"
                              accept=".py,.java,.cpp,.c,.js,.jsx,.ts,.tsx,.cs,.sql,.html,.css,.txt"
                              onChange={(e) => handleFileUpload(e, "coding")}
                              className="hidden"
                            />
                          </label>
                          {codingFile && (
                            <span className="text-[11px] font-semibold text-slate-700 truncate">
                              {codingFile.name} ({codingFile.size})
                            </span>
                          )}
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                          Online Problem Link (LeetCode, GitHub, HackerRank)
                        </label>
                        <div className="relative">
                          <LinkIcon size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input
                            type="url"
                            value={codingLink}
                            onChange={(e) => setCodingLink(e.target.value)}
                            placeholder="https://leetcode.com/problems/... or https://github.com/..."
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8.5 pr-3 py-2 text-xs text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 2: LIVE QUIZ */}
                {broadcastType === "quiz" && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                        Quiz Title / Concept Subject
                      </label>
                      <input
                        type="text"
                        value={quizTitle}
                        onChange={(e) => setQuizTitle(e.target.value)}
                        placeholder="e.g. Chapter 3 Quick Assessment, DSA Concept Check"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                      />
                    </div>

                    {/* Quiz Questions List */}
                    <div className="space-y-2.5">
                      {quizQuestions.map((q, idx) => (
                        <div key={idx} className="p-3 rounded-xl border border-slate-200 bg-slate-50/80 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-800">Question #{idx + 1}</span>
                            {quizQuestions.length > 1 && (
                              <button
                                type="button"
                                onClick={() => setQuizQuestions(quizQuestions.filter((_, i) => i !== idx))}
                                className="text-[10px] text-rose-600 hover:underline"
                              >
                                Remove
                              </button>
                            )}
                          </div>
                          <input
                            type="text"
                            value={q.question}
                            onChange={(e) => {
                              const updated = [...quizQuestions];
                              updated[idx].question = e.target.value;
                              setQuizQuestions(updated);
                            }}
                            placeholder="Enter quiz question statement..."
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 outline-none focus:border-indigo-500"
                          />
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                            {q.options.map((opt, oIdx) => (
                              <div key={oIdx} className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2 py-1">
                                <input
                                  type="radio"
                                  name={`correct_${idx}`}
                                  checked={q.answer === oIdx}
                                  onChange={() => {
                                    const updated = [...quizQuestions];
                                    updated[idx].answer = oIdx;
                                    setQuizQuestions(updated);
                                  }}
                                  title="Mark as correct answer"
                                  className="cursor-pointer"
                                />
                                <span className="text-[10px] font-bold text-slate-400">{String.fromCharCode(65 + oIdx)}</span>
                                <input
                                  type="text"
                                  value={opt}
                                  onChange={(e) => {
                                    const updated = [...quizQuestions];
                                    updated[idx].options[oIdx] = e.target.value;
                                    setQuizQuestions(updated);
                                  }}
                                  placeholder={`Option ${String.fromCharCode(65 + oIdx)}`}
                                  className="w-full text-xs text-slate-800 outline-none"
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}

                      <button
                        type="button"
                        onClick={() =>
                          setQuizQuestions([
                            ...quizQuestions,
                            { question: "", options: ["", "", "", ""], answer: 0 },
                          ])
                        }
                        className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800"
                      >
                        <Plus size={13} />
                        <span>Add Question</span>
                      </button>
                    </div>

                    {/* Online Quiz Link & File Upload */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-slate-100">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                          Online Quiz Link (Google Form, Quizizz, Kahoot)
                        </label>
                        <div className="relative">
                          <LinkIcon size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input
                            type="url"
                            value={quizLink}
                            onChange={(e) => setQuizLink(e.target.value)}
                            placeholder="https://forms.google.com/... or https://quizizz.com/..."
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8.5 pr-3 py-2 text-xs text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                          Upload Question Paper File (.pdf, .docx, image)
                        </label>
                        <div className="flex items-center gap-2">
                          <label className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-dashed border-indigo-300 bg-indigo-50/50 hover:bg-indigo-100/60 text-indigo-700 text-xs font-bold cursor-pointer transition">
                            <Upload size={13} />
                            <span>{quizFile ? "Change File" : "Upload Quiz Document"}</span>
                            <input
                              type="file"
                              accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.txt"
                              onChange={(e) => handleFileUpload(e, "quiz")}
                              className="hidden"
                            />
                          </label>
                          {quizFile && (
                            <span className="text-[11px] font-semibold text-slate-700 truncate">
                              {quizFile.name} ({quizFile.size})
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 3: UPLOAD RESOURCE / FILE */}
                {broadcastType === "file" && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                          Resource Title
                        </label>
                        <input
                          type="text"
                          value={resourceTitle}
                          onChange={(e) => setResourceTitle(e.target.value)}
                          placeholder="e.g. Lecture 06 Presentation Slides, Reference Notes"
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                          Online Cloud Link (Google Drive, Notion, Slides)
                        </label>
                        <div className="relative">
                          <LinkIcon size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input
                            type="url"
                            value={resourceLink}
                            onChange={(e) => setResourceLink(e.target.value)}
                            placeholder="https://drive.google.com/... or https://notion.so/..."
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8.5 pr-3 py-2 text-xs text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                        Upload Document / Material File from Device
                      </label>
                      <label className="flex flex-col items-center justify-center p-4 rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50/40 hover:bg-indigo-50/80 cursor-pointer transition text-center">
                        <Upload size={22} className="text-indigo-600 mb-1" />
                        <span className="text-xs font-bold text-slate-800">
                          {resourceFile ? resourceFile.name : "Click to select a file from your device"}
                        </span>
                        <span className="text-[11px] text-slate-400 mt-0.5">
                          {resourceFile ? `File ready (${resourceFile.size})` : "Supports PDF, DOCX, PPTX, ZIP, Images, Source Code"}
                        </span>
                        <input
                          type="file"
                          onChange={(e) => handleFileUpload(e, "resource")}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                )}

                {/* TAB 4: QUICK POLL */}
                {broadcastType === "poll" && (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={broadcastPrompt}
                      onChange={(e) => setBroadcastPrompt(e.target.value)}
                      placeholder="Type a check-in question, oral prompt, or concept check to broadcast live..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                    />
                    <div className="flex items-center gap-1.5 flex-wrap pt-1">
                      <span className="text-[10px] font-semibold text-slate-400">Quick Presets:</span>
                      <button
                        type="button"
                        onClick={() => setBroadcastPrompt("Check-in Poll: Are you clear with the concepts explained so far?")}
                        className="text-[10px] rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 px-2 py-0.5"
                      >
                        Check-in Poll
                      </button>
                      <button
                        type="button"
                        onClick={() => setBroadcastPrompt("Oral Question: Who can summarize the key differences between the two methods?")}
                        className="text-[10px] rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 px-2 py-0.5"
                      >
                        Oral Question
                      </button>
                    </div>
                  </div>
                )}

                {/* Broadcast Action Buttons */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-2.5 border-t border-slate-100">
                  <span className="text-[11px] text-slate-400">
                    {!currentLecture
                      ? "⚡ Staged challenges will be delivered live to students as soon as the lecture begins."
                      : "Broadcast updates live on all student screens immediately."}
                  </span>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <button
                      type="button"
                      onClick={handlePublishBroadcast}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 text-white px-4 py-2 text-xs font-bold hover:bg-indigo-700 shadow-md shadow-indigo-500/20 active:scale-95 transition cursor-pointer"
                    >
                      <Send size={13} />
                      <span>{currentLecture ? "Broadcast Live to Students" : "Save & Stage Challenge"}</span>
                    </button>

                    {!currentLecture && (
                      <button
                        type="button"
                        onClick={() => setOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 text-white px-4 py-2 text-xs font-bold hover:bg-emerald-700 shadow-md shadow-emerald-500/20 active:scale-95 transition cursor-pointer"
                      >
                        <Play size={13} />
                        <span>Start Lecture Now</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Active Session Batch Controls OR Pre-Class Launchpad */}
          {currentLecture ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  </span>
                  <h3 className="text-xs sm:text-sm font-bold text-slate-800">
                    Live Session Controls
                  </h3>
                </div>
                <p className="text-[11px] text-slate-500">
                  1-click shortcuts to update attendance across all enrolled students in this live lecture.
                </p>
              </div>

              <div className="mt-3 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleMarkAllPresent}
                  className="btn btn-secondary btn-sm w-full text-emerald-700 font-bold border-emerald-200 hover:bg-emerald-50 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 size={14} /> Mark All Students Present
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-indigo-200/90 bg-gradient-to-br from-indigo-50/50 via-white to-blue-50/40 p-4 sm:p-5 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 bg-indigo-100 px-2.5 py-0.5 rounded-full">
                    <Sparkles size={11} /> Pre-Class Preparation
                  </span>
                  <span className="text-[10px] font-mono text-slate-400 font-semibold">
                    {activeCriteria.length} Criteria
                  </span>
                </div>

                <h3 className="text-sm font-bold text-slate-800">
                  Ready to Start Lecture?
                </h3>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                  Add challenges, quizzes, files, or links on the left before class starts. When you launch the lecture, your prepared materials will activate for all enrolled students.
                </p>

                {activeBroadcast ? (
                  <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5 text-xs text-emerald-800 flex items-start gap-2">
                    <CheckCircle2 size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="font-bold truncate">Broadcast Staged</div>
                      <div className="text-[11px] text-emerald-600 truncate">
                        {activeBroadcast.title || activeBroadcast.question}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 rounded-xl border border-slate-200 bg-white/80 p-2.5 text-xs text-slate-600 flex items-center gap-2">
                    <BookOpen size={14} className="text-indigo-600 shrink-0" />
                    <span className="text-[11px] text-slate-500">
                      {selectedSubject?.name || "Selected Subject"} ready to launch
                    </span>
                  </div>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setOpen(true)}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white py-2.5 px-4 text-xs font-bold shadow-md shadow-blue-500/20 active:scale-95 transition cursor-pointer"
                >
                  <Play size={15} />
                  <span>Start Live Lecture Now</span>
                </button>
              </div>
            </div>
          )}
        </div>

      {/* Lecture Takeaways & Homework Assigned */}
      {currentLecture && (
        <div className="rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50/50 via-white to-blue-50/50 p-4 sm:p-5 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
            <div className="flex items-center gap-2">
              <BookOpen size={16} className="text-indigo-600" />
              <h3 className="text-xs sm:text-sm font-bold text-slate-800">
                Lecture Takeaways & Assigned Homework
              </h3>
            </div>
            <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 self-start sm:self-auto">
              Live Synced to Students
            </span>
          </div>
          <p className="text-xs text-slate-500 mb-2">
            Record summary concepts and homework tasks. Students can view and immediately copy these into their Daily Study Diary.
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <textarea
              rows={2}
              value={lectureNotes}
              onChange={(e) => setLectureNotes(e.target.value)}
              placeholder="e.g. Topics covered: Quick Sort partition logic. Homework: Complete exercises 4.1 to 4.5 and commit GitHub solution..."
              className="w-full text-xs p-3 rounded-xl border border-slate-200 bg-white focus:border-indigo-500 focus:outline-hidden"
            />
            <button
              type="button"
              onClick={handleSaveTakeaways}
              className="btn btn-primary btn-sm shrink-0 self-end sm:self-center font-bold"
            >
              Publish Takeaways
            </button>
          </div>
        </div>
      )}

      {/* =========================================================
          EVALUATION CRITERIA TASKS & MEDIA ATTACHMENT HUB
          (Faculty can assign files, images, links to specific criteria
          both during setup and active lecture sessions)
      ========================================================= */}
      <div className="rounded-3xl border border-indigo-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Paperclip size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <span>Assign Tasks & Materials by Evaluation Criteria</span>
                {currentLecture ? (
                  <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                    Live Synced to Lecture
                  </span>
                ) : (
                  <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 border border-indigo-200">
                    Active for {selectedSubject?.name || "Selected Course"}
                  </span>
                )}
              </h3>
              <p className="text-[11px] text-slate-400">
                Attach files, diagrams, or external links for a specific criterion (Coding, Homework, Lab Task, Written, etc.). Students will submit work under that criterion, and you can review and award marks accordingly.
              </p>
            </div>
          </div>

          <span className="text-xs font-bold text-slate-600 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200 self-start sm:self-auto">
            {Object.keys(criterionTasks).length} Criterion Tasks Configured
          </span>
        </div>

          {/* New Task Assignment Form */}
          <form onSubmit={handleAssignCriterionTask} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Target Criterion Selector */}
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                  1. Target Evaluation Criterion
                </label>
                <select
                  value={taskCriterionId || (activeCriteria[0]?.id || "")}
                  onChange={(e) => setTaskCriterionId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-indigo-500 cursor-pointer shadow-2xs"
                >
                  {activeCriteria.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.max_marks} pts max)
                    </option>
                  ))}
                </select>
              </div>

              {/* Task Title */}
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                  2. Task Title / Objective
                </label>
                <input
                  type="text"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="e.g. Implement Binary Search Algorithm with Test Cases"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500 shadow-2xs"
                />
              </div>
            </div>

            {/* Task Instructions */}
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                3. Task Instructions & Guidelines
              </label>
              <textarea
                rows={2}
                value={taskInstructions}
                onChange={(e) => setTaskInstructions(e.target.value)}
                placeholder="Specify what students need to complete, format instructions, or problem statement..."
                className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-800 outline-none focus:border-indigo-500 shadow-2xs"
              />
            </div>

            {/* Attachment Actions Bar */}
            <div className="space-y-3 pt-1 border-t border-slate-200/80">
              <div className="flex flex-wrap items-center gap-2.5">
                {/* Upload Local File */}
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 text-slate-700 text-xs font-semibold cursor-pointer transition shadow-2xs">
                  <Upload size={13} className="text-indigo-600" />
                  <span>Attach Local File (.pdf, .py, .java, .docx, .zip)</span>
                  <input
                    type="file"
                    onChange={(e) => handleTaskMediaUpload(e, "file")}
                    className="hidden"
                  />
                </label>

                {/* Upload Local Image / Diagram */}
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/40 text-slate-700 text-xs font-semibold cursor-pointer transition shadow-2xs">
                  <ImageIcon size={13} className="text-emerald-600" />
                  <span>Attach Diagram / Image (.png, .jpg)</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleTaskMediaUpload(e, "image")}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Add External Link Input */}
              <div className="flex items-center gap-2 max-w-lg">
                <div className="relative flex-1">
                  <LinkIcon size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="url"
                    value={taskLinkInput}
                    onChange={(e) => setTaskLinkInput(e.target.value)}
                    placeholder="Add online link (LeetCode, GitHub, Google Drive, Docs)..."
                    className="w-full rounded-xl border border-slate-200 bg-white pl-8.5 pr-3 py-1.5 text-xs text-slate-800 outline-none focus:border-indigo-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddLink}
                  className="rounded-xl bg-slate-200 hover:bg-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700 transition cursor-pointer shrink-0"
                >
                  + Add Link
                </button>
              </div>

              {/* Attached Media Previews */}
              {(taskFiles.length > 0 || taskImages.length > 0 || taskLinks.length > 0) && (
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  {taskImages.map((img, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-xl p-1.5 pr-2.5 text-xs font-semibold text-emerald-800 shadow-2xs"
                    >
                      <img src={img.data} alt="thumb" className="h-6 w-6 rounded-md object-cover" />
                      <span className="truncate max-w-[120px]">{img.name}</span>
                      <button
                        type="button"
                        onClick={() => setTaskImages(taskImages.filter((_, i) => i !== idx))}
                        className="text-emerald-600 hover:text-emerald-900 ml-1"
                      >
                        ✕
                      </button>
                    </div>
                  ))}

                  {taskFiles.map((file, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-1.5 bg-blue-50 border border-blue-200 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-blue-800 shadow-2xs"
                    >
                      <FileText size={12} className="text-blue-600" />
                      <span className="truncate max-w-[140px]">{file.name}</span>
                      <button
                        type="button"
                        onClick={() => setTaskFiles(taskFiles.filter((_, i) => i !== idx))}
                        className="text-blue-600 hover:text-blue-900 ml-1"
                      >
                        ✕
                      </button>
                    </div>
                  ))}

                  {taskLinks.map((link, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-1.5 bg-indigo-50 border border-indigo-200 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-indigo-800 shadow-2xs"
                    >
                      <ExternalLink size={12} className="text-indigo-600" />
                      <span className="truncate max-w-[140px]">{link}</span>
                      <button
                        type="button"
                        onClick={() => setTaskLinks(taskLinks.filter((_, i) => i !== idx))}
                        className="text-indigo-600 hover:text-indigo-900 ml-1"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Assign Button */}
            <div className="flex justify-end pt-2 border-t border-slate-200/60">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 text-xs shadow-md shadow-blue-500/20 active:scale-95 transition cursor-pointer"
              >
                <Plus size={14} />
                <span>
                  Assign Task for{" "}
                  {activeCriteria.find((c) => c.id === (taskCriterionId || activeCriteria[0]?.id))?.name || "Criterion"}
                </span>
              </button>
            </div>
          </form>

          {/* List of Currently Assigned Tasks by Criterion */}
          {Object.keys(criterionTasks).length > 0 && (
            <div className="space-y-3 pt-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                Active Criterion Tasks Assigned in Live Classroom:
              </span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {Object.values(criterionTasks).map((task) => {
                  const submittedStudents = activities.filter(
                    (a) => a.submissions && a.submissions[task.criterion_id]
                  );

                  return (
                    <div
                      key={task.criterion_id}
                      className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50/60 p-4 shadow-2xs space-y-3 hover:border-indigo-300 transition"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="rounded-lg bg-indigo-600 text-white px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide">
                            {task.criterion_name}
                          </span>
                          <span className="text-xs font-bold text-indigo-700">
                            {task.max_marks} pts max
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveCriterionTask(task.criterion_id)}
                          className="text-slate-400 hover:text-rose-600 p-1"
                          title="Remove task"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>

                      <div>
                        <h4 className="font-bold text-xs text-slate-900">{task.title}</h4>
                        {task.instructions && (
                          <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                            {task.instructions}
                          </p>
                        )}
                      </div>

                      {/* Attachments preview */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {task.images?.map((img, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-md font-semibold"
                          >
                            <ImageIcon size={10} />
                            <span className="truncate max-w-[80px]">{img.name}</span>
                          </span>
                        ))}
                        {task.files?.map((f, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 text-[10px] bg-blue-50 text-blue-800 border border-blue-200 px-2 py-0.5 rounded-md font-semibold"
                          >
                            <FileText size={10} />
                            <span className="truncate max-w-[80px]">{f.name}</span>
                          </span>
                        ))}
                        {task.links?.map((l, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 text-[10px] bg-purple-50 text-purple-800 border border-purple-200 px-2 py-0.5 rounded-md font-semibold"
                          >
                            <ExternalLink size={10} />
                            <span>Link</span>
                          </span>
                        ))}
                      </div>

                      {/* Submissions count banner & Review button */}
                      <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-slate-600">
                            Submissions:{" "}
                            <strong className={submittedStudents.length > 0 ? "text-emerald-700 font-extrabold" : "text-slate-500"}>
                              {submittedStudents.length} / {activities.length || 0} Students
                            </strong>
                          </span>

                          {activities.length > 0 && (
                            <button
                              type="button"
                              onClick={() => toggleTaskRoster(task.criterion_id)}
                              className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 hover:underline cursor-pointer"
                            >
                              {expandedTaskRoster[task.criterion_id] ? "Hide Student Details ▲" : "View Student Details ▼"}
                            </button>
                          )}
                        </div>

                        {submittedStudents.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setReviewingSubmissionActivity(submittedStudents[0]);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1 text-xs font-bold transition shadow-2xs cursor-pointer"
                          >
                            <FolderCheck size={12} />
                            <span>Review & Grade Work ({submittedStudents.length}) →</span>
                          </button>
                        )}
                      </div>

                      {/* Expandable Student Details Roster Table */}
                      {expandedTaskRoster[task.criterion_id] && activities.length > 0 && (
                        <div className="mt-3 rounded-xl border border-slate-200 bg-white p-3 space-y-2 shadow-2xs animate-fade-in">
                          <div className="flex items-center justify-between text-xs font-bold text-slate-700 border-b border-slate-100 pb-1.5">
                            <span>Student Submissions & Marks Roster</span>
                            <span className="text-[11px] text-slate-400">
                              {submittedStudents.length} Submitted • {activities.length - submittedStudents.length} Pending
                            </span>
                          </div>

                          <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 text-xs">
                            {activities.map((act) => {
                              const studentName = act.student?.name || act.student_name || "Student";
                              const rollNo = act.student?.roll_no || "—";
                              const sub = act.submissions?.[task.criterion_id];
                              const isSubmitted = Boolean(sub);
                              const score = getCriterionScore(act, { id: task.criterion_id, max_marks: task.max_marks });

                              return (
                                <div key={act.id} className="py-2 flex items-center justify-between gap-2 hover:bg-slate-50 px-1 rounded-lg">
                                  <div className="min-w-0 flex items-center gap-2">
                                    <span className="font-mono text-[10px] font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                                      {rollNo}
                                    </span>
                                    <span className="font-bold text-slate-900 truncate max-w-[120px]">
                                      {studentName}
                                    </span>
                                    {isSubmitted ? (
                                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                                        ✓ Submitted
                                      </span>
                                    ) : (
                                      <span className="text-[10px] font-semibold text-slate-400">
                                        ⏳ Pending
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-2 shrink-0">
                                    <span className="font-extrabold text-blue-700 text-xs">
                                      {score} / {task.max_marks} pts
                                    </span>

                                    <button
                                      type="button"
                                      onClick={() => setReviewingSubmissionActivity(act)}
                                      className="p-1 rounded-md text-indigo-600 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 transition cursor-pointer"
                                      title="Review and award/edit marks"
                                    >
                                      <Edit2 size={12} />
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => handleDeleteTaskSubmissionInLive(act, task.criterion_id)}
                                      disabled={!isSubmitted && score === 0}
                                      className="p-1 rounded-md text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition cursor-pointer disabled:opacity-20 disabled:cursor-not-allowed"
                                      title="Delete submission and reset marks to 0"
                                    >
                                      <Trash2 size={12} />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

      {/* Main Student Assessment Table or Empty State */}
      <Card>
        {loading ? (
          <div className="flex h-72 items-center justify-center">
            <div className="flex flex-col items-center gap-3">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />
              <p className="text-sm text-slate-500 font-medium">Checking active lecture session...</p>
            </div>
          </div>
        ) : activities.length === 0 ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center p-8 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 mb-4 shadow-sm">
              <Presentation size={32} />
            </div>
            <h2 className="text-xl font-bold text-slate-800">
              Start a lecture to begin scoring
            </h2>
            <p className="mt-1.5 max-w-md text-sm text-slate-500">
              Once the session is live, enrolled students appear here with one row per criterion, so you can score attendance and presentations as they happen.
            </p>
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-500/20 hover:bg-blue-700 active:scale-95 transition cursor-pointer"
              >
                <Play size={16} />
                <span>Start Live Lecture</span>
              </button>
              <button
                type="button"
                onClick={() => setRubricModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 transition cursor-pointer"
              >
                <Sliders size={15} />
                <span>Configure Criteria & Marks</span>
              </button>
              <button
                type="button"
                onClick={loadCurrentLecture}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-600 shadow-2xs hover:bg-slate-50 transition cursor-pointer"
                title="Refresh"
              >
                <RefreshCw size={15} />
              </button>
            </div>
          </div>
        ) : (
          <LiveStudentTable
            activities={activities}
            rubric={subjectRubric}
            criterionTasks={criterionTasks}
            onUpdate={(updatedActivity) => {
              setActivities((previous) =>
                previous.map((activity) =>
                  activity.id === updatedActivity.id ? updatedActivity : activity
                )
              );
            }}
          />
        )}
      </Card>

      {/* Review Student Submission Modal */}
      {reviewingSubmissionActivity && (
        <ReviewSubmissionModal
          open={Boolean(reviewingSubmissionActivity)}
          activity={reviewingSubmissionActivity}
          criteria={activeCriteria}
          criterionTasks={criterionTasks}
          onClose={() => setReviewingSubmissionActivity(null)}
          onSave={(updatedActivity) => {
            setActivities((previous) =>
              previous.map((activity) =>
                activity.id === updatedActivity.id ? updatedActivity : activity
              )
            );
            setReviewingSubmissionActivity(null);
          }}
        />
      )}

      {/* Start Lecture Modal */}
      <StartLectureModal
        open={open}
        onClose={() => setOpen(false)}
        initialSubjectId={effectiveSubjectId}
        onStarted={async () => {
          try {
            await loadCurrentLecture();
            const activeLec = await getActiveLecture();
            if (activeLec?.id) {
              // Sync pre-prepared criterion tasks to the new lecture archive
              if (criterionTasks && Object.keys(criterionTasks).length > 0) {
                await updateLecture(activeLec.id, { criterion_tasks: criterionTasks }).catch((err) =>
                  console.warn("Could not sync tasks to new lecture:", err)
                );
              }
              // Sync pre-staged live broadcast to the new lecture
              if (activeBroadcast) {
                const updatedBroadcast = {
                  ...activeBroadcast,
                  lectureId: activeLec.id,
                  timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                };
                setActiveBroadcast(updatedBroadcast);
                localStorage.setItem("sms_active_live_broadcast", JSON.stringify(updatedBroadcast));
                localStorage.setItem("sms_active_live_question", JSON.stringify(updatedBroadcast));
                window.dispatchEvent(new Event("storage"));
              }
            }
            setOpen(false);
          } catch (err) {
            console.error("Post start lecture load error:", err);
          }
        }}
      />

      {/* Scoring Rubric & Assessment Customization Modal */}
      <RubricSettingsModal
        open={rubricModalOpen}
        onClose={() => setRubricModalOpen(false)}
        subjectId={effectiveSubjectId}
        subjectName={selectedSubject?.name || currentLecture?.subject_name || "Current Subject"}
        currentRubric={subjectRubric}
        onRubricSaved={(newRubric) => {
          setSubjectRubric(newRubric);
          if (currentLecture?.id) {
            loadActivities(currentLecture.id);
          }
        }}
      />
    </div>
  );
}

export default LiveClassroom;
