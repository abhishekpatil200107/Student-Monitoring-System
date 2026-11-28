import React from "react";
import { Trash2, Calendar, Building2, BookOpen } from "lucide-react";
import Badge from "../ui/Badge";

function AttendanceRow({ attendance, onDelete }) {
  const statusColorMap = {
    Present: "emerald",
    Absent: "rose",
  };

  const studentName = attendance.student_name || "Unknown Student";
  const subjectName = attendance.subject_name || (attendance.subject ? `Subject #${attendance.subject}` : "General Subject");

  return (
    <tr className="hover:bg-slate-50/80 transition group">
      {/* Student Details with Avatar */}
      <td className="px-3 sm:px-5 py-3 sm:py-4 whitespace-nowrap">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <img
            src={`https://ui-avatars.com/api/?name=${encodeURIComponent(
              studentName
            )}&background=4f46e5&color=fff&bold=true`}
            alt={studentName}
            className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl ring-1 ring-slate-200 shrink-0"
          />
          <div className="min-w-0">
            <p className="truncate text-xs sm:text-sm font-bold text-slate-800">
              {studentName}
            </p>
            <p className="text-[11px] sm:text-xs text-slate-400">
              {attendance.roll_no ? `Roll: ${attendance.roll_no}` : "Student"}
            </p>
          </div>
        </div>
      </td>

      {/* Subject */}
      <td className="px-3 sm:px-5 py-3 sm:py-4 whitespace-nowrap">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
          <BookOpen size={14} className="text-indigo-500 shrink-0" />
          <span className="truncate max-w-[140px] sm:max-w-[180px]">{subjectName}</span>
          {attendance.subject_code && (
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-mono font-bold text-slate-600">
              {attendance.subject_code}
            </span>
          )}
        </div>
      </td>

      {/* Department */}
      <td className="px-3 sm:px-5 py-3 sm:py-4 whitespace-nowrap">
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
          <Building2 size={13} className="text-slate-400 shrink-0" />
          <span>{attendance.department || "General"}</span>
        </div>
      </td>

      {/* Date */}
      <td className="px-3 sm:px-5 py-3 sm:py-4 whitespace-nowrap">
        <div className="flex items-center gap-1.5 text-xs text-slate-600">
          <Calendar size={13} className="text-slate-400 shrink-0" />
          <span>{attendance.date || "Today"}</span>
        </div>
      </td>

      {/* Status Badge */}
      <td className="px-3 sm:px-5 py-3 sm:py-4 whitespace-nowrap">
        <Badge
          color={statusColorMap[attendance.status] || "slate"}
          size="sm"
          dot={true}
        >
          {attendance.status}
        </Badge>
      </td>

      {/* Actions */}
      <td className="px-3 sm:px-5 py-3 sm:py-4 text-right whitespace-nowrap">
        <button
          type="button"
          onClick={() => onDelete && onDelete(attendance.id)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
          title="Delete attendance log"
        >
          <Trash2 size={15} />
        </button>
      </td>
    </tr>
  );
}

export default AttendanceRow;
