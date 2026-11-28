import React from "react";
import { Star } from "lucide-react";

function RatingStars({
  value = 0,
  field,
  activity,
  onUpdate,
  updateActivity,
  readonly = false,
  onScoreChange,
}) {
  const handleClick = async (rating) => {
    if (readonly) return;
    try {
      const nextRating = rating === value ? 0 : rating;
      const payload = { [field]: nextRating };
      if (onScoreChange) {
        payload.participation_score = onScoreChange(field, nextRating);
      }
      const updated = await updateActivity(activity.id, payload);
      if (onUpdate) onUpdate({ ...updated, ...payload });
    } catch (err) {
      console.error(`Error updating ${field}:`, err);
    }
  };

  return (
    <div className="flex items-center gap-0.5 justify-center">
      {[1, 2, 3, 4, 5].map((star) => {
        const isFilled = star <= Number(value || 0);
        return (
          <button
            key={star}
            type="button"
            disabled={readonly}
            onClick={() => handleClick(star)}
            title={`${star} / 5`}
            className={`p-0.5 transition-transform hover:scale-125 focus:outline-none ${
              readonly ? "cursor-default" : "cursor-pointer"
            }`}
          >
            <Star
              size={15}
              className={`${
                isFilled
                  ? "fill-amber-400 text-amber-400"
                  : "text-slate-300 hover:text-slate-400"
              }`}
            />
          </button>
        );
      })}
    </div>
  );
}

export default RatingStars;
