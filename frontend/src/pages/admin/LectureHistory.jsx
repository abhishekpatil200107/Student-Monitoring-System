import { useEffect, useState, useRef, useMemo } from "react";
import {
  History,
  Calendar,
  User,
  BookOpen,
  FileText,
  Download,
  Eye,
  CheckCircle2,
  Users,
  Award,
  X,
  Sparkles,
  Edit2,
  Trash2,
  Search,
  Filter,
  Check,
  Clock,
  Layers,
  Sliders,
  AlertTriangle,
  Paperclip,
  ExternalLink,
  FolderCheck,
  Image as ImageIcon,
  CheckSquare,
  AlertCircle,
  FolderOpen,
} from "lucide-react";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";

import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import Badge from "../../components/ui/Badge";
import RatingStars from "../../components/classroom/RatingStars";
import StudentDetailsModal from "../../components/classroom/StudentDetailsModal";
import ReviewSubmissionModal from "../../components/classroom/ReviewSubmissionModal";
import {
  getLectures,
  getActivities,
  downloadLecturePDF,
  updateLecture,
  deleteLecture,
  deleteActivity,
  getSubjectRubric,
  updateActivity,
} from "../../services/classroomService";
import { getActiveCriteria, getCriterionScore } from "../../utils/rubricUtils";
import { useAuth } from "../../contexts/AuthContext";

