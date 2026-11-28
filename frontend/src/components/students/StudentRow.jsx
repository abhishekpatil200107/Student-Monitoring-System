import React from "react";
import { useNavigate } from "react-router-dom";
import { Eye, Pencil, Trash2, FileText, Mail } from "lucide-react";
import Badge from "../ui/Badge";

function StudentRow({ student, onDelete, onEdit, onView, onResendInvite }) {
  const navigate = useNavigate();

  return (
    <tr className="hover:bg-slate-50/80 transition group">
      {/* Roll No */}
      <td className="px-3 sm:px-5 py-3 sm:py-4 font-mono font-bold text-slate-800 text-xs sm:text-sm whitespace-nowrap">
        {student.roll_no}
      </td>

      {/* Student Details */}
      <td className="px-3 sm:px-5 py-3 sm:py-4 whitespace-nowrap">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <img
            src={`https://ui-avatars.com/api/?name=${encodeURIComponent(
              student.name
            )}&background=2563eb&color=fff&bold=true`}
            alt={student.name}
            className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl ring-2 ring-blue-500/20 shrink-0"
          />
          <div className="min-w-0">
            <p className="truncate text-xs sm:text-sm font-bold text-slate-800">
              {student.name}
            </p>
            {student.email ? (
              <p className="flex items-center gap-1 text-[11px] text-slate-400 truncate max-w-[150px] sm:max-w-none">
                <Mail size={11} /> {student.email}
              </p>
            ) : (
              <p className="text-[11px] text-slate-400">Student</p>
            )}
          </div>
        </div>
      </td>

      {/* Department */}
      <td className="px-3 sm:px-5 py-3 sm:py-4 text-xs font-semibold text-slate-600 whitespace-nowrap">
        <span className="bg-slate-100 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg">
          {student.department || "General"}
        </span>
      </td>

      {/* Year */}
      <td className="px-3 sm:px-5 py-3 sm:py-4 whitespace-nowrap">
        <span className="rounded-lg bg-blue-50 px-2 py-0.5 sm:px-2.5 sm:py-1 text-xs font-bold text-blue-700 border border-blue-100">
          {student.year || "Year 1"}
        </span>
      </td>

      {/* Attendance */}
      <td className="px-3 sm:px-5 py-3 sm:py-4 whitespace-nowrap">
        <span className="font-bold text-xs sm:text-sm text-emerald-700">
          {student.attendance !== undefined ? `${student.attendance}%` : "—"}
        </span>
      </td>

      {/* Approval Status */}
      <td className="px-3 sm:px-5 py-3 sm:py-4 whitespace-nowrap">
        {student.account_status === "ACTIVE" ? (
          <Badge color="emerald" size="sm" dot={true}>
            Active
          </Badge>
        ) : student.account_status === "EMAIL_VERIFIED" ? (
          <Badge color="blue" size="sm" dot={true}>
            Email Verified
          </Badge>
        ) : student.account_status === "INVITED" ? (
          <Badge color="amber" size="sm" dot={true}>
            Invited
          </Badge>
        ) : (
          <Badge
            color={
              student.approval_status === "APPROVED"
                ? "emerald"
                : student.approval_status === "REJECTED"
                ? "rose"
                : "amber"
            }
            size="sm"
            dot={true}
          >
            {student.approval_status || "PENDING"}
          </Badge>
        )}
      </td>

      {/* Actions */}
      <td className="px-3 sm:px-5 py-3 sm:py-4 text-right whitespace-nowrap">
        <div className="flex items-center justify-end gap-1">
          {/* Resend Verification Email */}
          {onResendInvite && (
            <button
              type="button"
              onClick={() => onResendInvite(student)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-blue-50 hover:text-blue-600 transition cursor-pointer"
              title="Resend Verification Email"
            >
              <Mail size={15} />
            </button>
          )}

          {/* View Report */}
          <button
            type="button"
            onClick={() => navigate(`/admin/student-report/${student.id}`)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 transition cursor-pointer"
            title="Comprehensive Report"
          >
            <FileText size={15} />
          </button>

          {/* View */}
          <button
            type="button"
            onClick={() => onView && onView(student)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-blue-50 hover:text-blue-600 transition cursor-pointer"
            title="Quick View"
          >
            <Eye size={15} />
          </button>

          {/* Edit */}
          <button
            type="button"
            onClick={() => onEdit && onEdit(student)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-amber-50 hover:text-amber-600 transition cursor-pointer"
            title="Edit Details"
          >
            <Pencil size={15} />
          </button>

          {/* Delete */}
          <button
            type="button"
            onClick={() => onDelete && onDelete(student.id)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
            title="Delete Student"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </td>
    </tr>
  );
}

export default StudentRow;
