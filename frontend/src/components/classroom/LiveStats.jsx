import React, { useEffect, useState } from "react";
import {
  Users,
  CheckCircle2,
  Mic,
  PenTool,
  Code2,
  BookOpen,
  Award,
  Activity,
  Sparkles,
  Presentation,
  FlaskConical,
  Layers,
  Star,
  HelpCircle,
} from "lucide-react";
import Card from "../ui/Card";
import { getDashboardStats } from "../../services/dashboardService";
import { getCriterionScore } from "../../utils/rubricUtils";

function LiveStats({ criteria = [], activities = [] }) {
  const [stats, setStats] = useState({
    total_students: 0,
    present: 0,
    oral_answers: 0,
    written_answers: 0,
    coding_answers: 0,
    homework_completed: 0,
    average_score: 0,
    active_students: 0,
  });

  useEffect(() => {
    loadStats();
    const timer = setInterval(loadStats, 6000);
    return () => clearInterval(timer);
  }, []);

  const loadStats = async () => {
    try {
      const data = await getDashboardStats();
      if (data) setStats(data);
    } catch (error) {
      console.error("Live stats error:", error);
    }
  };

  // Helper to choose appropriate icon and color theme for any criterion
  const getCriterionTheme = (c) => {
    const id = (c.id || "").toLowerCase();
    const name = (c.name || "").toLowerCase();

    if (id === "attendance" || name.includes("attend")) {
      return {
        icon: CheckCircle2,
        color: "bg-emerald-50 text-emerald-600 ring-emerald-500/20",
        badge: "bg-emerald-100 text-emerald-800",
      };
    }
    if (id === "coding" || name.includes("cod") || name.includes("program") || name.includes("algo")) {
      return {
        icon: Code2,
        color: "bg-blue-50 text-blue-600 ring-blue-500/20",
        badge: "bg-blue-100 text-blue-800",
      };
    }
    if (id === "homework" || name.includes("homework") || name.includes("assign")) {
      return {
        icon: BookOpen,
        color: "bg-teal-50 text-teal-600 ring-teal-500/20",
        badge: "bg-teal-100 text-teal-800",
      };
    }
    if (id === "oral" || name.includes("oral") || name.includes("viva")) {
      return {
        icon: Mic,
        color: "bg-purple-50 text-purple-600 ring-purple-500/20",
        badge: "bg-purple-100 text-purple-800",
      };
    }
    if (id === "written" || name.includes("written") || name.includes("note")) {
      return {
        icon: PenTool,
        color: "bg-amber-50 text-amber-600 ring-amber-500/20",
        badge: "bg-amber-100 text-amber-800",
      };
    }
    if (name.includes("present") || name.includes("pitch") || name.includes("demo")) {
      return {
        icon: Presentation,
        color: "bg-violet-50 text-violet-600 ring-violet-500/20",
        badge: "bg-violet-100 text-violet-800",
      };
    }
    if (name.includes("quiz") || name.includes("test")) {
      return {
        icon: HelpCircle,
        color: "bg-rose-50 text-rose-600 ring-rose-500/20",
        badge: "bg-rose-100 text-rose-800",
      };
    }
    if (name.includes("lab") || name.includes("practical") || name.includes("experiment")) {
      return {
        icon: FlaskConical,
        color: "bg-cyan-50 text-cyan-600 ring-cyan-500/20",
        badge: "bg-cyan-100 text-cyan-800",
      };
    }
    if (name.includes("project")) {
      return {
        icon: Layers,
        color: "bg-indigo-50 text-indigo-600 ring-indigo-500/20",
        badge: "bg-indigo-100 text-indigo-800",
      };
    }
    if (id === "soft_skills" || name.includes("soft") || name.includes("conduct")) {
      return {
        icon: Star,
        color: "bg-amber-50 text-amber-600 ring-amber-500/20",
        badge: "bg-amber-100 text-amber-800",
      };
    }
    return {
      icon: Sparkles,
      color: "bg-indigo-50 text-indigo-600 ring-indigo-500/20",
      badge: "bg-indigo-100 text-indigo-800",
    };
  };

  const hasActivities = activities && activities.length > 0;
  const totalStudents = hasActivities ? activities.length : stats.total_students || 0;
  const presentStudents = hasActivities
    ? activities.filter((a) => a.attendance === "Present").length
    : stats.present || 0;

  const averageScore = hasActivities
    ? Math.round(
        activities.reduce((sum, a) => sum + (Number(a.participation_score) || 0), 0) /
          activities.length
      )
    : stats.average_score || 0;

  // Build cards dynamically from active criteria ONLY
  const dynamicCards = [];

  // 1. Always include Enrolled Total
  dynamicCards.push({
    key: "enrolled",
    title: "Enrolled Roster",
    value: totalStudents,
    subtitle: `${presentStudents} present today`,
    icon: Users,
    color: "bg-blue-50 text-blue-600 ring-blue-500/20",
    badge: null,
  });

  // 2. Add each configured assessment criterion
  if (criteria && criteria.length > 0) {
    criteria.forEach((c) => {
      const theme = getCriterionTheme(c);
      const maxMarks = Number(c.max_marks || 0);

      // Compute student performance for this criterion
      let completedCount = 0;
      let totalMarksEarned = 0;

      if (hasActivities) {
        activities.forEach((act) => {
          const score = getCriterionScore(act, c);
          if (score > 0) {
            completedCount++;
            totalMarksEarned += score;
          }
        });
      }

      const avgMarksEarned =
        hasActivities && activities.length > 0
          ? Math.round((totalMarksEarned / activities.length) * 10) / 10
          : 0;

      dynamicCards.push({
        key: c.id,
        title: c.name,
        value: hasActivities ? `${completedCount}` : "0",
        subtitle: hasActivities
          ? `${completedCount}/${totalStudents} done • Avg ${avgMarksEarned} pts`
          : `Max: ${maxMarks} pts`,
        icon: theme.icon,
        color: theme.color,
        badge: `${maxMarks} pts`,
      });
    });
  } else {
    // Fallback if no criteria loaded yet
    dynamicCards.push({
      key: "attending",
      title: "Attending",
      value: presentStudents,
      subtitle: `${totalStudents} enrolled`,
      icon: CheckCircle2,
      color: "bg-emerald-50 text-emerald-600 ring-emerald-500/20",
      badge: "10 pts",
    });
  }

  // 3. Always include Class Average Score
  dynamicCards.push({
    key: "avg_score",
    title: "Class Average",
    value: `${averageScore}%`,
    subtitle: hasActivities ? "Live participation" : "Historical average",
    icon: Award,
    color: "bg-rose-50 text-rose-600 ring-rose-500/20",
    badge: "Live",
  });

  return (
    <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {dynamicCards.map((card) => {
        const Icon = card.icon;
        return (
          <Card
            key={card.key}
            className="!p-4 hover:border-slate-300 transition shadow-2xs hover:shadow-xs flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-bold text-slate-700 leading-tight">
                  {card.title}
                </span>
                <div className={`rounded-xl p-2 ring-1 ${card.color} shrink-0`}>
                  <Icon size={14} />
                </div>
              </div>

              <div className="mt-2.5 flex items-baseline justify-between gap-2">
                <h3 className="text-2xl font-extrabold text-slate-800 tracking-tight">
                  {card.value}
                </h3>
                {card.badge && (
                  <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-600">
                    {card.badge}
                  </span>
                )}
              </div>
            </div>

            <p className="mt-1.5 text-[11px] font-medium text-slate-400 border-t border-slate-100 pt-1.5 truncate">
              {card.subtitle}
            </p>
          </Card>
        );
      })}
    </div>
  );
}

export default LiveStats;
