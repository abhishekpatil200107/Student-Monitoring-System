import React from "react";
import { Plus, Download, ClipboardCheck, Calendar } from "lucide-react";
import Button from "../ui/Button";

function AttendanceHeader({ onAdd, onManageHolidays }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 border border-indigo-100">
          <ClipboardCheck size={13} />
          <span>Attendance Control</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
          Attendance Management
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Monitor daily attendance logs, verify present ratio, and manage college holidays & off days.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
        <Button
          variant="secondary"
          size="sm"
          icon={Calendar}
          onClick={onManageHolidays}
          className="text-xs font-semibold text-slate-700 hover:text-indigo-600"
        >
          College Holidays / Off Days
        </Button>

        <Button
          variant="secondary"
          size="sm"
          icon={Download}
          onClick={() => {
            window.print();
          }}
          className="text-xs font-semibold"
        >
          Export
        </Button>

        <Button
          variant="primary"
          size="sm"
          icon={Plus}
          onClick={onAdd}
          className="text-xs font-semibold shadow-sm"
        >
          Mark Attendance
        </Button>
      </div>
    </div>
  );
}

export default AttendanceHeader;
