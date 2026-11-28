import React, { useState, useEffect } from "react";
import { X, Check, Award, BookOpen, User, Hash, MessageSquare, Star, Sparkles } from "lucide-react";
import { updateActivity } from "../../services/classroomService";
import { getCriterionScore } from "../../utils/rubricUtils";

function StudentDetailsModal({
  open,
  onClose,
  activity,
  criteria = [],
  rubric,
  onSave,
}) {
  const [remarks, setRemarks] = useState("");
  const [partScores, setPartScores] = useState({});
  const [softSkills, setSoftSkills] = useState({
    confidence: 0,
    communication: 0,
    understanding: 0,
    behaviour: 0,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (activity) {
      setRemarks(activity.remarks || "");

      // Initialize part scores from criteria
      const scores = {};
      criteria.forEach((c) => {
        scores[c.id] = getCriterionScore(activity, c);
      });
      setPartScores(scores);

      setSoftSkills({
        confidence: activity.confidence || 0,
        communication: activity.communication || 0,
        understanding: activity.understanding || 0,
        behaviour: activity.behaviour || 0,
      });
    }
  }, [activity, criteria, open]);

  if (!open || !activity) return null;

  const handleScoreChange = (criterionId, val, max) => {
    let num = parseInt(val, 10);
    if (isNaN(num) || num < 0) num = 0;
    if (num > max) num = max;
    setPartScores((prev) => ({
      ...prev,
      [criterionId]: num,
    }));
  };

  const handleToggleCheck = (criterionId, max) => {
    setPartScores((prev) => {
      const current = prev[criterionId] || 0;
      return {
        ...prev,
        [criterionId]: current > 0 ? 0 : max,
      };
    });
  };

  const handleSoftSkillRating = (field, rating) => {
    const nextRating = softSkills[field] === rating ? 0 : rating;
    const nextSoftSkills = {
      ...softSkills,
      [field]: nextRating,
    };
    setSoftSkills(nextSoftSkills);

    // If soft_skills is in criteria, update its part score proportionally
    const softCriterion = criteria.find((c) => c.id === "soft_skills");
    if (softCriterion) {
      const totalSoft =
        (nextSoftSkills.confidence || 0) +
        (nextSoftSkills.communication || 0) +
        (nextSoftSkills.understanding || 0) +
        (nextSoftSkills.behaviour || 0);
      const scaledScore = Math.round((totalSoft / 20) * Number(softCriterion.max_marks || 10));
      setPartScores((prev) => ({
        ...prev,
        soft_skills: scaledScore,
      }));
    }
  };

  const totalScore = criteria.reduce(
    (sum, c) => sum + Number(partScores[c.id] || 0),
    0
  );
  const totalMax = criteria.reduce(
    (sum, c) => sum + Number(c.max_marks || 0),
    0
  );

  const handleSave = async () => {
    try {
      setSaving(true);

      const payload = {
        remarks,
        custom_scores: partScores,
        participation_score: totalScore,
        confidence: softSkills.confidence,
        communication: softSkills.communication,
        understanding: softSkills.understanding,
        behaviour: softSkills.behaviour,
      };

      // Sync legacy boolean fields
      if ("oral" in partScores) payload.oral_answer = (partScores.oral || 0) > 0;
      if ("written" in partScores) payload.written_answer = (partScores.written || 0) > 0;
      if ("coding" in partScores) payload.coding_answer = (partScores.coding || 0) > 0;
      if ("homework" in partScores) payload.homework_completed = (partScores.homework || 0) > 0;

      const updated = await updateActivity(activity.id, payload);
      if (onSave) onSave({ ...activity, ...payload, ...updated });
    } catch (err) {
      console.error("Failed to update student activity:", err);
    } finally {
      setSaving(false);
    }
  };

  const hasSoftSkillsCriterion = criteria.some((c) => c.id === "soft_skills" || c.type === "rating");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl sm:rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden transform transition-all">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-4 sm:px-6 py-3.5 sm:py-5">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-xl bg-blue-100 text-blue-700 font-bold text-base sm:text-lg shadow-xs shrink-0">
              {activity.student?.name?.charAt(0) || "S"}
            </div>
            <div>
              <h2 className="text-base sm:text-xl font-bold tracking-tight text-slate-800">
                {activity.student?.name}
              </h2>
              <div className="flex items-center gap-1.5 sm:gap-2 mt-0.5 text-[11px] sm:text-xs text-slate-500">
                <span className="font-mono font-medium text-slate-600">
                  Roll: {activity.student?.roll_no}
                </span>
                <span>•</span>
                <span>{activity.student?.department || "Dept"}</span>
                <span>•</span>
                <span>{activity.student?.year || "Year"}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1 font-bold text-xs sm:text-sm px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
              <Sparkles size={13} className="text-blue-500" />
              <span>{totalScore} / {totalMax} pts</span>
            </div>
            <button
              onClick={onClose}
              className="rounded-xl p-1.5 sm:p-2 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 transition"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
          {/* Active Evaluation Components */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Assessment Components ({criteria.length} configured)
              </h3>
              <span className="text-xs text-slate-400">
                Tap checkbox or adjust score
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {criteria.map((c) => {
                const current = partScores[c.id] ?? 0;
                const max = Number(c.max_marks || 0);
                const isPassed = current > 0;

                return (
                  <div
                    key={c.id}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition ${
                      isPassed
                        ? "bg-blue-50/40 border-blue-200/80"
                        : "bg-slate-50/70 border-slate-200 text-slate-600"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-slate-800 truncate">
                          {c.name}
                        </span>
                        {c.canDelete === false && (
                          <span className="text-[10px] bg-slate-200/70 text-slate-600 px-1.5 py-0.2 rounded font-medium">
                            Mandatory
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-400">
                        Max: {max} pts • Mode: {c.type}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {c.type === "check" ? (
                        <button
                          type="button"
                          onClick={() => handleToggleCheck(c.id, max)}
                          className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition shadow-2xs ${
                            isPassed
                              ? "bg-emerald-600 text-white"
                              : "bg-white border border-slate-300 text-slate-600 hover:bg-slate-100"
                          }`}
                        >
                          {isPassed ? (
                            <>
                              <Check size={13} strokeWidth={3} />
                              <span>{max} pts</span>
                            </>
                          ) : (
                            <span>0 / {max}</span>
                          )}
                        </button>
                      ) : (
                        <div className="flex items-center gap-1 bg-white px-2 py-1 rounded-lg border border-slate-200 shadow-2xs">
                          <input
                            type="number"
                            min={0}
                            max={max}
                            value={current}
                            onChange={(e) => handleScoreChange(c.id, e.target.value, max)}
                            className="w-12 text-center text-xs font-bold text-slate-800 outline-none"
                          />
                          <span className="text-[11px] text-slate-400 font-medium">
                            /{max}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Behavioral / Soft Skills Ratings breakdown */}
          {hasSoftSkillsCriterion && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                Behavioral & Soft Skills Dimensions (1 - 5 Stars)
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-slate-50/80 p-3.5 rounded-xl border border-slate-200">
                {[
                  { key: "confidence", label: "Confidence" },
                  { key: "communication", label: "Communication" },
                  { key: "understanding", label: "Understanding" },
                  { key: "behaviour", label: "Conduct" },
                ].map(({ key, label }) => (
                  <div key={key} className="text-center">
                    <span className="text-[11px] text-slate-500 block font-semibold mb-1">
                      {label}
                    </span>
                    <div className="flex items-center justify-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => handleSoftSkillRating(key, star)}
                          className="p-0.5 hover:scale-125 transition-transform"
                        >
                          <Star
                            size={14}
                            className={`${
                              star <= (softSkills[key] || 0)
                                ? "fill-amber-400 text-amber-400"
                                : "text-slate-300"
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <span className="text-[10px] text-amber-600 font-bold mt-0.5 block">
                      {softSkills[key] || 0} / 5
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Remarks input */}
          <div>
            <label className="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-700 mb-1.5 sm:mb-2">
              <MessageSquare size={15} className="text-blue-600" />
              Faculty Observation & Remarks
            </label>
            <textarea
              rows={3}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Record notes regarding student's engagement or performance..."
              className="w-full rounded-xl border border-slate-200 p-3 text-xs sm:text-sm text-slate-800 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 transition resize-none placeholder:text-slate-400 shadow-inner"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-2.5 sm:gap-3 border-t border-slate-100 bg-slate-50 px-4 sm:px-6 py-3 sm:py-4">
          <button
            onClick={onClose}
            className="w-full sm:w-auto rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold text-slate-600 hover:bg-slate-200/60 transition text-center"
          >
            Cancel
          </button>

          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-xs sm:text-sm font-bold text-white shadow-md shadow-blue-500/20 hover:bg-blue-700 active:scale-95 transition disabled:opacity-60"
          >
            {saving ? (
              <>
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Check size={16} />
                <span>Save Assessment</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default StudentDetailsModal;
