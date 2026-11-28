import { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ClipboardCheck,
  PieChart as PieIcon,
  Calendar,
  KeyRound,
  Download,
  Plus,
  RefreshCw,
  Trash2,
  AlertCircle,
  Users,
  CheckCircle2,
  XCircle,
  Check,
  X,
  BookOpen,
  Building2,
  Search,
  Filter,
  GraduationCap,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";

import {
  getAdminAttendanceRoster,
  getAttendanceAnalytics,
  getCollegeHolidays,
  createCollegeHoliday,
  deleteCollegeHoliday,
} from "../../services/attendanceService";
import { getDepartments } from "../../services/departmentService";
import { getSubjects } from "../../services/subjectService";
import { getFaculty } from "../../services/facultyService";
import {
  getAttendancePermissions,
  createAttendancePermission,
} from "../../services/attendancePermissionService";

import Card from "../../components/ui/Card";
import Table from "../../components/ui/Table";
import Button from "../../components/ui/Button";

import CollegeHolidayModal from "../../components/attendance/CollegeHolidayModal";
import AttendancePieChart from "../../components/dashboard/AttendancePieChart";
import DepartmentAttendanceChart from "../../components/dashboard/DepartmentAttendanceChart";
import AttendanceTrendChart from "../../components/dashboard/AttendanceTrendChart";

function Attendance({ defaultTab = "register" }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const currentTab = searchParams.get("tab") || defaultTab;
  const [activeTab, setActiveTab] = useState(currentTab);

  // Sync tab with URL search parameter
  useEffect(() => {
    const tabFromUrl = searchParams.get("tab");
    if (tabFromUrl && tabFromUrl !== activeTab) {
      setActiveTab(tabFromUrl);
    }
  }, [searchParams]);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  // ---------------------------------------------------------------------------
  // 1. DEPARTMENT & SUBJECT-SPECIFIC ATTENDANCE ROSTER
  // ---------------------------------------------------------------------------
  const [departments, setDepartments] = useState([]);
  const [allSubjects, setAllSubjects] = useState([]);
  const [selectedDepartment, setSelectedDepartment] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("");
  const [rosterStudents, setRosterStudents] = useState([]);
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [complianceFilter, setComplianceFilter] = useState(""); // "", "eligible", "at_risk"

  // Load initial departments and subjects
  const loadFilters = async () => {
    try {
      const [deptRes, subjRes] = await Promise.all([
        getDepartments(),
        getSubjects(),
      ]);
      setDepartments(Array.isArray(deptRes) ? deptRes : deptRes.results || []);
      setAllSubjects(Array.isArray(subjRes) ? subjRes : subjRes.results || []);
    } catch (err) {
      console.error("Failed to load departments/subjects:", err);
    }
  };

  useEffect(() => {
    loadFilters();
  }, []);

  // Filter subjects based on selected department
  const filteredSubjects = useMemo(() => {
    if (!selectedDepartment) return allSubjects;
    return allSubjects.filter((s) => {
      if (s.department_relation && String(s.department_relation) === String(selectedDepartment)) {
        return true;
      }
      if (s.class_relation?.department && String(s.class_relation.department) === String(selectedDepartment)) {
        return true;
      }
      return false;
    });
  }, [allSubjects, selectedDepartment]);

  // Load student attendance roster according to department and subject
  const loadRoster = async (dept = selectedDepartment, subj = selectedSubject) => {
    try {
      setLoadingRoster(true);
      const params = {};
      if (dept) params.department = dept;
      if (subj) params.subject = subj;

      const data = await getAdminAttendanceRoster(params);
      setRosterStudents(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      console.error("Failed to load attendance roster:", err);
      toast.error("Failed to load student attendance roster.");
    } finally {
      setLoadingRoster(false);
    }
  };

  useEffect(() => {
    if (activeTab === "register") {
      loadRoster(selectedDepartment, selectedSubject);
    }
  }, [activeTab, selectedDepartment, selectedSubject]);

  const handleDepartmentChange = (e) => {
    const val = e.target.value;
    setSelectedDepartment(val);
    setSelectedSubject("");
  };

  const handleSubjectChange = (e) => {
    const val = e.target.value;
    setSelectedSubject(val);
  };

  // Filter roster by search and compliance
  const displayRoster = useMemo(() => {
    return rosterStudents.filter((student) => {
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        (student.name || "").toLowerCase().includes(q) ||
        (student.roll_no || "").toLowerCase().includes(q) ||
        (student.email || "").toLowerCase().includes(q);

      const pct = student.percentage ?? 0;
      let matchCompliance = true;
      if (complianceFilter === "eligible") {
        matchCompliance = pct >= 75;
      } else if (complianceFilter === "at_risk") {
        matchCompliance = pct < 75;
      }

      return matchSearch && matchCompliance;
    });
  }, [rosterStudents, searchQuery, complianceFilter]);

  // Roster KPI calculations
  const totalRosterCount = rosterStudents.length;
  const eligibleCount = rosterStudents.filter((s) => (s.percentage ?? 0) >= 75).length;
  const atRiskCount = totalRosterCount - eligibleCount;
  const avgRosterPct =
    totalRosterCount > 0
      ? Math.round(
          rosterStudents.reduce((acc, s) => acc + Number(s.percentage || 0), 0) / totalRosterCount
        )
      : 0;

  // ---------------------------------------------------------------------------
  // 2. ANALYTICS DATA
  // ---------------------------------------------------------------------------
  const [analyticsData, setAnalyticsData] = useState(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);

  const loadAnalytics = async () => {
    try {
      setLoadingAnalytics(true);
      const result = await getAttendanceAnalytics();
      setAnalyticsData(result);
    } catch (err) {
      console.error("Attendance analytics error:", err);
    } finally {
      setLoadingAnalytics(false);
    }
  };

  useEffect(() => {
    if (activeTab === "analytics" && !analyticsData) {
      loadAnalytics();
    }
  }, [activeTab]);

  // ---------------------------------------------------------------------------
  // 3. COLLEGE HOLIDAYS DATA & ACTIONS
  // ---------------------------------------------------------------------------
  const [holidays, setHolidays] = useState([]);
  const [loadingHolidays, setLoadingHolidays] = useState(false);
  const [holidayDate, setHolidayDate] = useState(new Date().toISOString().split("T")[0]);
  const [holidayName, setHolidayName] = useState("");
  const [holidayDesc, setHolidayDesc] = useState("");
  const [submittingHoliday, setSubmittingHoliday] = useState(false);
  const [holidayModalOpen, setHolidayModalOpen] = useState(false);

  const loadHolidays = async () => {
    try {
      setLoadingHolidays(true);
      const data = await getCollegeHolidays();
      setHolidays(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      console.error("Failed to load holidays:", err);
    } finally {
      setLoadingHolidays(false);
    }
  };

  useEffect(() => {
    if (activeTab === "holidays") {
      loadHolidays();
    }
  }, [activeTab]);

  const handleCreateHoliday = async (e) => {
    e.preventDefault();
    if (!holidayDate) {
      toast.error("Please pick a holiday date.");
      return;
    }
    if (!holidayName.trim()) {
      toast.error("Please provide a holiday name.");
      return;
    }
    try {
      setSubmittingHoliday(true);
      await createCollegeHoliday({
        date: holidayDate,
        name: holidayName.trim(),
        description: holidayDesc.trim(),
      });
      toast.success(`Holiday "${holidayName}" marked successfully!`);
      setHolidayName("");
      setHolidayDesc("");
      await loadHolidays();
      loadRoster();
    } catch (err) {
      console.error("Create holiday error:", err);
      const msg =
        err.response?.data?.date?.[0] ||
        err.response?.data?.name?.[0] ||
        err.response?.data?.message ||
        "Failed to mark holiday. Date may already be marked.";
      toast.error(msg);
    } finally {
      setSubmittingHoliday(false);
    }
  };

  const handleDeleteHoliday = async (id, name) => {
    if (!window.confirm(`Delete holiday "${name}"? Attendance counting will resume on this date.`)) return;
    try {
      await deleteCollegeHoliday(id);
      toast.success("College holiday deleted.");
      await loadHolidays();
      loadRoster();
    } catch (err) {
      console.error("Delete holiday error:", err);
      toast.error("Failed to delete holiday.");
    }
  };

  // ---------------------------------------------------------------------------
  // 4. FACULTY PERMISSIONS DATA & ACTIONS
  // ---------------------------------------------------------------------------
  const [permissions, setPermissions] = useState([]);
  const [facultyList, setFacultyList] = useState([]);
  const [subjectsList, setSubjectsList] = useState([]);
  const [loadingPermissions, setLoadingPermissions] = useState(false);
  const [selectedFaculty, setSelectedFaculty] = useState("");
  const [permissionSubject, setPermissionSubject] = useState("");
  const [permissionDate, setPermissionDate] = useState("");
  const [savingPermission, setSavingPermission] = useState(false);

  const loadPermissionsData = async () => {
    try {
      setLoadingPermissions(true);
      const [facData, subData, permData] = await Promise.all([
        getFaculty(),
        getSubjects(),
        getAttendancePermissions(),
      ]);
      setFacultyList(Array.isArray(facData) ? facData : facData.results || []);
      setSubjectsList(Array.isArray(subData) ? subData : subData.results || []);
      setPermissions(Array.isArray(permData) ? permData : permData.results || []);
    } catch (err) {
      console.error("Load permissions error:", err);
    } finally {
      setLoadingPermissions(false);
    }
  };

  useEffect(() => {
    if (activeTab === "permissions") {
      loadPermissionsData();
    }
  }, [activeTab]);

  const facultyAssignedSubjects = subjectsList.filter((s) => {
    if (!selectedFaculty) return false;
    return String(s.faculty) === String(selectedFaculty);
  });

  const handleGrantPermission = async (e) => {
    e.preventDefault();
    if (!selectedFaculty || !permissionSubject || !permissionDate) {
      toast.error("Please select faculty member, subject, and date.");
      return;
    }
    try {
      setSavingPermission(true);
      await createAttendancePermission({
        faculty: Number(selectedFaculty),
        subject: Number(permissionSubject),
        date: permissionDate,
      });
      toast.success("Attendance retroactive permission granted.");
      setPermissionSubject("");
      setPermissionDate("");
      await loadPermissionsData();
    } catch (err) {
      console.error("Grant permission error:", err);
      toast.error(err.response?.data?.message || "Failed to grant permission.");
    } finally {
      setSavingPermission(false);
    }
  };

  const tabs = [
    {
      id: "register",
      label: "Attendance Register",
      icon: ClipboardCheck,
      badge: `${totalRosterCount} Students`,
    },
    {
      id: "analytics",
      label: "Analytics & Trends",
      icon: PieIcon,
      badge: "Campus-wide",
    },
    {
      id: "holidays",
      label: "College Holidays & Off Days",
      icon: Calendar,
      badge: `${holidays.length} Days`,
    },
    {
      id: "permissions",
      label: "Faculty Permissions",
      icon: KeyRound,
      badge: `${permissions.length} Overrides`,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header (No Mark Attendance button) */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 border border-indigo-100">
            <ClipboardCheck size={13} />
            <span>Attendance Command Center</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
            Attendance Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Inspect student attendance broken down by department and subject, analyze trends, manage college holidays, and configure faculty permissions.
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
            Export View
          </Button>
        </div>
      </div>

      {/* Navigation Tabs Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-200/80 pb-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabChange(tab.id)}
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                isActive
                  ? "bg-indigo-600 text-white shadow-sm shadow-indigo-500/25 ring-2 ring-indigo-500/20"
                  : "bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-slate-200/80"
              }`}
            >
              <Icon size={15} />
              <span>{tab.label}</span>
              {tab.badge && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-black tracking-wide ${
                    isActive
                      ? "bg-indigo-500/50 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* =======================================================================
          TAB 1: ATTENDANCE REGISTER (DEPARTMENT & SUBJECT SPECIFIC)
      ======================================================================= */}
      {activeTab === "register" && (
        <div className="space-y-6">
          {/* Executive KPI Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <Card className="!p-4 sm:!p-5 hover:border-slate-300 transition">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400 truncate">
                    Selected Roster
                  </p>
                  <h3 className="mt-1 sm:mt-2 text-xl sm:text-3xl font-extrabold tracking-tight text-slate-800">
                    {totalRosterCount}
                  </h3>
                  <p className="mt-0.5 sm:mt-1 text-[10px] sm:text-xs text-slate-500 truncate">
                    {selectedDepartment ? "Department Filtered" : "All Enrolled"}
                  </p>
                </div>
                <div className="rounded-xl sm:rounded-2xl p-2.5 sm:p-3.5 ring-1 bg-indigo-50 text-indigo-600 ring-indigo-500/20 shrink-0">
                  <Users size={18} className="sm:w-[22px] sm:h-[22px]" />
                </div>
              </div>
            </Card>

            <Card className="!p-4 sm:!p-5 hover:border-slate-300 transition">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400 truncate">
                    Average Attendance
                  </p>
                  <h3 className="mt-1 sm:mt-2 text-xl sm:text-3xl font-extrabold tracking-tight text-emerald-700">
                    {avgRosterPct}%
                  </h3>
                  <p className="mt-0.5 sm:mt-1 text-[10px] sm:text-xs text-slate-500 truncate">
                    {selectedSubject ? "For Selected Course" : "Campus Avg"}
                  </p>
                </div>
                <div className="rounded-xl sm:rounded-2xl p-2.5 sm:p-3.5 ring-1 bg-emerald-50 text-emerald-600 ring-emerald-500/20 shrink-0">
                  <CheckCircle2 size={18} className="sm:w-[22px] sm:h-[22px]" />
                </div>
              </div>
            </Card>

            <Card className="!p-4 sm:!p-5 hover:border-slate-300 transition">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400 truncate">
                    Eligible (≥75%)
                  </p>
                  <h3 className="mt-1 sm:mt-2 text-xl sm:text-3xl font-extrabold tracking-tight text-emerald-700">
                    {eligibleCount}
                  </h3>
                  <p className="mt-0.5 sm:mt-1 text-[10px] sm:text-xs text-slate-500 truncate">
                    Compliant Students
                  </p>
                </div>
                <div className="rounded-xl sm:rounded-2xl p-2.5 sm:p-3.5 ring-1 bg-teal-50 text-teal-600 ring-teal-500/20 shrink-0">
                  <ShieldCheck size={18} className="sm:w-[22px] sm:h-[22px]" />
                </div>
              </div>
            </Card>

            <Card className="!p-4 sm:!p-5 hover:border-slate-300 transition">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400 truncate">
                    At Risk (&lt;75%)
                  </p>
                  <h3 className="mt-1 sm:mt-2 text-xl sm:text-3xl font-extrabold tracking-tight text-rose-700">
                    {atRiskCount}
                  </h3>
                  <p className="mt-0.5 sm:mt-1 text-[10px] sm:text-xs text-slate-500 truncate">
                    Low Attendance Alert
                  </p>
                </div>
                <div className="rounded-xl sm:rounded-2xl p-2.5 sm:p-3.5 ring-1 bg-rose-50 text-rose-600 ring-rose-500/20 shrink-0">
                  <XCircle size={18} className="sm:w-[22px] sm:h-[22px]" />
                </div>
              </div>
            </Card>
          </div>

          {/* Department and Subject Selectors & Filter Bar */}
          <Card className="p-4 sm:p-5 border border-slate-200">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              {/* Department & Subject Dropdowns */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full lg:max-w-2xl">
                {/* Department Selector */}
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center gap-1.5">
                    <Building2 size={13} className="text-indigo-600" />
                    <span>Filter By Department</span>
                  </label>
                  <select
                    value={selectedDepartment}
                    onChange={handleDepartmentChange}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white py-2 px-3 text-xs sm:text-sm font-semibold text-slate-700 shadow-2xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100 cursor-pointer"
                  >
                    <option value="">All Departments (Campus-wide)</option>
                    {departments.map((dept) => (
                      <option key={dept.id} value={dept.id}>
                        {dept.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Subject Selector */}
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center gap-1.5">
                    <BookOpen size={13} className="text-indigo-600" />
                    <span>Filter By Subject</span>
                  </label>
                  <select
                    value={selectedSubject}
                    onChange={handleSubjectChange}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white py-2 px-3 text-xs sm:text-sm font-semibold text-slate-700 shadow-2xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100 cursor-pointer"
                  >
                    <option value="">All Assigned Subjects</option>
                    {filteredSubjects.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.name} {sub.code ? `(${sub.code})` : ""}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Search & Compliance Filter */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
                {/* Search Input */}
                <div className="relative w-full sm:w-56 md:w-64">
                  <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by name, roll..."
                    className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-8.5 pr-8 text-xs text-slate-800 placeholder-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-600 cursor-pointer"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>

                {/* Compliance Filter Selector */}
                <select
                  value={complianceFilter}
                  onChange={(e) => setComplianceFilter(e.target.value)}
                  className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-2xs focus:border-indigo-500 focus:outline-none cursor-pointer"
                >
                  <option value="">Status: All</option>
                  <option value="eligible">Compliant (≥75%)</option>
                  <option value="at_risk">At Risk (&lt;75%)</option>
                </select>
              </div>
            </div>
          </Card>

          {/* Student Attendance Roster Table */}
          <Card className="overflow-hidden p-0 border border-slate-200 shadow-sm">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <GraduationCap size={18} className="text-indigo-600" />
                  <span>
                    Student Attendance Roster
                    {selectedDepartment && ` • ${departments.find((d) => String(d.id) === String(selectedDepartment))?.name || "Department"}`}
                    {selectedSubject && ` • ${allSubjects.find((s) => String(s.id) === String(selectedSubject))?.name || "Subject"}`}
                  </span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Showing {displayRoster.length} of {totalRosterCount} enrolled students. Attendance calculation excludes institutional holidays and faculty off lectures.
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1 font-bold text-emerald-700 border border-emerald-100">
                  <Check size={12} /> ≥75% Eligible
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2.5 py-1 font-bold text-rose-700 border border-rose-100">
                  <X size={12} /> &lt;75% Low Att.
                </span>
              </div>
            </div>

            {loadingRoster ? (
              <div className="py-20 text-center text-slate-400">
                <div className="mx-auto h-8 w-8 animate-spin rounded-full border-3 border-indigo-600 border-t-transparent" />
                <p className="mt-3 text-sm font-medium text-slate-500">Loading department attendance records...</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-slate-50/90 border-b border-slate-200 text-slate-500 text-[11px] font-bold uppercase tracking-wider">
                    <tr>
                      <th className="px-5 py-3.5">Roll No</th>
                      <th className="px-5 py-3.5">Student</th>
                      <th className="px-5 py-3.5">Department</th>
                      <th className="px-5 py-3.5">Class / Div</th>
                      <th className="px-5 py-3.5">Subject</th>
                      <th className="px-5 py-3.5 text-center">Conducted</th>
                      <th className="px-5 py-3.5 text-center">Attended</th>
                      <th className="px-5 py-3.5 text-center">Absent</th>
                      <th className="px-5 py-3.5 text-center">Attendance %</th>
                      <th className="px-5 py-3.5 text-right">Compliance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {displayRoster.length > 0 ? (
                      displayRoster.map((stu) => {
                        const pct = stu.percentage ?? 0;
                        const isEligible = pct >= 75;
                        return (
                          <tr key={stu.student_id} className="hover:bg-slate-50/80 transition group">
                            {/* Roll No */}
                            <td className="px-5 py-3.5 whitespace-nowrap">
                              <span className="font-mono text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                                {stu.roll_no || "—"}
                              </span>
                            </td>

                            {/* Student Name */}
                            <td className="px-5 py-3.5 whitespace-nowrap">
                              <p className="font-bold text-slate-800">{stu.name}</p>
                              <p className="text-[11px] text-slate-400">{stu.email}</p>
                            </td>

                            {/* Department */}
                            <td className="px-5 py-3.5 whitespace-nowrap text-slate-600">
                              {stu.department || "—"}
                            </td>

                            {/* Class / Year & Div */}
                            <td className="px-5 py-3.5 whitespace-nowrap text-slate-600">
                              <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                                {stu.year || "FY"} Div {stu.division || "A"}
                              </span>
                            </td>

                            {/* Subject */}
                            <td className="px-5 py-3.5 whitespace-nowrap text-slate-700">
                              <span className="font-medium truncate max-w-[150px] inline-block">
                                {stu.subject_name || "All Subjects"}
                              </span>
                            </td>

                            {/* Conducted Lectures */}
                            <td className="px-5 py-3.5 text-center font-semibold text-slate-700 whitespace-nowrap">
                              {stu.total}
                            </td>

                            {/* Attended (Present) */}
                            <td className="px-5 py-3.5 text-center font-bold text-emerald-700 whitespace-nowrap">
                              {stu.present}
                            </td>

                            {/* Missed (Absent) */}
                            <td className="px-5 py-3.5 text-center font-bold text-rose-700 whitespace-nowrap">
                              {stu.absent}
                            </td>

                            {/* Percentage */}
                            <td className="px-5 py-3.5 text-center whitespace-nowrap">
                              <span
                                className={`inline-flex rounded-lg px-2.5 py-1 text-xs font-extrabold border ${
                                  isEligible
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                    : "bg-rose-50 text-rose-700 border-rose-200"
                                }`}
                              >
                                {pct}%
                              </span>
                            </td>

                            {/* Compliance Status Badge */}
                            <td className="px-5 py-3.5 text-right whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                  isEligible
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-rose-100 text-rose-800"
                                }`}
                              >
                                {isEligible ? "Compliant" : "Low Att."}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={10} className="py-14 text-center text-slate-500 text-sm">
                          No student attendance records found matching current department or subject filters.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* =======================================================================
          TAB 2: ANALYTICS & HEALTH METRICS
      ======================================================================= */}
      {activeTab === "analytics" && (
        <div className="space-y-6">
          {loadingAnalytics || !analyticsData ? (
            <div className="py-20 text-center text-slate-400">
              <div className="mx-auto h-9 w-9 animate-spin rounded-full border-3 border-indigo-600 border-t-transparent" />
              <p className="mt-3 text-sm font-medium text-slate-600">Loading attendance analytics...</p>
            </div>
          ) : (
            <>
              {/* Health Ratio Benchmark Bar */}
              <Card className="!p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-4">
                  <div>
                    <h3 className="text-base font-bold text-slate-800">
                      Campus Attendance Health Index
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Standard accreditation threshold mandates a minimum 75% student attendance compliance.
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold border ${
                        (analyticsData.attendance_percentage ?? 0) >= 75
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-rose-50 text-rose-700 border-rose-200"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          (analyticsData.attendance_percentage ?? 0) >= 75
                            ? "bg-emerald-500"
                            : "bg-rose-500"
                        }`}
                      />
                      <span>
                        {(analyticsData.attendance_percentage ?? 0) >= 75
                          ? "Accreditation Benchmark Met (>75%)"
                          : "Below Target Threshold"}
                      </span>
                    </span>
                    <span className="text-2xl font-black text-slate-800">
                      {analyticsData.attendance_percentage ?? 0}%
                    </span>
                  </div>
                </div>

                <div className="relative h-4 overflow-hidden rounded-full bg-slate-100 p-0.5 ring-1 ring-slate-200/80">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      (analyticsData.attendance_percentage ?? 0) >= 75
                        ? "bg-gradient-to-r from-teal-500 to-emerald-500"
                        : "bg-gradient-to-r from-amber-500 to-rose-500"
                    }`}
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(0, analyticsData.attendance_percentage ?? 0)
                      )}%`,
                    }}
                  />
                </div>

                <div className="mt-2 flex justify-between text-[11px] font-semibold text-slate-400">
                  <span>0%</span>
                  <span className="text-amber-600 font-bold">75% Target Threshold</span>
                  <span>100%</span>
                </div>
              </Card>

              {/* Distribution & Department Breakdown Charts */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <Card
                  title="Attendance Distribution"
                  subtitle="Relative ratio of Present vs. Absent records across all conducted sessions."
                  className="!p-6 flex flex-col justify-between"
                >
                  <AttendancePieChart data={analyticsData} />
                </Card>

                <Card
                  title="Department-wise Attendance"
                  subtitle="Comparison of attendance percentages across individual academic departments."
                  className="!p-6 flex flex-col justify-between"
                >
                  <DepartmentAttendanceChart data={analyticsData.departments || []} />
                </Card>
              </div>

              {/* Trend Over Time */}
              <Card
                title="Longitudinal Attendance Trend"
                subtitle="Daily present student timeline tracking attendance patterns over time."
                className="!p-6"
              >
                <AttendanceTrendChart trend={analyticsData.trend || []} />
              </Card>
            </>
          )}
        </div>
      )}

      {/* =======================================================================
          TAB 3: COLLEGE HOLIDAYS & INSTITUTIONAL OFF DAYS
      ======================================================================= */}
      {activeTab === "holidays" && (
        <div className="space-y-6">
          {/* Informational Alert Box */}
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/80 p-5 text-indigo-900 shadow-xs flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white font-bold">
              <Calendar size={20} />
            </div>
            <div>
              <p className="text-sm font-bold text-indigo-950">
                Institutional Holiday Policy & Automatic Attendance Deduction
              </p>
              <p className="text-xs text-indigo-800 mt-1 leading-relaxed">
                Dates marked below are institutional off-days (festivals, national holidays, campus breaks). When a date is declared as a College Holiday, no attendance records on that date are held against students in their attendance percentage calculation, keeping records fully compliant and fair.
              </p>
            </div>
          </div>

          {/* Add Holiday Form */}
          <Card className="!p-6 border border-slate-200">
            <form onSubmit={handleCreateHoliday} className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 flex items-center gap-2">
                  <Plus size={16} className="text-indigo-600" />
                  <span>Mark New College Holiday / Off Day</span>
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Select Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={holidayDate}
                    onChange={(e) => setHolidayDate(e.target.value)}
                    required
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-800 shadow-2xs focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Holiday Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Republic Day, Annual Festival Off"
                    value={holidayName}
                    onChange={(e) => setHolidayName(e.target.value)}
                    required
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-800 shadow-2xs focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 placeholder-slate-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Description / Reason (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. College campus closed"
                    value={holidayDesc}
                    onChange={(e) => setHolidayDesc(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-800 shadow-2xs focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 placeholder-slate-400"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  loading={submittingHoliday}
                  icon={Plus}
                  className="font-semibold shadow-xs"
                >
                  Declare Holiday
                </Button>
              </div>
            </form>
          </Card>

          {/* Registered Holidays Grid & Table */}
          <Card className="!p-6 border border-slate-200">
            <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 flex items-center gap-2">
                  <Calendar size={16} className="text-indigo-600" />
                  <span>Declared College Holidays ({holidays.length})</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Institutional off-days currently active in attendance calculations.
                </p>
              </div>
            </div>

            {loadingHolidays ? (
              <div className="py-12 text-center text-xs text-slate-400">
                Loading college holidays...
              </div>
            ) : holidays.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-400">
                No college holidays declared yet. Use the form above to add an off-day.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {holidays.map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center justify-between p-3.5 rounded-2xl border border-slate-200 bg-white hover:border-indigo-200 hover:shadow-sm transition"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 font-bold border border-indigo-100">
                        <span className="text-[10px] leading-tight font-semibold uppercase">
                          {new Date(h.date + "T00:00:00").toLocaleString("en-US", { month: "short" })}
                        </span>
                        <span className="text-base leading-none">
                          {new Date(h.date + "T00:00:00").getDate()}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-xs sm:text-sm text-slate-800 truncate">
                          {h.name}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">
                          {h.date} {h.description ? `• ${h.description}` : ""}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteHoliday(h.id, h.name)}
                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition cursor-pointer shrink-0 ml-2"
                      title="Remove Holiday"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* =======================================================================
          TAB 4: FACULTY ATTENDANCE PERMISSIONS
      ======================================================================= */}
      {activeTab === "permissions" && (
        <div className="space-y-6">
          {/* Grant Permission Form */}
          <Card
            title="Grant Retroactive Attendance Permission"
            subtitle="Authorizes a faculty member to record or modify attendance beyond the standard 3-day restriction window."
            className="!p-6 border border-slate-200"
          >
            <form onSubmit={handleGrantPermission} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Faculty Member <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={selectedFaculty}
                    onChange={(e) => {
                      setSelectedFaculty(e.target.value);
                      setPermissionSubject("");
                    }}
                    required
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-800 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 cursor-pointer"
                  >
                    <option value="">Select Faculty</option>
                    {facultyList.map((fac) => (
                      <option key={fac.id} value={fac.id}>
                        {fac.name} ({fac.department})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Assigned Subject <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={permissionSubject}
                    onChange={(e) => setPermissionSubject(e.target.value)}
                    disabled={!selectedFaculty}
                    required
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-800 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <option value="">
                      {selectedFaculty ? "Select Subject" : "Select Faculty first"}
                    </option>
                    {(facultyAssignedSubjects.length > 0 ? facultyAssignedSubjects : subjectsList).map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.name} ({sub.code || `Sem ${sub.semester}`})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Missed Session Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={permissionDate}
                    onChange={(e) => setPermissionDate(e.target.value)}
                    required
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-800 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  icon={Plus}
                  loading={savingPermission}
                  className="font-semibold shadow-xs"
                >
                  Grant Override Permission
                </Button>
              </div>
            </form>
          </Card>

          {/* Active Permissions List */}
          <Card
            title={`Active Permissions (${permissions.length})`}
            subtitle="Override authorizations currently registered in the database."
            className="!p-6 border border-slate-200"
          >
            {loadingPermissions ? (
              <div className="py-12 text-center text-xs text-slate-400">
                Loading permissions...
              </div>
            ) : permissions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-400">
                No active attendance override permissions granted.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[11px] font-bold uppercase tracking-wider">
                    <tr>
                      <th className="px-4 py-3">Faculty</th>
                      <th className="px-4 py-3">Subject</th>
                      <th className="px-4 py-3">Session Date</th>
                      <th className="px-4 py-3">Granted On</th>
                      <th className="px-4 py-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {permissions.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/80 transition">
                        <td className="px-4 py-3 font-semibold text-slate-800">
                          {p.faculty_name || `Faculty #${p.faculty}`}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {p.subject_name || `Subject #${p.subject}`}
                        </td>
                        <td className="px-4 py-3 font-mono font-bold text-slate-700">
                          {p.date}
                        </td>
                        <td className="px-4 py-3 text-slate-500 text-xs">
                          {p.created_at ? new Date(p.created_at).toLocaleDateString() : "—"}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 border border-emerald-200">
                            Active Override
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* College Holiday Modal popup backup */}
      <CollegeHolidayModal
        isOpen={holidayModalOpen}
        onClose={() => setHolidayModalOpen(false)}
        onHolidaysChanged={() => {
          loadRoster();
          loadHolidays();
        }}
      />
    </div>
  );
}

export default Attendance;
