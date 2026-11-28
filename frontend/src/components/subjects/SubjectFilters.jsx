import React from "react";
import { Search, X, Filter } from "lucide-react";

function SubjectFilters({
  search,
  setSearch,
  semester,
  setSemester,
}) {
  const semesters = ["All", "1", "2", "3", "4", "5", "6", "7", "8"];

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
          placeholder="Search subjects by name, code, department..."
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

      {/* Semester Chips for Desktop / Select for Mobile */}
      <div className="flex w-full sm:w-auto items-center gap-2 shrink-0">
        <span className="hidden items-center gap-1.5 text-xs font-semibold text-slate-400 lg:inline-flex">
          <Filter size={13} />
          <span>Semester:</span>
        </span>

        {/* Desktop Buttons */}
        <div className="hidden sm:inline-flex items-center gap-1 overflow-x-auto p-1 bg-slate-100/80 rounded-xl border border-slate-200/60 max-w-full">
          {semesters.map((sem) => {
            const isAll = sem === "All";
            const isActive = isAll ? !semester : String(semester) === sem;
            return (
              <button
                key={sem}
                type="button"
                onClick={() => setSemester(isAll ? "" : sem)}
                style={{ minHeight: 0 }}
                className={`inline-flex items-center justify-center rounded-lg px-2 py-1 text-xs font-semibold transition cursor-pointer whitespace-nowrap h-7 sm:h-8 ${isActive
                  ? "bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/80"
                  : "text-slate-600 hover:text-slate-900 hover:bg-white/50"
                  }`}
              >
                {isAll ? "All" : `Sem ${sem}`}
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
            value={semester}
            onChange={(e) => setSemester(e.target.value)}
            className="h-10 w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-8 text-xs font-semibold text-slate-700 shadow-2xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100 cursor-pointer"
          >
            <option value="">Filter Semester: All</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
              <option key={s} value={String(s)}>
                Semester {s}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}

export default SubjectFilters;
