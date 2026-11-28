import { useState, useEffect } from "react";
import { X, BookOpen, Layers, Check, Sparkles, Building2, Calendar, Users } from "lucide-react";
import toast from "react-hot-toast";

import {
  getFacultyCourseAssignments,
  updateFacultyCourseAssignments,
} from "../../services/facultyService";
import Button from "../ui/Button";

function AssignCourseModal({ open, onClose, faculty, onSaved }) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [departments, setDepartments] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);

  // Multi-department assignment state
  const [selectedDeptIds, setSelectedDeptIds] = useState([]);
  const [selectedClassIds, setSelectedClassIds] = useState([]);
  const [selectedSubjectIds, setSelectedSubjectIds] = useState([]);

  useEffect(() => {
    if (!open || !faculty?.id) return;

    const loadAssignments = async () => {
      try {
        setLoading(true);
        const data = await getFacultyCourseAssignments(faculty.id);

        setDepartments(data.departments || []);
        setClasses(data.classes || []);
        setSubjects(data.subjects || []);

        // Initial selected departments (support multiple)
        let initialDeptIds = [];
        if (Array.isArray(data.faculty?.department_ids) && data.faculty.department_ids.length > 0) {
          initialDeptIds = data.faculty.department_ids;
        } else if (Array.isArray(data.faculty?.departments_details) && data.faculty.departments_details.length > 0) {
          initialDeptIds = data.faculty.departments_details.map((d) => d.id);
        } else if (data.faculty?.department_id) {
          initialDeptIds = [data.faculty.department_id];
        } else if (faculty.departments_details && faculty.departments_details.length > 0) {
          initialDeptIds = faculty.departments_details.map((d) => d.id);
        }
        setSelectedDeptIds(initialDeptIds);

        setSelectedClassIds((data.assigned_classes || []).map((c) => c.id));
        setSelectedSubjectIds((data.assigned_subjects || []).map((s) => s.id));
      } catch (err) {
        console.error("Failed to load course assignments:", err);
        toast.error("Failed to load course assignments.");
      } finally {
        setLoading(false);
      }
    };

    loadAssignments();
  }, [open, faculty?.id]);

  if (!open || !faculty) return null;

  const toggleDepartment = (deptId) => {
    setSelectedDeptIds((prev) =>
      prev.includes(deptId) ? prev.filter((id) => id !== deptId) : [...prev, deptId]
    );
  };

  const toggleClass = (classId) => {
    setSelectedClassIds((prev) =>
      prev.includes(classId) ? prev.filter((id) => id !== classId) : [...prev, classId]
    );
  };

  const toggleSubject = (subjectId) => {
    setSelectedSubjectIds((prev) =>
      prev.includes(subjectId) ? prev.filter((id) => id !== subjectId) : [...prev, subjectId]
    );
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const res = await updateFacultyCourseAssignments(faculty.id, {
        department_ids: selectedDeptIds,
        department_id: selectedDeptIds[0] || null,
        class_ids: selectedClassIds,
        subject_ids: selectedSubjectIds,
      });

      toast.success(res.message || "Course and class allocations updated successfully!");
      if (onSaved) onSaved();
      onClose();
    } catch (err) {
      console.error("Save assignments error:", err);
      const msg = err.response?.data?.message || "Failed to save course assignments.";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  // Filter classes & subjects by selected departments
  const selectedDeptCodes = departments
    .filter((d) => selectedDeptIds.includes(d.id))
    .map((d) => (d.code || "").toUpperCase());

  const filteredClasses =
    selectedDeptIds.length > 0
      ? classes.filter(
          (c) =>
            selectedDeptIds.includes(c.department_id) ||
            selectedDeptIds.includes(c.department) ||
            selectedDeptCodes.includes((c.department_code || "").toUpperCase())
        )
      : classes;

  const filteredSubjects =
    selectedDeptCodes.length > 0
      ? subjects.filter((s) =>
          selectedDeptCodes.some((code) =>
            (s.department || "").toUpperCase().includes(code)
          )
        )
      : subjects;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-2xl bg-white p-6 sm:p-7 shadow-2xl border border-slate-100 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <BookOpen size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800">Assign Subject, Sem, Div & Class</h2>
              <p className="text-xs text-slate-500">
                Allocate multiple departments, academic classes and teaching subjects for{" "}
                <strong className="text-slate-700">{faculty.name || faculty.email}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {loading ? (
          <div className="py-16 text-center text-slate-400">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-3 border-emerald-600 border-t-transparent" />
            <p className="mt-2 text-xs font-semibold text-slate-600">Loading assignments...</p>
          </div>
        ) : (
          <div className="space-y-5 overflow-y-auto pr-1 flex-1">
            {/* 1. Multiple Department Allocation */}
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4">
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Building2 size={14} className="text-emerald-600" />
                  <span>Assigned Departments (Select Multiple: MBA, MCA, BBA, BCA, CSE...)</span>
                </label>
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                  {selectedDeptIds.length} Selected
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mb-2.5">
                Faculty can teach in multiple departments simultaneously. Click to toggle departments:
              </p>
              <div className="flex flex-wrap gap-2">
                {departments.map((dept) => {
                  const isChecked = selectedDeptIds.includes(dept.id);
                  return (
                    <button
                      key={dept.id}
                      type="button"
                      onClick={() => toggleDepartment(dept.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border cursor-pointer ${
                        isChecked
                          ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                          : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <span>{dept.code}</span>
                      <span className="text-[10px] font-normal opacity-90">({dept.name})</span>
                      {isChecked && <Check size={12} strokeWidth={3} />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Assign Classes (Division & Year) */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Layers size={14} className="text-indigo-600" />
                  <span>Assign Classes & Divisions</span>
                </label>
                <span className="text-[11px] font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
                  {selectedClassIds.length} Selected
                </span>
              </div>

              {filteredClasses.length === 0 ? (
                <p className="text-xs text-slate-400 italic py-2">
                  No classes found for the selected departments.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {filteredClasses.map((cls) => {
                    const isChecked = selectedClassIds.includes(cls.id);
                    return (
                      <div
                        key={cls.id}
                        onClick={() => toggleClass(cls.id)}
                        className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${
                          isChecked
                            ? "border-indigo-500/80 bg-indigo-50/70 shadow-sm"
                            : "border-slate-200/80 bg-white hover:border-slate-300"
                        }`}
                      >
                        <div>
                          <p className="text-xs font-bold text-slate-800">{cls.name}</p>
                          <p className="text-[11px] text-slate-500">
                            Div {cls.division || cls.section || "A"} • {cls.year || "FY"} • Dept: {cls.department_code || cls.department__code || "Dept"}
                          </p>
                        </div>

                        {/* Selectable checkmark box */}
                        <div
                          className={`flex h-5 w-5 items-center justify-center rounded-md border transition-all ${
                            isChecked
                              ? "bg-indigo-600 border-indigo-600 text-white"
                              : "border-slate-300 bg-white"
                          }`}
                        >
                          {isChecked && <Check size={13} strokeWidth={3} />}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 3. Assign Subjects (Semester & Course) */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <BookOpen size={14} className="text-emerald-600" />
                  <span>Assign Teaching Subjects & Semesters</span>
                </label>
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                  {selectedSubjectIds.length} Selected
                </span>
              </div>

              {filteredSubjects.length === 0 ? (
                <p className="text-xs text-slate-400 italic py-2">
                  No subjects found. Add subjects from Admin Subjects menu.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {filteredSubjects.map((subj) => {
                    const isChecked = selectedSubjectIds.includes(subj.id);
                    return (
                      <div
                        key={subj.id}
                        onClick={() => toggleSubject(subj.id)}
                        className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${
                          isChecked
                            ? "border-emerald-500/80 bg-emerald-50/70 shadow-sm"
                            : "border-slate-200/80 bg-white hover:border-slate-300"
                        }`}
                      >
                        <div>
                          <p className="text-xs font-bold text-slate-800">{subj.name}</p>
                          <p className="text-[11px] text-slate-500">
                            Sem {subj.semester} • {subj.department || "Dept"}
                          </p>
                        </div>

                        <div
                          className={`flex h-5 w-5 items-center justify-center rounded-md border transition-all ${
                            isChecked
                              ? "bg-emerald-600 border-emerald-600 text-white"
                              : "border-slate-300 bg-white"
                          }`}
                        >
                          {isChecked && <Check size={13} strokeWidth={3} />}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 mt-3 shrink-0">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onClose}
            className="text-xs font-semibold"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            loading={saving}
            onClick={handleSave}
            className="text-xs font-bold bg-emerald-600 hover:bg-emerald-700"
          >
            Save Allocations
          </Button>
        </div>
      </div>
    </div>
  );
}

export default AssignCourseModal;
