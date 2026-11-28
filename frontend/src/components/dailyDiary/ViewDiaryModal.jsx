import React from "react";
import { X, Calendar, User, BookOpen, Clock, CheckCircle2, FileText, Check } from "lucide-react";
import Button from "../ui/Button";
import Badge from "../ui/Badge";

function ViewDiaryModal({ open, onClose, diary }) {
  if (!open || !diary) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-800">
              Study Diary Dossier
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Verified study entry recorded by {diary.student_name || "Student"}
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

        <div className="space-y-4 pt-5">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Student</span>
              <p className="mt-1 font-bold text-sm text-slate-800">{diary.student_name || "—"}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Subject</span>
              <p className="mt-1 font-bold text-sm text-indigo-700">{diary.subject || "—"}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Date</span>
              <p className="mt-1 font-semibold text-xs text-slate-700">{diary.date || "—"}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Study Hours</span>
              <p className="mt-1 font-bold text-sm text-slate-800">{diary.study_hours ?? "0"} hrs</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Status</span>
              <div className="mt-1">
                <Badge
                  color={
                    diary.status === "Completed"
                      ? "emerald"
                      : diary.status === "Pending"
                      ? "amber"
                      : "rose"
                  }
                  size="sm"
                  dot={true}
                >
                  {diary.status || "Pending"}
                </Badge>
              </div>
            </div>
          </div>

          {diary.topics && (
            <div className="rounded-xl bg-slate-50 p-4 border border-slate-100">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Topics Covered</span>
              <p className="mt-1 text-xs text-slate-700 leading-relaxed">{diary.topics}</p>
            </div>
          )}

          {diary.homework && (
            <div className="rounded-xl bg-slate-50 p-4 border border-slate-100">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Homework & Notes</span>
              <p className="mt-1 text-xs text-slate-700 leading-relaxed">{diary.homework}</p>
            </div>
          )}

          <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3.5 border border-slate-100">
            <span className="text-xs font-bold text-slate-600">Parent / Guardian Verification</span>
            {diary.parent_signature ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                <Check size={13} />
                <span>Verified</span>
              </span>
            ) : (
              <span className="text-xs font-medium text-slate-400">Not Signed</span>
            )}
          </div>
        </div>

        <div className="mt-6 flex justify-end border-t border-slate-100 pt-4">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}

export default ViewDiaryModal;
