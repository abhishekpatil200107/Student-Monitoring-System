import React from "react";
import { Search, X, Filter } from "lucide-react";

function AttendanceFilters({
  search,
  setSearch,
  status,
  setStatus,
}) {
  const statuses = [
    { label: "All", value: "", color: "bg-slate-400" },
    { label: "Present", value: "Present", color: "bg-emerald-500" },
    { label: "Absent", value: "Absent", color: "bg-rose-500" },
  ];

  return (
    <div className="flex flex-col gap-3 border-b border-slate-200/80 bg-white/70 p-3 sm:p-4 backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between">
      {/* Search Input with Icon & Clear Action */}
      <div className="relative w-full sm:max-w-xs md:max-w-sm lg:max-w-md">
        <Search
          size={16}
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          type="text"
          placeholder="Search student by name, roll no, subject..."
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

      {/* Status Filter Chips for Tablet/Desktop & Dropdown for Mobile */}
      <div className="flex w-full sm:w-auto items-center gap-2 shrink-0">
        <span className="hidden items-center gap-1.5 text-xs font-semibold text-slate-400 lg:inline-flex">
          <Filter size={13} />
          <span>Status:</span>
        </span>

        {/* Desktop / Tablet Chip Button Group */}
        <div className="hidden sm:inline-flex items-center gap-1 p-1 bg-slate-100/80 rounded-xl border border-slate-200/60">
          {statuses.map((item) => {
            const isActive = status === item.value;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => setStatus(item.value)}
                style={{ minHeight: 0 }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer whitespace-nowrap h-7 sm:h-8 ${
                  isActive
                    ? "bg-white text-slate-900 shadow-xs ring-1 ring-slate-200/80"
                    : "text-slate-600 hover:text-slate-900 hover:bg-white/50"
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${item.color}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Mobile Full-width Select */}
        <div className="relative w-full sm:hidden">
          <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            <Filter size={14} />
          </div>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-10 w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-8 text-xs font-semibold text-slate-700 shadow-2xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100 cursor-pointer"
          >
            <option value="">Filter Status: All</option>
            <option value="Present">Present Only</option>
            <option value="Absent">Absent Only</option>
          </select>
        </div>
      </div>
    </div>
  );
}

export default AttendanceFilters;
