import React from "react";
import { Users, CheckCircle2, XCircle, Clock } from "lucide-react";
import Card from "../ui/Card";

function AttendanceSummary({ attendance = [] }) {
  const total = attendance.length;
  const present = attendance.filter((item) => item.status === "Present").length;
  const absent = attendance.filter((item) => item.status === "Absent").length;

  const presentPercent = total > 0 ? Math.round((present / total) * 100) : 0;
  const absentPercent = total > 0 ? Math.round((absent / total) * 100) : 0;

  const metrics = [
    {
      title: "Total Records",
      value: total,
      subtext: "Logged entries",
      icon: Users,
      color: "bg-indigo-50 text-indigo-600 ring-indigo-500/20",
      valueColor: "text-slate-800",
    },
    {
      title: "Present",
      value: present,
      subtext: `${presentPercent}% attendance`,
      icon: CheckCircle2,
      color: "bg-emerald-50 text-emerald-600 ring-emerald-500/20",
      valueColor: "text-emerald-700",
    },
    {
      title: "Absent",
      value: absent,
      subtext: `${absentPercent}% marked absent`,
      icon: XCircle,
      color: "bg-rose-50 text-rose-600 ring-rose-500/20",
      valueColor: "text-rose-700",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
      {metrics.map((metric) => {
        const Icon = metric.icon;
        return (
          <Card key={metric.title} className="!p-3.5 sm:!p-5 hover:border-slate-300 transition">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400 truncate">
                  {metric.title}
                </p>
                <h3 className={`mt-1 sm:mt-2 text-xl sm:text-3xl font-extrabold tracking-tight ${metric.valueColor}`}>
                  {metric.value}
                </h3>
                <p className="mt-0.5 sm:mt-1 text-[10px] sm:text-xs text-slate-500 truncate">{metric.subtext}</p>
              </div>
              <div className={`rounded-xl sm:rounded-2xl p-2.5 sm:p-3.5 ring-1 ${metric.color} shrink-0`}>
                <Icon size={18} className="sm:w-[22px] sm:h-[22px]" />
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

export default AttendanceSummary;
