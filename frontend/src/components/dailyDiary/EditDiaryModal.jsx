import { useEffect, useState } from "react";
import { X, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";
import { updateDailyDiary } from "../../services/dailyDiaryService";
import { getStudents } from "../../services/studentService";
import Button from "../ui/Button";

function EditDiaryModal({
  open,
  onClose,
  diary,
  onSuccess,
  reload,
}) {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    student: "",
    subject: "",
    date: "",
    study_hours: "",
    homework: "",
    topics: "",
    remarks: "",
    parent_signature: false,
    status: "Pending",
  });

  useEffect(() => {
    if (open) {
      loadStudents();
    }
  }, [open]);

  const loadStudents = async () => {
    try {
      const data = await getStudents();
      setStudents(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      console.error("Student loading error:", err);
    }
  };

  useEffect(() => {
    if (diary) {
      setForm({
        student: diary.student || "",
        subject: diary.subject || "",
        date: diary.date || "",
        study_hours: diary.study_hours ?? "",
        homework: diary.homework || "",
        topics: diary.topics || "",
        remarks: diary.remarks || "",
        parent_signature: diary.parent_signature || false,
        status: diary.status || "Pending",
      });
    }
  }, [diary]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!diary) return;

    try {
      setLoading(true);
      const updatedData = {
        ...form,
        study_hours: Number(form.study_hours) || 0,
      };

      await updateDailyDiary(diary.id, updatedData);
      toast.success("Diary entry updated successfully!");

      if (onSuccess) await onSuccess();
      if (reload) await reload();
      onClose();
    } catch (err) {
      console.error("Update diary error:", err);
      toast.error("Failed to update diary entry.");
    } finally {
      setLoading(false);
    }
  };

  if (!open || !diary) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-800">
              Edit Daily Diary
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Update study hours, syllabus progress, and verification status.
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

        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">
              Student
            </label>
            <select
              name="student"
              value={form.student}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/80 p-2.5 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500"
            >
              <option value="">Select Student</option>
              {students.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name} ({st.roll_no})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Subject
              </label>
              <input
                type="text"
                name="subject"
                value={form.subject}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/80 p-2.5 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Study Date
              </label>
              <input
                type="date"
                name="date"
                value={form.date}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/80 p-2.5 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Study Hours
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="24"
                name="study_hours"
                value={form.study_hours}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/80 p-2.5 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Status
              </label>
              <select
                name="status"
                value={form.status}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/80 p-2.5 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500"
              >
                <option value="Completed">Completed</option>
                <option value="Pending">Pending</option>
                <option value="Incomplete">Incomplete</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">
              Topics Covered
            </label>
            <input
              type="text"
              name="topics"
              value={form.topics}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/80 p-2.5 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">
              Homework & Notes
            </label>
            <textarea
              name="homework"
              rows={2}
              value={form.homework}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/80 p-2.5 text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 resize-none"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="edit_parent_signature"
              name="parent_signature"
              checked={form.parent_signature}
              onChange={handleChange}
              className="rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
            />
            <label htmlFor="edit_parent_signature" className="text-xs font-medium text-slate-700 cursor-pointer">
              Parent / Guardian Verified & Signed
            </label>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
            <Button variant="secondary" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={loading}
              icon={CheckCircle2}
              iconPosition="right"
              className="font-bold shadow-sm"
            >
              Update Entry
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default EditDiaryModal;
