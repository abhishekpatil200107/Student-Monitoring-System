import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  Search,
  UserCheck,
  Mail,
  Phone,
  FileText,
  Eye,
  BookOpen,
  Filter,
  X,
  CalendarCheck,
  ShieldCheck,
  Download,
  AlertTriangle,
} from "lucide-react";
import api from "../../services/api";
import { getMySubjects } from "../../services/subjectService";

function FacultyStudents() {
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadSubjects = async () => {
    try {
      const data = await getMySubjects();
      setSubjects(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      console.error("FACULTY SUBJECTS LOAD ERROR:", err);
    }
  };

  const loadStudents = async (subjId = selectedSubject) => {
    try {
      setLoading(true);
      setError("");

      const params = {};
      if (subjId) params.subject_id = subjId;

      const response = await api.get("/faculty/students/", { params });
      const data = response.data;

      setStudents(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      console.error("FACULTY STUDENTS ERROR:", err.response?.data || err);
      setError(err.response?.data?.message || "Unable to load students.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubjects();
    loadStudents();
  }, []);

  const handleSubjectChange = (e) => {
    const val = e.target.value;
    setSelectedSubject(val);
    loadStudents(val);
  };

  const filteredStudents = students.filter((student) => {
    const searchText = search.toLowerCase();
    return (
      student.name?.toLowerCase().includes(searchText) ||
      student.roll_no?.toLowerCase().includes(searchText) ||
      student.email?.toLowerCase().includes(searchText) ||
      student.department?.toLowerCase().includes(searchText)
    );
  });

  const eligibleStudents = students.filter(
    (s) => (s.subject_attendance != null ? s.subject_attendance : (s.overall_attendance != null ? s.overall_attendance : 0)) >= 75
  );
  const atRiskStudents = students.filter(
    (s) => (s.subject_attendance != null ? s.subject_attendance : (s.overall_attendance != null ? s.overall_attendance : 0)) < 75
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Faculty Student Directory</h1>
          <p className="mt-1 text-sm text-slate-500">
            View student dossiers, inspect subject-specific attendance details, and track overall attendance across your courses.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => navigate("/faculty/attendance?tab=analysis")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100 transition shadow-2xs cursor-pointer"
          >
            <CalendarCheck size={14} className="text-indigo-600" />
            <span>Attendance Analysis</span>
          </button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-white p-5 shadow-xs border border-slate-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Students</p>
              <h2 className="mt-1.5 text-2xl sm:text-3xl font-black text-slate-800">
                {loading ? "—" : students.length}
              </h2>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Users size={22} />
            </div>
          </div>
        </div>

        <div className="rounded-xl bg-white p-5 shadow-xs border border-slate-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Active Students</p>
              <h2 className="mt-1.5 text-2xl sm:text-3xl font-black text-slate-800">
                {loading
                  ? "—"
                  : students.filter((student) => student.status === "Active").length}
              </h2>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <UserCheck size={22} />
            </div>
          </div>
        </div>

        <div className="rounded-xl bg-white p-5 shadow-xs border border-slate-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Eligible (≥75%)</p>
              <h2 className="mt-1.5 text-2xl sm:text-3xl font-black text-emerald-700">
                {loading ? "—" : eligibleStudents.length}
              </h2>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
              <ShieldCheck size={22} />
            </div>
          </div>
        </div>

        <div className="rounded-xl bg-white p-5 shadow-xs border border-slate-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">At Risk (&lt;75%)</p>
              <h2 className="mt-1.5 text-2xl sm:text-3xl font-black text-rose-700">
                {loading ? "—" : atRiskStudents.length}
              </h2>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <AlertTriangle size={22} />
            </div>
          </div>
        </div>
      </div>

      {/* Students Table */}
      <div className="rounded-xl bg-white shadow-sm border border-slate-100">
        {/* Table Header */}
        <div className="flex flex-col gap-4 border-b border-slate-200 px-6 py-5 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-800">Student Directory</h2>
            <p className="mt-1 text-sm text-slate-500">
              Approved students enrolled in your teaching assignments.
            </p>
          </div>

          {/* Subject Filter & Search */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
            {subjects.length > 0 && (
              <div className="relative min-w-[200px]">
                <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                  <BookOpen size={14} />
                </div>
                <select
                  value={selectedSubject}
                  onChange={handleSubjectChange}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-8 text-xs font-semibold text-slate-700 shadow-2xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100 cursor-pointer"
                >
                  <option value="">All Subjects (Overall View)</option>
                  {subjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name} ({sub.code || `Sem ${sub.semester}`})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Search */}
            <div className="relative w-full sm:max-w-xs md:max-w-sm">
              <Search
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search students by name, roll no..."
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-9.5 pr-8 text-xs sm:text-sm text-slate-800 placeholder-slate-400 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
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
          </div>
        </div>

        {/* Content */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="px-6 py-12 text-center text-sm text-slate-500">
              Loading students...
            </div>
          ) : error ? (
            <div className="px-6 py-12 text-center">
              <p className="font-medium text-red-600">{error}</p>
              <button
                onClick={loadStudents}
                className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 cursor-pointer"
              >
                Try Again
              </button>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <Users size={40} className="mx-auto text-slate-300" />
              <p className="mt-3 font-medium text-slate-700">No students found</p>
              <p className="mt-1 text-sm text-slate-500">
                {search
                  ? "Try a different search."
                  : "No approved students are assigned to you yet."}
              </p>
            </div>
          ) : (
            <table className="w-full text-left">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  <th className="px-6 py-4 text-xs font-semibold uppercase text-slate-500">
                    Roll No
                  </th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase text-slate-500">
                    Student
                  </th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase text-slate-500">
                    Department
                  </th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase text-slate-500">
                    Year
                  </th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase text-slate-500">
                    Division
                  </th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase text-slate-500 text-center">
                    Subject Att.
                  </th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase text-slate-500 text-center">
                    Overall Att.
                  </th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase text-slate-500">
                    Status
                  </th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase text-slate-500 text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((student) => (
                  <tr key={student.id} className="hover:bg-slate-50/80 transition">
                    <td className="px-6 py-4 text-sm font-medium text-slate-800">
                      {student.roll_no}
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-medium text-slate-800">
                        {student.name}
                      </p>
                      <div className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                        <Mail size={12} />
                        {student.email}
                      </div>
                      {student.phone && (
                        <div className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                          <Phone size={12} />
                          {student.phone}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      {student.department}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      {student.year}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">
                      {student.division}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="inline-flex rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700 border border-indigo-100">
                        {student.subject_attendance != null ? `${student.subject_attendance}%` : "—"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="inline-flex rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 border border-emerald-100">
                        {student.overall_attendance != null ? `${student.overall_attendance}%` : "—"}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                          student.status === "Active"
                            ? "bg-green-100 text-green-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {student.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => navigate(`/faculty/student-report/${student.id}`)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800 transition cursor-pointer"
                        title="View Student Report"
                      >
                        <Eye size={13} />
                        <span>Report</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

export default FacultyStudents;
