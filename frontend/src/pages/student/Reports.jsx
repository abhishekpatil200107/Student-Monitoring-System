import React, { useEffect, useState } from "react";
import {
  FileText,
  Download,
  Printer,
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  Award,
  CheckCircle2,
  Calendar,
  BookOpen,
  Code2,
  MessageSquare,
  TrendingUp,
  RefreshCw,
  Clock,
  Layers,
  GraduationCap,
} from "lucide-react";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import Badge from "../../components/ui/Badge";
import { getMyStudentReport, downloadStudentReport } from "../../services/studentReportService";
import { useAuth } from "../../contexts/AuthContext";
import toast from "react-hot-toast";

function StudentReports() {
  const { user } = useAuth();
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadReport();
  }, []);

  const loadReport = async () => {
    try {
      setLoading(true);
      const data = await getMyStudentReport();
      setReportData(data);
    } catch (err) {
      console.error("Failed to load student report:", err);
      toast.error("Unable to load personal academic report.");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (reportData?.student?.id) {
      downloadStudentReport(reportData.student.id);
    } else {
      window.print();
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center p-8 text-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-indigo-600 mb-4" />
        <p className="text-sm font-semibold text-slate-600">Generating your personal academic report...</p>
      </div>
    );
  }

  if (!reportData) {
    return (
      <Card className="p-8 text-center">
        <AlertTriangle size={32} className="mx-auto text-amber-500 mb-2" />
        <h2 className="text-lg font-bold text-slate-800">No Report Data Found</h2>
        <p className="text-sm text-slate-500 mt-1">
          Your student records are being compiled. Check back after attending classroom lectures.
        </p>
        <Button variant="secondary" size="sm" onClick={loadReport} className="mt-4">
          <RefreshCw size={14} /> Retry
        </Button>
      </Card>
    );
  }

  const { student, attendance_percentage, total_lectures, attended_lectures, average_score, subject_breakdown = [] } = reportData;
  const isCompliant = attendance_percentage >= 75;

  return (
    <div className="space-y-6 sm:space-y-7 w-full max-w-full print:p-0">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 border border-blue-100">
            <Sparkles size={13} />
            <span>Official Academic Dossier</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
            My Academic Performance Report
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Personal learning overview, attendance audit, subject scores, and classroom participation record.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => window.print()}
            className="font-semibold shadow-xs"
          >
            <Printer size={15} /> Print Report
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleDownload}
            className="font-semibold shadow-sm"
          >
            <Download size={15} /> Download Official PDF
          </Button>
        </div>
      </div>

      {/* Student Profile & Compliance Summary Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-500 text-white font-black text-xl shadow-md ring-2 ring-blue-500/20">
              {student.name?.charAt(0) || "S"}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">{student.name}</h2>
                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 border border-blue-200">
                  Roll: {student.roll_no}
                </span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 border border-emerald-200">
                  {student.status || "Active Student"}
                </span>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-slate-500">
                {student.department} • Year: {student.year} • Division: {student.division} • {student.email}
              </p>
            </div>
          </div>

          {/* Compliance Status Pill */}
          <div className={`rounded-xl border p-3.5 flex items-center gap-3 shrink-0 ${
            isCompliant
              ? "bg-emerald-50/70 border-emerald-200 text-emerald-800"
              : "bg-amber-50/80 border-amber-200 text-amber-800"
          }`}>
            {isCompliant ? (
              <ShieldCheck size={28} className="text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle size={28} className="text-amber-600 shrink-0" />
            )}
            <div>
              <p className="text-xs font-bold uppercase tracking-wider">
                {isCompliant ? "Attendance Benchmark Met" : "Low Attendance Notice"}
              </p>
              <p className="text-[11px] opacity-90 mt-0.5">
                {isCompliant
                  ? "Overall 75%+ threshold satisfied. Exam hall ticket eligible."
                  : "Attendance is under 75%. Attend upcoming lectures to prevent exam hold."}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Overall Attendance</span>
            <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${
              isCompliant ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"
            }`}>
              <Calendar size={17} />
            </div>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{attendance_percentage}%</p>
          <p className="mt-1 text-[11px] text-slate-400">
            {attended_lectures} attended of {total_lectures} lectures
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Participation Rating</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Award size={17} />
            </div>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{average_score}/100</p>
          <p className="mt-1 text-[11px] text-slate-400">Average classroom engagement score</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Oral & Written</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-50 text-purple-600">
              <MessageSquare size={17} />
            </div>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            {(reportData.oral_answers || 0) + (reportData.written_answers || 0)}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            {reportData.oral_answers || 0} oral • {reportData.written_answers || 0} written answers
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Coding & Homework</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Code2 size={17} />
            </div>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            {(reportData.coding_answers || 0) + (reportData.homework_completed || 0)}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            {reportData.coding_answers || 0} code answers • {reportData.homework_completed || 0} homeworks done
          </p>
        </div>
      </div>

      {/* Subject-Wise Performance Roster */}
      <Card padding="none" className="overflow-hidden">
        <div className="border-b border-slate-100 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-800">
              Subject-Wise Academic & Attendance Audit
            </h2>
            <p className="text-xs text-slate-500">
              Course-level breakdown of your attendance percentage, scores, and active classroom activities.
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-500">
            {subject_breakdown.length} Enrolled Courses
          </span>
        </div>

        <div className="table-container border-0 rounded-none">
          <table className="table-premium">
            <thead>
              <tr>
                <th>Subject Name</th>
                <th>Code</th>
                <th>Lectures (Attended / Held)</th>
                <th>Attendance %</th>
                <th>Score</th>
                <th>Oral / Written</th>
                <th>Coding Solutions</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {subject_breakdown.length > 0 ? (
                subject_breakdown.map((subj) => (
                  <tr key={subj.subject_id}>
                    <td>
                      <p className="font-bold text-slate-900 text-xs sm:text-sm">{subj.subject_name}</p>
                    </td>
                    <td>
                      <span className="font-mono text-xs text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                        {subj.subject_code}
                      </span>
                    </td>
                    <td>
                      <span className="text-xs font-semibold text-slate-700">
                        {subj.attended_lectures} / {subj.total_lectures}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-bold ${
                          subj.attendance_percentage >= 75 ? "text-emerald-700" : "text-amber-700"
                        }`}>
                          {subj.attendance_percentage}%
                        </span>
                        <div className="h-1.5 w-14 rounded-full bg-slate-100 overflow-hidden hidden sm:block">
                          <div
                            className={`h-full rounded-full ${
                              subj.attendance_percentage >= 75 ? "bg-emerald-500" : "bg-amber-500"
                            }`}
                            style={{ width: `${Math.min(100, subj.attendance_percentage)}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="font-bold text-xs text-blue-700">
                        {subj.average_score}/100
                      </span>
                    </td>
                    <td>
                      <span className="text-xs text-slate-600">
                        {subj.oral_answers} oral • {subj.written_answers} written
                      </span>
                    </td>
                    <td>
                      <span className="text-xs text-indigo-700 font-semibold">
                        {subj.coding_answers} solved
                      </span>
                    </td>
                    <td>
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        subj.status === "NORMAL"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-amber-50 text-amber-700 border border-amber-200"
                      }`}>
                        {subj.status === "NORMAL" ? "Compliant" : "Low Attendance"}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400 text-xs sm:text-sm">
                    No subject lecture records recorded yet. As your instructors start lectures, records will be logged automatically.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Smart Academic Insights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles size={18} className="text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-800">Academic Strengths & Highlights</h3>
          </div>
          <ul className="space-y-2 text-xs text-slate-600">
            <li className="flex items-start gap-2">
              <CheckCircle2 size={14} className="text-emerald-500 mt-0.5 shrink-0" />
              <span>
                <b>Classroom Engagement:</b> Completed {reportData.homework_completed || 0} homework tasks verified by subject instructors.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 size={14} className="text-emerald-500 mt-0.5 shrink-0" />
              <span>
                <b>Active Coding:</b> Submitted {reportData.coding_answers || 0} live code solutions during classroom lectures.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 size={14} className="text-emerald-500 mt-0.5 shrink-0" />
              <span>
                <b>Oral Answers:</b> Answered {reportData.oral_answers || 0} verbal questions prompted by professors.
              </span>
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp size={18} className="text-blue-600" />
            <h3 className="text-sm font-bold text-slate-800">Faculty Recommendations</h3>
          </div>
          <ul className="space-y-2 text-xs text-slate-600">
            <li className="flex items-start gap-2">
              <Clock size={14} className="text-blue-500 mt-0.5 shrink-0" />
              <span>
                <b>Attendance Discipline:</b> Maintain steady 75%+ attendance across each assigned subject to qualify for final exams.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <BookOpen size={14} className="text-blue-500 mt-0.5 shrink-0" />
              <span>
                <b>Daily Diary Habit:</b> Log daily study hours in your Daily Diary so faculty can monitor syllabus completion.
              </span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default StudentReports;

