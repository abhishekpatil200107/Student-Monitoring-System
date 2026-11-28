import React, { useState, useEffect } from "react";
import {
  Building2,
  Layers,
  Calendar,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowRight,
  GraduationCap,
  Users,
  Search,
  Filter,
  RefreshCw,
  X,
  AlertCircle,
  Hash,
  Bookmark,
} from "lucide-react";
import toast from "react-hot-toast";

import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import {
  getDepartments,
  createDepartment,
  updateDepartment,
  deleteDepartment,
} from "../../services/departmentService";
import {
  getClasses,
  createClass,
  updateClass,
  deleteClass,
} from "../../services/classService";
import {
  getSemesters,
  createSemester,
  updateSemester,
  deleteSemester,
  seedDefaultSemesters,
} from "../../services/semesterService";
import {
  getYears,
  createYear,
  updateYear,
  deleteYear,
} from "../../services/yearService";
import {
  getDivisions,
  createDivision,
  updateDivision,
  deleteDivision,
} from "../../services/divisionService";

function AcademicStructure() {
  const [activeTab, setActiveTab] = useState("semesters"); // "semesters" | "departments" | "classes" | "years" | "divisions"
  const [loading, setLoading] = useState(true);

  // Data states
  const [departments, setDepartments] = useState([]);
  const [classes, setClasses] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [years, setYears] = useState([]);
  const [divisions, setDivisions] = useState([]);

  // Modals
  const [deptModalOpen, setDeptModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [deptForm, setDeptForm] = useState({ name: "", code: "", description: "" });

  const [classModalOpen, setClassModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState(null);
  const [classForm, setClassForm] = useState({
    name: "",
    department: "",
    year: "FY",
    section: "A",
    batch_year: new Date().getFullYear(),
  });

  const [semModalOpen, setSemModalOpen] = useState(false);
  const [editingSem, setEditingSem] = useState(null);
  const [semForm, setSemForm] = useState({
    department: "",
    year: "FY",
    semester_number: 1,
    name: "Semester 1",
    academic_year: `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`,
    start_date: "",
    end_date: "",
    is_active: true,
  });

  // Year Modal
  const [yearModalOpen, setYearModalOpen] = useState(false);
  const [editingYear, setEditingYear] = useState(null);
  const [yearForm, setYearForm] = useState({
    code: "",
    name: "",
    order: 1,
    status: true,
  });

  // Division Modal
  const [divisionModalOpen, setDivisionModalOpen] = useState(false);
  const [editingDivision, setEditingDivision] = useState(null);
  const [divisionForm, setDivisionForm] = useState({
    name: "",
    description: "",
    status: true,
  });

  const [submitting, setSubmitting] = useState(false);
  const [filterDept, setFilterDept] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const loadAllData = async () => {
    try {
      setLoading(true);
      const [deptRes, classRes, semRes, yearRes, divRes] = await Promise.allSettled([
        getDepartments(),
        getClasses(),
        getSemesters(),
        getYears(),
        getDivisions(),
      ]);

      if (deptRes.status === "fulfilled") {
        setDepartments(Array.isArray(deptRes.value) ? deptRes.value : deptRes.value?.results || []);
      }
      if (classRes.status === "fulfilled") {
        setClasses(Array.isArray(classRes.value) ? classRes.value : classRes.value?.results || []);
      }
      if (semRes.status === "fulfilled") {
        setSemesters(Array.isArray(semRes.value) ? semRes.value : semRes.value?.results || []);
      }
      if (yearRes.status === "fulfilled") {
        setYears(Array.isArray(yearRes.value) ? yearRes.value : yearRes.value?.results || []);
      }
      if (divRes.status === "fulfilled") {
        setDivisions(Array.isArray(divRes.value) ? divRes.value : divRes.value?.results || []);
      }
    } catch (err) {
      console.error("Failed to load academic structure:", err);
      toast.error("Failed to load academic data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  // -------------------------------------------------------------
  // Department Actions
  // -------------------------------------------------------------
  const handleOpenDeptModal = (dept = null) => {
    if (dept) {
      setEditingDept(dept);
      setDeptForm({
        name: dept.name || "",
        code: dept.code || "",
        description: dept.description || "",
      });
    } else {
      setEditingDept(null);
      setDeptForm({ name: "", code: "", description: "" });
    }
    setDeptModalOpen(true);
  };

  const handleSaveDepartment = async (e) => {
    e.preventDefault();
    if (!deptForm.name.trim() || !deptForm.code.trim()) {
      toast.error("Please provide both department code and name.");
      return;
    }

    try {
      setSubmitting(true);
      if (editingDept) {
        await updateDepartment(editingDept.id, deptForm);
        toast.success(`Department ${deptForm.code} updated!`);
      } else {
        await createDepartment(deptForm);
        toast.success(`Department ${deptForm.code} created!`);
      }
      setDeptModalOpen(false);
      loadAllData();
    } catch (err) {
      toast.error(err.response?.data?.message || err.response?.data?.code?.[0] || "Failed to save department.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteDepartment = async (dept) => {
    if (!window.confirm(`Are you sure you want to delete department "${dept.name} (${dept.code})"? This will affect related classes.`)) {
      return;
    }
    try {
      await deleteDepartment(dept.id);
      toast.success(`Department ${dept.code} deleted.`);
      loadAllData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete department.");
    }
  };

  // -------------------------------------------------------------
  // Class & Division Actions
  // -------------------------------------------------------------
  const handleOpenClassModal = (cls = null) => {
    const defaultYear = years[0]?.code || "FY";
    const defaultDiv = divisions[0]?.name || "A";

    if (cls) {
      setEditingClass(cls);
      setClassForm({
        name: cls.name || "",
        department: cls.department || cls.department_id || (departments[0]?.id || ""),
        year: cls.year || defaultYear,
        section: cls.section || cls.division || defaultDiv,
        batch_year: cls.batch_year || new Date().getFullYear(),
      });
    } else {
      setEditingClass(null);
      setClassForm({
        name: "",
        department: departments[0]?.id || "",
        year: defaultYear,
        section: defaultDiv,
        batch_year: new Date().getFullYear(),
      });
    }
    setClassModalOpen(true);
  };

  const handleSaveClass = async (e) => {
    e.preventDefault();
    if (!classForm.department) {
      toast.error("Please select a department.");
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        name: classForm.name.trim() || `${classForm.year} Div ${classForm.section}`,
        department: Number(classForm.department),
        year: classForm.year,
        section: classForm.section,
        division: classForm.section,
        batch_year: Number(classForm.batch_year),
      };

      if (editingClass) {
        await updateClass(editingClass.id, payload);
        toast.success("Class updated!");
      } else {
        await createClass(payload);
        toast.success("New class created!");
      }
      setClassModalOpen(false);
      loadAllData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save class.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteClass = async (cls) => {
    if (!window.confirm(`Delete class "${cls.name}" (Division ${cls.section || cls.division})?`)) {
      return;
    }
    try {
      await deleteClass(cls.id);
      toast.success("Class deleted.");
      loadAllData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete class.");
    }
  };

  // -------------------------------------------------------------
  // Semester Actions
  // -------------------------------------------------------------
  const handleOpenSemModal = (sem = null) => {
    const defaultYear = years[0]?.code || "FY";
    if (sem) {
      setEditingSem(sem);
      setSemForm({
        department: sem.department || sem.department_id || (departments[0]?.id || ""),
        year: sem.year || defaultYear,
        semester_number: sem.semester_number || 1,
        name: sem.name || `Semester ${sem.semester_number || 1}`,
        academic_year: sem.academic_year || `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`,
        start_date: sem.start_date || "",
        end_date: sem.end_date || "",
        is_active: sem.is_active ?? true,
      });
    } else {
      setEditingSem(null);
      setSemForm({
        department: departments[0]?.id || "",
        year: defaultYear,
        semester_number: 1,
        name: "Semester 1",
        academic_year: `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`,
        start_date: "",
        end_date: "",
        is_active: true,
      });
    }
    setSemModalOpen(true);
  };

  const handleSaveSemester = async (e) => {
    e.preventDefault();
    if (!semForm.department) {
      toast.error("Please select a department for the semester.");
      return;
    }
    if (!semForm.start_date || !semForm.end_date) {
      toast.error("Please set both Start Date and End Date for the semester.");
      return;
    }
    if (new Date(semForm.start_date) > new Date(semForm.end_date)) {
      toast.error("Start date cannot be after end date.");
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        department: Number(semForm.department),
        year: semForm.year,
        semester_number: Number(semForm.semester_number),
        name: semForm.name || `Semester ${semForm.semester_number}`,
        academic_year: semForm.academic_year,
        start_date: semForm.start_date,
        end_date: semForm.end_date,
        is_active: semForm.is_active,
      };

      if (editingSem) {
        await updateSemester(editingSem.id, payload);
        toast.success(`Semester ${payload.semester_number} schedule updated!`);
      } else {
        await createSemester(payload);
        toast.success(`Semester ${payload.semester_number} created!`);
      }
      setSemModalOpen(false);
      loadAllData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save semester schedule.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSemester = async (sem) => {
    if (!window.confirm(`Delete ${sem.name} (${sem.year})?`)) return;
    try {
      await deleteSemester(sem.id);
      toast.success("Semester deleted.");
      loadAllData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete semester.");
    }
  };

  const handleSeedDefaults = async () => {
    try {
      setSubmitting(true);
      const res = await seedDefaultSemesters();
      toast.success(res.message || "Default academic semesters seeded successfully!");
      loadAllData();
    } catch (err) {
      toast.error("Failed to seed default semesters.");
    } finally {
      setSubmitting(false);
    }
  };

  // -------------------------------------------------------------
  // Academic Year Actions (Add, Update, Delete)
  // -------------------------------------------------------------
  const handleOpenYearModal = (yr = null) => {
    if (yr) {
      setEditingYear(yr);
      setYearForm({
        code: yr.code || "",
        name: yr.name || "",
        order: yr.order || 1,
        status: yr.status ?? true,
      });
    } else {
      setEditingYear(null);
      setYearForm({
        code: "",
        name: "",
        order: years.length + 1,
        status: true,
      });
    }
    setYearModalOpen(true);
  };

  const handleSaveYear = async (e) => {
    e.preventDefault();
    if (!yearForm.code.trim() || !yearForm.name.trim()) {
      toast.error("Please provide both Year Code (e.g. FY) and Name (e.g. First Year).");
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        code: yearForm.code.trim().toUpperCase(),
        name: yearForm.name.trim(),
        order: Number(yearForm.order) || 1,
        status: Boolean(yearForm.status),
      };

      if (editingYear) {
        await updateYear(editingYear.id, payload);
        toast.success(`Academic Year ${payload.code} updated!`);
      } else {
        await createYear(payload);
        toast.success(`Academic Year ${payload.code} created!`);
      }
      setYearModalOpen(false);
      loadAllData();
    } catch (err) {
      toast.error(err.response?.data?.message || err.response?.data?.code?.[0] || "Failed to save academic year.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteYear = async (yr) => {
    if (!window.confirm(`Delete Academic Year "${yr.code} - ${yr.name}"?`)) return;
    try {
      await deleteYear(yr.id);
      toast.success(`Academic Year ${yr.code} deleted.`);
      loadAllData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete academic year.");
    }
  };

  // -------------------------------------------------------------
  // Division Actions (Add, Update, Delete)
  // -------------------------------------------------------------
  const handleOpenDivisionModal = (div = null) => {
    if (div) {
      setEditingDivision(div);
      setDivisionForm({
        name: div.name || "",
        description: div.description || "",
        status: div.status ?? true,
      });
    } else {
      setEditingDivision(null);
      setDivisionForm({
        name: "",
        description: "",
        status: true,
      });
    }
    setDivisionModalOpen(true);
  };

  const handleSaveDivision = async (e) => {
    e.preventDefault();
    if (!divisionForm.name.trim()) {
      toast.error("Please provide a Division Name/Code (e.g. A, B, C).");
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        name: divisionForm.name.trim().toUpperCase(),
        description: divisionForm.description.trim() || `Division ${divisionForm.name.trim().toUpperCase()}`,
        status: Boolean(divisionForm.status),
      };

      if (editingDivision) {
        await updateDivision(editingDivision.id, payload);
        toast.success(`Division ${payload.name} updated!`);
      } else {
        await createDivision(payload);
        toast.success(`Division ${payload.name} created!`);
      }
      setDivisionModalOpen(false);
      loadAllData();
    } catch (err) {
      toast.error(err.response?.data?.message || err.response?.data?.name?.[0] || "Failed to save division.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteDivision = async (div) => {
    if (!window.confirm(`Delete Division "${div.name}"?`)) return;
    try {
      await deleteDivision(div.id);
      toast.success(`Division ${div.name} deleted.`);
      loadAllData();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete division.");
    }
  };

  // Filtered views
  const filteredDepartments = departments.filter((d) => {
    const q = searchQuery.toLowerCase();
    return d.name?.toLowerCase().includes(q) || d.code?.toLowerCase().includes(q);
  });

  const filteredClasses = classes.filter((c) => {
    const matchDept =
      filterDept === "ALL" ||
      String(c.department_id) === String(filterDept) ||
      String(c.department) === String(filterDept) ||
      c.department_code === filterDept;
    const q = searchQuery.toLowerCase();
    const matchQuery =
      c.name?.toLowerCase().includes(q) ||
      c.year?.toLowerCase().includes(q) ||
      c.section?.toLowerCase().includes(q) ||
      c.division?.toLowerCase().includes(q);
    return matchDept && matchQuery;
  });

  const filteredSemesters = semesters.filter((s) => {
    const matchDept =
      filterDept === "ALL" ||
      String(s.department) === String(filterDept) ||
      String(s.department_id) === String(filterDept) ||
      s.department_code === filterDept;
    const q = searchQuery.toLowerCase();
    const matchQuery =
      s.name?.toLowerCase().includes(q) ||
      s.year?.toLowerCase().includes(q) ||
      String(s.semester_number).includes(q);
    return matchDept && matchQuery;
  });

  const filteredYears = years.filter((y) => {
    const q = searchQuery.toLowerCase();
    return y.code?.toLowerCase().includes(q) || y.name?.toLowerCase().includes(q);
  });

  const filteredDivisions = divisions.filter((d) => {
    const q = searchQuery.toLowerCase();
    return d.name?.toLowerCase().includes(q) || d.description?.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      {/* Page Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <span className="p-2 bg-indigo-50 text-indigo-600 rounded-xl ring-1 ring-indigo-500/20">
              <Layers size={22} />
            </span>
            Academic Structure Command Center
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Complete control over Departments, Classes, Divisions, Academic Years, and Semester Schedules.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {activeTab === "departments" && (
            <Button
              variant="primary"
              size="sm"
              icon={Plus}
              onClick={() => handleOpenDeptModal()}
              className="font-bold text-xs"
            >
              Add Department
            </Button>
          )}

          {activeTab === "classes" && (
            <Button
              variant="primary"
              size="sm"
              icon={Plus}
              onClick={() => handleOpenClassModal()}
              className="font-bold text-xs"
            >
              Add Class
            </Button>
          )}

          {activeTab === "years" && (
            <Button
              variant="primary"
              size="sm"
              icon={Plus}
              onClick={() => handleOpenYearModal()}
              className="font-bold text-xs"
            >
              Add Academic Year
            </Button>
          )}

          {activeTab === "divisions" && (
            <Button
              variant="primary"
              size="sm"
              icon={Plus}
              onClick={() => handleOpenDivisionModal()}
              className="font-bold text-xs"
            >
              Add Division
            </Button>
          )}

          {activeTab === "semesters" && (
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                icon={Sparkles}
                onClick={handleSeedDefaults}
                disabled={submitting}
                className="font-semibold text-xs text-indigo-600 border-indigo-200 hover:bg-indigo-50"
              >
                Auto-Seed Semesters
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon={Plus}
                onClick={() => handleOpenSemModal()}
                className="font-bold text-xs"
              >
                Set Sem Schedule
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* 5 Full Navigation Tabs */}
      <div className="flex border-b border-slate-200 overflow-x-auto">
        <button
          onClick={() => setActiveTab("semesters")}
          className={`flex items-center gap-2 py-3 px-4 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === "semesters"
              ? "border-indigo-600 text-indigo-600 bg-indigo-50/40 rounded-t-xl"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Calendar size={15} />
          <span>Semesters ({semesters.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("departments")}
          className={`flex items-center gap-2 py-3 px-4 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === "departments"
              ? "border-indigo-600 text-indigo-600 bg-indigo-50/40 rounded-t-xl"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Building2 size={15} />
          <span>Departments ({departments.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("classes")}
          className={`flex items-center gap-2 py-3 px-4 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === "classes"
              ? "border-indigo-600 text-indigo-600 bg-indigo-50/40 rounded-t-xl"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <GraduationCap size={15} />
          <span>Classes ({classes.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("years")}
          className={`flex items-center gap-2 py-3 px-4 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === "years"
              ? "border-indigo-600 text-indigo-600 bg-indigo-50/40 rounded-t-xl"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Bookmark size={15} />
          <span>Academic Years ({years.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("divisions")}
          className={`flex items-center gap-2 py-3 px-4 text-xs sm:text-sm font-bold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === "divisions"
              ? "border-indigo-600 text-indigo-600 bg-indigo-50/40 rounded-t-xl"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Hash size={15} />
          <span>Divisions ({divisions.length})</span>
        </button>
      </div>

      {/* Filter / Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search in ${activeTab}...`}
            className="w-full pl-9 pr-4 py-2 text-xs text-slate-800 rounded-xl border border-slate-200 focus:outline-none focus:border-indigo-500"
          />
        </div>

        {(activeTab === "classes" || activeTab === "semesters") && (
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
              <Filter size={13} /> Dept:
            </span>
            <select
              value={filterDept}
              onChange={(e) => setFilterDept(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 bg-white focus:outline-none focus:border-indigo-500"
            >
              <option value="ALL">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.code} - {d.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* ==============================================================
          TAB 1: SEMESTERS & ACADEMIC SCHEDULE
          ============================================================== */}
      {activeTab === "semesters" && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50/80 via-blue-50/50 to-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-indigo-600 text-white rounded-xl shrink-0 mt-0.5">
                <Clock size={18} />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-800">
                  Automatic Semester & Year Progression Engine
                </h4>
                <p className="text-xs text-slate-600 mt-0.5">
                  When a semester's End Date passes, students and faculty automatically advance to the next semester.
                  When Sem 2 ends, First Year (FY) students automatically progress to Second Year (SY) Sem 3!
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 text-xs font-bold text-slate-600 bg-white/80 px-3 py-1.5 rounded-xl border border-indigo-100">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Realtime Sync Active
            </div>
          </div>

          {loading ? (
            <div className="py-16 text-center text-slate-400">Loading semesters...</div>
          ) : filteredSemesters.length === 0 ? (
            <div className="p-10 text-center rounded-2xl bg-white border border-slate-200">
              <Calendar size={36} className="mx-auto text-slate-300 mb-2" />
              <h3 className="text-base font-bold text-slate-700">No Semesters Found</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                Click "Auto-Seed Semesters" to generate Semester 1 through 8 with standard dates.
              </p>
              <Button
                variant="primary"
                size="sm"
                icon={Sparkles}
                onClick={handleSeedDefaults}
                className="mt-4 font-bold text-xs"
              >
                Auto-Seed Semesters Now
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-bold">
                  <tr>
                    <th className="px-4 py-3">Dept</th>
                    <th className="px-4 py-3">Year</th>
                    <th className="px-4 py-3">Semester</th>
                    <th className="px-4 py-3">Academic Term</th>
                    <th className="px-4 py-3">Start Date</th>
                    <th className="px-4 py-3">End Date</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {filteredSemesters.map((sem) => {
                    const status = sem.dynamic_status || "upcoming";
                    const isPassed = status === "completed";
                    const isActive = status === "active";

                    return (
                      <tr key={sem.id} className="hover:bg-slate-50/80 transition">
                        <td className="px-4 py-3 font-bold text-slate-900">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-700">
                            {sem.department_code || "ALL"}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">
                            {sem.year}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-800">
                          {sem.name || `Semester ${sem.semester_number}`}
                        </td>
                        <td className="px-4 py-3 text-slate-500">
                          {sem.academic_year || "2026-2027"}
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-700">
                          {sem.start_date || <span className="text-slate-400 italic">Not set</span>}
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-700">
                          {sem.end_date || <span className="text-slate-400 italic">Not set</span>}
                        </td>
                        <td className="px-4 py-3">
                          {isActive && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                              Active Semester
                            </span>
                          )}
                          {isPassed && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                              <CheckCircle2 size={12} />
                              Completed
                            </span>
                          )}
                          {!isActive && !isPassed && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                              <Clock size={12} />
                              Upcoming
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <button
                            onClick={() => handleOpenSemModal(sem)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-indigo-600 mr-1 transition"
                            title="Edit Start / End Dates"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            onClick={() => handleDeleteSemester(sem)}
                            className="p-1.5 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 transition"
                            title="Delete Semester"
                          >
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ==============================================================
          TAB 2: DEPARTMENTS
          ============================================================== */}
      {activeTab === "departments" && (
        <div className="space-y-4">
          {loading ? (
            <div className="py-16 text-center text-slate-400">Loading departments...</div>
          ) : filteredDepartments.length === 0 ? (
            <div className="p-10 text-center rounded-2xl bg-white border border-slate-200">
              <Building2 size={36} className="mx-auto text-slate-300 mb-2" />
              <h3 className="text-base font-bold text-slate-700">No Departments Found</h3>
              <p className="text-xs text-slate-500 mt-1">
                Add departments such as MBA, MCA, BBA, BCA, CSE to organize your academic structure.
              </p>
              <Button
                variant="primary"
                size="sm"
                icon={Plus}
                onClick={() => handleOpenDeptModal()}
                className="mt-4 font-bold text-xs"
              >
                Add First Department
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredDepartments.map((dept) => (
                <Card key={dept.id} className="relative group overflow-hidden">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-11 w-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-black text-sm ring-1 ring-indigo-500/20">
                        {dept.code}
                      </div>
                      <div>
                        <h3 className="font-bold text-sm text-slate-900">{dept.name}</h3>
                        <p className="text-xs text-slate-400 font-mono">Code: {dept.code}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenDeptModal(dept)}
                        className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-indigo-600 transition"
                        title="Edit Department"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        onClick={() => handleDeleteDepartment(dept)}
                        className="p-1.5 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 transition"
                        title="Delete Department"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  {dept.description && (
                    <p className="text-xs text-slate-500 mt-3 line-clamp-2">
                      {dept.description}
                    </p>
                  )}

                  <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="bg-slate-50 p-2 rounded-xl">
                      <p className="font-black text-slate-800">{dept.classes_count ?? 0}</p>
                      <p className="text-[10px] text-slate-400 font-semibold uppercase">Classes</p>
                    </div>
                    <div className="bg-slate-50 p-2 rounded-xl">
                      <p className="font-black text-slate-800">{dept.students_count ?? 0}</p>
                      <p className="text-[10px] text-slate-400 font-semibold uppercase">Students</p>
                    </div>
                    <div className="bg-slate-50 p-2 rounded-xl">
                      <p className="font-black text-slate-800">{dept.faculty_count ?? 0}</p>
                      <p className="text-[10px] text-slate-400 font-semibold uppercase">Faculty</p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==============================================================
          TAB 3: CLASSES
          ============================================================== */}
      {activeTab === "classes" && (
        <div className="space-y-4">
          {loading ? (
            <div className="py-16 text-center text-slate-400">Loading classes...</div>
          ) : filteredClasses.length === 0 ? (
            <div className="p-10 text-center rounded-2xl bg-white border border-slate-200">
              <GraduationCap size={36} className="mx-auto text-slate-300 mb-2" />
              <h3 className="text-base font-bold text-slate-700">No Classes Found</h3>
              <p className="text-xs text-slate-500 mt-1">
                Add classes linked to Year and Division for student enrollment.
              </p>
              <Button
                variant="primary"
                size="sm"
                icon={Plus}
                onClick={() => handleOpenClassModal()}
                className="mt-4 font-bold text-xs"
              >
                Add Class
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-bold">
                  <tr>
                    <th className="px-4 py-3">Class Name</th>
                    <th className="px-4 py-3">Department</th>
                    <th className="px-4 py-3">Year</th>
                    <th className="px-4 py-3">Division</th>
                    <th className="px-4 py-3">Batch Year</th>
                    <th className="px-4 py-3">Students</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {filteredClasses.map((cls) => (
                    <tr key={cls.id} className="hover:bg-slate-50/80 transition">
                      <td className="px-4 py-3 font-bold text-slate-900">
                        {cls.name}
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-700 font-bold">
                          {cls.department_code || "Dept"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">
                          {cls.year || "FY"}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-800">
                        <span className="inline-flex items-center justify-center h-6 w-6 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-black">
                          {cls.section || cls.division || "A"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500 font-mono">
                        {cls.batch_year || "2026"}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                          <Users size={12} /> {cls.students_count ?? 0}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          onClick={() => handleOpenClassModal(cls)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-indigo-600 mr-1 transition"
                          title="Edit Class"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() => handleDeleteClass(cls)}
                          className="p-1.5 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 transition"
                          title="Delete Class"
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ==============================================================
          TAB 4: ACADEMIC YEARS (ADD, UPDATE, DELETE)
          ============================================================== */}
      {activeTab === "years" && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl border border-indigo-100 bg-indigo-50/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-600 text-white rounded-xl shrink-0">
                <Bookmark size={18} />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-800">Academic Year Levels</h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Manage academic levels (e.g. FY - First Year, SY - Second Year, TY, LY). Add new levels, edit codes or descriptions, and remove unused years.
                </p>
              </div>
            </div>
            <Button
              variant="primary"
              size="sm"
              icon={Plus}
              onClick={() => handleOpenYearModal()}
              className="font-bold text-xs shrink-0"
            >
              Add Academic Year
            </Button>
          </div>

          {loading ? (
            <div className="py-16 text-center text-slate-400">Loading academic years...</div>
          ) : filteredYears.length === 0 ? (
            <div className="p-10 text-center rounded-2xl bg-white border border-slate-200">
              <Bookmark size={36} className="mx-auto text-slate-300 mb-2" />
              <h3 className="text-base font-bold text-slate-700">No Academic Years Found</h3>
              <p className="text-xs text-slate-500 mt-1">
                Add academic years such as FY, SY, TY, LY to organize classes and student admissions.
              </p>
              <Button
                variant="primary"
                size="sm"
                icon={Plus}
                onClick={() => handleOpenYearModal()}
                className="mt-4 font-bold text-xs"
              >
                Add Academic Year
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-bold">
                  <tr>
                    <th className="px-4 py-3">Order</th>
                    <th className="px-4 py-3">Year Code</th>
                    <th className="px-4 py-3">Full Title</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {filteredYears.map((yr) => (
                    <tr key={yr.id} className="hover:bg-slate-50/80 transition">
                      <td className="px-4 py-3 font-mono text-slate-400 font-bold">
                        #{yr.order || 1}
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900">
                        <span className="px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 font-black text-xs">
                          {yr.code}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-800 font-bold">
                        {yr.name}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Active
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          onClick={() => handleOpenYearModal(yr)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-indigo-600 mr-1 transition"
                          title="Edit Academic Year"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() => handleDeleteYear(yr)}
                          className="p-1.5 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 transition"
                          title="Delete Academic Year"
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ==============================================================
          TAB 5: DIVISIONS (ADD, UPDATE, DELETE)
          ============================================================== */}
      {activeTab === "divisions" && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl border border-emerald-100 bg-emerald-50/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-600 text-white rounded-xl shrink-0">
                <Hash size={18} />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-800">Classroom Divisions / Sections</h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Manage class sections and divisions (e.g. Division A, B, C, D). Create new sections, update descriptions, and remove unwanted divisions.
                </p>
              </div>
            </div>
            <Button
              variant="primary"
              size="sm"
              icon={Plus}
              onClick={() => handleOpenDivisionModal()}
              className="font-bold text-xs shrink-0 bg-emerald-600 hover:bg-emerald-700"
            >
              Add Division
            </Button>
          </div>

          {loading ? (
            <div className="py-16 text-center text-slate-400">Loading divisions...</div>
          ) : filteredDivisions.length === 0 ? (
            <div className="p-10 text-center rounded-2xl bg-white border border-slate-200">
              <Hash size={36} className="mx-auto text-slate-300 mb-2" />
              <h3 className="text-base font-bold text-slate-700">No Divisions Found</h3>
              <p className="text-xs text-slate-500 mt-1">
                Add divisions like A, B, C, D to partition students into specific lecture cohorts.
              </p>
              <Button
                variant="primary"
                size="sm"
                icon={Plus}
                onClick={() => handleOpenDivisionModal()}
                className="mt-4 font-bold text-xs"
              >
                Add Division
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {filteredDivisions.map((div) => (
                <Card key={div.id} className="relative group overflow-hidden">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center font-black text-base">
                        {div.name}
                      </div>
                      <div>
                        <h3 className="font-bold text-sm text-slate-800">Division {div.name}</h3>
                        <p className="text-[11px] text-slate-400">
                          {div.description || `Class Cohort ${div.name}`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenDivisionModal(div)}
                        className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-indigo-600 transition"
                        title="Edit Division"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        onClick={() => handleDeleteDivision(div)}
                        className="p-1.5 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 transition"
                        title="Delete Division"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ==============================================================
          MODAL: DEPARTMENT (ADD / EDIT)
          ============================================================== */}
      {deptModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-lg font-bold text-slate-900">
                {editingDept ? "Edit Department" : "Add Department"}
              </h3>
              <button onClick={() => setDeptModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveDepartment} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Department Code * (e.g. MBA, MCA, BBA, BCA, CSE)
                </label>
                <input
                  type="text"
                  value={deptForm.code}
                  onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value.toUpperCase() })}
                  placeholder="e.g. MCA"
                  required
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-bold uppercase text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Department Full Name *
                </label>
                <input
                  type="text"
                  value={deptForm.name}
                  onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
                  placeholder="e.g. Master of Computer Applications"
                  required
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Description (Optional)
                </label>
                <textarea
                  rows={3}
                  value={deptForm.description}
                  onChange={(e) => setDeptForm({ ...deptForm, description: e.target.value })}
                  placeholder="Brief details about the department..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setDeptModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  loading={submitting}
                  className="font-bold"
                >
                  {editingDept ? "Update Department" : "Create Department"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==============================================================
          MODAL: CLASS (ADD / EDIT) - DYNAMIC YEAR & DIVISION
          ============================================================== */}
      {classModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-lg font-bold text-slate-900">
                {editingClass ? "Edit Class" : "Add Class"}
              </h3>
              <button onClick={() => setClassModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveClass} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Department *
                </label>
                <select
                  value={classForm.department}
                  onChange={(e) => setClassForm({ ...classForm, department: e.target.value })}
                  required
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                >
                  <option value="">Select Department</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.code} - {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {/* Dynamically loaded Academic Year */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Academic Year *
                  </label>
                  <select
                    value={classForm.year}
                    onChange={(e) => setClassForm({ ...classForm, year: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                  >
                    {years.length > 0 ? (
                      years.map((y) => (
                        <option key={y.id} value={y.code}>
                          {y.code} ({y.name})
                        </option>
                      ))
                    ) : (
                      <>
                        <option value="FY">FY (First Year)</option>
                        <option value="SY">SY (Second Year)</option>
                        <option value="TY">TY (Third Year)</option>
                        <option value="LY">LY (Last Year)</option>
                      </>
                    )}
                  </select>
                </div>

                {/* Dynamically loaded Division */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Division / Section *
                  </label>
                  <select
                    value={classForm.section}
                    onChange={(e) => setClassForm({ ...classForm, section: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                  >
                    {divisions.length > 0 ? (
                      divisions.map((d) => (
                        <option key={d.id} value={d.name}>
                          Division {d.name}
                        </option>
                      ))
                    ) : (
                      <>
                        <option value="A">Division A</option>
                        <option value="B">Division B</option>
                        <option value="C">Division C</option>
                        <option value="D">Division D</option>
                      </>
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Class Display Name
                </label>
                <input
                  type="text"
                  value={classForm.name}
                  onChange={(e) => setClassForm({ ...classForm, name: e.target.value })}
                  placeholder={`e.g. ${classForm.year} Division ${classForm.section}`}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Batch Year
                </label>
                <input
                  type="number"
                  value={classForm.batch_year}
                  onChange={(e) => setClassForm({ ...classForm, batch_year: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setClassModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  loading={submitting}
                  className="font-bold"
                >
                  {editingClass ? "Update Class" : "Create Class"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==============================================================
          MODAL: SEMESTER SCHEDULE (SET START & END DATES)
          ============================================================== */}
      {semModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {editingSem ? `Edit ${editingSem.name} Schedule` : "Set Semester Schedule"}
                </h3>
                <p className="text-xs text-slate-500">
                  Configure start and end dates to drive automatic dashboard progression
                </p>
              </div>
              <button onClick={() => setSemModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveSemester} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Department *
                  </label>
                  <select
                    value={semForm.department}
                    onChange={(e) => setSemForm({ ...semForm, department: e.target.value })}
                    required
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="">Select Department</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.code} - {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Academic Year Term
                  </label>
                  <input
                    type="text"
                    value={semForm.academic_year}
                    onChange={(e) => setSemForm({ ...semForm, academic_year: e.target.value })}
                    placeholder="2026-2027"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Academic Year Level
                  </label>
                  <select
                    value={semForm.year}
                    onChange={(e) => {
                      const yr = e.target.value;
                      const semNum = yr === "FY" ? 1 : yr === "SY" ? 3 : yr === "TY" ? 5 : 7;
                      setSemForm({
                        ...semForm,
                        year: yr,
                        semester_number: semNum,
                        name: `Semester ${semNum}`,
                      });
                    }}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                  >
                    {years.length > 0 ? (
                      years.map((y) => (
                        <option key={y.id} value={y.code}>
                          {y.code} ({y.name})
                        </option>
                      ))
                    ) : (
                      <>
                        <option value="FY">FY (Sem 1 & 2)</option>
                        <option value="SY">SY (Sem 3 & 4)</option>
                        <option value="TY">TY (Sem 5 & 6)</option>
                        <option value="LY">LY (Sem 7 & 8)</option>
                      </>
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Semester Number *
                  </label>
                  <select
                    value={semForm.semester_number}
                    onChange={(e) =>
                      setSemForm({
                        ...semForm,
                        semester_number: Number(e.target.value),
                        name: `Semester ${e.target.value}`,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                      <option key={n} value={n}>
                        Semester {n}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Start Date & End Date */}
              <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl border border-indigo-100 bg-indigo-50/50">
                <div>
                  <label className="block text-xs font-bold text-indigo-950 mb-1">
                    Semester Start Date *
                  </label>
                  <input
                    type="date"
                    value={semForm.start_date}
                    onChange={(e) => setSemForm({ ...semForm, start_date: e.target.value })}
                    required
                    className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-indigo-950 mb-1">
                    Semester End Date *
                  </label>
                  <input
                    type="date"
                    value={semForm.end_date}
                    onChange={(e) => setSemForm({ ...semForm, end_date: e.target.value })}
                    required
                    className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setSemModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  loading={submitting}
                  className="font-bold"
                >
                  {editingSem ? "Save Schedule" : "Create Semester"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==============================================================
          MODAL: ACADEMIC YEAR (ADD / EDIT)
          ============================================================== */}
      {yearModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-lg font-bold text-slate-900">
                {editingYear ? "Edit Academic Year" : "Add Academic Year"}
              </h3>
              <button onClick={() => setYearModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveYear} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Year Code * (e.g. FY, SY, TY, LY, 1st Year, 2nd Year)
                </label>
                <input
                  type="text"
                  value={yearForm.code}
                  onChange={(e) => setYearForm({ ...yearForm, code: e.target.value.toUpperCase() })}
                  placeholder="e.g. FY"
                  required
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-bold uppercase text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Full Title * (e.g. First Year, Second Year)
                </label>
                <input
                  type="text"
                  value={yearForm.name}
                  onChange={(e) => setYearForm({ ...yearForm, name: e.target.value })}
                  placeholder="e.g. First Year"
                  required
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Display Order
                </label>
                <input
                  type="number"
                  min="1"
                  value={yearForm.order}
                  onChange={(e) => setYearForm({ ...yearForm, order: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setYearModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  loading={submitting}
                  className="font-bold"
                >
                  {editingYear ? "Update Year" : "Create Year"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==============================================================
          MODAL: DIVISION (ADD / EDIT)
          ============================================================== */}
      {divisionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-lg font-bold text-slate-900">
                {editingDivision ? "Edit Division" : "Add Division"}
              </h3>
              <button onClick={() => setDivisionModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveDivision} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Division Code / Name * (e.g. A, B, C, D)
                </label>
                <input
                  type="text"
                  value={divisionForm.name}
                  onChange={(e) => setDivisionForm({ ...divisionForm, name: e.target.value.toUpperCase() })}
                  placeholder="e.g. A"
                  required
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-bold uppercase text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Description (Optional)
                </label>
                <input
                  type="text"
                  value={divisionForm.description}
                  onChange={(e) => setDivisionForm({ ...divisionForm, description: e.target.value })}
                  placeholder="e.g. Morning Shift Division A"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setDivisionModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  loading={submitting}
                  className="font-bold bg-emerald-600 hover:bg-emerald-700"
                >
                  {editingDivision ? "Update Division" : "Create Division"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AcademicStructure;
