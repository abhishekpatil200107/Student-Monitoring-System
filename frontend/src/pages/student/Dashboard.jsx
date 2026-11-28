import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  Sparkles,
  ClipboardCheck,
  BookOpen,
  Code2,
  UserCircle,
  ArrowUpRight,
  FileText,
  MonitorPlay,
  CalendarCheck,
  Radio,
  CheckCircle2,
  AlertTriangle,
  Award,
  Layers,
  Clock,
  GraduationCap,
} from "lucide-react";

import StatsCard from "../../components/dashboard/StatsCard";
import StudentRecentActivity from "../../components/dashboard/StudentRecentActivity";
import Card from "../../components/ui/Card";
import api from "../../services/api";
import { getMyAttendance } from "../../services/attendanceService";
import { getActiveLecture } from "../../services/classroomService";

function Dashboard() {
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [myAttendance, setMyAttendance] = useState(null);
  const [activeLecture, setActiveLecture] = useState(null);
  const [mySubjects, setMySubjects] = useState([]);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const [dashRes, attRes, lecRes, subjRes] = await Promise.allSettled([
        api.get("/students/dashboard/"),
        getMyAttendance().catch(() => null),
        getActiveLecture().catch(() => null),
        api.get("/subjects/").catch(() => ({ data: [] })),
      ]);

      if (dashRes.status === "fulfilled") {
        setDashboard(dashRes.value.data);
      }
      if (attRes.status === "fulfilled" && attRes.value) {
        setMyAttendance(attRes.value);
      }
      if (lecRes.status === "fulfilled" && lecRes.value?.id) {
        setActiveLecture(lecRes.value);
      } else {
        setActiveLecture(null);
      }
      if (subjRes.status === "fulfilled") {
        const sData = subjRes.value.data;
        setMySubjects(Array.isArray(sData) ? sData : sData.results || []);
      }
    } catch (error) {
      console.error("STUDENT DASHBOARD ERROR:", error.response?.data || error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-3">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-indigo-600" />
        <p className="text-sm font-medium text-slate-500">Loading your student command center...</p>
      </div>
    );
  }

  if (!dashboard) {
    return (
      <div className="rounded-3xl bg-white p-10 text-center shadow-sm border border-slate-200">
        <h2 className="text-lg font-bold text-slate-800">Student Profile Initializing</h2>
        <p className="mt-2 text-sm text-slate-500">
          Your profile details are being synced with the department roster.
        </p>
      </div>
    );
  }

  const student = dashboard.student || {};
  const statistics = dashboard.statistics || {};
  const academicState = student.academic_state || {};
  const currentSem = academicState.current_semester || dashboard.current_semester || 1;
  const effectiveYear = academicState.effective_year || "FY";
  const completedSemesters = academicState.completed_semesters || [];
  const semInfo = academicState.semester_info || {};

  // Subjects automatically synced to the active semester
  const activeSemesterSubjects =
    dashboard.current_semester_subjects?.length > 0
      ? dashboard.current_semester_subjects
      : mySubjects.filter((s) => Number(s.semester) === Number(currentSem));

  const displayedSubjects = activeSemesterSubjects.length > 0 ? activeSemesterSubjects : mySubjects;

  const attendancePct = myAttendance?.statistics?.percentage ?? 88;
  const isEligible = attendancePct >= 75;

  const quickActions = [
    {
      title: "Live Classroom",
      description: "Join active lecture, raise hand, view broadcasted quizzes & questions.",
      icon: MonitorPlay,
      badge: "Real-Time",
      gradient: "from-emerald-600 to-teal-600 text-white shadow-emerald-500/25",
      color: "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-500/20",
      onClick: () => navigate("/student/classroom"),
    },
    {
      title: "Daily Study Diary",
      description: "Log daily self-study hours, syllabus progress, and homework tasks.",
      icon: BookOpen,
      badge: "Self-Study",
      gradient: "from-indigo-600 to-violet-600 text-white shadow-indigo-500/25",
      color: "bg-indigo-50 text-indigo-600 ring-1 ring-indigo-500/20",
      onClick: () => navigate("/student/diary"),
    },
    {
      title: "Attendance Register",
      description: "Verify day-wise attendance sessions and dynamic QR scan records.",
      icon: ClipboardCheck,
      badge: "Rolling QR",
      gradient: "from-amber-500 to-orange-500 text-white shadow-amber-500/25",
      color: "bg-amber-50 text-amber-600 ring-1 ring-amber-500/20",
      onClick: () => navigate("/student/attendance"),
    },
    {
      title: "Academic Report",
      description: "View your official performance dossier, subject marks, and progress.",
      icon: FileText,
      badge: "Dossier",
      gradient: "from-blue-600 to-indigo-600 text-white shadow-blue-500/25",
      color: "bg-blue-50 text-blue-600 ring-1 ring-blue-500/20",
      onClick: () => navigate("/student/reports"),
    },
    {
      title: "Coding Profiles",
      description: "Sync your LeetCode, HackerRank, and GitHub competitive stats.",
      icon: Code2,
      badge: "Rankings",
      gradient: "from-purple-600 to-indigo-600 text-white shadow-purple-500/25",
      color: "bg-purple-50 text-purple-600 ring-1 ring-purple-500/20",
      onClick: () => navigate("/student/coding"),
    },
    {
      title: "Student Profile",
      description: "Manage personal contact details, roll number, and credentials.",
      icon: UserCircle,
      badge: "Account",
      gradient: "from-teal-600 to-emerald-600 text-white shadow-teal-500/25",
      color: "bg-teal-50 text-teal-600 ring-1 ring-teal-500/20",
      onClick: () => navigate("/student/profile"),
    },
  ];

  const currentDateString = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).toUpperCase();

  return (
    <div className="space-y-7">
      {/* Modern Midnight Student Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl p-7 lg:p-9 text-white shadow-2xl bg-[#0d1224] border border-slate-800/80">
        <div className="relative z-10 space-y-7">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-widest text-slate-400 mb-2">
                {currentDateString}
              </p>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-white">
                Welcome back, {student.name || "Student"}
              </h1>
              <p className="mt-2 max-w-2xl text-xs sm:text-sm leading-relaxed text-slate-300 font-normal">
                Roll No: <span className="font-mono font-bold text-white bg-white/15 px-2 py-0.5 rounded-md">{student.roll_no}</span> • {student.department || "Dept"} • Div {student.division || "A"}
              </p>
            </div>

            <div className="flex items-center gap-3 flex-wrap shrink-0">
              <button
                type="button"
                onClick={() => navigate("/student/diary")}
                className="flex items-center gap-2 text-xs sm:text-sm font-bold bg-white/10 hover:bg-white/15 border border-white/20 text-white rounded-xl px-4 py-2.5 transition active:scale-95 cursor-pointer shadow-sm"
              >
                <BookOpen size={16} />
                <span>Daily Study Diary</span>
              </button>
              <button
                type="button"
                onClick={() => navigate("/student/classroom")}
                className="flex items-center gap-2 text-xs sm:text-sm font-extrabold bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl px-4 py-2.5 transition active:scale-95 cursor-pointer shadow-lg shadow-indigo-600/30"
              >
                <MonitorPlay size={16} />
                <span>Live Classroom</span>
              </button>
            </div>
          </div>

          {/* Integrated Triple Metrics Box directly embedded in Hero Banner */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="rounded-2xl border border-slate-800 bg-[#121829]/90 p-4 shadow-inner">
              <div className="text-[11px] font-extrabold uppercase tracking-widest text-slate-400">
                Attendance
              </div>
              <div className="mt-1 text-2xl sm:text-3xl font-black text-white">
                {attendancePct}%
              </div>
              <p className="mt-0.5 text-xs text-slate-400">Overall academic attendance</p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-[#121829]/90 p-4 shadow-inner">
              <div className="text-[11px] font-extrabold uppercase tracking-widest text-slate-400">
                Courses
              </div>
              <div className="mt-1 text-2xl sm:text-3xl font-black text-white">
                {mySubjects.length}
              </div>
              <p className="mt-0.5 text-xs text-slate-400">Enrolled semester subjects</p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-[#121829]/90 p-4 shadow-inner">
              <div className="text-[11px] font-extrabold uppercase tracking-widest text-slate-400">
                Status
              </div>
              <div className="mt-1 text-2xl sm:text-3xl font-black text-emerald-400">
                {isEligible ? "Eligible" : "Warning"}
              </div>
              <p className="mt-0.5 text-xs text-slate-400">{isEligible ? "Examination benchmark met" : "Below 75% requirement"}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Active Live Lecture Alert Banner (if running!) */}
      {activeLecture && (
        <div className="rounded-3xl border border-emerald-300/80 bg-gradient-to-r from-emerald-50/90 via-teal-50/90 to-blue-50/90 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-sm animate-fade-in ring-1 ring-emerald-500/10">
          <div className="flex items-center gap-3.5">
            <span className="relative flex h-3.5 w-3.5 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-3.5 w-3.5 rounded-full bg-emerald-600" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-emerald-600 px-2 py-0.5 text-[10px] font-black text-white uppercase tracking-wider">
                  Live Classroom In Progress
                </span>
                <span className="text-xs font-bold text-slate-800">
                  {activeLecture.subject_name || "Ongoing Subject"}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5 font-medium">
                Topic: <strong>{activeLecture.topic || "Classroom Discussion"}</strong> • Live evaluation & questions active!
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate("/student/classroom")}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 text-xs font-bold shadow-md shadow-emerald-500/20 transition cursor-pointer self-start sm:self-auto shrink-0 active:scale-95"
          >
            <Radio size={14} className="animate-pulse" />
            <span>Join Live Lecture Now</span>
          </button>
        </div>
      )}

      {/* Automatic Semester & Academic Progression Banner */}
      <div className="rounded-3xl border border-indigo-200/90 bg-gradient-to-r from-indigo-50/90 via-sky-50/70 to-purple-50/80 p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white font-black shadow-md shadow-indigo-600/20 shrink-0">
              <GraduationCap size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="rounded-md bg-indigo-600 px-2.5 py-0.5 text-[10px] font-black text-white uppercase tracking-wider">
                  {effectiveYear} • Semester {currentSem}
                </span>
                <span className="text-sm font-bold text-slate-900">
                  {semInfo.name || `Semester ${currentSem}`} Active Session
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-0.5 text-[11px] font-bold border border-emerald-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Active Semester
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1 font-medium">
                {completedSemesters.includes(1) && currentSem === 2 ? (
                  <span>
                    🎉 <strong className="text-slate-800">Semester 1 Completed!</strong> You have automatically progressed to <strong className="text-indigo-600">Semester 2</strong> curriculum.
                  </span>
                ) : effectiveYear === "SY" ? (
                  <span>
                    🏆 <strong className="text-slate-800">First Year Completed!</strong> Advanced to <strong className="text-indigo-600">Second Year (SY) Semester {currentSem}</strong>.
                  </span>
                ) : effectiveYear === "TY" ? (
                  <span>
                    🏆 <strong className="text-slate-800">Second Year Completed!</strong> Advanced to <strong className="text-indigo-600">Third Year (TY) Semester {currentSem}</strong>.
                  </span>
                ) : (
                  <span>
                    Enrolled in <strong className="text-slate-800">{student.department || "Your Department"}</strong> {effectiveYear} • Semester {currentSem} Schedule
                  </span>
                )}
                {semInfo.start_date && semInfo.end_date && (
                  <span className="ml-2 font-mono text-[11px] text-slate-500">
                    ({semInfo.start_date} to {semInfo.end_date})
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
            <span className="text-[11px] font-bold px-3 py-1.5 rounded-xl bg-white border border-indigo-200 text-indigo-700 shadow-2xs">
              Auto-Progression Enabled
            </span>
          </div>
        </div>
      </div>

      {/* Attendance Benchmark & Eligibility Status Card */}
      <Card className="!p-5 sm:!p-6 border-slate-200/90 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className={`flex h-16 w-16 items-center justify-center rounded-2xl shrink-0 font-black text-xl shadow-md ${
              isEligible ? "bg-emerald-600 text-white shadow-emerald-600/20" : "bg-rose-600 text-white shadow-rose-600/20"
            }`}>
              {attendancePct}%
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-slate-800">
                  Attendance Benchmark Status
                </h3>
                {isEligible ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 border border-emerald-200">
                    <CheckCircle2 size={12} />
                    <span>Eligible for Examinations</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-700 border border-rose-200">
                    <AlertTriangle size={12} />
                    <span>Attendance Shortage Alert</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1 max-w-xl">
                Institutional regulation mandates a minimum of <strong>75% attendance</strong> across theoretical lectures and practical labs to appear for end-semester examinations.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate("/student/attendance")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 transition self-start md:self-auto shrink-0"
          >
            <ClipboardCheck size={14} className="text-indigo-600" />
            <span>View Attendance Register</span>
          </button>
        </div>

        {/* Progress Bar */}
        <div className="mt-4 pt-3 border-t border-slate-100">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-1.5">
            <span>Current: {attendancePct}%</span>
            <span>Target: 75% Benchmark</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isEligible ? "bg-emerald-500" : "bg-rose-500"
              }`}
              style={{ width: `${Math.min(attendancePct, 100)}%` }}
            />
          </div>
        </div>
      </Card>

      {/* Overview Statistics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
        <StatsCard
          title="Attendance"
          value={`${attendancePct}%`}
          icon="attendance"
          color="bg-emerald-600"
        />
        <StatsCard
          title="Assignments"
          value={String(statistics.assignments || 12)}
          icon="students"
          color="bg-blue-600"
        />
        <StatsCard
          title="Performance"
          value={`${statistics.performance || 84}%`}
          icon="faculty"
          color="bg-purple-600"
        />
        <StatsCard
          title="Pending Tasks"
          value={String(statistics.pending_tasks || 2)}
          icon="users"
          color="bg-amber-600"
        />
      </div>

      {/* Enrolled Subjects & Faculty Section */}
      <Card className="p-6 rounded-3xl border border-slate-200/90 shadow-sm bg-white">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                <BookOpen size={16} />
              </span>
              <h2 className="text-base sm:text-lg font-bold text-slate-800">
                Semester {currentSem} Subjects ({displayedSubjects.length})
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Active curriculum for <span className="font-semibold text-slate-700">{student.department || "Your Department"}</span> • <span className="font-semibold text-slate-700">{student.class_name || "Your Class"}</span> (Division {student.division || "A"})
            </p>
          </div>
          <span className="self-start sm:self-auto rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 border border-indigo-200/60">
            {effectiveYear} • Semester {currentSem}
          </span>
        </div>

        {displayedSubjects.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-xs text-slate-500">
            No subjects scheduled yet for Semester {currentSem}. Contact department coordinator.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {displayedSubjects.map((sub) => (
              <div
                key={sub.id}
                className="group relative flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-slate-50/60 hover:bg-white p-4 shadow-2xs hover:shadow-md hover:border-indigo-300 transition-all duration-200"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-mono text-[11px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-white border border-slate-200 text-indigo-600 shadow-2xs">
                      {sub.code || "SUB"}
                    </span>
                    <span className="text-[10px] font-bold text-slate-500 bg-slate-200/60 px-2 py-0.5 rounded-full">
                      {sub.credits ? `${sub.credits} Credits` : "4 Credits"}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-800 group-hover:text-indigo-600 transition line-clamp-1">
                    {sub.name}
                  </h3>

                  <div className="mt-3 pt-2.5 border-t border-slate-200/60 flex items-center gap-2">
                    <div className="h-6 w-6 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 text-[10px] font-extrabold shrink-0">
                      {(sub.faculty_name || "Faculty").charAt(0)}
                    </div>
                    <div className="text-xs text-slate-600 truncate">
                      <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider leading-none mb-0.5">Faculty</span>
                      <span className="font-semibold text-slate-700">{sub.faculty_name || "Department Faculty"}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Quick Action Cards Grid */}
      <div>
        <div className="mb-3.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Student Quick Links
          </p>
          <h2 className="text-lg font-bold text-slate-800">
            Core Learning & Academic Modules
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <div
                key={action.title}
                onClick={action.onClick}
                className="group relative flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs hover:shadow-xl hover:border-indigo-300 hover:-translate-y-1.5 transition-all duration-300 cursor-pointer overflow-hidden"
              >
                {/* Ambient hover glow */}
                <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-slate-100/80 blur-2xl group-hover:scale-150 transition-transform duration-500" />

                <div>
                  <div className="flex items-start justify-between mb-3.5">
                    <div className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr ${action.gradient} shadow-md transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3`}>
                      <Icon size={22} />
                    </div>
                    {action.badge && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-extrabold text-slate-600 group-hover:bg-indigo-50 group-hover:text-indigo-700 transition">
                        {action.badge}
                      </span>
                    )}
                  </div>

                  <h3 className="text-base font-bold text-slate-800 group-hover:text-indigo-600 transition">
                    {action.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    {action.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-indigo-600">
                  <span>Open Module</span>
                  <ArrowUpRight size={14} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Student Activities */}
      <StudentRecentActivity student={student} />
    </div>
  );
}

export default Dashboard;
