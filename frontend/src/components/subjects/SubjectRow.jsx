import React from "react";
import { BookOpen, Layers, Award, User, Building2, Trash2 } from "lucide-react";

function SubjectRow({
  subject,
  onDelete,
}) {
  return (
    <tr className="hover:bg-slate-50/80 transition group">
      {/* Code */}
      <td className="px-3 sm:px-5 py-3 sm:py-4 font-mono text-xs font-bold text-indigo-600 whitespace-nowrap">
        <span className="bg-indigo-50 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md border border-indigo-100">
          {subject.code || "SUB"}
        </span>
      </td>

      {/* Name */}
      <td className="px-3 sm:px-5 py-3 sm:py-4 whitespace-nowrap">
        <div className="flex items-center gap-2 sm:gap-2.5">
          <div className="rounded-lg bg-indigo-50 p-1.5 sm:p-2 text-indigo-600 ring-1 ring-indigo-500/20 shrink-0">
            <BookOpen size={16} />
          </div>
          <div>
            <p className="font-bold text-xs sm:text-sm text-slate-800">{subject.name}</p>
            <p className="text-[11px] text-slate-400">{subject.department || "General"}</p>
          </div>
        </div>
      </td>

      {/* Department */}
      <td className="px-3 sm:px-5 py-3 sm:py-4 text-xs font-semibold text-slate-600 whitespace-nowrap">
        <div className="flex items-center gap-1.5">
          <Building2 size={13} className="text-slate-400 shrink-0" />
          <span>{subject.department || "General"}</span>
        </div>
      </td>

      {/* Semester */}
      <td className="px-3 sm:px-5 py-3 sm:py-4 whitespace-nowrap">
        <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
          <Layers size={11} className="text-slate-400" />
          Sem {subject.semester}
        </span>
      </td>

      {/* Credits */}
      <td className="px-3 sm:px-5 py-3 sm:py-4 whitespace-nowrap">
        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
          <Award size={11} className="text-emerald-500" />
          {subject.credits || 0} Credits
        </span>
      </td>

      {/* Assigned Faculty */}
      <td className="px-3 sm:px-5 py-3 sm:py-4 text-xs text-slate-600 whitespace-nowrap">
        <div className="flex items-center gap-1.5">
          <User size={13} className="text-slate-400 shrink-0" />
          <span className="font-medium text-slate-700">
            {subject.faculty_name || subject.faculty || "Unassigned"}
          </span>
        </div>
      </td>

      {/* Class */}
      <td className="px-3 sm:px-5 py-3 sm:py-4 text-xs text-slate-500 whitespace-nowrap">
        {subject.class_name || subject.class_relation || "—"}
      </td>

      {/* Actions */}
      <td className="px-3 sm:px-5 py-3 sm:py-4 text-right whitespace-nowrap">
        <button
          type="button"
          onClick={() => onDelete && onDelete(subject.id)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
          title="Delete Subject"
        >
          <Trash2 size={15} />
        </button>
      </td>
    </tr>
  );
}

export default SubjectRow;
