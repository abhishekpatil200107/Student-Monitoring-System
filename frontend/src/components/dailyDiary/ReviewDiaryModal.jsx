import React, { useState, useEffect } from "react";
import { X, CheckCircle2, AlertCircle, MessageSquare, BookOpen, Clock, User } from "lucide-react";
import Button from "../ui/Button";
import Badge from "../ui/Badge";
import { reviewDailyDiary } from "../../services/dailyDiaryService";
import { toast } from "react-hot-toast";

function ReviewDiaryModal({ open, onClose, diary, reload }) {
  const [status, setStatus] = useState("Reviewed");
  const [remarks, setRemarks] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (diary) {
      setStatus(diary.status || "Reviewed");
      setRemarks(diary.remarks || "");
    }
  }, [diary]);

  if (!open || !diary) return null;

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await reviewDailyDiary(diary.id, { status, remarks });
      toast.success("Diary review updated successfully!");
      if (reload) reload();
      onClose();
    } catch (err) {
      console.error("Failed to review diary:", err);
      toast.error("Failed to submit review.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl bg-white p-6 sm:p-7 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-800">
              Review Student Diary
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Review academic study entry for {diary.student_name || "Student"}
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

        {/* Entry Snapshot */}
        <div className="mt-4 space-y-3 rounded-2xl bg-slate-50 p-4 border border-slate-100">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Student:</span>
            <span className="text-xs font-bold text-slate-800">{diary.student_name}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Subject:</span>
            <span className="text-xs font-bold text-indigo-700">{diary.subject}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Date & Study Time:</span>
            <span className="text-xs font-semibold text-slate-700">{diary.date} • {diary.study_hours} hrs</span>
          </div>
          {diary.topics && (
            <div className="pt-1">
              <span className="text-[11px] font-bold text-slate-500 block">Topics Covered:</span>
              <p className="text-xs text-slate-700 mt-0.5 bg-white p-2.5 rounded-xl border border-slate-200/80">
                {diary.topics}
              </p>
            </div>
          )}
          {diary.homework && (
            <div className="pt-1">
              <span className="text-[11px] font-bold text-slate-500 block">Homework:</span>
              <p className="text-xs text-slate-700 mt-0.5 bg-white p-2.5 rounded-xl border border-slate-200/80">
                {diary.homework}
              </p>
            </div>
          )}
        </div>

        {/* Form */}
        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
              Review Decision / Status *
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { val: "Approved", label: "Approved", color: "emerald" },
                { val: "Reviewed", label: "Reviewed", color: "blue" },
                { val: "Pending", label: "Pending", color: "amber" },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => setStatus(opt.val)}
                  className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
                    status === opt.val
                      ? "border-indigo-600 bg-indigo-50/80 text-indigo-700 shadow-xs"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Teacher Feedback / Remarks
              </label>
              <span className="text-[10px] text-slate-400 font-medium">Quick templates</span>
            </div>

            {/* Quick remark pills */}
            <div className="mb-2 flex flex-wrap gap-1.5">
              {[
                "Excellent work, keep up the consistency!",
                "Topics covered thoroughly.",
                "Please complete pending homework.",
                "Reviewed and verified.",
              ].map((tmpl) => (
                <button
                  key={tmpl}
                  type="button"
                  onClick={() => setRemarks(tmpl)}
                  className="rounded-md bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 px-2 py-0.5 text-[11px] font-medium text-slate-600 border border-slate-200/80 transition cursor-pointer"
                >
                  + {tmpl}
                </button>
              ))}
            </div>

            <textarea
              rows={3}
              placeholder="Add feedback, corrections or words of encouragement for the student..."
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-xs text-slate-800 transition focus:border-indigo-500 focus:bg-white focus:outline-hidden focus:ring-4 focus:ring-indigo-500/10"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="secondary" size="sm" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" loading={saving}>
              Save Review
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ReviewDiaryModal;

