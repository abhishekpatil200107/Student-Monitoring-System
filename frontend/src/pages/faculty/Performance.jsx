import React, { useEffect, useState, useMemo } from "react";
import {
  Award,
  Users,
  TrendingUp,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Code2,
  FileText,
  Search,
  X,
  RefreshCw,
  Trophy,
  Filter,
  ArrowUpRight,
  ShieldAlert,
} from "lucide-react";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import { getFacultyPerformance } from "../../services/performanceService";

function FacultyPerformance() {
  const [data, setData] = useState(null);
  const [selectedSubjectId, setSelectedSubjectId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [gradeFilter, setGradeFilter] = useState("ALL");

  const loadData = async (subjectId = null) => {
    try {
      setLoading(true);
      setError(null);
      const res = await getFacultyPerformance(subjectId);
      setData(res);
      if (res.selected_subject && !subjectId) {
        setSelectedSubjectId(res.selected_subject.id);
      }
    } catch (err) {
      console.error("Failed to load faculty performance:", err);
      setError("Unable to load performance data for your assigned subjects.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(selectedSubjectId);
  }, [selectedSubjectId]);

  const filteredStudents = useMemo(() => {
    if (!data?.all_students) return [];
    return data.all_students.filter((s) => {
      const matchSearch =
        s.name.toLowerCase().includes(search.toLowerCase()) ||
        s.roll_no.toLowerCase().includes(search.toLowerCase());
      const matchGrade =
        gradeFilter === "ALL" ||
        (gradeFilter === "WEAK" ? s.is_weak : s.grade === gradeFilter);
      return matchSearch && matchGrade;
    });
  }, [data?.all_students, search, gradeFilter]);

  if (loading && !data) {
    return (
      <div className="py-24 text-center text-slate-400">
        <div className="mx-auto h-9 w-9 animate-spin rounded-full border-3 border-emerald-600 border-t-transparent" />
        <p className="mt-3 text-xs sm:text-sm font-medium text-slate-600">
          Loading assigned subject performance metrics...
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-6 sm:p-8 text-center text-rose-800">
        <AlertTriangle className="mx-auto h-10 w-10 text-rose-500 mb-2" />
        <h3 className="font-bold text-base">Error Loading Subject Performance</h3>
        <p className="mt-1 text-xs sm:text-sm text-rose-600 max-w-md mx-auto">{error}</p>
        <Button onClick={() => loadData(selectedSubjectId)} variant="secondary" size="sm" className="mt-4">
          <RefreshCw size={14} className="mr-1.5" /> Retry
        </Button>
      </div>
    );
  }

  const { assigned_subjects, selected_subject, summary, grade_distribution, top_performers, weak_students } = data;

  const statCards = [
    {
      title: "Enrolled Cohort",
      value: summary.enrolled_count,
      subtext: `${summary.total_lectures} lecture sessions held`,
      icon: Users,
      badgeColor: "bg-blue-50 text-blue-700 ring-blue-500/20",
    },
    {
      title: "Class Average Score",
      value: `${summary.average_score}%`,
      subtext: `High: ${summary.highest_score} pts • Low: ${summary.lowest_score} pts`,
      icon: Trophy,
      badgeColor: "bg-emerald-50 text-emerald-700 ring-emerald-500/20",
    },
    {
      title: "Homework Submissions",
      value: `${summary.homework_rate}%`,
      subtext: "Module homework completion",
      icon: FileText,
      badgeColor: "bg-indigo-50 text-indigo-700 ring-indigo-500/20",
    },
    {
      title: "Coding Lab Submissions",
      value: `${summary.coding_rate}%`,
      subtext: "Live challenge solving rate",
      icon: Code2,
      badgeColor: "bg-purple-50 text-purple-700 ring-purple-500/20",
    },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Header & Subject Switcher */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 p-6 sm:p-8 text-white shadow-xl">
        <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300 backdrop-blur-md">
              <BookOpen size={14} />
              <span>Faculty Performance Portal</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {selected_subject ? selected_subject.name : "Assigned Subject Analytics"}
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/80">
              {selected_subject ? (
                <>
                  Subject Code: <span className="font-semibold text-white">{selected_subject.code}</span> • {selected_subject.department} • Semester {selected_subject.semester}
                </>
              ) : (
                "Select an assigned subject to view grade distributions and student progress"
              )}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              onClick={() => loadData(selectedSubjectId)}
              variant="secondary"
              size="sm"
              className="!bg-white/10 !text-white !border-white/20 hover:!bg-white/20"
              title="Refresh subject performance"
            >
              <RefreshCw size={15} />
            </Button>
          </div>
        </div>

        {/* Assigned Subject Tabs */}
        {assigned_subjects.length > 1 && (
          <div className="mt-6 flex flex-wrap gap-2 border-t border-white/10 pt-4">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-300 self-center mr-1">
              Switch Subject:
            </span>
            {assigned_subjects.map((subj) => (
              <button
                key={subj.id}
                type="button"
                onClick={() => setSelectedSubjectId(subj.id)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                  selected_subject?.id === subj.id
                    ? "bg-emerald-500 text-white shadow-md"
                    : "bg-white/10 text-emerald-100 hover:bg-white/20"
                }`}
              >
                {subj.name} ({subj.code})
              </button>
            ))}
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((c, i) => {
          const Icon = c.icon;
          return (
            <Card key={i} className="!p-5 hover:shadow-md transition">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    {c.title}
                  </p>
                  <h3 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                    {c.value}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 font-medium">{c.subtext}</p>
                </div>
                <div className={`rounded-xl p-2.5 ring-1 ${c.badgeColor}`}>
                  <Icon size={20} />
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Grade Distribution & At-Risk Overview */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Grade Distribution Card */}
        <Card className="!p-6 lg:col-span-1">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-2">
            <Award size={16} className="text-emerald-600" />
            <span>Grade Distribution</span>
          </h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-xl bg-emerald-50/70 p-3 border border-emerald-100">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 font-black text-xs text-white">
                  A
                </span>
                <div>
                  <h4 className="text-xs font-bold text-slate-800">Distinction (≥ 85%)</h4>
                  <span className="text-[11px] text-slate-500">Top band achievers</span>
                </div>
              </div>
              <span className="text-lg font-extrabold text-emerald-800">
                {grade_distribution.A}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-blue-50/70 p-3 border border-blue-100">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 font-black text-xs text-white">
                  B
                </span>
                <div>
                  <h4 className="text-xs font-bold text-slate-800">Proficient (70 - 84%)</h4>
                  <span className="text-[11px] text-slate-500">Solid steady performance</span>
                </div>
              </div>
              <span className="text-lg font-extrabold text-blue-800">
                {grade_distribution.B}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-amber-50/70 p-3 border border-amber-100">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-600 font-black text-xs text-white">
                  C
                </span>
                <div>
                  <h4 className="text-xs font-bold text-slate-800">Developing (50 - 69%)</h4>
                  <span className="text-[11px] text-slate-500">Passing, needs support</span>
                </div>
              </div>
              <span className="text-lg font-extrabold text-amber-800">
                {grade_distribution.C}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-rose-50/70 p-3 border border-rose-100">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-600 font-black text-xs text-white">
                  !
                </span>
                <div>
                  <h4 className="text-xs font-bold text-slate-800">Needs Attention (&lt; 50%)</h4>
                  <span className="text-[11px] text-slate-500">Academic intervention required</span>
                </div>
              </div>
              <span className="text-lg font-extrabold text-rose-800">
                {grade_distribution.NeedsAttention}
              </span>
            </div>
          </div>
        </Card>

        {/* At-Risk Intervention Queue */}
        <Card className="!p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <ShieldAlert size={18} className="text-rose-600" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-rose-900">
                Intervention & Support Queue ({weak_students.length})
              </h2>
            </div>
            <span className="text-xs text-slate-400">Students with low scores or &lt;75% attendance</span>
          </div>

          {weak_students.length === 0 ? (
            <div className="py-10 text-center text-slate-400 bg-slate-50/50 rounded-2xl border border-slate-100">
              <CheckCircle2 size={36} className="mx-auto text-emerald-500 mb-2" />
              <p className="text-xs font-bold text-slate-700">Excellent Cohort Health!</p>
              <p className="text-[11px] text-slate-500 mt-0.5">No students currently flagged in this subject.</p>
            </div>
          ) : (
            <div className="overflow-x-auto w-full -webkit-overflow-scrolling-touch">
              <table className="table-premium w-full">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Roll No</th>
                    <th>Score</th>
                    <th>Attendance</th>
                    <th>Risk Indicators</th>
                  </tr>
                </thead>
                <tbody>
                  {weak_students.map((std) => (
                    <tr key={std.id}>
                      <td className="font-bold text-slate-900">{std.name}</td>
                      <td className="font-mono text-xs text-slate-600">{std.roll_no}</td>
                      <td>
                        <span className={`font-extrabold ${std.average_score < 50 ? "text-rose-600" : "text-slate-800"}`}>
                          {std.average_score}%
                        </span>
                      </td>
                      <td>
                        <span className={`font-semibold text-xs ${std.attendance_percentage < 75 ? "text-rose-600" : "text-slate-600"}`}>
                          {std.attendance_percentage}%
                        </span>
                      </td>
                      <td>
                        <div className="flex flex-wrap gap-1">
                          {std.risk_factors.map((rf, rIdx) => (
                            <span
                              key={rIdx}
                              className="rounded-md bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 border border-rose-200"
                            >
                              {rf}
                            </span>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      {/* Full Subject Roster & Performance Table */}
      <Card className="!p-0 overflow-hidden">
        <div className="border-b border-slate-200/80 bg-white/70 p-4 sm:p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              Student Subject Performance Roster
            </h2>
            <p className="text-xs text-slate-500">
              Detailed tracking of participation, deliverables, and scores for {selected_subject?.name}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full sm:w-auto">
            {/* Unified Search Input */}
            <div className="relative w-full sm:w-64">
              <Search
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                placeholder="Search name or roll no..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-9.5 pr-8 text-xs text-slate-800 placeholder-slate-400 transition focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-500/10"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-600 transition cursor-pointer"
                  title="Clear search"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            {/* Grade Filter */}
            <div className="flex items-center gap-1 bg-slate-100/80 p-1 rounded-xl border border-slate-200/60 w-full sm:w-auto overflow-x-auto">
              {["ALL", "A", "B", "C", "WEAK"].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGradeFilter(g)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                    gradeFilter === g
                      ? "bg-white text-emerald-700 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {g === "ALL" ? "All" : g === "WEAK" ? "At Risk" : `Grade ${g}`}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Roster Table */}
        <div className="overflow-x-auto w-full -webkit-overflow-scrolling-touch">
          {filteredStudents.length === 0 ? (
            <div className="py-16 text-center text-slate-400">
              <Users size={36} className="mx-auto text-slate-300 mb-2" />
              <p className="text-xs font-medium">No matching students found.</p>
            </div>
          ) : (
            <table className="table-premium w-full">
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>Roll No</th>
                  <th>Year / Div</th>
                  <th>Attendance %</th>
                  <th>Avg Score</th>
                  <th>Grade</th>
                  <th>Oral Ans</th>
                  <th>Written</th>
                  <th>Coding</th>
                  <th>HW Done</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map((std) => (
                  <tr key={std.id}>
                    <td className="font-bold text-slate-900">{std.name}</td>
                    <td className="font-mono text-xs text-slate-600">{std.roll_no}</td>
                    <td className="text-xs text-slate-600">
                      Year {std.year} ({std.division})
                    </td>
                    <td>
                      <span
                        className={`font-semibold text-xs ${
                          std.attendance_percentage < 75 ? "text-rose-600 font-bold" : "text-slate-700"
                        }`}
                      >
                        {std.attendance_percentage}%
                      </span>
                    </td>
                    <td>
                      <span className="font-extrabold text-slate-900">
                        {std.average_score}%
                      </span>
                    </td>
                    <td>
                      <span
                        className={`inline-flex items-center rounded-lg px-2 py-0.5 text-xs font-bold ${
                          std.grade === "A"
                            ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-500/20"
                            : std.grade === "B"
                            ? "bg-blue-50 text-blue-700 ring-1 ring-blue-500/20"
                            : std.grade === "C"
                            ? "bg-amber-50 text-amber-700 ring-1 ring-amber-500/20"
                            : "bg-rose-50 text-rose-700 ring-1 ring-rose-500/20"
                        }`}
                      >
                        {std.grade}
                      </span>
                    </td>
                    <td className="text-xs text-slate-700 font-semibold">{std.oral_answers}</td>
                    <td className="text-xs text-slate-700 font-semibold">{std.written_answers}</td>
                    <td className="text-xs text-purple-700 font-semibold">{std.coding_answers}</td>
                    <td className="text-xs text-blue-700 font-semibold">{std.homework_completed}</td>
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

export default FacultyPerformance;

