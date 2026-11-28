import React, { useEffect, useState } from "react";
import {
  Trophy,
  Award,
  TrendingUp,
  Target,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  Code2,
  FileText,
  MessageSquare,
  Sparkles,
  RefreshCw,
  ChevronRight,
  GraduationCap,
  Activity,
  Layers,
} from "lucide-react";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import { getMyPerformance } from "../../services/performanceService";

function StudentPerformance() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getMyPerformance();
      setData(res);
    } catch (err) {
      console.error("Failed to load student performance:", err);
      setError("Unable to load your performance records. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="py-24 text-center text-slate-400">
        <div className="mx-auto h-9 w-9 animate-spin rounded-full border-3 border-indigo-600 border-t-transparent" />
        <p className="mt-3 text-xs sm:text-sm font-medium text-slate-600">
          Gathering your personal academic performance metrics...
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-6 sm:p-8 text-center text-rose-800">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-500 mb-2" />
        <h3 className="font-bold text-base">Error Loading Performance</h3>
        <p className="mt-1 text-xs sm:text-sm text-rose-600 max-w-md mx-auto">{error}</p>
        <Button onClick={loadData} variant="secondary" size="sm" className="mt-4">
          <RefreshCw size={14} className="mr-1.5" /> Retry
        </Button>
      </div>
    );
  }

  const { student, metrics, subject_breakdown, recent_activities, insights } = data;
  const scoreDiff = (metrics.average_score - metrics.cohort_average).toFixed(1);
  const isAboveCohort = metrics.average_score >= metrics.cohort_average;

  const statCards = [
    {
      title: "Average Score",
      value: `${metrics.average_score}%`,
      subtext: isAboveCohort
        ? `+${scoreDiff}% above cohort avg (${metrics.cohort_average}%)`
        : `${scoreDiff}% vs cohort avg (${metrics.cohort_average}%)`,
      icon: Trophy,
      badgeColor: isAboveCohort
        ? "bg-emerald-50 text-emerald-700 ring-emerald-500/20"
        : "bg-amber-50 text-amber-700 ring-amber-500/20",
      accent: "from-amber-500 to-yellow-600",
    },
    {
      title: "GPA Estimate",
      value: `${metrics.gpa_estimate} / 10.0`,
      subtext: "Calculated based on active assessments",
      icon: Award,
      badgeColor: "bg-indigo-50 text-indigo-700 ring-indigo-500/20",
      accent: "from-indigo-600 to-blue-600",
    },
    {
      title: "Evaluations Held",
      value: metrics.total_evaluations,
      subtext: `${metrics.attended_count} sessions attended`,
      icon: Target,
      badgeColor: "bg-blue-50 text-blue-700 ring-blue-500/20",
      accent: "from-blue-600 to-cyan-600",
    },
    {
      title: "Coding Exercises",
      value: metrics.coding_count,
      subtext: `${metrics.total_evaluations > 0 ? Math.round((metrics.coding_count / metrics.total_evaluations) * 100) : 0}% completion rate`,
      icon: Code2,
      badgeColor: "bg-purple-50 text-purple-700 ring-purple-500/20",
      accent: "from-purple-600 to-violet-600",
    },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Dossier Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-900 via-indigo-800 to-slate-900 p-6 sm:p-8 text-white shadow-xl">
        <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold backdrop-blur-md">
              <GraduationCap size={14} className="text-indigo-300" />
              <span>Personal Student Dossier</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {student.name}
            </h1>
            <p className="text-xs sm:text-sm text-indigo-200">
              Roll No: <span className="font-semibold text-white">{student.roll_no}</span> • {student.department} • Year {student.year} ({student.division})
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="rounded-2xl bg-white/10 p-3 backdrop-blur-md border border-white/10 text-right">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-indigo-200">
                Performance Status
              </span>
              <span className="text-lg sm:text-xl font-extrabold text-white">
                {metrics.average_score >= 80 ? "Exemplary" : metrics.average_score >= 60 ? "Good Standing" : "Needs Focus"}
              </span>
            </div>
            <Button
              onClick={loadData}
              variant="secondary"
              size="sm"
              className="!bg-white/10 !text-white !border-white/20 hover:!bg-white/20"
              title="Refresh performance data"
            >
              <RefreshCw size={15} />
            </Button>
          </div>
        </div>
      </div>

      {/* KPI Cards Grid */}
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

      {/* Evaluation Pillars Breakdown */}
      <Card className="!p-6">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-2">
          <Activity size={16} className="text-indigo-600" />
          <span>Participation Components & Deliverables</span>
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
            <div className="flex items-center gap-2 text-indigo-600 mb-1">
              <MessageSquare size={16} />
              <span className="text-xs font-bold">Oral Answers</span>
            </div>
            <p className="text-xl sm:text-2xl font-extrabold text-slate-800">
              {metrics.oral_count}
            </p>
            <span className="text-[11px] text-slate-500">Active class responses</span>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
            <div className="flex items-center gap-2 text-blue-600 mb-1">
              <FileText size={16} />
              <span className="text-xs font-bold">Written Tasks</span>
            </div>
            <p className="text-xl sm:text-2xl font-extrabold text-slate-800">
              {metrics.written_count}
            </p>
            <span className="text-[11px] text-slate-500">In-class handwritten checks</span>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
            <div className="flex items-center gap-2 text-purple-600 mb-1">
              <Code2 size={16} />
              <span className="text-xs font-bold">Coding Submissions</span>
            </div>
            <p className="text-xl sm:text-2xl font-extrabold text-slate-800">
              {metrics.coding_count}
            </p>
            <span className="text-[11px] text-slate-500">Live lab solutions</span>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
            <div className="flex items-center gap-2 text-emerald-600 mb-1">
              <CheckCircle2 size={16} />
              <span className="text-xs font-bold">Homework Completed</span>
            </div>
            <p className="text-xl sm:text-2xl font-extrabold text-slate-800">
              {metrics.homework_count}
            </p>
            <span className="text-[11px] text-slate-500">Verified module assignments</span>
          </div>
        </div>
      </Card>

      {/* AI Academic Insights */}
      {insights && insights.length > 0 && (
        <Card className="!p-6 bg-gradient-to-br from-indigo-50/50 via-white to-blue-50/40 border-indigo-100">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles size={18} className="text-indigo-600" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-indigo-900">
              Personalized Recommendations & Strengths
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {insights.map((item, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs"
              >
                <div className="flex items-center gap-2 mb-1">
                  <span
                    className={`inline-block h-2 w-2 rounded-full ${
                      item.type === "strength"
                        ? "bg-emerald-500"
                        : item.type === "improvement"
                        ? "bg-amber-500"
                        : "bg-indigo-500"
                    }`}
                  />
                  <h4 className="text-xs font-bold text-slate-800">{item.title}</h4>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Subject-Wise Performance Breakdown */}
      <Card className="!p-6">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              Subject-Wise Performance Breakdown
            </h2>
            <p className="text-xs text-slate-500">
              Your performance score compared directly against your subject class cohort
            </p>
          </div>
        </div>

        {subject_breakdown.length === 0 ? (
          <div className="py-12 text-center text-slate-400">
            <BookOpen size={36} className="mx-auto text-slate-300 mb-2" />
            <p className="text-xs font-medium">No subject activity recorded yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto w-full -webkit-overflow-scrolling-touch">
            <table className="table-premium w-full">
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Code</th>
                  <th>Attendance</th>
                  <th>Your Score</th>
                  <th>Cohort Avg</th>
                  <th>Grade</th>
                  <th>Tasks Done</th>
                </tr>
              </thead>
              <tbody>
                {subject_breakdown.map((s, idx) => (
                  <tr key={idx}>
                    <td className="font-bold text-slate-800">{s.subject_name}</td>
                    <td>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-mono text-slate-600">
                        {s.subject_code}
                      </span>
                    </td>
                    <td>
                      <span className="font-semibold text-slate-700">
                        {s.attended_lectures} / {s.total_lectures}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-slate-900">
                          {s.average_score}%
                        </span>
                        <div className="w-16 h-1.5 rounded-full bg-slate-100 overflow-hidden hidden sm:block">
                          <div
                            className={`h-full rounded-full ${
                              s.average_score >= 75
                                ? "bg-emerald-500"
                                : s.average_score >= 50
                                ? "bg-indigo-500"
                                : "bg-rose-500"
                            }`}
                            style={{ width: `${Math.min(s.average_score, 100)}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="text-slate-500 text-xs font-medium">
                      {s.cohort_average}%
                    </td>
                    <td>
                      <span
                        className={`inline-flex items-center rounded-lg px-2 py-0.5 text-xs font-bold ${
                          s.grade_band.startsWith("A")
                            ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-500/20"
                            : s.grade_band.startsWith("B")
                            ? "bg-blue-50 text-blue-700 ring-1 ring-blue-500/20"
                            : s.grade_band.startsWith("C")
                            ? "bg-amber-50 text-amber-700 ring-1 ring-amber-500/20"
                            : "bg-rose-50 text-rose-700 ring-1 ring-rose-500/20"
                        }`}
                      >
                        {s.grade_band}
                      </span>
                    </td>
                    <td className="text-xs text-slate-600">
                      Oral: <span className="font-bold">{s.oral_answers}</span> • Code:{" "}
                      <span className="font-bold">{s.coding_answers}</span> • HW:{" "}
                      <span className="font-bold">{s.homework_completed}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Recent Activity Log */}
      <Card className="!p-6">
        <h2 className="text-base font-extrabold text-slate-900 mb-3">
          Recent Lecture Assessment History
        </h2>
        {recent_activities.length === 0 ? (
          <p className="text-xs text-slate-400">No recent evaluations available.</p>
        ) : (
          <div className="overflow-x-auto w-full -webkit-overflow-scrolling-touch">
            <table className="table-premium w-full">
              <thead>
                <tr>
                  <th>Topic</th>
                  <th>Subject</th>
                  <th>Date</th>
                  <th>Attendance</th>
                  <th>Score</th>
                  <th>Oral</th>
                  <th>Coding</th>
                  <th>Homework</th>
                  <th>Remarks</th>
                </tr>
              </thead>
              <tbody>
                {recent_activities.map((act) => (
                  <tr key={act.id}>
                    <td className="font-semibold text-slate-800">{act.topic}</td>
                    <td className="text-xs text-slate-600">{act.subject}</td>
                    <td className="text-xs text-slate-500">{act.date}</td>
                    <td>
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          act.attendance === "Present"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {act.attendance}
                      </span>
                    </td>
                    <td className="font-extrabold text-slate-900">{act.score} pts</td>
                    <td>
                      {act.oral_answer ? (
                        <span className="text-emerald-600 font-bold">✓</span>
                      ) : (
                        <span className="text-slate-300">-</span>
                      )}
                    </td>
                    <td>
                      {act.coding_answer ? (
                        <span className="text-purple-600 font-bold">✓</span>
                      ) : (
                        <span className="text-slate-300">-</span>
                      )}
                    </td>
                    <td>
                      {act.homework_completed ? (
                        <span className="text-blue-600 font-bold">✓</span>
                      ) : (
                        <span className="text-slate-300">-</span>
                      )}
                    </td>
                    <td className="text-xs text-slate-500 max-w-xs truncate">
                      {act.remarks || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

export default StudentPerformance;

