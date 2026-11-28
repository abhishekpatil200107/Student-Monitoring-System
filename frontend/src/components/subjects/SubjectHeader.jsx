import React from "react";
import { Plus, BookOpen } from "lucide-react";
import Button from "../ui/Button";

function SubjectHeader({ onAdd }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
      <div>
        <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 border border-indigo-100">
          <BookOpen size={13} />
          <span>Curriculum Modules</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
          Subject Management
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Configure courses, academic credits, department schemes, and instructor allocations.
        </p>
      </div>

      <Button
        variant="primary"
        size="sm"
        icon={Plus}
        onClick={onAdd}
        className="text-xs font-semibold self-start sm:self-auto shadow-sm"
      >
        Add Subject
      </Button>
    </div>
  );
}

export default SubjectHeader;
