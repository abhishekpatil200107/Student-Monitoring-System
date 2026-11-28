import { useState, useEffect } from "react";
import { updateActivity } from "../../services/classroomService";
import RatingStars from "./RatingStars";
import StudentDetailsModal from "./StudentDetailsModal";
import ReviewSubmissionModal from "./ReviewSubmissionModal";
import { Check, FileText, Sparkles, Star, Paperclip, FolderCheck } from "lucide-react";
import { getCriterionScore } from "../../utils/rubricUtils";

function LiveStudentRow({ activity, onUpdate, rubric, criteria = [], criterionTasks = {} }) {
  const [showDetails, setShowDetails] = useState(false);
  const [showSubmissionReview, setShowSubmissionReview] = useState(false);
  const [updatingCriterionId, setUpdatingCriterionId] = useState(null);

  const submissions = activity?.submissions || {};
  const submissionCount = Object.keys(submissions).length;
  const hasSubmissions = submissionCount > 0;

  // Helper to get criterion color theme
  const getBadgeColor = (id) => {
    switch (id) {
      case "coding":
        return "bg-blue-600 text-white hover:bg-blue-700";
      case "homework":
        return "bg-purple-600 text-white hover:bg-purple-700";
      case "oral":
        return "bg-amber-600 text-white hover:bg-amber-700";
      case "written":
        return "bg-indigo-600 text-white hover:bg-indigo-700";
      default:
        return "bg-emerald-600 text-white hover:bg-emerald-700";
    }
  };

  const handleUpdateCriterion = async (criterion, newScoreVal, extraPayload = {}) => {
    try {
      setUpdatingCriterionId(criterion.id);

      // Build updated custom_scores object with all current criteria values
      const currentScores = {};
      criteria.forEach((c) => {
        currentScores[c.id] = getCriterionScore(activity, c);
      });
      currentScores[criterion.id] = Number(newScoreVal || 0);

      // Calculate new total
      let newTotal = 0;
      criteria.forEach((c) => {
        newTotal += Number(currentScores[c.id] || 0);
      });

      const payload = {
        custom_scores: currentScores,
        participation_score: newTotal,
        ...extraPayload,
      };

      // Sync legacy boolean fields if standard criterion
      if (criterion.id === "oral") payload.oral_answer = newScoreVal > 0;
      if (criterion.id === "written") payload.written_answer = newScoreVal > 0;
      if (criterion.id === "coding") payload.coding_answer = newScoreVal > 0;
      if (criterion.id === "homework") payload.homework_completed = newScoreVal > 0;

      const updated = await updateActivity(activity.id, payload);
      onUpdate({ ...activity, ...payload, ...updated });
    } catch (err) {
      console.error(`Failed to update ${criterion.name}:`, err);
    } finally {
      setUpdatingCriterionId(null);
    }
  };

  const handleToggleCheck = (criterion) => {
    const currentScore = getCriterionScore(activity, criterion);
    const newScore = currentScore > 0 ? 0 : Number(criterion.max_marks || 0);
    handleUpdateCriterion(criterion, newScore);
  };

  const handleAttendanceChange = (criterion, newStatus) => {
    let score = 0;
    const max = Number(criterion.max_marks || 0);
    if (newStatus === "Present") score = max;
    else if (newStatus === "Late") score = Math.round(max / 2);
    else score = 0;

    handleUpdateCriterion(criterion, score, { attendance: newStatus });
  };

  const handleRatingStarClick = (criterion, star) => {
    const max = Number(criterion.max_marks || 0);
    const currentScore = getCriterionScore(activity, criterion);
    const currentStars = Math.round((currentScore / (max || 1)) * 5);
    const newStars = star === currentStars ? 0 : star;
    const newScore = Math.round((newStars / 5) * max);

    // If soft skills, update soft skill rating fields too
    const extra = {};
    if (criterion.id === "soft_skills") {
      extra.confidence = newStars;
      extra.communication = newStars;
      extra.understanding = newStars;
      extra.behaviour = newStars;
    }

    handleUpdateCriterion(criterion, newScore, extra);
  };

  // Render individual cell based on criterion type
  const renderCriterionCell = (criterion) => {
    const currentScore = getCriterionScore(activity, criterion);
    const max = Number(criterion.max_marks || 0);

    // Attendance Criterion
    if (criterion.id === "attendance") {
      return (
        <td key={criterion.id} className="px-3 py-3.5 text-center whitespace-nowrap">
          <select
            value={activity.attendance || "Present"}
            onChange={(e) => handleAttendanceChange(criterion, e.target.value)}
            className={`text-xs font-bold rounded-lg px-2.5 py-1 border transition-colors outline-none cursor-pointer ${
              activity.attendance === "Present"
                ? "bg-emerald-50 text-emerald-700 border-emerald-200 focus:ring-2 focus:ring-emerald-300"
                : activity.attendance === "Absent"
                ? "bg-rose-50 text-rose-700 border-rose-200 focus:ring-2 focus:ring-rose-300"
                : "bg-amber-50 text-amber-700 border-amber-200 focus:ring-2 focus:ring-amber-300"
            }`}
          >
            <option value="Present">Present ({max} pts)</option>
            <option value="Late">Late ({Math.round(max / 2)} pts)</option>
            <option value="Absent">Absent (0 pts)</option>
          </select>
        </td>
      );
    }

    // Toggle Checkmark Criterion
    if (criterion.type === "check") {
      const isChecked = currentScore > 0;
      return (
        <td key={criterion.id} className="px-3 py-3.5 text-center whitespace-nowrap">
          <button
            type="button"
            onClick={() => handleToggleCheck(criterion)}
            title={`Toggle ${criterion.name} (${isChecked ? currentScore : 0}/${max} pts)`}
            className={`inline-flex items-center justify-center gap-1.5 h-7 min-w-[2.25rem] px-2.5 rounded-lg font-bold text-xs transition-all cursor-pointer ${
              isChecked
                ? `${getBadgeColor(criterion.id)} shadow-xs ring-2 ring-indigo-500/20 scale-105`
                : "border-2 border-slate-300 bg-white text-slate-400 hover:border-slate-400 hover:bg-slate-50"
            }`}
          >
            {isChecked ? (
              <>
                <Check size={13} strokeWidth={3} />
                <span>{currentScore}</span>
              </>
            ) : (
              <span className="text-[11px] font-semibold text-slate-400">+ {max}</span>
            )}
          </button>
        </td>
      );
    }

    // Direct Numerical Score Input
    if (criterion.type === "score") {
      return (
        <td key={criterion.id} className="px-3 py-3.5 text-center whitespace-nowrap">
          <div className="inline-flex items-center gap-1">
            <input
              type="number"
              min={0}
              max={max}
              defaultValue={currentScore}
              key={`${activity.id}-${criterion.id}-${currentScore}`}
              onBlur={(e) => {
                let val = parseInt(e.target.value, 10);
                if (isNaN(val) || val < 0) val = 0;
                if (val > max) val = max;
                if (val !== currentScore) {
                  handleUpdateCriterion(criterion, val);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.target.blur();
                }
              }}
              className="w-14 text-center rounded-lg border border-slate-200 bg-slate-50 px-1 py-1 text-xs font-bold text-slate-800 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition"
            />
            <span className="text-[11px] text-slate-400 font-medium">/{max}</span>
          </div>
        </td>
      );
    }

    // Star Rating Criterion (Soft skills / Presentation / Conduct)
    if (criterion.type === "rating") {
      const currentStars = Math.round((currentScore / (max || 1)) * 5);
      return (
        <td key={criterion.id} className="px-3 py-3.5 text-center whitespace-nowrap">
          <div className="flex flex-col items-center justify-center gap-0.5">
            <div className="flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => handleRatingStarClick(criterion, star)}
                  title={`${star} Star (${Math.round((star / 5) * max)} pts)`}
                  className="p-0.5 transition-transform hover:scale-125 focus:outline-none cursor-pointer"
                >
                  <Star
                    size={14}
                    className={`${
                      star <= currentStars
                        ? "fill-amber-400 text-amber-400"
                        : "text-slate-300 hover:text-slate-400"
                    }`}
                  />
                </button>
              ))}
            </div>
            <span className="text-[10px] text-slate-400 font-medium">
              {currentScore}/{max} pts
            </span>
          </div>
        </td>
      );
    }

    // Fallback
    return (
      <td key={criterion.id} className="px-3 py-3.5 text-center whitespace-nowrap text-xs text-slate-500">
        {currentScore} pts
      </td>
    );
  };

  // Compute live score dynamically from active criteria
  const liveTotalScore = criteria.reduce(
    (sum, c) => sum + getCriterionScore(activity, c),
    0
  );

  return (
    <>
      <tr className="border-b border-slate-100 hover:bg-blue-50/30 transition-colors">
        {/* Roll Number */}
        <td className="px-4 py-3.5 whitespace-nowrap">
          <span className="font-mono text-xs font-bold text-slate-600 bg-slate-100 px-2 py-1 rounded-md">
            {activity.student?.roll_no || "—"}
          </span>
        </td>

        {/* Student Name */}
        <td className="px-4 py-3.5 whitespace-nowrap">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-700 font-bold text-xs shrink-0">
              {activity.student?.name?.charAt(0) || "S"}
            </div>
            <div>
              <p className="font-semibold text-slate-800 text-sm">
                {activity.student?.name}
              </p>
              <p className="text-[11px] text-slate-400">
                {activity.student?.department}
              </p>
            </div>
          </div>
        </td>

        {/* Dynamic Criteria Cells */}
        {criteria.map((c) => renderCriterionCell(c))}

        {/* Total Score Badge */}
        <td className="px-4 py-3.5 text-center whitespace-nowrap">
          <span className="inline-flex items-center gap-1 font-bold text-xs px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
            <Sparkles size={11} className="text-blue-500" />
            {liveTotalScore}
          </span>
        </td>

        {/* Action / Details */}
        <td className="px-4 py-3.5 text-center whitespace-nowrap">
          <div className="flex items-center justify-center gap-1.5">
            {hasSubmissions && (
              <button
                type="button"
                onClick={() => setShowSubmissionReview(true)}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 px-2.5 py-1 text-xs font-bold transition shadow-2xs cursor-pointer"
                title="Review student submitted task & award marks"
              >
                <Paperclip size={12} className="text-emerald-600" />
                <span>Review Task ({submissionCount})</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowDetails(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 hover:border-slate-300 transition cursor-pointer"
            >
              <FileText size={13} className="text-slate-500" />
              <span>Details</span>
            </button>
          </div>
        </td>
      </tr>

      <ReviewSubmissionModal
        open={showSubmissionReview}
        activity={activity}
        criteria={criteria}
        criterionTasks={criterionTasks}
        onClose={() => setShowSubmissionReview(false)}
        onSave={(updatedActivity) => {
          onUpdate(updatedActivity);
        }}
      />

      <StudentDetailsModal
        open={showDetails}
        activity={activity}
        criteria={criteria}
        rubric={rubric}
        onClose={() => setShowDetails(false)}
        onSave={(updatedActivity) => {
          onUpdate(updatedActivity);
          setShowDetails(false);
        }}
      />
    </>
  );
}

export default LiveStudentRow;
