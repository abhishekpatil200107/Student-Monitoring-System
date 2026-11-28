import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Award,
  Users,
  TrendingUp,
  AlertTriangle,
  ArrowUpRight,
  Sparkles,
  Trophy,
  Target,
  RefreshCw,
} from "lucide-react";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import { getPerformanceDashboard } from "../../services/performanceService";
import PerformanceChart from "../../components/dashboard/PerformanceChart";

function PerformanceDashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const result = await getPerformanceDashboard();
      setData(result);
    } catch (err) {
      console.error("Performance dashboard error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading || !data) {
    return (
      <div className="py-20 text-center text-slate-400">
        <div className="mx-auto h-9 w-9 animate-spin rounded-full border-3 border-indigo-600 border-t-transparent" />
        <p className="mt-3 text-sm font-medium text-slate-600">Loading performance data...</p>
      </div>
    );
  }

  const statCards = [
    {
      title: "Total Students",
      value: data.total_students || 0,
      subtext: "Assessed enrolled cohort",
      icon: Users,
      color: "bg-indigo-50 text-indigo-600 ring-indigo-500/20",
      valueColor: "text-slate-800",
    },
    {
      title: "Average Score",
      value: `${data.average_score || 0}%`,
      subtext: "Class mean grade",
      icon: Target,
      color: "bg-blue-50 text-blue-600 ring-blue-500/20",
      valueColor: "text-blue-700",
    },
    {
      title: "Highest Score",
      value: `${data.highest_score || 0}%`,
      subtext: "Cohort benchmark top mark",
      icon: Trophy,
      color: "bg-emerald-50 text-emerald-600 ring-emerald-500/20",
      valueColor: "text-emerald-700",
    },
    {
      title: "Lowest Score",
      value: `${data.lowest_score || 0}%`,
      subtext: "Support threshold point",
      icon: AlertTriangle,
      color: "bg-rose-50 text-rose-600 ring-rose-500/20",
      valueColor: "text-rose-700",
    },
  ];

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 border border-indigo-100">
            <Award size={13} />
            <span>Academic Performance Metrics</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
            Student Performance Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Comparative marks analytics, cohort top scorers, and academic intervention queues.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          icon={RefreshCw}
          onClick={loadDashboard}
          className="self-start sm:self-auto text-xs font-semibold"
        >
          Refresh Data
        </Button>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.title} className="!p-3.5 sm:!p-5 hover:border-slate-300 transition">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400 truncate">
                    {stat.title}
                  </p>
                  <h3 className={`mt-1 sm:mt-2 text-xl sm:text-3xl font-extrabold tracking-tight ${stat.valueColor}`}>
                    {stat.value}
                  </h3>
                  <p className="mt-0.5 sm:mt-1 text-[10px] sm:text-xs text-slate-500 truncate">{stat.subtext}</p>
                </div>
                <div className={`rounded-xl sm:rounded-2xl p-2.5 sm:p-3.5 ring-1 ${stat.color} shrink-0`}>
                  <Icon size={18} className="sm:w-[22px] sm:h-[22px]" />
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Top Performers and Weak Students Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Top Performers */}
        <Card
          title="Top Performers"
          subtitle="Highest cumulative scores across assessments."
          className="!p-6"
        >
          <div className="space-y-3 mt-4">
            {(data.top_students || []).length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No top performers records.</p>
            ) : (
              (data.top_students || []).map((student, index) => {
                const medals = ["🥇", "🥈", "🥉"];
                return (
                  <div
                    key={index}
                    className="flex items-center justify-between rounded-xl bg-emerald-50/60 p-3.5 border border-emerald-100 hover:bg-emerald-50 transition"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-lg">{medals[index] || `#${index + 1}`}</span>
                      <div>
                        <h4 className="text-sm font-bold text-slate-800">{student.name}</h4>
                        <p className="text-xs text-slate-500">Roll: {student.roll_no || "—"}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-extrabold text-white shadow-xs">
                        {student.score} pts
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Card>

        {/* Support Intervention */}
        <Card
          title="Needs Academic Support"
          subtitle="Students below class average requiring homework & mentoring interventions."
          className="!p-6"
        >
          <div className="space-y-3 mt-4">
            {(data.weak_students || []).length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">All students are at or above benchmark.</p>
            ) : (
              (data.weak_students || []).map((student, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between rounded-xl bg-rose-50/60 p-3.5 border border-rose-100 hover:bg-rose-50 transition"
                >
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-rose-100 p-2 text-rose-600">
                      <AlertTriangle size={16} />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-800">{student.name}</h4>
                      <p className="text-xs text-slate-500">Roll: {student.roll_no || "—"}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-rose-600 px-3 py-1 text-xs font-extrabold text-white shadow-xs">
                      {student.score} pts
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* Performance Distribution Chart Card */}
      <Card
        title="Comparative Marks Distribution"
        subtitle="Visual assessment scores across top performers."
        className="!p-6"
      >
        <PerformanceChart data={data.top_students || []} />
      </Card>
    </div>
  );
}

export default PerformanceDashboard;
