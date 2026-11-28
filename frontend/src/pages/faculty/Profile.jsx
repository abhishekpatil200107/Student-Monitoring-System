import { useEffect, useState } from "react";
import {
  User,
  Mail,
  Shield,
  Briefcase,
  BookOpen,
  CalendarCheck,
  CheckCircle,
  KeyRound,
  Sparkles,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import api from "../../services/api";
import { getMySubjects } from "../../services/subjectService";

function FacultyProfile() {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [stats, setStats] = useState({ totalStudents: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProfileData = async () => {
      try {
        setLoading(true);
        const [subjData, studentsRes] = await Promise.allSettled([
          getMySubjects(),
          api.get("/faculty/students/"),
        ]);

        if (subjData.status === "fulfilled" && subjData.value) {
          const list = Array.isArray(subjData.value)
            ? subjData.value
            : subjData.value.results || [];
          setSubjects(list);
        }

        const totalSt =
          studentsRes.status === "fulfilled" && Array.isArray(studentsRes.value.data)
            ? studentsRes.value.data.length
            : 0;

        setStats({ totalStudents: totalSt });
      } catch (err) {
        console.error("Profile load error:", err);
      } finally {
        setLoading(false);
      }
    };

    loadProfileData();
  }, []);

  const fullName =
    user?.first_name || user?.last_name
      ? `${user?.first_name || ""} ${user?.last_name || ""}`.trim()
      : user?.username || "Faculty Member";

  const permissions = [
    { title: "Mark Daily Attendance", enabled: true, desc: "Manual, QR-Code and CR delegation access." },
    { title: "Live Classroom Broadcast", enabled: true, desc: "Create interactive live lecture sessions." },
    { title: "Daily Diary Logs", enabled: true, desc: "Record syllabus entries and homework assignments." },
    { title: "Academic Reporting", enabled: true, desc: "Export student records and lecture analytics." },
  ];

  return (
    <div className="space-y-7">
      {/* Header Profile Hero Card */}
      <Card className="!p-8 overflow-hidden relative">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="relative shrink-0">
            <img
              src={`https://ui-avatars.com/api/?name=${encodeURIComponent(
                fullName
              )}&background=059669&color=fff&size=160&bold=true`}
              alt={fullName}
              className="h-24 w-24 rounded-3xl ring-4 ring-emerald-500/20 shadow-xl object-cover"
            />
            <span className="absolute bottom-1 right-1 h-5 w-5 rounded-full bg-emerald-500 ring-4 ring-white" />
          </div>

          <div className="space-y-2 flex-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 border border-emerald-200">
              <Sparkles size={13} />
              <span>Verified Faculty Account</span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
              {fullName}
            </h1>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
              <span className="flex items-center gap-1">
                <Briefcase size={14} className="text-emerald-600" />
                <span>Faculty / Educator</span>
              </span>
              <span className="flex items-center gap-1">
                <Mail size={14} className="text-emerald-600" />
                <span>{user?.email || "No email on record"}</span>
              </span>
              <span className="flex items-center gap-1">
                <Shield size={14} className="text-emerald-600" />
                <span>Role: {user?.role || "FACULTY"}</span>
              </span>
            </div>
          </div>
        </div>
      </Card>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <Card className="p-6">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Assigned Students
          </p>
          <h2 className="mt-2 text-3xl font-extrabold text-slate-800">
            {loading ? "—" : stats.totalStudents}
          </h2>
          <p className="mt-1 text-xs text-slate-500">Active class roster</p>
        </Card>

        <Card className="p-6">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Active Courses
          </p>
          <h2 className="mt-2 text-3xl font-extrabold text-slate-800">
            {loading ? "—" : subjects.length}
          </h2>
          <p className="mt-1 text-xs text-slate-500">Assigned curriculum subjects</p>
        </Card>

        <Card className="p-6">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Enrolled Students
          </p>
          <h2 className="mt-2 text-3xl font-extrabold text-emerald-600">
            {loading ? "—" : stats.totalStudents}
          </h2>
          <p className="mt-1 text-xs text-slate-500">Active class roster</p>
        </Card>
      </div>

      {/* Two Column Layout: Assigned Subjects & Granted Permissions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Assigned Subjects */}
        <Card
          title="Assigned Subjects"
          subtitle="Courses currently in your teaching schedule."
          className="!p-6"
        >
          {loading ? (
            <p className="text-sm text-slate-400">Loading courses...</p>
          ) : subjects.length === 0 ? (
            <div className="py-6 text-center">
              <BookOpen size={36} className="mx-auto text-slate-300" />
              <p className="mt-2 text-sm text-slate-500">No subjects assigned yet.</p>
            </div>
          ) : (
            <div className="space-y-3 mt-4">
              {subjects.map((sub) => (
                <div
                  key={sub.id}
                  className="flex items-center justify-between rounded-xl bg-slate-50 p-3.5 border border-slate-100"
                >
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-emerald-100 p-2 text-emerald-700">
                      <BookOpen size={18} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-800">{sub.name}</p>
                      <p className="text-xs text-slate-500">
                        Code: {sub.code || "—"} • Sem {sub.semester || "—"}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-slate-600 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                    {sub.department || "General"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* System Privileges & Permissions */}
        <Card
          title="Portal Privileges"
          subtitle="Security clearances active for this session."
          className="!p-6"
        >
          <div className="space-y-3.5 mt-4">
            {permissions.map((perm) => (
              <div
                key={perm.title}
                className="flex items-start gap-3 rounded-xl bg-white p-3 border border-slate-100 shadow-2xs"
              >
                <div className="mt-0.5 rounded-lg bg-emerald-50 p-1.5 text-emerald-600">
                  <CheckCircle size={16} />
                </div>
                <div className="flex-1">
                  <h4 className="text-xs font-bold text-slate-800">{perm.title}</h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">{perm.desc}</p>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
                  Active
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

export default FacultyProfile;

