import React from "react";
import {
  Pencil,
  Trash2,
  Phone,
  Mail,
  Building2,
  Briefcase,
  KeyRound,
  BookOpen,
  CheckCircle2,
  Layers,
  Send,
} from "lucide-react";
import Badge from "../ui/Badge";

function FacultyRow({
  faculty,
  onEdit,
  onDelete,
  onInvite,
  onResendMail,
  onAssignCourses,
}) {
  const accountStatus = faculty.account_status || (faculty.status === "Active" ? "ACTIVE" : "PENDING");
  const subjectsCount = faculty.subjects_count || 0;
  const classesCount = faculty.assigned_classes?.length || faculty.assigned_classes_details?.length || 0;

  const departmentsList =
    Array.isArray(faculty.departments_details) && faculty.departments_details.length > 0
      ? faculty.departments_details.map((d) => d.code || d.name)
      : faculty.department
      ? faculty.department.split(",").map((s) => s.trim()).filter(Boolean)
      : ["General"];

  const handleResend = () => {
    if (onResendMail) onResendMail(faculty);
    else if (onInvite) onInvite(faculty);
  };

  return (
    <tr className="hover:bg-slate-50/80 transition group">
      {/* Employee ID */}
      <td className="px-3 sm:px-5 py-3 sm:py-4 font-mono font-bold text-slate-800 text-xs sm:text-sm whitespace-nowrap">
        {faculty.employee_id || "FAC"}
      </td>

      {/* Name and Email with Avatar */}
      <td className="px-3 sm:px-5 py-3 sm:py-4 whitespace-nowrap">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <img
            src={`https://ui-avatars.com/api/?name=${encodeURIComponent(
              faculty.name || faculty.email
            )}&background=059669&color=fff&bold=true`}
            alt={faculty.name || "Faculty"}
            className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl ring-2 ring-emerald-500/20 shrink-0"
          />
          <div className="min-w-0">
            <p className="truncate text-xs sm:text-sm font-bold text-slate-800">
              {faculty.name || <span className="italic text-slate-400 font-normal">Pending Setup</span>}
            </p>
            <p className="flex items-center gap-1 text-[11px] text-slate-400 truncate max-w-[150px] sm:max-w-none">
              <Mail size={11} /> {faculty.email || "No email"}
            </p>
          </div>
        </div>
      </td>

      {/* Department */}
      <td className="px-3 sm:px-5 py-3 sm:py-4 whitespace-nowrap">
        <div className="flex flex-wrap items-center gap-1 max-w-[220px]">
          {departmentsList.map((deptName, idx) => (
            <span
              key={idx}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold text-xs border border-slate-200"
            >
              <Building2 size={11} className="text-slate-400" />
              {deptName}
            </span>
          ))}
        </div>
      </td>

      {/* Assigned Classes & Subjects */}
      <td className="px-3 sm:px-5 py-3 sm:py-4 whitespace-nowrap">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[11px] border border-indigo-200">
              <Layers size={10} /> {classesCount} class{classesCount === 1 ? "" : "es"}
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] border border-emerald-200">
              <BookOpen size={10} /> {subjectsCount} subject{subjectsCount === 1 ? "" : "s"}
            </span>
          </div>
          {classesCount === 0 && subjectsCount === 0 && (
            <span className="text-[10px] text-amber-600 font-medium">Needs Admin Allocation</span>
          )}
        </div>
      </td>

      {/* Phone */}
      <td className="px-3 sm:px-5 py-3 sm:py-4 text-xs text-slate-600 whitespace-nowrap">
        {faculty.phone ? (
          <span className="flex items-center gap-1 font-mono text-slate-700">
            <Phone size={12} className="text-slate-400" /> {faculty.phone}
          </span>
        ) : (
          <span className="text-slate-400">—</span>
        )}
      </td>

      {/* Status */}
      <td className="px-3 sm:px-5 py-3 sm:py-4 whitespace-nowrap">
        {accountStatus === "ACTIVE" ? (
          <Badge color="emerald" size="sm" dot={true}>
            Active
          </Badge>
        ) : accountStatus === "EMAIL_VERIFIED" ? (
          <Badge color="blue" size="sm" dot={true}>
            Email Verified
          </Badge>
        ) : accountStatus === "INVITED" ? (
          <Badge color="amber" size="sm" dot={true}>
            Invited
          </Badge>
        ) : (
          <Badge color="slate" size="sm" dot={true}>
            {faculty.status || "Pending"}
          </Badge>
        )}
      </td>

      {/* Actions */}
      <td className="px-3 sm:px-5 py-3 sm:py-4 text-right whitespace-nowrap">
        <div className="flex items-center justify-end gap-1.5">
          {/* Assign Course & Classes Modal Trigger */}
          <button
            type="button"
            onClick={() => onAssignCourses && onAssignCourses(faculty)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition cursor-pointer"
            title="Assign Subject, Semester, Division, Class"
          >
            <BookOpen size={13} />
            <span className="hidden sm:inline">Assign</span>
          </button>

          {/* Resend Verification Mail */}
          <button
            type="button"
            onClick={handleResend}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 transition cursor-pointer"
            title="Resend verification mail to faculty"
          >
            <Mail size={13} />
            <span className="hidden md:inline">Resend Mail</span>
          </button>

          {/* Edit */}
          <button
            type="button"
            onClick={() => onEdit && onEdit(faculty)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer"
            title="Edit Faculty"
          >
            <Pencil size={14} />
          </button>

          {/* Delete */}
          <button
            type="button"
            onClick={() => onDelete && onDelete(faculty.id)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
            title="Delete Faculty"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </td>
    </tr>
  );
}

export default FacultyRow;
