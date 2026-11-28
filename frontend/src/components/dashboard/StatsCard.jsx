import React from "react";
import Card from "../ui/Card";
import {
  TrendingUp,
  Users,
  GraduationCap,
  CalendarCheck,
  Award,
  Sparkles,
} from "lucide-react";

import {
  FaUsers,
  FaUserGraduate,
  FaChalkboardTeacher,
  FaClipboardCheck,
} from "react-icons/fa";

const icons = {
  students: FaUserGraduate,
  faculty: FaChalkboardTeacher,
  attendance: FaClipboardCheck,
  users: FaUsers,
};

const colorThemes = {
  "bg-blue-600": "from-blue-600 to-indigo-600 shadow-blue-500/25 ring-blue-500/20 text-blue-600 bg-blue-50",
  "bg-emerald-600": "from-emerald-600 to-teal-600 shadow-emerald-500/25 ring-emerald-500/20 text-emerald-600 bg-emerald-50",
  "bg-amber-600": "from-amber-600 to-orange-600 shadow-amber-500/25 ring-amber-500/20 text-amber-600 bg-amber-50",
  "bg-purple-600": "from-purple-600 to-indigo-600 shadow-purple-500/25 ring-purple-500/20 text-purple-600 bg-purple-50",
  "bg-blue-500": "from-blue-500 to-indigo-600 shadow-blue-500/25 ring-blue-500/20 text-blue-600 bg-blue-50",
};

function StatsCard({
  title,
  value,
  icon,
  color = "bg-blue-600",
  subtitle = "vs last month",
}) {
  const Icon = icons[icon];
  const trend = { students: "+8.2%", faculty: "+4.6%", attendance: "+2.4%", users: "+11.9%" }[icon] || "+5.4%";
  const theme = colorThemes[color] || colorThemes["bg-blue-600"];

  return (
    <Card className="metric-card !p-4 sm:!p-5 group cursor-pointer relative overflow-hidden transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl border-slate-200/90 hover:border-indigo-300 bg-white">
      {/* Subtle background glow */}
      <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-slate-100/80 blur-2xl group-hover:scale-150 transition-transform duration-500" />

      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 truncate">
            {title}
          </p>

          <h2 className="mt-1.5 sm:mt-2.5 text-2xl sm:text-3xl font-black tracking-tight text-slate-800 group-hover:text-indigo-600 transition-colors">
            {value}
          </h2>
        </div>

        <div
          className={`flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-2xl bg-gradient-to-tr ${theme} text-white shadow-lg transition-all duration-300 group-hover:scale-110 group-hover:rotate-3 shrink-0 ring-4 ring-slate-50`}
        >
          {Icon ? <Icon className="text-lg sm:text-xl" /> : <Sparkles size={20} />}
        </div>
      </div>

      <div className="relative z-10 mt-3 sm:mt-4 flex items-center justify-between border-t border-slate-100 pt-2.5 sm:pt-3">
        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] sm:text-[11px] font-bold text-emerald-700 border border-emerald-200">
          <TrendingUp size={11} />
          <span>{trend}</span>
        </span>
        <span className="text-[10px] sm:text-xs text-slate-400 font-medium truncate">
          {subtitle}
        </span>
      </div>
    </Card>
  );
}

export default StatsCard;
