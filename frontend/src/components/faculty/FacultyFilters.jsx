import React from "react";
import { Search, X, Filter } from "lucide-react";

function FacultyFilters({
  search,
  setSearch,
  department,
  setDepartment,
}) {
  const departments = [
    { label: "All", value: "" },
    { label: "Computer", value: "Computer Engineering" },
    { label: "IT", value: "Information Technology" },
    { label: "AI & DS", value: "AI & DS" },
    { label: "Mechanical", value: "Mechanical" },
  ];

  return (
    <div className="flex flex-col gap-3 border-b border-slate-200/80 bg-white/70 p-3 sm:p-4 backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between">
      {/* Search Input */}
      <div className="relative w-full sm:max-w-xs md:max-w-sm lg:max-w-md">
        <Search
          size={16}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          type="text"
          placeholder="Search faculty by name, employee ID, email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-9 pr-8 text-xs sm:text-sm text-slate-800 placeholder-slate-400 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch("")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-600 transition cursor-pointer"
            title="Clear search"
          >
            <X size={13} />
          </button>
        )}
      </div>

      {/* Department Chips */}
      <div className="flex w-full sm:w-auto items-center gap-2 shrink-0">
        <span className="hidden items-center gap-1.5 text-xs font-semibold text-slate-400 lg:inline-flex">
          <Filter size={13} />
          <span>Department:</span>
        </span>

        {/* Desktop / Tablet Buttons */}
        <div className="hidden sm:inline-flex items-center gap-1 p-1 bg-slate-100/80 rounded-xl border border-slate-200/60 overflow-x-auto">
          {departments.map((dept) => {
            const isActive = dept.value === "" ? !department : department === dept.value || department === dept.label;
            return (
              <button
                key={dept.label}
                type="button"
                onClick={() => setDepartment(dept.value)}
                style={{ minHeight: 0 }}
                className={`inline-flex items-center justify-center rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer whitespace-nowrap h-7 sm:h-8 ${
                  isActive
                    ? "bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/80"
                    : "text-slate-600 hover:text-slate-900 hover:bg-white/50"
                }`}
              >
                {dept.label}
              </button>
            );
          })}
        </div>

        {/* Mobile Dropdown */}
        <div className="relative w-full sm:hidden">
          <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            <Filter size={14} />
          </div>
          <select
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="h-10 w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-8 text-xs font-semibold text-slate-700 shadow-2xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100 cursor-pointer"
          >
            <option value="">Filter Dept: All Departments</option>
            <option value="Computer Engineering">Computer Engineering</option>
            <option value="Information Technology">Information Technology</option>
            <option value="AI & DS">AI & DS</option>
            <option value="Mechanical">Mechanical</option>
          </select>
        </div>
      </div>
    </div>
  );
}

export default FacultyFilters;
