import {
  FileText,
  BookOpen,
  Code2,
  CalendarCheck,
  BarChart3,
  Users,
  Sparkles,
} from "lucide-react";
import ReportCard from "../../components/reports/ReportCard";

function Reports() {
  return (
    <div className="space-y-7">
      {/* Header */}
      <div>
        <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 border border-indigo-100">
          <Sparkles size={13} />
          <span>Institutional Analytics</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
          Reports Center
        </h1>
        <p className="mt-1 text-sm text-slate-500 max-w-2xl">
          Generate, inspect, and export comprehensive academic reports, attendance logs, and performance metrics across the college.
        </p>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <ReportCard
          title="Student Performance"
          description="Detailed performance dossier, GPA tracking, and attendance of every enrolled student."
          icon={Users}
          button="Open Dossiers"
          to="/admin/students"
          badge="Core"
        />

        <ReportCard
          title="Daily Learning Diary"
          description="Home study logs, homework submissions, and syllabus tracking diary."
          icon={BookOpen}
          button="Open Diary"
          to="/admin/daily-diary"
          badge="Academics"
        />

        <ReportCard
          title="Coding Reports"
          description="LeetCode, HackerRank, and competitive programming progress tracking."
          icon={Code2}
          button="View Coding"
          to="/admin/coding"
          badge="Technical"
        />

        <ReportCard
          title="Attendance Analytics"
          description="Institutional attendance percentages, departmental graphs, and trend charts."
          icon={CalendarCheck}
          button="View Analytics"
          to="/admin/attendance-dashboard"
          badge="Real-time"
        />

        <ReportCard
          title="Performance Dashboard"
          description="Scoring charts, grade distribution bell curves, and comparative analysis."
          icon={BarChart3}
          button="Open Dashboard"
          to="/admin/performance"
          badge="Metrics"
        />

        <ReportCard
          title="Classroom Lecture Archives"
          description="Archived live lectures, student participation ratings, and downloadable PDFs."
          icon={FileText}
          button="View Archives"
          to="/admin/history"
          badge="PDF Reports"
        />
      </div>
    </div>
  );
}

export default Reports;
