import React from "react";
import { Plus, Users, Building2 } from "lucide-react";
import Button from "../ui/Button";

function FacultyHeader({ onAdd }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
      <div>
        <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-100">
          <Users size={13} />
          <span>Academic Staff</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
          Faculty Directory
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage faculty invitations, email verification, department roles (MBA, MCA, BBA, BCA, CSE), and teaching allocations.
        </p>
      </div>

      <div className="flex items-center gap-2.5 self-start sm:self-auto">
        <Button
          type="button"
          variant="primary"
          size="sm"
          icon={Plus}
          onClick={onAdd}
          className="text-xs font-semibold shadow-sm"
        >
          Add Faculty
        </Button>
      </div>
    </div>
  );
}

export default FacultyHeader;
