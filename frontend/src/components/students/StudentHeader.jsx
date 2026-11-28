import React from "react";
import { Plus, Download, GraduationCap } from "lucide-react";
import Button from "../ui/Button";

function StudentHeader({ onAdd }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
      <div>
        <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 border border-blue-100">
          <GraduationCap size={13} />
          <span>Student Directory</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
          Students Management
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage enrolled students, academic tracking, and individual progress reports.
        </p>
      </div>

      <div className="flex items-center gap-2.5 self-start sm:self-auto">
        <Button
          variant="secondary"
          size="sm"
          icon={Download}
          onClick={() => window.print()}
          className="text-xs font-semibold"
        >
          Export List
        </Button>

        <Button
          variant="primary"
          size="sm"
          icon={Plus}
          onClick={onAdd}
          className="text-xs font-semibold shadow-sm"
        >
          Add Student
        </Button>
      </div>
    </div>
  );
}

export default StudentHeader;
