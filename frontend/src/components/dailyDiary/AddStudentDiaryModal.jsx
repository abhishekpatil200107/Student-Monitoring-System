import React, { useState, useEffect } from "react";
import { X, Calendar, BookOpen, Clock, FileText, CheckCircle2 } from "lucide-react";
import Button from "../ui/Button";
import { createDailyDiary } from "../../services/dailyDiaryService";
import { getSubjects } from "../../services/subjectService";
import { toast } from "react-hot-toast";

function AddStudentDiaryModal({ open, onClose, reload, initialHours }) {
  const [subjects, setSubjects] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    date: new Date().toISOString().split("T")[0],
    subject: "",
    custom_subject: "",
    study_hours: initialHours ? String(initialHours) : "1.5",
    topics: "",
    homework: "",
    parent_signature: false,
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (open) {
      if (initialHours) {
        setForm((prev) => ({ ...prev, study_hours: String(initialHours) }));
      }
      getSubjects()
        .then((res) => {
          const list = Array.isArray(res) ? res : res?.results || [];
          setSubjects(list);
          if (list.length > 0 && !form.subject) {
            setForm((prev) => ({ ...prev, subject: list[0].name }));
          }
        })
        .catch((err) => console.error("Error loading subjects:", err));
    }
  }, [open]);

  if (!open) return null;

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const selectedSubject = form.subject === "__other__" ? form.custom_subject : form.subject;
    const validationErrors = {};

    if (!form.date) validationErrors.date = "Date is required.";
    if (!selectedSubject?.trim()) validationErrors.subject = "Subject is required.";
    if (!form.study_hours || Number(form.study_hours) <= 0) {
      validationErrors.study_hours = "Please enter valid study hours.";
    }

    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    try {
      setSubmitting(true);
      await createDailyDiary({
        date: form.date,
        subject: selectedSubject.trim(),
        study_hours: parseFloat(form.study_hours),
        topics: form.topics.trim(),
        homework: form.homework.trim(),
        parent_signature: form.parent_signature,
        status: "Pending",
      });

      toast.success("Study log submitted for teacher review!");
      if (reload) reload();
      onClose();
    } catch (err) {
      console.error("Diary creation error:", err);
      const msg = err.response?.data?.message || "Failed to save diary entry.";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl bg-white p-6 sm:p-7 shadow-2xl border border-slate-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-800">
              New Study Diary Entry
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Log your self-study hours, topics learned, and homework tasks
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Date */}
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                Study Date *
              </label>
              <div className="relative">
                <Calendar size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="date"
                  name="date"
                  value={form.date}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-2.5 pl-9 pr-3 text-xs text-slate-800 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
                />
              </div>
              {errors.date && <p className="mt-1 text-xs text-rose-500">{errors.date}</p>}
            </div>

            {/* Study Hours */}
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
                Self-Study Hours *
              </label>
              <div className="relative">
                <Clock size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="16"
                  name="study_hours"
                  placeholder="e.g. 2.0"
                  value={form.study_hours}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-2.5 pl-9 pr-3 text-xs text-slate-800 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
                />
              </div>
              {errors.study_hours && <p className="mt-1 text-xs text-rose-500">{errors.study_hours}</p>}
            </div>
          </div>

          {/* Subject */}
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
              Subject *
            </label>
            <div className="relative">
              <BookOpen size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <select
                name="subject"
                value={form.subject}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-2.5 pl-9 pr-3 text-xs text-slate-800 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 cursor-pointer"
              >
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.name}>
                    {sub.name} ({sub.code})
                  </option>
                ))}
                <option value="__other__">Other / Self Study Topic...</option>
              </select>
            </div>
            {form.subject === "__other__" && (
              <input
                type="text"
                name="custom_subject"
                placeholder="Enter subject name..."
                value={form.custom_subject}
                onChange={handleChange}
                className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50/80 py-2 px-3 text-xs text-slate-800 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
              />
            )}
            {errors.subject && <p className="mt-1 text-xs text-rose-500">{errors.subject}</p>}
          </div>

          {/* Topics Covered */}
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
              Topics Covered
            </label>
            <textarea
              rows={2}
              name="topics"
              placeholder="e.g. Chapter 4: Binary Trees, Inorder Traversal algorithm and problem practice"
              value={form.topics}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-xs text-slate-800 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
            />
          </div>

          {/* Homework / Notes */}
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
              Homework Completed / Notes
            </label>
            <textarea
              rows={2}
              name="homework"
              placeholder="e.g. Solved exercise questions 1-8, submitted online assignment"
              value={form.homework}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-xs text-slate-800 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
            />
          </div>

          {/* Parent Signature toggle */}
          <div className="flex items-center gap-2 rounded-xl bg-slate-50 p-3 border border-slate-200/80">
            <input
              type="checkbox"
              id="parent_sig"
              name="parent_signature"
              checked={form.parent_signature}
              onChange={handleChange}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
            />
            <label htmlFor="parent_sig" className="text-xs font-semibold text-slate-700 cursor-pointer select-none">
              Reviewed & verified by parent / guardian
            </label>
          </div>

          {/* Footer actions */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="secondary" size="sm" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" loading={submitting}>
              Submit Study Log
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddStudentDiaryModal;

