import { useState, useEffect } from "react";
import { X, Building2, Plus, Check, Trash2 } from "lucide-react";
import toast from "react-hot-toast";

import api from "../../services/api";
import Button from "../ui/Button";

function DepartmentModal({ open, onClose, onUpdated }) {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  const loadDepartments = async () => {
    try {
      setLoading(true);
      const res = await api.get("/departments/");
      const list = res.data.results || res.data || [];
      setDepartments(list);
    } catch (err) {
      console.error("Load departments failed:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      loadDepartments();
    }
  }, [open]);

  if (!open) return null;

  const handleAddDepartment = async (e) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) {
      toast.error("Please provide both department code and full name.");
      return;
    }

    try {
      setSaving(true);
      await api.post("/departments/", {
        code: code.trim().toUpperCase(),
        name: name.trim(),
        status: true,
      });

      toast.success(`Department ${code.toUpperCase()} added successfully!`);
      setCode("");
      setName("");
      loadDepartments();
      if (onUpdated) onUpdated();
    } catch (err) {
      console.error("Add department error:", err);
      const msg = err.response?.data?.code?.[0] || err.response?.data?.name?.[0] || "Failed to add department.";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-panel max-w-lg p-6 flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Building2 size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800">Academic Departments</h2>
              <p className="text-xs text-slate-500">Manage departments (MBA, MCA, BBA, BCA, etc.)</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Add Department Form */}
        <form onSubmit={handleAddDepartment} className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 mb-4 shrink-0">
          <p className="text-xs font-bold text-slate-700 mb-2.5">Add New Academic Department</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Code</label>
              <input
                type="text"
                placeholder="e.g. MBA"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                required
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 uppercase focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Department Name</label>
              <input
                type="text"
                placeholder="e.g. Master of Business Admin"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={saving}
            icon={Plus}
            className="w-full justify-center text-xs font-bold shadow-sm"
          >
            {saving ? "Adding..." : "Add Department"}
          </Button>
        </form>

        {/* Existing Departments List */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          <p className="text-xs font-bold text-slate-700">Configured Departments ({departments.length})</p>
          {loading ? (
            <p className="text-xs text-slate-400 py-4 text-center">Loading departments...</p>
          ) : departments.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">No departments created yet.</p>
          ) : (
            departments.map((dept) => (
              <div
                key={dept.id}
                className="flex items-center justify-between p-3 rounded-xl border border-slate-200/80 bg-white hover:border-slate-300 transition"
              >
                <div>
                  <span className="inline-block px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 font-mono text-xs font-bold mr-2">
                    {dept.code}
                  </span>
                  <span className="text-xs font-bold text-slate-800">{dept.name}</span>
                </div>
                <span className="text-[11px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                  Active
                </span>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-slate-100 pt-3 mt-4 flex justify-end shrink-0">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onClose}
            className="text-xs font-semibold"
          >
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}

export default DepartmentModal;
