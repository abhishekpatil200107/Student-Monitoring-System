import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  CalendarCheck,
  BookOpen,
  Users,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Search,
  Download,
  Eye,
  TrendingUp,
  Sparkles,
  Filter,
  Check,
  X,
  ShieldCheck,
  Building2,
  GraduationCap,
  Percent,
} from "lucide-react";
import toast from "react-hot-toast";
import Card from "../ui/Card";
import { getFacultyAttendanceAnalysis } from "../../services/attendanceService";

export default function FacultyAttendanceAnalysis({ initialSubjectId = "" }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState({
    subjects_summary: [],
    students_roster: [],
    overview: {},
  });

  const [selectedSubject, setSelectedSubject] = useState(
    initialSubjectId && initialSubjectId !== "undefined" && initialSubjectId !== "null"
      ? String(initialSubjectId)
      : ""
  );
  const [complianceFilter, setComplianceFilter] = useState(""); // "" | "eligible" | "at_risk"
  const [searchQuery, setSearchQuery] = useState("");

  const loadAnalysisData = async (subjectId = selectedSubject) => {
    try {
      setLoading(true);
      setError("");
      const params = {};
      if (
        subjectId &&
        subjectId !== "undefined" &&
        subjectId !== "null" &&
        subjectId !== "all"
      ) {
        params.subject = subjectId;
      }
      const res = await getFacultyAttendanceAnalysis(params);
      setData(res || { subjects_summary: [], students_roster: [], overview: {} });
    } catch (err) {
      console.error("Failed to load faculty attendance analysis:", err);
      setError(
        err.response?.data?.message || "Failed to load attendance analysis."
      );
      toast.error("Could not load attendance analytics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (
      initialSubjectId &&
      initialSubjectId !== "undefined" &&
      initialSubjectId !== "null"
    ) {
      setSelectedSubject(String(initialSubjectId));
    }
  }, [initialSubjectId]);

  useEffect(() => {
    loadAnalysisData(selectedSubject);
  }, [selectedSubject]);

  const handleSubjectChange = (e) => {
    const val = e.target.value;
    setSelectedSubject(val);
  };

  const overview = data.overview || {};
  const subjectsSummary = data.subjects_summary || [];
  const studentsRoster = data.students_roster || [];

  // Filter student roster by search and compliance
  const filteredRoster = useMemo(() => {
    let list = studentsRoster;

    if (complianceFilter === "eligible") {
      list = list.filter((s) => (s.subject_attendance_percentage ?? 0) >= 75);
    } else if (complianceFilter === "at_risk") {
      list = list.filter((s) => (s.subject_attendance_percentage ?? 0) < 75);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (s) =>
          (s.name || "").toLowerCase().includes(q) ||
          (s.roll_no || "").toLowerCase().includes(q) ||
          (s.email || "").toLowerCase().includes(q) ||
          (s.department || "").toLowerCase().includes(q)
      );
    }

    return list;
  }, [studentsRoster, complianceFilter, searchQuery]);

  // Export CSV
  const handleExportCSV = () => {
    if (filteredRoster.length === 0) {
      toast.error("No student records to export.");
      return;
    }

    const headers = [
      "Roll No",
      "Student Name",
      "Email",
      "Department",
      "Class",
      "Year",
      "Division",
      "Subject",
      "Conducted Lectures",
      "Attended (Present)",
      "Absent",
      "Subject Attendance %",
      "Overall Conducted",
      "Overall Attended",
      "Overall Attendance %",
      "Eligibility Status",
    ];

    const rows = filteredRoster.map((s) => [
      `"${s.roll_no || ""}"`,
      `"${s.name || ""}"`,
      `"${s.email || ""}"`,
      `"${s.department || ""}"`,
      `"${s.class_name || ""}"`,
      `"${s.year || ""}"`,
      `"${s.division || ""}"`,
      `"${s.subject_name || ""}"`,
      s.conducted_lectures ?? 0,
      s.attended_lectures ?? 0,
      s.absent_lectures ?? 0,
      `"${s.subject_attendance_percentage ?? 0}%"`,
      s.overall_conducted_lectures ?? 0,
      s.overall_attended_lectures ?? 0,
      `"${s.overall_attendance_percentage ?? 0}%"`,
      `"${(s.subject_attendance_percentage ?? 0) >= 75 ? "Compliant (Eligible)" : "At Risk (<75%)"}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    const dateStr = new Date().toISOString().slice(0, 10);
    link.setAttribute("download", `Faculty_Attendance_Analysis_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Attendance analysis CSV exported!");
  };

  return (
    <div className="space-y-6">
      {/* Overview Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card className="!p-4 sm:!p-5 hover:border-slate-300 transition shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400 truncate">
                Assigned Students
              </p>
              <h3 className="mt-1 sm:mt-2 text-xl sm:text-3xl font-extrabold tracking-tight text-slate-800">
                {loading ? "—" : overview.total_assigned_students ?? studentsRoster.length}
              </h3>
              <p className="mt-0.5 sm:mt-1 text-[10px] sm:text-xs text-slate-500 truncate">
                {selectedSubject ? "Filtered Subject Roster" : "Across All Courses"}
              </p>
            </div>
            <div className="rounded-xl sm:rounded-2xl p-2.5 sm:p-3.5 ring-1 bg-indigo-50 text-indigo-600 ring-indigo-500/20 shrink-0">
              <Users size={18} className="sm:w-[22px] sm:h-[22px]" />
            </div>
          </div>
        </Card>

        <Card className="!p-4 sm:!p-5 hover:border-slate-300 transition shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400 truncate">
                Subject Avg. Attendance
              </p>
              <h3 className="mt-1 sm:mt-2 text-xl sm:text-3xl font-extrabold tracking-tight text-emerald-700">
                {loading ? "—" : `${overview.average_subject_attendance ?? 0}%`}
              </h3>
              <p className="mt-0.5 sm:mt-1 text-[10px] sm:text-xs text-slate-500 truncate">
                Your Teaching Lectures
              </p>
            </div>
            <div className="rounded-xl sm:rounded-2xl p-2.5 sm:p-3.5 ring-1 bg-emerald-50 text-emerald-600 ring-emerald-500/20 shrink-0">
              <Percent size={18} className="sm:w-[22px] sm:h-[22px]" />
            </div>
          </div>
        </Card>

        <Card className="!p-4 sm:!p-5 hover:border-slate-300 transition shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400 truncate">
                Overall Avg. Attendance
              </p>
              <h3 className="mt-1 sm:mt-2 text-xl sm:text-3xl font-extrabold tracking-tight text-blue-700">
                {loading ? "—" : `${overview.average_overall_attendance ?? 0}%`}
              </h3>
              <p className="mt-0.5 sm:mt-1 text-[10px] sm:text-xs text-slate-500 truncate">
                All Subjects Campus-wide
              </p>
            </div>
            <div className="rounded-xl sm:rounded-2xl p-2.5 sm:p-3.5 ring-1 bg-blue-50 text-blue-600 ring-blue-500/20 shrink-0">
              <TrendingUp size={18} className="sm:w-[22px] sm:h-[22px]" />
            </div>
          </div>
        </Card>

        <Card className="!p-4 sm:!p-5 hover:border-slate-300 transition shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400 truncate">
                Compliance (≥75%)
              </p>
              <h3 className="mt-1 sm:mt-2 text-xl sm:text-3xl font-extrabold tracking-tight text-emerald-700">
                {loading ? "—" : `${overview.eligible_count ?? 0}`}
                <span className="text-xs font-semibold text-rose-500 ml-1.5">
                  ({overview.at_risk_count ?? 0} at risk)
                </span>
              </h3>
              <p className="mt-0.5 sm:mt-1 text-[10px] sm:text-xs text-slate-500 truncate">
                Exam Eligibility Threshold
              </p>
            </div>
            <div className="rounded-xl sm:rounded-2xl p-2.5 sm:p-3.5 ring-1 bg-teal-50 text-teal-600 ring-teal-500/20 shrink-0">
              <ShieldCheck size={18} className="sm:w-[22px] sm:h-[22px]" />
            </div>
          </div>
        </Card>
      </div>

      {/* Assigned Subjects Summary Cards */}
      {subjectsSummary.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-600 flex items-center gap-2">
              <BookOpen size={16} className="text-indigo-600" />
              <span>Assigned Subjects Performance</span>
            </h3>
            <span className="text-xs font-semibold text-slate-500">
              {subjectsSummary.length} Assigned Course{subjectsSummary.length === 1 ? "" : "s"}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {subjectsSummary.map((sub) => {
              const isSelected = String(selectedSubject) === String(sub.id);
              const avg = sub.average_attendance ?? 0;
              const isHigh = avg >= 75;

              return (
                <div
                  key={sub.id}
                  onClick={() => setSelectedSubject(isSelected ? "" : String(sub.id))}
                  className={`p-4 rounded-2xl border transition cursor-pointer select-none ${
                    isSelected
                      ? "border-2 border-indigo-600 bg-indigo-50/30 shadow-md ring-2 ring-indigo-500/20"
                      : "border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50/50 shadow-xs"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-extrabold px-2.5 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-100">
                      {sub.code || "SUB"}
                    </span>
                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded-md ${
                        isHigh
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-amber-50 text-amber-700 border border-amber-200"
                      }`}
                    >
                      {avg}% Avg
                    </span>
                  </div>

                  <h4 className="mt-2 text-sm font-bold text-slate-900 line-clamp-1">
                    {sub.name}
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {sub.class_name || sub.department || "Class Roster"}
                    {sub.class_year ? ` • ${sub.class_year}` : ""}
                    {sub.class_division ? ` Div ${sub.class_division}` : ""}
                  </p>

                  {/* Progress bar */}
                  <div className="mt-3">
                    <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          avg >= 75 ? "bg-emerald-500" : avg >= 60 ? "bg-amber-500" : "bg-rose-500"
                        }`}
                        style={{ width: `${Math.min(100, avg)}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-medium">
                    <span>{sub.enrolled_count || 0} Enrolled</span>
                    <span>{sub.conducted_count || 0} Lectures Conducted</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Filter and Search Bar */}
      <Card className="!p-4 sm:!p-5 border border-slate-200">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full lg:max-w-xl">
            {/* Subject Selector */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center gap-1.5">
                <BookOpen size={13} className="text-indigo-600" />
                <span>Filter By Assigned Subject</span>
              </label>
              <select
                value={selectedSubject}
                onChange={handleSubjectChange}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white py-2 px-3 text-xs sm:text-sm font-semibold text-slate-700 shadow-2xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100 cursor-pointer"
              >
                <option value="">All Assigned Subjects (Combined View)</option>
                {subjectsSummary.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name} {sub.code ? `(${sub.code})` : ""}
                  </option>
                ))}
              </select>
            </div>

            {/* Compliance Filter Selector */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center gap-1.5">
                <Filter size={13} className="text-indigo-600" />
                <span>Compliance Filter</span>
              </label>
              <select
                value={complianceFilter}
                onChange={(e) => setComplianceFilter(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-white py-2 px-3 text-xs sm:text-sm font-semibold text-slate-700 shadow-2xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100 cursor-pointer"
              >
                <option value="">All Students</option>
                <option value="eligible">Compliant (≥75% Attendance)</option>
                <option value="at_risk">At Risk (&lt;75% Low Attendance)</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
            {/* Search Input */}
            <div className="relative w-full sm:w-56 md:w-64">
              <Search
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by student, roll no..."
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-8.5 pr-8 text-xs text-slate-800 placeholder-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-600 cursor-pointer"
                >
                  <X size={12} />
                </button>
              )}
            </div>

            {/* Export CSV */}
            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 hover:text-indigo-600 transition cursor-pointer shrink-0"
              title="Export roster to CSV"
            >
              <Download size={14} />
              <span>Export CSV</span>
            </button>
          </div>
        </div>
      </Card>

      {/* Student Attendance Breakdown Table */}
      <Card className="overflow-hidden p-0 border border-slate-200 shadow-sm">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <GraduationCap size={18} className="text-indigo-600" />
              <span>
                Assigned Student Attendance Analysis
                {selectedSubject &&
                  ` • ${subjectsSummary.find((s) => String(s.id) === String(selectedSubject))?.name || "Subject"}`}
              </span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Showing {filteredRoster.length} of {studentsRoster.length} assigned students. Both subject-specific and campus-wide overall attendance percentages are tracked.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1 font-bold text-emerald-700 border border-emerald-100">
              <Check size={12} /> ≥75% Compliant
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2.5 py-1 font-bold text-rose-700 border border-rose-100">
              <X size={12} /> &lt;75% At Risk
            </span>
          </div>
        </div>

        {loading ? (
          <div className="py-20 text-center text-slate-400">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-3 border-indigo-600 border-t-transparent" />
            <p className="mt-3 text-sm font-medium text-slate-500">Loading student attendance details...</p>
          </div>
        ) : error ? (
          <div className="py-12 text-center text-rose-600">
            <p className="font-bold">{error}</p>
            <button
              onClick={() => loadAnalysisData(selectedSubject)}
              className="mt-3 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700"
            >
              Retry
            </button>
          </div>
        ) : filteredRoster.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <Users size={36} className="mx-auto text-slate-300 mb-2" />
            <p className="text-sm font-bold text-slate-600">No student records found</p>
            <p className="text-xs text-slate-400 mt-0.5">
              {searchQuery || complianceFilter
                ? "Try adjusting your search or compliance filters."
                : "No approved students assigned to your classes yet."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50/90 border-b border-slate-200 text-slate-500 text-[11px] font-bold uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3.5">Roll No</th>
                  <th className="px-5 py-3.5">Student</th>
                  <th className="px-5 py-3.5">Department</th>
                  <th className="px-5 py-3.5">Class / Div</th>
                  <th className="px-5 py-3.5">Subject</th>
                  <th className="px-5 py-3.5 text-center">Conducted</th>
                  <th className="px-5 py-3.5 text-center">Attended</th>
                  <th className="px-5 py-3.5 text-center">Absent</th>
                  <th className="px-5 py-3.5 text-center bg-indigo-50/40 text-indigo-900">
                    Subject Att. %
                  </th>
                  <th className="px-5 py-3.5 text-center bg-blue-50/40 text-blue-900">
                    Overall Att. %
                  </th>
                  <th className="px-5 py-3.5 text-center">Compliance</th>
                  <th className="px-5 py-3.5 text-right">Dossier</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredRoster.map((stu) => {
                  const subPct = stu.subject_attendance_percentage ?? 0;
                  const ovPct = stu.overall_attendance_percentage ?? 0;
                  const isCompliant = subPct >= 75;

                  return (
                    <tr key={`${stu.student_id}_${stu.subject_id}`} className="hover:bg-slate-50/80 transition group">
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span className="font-mono text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                          {stu.roll_no || "—"}
                        </span>
                      </td>

                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <p className="font-bold text-slate-900 group-hover:text-indigo-600 transition">
                          {stu.name}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">{stu.email}</p>
                      </td>

                      <td className="px-5 py-3.5 whitespace-nowrap text-slate-600">
                        {stu.department || "—"}
                      </td>

                      <td className="px-5 py-3.5 whitespace-nowrap text-slate-600">
                        <span className="font-semibold text-slate-700">
                          {stu.class_name || (stu.year ? `${stu.year} Div ${stu.division || "A"}` : "—")}
                        </span>
                      </td>

                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 text-slate-700 font-medium">
                          {stu.subject_name || "Assigned"}
                        </span>
                      </td>

                      <td className="px-5 py-3.5 text-center whitespace-nowrap font-semibold text-slate-700">
                        {stu.conducted_lectures ?? 0}
                      </td>

                      <td className="px-5 py-3.5 text-center whitespace-nowrap font-semibold text-emerald-700">
                        {stu.attended_lectures ?? 0}
                      </td>

                      <td className="px-5 py-3.5 text-center whitespace-nowrap font-semibold text-rose-600">
                        {stu.absent_lectures ?? 0}
                      </td>

                      {/* Subject Attendance % */}
                      <td className="px-5 py-3.5 text-center whitespace-nowrap bg-indigo-50/30">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-extrabold border ${
                            subPct >= 75
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : subPct >= 60
                              ? "bg-amber-50 text-amber-700 border-amber-200"
                              : "bg-rose-50 text-rose-700 border-rose-200"
                          }`}
                        >
                          {subPct}%
                        </span>
                      </td>

                      {/* Overall Attendance % across all subjects */}
                      <td className="px-5 py-3.5 text-center whitespace-nowrap bg-blue-50/30">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-extrabold border ${
                            ovPct >= 75
                              ? "bg-blue-50 text-blue-700 border-blue-200"
                              : ovPct >= 60
                              ? "bg-amber-50 text-amber-700 border-amber-200"
                              : "bg-rose-50 text-rose-700 border-rose-200"
                          }`}
                        >
                          {ovPct}%
                        </span>
                      </td>

                      {/* Compliance Status */}
                      <td className="px-5 py-3.5 text-center whitespace-nowrap">
                        {isCompliant ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-0.5 text-xs font-bold">
                            <Check size={11} className="stroke-[3]" /> Compliant
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 text-rose-800 px-2.5 py-0.5 text-xs font-bold">
                            <X size={11} className="stroke-[3]" /> At Risk
                          </span>
                        )}
                      </td>

                      {/* Action */}
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => navigate(`/faculty/student-report/${stu.student_id}`)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-indigo-600 transition shadow-2xs cursor-pointer"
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
          </div>
        )}
      </Card>
    </div>
  );
}
