import { useEffect, useState, useMemo } from "react";
import {
  Users,
  UserCheck,
  UserPlus,
  ClipboardCheck,
  ArrowRight,
  ArrowUpRight,
  Sparkles,
  BookOpen,
  MonitorPlay,
  Play,
  CheckCircle2,
  Check,
  Radio,
  Layers,
  Award,
  FileText,
  Search,
  ExternalLink,
  Sliders,
  Calendar,
  Eye,
  GraduationCap,
  QrCode,
  TrendingUp,
  CalendarCheck,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import api from "../../services/api";
import { getMySubjects } from "../../services/subjectService";
import { startLecture, getActiveLecture, getSubjectRubric } from "../../services/classroomService";
import { getFacultyAttendanceStudents } from "../../services/facultyService";
import { useAuth } from "../../contexts/AuthContext";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import RubricSettingsModal from "../../components/classroom/RubricSettingsModal";
import { getActiveCriteria } from "../../utils/rubricUtils";

function FacultyDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [students, setStudents] = useState([]);
  const [mySubjects, setMySubjects] = useState([]);
  const [activeLecture, setActiveLecture] = useState(null);
  const [selectedSubjectId, setSelectedSubjectId] = useState(null);
  const [lectureTopic, setLectureTopic] = useState("");
  const [division, setDivision] = useState("A");

  // Subject students state
  const [subjectStudents, setSubjectStudents] = useState([]);
  const [loadingSubjectStudents, setLoadingSubjectStudents] = useState(false);
  const [subjectStudentSearch, setSubjectStudentSearch] = useState("");
  const [rosterViewMode, setRosterViewMode] = useState("subject"); // "subject" | "all"

  const [loading, setLoading] = useState(true);
  const [startingLecture, setStartingLecture] = useState(false);
  const [rubricModalOpen, setRubricModalOpen] = useState(false);
  const [subjectRubric, setSubjectRubric] = useState(null);

  // Dynamic Semester Progression states
  const [academicState, setAcademicState] = useState(null);
  const [selectedSemesterFilter, setSelectedSemesterFilter] = useState("ACTIVE");

  const loadSubjectRubric = (subjId) => {
    if (!subjId) return;
    getSubjectRubric(subjId)
      .then((r) => setSubjectRubric(r))
      .catch(() => setSubjectRubric(null));
  };

  const semesterToYear = (sem) => {
    const num = parseInt(sem, 10);
    if (num === 1 || num === 2) return "FY";
    if (num === 3 || num === 4) return "SY";
    if (num === 5 || num === 6) return "TY";
    if (num === 7 || num === 8) return "LY";
    return "FY";
  };

  const loadSubjectStudents = async (subjectId) => {
    if (!subjectId) return;
    try {
      setLoadingSubjectStudents(true);
      const res = await getFacultyAttendanceStudents(subjectId);
      const list = res?.students || (Array.isArray(res) ? res : []);
      setSubjectStudents(list);
    } catch (err) {
      console.error("Failed to load subject students:", err);
      setSubjectStudents([]);
    } finally {
      setLoadingSubjectStudents(false);
    }
  };

  // -------------------------------------------------
  // Load dashboard data
  // -------------------------------------------------
  const loadDashboard = async () => {
    try {
      setLoading(true);

      const [studentsRes, subjectsRes, academicStateRes] = await Promise.allSettled([
        api.get("/faculty/students/"),
        getMySubjects(),
        api.get("/faculty/academic-state/"),
      ]);

      if (studentsRes.status === "fulfilled") {
        const sData = studentsRes.value.data;
        setStudents(Array.isArray(sData) ? sData : sData.results || []);
      }

      if (academicStateRes.status === "fulfilled" && academicStateRes.value?.data) {
        setAcademicState(academicStateRes.value.data);
      }

      if (subjectsRes.status === "fulfilled" && subjectsRes.value) {
        const subjs = Array.isArray(subjectsRes.value)
          ? subjectsRes.value
          : subjectsRes.value.results || [];
        setMySubjects(subjs);

        // Auto-select persistent active subject so faculty never has to select it again
        if (subjs.length > 0) {
          const savedSubId = localStorage.getItem("sms_faculty_active_subject_id");
          const found = savedSubId && subjs.find((s) => String(s.id) === String(savedSubId));
          const activeSub = found || subjs[0];
          setSelectedSubjectId(activeSub.id);
          setLectureTopic(`${activeSub.name} - Classroom Lecture`);
          localStorage.setItem("sms_faculty_active_subject_id", String(activeSub.id));
          loadSubjectStudents(activeSub.id);
          loadSubjectRubric(activeSub.id);
        }
      }

      // Check for active running lecture
      try {
        const active = await getActiveLecture();
        if (active && active.id) {
          setActiveLecture(active);
        } else {
          setActiveLecture(null);
        }
      } catch {
        setActiveLecture(null);
      }
    } catch (error) {
      console.error("FACULTY DASHBOARD ERROR:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleSelectSubject = (subject) => {
    setSelectedSubjectId(subject.id);
    setLectureTopic(`${subject.name} - Classroom Lecture`);
    localStorage.setItem("sms_faculty_active_subject_id", String(subject.id));
    loadSubjectStudents(subject.id);
    loadSubjectRubric(subject.id);
  };

  const currentActiveSemester = academicState?.current_semester || 1;
  const activeYearLevel = semesterToYear(currentActiveSemester);

  // Collect unique semesters present in mySubjects
  const uniqueSemesters = useMemo(() => {
    const s = new Set();
    mySubjects.forEach((sub) => {
      if (sub.semester) s.add(Number(sub.semester));
    });
    return Array.from(s).sort((a, b) => a - b);
  }, [mySubjects]);

  // Display subjects automatically filtered to the active semester
  const displayedSubjects = useMemo(() => {
    if (selectedSemesterFilter === "ALL") return mySubjects;
    if (selectedSemesterFilter === "ACTIVE") {
      const activeSubs = mySubjects.filter(
        (s) => Number(s.semester) === Number(currentActiveSemester)
      );
      return activeSubs.length > 0 ? activeSubs : mySubjects;
    }
    return mySubjects.filter(
      (s) => String(s.semester) === String(selectedSemesterFilter)
    );
  }, [mySubjects, selectedSemesterFilter, currentActiveSemester]);

  useEffect(() => {
    if (displayedSubjects.length > 0) {
      const exists = displayedSubjects.some((s) => s.id === selectedSubjectId);
      if (!exists) {
        handleSelectSubject(displayedSubjects[0]);
      }
    }
  }, [displayedSubjects, selectedSubjectId]);

  const filteredSubjectStudents = useMemo(() => {
    if (!subjectStudentSearch.trim()) return subjectStudents;
    const term = subjectStudentSearch.toLowerCase().trim();
    return subjectStudents.filter(
      (s) =>
        (s.name || "").toLowerCase().includes(term) ||
        (s.roll_no || "").toLowerCase().includes(term) ||
        (s.department || "").toLowerCase().includes(term)
    );
  }, [subjectStudents, subjectStudentSearch]);

  const filteredAllStudents = useMemo(() => {
    if (!subjectStudentSearch.trim()) return students;
    const term = subjectStudentSearch.toLowerCase().trim();
    return students.filter(
      (s) =>
        (s.name || "").toLowerCase().includes(term) ||
        (s.roll_no || "").toLowerCase().includes(term) ||
        (s.department || "").toLowerCase().includes(term) ||
        (s.email || "").toLowerCase().includes(term)
    );
  }, [students, subjectStudentSearch]);

  const handleDirectStartLecture = async () => {
    if (!selectedSubjectId) {
      toast.error("Please select an assigned subject first.");
      return;
    }

    const selectedSubject = mySubjects.find((s) => s.id === selectedSubjectId);
    if (!selectedSubject) {
      toast.error("Selected subject not found.");
      return;
    }

    try {
      setStartingLecture(true);

      const targetYear = selectedSubject.class_year || selectedSubject.year || semesterToYear(selectedSubject.semester);
      const targetDiv = selectedSubject.class_division || selectedSubject.division || division || "A";

      const payload = {
        subject: selectedSubject.id,
        faculty: selectedSubject.faculty || user?.faculty_profile?.id || user?.id || 1,
        topic: lectureTopic.trim() || `${selectedSubject.name} Lecture`,
        department: selectedSubject.department || "General",
        year: targetYear,
        division: targetDiv,
      };

      await startLecture(payload);
      toast.success(`Lecture started for ${selectedSubject.name}! Redirecting...`);

      // Directly redirect to the live classroom
      navigate("/faculty/classroom");
    } catch (err) {
      console.error("START LECTURE ERROR:", err);
      toast.error(
        err.response?.data?.message ||
          err.response?.data?.detail ||
          "Failed to start lecture. Please try again."
      );
    } finally {
      setStartingLecture(false);
    }
  };

  // -------------------------------------------------
  // Dashboard statistics
  // -------------------------------------------------
  const totalStudents = students.length;
  const averageAttendance =
    students.length > 0
      ? Math.round(
          students.reduce((total, s) => total + Number(s.attendance || 0), 0) / students.length
        )
      : 0;

  const stats = [
    { title: "My Assigned Students", value: totalStudents, icon: Users, color: "bg-blue-500" },
    { title: "Active Courses", value: mySubjects.length, icon: Layers, color: "bg-teal-500" },
    { title: "Avg. Attendance", value: `${averageAttendance}%`, icon: ClipboardCheck, color: "bg-emerald-500" },
    { title: "Active Students", value: totalStudents, icon: UserCheck, color: "bg-purple-500" },
  ];

  const quickActions = [
    {
      title: "Subject Reports",
      description: "Inspect student dossiers, low attendance alerts, and export roster for your assigned courses.",
      icon: FileText,
      color: "bg-indigo-50 text-indigo-600",
      onClick: () => navigate("/faculty/reports"),
    },
    {
      title: "Live Classroom",
      description: "Conduct interactive lecture, broadcast questions, and track student participation live.",
      icon: MonitorPlay,
      color: "bg-emerald-50 text-emerald-600",
      onClick: () => navigate("/faculty/classroom"),
    },
    {
      title: "Daily Diary Reviews",
      description: "Audit daily self-study logs and homework submissions for your assigned subjects.",
      icon: BookOpen,
      color: "bg-blue-50 text-blue-600",
      onClick: () => navigate("/faculty/daily-diary"),
    },
    {
      title: "Attendance Register",
      description: "Mark attendance via rolling QR code, manual entry, or audit session records.",
      icon: ClipboardCheck,
      badge: "Dynamic QR",
      gradient: "from-blue-600 to-indigo-600 text-white shadow-blue-500/25",
      color: "bg-blue-50 text-blue-600",
      onClick: () => navigate("/faculty/attendance"),
    },
    {
      title: "Student Directory",
      description: "Browse registered students, review dossiers, and inspect attendance breakdown.",
      icon: Users,
      badge: `${totalStudents} Enrolled`,
      gradient: "from-purple-600 to-indigo-600 text-white shadow-purple-500/25",
      color: "bg-purple-50 text-purple-600",
      onClick: () => navigate("/faculty/students"),
    },
    {
      title: "My Assigned Subjects",
      description: "View allocated syllabus courses, division assignments, and semester batches.",
      icon: Layers,
      badge: `${mySubjects.length} Courses`,
      gradient: "from-teal-600 to-cyan-600 text-white shadow-teal-500/25",
      color: "bg-teal-50 text-teal-600",
      onClick: () => navigate("/faculty/subjects"),
    },
  ];

  const selectedSubject = mySubjects.find((s) => s.id === selectedSubjectId);

  const currentDateString = useMemo(() => {
    const today = new Date();
    const dayName = today.toLocaleDateString("en-US", { weekday: "long" }).toUpperCase();
    const dayNum = today.getDate();
    const monthName = today.toLocaleDateString("en-US", { month: "long" }).toUpperCase();
    return `${dayName} · ${dayNum} ${monthName}`;
  }, []);

  return (
    <div className="space-y-7">
      {/* Modern Midnight Faculty Hero Banner Matching Specification Page 3 */}
      <section className="relative overflow-hidden rounded-3xl p-7 lg:p-9 text-white shadow-2xl bg-[#0d1224] border border-slate-800/80">
        <div className="relative z-10 space-y-7">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-widest text-slate-400 mb-2">
                {currentDateString}
              </p>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-white leading-tight">
                Welcome back, <br />
                <span className="text-white">{user?.username || user?.first_name || "akashpatil"}</span>
              </h1>
              <p className="mt-2.5 max-w-2xl text-xs sm:text-sm leading-relaxed text-slate-300 font-normal">
                Manage your assigned courses, run interactive live classroom scoring, audit student study diaries and track attendance.
              </p>
            </div>

            <div className="flex items-center gap-3 flex-wrap shrink-0">
              <button
                type="button"
                onClick={() => navigate("/faculty/classroom")}
                className="flex items-center gap-2 text-xs sm:text-sm font-extrabold bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl px-4 py-2.5 transition active:scale-95 cursor-pointer shadow-lg shadow-emerald-600/30"
              >
                <MonitorPlay size={16} />
                <span>Live Classroom</span>
              </button>
              <button
                type="button"
                onClick={() => navigate("/faculty/attendance")}
                className="flex items-center gap-2 text-xs sm:text-sm font-bold bg-white/10 hover:bg-white/15 border border-white/20 text-white rounded-xl px-4 py-2.5 transition active:scale-95 cursor-pointer shadow-sm"
              >
                <ClipboardCheck size={16} />
                <span>Attendance Register</span>
              </button>
            </div>
          </div>

          {/* Integrated Triple Metrics Box directly embedded in Hero Banner */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="rounded-2xl border border-slate-800 bg-[#121829]/90 p-4 shadow-inner">
              <div className="text-[11px] font-extrabold uppercase tracking-widest text-slate-400">
                MY SUBJECTS
              </div>
              <div className="mt-1 text-2xl sm:text-3xl font-black text-white">
                {mySubjects.length}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-[#121829]/90 p-4 shadow-inner">
              <div className="text-[11px] font-extrabold uppercase tracking-widest text-slate-400">
                TOTAL STUDENTS
              </div>
              <div className="mt-1 text-2xl sm:text-3xl font-black text-white">
                {totalStudents}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-[#121829]/90 p-4 shadow-inner">
              <div className="text-[11px] font-extrabold uppercase tracking-widest text-slate-400">
                AVG. ATTENDANCE
              </div>
              <div className="mt-1 text-2xl sm:text-3xl font-black text-emerald-400">
                {averageAttendance}%
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          LIVE CLASSROOM LAUNCHPAD (Shows ONLY assigned subjects!)
      ========================================================= */}
      <Card className="!p-6 sm:!p-8 overflow-hidden relative border-emerald-200/90 shadow-sm">
        {/* Active Session Running Alert Banner */}
        {activeLecture ? (
          <div className="rounded-2xl border border-emerald-300 bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <span className="relative flex h-3.5 w-3.5 shrink-0">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-3.5 w-3.5 rounded-full bg-emerald-600" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-extrabold text-emerald-950">
                    Live Classroom Session in Progress!
                  </h3>
                  <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white uppercase tracking-wider">
                    Live
                  </span>
                </div>
                <p className="text-xs text-emerald-800 mt-0.5">
                  Subject: <strong>{activeLecture.subject_name}</strong> • Topic: {activeLecture.topic || "Classroom Session"}
                </p>
              </div>
            </div>

            <Button
              variant="primary"
              size="md"
              icon={MonitorPlay}
              onClick={() => navigate("/faculty/classroom")}
              className="font-bold shadow-md shadow-emerald-600/20 self-start sm:self-auto shrink-0"
            >
              Resume Live Classroom
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 border border-emerald-200 mb-1">
                  <MonitorPlay size={13} />
                  <span>Faculty Course Allocation</span>
                </div>
                <h2 className="text-xl font-bold tracking-tight text-slate-800">
                  My Assigned Subjects
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select your assigned course to launch live lectures, conduct QR attendance sessions, or view enrolled student rosters.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  Active Academic Term: Semester {currentActiveSemester} ({activeYearLevel})
                </div>
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-slate-100 text-slate-700 self-start sm:self-auto">
                  {displayedSubjects.length} of {mySubjects.length} subject{mySubjects.length === 1 ? "" : "s"}
                </span>
              </div>
            </div>

            {/* Semester Filter Tabs / Pills */}
            {mySubjects.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap border-b border-slate-100 pb-3">
                <span className="text-xs font-bold text-slate-500 mr-1">Semester:</span>
                <button
                  type="button"
                  onClick={() => setSelectedSemesterFilter("ACTIVE")}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer ${
                    selectedSemesterFilter === "ACTIVE"
                      ? "bg-indigo-600 text-white shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  <Sparkles size={12} />
                  <span>Current Active Term (Sem {currentActiveSemester})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedSemesterFilter("ALL")}
                  className={`px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer ${
                    selectedSemesterFilter === "ALL"
                      ? "bg-indigo-600 text-white shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  All Semesters ({mySubjects.length})
                </button>

                {uniqueSemesters.map((semNum) => (
                  <button
                    key={semNum}
                    type="button"
                    onClick={() => setSelectedSemesterFilter(String(semNum))}
                    className={`px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer ${
                      selectedSemesterFilter === String(semNum)
                        ? "bg-indigo-600 text-white shadow-xs"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    Sem {semNum}
                  </button>
                ))}
              </div>
            )}

            {/* Subjects Selection Cards */}
            {loading ? (
              <div className="py-8 text-center text-slate-400">
                <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
                <p className="mt-2 text-xs font-medium">Loading your assigned subjects...</p>
              </div>
            ) : mySubjects.length === 0 ? (
              <div className="py-12 px-6 text-center rounded-3xl bg-gradient-to-b from-slate-50 to-emerald-50/20 border-2 border-dashed border-emerald-200">
                <div className="mx-auto h-14 w-14 rounded-2xl bg-emerald-100/80 text-emerald-800 flex items-center justify-center mb-3 shadow-inner">
                  <BookOpen size={28} />
                </div>
                <h4 className="text-base font-bold text-slate-800">
                  Welcome! Teaching Allocations Pending
                </h4>
                <p className="mt-1.5 text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                  Your faculty profile is verified and active! Your subjects, semester, division, and
                  class are currently being assigned by the Administrator. Once allocated by the
                  admin, your assigned subjects and enrolled students will automatically appear here.
                </p>
                <div className="mt-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-semibold">
                  <Sparkles size={12} />
                  <span>Your active dashboard strictly filters your assigned subjects & students</span>
                </div>
              </div>
            ) : displayedSubjects.length === 0 ? (
              <div className="py-8 text-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-xs text-slate-500">
                No subjects assigned for Semester {selectedSemesterFilter}. Switch to "All Semesters" or "Current Active Term".
              </div>
            ) : (
              <div className="space-y-5">
                {/* Subject Cards Grid */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {displayedSubjects.map((subject) => {
                    const isSelected = selectedSubjectId === subject.id;
                    const semYear = semesterToYear(subject.semester);

                    return (
                      <div
                        key={subject.id}
                        onClick={() => handleSelectSubject(subject)}
                        className={`group relative flex flex-col justify-between rounded-2xl p-4.5 border transition cursor-pointer select-none ${
                          isSelected
                            ? "border-2 border-blue-500 bg-blue-50/25 shadow-md ring-2 ring-blue-500/20"
                            : "border-slate-200/90 bg-white hover:border-blue-300 hover:bg-slate-50/60 shadow-xs"
                        }`}
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-xs font-extrabold px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200">
                              {subject.code || "SUB"}
                            </span>

                            <div
                              className={`flex h-6 w-6 items-center justify-center rounded-full transition-all duration-150 ${
                                isSelected
                                  ? "bg-blue-600 text-white shadow-xs ring-2 ring-blue-500/25 scale-100"
                                  : "border-2 border-slate-300 bg-white group-hover:border-slate-400 scale-95"
                              }`}
                            >
                              {isSelected && <Check size={13} className="stroke-[3]" />}
                            </div>
                          </div>

                          <div>
                            <h4 className="text-base font-bold text-slate-900 group-hover:text-blue-700 transition line-clamp-1">
                              {subject.name}
                            </h4>
                            <p className="text-xs text-slate-500 mt-0.5 font-medium">
                              {subject.class_name ? subject.class_name : subject.department || "General"}
                              {subject.class_year ? ` • Year ${subject.class_year}` : ""}
                              {subject.class_division ? ` • Div ${subject.class_division}` : ""}
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                          <span className="flex items-center gap-1">
                            <Layers size={13} className="text-slate-400" />
                            <span>Sem {subject.semester} • {semYear}</span>
                          </span>
                          <span className="font-bold text-blue-700 bg-blue-50/70 px-2 py-0.5 rounded-md border border-blue-100">
                            {subject.credits || 0} Credits
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Selected Subject Configuration & Direct Operations */}
                {selectedSubject && (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5 space-y-4 animate-fade-in shadow-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 pb-3">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-blue-700 border border-blue-200">
                            Active Subject
                          </span>
                          <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                            Saved to Account
                          </span>
                        </div>
                        <h4 className="text-lg font-black text-slate-900">
                          {selectedSubject.code} — {selectedSubject.name}
                        </h4>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Department: {selectedSubject.department} • Academic Year: {semesterToYear(selectedSubject.semester)} • {selectedSubject.credits || 0} Credits
                        </p>
                      </div>

                      {/* Quick Direct Actions for this active subject */}
                      <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                        <button
                          type="button"
                          onClick={() => navigate(`/faculty/attendance?launchQr=1&subject=${selectedSubject.id}`)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition shadow-sm cursor-pointer"
                          title="Generate instant dynamic QR attendance session for this subject"
                        >
                          <QrCode size={14} className="text-white" />
                          <span>Launch QR Attendance</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate("/faculty/attendance")}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-slate-700 border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition shadow-2xs cursor-pointer"
                        >
                          <ClipboardCheck size={14} className="text-emerald-600" />
                          <span>Attendance</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/faculty/attendance?tab=analysis&subject=${selectedSubject.id}`)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-3.5 py-2 text-xs font-bold transition shadow-2xs border border-indigo-200 cursor-pointer"
                          title="View detailed subject attendance and overall student percentage analytics"
                        >
                          <CalendarCheck size={14} className="text-indigo-600" />
                          <span>Attendance Analysis</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/faculty/reports?subject=${selectedSubject.id}`)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-slate-700 border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition shadow-2xs cursor-pointer"
                        >
                          <FileText size={14} className="text-indigo-600" />
                          <span>Reports</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/faculty/daily-diary?subject=${encodeURIComponent(selectedSubject.name)}`)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-slate-700 border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition shadow-2xs cursor-pointer"
                        >
                          <BookOpen size={14} className="text-blue-600" />
                          <span>Diaries</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setRubricModalOpen(true)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-900 px-3.5 py-2 text-xs font-bold transition shadow-2xs cursor-pointer"
                          title="Configure evaluation criteria, marks distribution, and grading components for this subject"
                        >
                          <Sliders size={14} />
                          <span>Evaluation Setup</span>
                        </button>
                      </div>
                    </div>

                    {/* Configured Assessment Criteria Badges / Progress representation */}
                    <div className="rounded-xl bg-white p-3.5 border border-slate-200/90 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div className="space-y-1.5 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                            Active Evaluation Components ({getActiveCriteria(subjectRubric).reduce((acc, c) => acc + (Number(c.max_marks) || 0), 0)} / 100 pts configured):
                          </span>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          {getActiveCriteria(subjectRubric).map((c, i) => (
                            <span
                              key={c.id || i}
                              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold border ${
                                (c.id === 'attendance' || (c.name || '').toLowerCase().includes('attend'))
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : (c.id === 'coding' || (c.name || '').toLowerCase().includes('cod'))
                                  ? 'bg-blue-50 text-blue-800 border-blue-200'
                                  : 'bg-purple-50 text-purple-800 border-purple-200'
                              }`}
                            >
                              <span>{c.name}:</span>
                              <strong>{c.max_marks} pts</strong>
                            </span>
                          ))}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setRubricModalOpen(true)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:underline cursor-pointer shrink-0"
                      >
                        <Sliders size={13} />
                        <span>Configure criteria & marks →</span>
                      </button>
                    </div>

                    {/* Instant Lecture Starter */}
                    <div className="rounded-xl bg-white p-4 border border-slate-200/90 flex flex-col md:flex-row md:items-end gap-3.5">
                      <div className="flex-1">
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                          Lecture Topic / Discussion Agenda
                        </label>
                        <input
                          type="text"
                          value={lectureTopic}
                          onChange={(e) => setLectureTopic(e.target.value)}
                          placeholder="e.g. Unit 3: Dynamic Programming and Memoization"
                          className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-xs font-medium text-slate-800 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-600 block">
                          Division
                        </label>
                        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 gap-1">
                          {["A", "B", "C", "D"].map((div) => (
                            <button
                              key={div}
                              type="button"
                              onClick={() => setDivision(div)}
                              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer flex items-center gap-1 ${
                                division === div
                                  ? "bg-indigo-600 text-white shadow-xs"
                                  : "text-slate-600 hover:bg-slate-200/70"
                              }`}
                            >
                              {division === div && <Check size={11} className="stroke-[3]" />}
                              <span>Div {div}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <Button
                        variant="primary"
                        size="md"
                        icon={Play}
                        iconPosition="left"
                        loading={startingLecture}
                        onClick={handleDirectStartLecture}
                        className="font-bold shadow-md shadow-emerald-700/20 py-2.5 px-5 whitespace-nowrap self-stretch md:self-auto bg-emerald-600 hover:bg-emerald-500 text-white"
                      >
                        Start Live Lecture
                      </Button>
                    </div>

                    {/* =========================================================
                        STUDENT DIRECTORY & COURSE ROSTER
                    ========================================================= */}
                    <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs space-y-3.5">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-3">
                        <div>
                          <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                            <Users size={16} className="text-emerald-600" />
                            <span>Student Directory & Course Rosters</span>
                            <span className="rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[11px] font-bold">
                              {rosterViewMode === "subject" ? `${subjectStudents.length} in ${selectedSubject.name}` : `${students.length} Total Assigned`}
                            </span>
                          </h4>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Track subject-specific attendance and overall campus-wide attendance percentage for all assigned students.
                          </p>
                        </div>

                        {/* Roster Mode Switcher & Search Bar */}
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
                            <button
                              type="button"
                              onClick={() => setRosterViewMode("subject")}
                              className={`px-2.5 py-1 text-xs font-bold rounded-lg transition cursor-pointer ${
                                rosterViewMode === "subject"
                                  ? "bg-emerald-600 text-white shadow-xs"
                                  : "text-slate-600 hover:bg-slate-200/70"
                              }`}
                            >
                              Active Subject ({subjectStudents.length})
                            </button>
                            <button
                              type="button"
                              onClick={() => setRosterViewMode("all")}
                              className={`px-2.5 py-1 text-xs font-bold rounded-lg transition cursor-pointer ${
                                rosterViewMode === "all"
                                  ? "bg-emerald-600 text-white shadow-xs"
                                  : "text-slate-600 hover:bg-slate-200/70"
                              }`}
                            >
                              All Assigned ({students.length})
                            </button>
                          </div>

                          <div className="relative w-full sm:w-56">
                            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                              type="text"
                              placeholder="Search students..."
                              value={subjectStudentSearch}
                              onChange={(e) => setSubjectStudentSearch(e.target.value)}
                              className="w-full pl-8.5 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50 placeholder-slate-400 focus:bg-white focus:border-emerald-600 focus:outline-hidden"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Students Table */}
                      {(rosterViewMode === "subject" ? loadingSubjectStudents : loading) ? (
                        <div className="py-8 text-center text-slate-400 text-xs">
                          <div className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent mb-1.5" />
                          <span>Loading student roster...</span>
                        </div>
                      ) : (rosterViewMode === "subject" ? filteredSubjectStudents : filteredAllStudents).length === 0 ? (
                        <div className="py-8 text-center rounded-xl bg-slate-50 border border-slate-100">
                          <Users size={32} className="mx-auto text-slate-300 mb-1" />
                          <p className="text-xs font-bold text-slate-600">
                            {rosterViewMode === "subject" && subjectStudents.length === 0
                              ? "No students enrolled in this subject's class yet."
                              : "No students match your search filter."}
                          </p>
                        </div>
                      ) : (
                        <div className="overflow-x-auto rounded-xl border border-slate-100">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50/90 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                              <tr>
                                <th className="px-4 py-2.5">Roll No</th>
                                <th className="px-4 py-2.5">Student Name</th>
                                <th className="px-4 py-2.5">Department</th>
                                <th className="px-4 py-2.5">Class / Div</th>
                                <th className="px-4 py-2.5 text-center">Subject Att.</th>
                                <th className="px-4 py-2.5 text-center">Overall Att.</th>
                                <th className="px-4 py-2.5 text-center">Compliance</th>
                                <th className="px-4 py-2.5 text-right">Action</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 bg-white">
                              {(rosterViewMode === "subject" ? filteredSubjectStudents : filteredAllStudents).slice(0, 8).map((stu) => {
                                const subAtt = stu.subject_attendance != null
                                  ? stu.subject_attendance
                                  : (stu.subjects_breakdown?.[0]?.percentage != null ? stu.subjects_breakdown[0].percentage : null);
                                const ovAtt = stu.overall_attendance != null
                                  ? stu.overall_attendance
                                  : (stu.attendance != null ? stu.attendance : null);
                                const isEligible = (subAtt != null ? subAtt : (ovAtt != null ? ovAtt : 0)) >= 75;

                                return (
                                  <tr key={stu.student || stu.id} className="hover:bg-slate-50/70 transition">
                                    <td className="px-4 py-2.5 whitespace-nowrap">
                                      <span className="font-mono text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                                        {stu.roll_no || "—"}
                                      </span>
                                    </td>
                                    <td className="px-4 py-2.5 whitespace-nowrap">
                                      <p className="font-bold text-slate-800">{stu.name || "Student"}</p>
                                      <p className="text-[10px] text-slate-400">{stu.email || stu.department || "General"}</p>
                                    </td>
                                    <td className="px-4 py-2.5 whitespace-nowrap text-slate-600">
                                      {stu.department || "—"}
                                    </td>
                                    <td className="px-4 py-2.5 whitespace-nowrap text-slate-600">
                                      {stu.class_name || (stu.year ? `${stu.year} Div ${stu.division || "A"}` : "—")}
                                    </td>
                                    <td className="px-4 py-2.5 text-center whitespace-nowrap">
                                      <span className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-bold border ${
                                        subAtt != null && subAtt >= 75
                                          ? "bg-emerald-50 text-emerald-700 border-emerald-100"
                                          : subAtt != null && subAtt >= 60
                                          ? "bg-amber-50 text-amber-700 border-amber-100"
                                          : "bg-rose-50 text-rose-700 border-rose-100"
                                      }`}>
                                        {subAtt != null ? `${subAtt}%` : "—"}
                                      </span>
                                    </td>
                                    <td className="px-4 py-2.5 text-center whitespace-nowrap">
                                      <span className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-bold border ${
                                        ovAtt != null && ovAtt >= 75
                                          ? "bg-blue-50 text-blue-700 border-blue-100"
                                          : ovAtt != null && ovAtt >= 60
                                          ? "bg-amber-50 text-amber-700 border-amber-100"
                                          : "bg-rose-50 text-rose-700 border-rose-100"
                                      }`}>
                                        {ovAtt != null ? `${ovAtt}%` : "—"}
                                      </span>
                                    </td>
                                    <td className="px-4 py-2.5 text-center whitespace-nowrap">
                                      {isEligible ? (
                                        <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                                          ≥75% Eligible
                                        </span>
                                      ) : (
                                        <span className="inline-flex rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 border border-rose-200">
                                          &lt;75% At Risk
                                        </span>
                                      )}
                                    </td>
                                    <td className="px-4 py-2.5 text-right whitespace-nowrap">
                                      <button
                                        type="button"
                                        onClick={() => navigate(`/faculty/student-report/${stu.student || stu.id}`)}
                                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 hover:text-emerald-700 transition cursor-pointer shadow-2xs"
                                      >
                                        <Eye size={12} />
                                        <span>Dossier</span>
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                          <div className="p-2.5 px-4 text-center border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                            <span className="text-[11px] text-slate-500 font-medium">
                              Showing up to 8 of {(rosterViewMode === "subject" ? filteredSubjectStudents : filteredAllStudents).length} students.
                            </span>
                            <div className="flex items-center justify-center gap-3 text-xs">
                              <button
                                type="button"
                                onClick={() => navigate("/faculty/students")}
                                className="font-bold text-indigo-600 hover:underline cursor-pointer"
                              >
                                View Student Directory →
                              </button>
                              <span className="text-slate-300">•</span>
                              <button
                                type="button"
                                onClick={() => navigate(`/faculty/attendance?tab=analysis&subject=${selectedSubject.id}`)}
                                className="font-bold text-emerald-700 hover:underline cursor-pointer"
                              >
                                Full Attendance Analysis →
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Overview Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card
              key={stat.title}
              className="metric-card !p-4 sm:!p-5 group cursor-pointer relative overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-md border-slate-200/90 hover:border-slate-300"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 truncate">
                    {stat.title}
                  </p>
                  <h2 className="mt-1.5 sm:mt-2.5 text-2xl sm:text-3xl font-black tracking-tight text-slate-800 group-hover:text-emerald-700 transition-colors">
                    {loading ? "—" : stat.value}
                  </h2>
                </div>
                <div
                  className={`flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-2xl ${stat.color} text-white shadow-md transition-all duration-300 group-hover:scale-110 group-hover:rotate-3 shrink-0 ring-4 ring-slate-50`}
                >
                  <Icon size={20} className="sm:w-[22px] sm:h-[22px]" />
                </div>
              </div>

              <div className="mt-3 sm:mt-4 flex items-center justify-between border-t border-slate-100 pt-2.5 sm:pt-3">
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] sm:text-[11px] font-bold text-emerald-700 border border-emerald-200">
                  <TrendingUp size={11} />
                  <span>Active Session</span>
                </span>
                <span className="text-[10px] sm:text-xs text-slate-400 font-medium truncate">
                  Real-time sync
                </span>
              </div>
            </Card>
          );
        })}
      </div>



      {/* Quick Actions Shortcuts */}
      <div>
        <div className="section-header-row mb-4">
          <div>
            <p className="section-eyebrow">Shortcuts</p>
            <h2 className="mt-1 text-lg font-bold text-slate-800">Quick actions</h2>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <div
                key={action.title}
                onClick={action.onClick}
                className="group relative flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs hover:shadow-xl hover:border-emerald-300 hover:-translate-y-1.5 transition-all duration-300 cursor-pointer overflow-hidden"
              >
                {/* Ambient hover glow */}
                <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-slate-100/80 blur-2xl group-hover:scale-150 transition-transform duration-500" />

                <div>
                  <div className="flex items-start justify-between mb-3.5">
                    <div className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr ${action.gradient || "from-emerald-600 to-teal-600 text-white shadow-emerald-500/25"} shadow-md transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3`}>
                      <Icon size={22} />
                    </div>
                    {action.badge && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-extrabold text-slate-600 group-hover:bg-emerald-50 group-hover:text-emerald-700 transition">
                        {action.badge}
                      </span>
                    )}
                  </div>

                  <h3 className="text-base font-bold text-slate-800 group-hover:text-emerald-600 transition">
                    {action.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    {action.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-emerald-600">
                  <span>Access Module</span>
                  <ArrowUpRight size={14} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Rubric Settings Modal */}
      <RubricSettingsModal
        open={rubricModalOpen}
        onClose={() => setRubricModalOpen(false)}
        subjectId={selectedSubject?.id}
        subjectName={selectedSubject?.name || "Subject"}
        currentRubric={subjectRubric}
        onRubricSaved={(newRubric) => {
          setSubjectRubric(newRubric);
        }}
      />
    </div>
  );
}

export default FacultyDashboard;
