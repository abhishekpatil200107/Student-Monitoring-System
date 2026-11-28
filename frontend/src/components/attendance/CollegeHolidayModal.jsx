import React, { useState, useEffect } from "react";
import { Calendar, Trash2, Plus, AlertCircle, Sparkles, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";
import Modal from "../ui/Modal";
import Button from "../ui/Button";
import {
  getCollegeHolidays,
  createCollegeHoliday,
  deleteCollegeHoliday,
} from "../../services/attendanceService";

function CollegeHolidayModal({ isOpen, onClose, onHolidaysChanged }) {
  const [holidays, setHolidays] = useState([]);
  const [loading, setLoading] = useState(false);
  const [date, setDate] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadHolidays = async () => {
    try {
      setLoading(true);
      const data = await getCollegeHolidays();
      setHolidays(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      console.error("Failed to load holidays:", err);
      toast.error("Failed to load college holidays.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadHolidays();
      const today = new Date().toISOString().split("T")[0];
      setDate(today);
      setName("");
      setDescription("");
    }
  }, [isOpen]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!date) {
      toast.error("Please select a date from the calendar.");
      return;
    }
    if (!name.trim()) {
      toast.error("Please enter a holiday/off-day name.");
      return;
    }

    try {
      setSubmitting(true);
      await createCollegeHoliday({
        date,
        name: name.trim(),
        description: description.trim(),
      });
      toast.success(`Holiday "${name}" added successfully.`);
      setName("");
      setDescription("");
      await loadHolidays();
      if (onHolidaysChanged) onHolidaysChanged();
    } catch (err) {
      console.error("Failed to add holiday:", err);
      const msg =
        err.response?.data?.date?.[0] ||
        err.response?.data?.name?.[0] ||
        err.response?.data?.message ||
        "Failed to mark college holiday. Date may already be marked.";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, holidayName) => {
    if (!window.confirm(`Delete holiday "${holidayName}"? Attendance on this date will resume counting.`)) return;

    try {
      await deleteCollegeHoliday(id);
      toast.success("College holiday deleted.");
      await loadHolidays();
      if (onHolidaysChanged) onHolidaysChanged();
    } catch (err) {
      console.error("Failed to delete holiday:", err);
      toast.error("Failed to delete college holiday.");
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="College Holidays & Institutional Off Days"
      description="Mark institutional holidays/off-days on the calendar. Attendance on these days is excluded from student records and percentage calculations."
      size="lg"
    >
      <div className="space-y-6">
        {/* Notice Banner */}
        <div className="rounded-xl border border-indigo-100 bg-indigo-50/70 p-3.5 text-xs text-indigo-900 flex items-start gap-2.5">
          <AlertCircle size={16} className="text-indigo-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Automatic Attendance Exclusion</p>
            <p className="text-indigo-700 mt-0.5">
              Any date marked below as a College Holiday or Off Day will not count against students in their attendance percentage, keeping records fair and compliant with institutional schedules.
            </p>
          </div>
        </div>

        {/* Add Holiday Form */}
        <form onSubmit={handleCreate} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
            <Plus size={14} className="text-indigo-600" />
            <span>Mark New Holiday / Off Day</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Select Date <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 shadow-2xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Holiday / Off Day Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Republic Day, Annual Day Off"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 shadow-2xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100 placeholder-slate-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Description (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. College campus closed for institutional celebration"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 shadow-2xs focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100 placeholder-slate-400"
            />
          </div>

          <div className="flex justify-end pt-1">
            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={submitting}
              className="text-xs font-semibold shadow-xs"
            >
              Mark College Holiday
            </Button>
          </div>
        </form>

        {/* Existing Holidays List */}
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Calendar size={14} className="text-indigo-600" />
              <span>Registered Holidays & Off Days ({holidays.length})</span>
            </h3>
          </div>

          {loading ? (
            <div className="py-8 text-center text-xs text-slate-400">
              Loading college holidays...
            </div>
          ) : holidays.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
              No college holidays have been marked yet. Use the form above to add an off-day.
            </div>
          ) : (
            <div className="max-h-60 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
              {holidays.map((h) => (
                <div
                  key={h.id}
                  className="flex items-center justify-between p-3 bg-white hover:bg-slate-50/80 transition text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 font-bold border border-indigo-100">
                      <span className="text-[10px] leading-tight font-semibold uppercase">
                        {new Date(h.date + "T00:00:00").toLocaleString("en-US", { month: "short" })}
                      </span>
                      <span className="text-sm leading-none">
                        {new Date(h.date + "T00:00:00").getDate()}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 truncate">{h.name}</p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {h.date} {h.description ? `• ${h.description}` : ""}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDelete(h.id, h.name)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer shrink-0 ml-2"
                    title="Remove Holiday"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

export default CollegeHolidayModal;
