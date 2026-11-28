import React, { useEffect, useState } from "react";
import {
  FileText,
  Download,
  Filter,
  Search,
  AlertTriangle,
  ShieldCheck,
  Award,
  Users,
  BookOpen,
  Calendar,
  Code2,
  MessageSquare,
  Sparkles,
  RefreshCw,
  ExternalLink,
  ChevronRight,
  Printer,
  CheckCircle2,
  X,
  Mail,
  BellRing,
} from "lucide-react";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import Badge from "../../components/ui/Badge";
import { getFacultySubjectReports, downloadStudentReport } from "../../services/studentReportService";
import toast from "react-hot-toast";

function FacultyReports() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedSubjectId, setSelectedSubjectId] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL"); // ALL, RISK, TOP
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    loadReports(selectedSubjectId);
  }, [selectedSubjectId]);

  const loadReports = async (subjId) => {
    try {
      setLoading(true);
      const res = await getFacultySubjectReports(subjId);
      setData(res);
      if (!selectedSubjectId && res.selected_subject) {
        setSelectedSubjectId(res.selected_subject.id);
      }
    } catch (err) {
      console.error("Failed to load faculty subject reports:", err);
      toast.error("Unable to load assigned subject reports.");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDossier = (student) => {
    setSelectedStudent(student);
    setModalOpen(true);
  };

  const handleDownloadPdf = (studentId) => {
    downloadStudentReport(studentId);
  };

  const handleExportCsv = () => {
    if (!data?.students?.length) {
      toast.error("No student records to export.");
      return;
    }

    const headers = [
      "Roll No",
      "Student Name",
      "Department",
      "Year",
      "Division",
      "Attended Lectures",
      "Total Lectures",
      "Attendance %",
      "Average Score",
      "Oral Answers",
      "Written Answers",
      "Coding Solutions",
      "Homework Done",
      "Status",
    ];

    const rows = data.students.map((s) => [
      s.roll_no,
      `"${s.name}"`,
      s.department,
      s.year,
      s.division,
      s.attended_lectures,
      s.total_lectures,
      `${s.attendance_percentage}%`,
      s.average_score,
      s.oral_answers,
      s.written_answers,
      s.coding_answers,
      s.homework_completed,
      s.is_at_risk ? "Low Attendance" : "Compliant",
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `${data.selected_subject?.name || "Subject"}_Student_Report.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Roster exported successfully!");
  };

  const handleSendAttendanceNotice = (student) => {
    toast.success(`Attendance warning alert dispatched to ${student.name} (${student.roll_no})!`);
  };

  if (loading && !data) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center p-8 text-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-emerald-600 mb-4" />
        <p className="text-sm font-semibold text-slate-600">Loading student reports for your assigned subjects...</p>
      </div>
    );
  }

  const assignedSubjects = data?.assigned_subjects || [];
  const selectedSubject = data?.selected_subject;
  const summary = data?.summary || { total_students: 0, avg_attendance: 0, at_risk_count: 0, total_lectures: 0 };
  const allStudents = data?.students || [];

  // Filter students by search and status
  const filteredStudents = allStudents.filter((s) => {
    const q = search.toLowerCase();
    const matchesSearch =
      s.name.toLowerCase().includes(q) ||
      s.roll_no.toLowerCase().includes(q) ||
      s.department.toLowerCase().includes(q);

    if (!matchesSearch) return false;

    if (statusFilter === "RISK") return s.is_at_risk;
    if (statusFilter === "TOP") return s.attendance_percentage >= 80;
    return true;
  });

  return (
    <div className="space-y-6 sm:space-y-7 w-full max-w-full">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-100">
            <Sparkles size={13} />
            <span>Assigned Course Academic Audit</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
            Subject Student Reports & Analytics
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Inspect performance dossiers, low-attendance alerts, and lecture engagement for students in your assigned subjects.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleExportCsv}
            className="font-semibold shadow-xs"
          >
            <Download size={15} /> Export Subject Roster
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => loadReports(selectedSubjectId)}
            className="font-semibold shadow-xs"
          >
            <RefreshCw size={14} /> Refresh
          </Button>
        </div>
      </div>

      {/* Subject Selector & Banner */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-emerald-600 via-teal-600 to-indigo-600 text-white font-bold text-lg shadow-md">
              <BookOpen size={22} />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">Currently Selected Course</p>
              <h2 className="text-lg font-bold text-slate-900">
                {selectedSubject?.name || "No Subject Assigned"}
                {selectedSubject?.code && (
                  <span className="ml-2 font-mono text-xs font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                    {selectedSubject.code}
                  </span>
                )}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Department: {selectedSubject?.department || "General"} • Semester {selectedSubject?.semester || "1"}
              </p>
            </div>
          </div>

          {/* Subject Dropdown */}
          <div className="w-full md:w-72">
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Switch Assigned Subject:
            </label>
            <select
              value={selectedSubjectId}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-xs font-semibold text-slate-800 transition focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-500/10 cursor-pointer"
            >
              {assignedSubjects.map((subj) => (
                <option key={subj.id} value={subj.id}>
                  {subj.name} ({subj.code}) — Sem {subj.semester}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Enrolled Students</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Users size={17} />
            </div>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{summary.total_students}</p>
          <p className="mt-1 text-[11px] text-slate-400">Active students in this subject</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Average Attendance</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <Calendar size={17} />
            </div>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{summary.avg_attendance}%</p>
          <p className="mt-1 text-[11px] text-slate-400">Classroom average across lectures</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Low Attendance (&lt;75%)</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
              <AlertTriangle size={17} />
            </div>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-rose-600">{summary.at_risk_count}</p>
          <p className="mt-1 text-[11px] text-slate-400">Students needing attendance warnings</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Lectures Conducted</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-50 text-purple-600">
              <BookOpen size={17} />
            </div>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{summary.total_lectures}</p>
          <p className="mt-1 text-[11px] text-slate-400">Total sessions recorded for this course</p>
        </div>
      </div>

      {/* Roster & Student Performance Table */}
      <Card padding="none" className="overflow-hidden">
        {/* Table Filter Header */}
        <div className="border-b border-slate-100 p-4 sm:p-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-800">
              Enrolled Student Dossiers & Progress
            </h2>
            <p className="text-xs text-slate-500">
              Showing {filteredStudents.length} of {allStudents.length} students enrolled in {selectedSubject?.name || "this course"}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            {/* Filter Pills */}
            <div className="flex items-center rounded-xl bg-slate-100 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setStatusFilter("ALL")}
                className={`rounded-lg px-2.5 py-1 transition cursor-pointer ${
                  statusFilter === "ALL" ? "bg-white text-slate-800 shadow-xs" : "text-slate-500 hover:text-slate-700"
                }`}
              >
                All Students ({allStudents.length})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter("RISK")}
                className={`rounded-lg px-2.5 py-1 transition cursor-pointer flex items-center gap-1 ${
                  statusFilter === "RISK" ? "bg-white text-rose-600 shadow-xs" : "text-slate-500 hover:text-slate-700"
                }`}
              >
                <AlertTriangle size={12} /> At Risk ({summary.at_risk_count})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter("TOP")}
                className={`rounded-lg px-2.5 py-1 transition cursor-pointer ${
                  statusFilter === "TOP" ? "bg-white text-emerald-600 shadow-xs" : "text-slate-500 hover:text-slate-700"
                }`}
              >
                Top (&ge;80%)
              </button>
            </div>

            {/* Search Input */}
            <div className="relative w-full sm:w-64">
              <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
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
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Table Container */}
        <div className="table-container border-0 rounded-none">
          <table className="table-premium">
            <thead>
              <tr>
                <th>Student</th>
                <th>Roll No</th>
                <th>Year / Div</th>
                <th>Attendance %</th>
                <th>Lectures Attended</th>
                <th>Avg Score</th>
                <th>Oral / Written</th>
                <th>Coding Solutions</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.length > 0 ? (
                filteredStudents.map((std) => (
                  <tr key={std.id} className={std.is_at_risk ? "bg-rose-50/25" : ""}>
                    <td>
                      <div>
                        <p className="font-bold text-slate-900 text-xs sm:text-sm">{std.name}</p>
                        <p className="text-[11px] text-slate-400">{std.department}</p>
                      </div>
                    </td>
                    <td>
                      <span className="font-mono text-xs font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                        {std.roll_no}
                      </span>
                    </td>
                    <td>
                      <span className="text-xs font-semibold text-slate-600">
                        {std.year} - {std.division}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-bold ${
                          std.is_at_risk ? "text-rose-700" : "text-emerald-700"
                        }`}>
                          {std.attendance_percentage}%
                        </span>
                        <div className="h-1.5 w-14 rounded-full bg-slate-100 overflow-hidden hidden sm:block">
                          <div
                            className={`h-full rounded-full ${
                              std.is_at_risk ? "bg-rose-500" : "bg-emerald-500"
                            }`}
                            style={{ width: `${Math.min(100, std.attendance_percentage)}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="text-xs font-semibold text-slate-700">
                        {std.attended_lectures} / {std.total_lectures}
                      </span>
                    </td>
                    <td>
                      <span className="font-bold text-xs text-blue-700">
                        {std.average_score}/100
                      </span>
                    </td>
                    <td>
                      <span className="text-xs text-slate-600">
                        {std.oral_answers} oral • {std.written_answers} written
                      </span>
                    </td>
                    <td>
                      <span className="text-xs font-semibold text-indigo-700">
                        {std.coding_answers} solved
                      </span>
                    </td>
                    <td>
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        std.is_at_risk
                          ? "bg-rose-50 text-rose-700 border border-rose-200"
                          : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      }`}>
                        {std.is_at_risk ? "Low Attendance" : "Compliant"}
                      </span>
                    </td>
                    <td className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenDossier(std)}
                          className="btn btn-secondary btn-xs font-semibold"
                          title="View detailed student dossier"
                        >
                          Dossier
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadPdf(std.id)}
                          className="btn btn-secondary btn-xs text-blue-700 hover:text-blue-800"
                          title="Download PDF report card"
                        >
                          <Download size={13} />
                        </button>
                        {std.is_at_risk && (
                          <button
                            type="button"
                            onClick={() => handleSendAttendanceNotice(std)}
                            className="btn btn-secondary btn-xs text-rose-600 hover:bg-rose-50 hover:border-rose-200"
                            title="Send low attendance alert"
                          >
                            <BellRing size={13} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400 text-xs sm:text-sm">
                    No student records found matching the filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Student Dossier Modal */}
      {modalOpen && selectedStudent && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div
            className="modal-panel max-w-lg p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 font-bold">
                  {selectedStudent.name.charAt(0)}
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">{selectedStudent.name}</h3>
                  <p className="text-xs text-slate-500 font-mono">Roll: {selectedStudent.roll_no}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X size={18} />
              </button>
            </div>

            {/* Attendance Status Bar */}
            <div className={`rounded-xl border p-3 flex items-center justify-between ${
              selectedStudent.is_at_risk
                ? "bg-rose-50/70 border-rose-200 text-rose-800"
                : "bg-emerald-50/70 border-emerald-200 text-emerald-800"
            }`}>
              <div className="flex items-center gap-2">
                {selectedStudent.is_at_risk ? <AlertTriangle size={18} /> : <ShieldCheck size={18} />}
                <span className="text-xs font-bold">
                  {selectedStudent.is_at_risk ? "Attendance Risk: Under 75%" : "Attendance Compliant (≥75%)"}
                </span>
              </div>
              <span className="text-sm font-black">{selectedStudent.attendance_percentage}%</span>
            </div>

            {/* Subject Specific Stats */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl border border-slate-200 p-3 bg-slate-50/50">
                <span className="text-slate-400 text-[11px]">Lectures Attended</span>
                <p className="text-base font-bold text-slate-800 mt-0.5">
                  {selectedStudent.attended_lectures} / {selectedStudent.total_lectures}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 p-3 bg-slate-50/50">
                <span className="text-slate-400 text-[11px]">Participation Score</span>
                <p className="text-base font-bold text-blue-700 mt-0.5">
                  {selectedStudent.average_score}/100
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 p-3 bg-slate-50/50">
                <span className="text-slate-400 text-[11px]">Oral / Written Answers</span>
                <p className="text-sm font-bold text-slate-800 mt-0.5">
                  {selectedStudent.oral_answers} oral • {selectedStudent.written_answers} written
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 p-3 bg-slate-50/50">
                <span className="text-slate-400 text-[11px]">Coding Exercises</span>
                <p className="text-sm font-bold text-indigo-700 mt-0.5">
                  {selectedStudent.coding_answers} problems solved
                </p>
              </div>
            </div>

            {/* Action Buttons in Modal */}
            <div className="border-t border-slate-100 pt-4 flex items-center justify-between gap-3">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleSendAttendanceNotice(selectedStudent)}
                className="text-xs text-rose-600 hover:bg-rose-50"
              >
                <BellRing size={14} /> Send Low Attendance Warning
              </Button>

              <Button
                variant="primary"
                size="sm"
                onClick={() => handleDownloadPdf(selectedStudent.id)}
                className="text-xs"
              >
                <Download size={14} /> Download PDF Report
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default FacultyReports;
