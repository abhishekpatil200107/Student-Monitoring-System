import { useState, useEffect } from "react";
import { X, User, BookOpen, Calendar, CheckCircle2, Search } from "lucide-react";
import { getStudents } from "../../services/studentService";
import { getSubjects } from "../../services/subjectService";
import toast from "react-hot-toast";

function MarkAttendanceModal({ open, onClose, onSave }) {
  const getToday = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")}`;
  };

  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    student: "",
    subject: "",
    date: getToday(),
    status: "Present",
  });

  const [studentSearch, setStudentSearch] = useState("");

  useEffect(() => {
    if (open) {
      setForm({
        student: "",
        subject: "",
        date: getToday(),
        status: "Present",
      });
      setStudentSearch("");

      const loadSelects = async () => {
        try {
          setLoadingOptions(true);
          const [studentsRes, subjectsRes] = await Promise.all([
            getStudents(),
            getSubjects(),
          ]);
          setStudents(Array.isArray(studentsRes) ? studentsRes : studentsRes.results || []);
          setSubjects(Array.isArray(subjectsRes) ? subjectsRes : subjectsRes.results || []);
        } catch (err) {
          console.error("Failed to load students or subjects:", err);
          toast.error("Could not load student/subject options.");
        } finally {
          setLoadingOptions(false);
        }
      };

      loadSelects();
    }
  }, [open]);

  if (!open) return null;

  const filteredStudents = students.filter((s) => {
    const query = studentSearch.toLowerCase();
    const nameMatch = (s.name || "").toLowerCase().includes(query);
    const rollMatch = (s.roll_no || "").toLowerCase().includes(query);
    return nameMatch || rollMatch;
  });

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.student) {
      toast.error("Please select a student.");
      return;
    }
    if (!form.subject) {
      toast.error("Please select a subject.");
      return;
    }
    if (!form.date) {
      toast.error("Please select a date.");
      return;
    }

    try {
      setSubmitting(true);
      await onSave({
        student: Number(form.student),
        subject: Number(form.subject),
        date: form.date,
        status: form.status,
      });
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-2xl sm:rounded-3xl bg-white shadow-2xl border border-slate-200">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 sm:px-6 py-3.5 sm:py-4">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 shrink-0">
              <CheckCircle2 size={20} />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-800">
                Mark Student Attendance
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-500">
                Create an official attendance record entry.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 sm:p-2 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-3.5 sm:space-y-4">
          {loadingOptions ? (
            <div className="py-12 text-center">
              <div className="mx-auto h-8 w-8 animate-spin rounded-full border-3 border-indigo-600 border-t-transparent" />
              <p className="mt-3 text-xs text-slate-500">Loading student directory...</p>
            </div>
          ) : (
            <>
              {/* Select Student */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Student <span className="text-rose-500">*</span>
                </label>
                <div className="relative mb-2">
                  <Search
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    placeholder="Search by name or roll number..."
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-700 focus:bg-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <select
                  value={form.student}
                  onChange={(e) => setForm({ ...form, student: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs sm:text-sm text-slate-800 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 transition"
                  required
                >
                  <option value="">-- Choose a Student --</option>
                  {filteredStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.roll_no ? `Roll: ${s.roll_no}` : "No Roll"}) — {s.department || "General"}
                    </option>
                  ))}
                </select>
              </div>

              {/* Select Subject */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Subject <span className="text-rose-500">*</span>
                </label>
                <select
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs sm:text-sm text-slate-800 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 transition"
                  required
                >
                  <option value="">-- Choose a Subject --</option>
                  {subjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name} ({sub.code || "No Code"})
                    </option>
                  ))}
                </select>
              </div>

              {/* Date & Status in 2 Columns */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-xs sm:text-sm text-slate-800 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 transition"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Attendance Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-xs sm:text-sm font-semibold text-slate-800 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 transition"
                  >
                    <option value="Present">Present</option>
                    <option value="Absent">Absent</option>
                  </select>
                </div>
              </div>
            </>
          )}

          {/* Modal Footer */}
          <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-2.5 sm:gap-3 pt-3.5 sm:pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold text-slate-600 hover:bg-slate-100 transition cursor-pointer text-center"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting || loadingOptions}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-xs sm:text-sm font-bold text-white shadow-md shadow-indigo-500/20 hover:bg-indigo-700 active:scale-95 transition disabled:opacity-50 cursor-pointer"
            >
              {submitting ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Save Attendance</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default MarkAttendanceModal;
