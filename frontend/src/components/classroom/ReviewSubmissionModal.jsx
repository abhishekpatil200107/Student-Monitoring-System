import React, { useState } from "react";
import {
  X,
  Check,
  CheckCircle2,
  ExternalLink,
  Download,
  FileText,
  Image as ImageIcon,
  Sparkles,
  Award,
  Clock,
  User,
  Paperclip,
  Code2,
  BookOpen,
  Trash2,
} from "lucide-react";
import Button from "../ui/Button";
import toast from "react-hot-toast";
import { updateActivity } from "../../services/classroomService";

function ReviewSubmissionModal({
  open,
  onClose,
  activity,
  criteria = [],
  criterionTasks = {},
  onSave,
}) {
  const submissions = activity?.submissions || {};
  const submissionKeys = Object.keys(submissions);

  // Default to first submitted criterion or first active criterion
  const [activeCriterionId, setActiveCriterionId] = useState(() => {
    return submissionKeys[0] || (criteria[0]?.id || "");
  });

  const [scoreInput, setScoreInput] = useState("");
  const [facultyRemarks, setFacultyRemarks] = useState(activity?.remarks || "");
  const [saving, setSaving] = useState(false);

  if (!open || !activity) return null;

  const currentCriterion = criteria.find((c) => c.id === activeCriterionId) || {
    id: activeCriterionId,
    name: activeCriterionId,
    max_marks: 25,
  };

  const currentSubmission = submissions[activeCriterionId];
  const assignedTask = criterionTasks[activeCriterionId];
  const maxMarks = Number(currentCriterion.max_marks || 25);

  const existingScore =
    activity.custom_scores?.[activeCriterionId] ??
    (activeCriterionId === "coding" && activity.coding_answer
      ? maxMarks
      : activeCriterionId === "written" && activity.written_answer
      ? maxMarks
      : activeCriterionId === "homework" && activity.homework_completed
      ? maxMarks
      : 0);

  const handleScorePreset = (val) => {
    setScoreInput(String(val));
  };

  const handleSaveMarks = async (e) => {
    if (e) e.preventDefault();

    const marksNum = scoreInput !== "" ? Number(scoreInput) : existingScore;
    if (isNaN(marksNum) || marksNum < 0 || marksNum > maxMarks) {
      toast.error(`Please enter valid marks between 0 and ${maxMarks}.`);
      return;
    }

    try {
      setSaving(true);

      // Build updated custom_scores
      const currentScores = { ...(activity.custom_scores || {}) };
      currentScores[activeCriterionId] = marksNum;

      // Recalculate participation total
      let newTotal = 0;
      criteria.forEach((c) => {
        newTotal += Number(currentScores[c.id] || 0);
      });

      const payload = {
        custom_scores: currentScores,
        participation_score: newTotal,
        remarks: facultyRemarks,
      };

      // Sync legacy booleans
      if (activeCriterionId === "coding") payload.coding_answer = marksNum > 0;
      if (activeCriterionId === "written") payload.written_answer = marksNum > 0;
      if (activeCriterionId === "homework") payload.homework_completed = marksNum > 0;
      if (activeCriterionId === "oral") payload.oral_answer = marksNum > 0;

      const updated = await updateActivity(activity.id, payload);
      toast.success(
        `Awarded ${marksNum}/${maxMarks} pts to ${activity.student?.name} for ${currentCriterion.name}!`
      );

      if (onSave) {
        onSave({ ...activity, ...payload, ...updated });
      }
      onClose();
    } catch (err) {
      console.error("Failed to save marks:", err);
      toast.error("Failed to award marks. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSubmission = async () => {
    const studentName = activity.student?.name || "this student";
    if (
      !window.confirm(
        `Are you sure you want to delete the submission for "${currentCriterion.name}" by ${studentName}? This will reset the marks and clear the student's submitted file and solution.`
      )
    ) {
      return;
    }

    try {
      setSaving(true);
      const updatedSubmissions = { ...(activity.submissions || {}) };
      delete updatedSubmissions[activeCriterionId];

      const updatedScores = { ...(activity.custom_scores || {}) };
      delete updatedScores[activeCriterionId];

      let newTotal = 0;
      criteria.forEach((c) => {
        newTotal += Number(updatedScores[c.id] || 0);
      });

      const payload = {
        submissions: updatedSubmissions,
        custom_scores: updatedScores,
        participation_score: newTotal,
      };

      if (activeCriterionId === "coding") payload.coding_answer = false;
      if (activeCriterionId === "written") payload.written_answer = false;
      if (activeCriterionId === "homework") payload.homework_completed = false;
      if (activeCriterionId === "oral") payload.oral_answer = false;

      const updated = await updateActivity(activity.id, payload);
      toast.success(`Submission deleted and marks reset for ${currentCriterion.name}.`);
      if (onSave) {
        onSave({ ...activity, ...payload, ...updated });
      }
      onClose();
    } catch (err) {
      console.error("Failed to delete submission:", err);
      toast.error("Failed to delete submission. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-4 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-3xl bg-white p-5 sm:p-7 shadow-2xl border border-slate-200 space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 font-bold text-base shadow-xs">
              {activity.student?.name?.charAt(0) || "S"}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-slate-800">
                  Review Task Submission & Award Marks
                </h2>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800 uppercase">
                  Live Evaluation
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Student: <strong className="text-slate-800">{activity.student?.name}</strong> • Roll No:{" "}
                <span className="font-mono text-slate-700">{activity.student?.roll_no}</span> •{" "}
                {activity.student?.department}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Criterion Selection Tabs */}
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
            Select Evaluation Criterion to Review:
          </label>
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {criteria.map((c) => {
              const hasSub = Boolean(submissions[c.id]);
              const isSelected = activeCriterionId === c.id;
              const awardedScore = activity.custom_scores?.[c.id];

              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setActiveCriterionId(c.id);
                    setScoreInput("");
                  }}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition shrink-0 cursor-pointer ${
                    isSelected
                      ? "bg-indigo-600 text-white shadow-xs ring-2 ring-indigo-500/20"
                      : hasSub
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100"
                      : "bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  <span>{c.name}</span>
                  {hasSub && (
                    <span
                      className={`text-[9px] px-1.5 py-0.2 rounded font-extrabold ${
                        isSelected ? "bg-white/20 text-white" : "bg-emerald-200 text-emerald-900"
                      }`}
                    >
                      Task Submitted ✓
                    </span>
                  )}
                  {awardedScore !== undefined && (
                    <span className="text-[10px] opacity-80 font-mono">
                      ({awardedScore}/{c.max_marks}p)
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Faculty's Assigned Task Brief for Context */}
        {assignedTask && (
          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-indigo-900 flex items-center gap-1.5">
                <BookOpen size={13} className="text-indigo-600" />
                Faculty Assigned Task: {assignedTask.title}
              </span>
              <span className="text-[10px] text-indigo-500">
                Max Score: {currentCriterion.max_marks} pts
              </span>
            </div>
            {assignedTask.instructions && (
              <p className="text-slate-700 leading-relaxed">{assignedTask.instructions}</p>
            )}

            {/* Attached Reference Materials */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {assignedTask.links?.map((link, idx) => (
                <a
                  key={idx}
                  href={link}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-50 px-2 py-1 rounded-lg text-[11px] font-semibold"
                >
                  <ExternalLink size={11} />
                  <span>Reference Link {idx + 1}</span>
                </a>
              ))}
              {assignedTask.files?.map((f, idx) => (
                <a
                  key={idx}
                  href={f.data}
                  download={f.name}
                  className="inline-flex items-center gap-1 bg-white border border-indigo-200 text-slate-700 hover:bg-indigo-50 px-2 py-1 rounded-lg text-[11px] font-semibold"
                >
                  <Download size={11} className="text-indigo-600" />
                  <span>{f.name}</span>
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Student's Submission Content */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200/80 pb-2.5">
            <div className="flex items-center gap-2">
              <Paperclip size={15} className="text-indigo-600" />
              <h3 className="text-xs sm:text-sm font-bold text-slate-800">
                Student Work Submitted for "{currentCriterion.name}"
              </h3>
            </div>
            {currentSubmission?.submitted_at && (
              <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                <Clock size={11} />
                <span>Submitted at {currentSubmission.submitted_at}</span>
              </span>
            )}
          </div>

          {!currentSubmission ? (
            <div className="py-8 text-center text-slate-400 text-xs">
              <FileText size={32} className="mx-auto text-slate-300 mb-2" />
              <p className="font-semibold text-slate-600">No task submitted yet for this criterion.</p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                The student has not uploaded files or links for {currentCriterion.name}. You can still assign marks directly below.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5 text-xs">
              {/* Solution Notes / Text / Code */}
              {currentSubmission.text && (
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Student's Solution Notes / Code:
                  </label>
                  <div className="rounded-xl border border-slate-200 bg-white p-3 font-mono text-xs text-slate-800 max-h-48 overflow-y-auto whitespace-pre-wrap leading-relaxed shadow-2xs">
                    {currentSubmission.text}
                  </div>
                </div>
              )}

              {/* External Link Submitted by Student */}
              {currentSubmission.link && (
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Student Online Resource / Repository Link:
                  </label>
                  <div>
                    <a
                      href={currentSubmission.link}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 font-bold hover:bg-blue-100 transition shadow-2xs"
                    >
                      <ExternalLink size={13} />
                      <span className="truncate max-w-md">{currentSubmission.link}</span>
                    </a>
                  </div>
                </div>
              )}

              {/* Attached File or Image Submitted by Student */}
              {currentSubmission.file_data && (
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Attached File / Screenshot:
                  </label>
                  {currentSubmission.file_type?.startsWith("image/") ? (
                    <div className="rounded-2xl border border-slate-200 bg-white p-2 max-w-md shadow-2xs">
                      <img
                        src={currentSubmission.file_data}
                        alt="Student work submission"
                        className="rounded-xl max-h-60 w-auto object-contain mx-auto"
                      />
                      <div className="flex items-center justify-between pt-2 px-1 text-[11px] text-slate-500">
                        <span className="truncate">{currentSubmission.file_name}</span>
                        <a
                          href={currentSubmission.file_data}
                          download={currentSubmission.file_name || "student_submission.png"}
                          className="font-bold text-indigo-600 hover:underline flex items-center gap-1"
                        >
                          <Download size={11} /> Download
                        </a>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-white shadow-2xs max-w-md">
                      <div className="flex items-center gap-2.5 truncate">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 shrink-0">
                          <FileText size={16} />
                        </div>
                        <div className="truncate">
                          <p className="font-bold text-slate-800 text-xs truncate">
                            {currentSubmission.file_name || "student_solution"}
                          </p>
                          <p className="text-[10px] text-slate-400">{currentSubmission.file_size || "File"}</p>
                        </div>
                      </div>
                      <a
                        href={currentSubmission.file_data}
                        download={currentSubmission.file_name || "student_solution"}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition shadow-2xs shrink-0"
                      >
                        <Download size={12} />
                        <span>Download</span>
                      </a>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Evaluation & Marks Awarding Panel */}
        <form onSubmit={handleSaveMarks} className="space-y-4 pt-1 border-t border-slate-100">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-1.5">
                <Award size={15} className="text-amber-500" />
                <span>Award Marks for {currentCriterion.name}</span>
              </h4>
              <p className="text-[11px] text-slate-400">
                Current score recorded: <strong>{existingScore}</strong> / {maxMarks} max pts
              </p>
            </div>

            {/* Marks Input & Presets */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl">
                <span className="text-xs font-semibold text-slate-500">Marks:</span>
                <input
                  type="number"
                  min="0"
                  max={maxMarks}
                  value={scoreInput !== "" ? scoreInput : existingScore}
                  onChange={(e) => setScoreInput(e.target.value)}
                  className="w-16 text-center font-extrabold text-sm text-indigo-700 bg-white border border-slate-200 rounded-lg py-0.5 outline-none focus:ring-2 focus:ring-indigo-400"
                />
                <span className="text-xs font-bold text-slate-400">/{maxMarks}</span>
              </div>

              {/* Quick Presets */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleScorePreset(maxMarks)}
                  className="px-2 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold border border-emerald-200 transition"
                  title="Award Full Marks"
                >
                  Full ({maxMarks})
                </button>
                <button
                  type="button"
                  onClick={() => handleScorePreset(Math.round(maxMarks * 0.8))}
                  className="px-2 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold border border-indigo-200 transition"
                  title="Award 80% Marks"
                >
                  80% ({Math.round(maxMarks * 0.8)})
                </button>
              </div>
            </div>
          </div>

          {/* Faculty Remarks */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Faculty Observation & Feedback Remarks:
            </label>
            <input
              type="text"
              value={facultyRemarks}
              onChange={(e) => setFacultyRemarks(e.target.value)}
              placeholder="e.g. Excellent work, all requirements met and code tested cleanly."
              className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-indigo-500 focus:outline-hidden"
            />
          </div>

          {/* Footer Actions */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-100">
            <div>
              {(currentSubmission || existingScore > 0) && (
                <button
                  type="button"
                  onClick={handleDeleteSubmission}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 bg-rose-50 border border-rose-200 hover:bg-rose-100 transition cursor-pointer"
                  title="Delete this submission and reset awarded marks"
                >
                  <Trash2 size={13} />
                  <span>Delete Submission & Reset Marks</span>
                </button>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 w-full sm:w-auto">
              <Button variant="secondary" size="md" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="md"
                loading={saving}
                className="font-bold flex items-center gap-1.5"
              >
                <Check size={14} />
                <span>Save Marks & Award Points</span>
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ReviewSubmissionModal;
