/**
 * Helper utilities for dynamic classroom scoring criteria and rubrics.
 */

export const getActiveCriteria = (rubric) => {
  if (rubric?.custom_criteria && Array.isArray(rubric.custom_criteria) && rubric.custom_criteria.length > 0) {
    return rubric.custom_criteria;
  }

  // Fallback to legacy rubric properties if custom_criteria is not set
  const criteria = [
    { id: "attendance", name: "Attendance", max_marks: Number(rubric?.attendance_weight ?? 10), type: "check", canDelete: false },
  ];
  if (rubric?.show_oral !== false) {
    criteria.push({ id: "oral", name: "Oral / Viva", max_marks: Number(rubric?.oral_weight ?? 20), type: "check", canDelete: true });
  }
  if (rubric?.show_written !== false) {
    criteria.push({ id: "written", name: "Written Work", max_marks: Number(rubric?.written_weight ?? 20), type: "check", canDelete: true });
  }
  if (rubric?.show_coding !== false) {
    criteria.push({ id: "coding", name: "Coding Exercise", max_marks: Number(rubric?.coding_weight ?? 25), type: "check", canDelete: true });
  }
  if (rubric?.show_homework !== false) {
    criteria.push({ id: "homework", name: "Homework", max_marks: Number(rubric?.homework_weight ?? 15), type: "check", canDelete: true });
  }
  if (rubric?.show_soft_skills !== false) {
    criteria.push({ id: "soft_skills", name: "Soft Skills", max_marks: Number(rubric?.soft_skills_weight ?? 10), type: "rating", canDelete: true });
  }
  return criteria;
};

export const getCriterionScore = (activity, criterion) => {
  if (!activity || !criterion) return 0;

  // 1. Check custom_scores dictionary first
  if (activity.custom_scores && criterion.id in activity.custom_scores) {
    const val = Number(activity.custom_scores[criterion.id]);
    return isNaN(val) ? 0 : val;
  }

  // 2. Fallback to legacy fields
  const max = Number(criterion.max_marks || 0);
  switch (criterion.id) {
    case "attendance":
      if (activity.attendance === "Present") return max;
      if (activity.attendance === "Late") return Math.round(max / 2);
      return 0;
    case "oral":
      return activity.oral_answer ? max : 0;
    case "written":
      return activity.written_answer ? max : 0;
    case "coding":
      return activity.coding_answer ? max : 0;
    case "homework":
      return activity.homework_completed ? max : 0;
    case "soft_skills": {
      const sum = (activity.confidence || 0) + (activity.communication || 0) + (activity.understanding || 0) + (activity.behaviour || 0);
      return Math.round((sum / 20) * max);
    }
    default:
      return 0;
  }
};

export const calculateTotalScore = (activity, criteria) => {
  if (!criteria || !Array.isArray(criteria)) return activity?.participation_score || 0;
  return criteria.reduce((sum, c) => sum + getCriterionScore(activity, c), 0);
};