function LectureHistory({ defaultTab }) {
  const { user } = useAuth();
  const isFaculty = user?.role === "FACULTY";

  const [searchParams, setSearchParams] = useSearchParams();
  const initialLectureId = searchParams.get("lecture");
  const tabParam = searchParams.get("tab");

  // Tab: "lectures" or "tasks"
  const [activeTab, setActiveTab] = useState(() => {
    if (tabParam === "tasks" || defaultTab === "tasks") return "tasks";
    return "lectures";
  });

  useEffect(() => {
    if (defaultTab && (defaultTab === "tasks" || defaultTab === "lectures")) {
      setActiveTab(defaultTab);
    }
  }, [defaultTab]);

  const [lectures, setLectures] = useState([]);
  const [selectedLecture, setSelectedLecture] = useState(null);
  const [activities, setActivities] = useState([]);
  const [subjectRubric, setSubjectRubric] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingActivities, setLoadingActivities] = useState(false);

  // Search and filters for Lectures
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [studentSearch, setStudentSearch] = useState("");

  // Search and filters for Tasks
  const [taskQuery, setTaskQuery] = useState("");
  const [selectedTask, setSelectedTask] = useState(null);
  const [taskActivities, setTaskActivities] = useState([]);
  const [loadingTaskActivities, setLoadingTaskActivities] = useState(false);
  const [taskFilter, setTaskFilter] = useState("ALL"); // "ALL", "SUBMITTED", "PENDING"
  const [taskSearch, setTaskSearch] = useState("");
  const [reviewingTaskActivity, setReviewingTaskActivity] = useState(null);

  // Modals
  const [editingStudentActivity, setEditingStudentActivity] = useState(null);
  const [editingLecture, setEditingLecture] = useState(null);
  const [deletingLecture, setDeletingLecture] = useState(null);
  const [deletingActivityId, setDeletingActivityId] = useState(null);
  const [savingLecture, setSavingLecture] = useState(false);

  const dossierRef = useRef(null);
  const taskDossierRef = useRef(null);

  useEffect(() => {
    loadLectures();
  }, []);

  const loadLectures = async () => {
    try {
      setLoading(true);
      const data = await getLectures();
      const list = Array.isArray(data) ? data : data.results || [];
      setLectures(list);

      // If initialLectureId is present, auto-inspect that lecture
      if (initialLectureId && list.length > 0) {
        const target = list.find((l) => String(l.id) === String(initialLectureId));
        if (target) {
          handleView(target);
        }
      }
    } catch (err) {
      console.error("Lecture history error:", err);
      toast.error("Failed to load lecture history archives.");
    } finally {
      setLoading(false);
    }
  };

  const handleView = async (lecture) => {
    if (!lecture) return;
    setSelectedLecture(lecture);
    setSearchParams({ lecture: String(lecture.id) });
    toast.success(`Inspecting marks for: ${lecture.subject_name || "Lecture session"}`);

    // Auto-scroll to inspection dossier card smoothly
    setTimeout(() => {
      if (dossierRef.current) {
        dossierRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 120);

    try {
      setLoadingActivities(true);
      const subId = typeof lecture.subject === "object" ? lecture.subject?.id : lecture.subject;
      const [actData, rubData] = await Promise.all([
        getActivities(lecture.id),
        subId ? getSubjectRubric(subId).catch(() => null) : null,
      ]);

      setActivities(Array.isArray(actData) ? actData : actData.results || []);
      setSubjectRubric(rubData);
    } catch (err) {
      console.error("Lecture inspection error:", err);
      toast.error("Failed to load student activity records.");
    } finally {
      setLoadingActivities(false);
    }
  };

  // Handle Edit Lecture Details
  const handleSaveLectureDetails = async (e) => {
    e.preventDefault();
    if (!editingLecture) return;

    try {
      setSavingLecture(true);
      const payload = {
        topic: editingLecture.topic,
        status: editingLecture.status,
      };
      const updated = await updateLecture(editingLecture.id, payload);

      setLectures((prev) =>
        prev.map((l) => (l.id === updated.id ? { ...l, ...updated } : l))
      );
      if (selectedLecture?.id === updated.id) {
        setSelectedLecture((prev) => ({ ...prev, ...updated }));
      }
      toast.success("Lecture session details updated successfully.");
      setEditingLecture(null);
    } catch (err) {
      console.error("Failed to update lecture:", err);
      toast.error("Failed to update lecture details.");
    } finally {
      setSavingLecture(false);
    }
  };

  // Handle Delete Lecture
  const handleConfirmDeleteLecture = async () => {
    if (!deletingLecture) return;

    try {
      await deleteLecture(deletingLecture.id);
      setLectures((prev) => prev.filter((l) => l.id !== deletingLecture.id));
      if (selectedLecture?.id === deletingLecture.id) {
        setSelectedLecture(null);
        setActivities([]);
        setSearchParams({});
      }
      toast.success("Lecture and associated student records deleted successfully.");
      setDeletingLecture(null);
    } catch (err) {
      console.error("Failed to delete lecture:", err);
      toast.error("Failed to delete lecture archive.");
    }
  };

  // Handle Delete Student Activity
  const handleConfirmDeleteActivity = async (activityId) => {
    try {
      await deleteActivity(activityId);
      setActivities((prev) => prev.filter((a) => a.id !== activityId));
      toast.success("Student evaluation record removed from this lecture.");
      setDeletingActivityId(null);
    } catch (err) {
      console.error("Failed to delete activity:", err);
      toast.error("Failed to delete student record.");
    }
  };

  const filteredLectures = lectures.filter((l) => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      (l.subject_name || "").toLowerCase().includes(q) ||
      (l.topic || "").toLowerCase().includes(q) ||
      (l.faculty_name || "").toLowerCase().includes(q);

    const matchesStatus =
      statusFilter === "ALL" || (l.status || "").toUpperCase() === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const activeCriteria = getActiveCriteria(subjectRubric);
  const totalMaxMarks = activeCriteria.reduce(
    (sum, c) => sum + Number(c.max_marks || 0),
    0
  );

  const filteredActivities = activities.filter((act) => {
    if (!studentSearch.trim()) return true;
    const q = studentSearch.toLowerCase().trim();
    const name = (act.student?.name || act.student_name || "").toLowerCase();
    const roll = (act.student?.roll_no || "").toLowerCase();
    return name.includes(q) || roll.includes(q);
  });

  // Aggregate all tasks from lectures and local storage
  const allHistoricalTasks = useMemo(() => {
    const list = [];
    const seen = new Set();

    lectures.forEach((lec) => {
      if (lec.criterion_tasks && typeof lec.criterion_tasks === "object") {
        Object.entries(lec.criterion_tasks).forEach(([critId, task]) => {
          const key = `${lec.id}_${critId}`;
          if (!seen.has(key)) {
            seen.add(key);
            list.push({
              ...task,
              id: key,
              criterion_id: critId,
              lectureId: lec.id,
              lectureTopic: lec.topic,
              lectureDate: lec.lecture_date,
              subjectName: lec.subject_name,
              facultyName: lec.faculty_name,
              department: lec.department,
              year: lec.year,
              division: lec.division,
            });
          }
        });
      }
    });

    // Also include any tasks stored in localStorage
    try {
      const activeSaved = localStorage.getItem("sms_active_criterion_tasks");
      if (activeSaved) {
        const parsed = JSON.parse(activeSaved);
        if (parsed && typeof parsed === "object") {
          Object.entries(parsed).forEach(([critId, task]) => {
            const key = `active_${critId}`;
            if (!seen.has(key)) {
              seen.add(key);
              list.unshift({
                ...task,
                id: key,
                criterion_id: critId,
                lectureId: null,
                lectureTopic: "Active Subject Setup",
                lectureDate: "Current Session",
                subjectName: "Live Classroom Course",
                facultyName: user?.name || "Faculty",
                department: "Current Cohort",
                isLocal: true,
              });
            }
          });
        }
      }
    } catch {}

    return list;
  }, [lectures, user]);

  const filteredTasks = useMemo(() => {
    return allHistoricalTasks.filter((t) => {
      if (!taskQuery.trim()) return true;
      const q = taskQuery.toLowerCase().trim();
      const title = (t.title || "").toLowerCase();
      const crit = (t.criterion_name || "").toLowerCase();
      const subj = (t.subjectName || "").toLowerCase();
      const topic = (t.lectureTopic || "").toLowerCase();
      return title.includes(q) || crit.includes(q) || subj.includes(q) || topic.includes(q);
    });
  }, [allHistoricalTasks, taskQuery]);

  const handleInspectTask = async (task) => {
    setSelectedTask(task);
    setLoadingTaskActivities(true);
    try {
      if (task.lectureId) {
        const data = await getActivities(task.lectureId);
        const list = Array.isArray(data) ? data : data.results || [];
        setTaskActivities(list);
      } else {
        setTaskActivities(activities);
      }
      setTimeout(() => {
        if (taskDossierRef.current) {
          taskDossierRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 100);
    } catch (err) {
      console.error("Failed to load task activities:", err);
      toast.error("Could not load student activity records for this task.");
    } finally {
      setLoadingTaskActivities(false);
    }
  };

  const handleDeleteTaskSubmission = async (act, criterionId) => {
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

      setTaskActivities((prev) =>
        prev.map((a) => (a.id === act.id ? { ...a, ...payload, ...updated } : a))
      );
      setActivities((prev) =>
        prev.map((a) => (a.id === act.id ? { ...a, ...payload, ...updated } : a))
      );
    } catch (err) {
      console.error("Delete task submission error:", err);
      toast.error("Failed to delete submission.");
    }
  };

  const filteredTaskActivities = useMemo(() => {
    if (!selectedTask) return [];
    return taskActivities.filter((act) => {
      const isSubmitted = Boolean(act.submissions && act.submissions[selectedTask.criterion_id]);
      if (taskFilter === "SUBMITTED" && !isSubmitted) return false;
      if (taskFilter === "PENDING" && isSubmitted) return false;

      if (taskSearch.trim()) {
        const q = taskSearch.toLowerCase().trim();
        const name = (act.student?.name || act.student_name || "").toLowerCase();
        const roll = (act.student?.roll_no || "").toLowerCase();
        return name.includes(q) || roll.includes(q);
      }
      return true;
    });
  }, [taskActivities, selectedTask, taskFilter, taskSearch]);

  const totalStudents = activities.length;
  const presentStudents = activities.filter(
    (item) => item.attendance === "Present"
  ).length;

  const averageScore =
    activities.length > 0
      ? (
          activities.reduce((sum, item) => sum + (Number(item.participation_score) || 0), 0) /
          activities.length
        ).toFixed(1)
      : 0;

  return (
    <div className="space-y-7">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 border border-indigo-200">
            <History size={13} />
            <span>Classroom Archives & Assessment Dossiers</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
            Lecture and Task History
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Review lecture sessions, assigned criteria tasks, student submission details, award or update marks, and manage history records.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto text-xs font-bold text-slate-700 bg-white px-3.5 py-2 rounded-xl border border-slate-200 shadow-2xs">
          <BookOpen size={14} className="text-indigo-600" />
          <span>{lectures.length} Lectures</span>
          <span className="text-slate-300">•</span>
          <Paperclip size={14} className="text-emerald-600" />
          <span>{allHistoricalTasks.length} Tasks</span>
        </div>
      </div>

      {/* Primary Navigation Tabs: Lecture History vs Task History */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => {
            setActiveTab("lectures");
            setSearchParams((prev) => {
              const p = new URLSearchParams(prev);
              p.set("tab", "lectures");
              return p;
            });
          }}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
            activeTab === "lectures"
              ? "bg-indigo-600 text-white shadow-sm shadow-indigo-500/20"
              : "bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70"
          }`}
        >
          <BookOpen size={15} />
          <span>Lecture History</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
              activeTab === "lectures" ? "bg-white/20 text-white" : "bg-slate-200 text-slate-700"
            }`}
          >
            {lectures.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("tasks");
            setSearchParams((prev) => {
              const p = new URLSearchParams(prev);
              p.set("tab", "tasks");
              return p;
            });
          }}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
            activeTab === "tasks"
              ? "bg-indigo-600 text-white shadow-sm shadow-indigo-500/20"
              : "bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70"
          }`}
        >
          <Paperclip size={15} />
          <span>Task History</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
              activeTab === "tasks" ? "bg-white/20 text-white" : "bg-slate-200 text-slate-700"
            }`}
          >
            {allHistoricalTasks.length}
          </span>
        </button>
      </div>

      {/* =========================================================
          TAB 1: LECTURE HISTORY
      ========================================================= */}
      {activeTab === "lectures" && (
        <div className="space-y-6 animate-fade-in">

      {/* Lectures Filter & Table Card */}
      {selectedLecture && (
        <div className="flex items-center justify-between rounded-2xl bg-indigo-600 px-4 py-3 text-white shadow-md animate-fade-in">
          <div className="flex items-center gap-2.5">
            <Eye size={18} className="text-indigo-200 animate-pulse" />
            <span className="text-xs sm:text-sm font-semibold">
              Currently Inspecting Marks: <strong>{selectedLecture.subject_name}</strong> ({selectedLecture.topic || "Classroom Session"})
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              if (dossierRef.current) {
                dossierRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
              }
            }}
            className="rounded-xl bg-white/20 hover:bg-white/30 px-3 py-1 text-xs font-bold text-white transition cursor-pointer"
          >
            Jump to Marks ↓
          </button>
        </div>
      )}

      <Card padding="none" className="overflow-hidden border-slate-200/90 shadow-sm">
        {/* Controls Bar */}
        <div className="border-b border-slate-100 p-4 sm:p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              placeholder="Search by subject, topic, or instructor..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-4 text-xs sm:text-sm text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-hidden transition"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter size={14} className="text-slate-400 shrink-0" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 focus:bg-white focus:border-indigo-500 focus:outline-hidden cursor-pointer"
            >
              <option value="ALL">All Statuses</option>
              <option value="COMPLETED">Completed</option>
              <option value="RUNNING">Running</option>
            </select>
          </div>
        </div>

        {/* Lectures List Table */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="py-16 text-center text-slate-400">
              <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
              <p className="mt-3 text-xs font-medium">Loading lecture history archives...</p>
            </div>
          ) : filteredLectures.length === 0 ? (
            <div className="py-16 text-center text-slate-400">
              <History size={40} className="mx-auto text-slate-300" />
              <p className="mt-2 text-sm font-bold text-slate-700">No lecture archives found</p>
              <p className="text-xs text-slate-400 mt-0.5">Try adjusting your search filters.</p>
            </div>
          ) : (
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50/90 text-xs font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap">
                <tr>
                  <th className="px-4 py-3.5">Subject & Code</th>
                  <th className="px-4 py-3.5">Topic / Discussion</th>
                  <th className="px-4 py-3.5">Instructor</th>
                  <th className="px-4 py-3.5">Date & Class</th>
                  <th className="px-4 py-3.5 text-center">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredLectures.map((lecture) => {
                  const isSelected = selectedLecture?.id === lecture.id;
                  return (
                    <tr
                      key={lecture.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isSelected ? "bg-indigo-50/60 font-medium" : ""
                      }`}
                    >
                      {/* Subject */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700 shrink-0">
                            <BookOpen size={15} />
                          </div>
                          <div>
                            <span className="font-bold text-xs text-slate-900 block">
                              {lecture.subject_name}
                            </span>
                            <span className="text-[11px] text-slate-400 font-mono">
                              ID #{lecture.id}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Topic */}
                      <td className="px-4 py-3.5 text-xs text-slate-700">
                        <p className="font-semibold line-clamp-1 max-w-xs">
                          {lecture.topic || "Classroom Discussion"}
                        </p>
                      </td>

                      {/* Instructor */}
                      <td className="px-4 py-3.5 whitespace-nowrap text-xs text-slate-600">
                        <div className="flex items-center gap-2">
                          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold shrink-0">
                            {lecture.faculty_name?.charAt(0) || "F"}
                          </div>
                          <span>{lecture.faculty_name}</span>
                        </div>
                      </td>

                      {/* Date & Department */}
                      <td className="px-4 py-3.5 whitespace-nowrap text-xs text-slate-500">
                        <div className="flex items-center gap-1.5 font-medium">
                          <Calendar size={12} className="text-slate-400" />
                          <span>{lecture.lecture_date}</span>
                        </div>
                        <span className="text-[11px] text-slate-400 block mt-0.5">
                          {lecture.department} • {lecture.year} Div {lecture.division}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3.5 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            lecture.status === "Completed"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : lecture.status === "Running"
                              ? "bg-indigo-50 text-indigo-700 border border-indigo-200 animate-pulse"
                              : "bg-rose-50 text-rose-700 border border-rose-200"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              lecture.status === "Completed"
                                ? "bg-emerald-500"
                                : lecture.status === "Running"
                                ? "bg-indigo-500"
                                : "bg-rose-500"
                            }`}
                          />
                          <span>{lecture.status}</span>
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleView(lecture)}
                            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition shadow-2xs cursor-pointer ${
                              isSelected
                                ? "bg-indigo-600 text-white"
                                : "bg-white border border-slate-200 text-slate-700 hover:border-indigo-400 hover:text-indigo-600"
                            }`}
                          >
                            <Eye size={13} />
                            <span>Inspect Marks</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setEditingLecture(lecture)}
                            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-indigo-600 hover:border-indigo-300 transition cursor-pointer"
                            title="Edit Lecture Information"
                          >
                            <Edit2 size={13} />
                          </button>

                          <button
                            type="button"
                            onClick={() => downloadLecturePDF(lecture.id)}
                            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-blue-600 hover:border-blue-300 transition cursor-pointer"
                            title="Download Official Attendance PDF"
                          >
                            <Download size={13} />
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeletingLecture(lecture)}
                            className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 transition cursor-pointer"
                            title="Delete Lecture Session"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </Card>

      {/* =========================================================
          SELECTED LECTURE INSPECTION & STUDENT DETAILS MARKS
      ========================================================= */}
      {selectedLecture && (
        <div ref={dossierRef} id="lecture-marks-dossier" className="scroll-mt-6">
          <Card className="!p-6 space-y-6 border-indigo-300 ring-2 ring-indigo-500/10 shadow-lg animate-fade-in">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700 mb-1 border border-indigo-200">
                  <Sparkles size={12} />
                  <span>Inspecting Student Evaluation & Component Marks</span>
                </div>
                <h2 className="text-xl font-extrabold text-slate-900">
                  {selectedLecture.subject_name} — {selectedLecture.topic || "Classroom Session"}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Conducted by {selectedLecture.faculty_name} on {selectedLecture.lecture_date} • {selectedLecture.department} ({selectedLecture.year} Div {selectedLecture.division})
                </p>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setEditingLecture(selectedLecture)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-indigo-400 hover:text-indigo-600 transition shadow-2xs cursor-pointer"
                >
                  <Edit2 size={13} />
                  <span>Edit Session</span>
                </button>

                <button
                  type="button"
                  onClick={() => downloadLecturePDF(selectedLecture.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-50 border border-blue-200 px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-100 transition shadow-2xs cursor-pointer"
                >
                  <Download size={13} />
                  <span>Export PDF</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedLecture(null)}
                  className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer"
                  title="Close dossier"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
              <div className="rounded-2xl bg-blue-50/70 p-4 border border-blue-200/80">
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 block">
                  Total Roster
                </span>
                <p className="mt-1 text-2xl font-black text-blue-900">{totalStudents}</p>
                <span className="text-[11px] text-blue-600 font-medium">Students enrolled</span>
              </div>

              <div className="rounded-2xl bg-emerald-50/70 p-4 border border-emerald-200/80">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 block">
                  Present Attendees
                </span>
                <p className="mt-1 text-2xl font-black text-emerald-900">{presentStudents}</p>
                <span className="text-[11px] text-emerald-700 font-medium">
                  {totalStudents ? Math.round((presentStudents / totalStudents) * 100) : 0}% Attendance
                </span>
              </div>

              <div className="rounded-2xl bg-indigo-50/70 p-4 border border-indigo-200/80">
                <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 block">
                  Avg Participation Score
                </span>
                <p className="mt-1 text-2xl font-black text-indigo-900">{averageScore}</p>
                <span className="text-[11px] text-indigo-600 font-medium">Out of {totalMaxMarks} max pts</span>
              </div>

              <div className="rounded-2xl bg-purple-50/70 p-4 border border-purple-200/80">
                <span className="text-[11px] font-bold uppercase tracking-wider text-purple-600 block">
                  Evaluation Criteria
                </span>
                <p className="mt-1 text-2xl font-black text-purple-900">{activeCriteria.length}</p>
                <span className="text-[11px] text-purple-600 font-medium">Custom rubric components</span>
              </div>
            </div>

          {/* Student Search & Action Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
            <div>
              <h3 className="text-sm font-bold text-slate-800">
                Student Details & Marks Awarded
              </h3>
              <p className="text-xs text-slate-500">
                Click <strong>"Edit Marks"</strong> to adjust scores or update faculty observations.
              </p>
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                placeholder="Search student or roll no..."
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pl-8.5 pr-3 text-xs text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
              />
            </div>
          </div>

          {/* Dynamic Student Marks Activities Table */}
          <div className="overflow-x-auto rounded-2xl border border-slate-200/90 shadow-2xs">
            {loadingActivities ? (
              <div className="py-16 text-center text-xs text-slate-400">
                <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
                <p className="mt-2 font-medium">Loading student marks and assessment breakdown...</p>
              </div>
            ) : filteredActivities.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                No student marks records match your search.
              </div>
            ) : (
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50/90 text-xs font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap">
                  <tr>
                    <th className="px-4 py-3.5">Roll No</th>
                    <th className="px-4 py-3.5">Student Name</th>
                    <th className="px-3 py-3.5 text-center">Attendance</th>

                    {/* Dynamic Criteria Headers */}
                    {activeCriteria
                      .filter((c) => c.id !== "attendance")
                      .map((c) => (
                        <th key={c.id} className="px-3 py-3.5 text-center">
                          <div className="flex flex-col items-center justify-center">
                            <span className="font-bold text-slate-700">{c.name}</span>
                            <span className="text-[10px] text-blue-600 font-normal">
                              ({c.max_marks} pts)
                            </span>
                          </div>
                        </th>
                      ))}

                    <th className="px-4 py-3.5 text-center">Total Score</th>
                    <th className="px-4 py-3.5">Faculty Remarks</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {filteredActivities.map((act) => {
                    const studentName = act.student?.name || act.student_name || "Student";
                    const rollNo = act.student?.roll_no || "—";
                    const totalScore = act.participation_score ?? 0;

                    return (
                      <tr
                        key={act.id}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        {/* Roll */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span className="font-mono text-xs font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                            {rollNo}
                          </span>
                        </td>

                        {/* Name */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span className="font-bold text-xs text-slate-900">
                            {studentName}
                          </span>
                        </td>

                        {/* Attendance */}
                        <td className="px-3 py-3.5 text-center whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-bold ${
                              act.attendance === "Present"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : act.attendance === "Late"
                                ? "bg-amber-50 text-amber-700 border border-amber-200"
                                : "bg-rose-50 text-rose-700 border border-rose-200"
                            }`}
                          >
                            {act.attendance || "Absent"}
                          </span>
                        </td>

                        {/* Dynamic Criteria Marks Cells */}
                        {activeCriteria
                          .filter((c) => c.id !== "attendance")
                          .map((c) => {
                            const score = getCriterionScore(act, c);
                            const max = Number(c.max_marks || 0);

                            return (
                              <td
                                key={c.id}
                                className="px-3 py-3.5 text-center whitespace-nowrap text-xs"
                              >
                                {c.type === "check" ? (
                                  <span
                                    className={`inline-flex items-center gap-1 font-bold px-2 py-0.5 rounded-md ${
                                      score > 0
                                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                        : "text-slate-400 bg-slate-50"
                                    }`}
                                  >
                                    {score > 0 ? (
                                      <>
                                        <Check size={11} strokeWidth={3} />
                                        <span>{score} pts</span>
                                      </>
                                    ) : (
                                      <span>0</span>
                                    )}
                                  </span>
                                ) : (
                                  <span className="font-bold text-slate-700 bg-slate-50 px-2 py-0.5 rounded-md border border-slate-200">
                                    {score} <span className="text-slate-400 font-normal">/{max}</span>
                                  </span>
                                )}
                              </td>
                            );
                          })}

                        {/* Total Score */}
                        <td className="px-4 py-3.5 text-center whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 font-extrabold text-xs px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                            <Sparkles size={11} className="text-blue-500" />
                            <span>{totalScore} pts</span>
                          </span>
                        </td>

                        {/* Remarks */}
                        <td className="px-4 py-3.5 text-xs text-slate-600 max-w-xs truncate">
                          {act.remarks || <span className="text-slate-400">—</span>}
                        </td>

                        {/* Actions (Update & Delete) */}
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEditingStudentActivity(act)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold text-indigo-600 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 transition cursor-pointer"
                              title="Update student marks and remarks"
                            >
                              <Edit2 size={12} />
                              <span>Edit Marks</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setDeletingActivityId(act.id)}
                              className="p-1 rounded-lg text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition cursor-pointer"
                              title="Delete student record from this lecture"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </Card>
        </div>
      )}
        </div>
      )}

      {/* =========================================================
          TAB 2: TASK HISTORY (ASSESSMENT TASKS & SUBMISSIONS)
      ========================================================= */}
      {activeTab === "tasks" && (
        <div className="space-y-6 animate-fade-in">
          {/* Active Inspection Banner */}
          {selectedTask && (
            <div className="flex items-center justify-between rounded-2xl bg-indigo-600 px-4 py-3 text-white shadow-md animate-fade-in">
              <div className="flex items-center gap-2.5">
                <Paperclip size={18} className="text-indigo-200 animate-pulse" />
                <span className="text-xs sm:text-sm font-semibold">
                  Inspecting Task Submissions: <strong>{selectedTask.title}</strong> ({selectedTask.criterion_name} • {selectedTask.max_marks} pts)
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (taskDossierRef.current) {
                    taskDossierRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
                  }
                }}
                className="rounded-xl bg-white/20 hover:bg-white/30 px-3 py-1 text-xs font-bold text-white transition cursor-pointer"
              >
                Jump to Submissions ↓
              </button>
            </div>
          )}

          {/* Task Search Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <div className="relative flex-1 max-w-md">
              <Search
                size={15}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                placeholder="Search tasks by title, criterion, or course..."
                value={taskQuery}
                onChange={(e) => setTaskQuery(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-4 text-xs sm:text-sm text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-hidden transition"
              />
            </div>

            <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
              <span>Showing {filteredTasks.length} Assigned Tasks</span>
            </div>
          </div>

          {/* Task Cards Grid */}
          {filteredTasks.length === 0 ? (
            <Card className="!p-12 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 mx-auto mb-3">
                <Paperclip size={28} />
              </div>
              <h3 className="text-base font-bold text-slate-800">No Assessment Tasks Assigned Yet</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                Tasks assigned with files, diagrams, or links under evaluation criteria in Live Classroom will automatically be archived here with real-time student submission tracking.
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredTasks.map((task) => {
                const isSelected = selectedTask?.id === task.id;
                return (
                  <Card
                    key={task.id}
                    className={`!p-4 sm:!p-5 flex flex-col justify-between transition-all hover:border-indigo-300 hover:shadow-sm ${
                      isSelected ? "border-indigo-500 ring-2 ring-indigo-500/20 bg-indigo-50/20" : ""
                    }`}
                  >
                    <div>
                      {/* Top Badges */}
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <span className="rounded-lg bg-indigo-600 text-white px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide">
                          {task.criterion_name}
                        </span>
                        <span className="rounded-md bg-blue-50 border border-blue-200 text-blue-700 px-2 py-0.5 text-xs font-bold">
                          {task.max_marks} pts max
                        </span>
                      </div>

                      {/* Title & Subject */}
                      <h4 className="font-bold text-sm text-slate-900 line-clamp-1 mb-1" title={task.title}>
                        {task.title}
                      </h4>
                      <p className="text-xs font-semibold text-slate-600 line-clamp-1">
                        {task.subjectName} {task.lectureTopic ? `• ${task.lectureTopic}` : ""}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {task.lectureDate} • {task.facultyName || "Instructor"} • {task.department || "Cohort"}
                      </p>

                      {/* Instructions */}
                      {task.instructions && (
                        <p className="mt-2 text-xs text-slate-500 line-clamp-2 bg-slate-50 p-2 rounded-xl border border-slate-100">
                          {task.instructions}
                        </p>
                      )}

                      {/* Attachments Chips */}
                      <div className="flex flex-wrap items-center gap-1.5 mt-3">
                        {task.files?.map((f, i) => (
                          <a
                            key={i}
                            href={f.data}
                            download={f.name}
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg px-2 py-0.5 hover:bg-blue-100 transition"
                            title={`Download ${f.name}`}
                          >
                            <FileText size={11} />
                            <span className="truncate max-w-[100px]">{f.name}</span>
                            <Download size={10} />
                          </a>
                        ))}

                        {task.images?.map((img, i) => (
                          <a
                            key={i}
                            href={img.data}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2 py-0.5 hover:bg-emerald-100 transition"
                            title={`View diagram: ${img.name}`}
                          >
                            <ImageIcon size={11} />
                            <span className="truncate max-w-[90px]">{img.name}</span>
                          </a>
                        ))}

                        {task.links?.map((l, i) => (
                          <a
                            key={i}
                            href={l}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-purple-700 bg-purple-50 border border-purple-200 rounded-lg px-2 py-0.5 hover:bg-purple-100 transition"
                            title={`Open link: ${l}`}
                          >
                            <ExternalLink size={11} />
                            <span>Online Link</span>
                          </a>
                        ))}
                      </div>
                    </div>

                    {/* Action Button */}
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-[11px] text-slate-400 font-medium">
                        {task.assigned_at ? `Assigned at ${task.assigned_at}` : "Archived task"}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleInspectTask(task)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition shadow-2xs cursor-pointer ${
                          isSelected
                            ? "bg-indigo-600 text-white"
                            : "bg-white border border-slate-200 text-slate-700 hover:border-indigo-400 hover:text-indigo-600"
                        }`}
                      >
                        <FolderCheck size={13} />
                        <span>Inspect Submissions →</span>
                      </button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}

          {/* =========================================================
              SELECTED TASK SUBMISSIONS & STUDENT DETAILS DOSSIER
          ========================================================= */}
          {selectedTask && (
            <div ref={taskDossierRef} id="task-inspection-dossier" className="scroll-mt-6">
              <Card className="!p-6 space-y-6 border-indigo-300 ring-2 ring-indigo-500/10 shadow-lg animate-fade-in">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700 mb-1 border border-indigo-200">
                      <FolderCheck size={12} />
                      <span>Student Submissions, Grading & Deletion Controls</span>
                    </div>
                    <h2 className="text-xl font-extrabold text-slate-900">
                      {selectedTask.title}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Criterion: <strong className="text-indigo-700">{selectedTask.criterion_name}</strong> • Max Marks: {selectedTask.max_marks} pts • {selectedTask.subjectName} ({selectedTask.lectureDate})
                    </p>
                  </div>

                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() => setSelectedTask(null)}
                      className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer"
                      title="Close dossier"
                    >
                      <X size={18} />
                    </button>
                  </div>
                </div>

                {/* Task Instructions & Attachments Showcase */}
                {(selectedTask.instructions || (selectedTask.files && selectedTask.files.length > 0) || (selectedTask.links && selectedTask.links.length > 0)) && (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
                    {selectedTask.instructions && (
                      <p className="text-xs text-slate-700 leading-relaxed">
                        <strong>Task Instructions:</strong> {selectedTask.instructions}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {selectedTask.files?.map((f, i) => (
                        <a
                          key={i}
                          href={f.data}
                          download={f.name}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-blue-200 text-blue-700 text-xs font-bold hover:bg-blue-50 transition shadow-2xs"
                        >
                          <FileText size={13} />
                          <span>Download: {f.name}</span>
                          <Download size={12} />
                        </a>
                      ))}

                      {selectedTask.images?.map((img, i) => (
                        <a
                          key={i}
                          href={img.data}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-emerald-200 text-emerald-700 text-xs font-bold hover:bg-emerald-50 transition shadow-2xs"
                        >
                          <ImageIcon size={13} />
                          <span>Diagram: {img.name}</span>
                        </a>
                      ))}

                      {selectedTask.links?.map((l, i) => (
                        <a
                          key={i}
                          href={l}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-purple-200 text-purple-700 text-xs font-bold hover:bg-purple-50 transition shadow-2xs"
                        >
                          <ExternalLink size={13} />
                          <span>Open Online Reference</span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {/* Quick Metric Cards */}
                {(() => {
                  const total = taskActivities.length;
                  const submittedCount = taskActivities.filter(
                    (a) => a.submissions && a.submissions[selectedTask.criterion_id]
                  ).length;
                  const pendingCount = total - submittedCount;
                  const rate = total > 0 ? Math.round((submittedCount / total) * 100) : 0;

                  return (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                      <div className="rounded-2xl bg-blue-50/70 p-4 border border-blue-200/80">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 block">
                          Class Roster
                        </span>
                        <p className="mt-1 text-2xl font-black text-blue-900">{total}</p>
                        <span className="text-[11px] text-blue-600 font-medium">Students enrolled</span>
                      </div>

                      <div className="rounded-2xl bg-emerald-50/70 p-4 border border-emerald-200/80">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 block">
                          Submitted Work
                        </span>
                        <p className="mt-1 text-2xl font-black text-emerald-900">{submittedCount}</p>
                        <span className="text-[11px] text-emerald-700 font-medium">Completed task</span>
                      </div>

                      <div className="rounded-2xl bg-amber-50/70 p-4 border border-amber-200/80">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 block">
                          Pending Submission
                        </span>
                        <p className="mt-1 text-2xl font-black text-amber-900">{pendingCount}</p>
                        <span className="text-[11px] text-amber-700 font-medium">Not submitted yet</span>
                      </div>

                      <div className="rounded-2xl bg-purple-50/70 p-4 border border-purple-200/80">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-purple-600 block">
                          Submission Rate
                        </span>
                        <p className="mt-1 text-2xl font-black text-purple-900">{rate}%</p>
                        <span className="text-[11px] text-purple-600 font-medium">Class completion</span>
                      </div>
                    </div>
                  );
                })()}

                {/* Filter Tabs & Student Search Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setTaskFilter("ALL")}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                        taskFilter === "ALL"
                          ? "bg-indigo-600 text-white shadow-2xs"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      All Students ({taskActivities.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setTaskFilter("SUBMITTED")}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                        taskFilter === "SUBMITTED"
                          ? "bg-emerald-600 text-white shadow-2xs"
                          : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      }`}
                    >
                      ✓ Submitted (
                      {
                        taskActivities.filter(
                          (a) => a.submissions && a.submissions[selectedTask.criterion_id]
                        ).length
                      }
                      )
                    </button>
                    <button
                      type="button"
                      onClick={() => setTaskFilter("PENDING")}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                        taskFilter === "PENDING"
                          ? "bg-amber-600 text-white shadow-2xs"
                          : "bg-amber-50 text-amber-700 hover:bg-amber-100"
                      }`}
                    >
                      ⏳ Pending / Not Submitted (
                      {
                        taskActivities.filter(
                          (a) => !a.submissions || !a.submissions[selectedTask.criterion_id]
                        ).length
                      }
                      )
                    </button>
                  </div>

                  <div className="relative w-full sm:w-64">
                    <Search
                      size={14}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="text"
                      placeholder="Search student or roll no..."
                      value={taskSearch}
                      onChange={(e) => setTaskSearch(e.target.value)}
                      className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pl-8.5 pr-3 text-xs text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                    />
                  </div>
                </div>

                {/* Student Submissions & Marks Table */}
                <div className="overflow-x-auto rounded-2xl border border-slate-200/90 shadow-2xs">
                  {loadingTaskActivities ? (
                    <div className="py-16 text-center text-xs text-slate-400">
                      <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
                      <p className="mt-2 font-medium">Loading student submissions and marks...</p>
                    </div>
                  ) : filteredTaskActivities.length === 0 ? (
                    <div className="py-12 text-center text-xs text-slate-400">
                      No student records match the selected filter.
                    </div>
                  ) : (
                    <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                      <thead className="bg-slate-50/90 text-xs font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap">
                        <tr>
                          <th className="px-4 py-3.5">Roll No</th>
                          <th className="px-4 py-3.5">Student Name</th>
                          <th className="px-3 py-3.5 text-center">Submission Status</th>
                          <th className="px-4 py-3.5">Submitted Solution</th>
                          <th className="px-3 py-3.5 text-center">Marks Given</th>
                          <th className="px-4 py-3.5">Faculty Remarks</th>
                          <th className="px-4 py-3.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {filteredTaskActivities.map((act) => {
                          const studentName = act.student?.name || act.student_name || "Student";
                          const rollNo = act.student?.roll_no || "—";
                          const sub = act.submissions?.[selectedTask.criterion_id];
                          const isSubmitted = Boolean(sub);

                          const score = getCriterionScore(act, {
                            id: selectedTask.criterion_id,
                            max_marks: selectedTask.max_marks,
                          });
                          const maxMarks = Number(selectedTask.max_marks || 25);

                          return (
                            <tr key={act.id} className="hover:bg-slate-50/80 transition-colors">
                              {/* Roll No */}
                              <td className="px-4 py-3.5 whitespace-nowrap">
                                <span className="font-mono text-xs font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                                  {rollNo}
                                </span>
                              </td>

                              {/* Student Name */}
                              <td className="px-4 py-3.5 whitespace-nowrap">
                                <div>
                                  <span className="font-bold text-xs text-slate-900 block">
                                    {studentName}
                                  </span>
                                  <span className="text-[11px] text-slate-400">
                                    {act.student?.department || "Department"}
                                  </span>
                                </div>
                              </td>

                              {/* Submission Status */}
                              <td className="px-3 py-3.5 text-center whitespace-nowrap">
                                {isSubmitted ? (
                                  <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    <Check size={12} strokeWidth={3} />
                                    <span>Submitted {sub.submitted_at ? `(${sub.submitted_at})` : ""}</span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                    <Clock size={11} />
                                    <span>Not Submitted</span>
                                  </span>
                                )}
                              </td>

                              {/* Submitted Solution Preview */}
                              <td className="px-4 py-3.5 text-xs text-slate-700 max-w-xs">
                                {isSubmitted ? (
                                  <div className="space-y-1">
                                    {sub.text && (
                                      <p className="font-mono text-[11px] text-slate-700 truncate max-w-[200px]" title={sub.text}>
                                        {sub.text}
                                      </p>
                                    )}
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      {sub.file_data && (
                                        <a
                                          href={sub.file_data}
                                          download={sub.file_name || "solution"}
                                          className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded hover:bg-blue-100"
                                          title={`Download solution: ${sub.file_name}`}
                                        >
                                          <FileText size={10} />
                                          <span className="truncate max-w-[80px]">{sub.file_name || "File"}</span>
                                          <Download size={9} />
                                        </a>
                                      )}
                                      {sub.link && (
                                        <a
                                          href={sub.link}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="inline-flex items-center gap-1 text-[10px] font-bold text-purple-700 bg-purple-50 border border-purple-200 px-2 py-0.5 rounded hover:bg-purple-100"
                                        >
                                          <ExternalLink size={10} />
                                          <span>Link</span>
                                        </a>
                                      )}
                                    </div>
                                  </div>
                                ) : (
                                  <span className="text-slate-400 text-xs">—</span>
                                )}
                              </td>

                              {/* Marks Given */}
                              <td className="px-3 py-3.5 text-center whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center gap-1 font-extrabold text-xs px-2.5 py-1 rounded-full ${
                                    score > 0
                                      ? "bg-blue-50 text-blue-700 border border-blue-200"
                                      : "bg-slate-100 text-slate-500"
                                  }`}
                                >
                                  {score > 0 ? (
                                    <>
                                      <Sparkles size={11} className="text-blue-500" />
                                      <span>
                                        {score} / {maxMarks} pts
                                      </span>
                                    </>
                                  ) : (
                                    <span>0 / {maxMarks} pts</span>
                                  )}
                                </span>
                              </td>

                              {/* Faculty Remarks */}
                              <td className="px-4 py-3.5 text-xs text-slate-600 max-w-xs truncate">
                                {act.remarks || <span className="text-slate-400">—</span>}
                              </td>

                              {/* Actions (Update & Delete) */}
                              <td className="px-4 py-3.5 text-right whitespace-nowrap">
                                <div className="flex items-center justify-end gap-1.5">
                                  {/* Update Marks Button */}
                                  <button
                                    type="button"
                                    onClick={() => setReviewingTaskActivity(act)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold text-indigo-600 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 transition cursor-pointer"
                                    title="Review submission and update marks"
                                  >
                                    <Edit2 size={12} />
                                    <span>{isSubmitted ? "Review / Edit" : "Grade / Edit"}</span>
                                  </button>

                                  {/* Delete Submission / Reset Marks Button */}
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteTaskSubmission(act, selectedTask.criterion_id)}
                                    disabled={!isSubmitted && score === 0}
                                    className="p-1 rounded-lg text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                                    title="Delete student submission and reset marks to 0"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
              </Card>
            </div>
          )}
        </div>
      )}

      {/* =========================================================
          MODAL: REVIEW/EDIT TASK SUBMISSION (ReviewSubmissionModal)
      ========================================================= */}
      {reviewingTaskActivity && (
        <ReviewSubmissionModal
          open={Boolean(reviewingTaskActivity)}
          onClose={() => setReviewingTaskActivity(null)}
          activity={reviewingTaskActivity}
          criteria={
            activeCriteria.length > 0
              ? activeCriteria
              : [
                  {
                    id: selectedTask?.criterion_id || "task",
                    name: selectedTask?.criterion_name || "Task",
                    max_marks: selectedTask?.max_marks || 25,
                  },
                ]
          }
          criterionTasks={selectedTask ? { [selectedTask.criterion_id]: selectedTask } : {}}
          onSave={(updatedActivity) => {
            setTaskActivities((prev) =>
              prev.map((a) => (a.id === updatedActivity.id ? { ...a, ...updatedActivity } : a))
            );
            setActivities((prev) =>
              prev.map((a) => (a.id === updatedActivity.id ? { ...a, ...updatedActivity } : a))
            );
            toast.success("Student submission marks updated successfully!");
            setReviewingTaskActivity(null);
          }}
        />
      )}

      {/* =========================================================
          MODAL: EDIT STUDENT MARKS (REUSING StudentDetailsModal)
      ========================================================= */}
      {editingStudentActivity && (
        <StudentDetailsModal
          open={Boolean(editingStudentActivity)}
          onClose={() => setEditingStudentActivity(null)}
          activity={editingStudentActivity}
          criteria={activeCriteria}
          rubric={subjectRubric}
          onSave={(updatedActivity) => {
            setActivities((prev) =>
              prev.map((a) => (a.id === updatedActivity.id ? { ...a, ...updatedActivity } : a))
            );
            toast.success("Student assessment marks updated successfully!");
            setEditingStudentActivity(null);
          }}
        />
      )}

      {/* =========================================================
          MODAL: EDIT LECTURE DETAILS
      ========================================================= */}
      {editingLecture && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fade-in">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-800">
                Edit Lecture Session Details
              </h3>
              <button
                onClick={() => setEditingLecture(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveLectureDetails} className="space-y-4 pt-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Topic / Syllabus Agenda
                </label>
                <input
                  type="text"
                  value={editingLecture.topic || ""}
                  onChange={(e) =>
                    setEditingLecture((prev) => ({ ...prev, topic: e.target.value }))
                  }
                  required
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Session Status
                </label>
                <select
                  value={editingLecture.status || "Completed"}
                  onChange={(e) =>
                    setEditingLecture((prev) => ({ ...prev, status: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800 focus:bg-white focus:border-indigo-500 focus:outline-hidden cursor-pointer"
                >
                  <option value="Completed">Completed</option>
                  <option value="Running">Running</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => setEditingLecture(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  loading={savingLecture}
                  className="font-bold"
                >
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL: CONFIRM DELETE LECTURE
      ========================================================= */}
      {deletingLecture && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fade-in">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center gap-3 text-rose-600 mb-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 border border-rose-200">
                <AlertTriangle size={20} />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                Delete Lecture Archive?
              </h3>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to permanently delete the lecture{" "}
              <strong>"{deletingLecture.subject_name} - {deletingLecture.topic}"</strong>?
              This will remove all associated student marks and attendance logs recorded for this session.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-4 mt-4 border-t border-slate-100">
              <Button
                variant="secondary"
                size="md"
                onClick={() => setDeletingLecture(null)}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                size="md"
                onClick={handleConfirmDeleteLecture}
                className="font-bold"
              >
                Yes, Delete Lecture
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL: CONFIRM DELETE STUDENT ACTIVITY
      ========================================================= */}
      {deletingActivityId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-fade-in">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl border border-slate-200">
            <h4 className="text-sm font-bold text-slate-900 mb-2">
              Remove Student Record?
            </h4>
            <p className="text-xs text-slate-500 mb-4">
              Are you sure you want to delete this student's marks and participation record from this lecture?
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingActivityId(null)}
                className="rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleConfirmDeleteActivity(deletingActivityId)}
                className="rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-rose-700 transition cursor-pointer"
              >
                Delete Record
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default LectureHistory;
