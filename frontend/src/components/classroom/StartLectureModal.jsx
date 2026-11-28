import { useEffect, useState } from "react";
import { X, MonitorPlay, BookOpen, User, Play, Sparkles, Sliders, Check } from "lucide-react";
import toast from "react-hot-toast";

import { getSubjects, getMySubjects } from "../../services/subjectService";
import { getFaculty } from "../../services/facultyService";
import { startLecture, getSubjectRubric } from "../../services/classroomService";
import { useAuth } from "../../contexts/AuthContext";
import Button from "../ui/Button";
import RubricSettingsModal from "./RubricSettingsModal";

function StartLectureModal({ open, onClose, onStarted, initialSubjectId }) {
  const { user } = useAuth();
  const isFaculty = user?.role === "FACULTY";

  const [subjects, setSubjects] = useState([]);
  const [facultyList, setFacultyList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [starting, setStarting] = useState(false);
  const [rubricModalOpen, setRubricModalOpen] = useState(false);
  const [subjectRubric, setSubjectRubric] = useState(null);

  const [form, setForm] = useState({
    subject: initialSubjectId ? String(initialSubjectId) : "",
    faculty: "",
    department: "",
    year: "FY",
    division: "A",
    topic: "",
  });

  const semesterToYear = (sem) => {
    const num = parseInt(sem, 10);
    if (num === 1 || num === 2) return "FY";
    if (num === 3 || num === 4) return "SY";
    if (num === 5 || num === 6) return "TY";
    if (num === 7 || num === 8) return "LY";
    return "FY";
  };

  useEffect(() => {
    if (!open) return;
    loadData();
  }, [open, initialSubjectId]);

  const loadData = async () => {
    try {
      setLoading(true);
      if (isFaculty) {
        // Faculty: Load only assigned subjects
        let mySubjs = [];
        try {
          const res = await getMySubjects();
          mySubjs = Array.isArray(res) ? res : res.results || [];
        } catch (e) {
          console.warn("Could not load my-subjects, fallback:", e);
        }

        if (mySubjs.length > 0) {
          setSubjects(mySubjs);
          const matched = initialSubjectId
            ? mySubjs.find((s) => String(s.id) === String(initialSubjectId))
            : null;
          const target = matched || mySubjs[0];

          setForm({
            subject: String(target.id),
            faculty: String(target.faculty || ""),
            department: target.department || "",
            year: target.class_year || target.year || semesterToYear(target.semester),
            division: target.class_division || target.division || "A",
            topic: `${target.name} - Lecture`,
          });
          loadRubric(target.id);
        } else {
          // If no assigned subjects, load all as fallback
          const all = await getSubjects();
          const list = Array.isArray(all) ? all : all.results || [];
          setSubjects(list);
        }
      } else {
        // Admin: Load all subjects and faculty
        const [subjectData, facultyData] = await Promise.all([
          getSubjects(),
          getFaculty(),
        ]);
        const subList = Array.isArray(subjectData) ? subjectData : subjectData.results || [];
        setSubjects(subList);
        setFacultyList(Array.isArray(facultyData) ? facultyData : facultyData.results || []);

        if (initialSubjectId && subList.length > 0) {
          const matched = subList.find((s) => String(s.id) === String(initialSubjectId));
          if (matched) {
            setForm((prev) => ({
              ...prev,
              subject: String(matched.id),
              department: matched.department || prev.department,
              year: matched.class_year || matched.year || (matched.semester ? semesterToYear(matched.semester) : prev.year),
              division: matched.class_division || matched.division || prev.division || "A",
              topic: `${matched.name} - Lecture`,
            }));
            loadRubric(matched.id);
          }
        }
      }
    } catch (err) {
      console.error("StartLectureModal load data error:", err);
    } finally {
      setLoading(false);
    }
  };

  const loadRubric = (subjId) => {
    if (!subjId) return;
    getSubjectRubric(subjId)
      .then((r) => setSubjectRubric(r))
      .catch(() => setSubjectRubric(null));
  };

  const handleSubjectChange = (e) => {
    const subjId = e.target.value;
    const selected = subjects.find((s) => String(s.id) === String(subjId));

    if (selected) {
      setForm((prev) => ({
        ...prev,
        subject: subjId,
        faculty: selected.faculty ? String(selected.faculty) : prev.faculty,
        department: selected.department || prev.department,
        year: selected.class_year || selected.year || (selected.semester ? semesterToYear(selected.semester) : prev.year),
        division: selected.class_division || selected.division || prev.division || "A",
        topic: prev.topic || `${selected.name} - Lecture`,
      }));
      loadRubric(subjId);
    } else {
      setForm((prev) => ({ ...prev, subject: subjId }));
    }
  };

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.subject) {
      toast.error("Please select a subject.");
      return;
    }

    try {
      setStarting(true);

      const payload = {
        subject: Number(form.subject),
        department: form.department,
        year: form.year,
        division: form.division,
        topic: form.topic || "Classroom Lecture",
      };

      if (form.faculty) {
        payload.faculty = Number(form.faculty);
      }

      await startLecture(payload);

      toast.success("Live lecture started successfully!");
      if (onStarted) onStarted();
      onClose();
    } catch (err) {
      console.error("Start lecture error:", err);
      const msg =
        err.response?.data?.message ||
        err.response?.data?.detail ||
        "Failed to start lecture session.";
      toast.error(msg);
    } finally {
      setStarting(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-4 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-2xl sm:rounded-3xl bg-white p-4 sm:p-7 shadow-2xl border border-slate-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 sm:pb-4">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/20 shrink-0">
              <MonitorPlay size={20} className="sm:w-[22px] sm:h-[22px]" />
            </div>
            <div>
              <h2 className="text-base sm:text-xl font-bold tracking-tight text-slate-800">
                Start Live Classroom Lecture
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-500 line-clamp-1 sm:line-clamp-none">
                {isFaculty
                  ? "Select your assigned subject to begin live attendance & scoring."
                  : "Launch a live lecture session for any class."}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
          >
            <X size={18} />
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center text-slate-400">
            <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
            <p className="mt-3 text-xs font-medium">Loading subjects...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5 sm:space-y-4 pt-4 sm:pt-5">
            {/* Subject Selector (Shows only assigned subjects for faculty) */}
            <div>
              <label className="mb-1.5 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-600">
                <span>{isFaculty ? "Your Assigned Subject *" : "Subject *"}</span>
                {isFaculty && (
                  <span className="text-[11px] font-semibold text-emerald-600 lowercase">
                    ({subjects.length} assigned)
                  </span>
                )}
              </label>

              {subjects.length === 0 ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
                  No subjects currently assigned to your profile. Please contact the administrator to assign subjects.
                </div>
              ) : (
                <select
                  name="subject"
                  value={form.subject}
                  onChange={handleSubjectChange}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/80 p-2.5 sm:p-3 text-xs sm:text-sm font-semibold text-slate-800 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500"
                >
                  <option value="">Select Subject</option>
                  {subjects.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.code ? `[${item.code}] ` : ""}{item.name} {item.semester ? `(Sem ${item.semester})` : ""}
                    </option>
                  ))}
                </select>
              )}

              {/* Assessment Rubric Preview & Customize Button */}
              {form.subject && (
                <div className="mt-2.5 rounded-xl border border-blue-100 bg-blue-50/60 p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-blue-900">
                      <Sparkles size={13} className="text-blue-600" />
                      <span>Scoring & Assessment Setup</span>
                    </div>
                    <p className="text-[11px] text-blue-700 mt-0.5">
                      {subjectRubric?.custom_criteria?.length || 5} active evaluation criteria configured • Max{" "}
                      {subjectRubric?.custom_criteria?.reduce((sum, c) => sum + Number(c.max_marks || 0), 0) || 100} pts
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRubricModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-blue-200 px-3 py-1.5 text-xs font-bold text-blue-700 shadow-2xs hover:bg-blue-50 transition cursor-pointer self-start sm:self-auto shrink-0"
                  >
                    <Sliders size={13} />
                    <span>Customize Evaluation Criteria</span>
                  </button>
                </div>
              )}
            </div>

            {/* Admin Faculty Selector (Hidden for faculty since it's already them!) */}
            {!isFaculty && (
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Faculty Instructor *
                </label>
                <select
                  name="faculty"
                  value={form.faculty}
                  onChange={handleChange}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/80 p-2.5 sm:p-3 text-xs sm:text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500"
                >
                  <option value="">Select Faculty</option>
                  {facultyList.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({f.department || "Faculty"})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Department & Year (Auto-filled from selected subject) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Department
                </label>
                <input
                  type="text"
                  name="department"
                  placeholder="e.g. Computer"
                  value={form.department}
                  onChange={handleChange}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/80 p-2.5 sm:p-3 text-xs sm:text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Academic Year
                </label>
                <select
                  name="year"
                  value={form.year}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/80 p-2.5 sm:p-3 text-xs sm:text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500"
                >
                  <option value="FY">FY (First Year)</option>
                  <option value="SY">SY (Second Year)</option>
                  <option value="TY">TY (Third Year)</option>
                  <option value="LY">LY (Last Year)</option>
                </select>
              </div>
            </div>

            {/* Division & Topic */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Division
                </label>
                <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50/80 p-1">
                  {["A", "B", "C", "D"].map((div) => {
                    const isSel = form.division === div;
                    return (
                      <button
                        key={div}
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, division: div }))}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer ${
                          isSel
                            ? "bg-indigo-600 text-white shadow-xs"
                            : "text-slate-600 hover:bg-slate-200/70"
                        }`}
                      >
                        {isSel && <Check size={11} className="stroke-[3]" />}
                        <span>{div}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Lecture Topic / Syllabus Unit
                </label>
                <input
                  type="text"
                  name="topic"
                  placeholder="e.g. Trees and Graphs Traversal"
                  value={form.topic}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/80 p-2.5 sm:p-3 text-xs sm:text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-2.5 sm:gap-3 pt-3.5 sm:pt-4 border-t border-slate-100">
              <Button
                variant="secondary"
                size="md"
                onClick={onClose}
                className="w-full sm:w-auto"
              >
                Cancel
              </Button>

              <Button
                type="submit"
                variant="primary"
                size="md"
                loading={starting}
                icon={Play}
                iconPosition="left"
                className="w-full sm:w-auto font-bold shadow-md shadow-blue-500/20"
              >
                Start Live Lecture
              </Button>
            </div>
          </form>
        )}
      </div>

      <RubricSettingsModal
        open={rubricModalOpen}
        onClose={() => setRubricModalOpen(false)}
        subjectId={form.subject}
        subjectName={subjects.find((s) => String(s.id) === String(form.subject))?.name || "Selected Subject"}
        currentRubric={subjectRubric}
        onRubricSaved={(newRubric) => {
          setSubjectRubric(newRubric);
        }}
      />
    </div>
  );
}

export default StartLectureModal;
