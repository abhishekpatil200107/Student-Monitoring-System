import { useEffect, useState } from "react";
import { getFaculty } from "../../services/facultyService";
import { getClasses } from "../../services/classService";
import { getDepartments } from "../../services/departmentService";

const initialState = {
  name: "",
  department: "",
  semester: "",
  faculty: "",
  class_relation: "",
};

function AddSubjectModal({ open, onClose, onSave }) {
  const [form, setForm] = useState(initialState);
  const [faculty, setFaculty] = useState([]);
  const [classes, setClasses] = useState([]);
  const [departments, setDepartments] = useState([]);

  useEffect(() => {
    if (open) {
      loadFaculty();
      loadClasses();
      loadDepartments();
    }
  }, [open]);

  const loadFaculty = async () => {
    try {
      const data = await getFaculty();
      setFaculty(Array.isArray(data) ? data : data?.results || []);
    } catch (error) {
      console.error("Faculty loading error:", error);
    }
  };

  const loadClasses = async () => {
    try {
      const data = await getClasses();
      setClasses(Array.isArray(data) ? data : data?.results || []);
    } catch (error) {
      console.error("Classes loading error:", error);
    }
  };

  const loadDepartments = async () => {
    try {
      const data = await getDepartments();
      const list = Array.isArray(data) ? data : data?.results || [];
      setDepartments(list);
      if (list.length > 0 && !form.department) {
        setForm((prev) => ({ ...prev, department: list[0].code || list[0].name }));
      }
    } catch (error) {
      console.error("Departments loading error:", error);
    }
  };

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = () => {
    if (
      !form.name ||
      !form.department ||
      !form.semester ||
      !form.faculty ||
      !form.class_relation
    ) {
      alert("Please fill all fields: Subject Name, Department, Semester, Faculty, and Class.");
      return;
    }

    onSave({
      name: form.name.trim(),
      department: form.department,
      semester: Number(form.semester),
      faculty: Number(form.faculty),
      class_relation: Number(form.class_relation),
    });

    setForm(initialState);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl border border-slate-100">
        <div className="mb-6 flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Add New Subject</h2>
            <p className="text-xs text-slate-500 mt-0.5">Assign subject name, department, semester, class and faculty</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
          >
            ✕
          </button>
        </div>

        <div className="space-y-4">
          {/* Subject Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Subject Name <span className="text-red-500">*</span>
            </label>
            <input
              name="name"
              placeholder="e.g. Advanced Database Systems"
              value={form.name}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-800 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Department */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Department <span className="text-red-500">*</span>
              </label>
              <select
                name="department"
                value={form.department}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              >
                <option value="">Select Department</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.code || dept.name}>
                    {dept.code} - {dept.name}
                  </option>
                ))}
                {/* Fallbacks if departments not yet created */}
                {departments.length === 0 && (
                  <>
                    <option value="MBA">MBA</option>
                    <option value="MCA">MCA</option>
                    <option value="BBA">BBA</option>
                    <option value="BCA">BCA</option>
                    <option value="CSE">CSE</option>
                  </>
                )}
              </select>
            </div>

            {/* Semester */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Semester <span className="text-red-500">*</span>
              </label>
              <select
                name="semester"
                value={form.semester}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              >
                <option value="">Select Semester</option>
                <option value="1">Semester 1 (FY)</option>
                <option value="2">Semester 2 (FY)</option>
                <option value="3">Semester 3 (SY)</option>
                <option value="4">Semester 4 (SY)</option>
                <option value="5">Semester 5 (TY)</option>
                <option value="6">Semester 6 (TY)</option>
                <option value="7">Semester 7 (LY)</option>
                <option value="8">Semester 8 (LY)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Class */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Class / Division <span className="text-red-500">*</span>
              </label>
              <select
                name="class_relation"
                value={form.class_relation}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              >
                <option value="">Select Class</option>
                {classes.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} ({item.department_code || item.year} Div {item.section})
                  </option>
                ))}
              </select>
            </div>

            {/* Faculty */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Assigned Faculty <span className="text-red-500">*</span>
              </label>
              <select
                name="faculty"
                value={form.faculty}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              >
                <option value="">Select Faculty</option>
                {faculty.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name || item.email} ({item.department || "General"})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Buttons */}
        <div className="mt-8 flex justify-end gap-3 pt-4 border-t border-slate-100">
          <button
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition"
          >
            Save Subject
          </button>
        </div>
      </div>
    </div>
  );
}

export default AddSubjectModal;
