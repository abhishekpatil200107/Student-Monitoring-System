import { useEffect, useState } from "react";
import {
  BookOpen,
  Users,
  Calendar,
  Layers,
  ArrowRight,
  MonitorPlay,
  ClipboardCheck,
  Search,
  Sliders,
  X,
  CalendarCheck,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import { getMySubjects, getSubjects } from "../../services/subjectService";
import RubricSettingsModal from "../../components/classroom/RubricSettingsModal";

function FacultySubjects() {
  const navigate = useNavigate();
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedSemester, setSelectedSemester] = useState("");
  const [rubricModalOpen, setRubricModalOpen] = useState(false);
  const [selectedRubricSubject, setSelectedRubricSubject] = useState(null);

  const loadSubjects = async () => {
    try {
      setLoading(true);
      // Attempt to load assigned subjects first
      let data = [];
      try {
        data = await getMySubjects();
      } catch (err) {
        console.warn("Could not load my-subjects, falling back to all subjects:", err);
      }

      if (!data || data.length === 0) {
        const allSubjects = await getSubjects();
        data = Array.isArray(allSubjects) ? allSubjects : allSubjects.results || [];
      }

      setSubjects(Array.isArray(data) ? data : data.results || []);
    } catch (error) {
      console.error("FACULTY SUBJECTS ERROR:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubjects();
  }, []);

  const filteredSubjects = subjects.filter((subject) => {
    const query = search.toLowerCase();
    const nameMatch = subject.name?.toLowerCase().includes(query);
    const codeMatch = subject.code?.toLowerCase().includes(query);
    const semMatch =
      !selectedSemester ||
      String(subject.semester) === String(selectedSemester);

    return (nameMatch || codeMatch) && semMatch;
  });

  const semesters = Array.from(
    new Set(subjects.map((s) => s.semester).filter(Boolean))
  ).sort();

  return (
    <div className="space-y-7">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
            My Assigned Subjects
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            View course syllabus, track classes, and take attendance for your active subjects.
          </p>
        </div>

        <Button
          variant="primary"
          onClick={() => navigate("/faculty/classroom")}
          className="inline-flex items-center gap-2 self-start sm:self-auto"
        >
          <MonitorPlay size={17} />
          <span>Start Live Class</span>
        </Button>
      </div>

      {/* Filter and Search Bar */}
      <Card className="!p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              placeholder="Search by subject name or code..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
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

          <div className="flex items-center gap-3">
            <select
              value={selectedSemester}
              onChange={(e) => setSelectedSemester(e.target.value)}
              className="min-w-[140px]"
            >
              <option value="">All Semesters</option>
              {semesters.map((sem) => (
                <option key={sem} value={sem}>
                  Semester {sem}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {/* Subjects Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-56 rounded-2xl bg-slate-100 animate-pulse"
            />
          ))}
        </div>
      ) : filteredSubjects.length === 0 ? (
        <Card className="text-center py-12">
          <BookOpen size={48} className="mx-auto text-slate-300" />
          <h3 className="mt-4 text-base font-bold text-slate-800">
            No subjects found
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            {search
              ? "Try adjusting your search criteria."
              : "No subjects assigned yet."}
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredSubjects.map((subject) => (
            <Card
              key={subject.id}
              className="group flex flex-col justify-between hover:border-emerald-300 transition shadow-sm hover:shadow-md"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="rounded-2xl bg-emerald-50 p-3.5 text-emerald-600 ring-1 ring-emerald-500/20">
                    <BookOpen size={24} />
                  </div>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">
                    {subject.code || "SUB"}
                  </span>
                </div>

                <div>
                  <h3 className="text-lg font-bold text-slate-800 group-hover:text-emerald-700 transition">
                    {subject.name}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 font-medium">
                    {subject.class_name ? subject.class_name : subject.department || "General Department"}
                    {subject.class_year ? ` • Year ${subject.class_year}` : ""}
                    {subject.class_division ? ` • Div ${subject.class_division}` : ""}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs text-slate-600">
                  <div className="flex items-center gap-1 bg-slate-50 px-2.5 py-1 rounded-lg">
                    <Layers size={13} className="text-slate-400" />
                    <span>Sem {subject.semester || "—"}</span>
                  </div>
                  {subject.credits && (
                    <div className="flex items-center gap-1 bg-slate-50 px-2.5 py-1 rounded-lg">
                      <Calendar size={13} className="text-slate-400" />
                      <span>{subject.credits} Credits</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-2 pt-4 border-t border-slate-100">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    localStorage.setItem("sms_faculty_active_subject_id", String(subject.id));
                    navigate("/faculty/attendance");
                  }}
                  className="text-xs inline-flex items-center justify-center gap-1"
                >
                  <ClipboardCheck size={14} /> Register
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    navigate(`/faculty/attendance?tab=analysis&subject=${subject.id}`);
                  }}
                  className="text-xs inline-flex items-center justify-center gap-1 bg-indigo-50/50 border-indigo-200 text-indigo-700 hover:bg-indigo-100"
                >
                  <CalendarCheck size={14} /> Analysis
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSelectedRubricSubject(subject);
                    setRubricModalOpen(true);
                  }}
                  className="text-xs inline-flex items-center justify-center gap-1 border-slate-200 hover:border-blue-400 hover:text-blue-600"
                  title="Customize evaluation criteria and marks distribution"
                >
                  <Sliders size={13} /> Rubric
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    localStorage.setItem("sms_faculty_active_subject_id", String(subject.id));
                    navigate("/faculty/classroom");
                  }}
                  className="text-xs inline-flex items-center justify-center gap-1"
                >
                  <MonitorPlay size={14} /> Live Class
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Rubric Settings Modal */}
      <RubricSettingsModal
        open={rubricModalOpen}
        onClose={() => {
          setRubricModalOpen(false);
          setSelectedRubricSubject(null);
        }}
        subjectId={selectedRubricSubject?.id}
        subjectName={selectedRubricSubject?.name || "Subject"}
      />
    </div>
  );
}

export default FacultySubjects;

