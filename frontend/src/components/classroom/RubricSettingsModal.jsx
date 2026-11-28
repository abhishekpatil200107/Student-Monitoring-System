import React, { useState, useEffect } from "react";
import {
  X,
  Sliders,
  Sparkles,
  Check,
  Code2,
  BookOpen,
  GraduationCap,
  FlaskConical,
  Award,
  Save,
  CheckCircle2,
  Plus,
  Trash2,
  Layers,
  HelpCircle,
  Tag,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";
import Button from "../ui/Button";
import { saveSubjectRubric, getSubjectRubric } from "../../services/classroomService";
import toast from "react-hot-toast";

const PRESETS = [
  {
    key: "coding",
    name: "Coding / Computer Science",
    icon: Code2,
    desc: "Optimized for programming, algorithms, and technical lab execution.",
    criteria: [
      { id: "attendance", name: "Classroom Attendance", max_marks: 10, type: "check", canDelete: false },
      { id: "coding", name: "Coding & Algorithm Practice", max_marks: 35, type: "check" },
      { id: "written", name: "Written Work & Formulas", max_marks: 20, type: "check" },
      { id: "oral", name: "Oral / Viva Answers", max_marks: 15, type: "check" },
      { id: "homework", name: "Homework & Assignments", max_marks: 15, type: "check" },
      { id: "soft_skills", name: "Conduct & Behaviour", max_marks: 5, type: "rating" },
    ],
  },
  {
    key: "theory",
    name: "Theory / Lecture Discussion",
    icon: BookOpen,
    desc: "Optimized for core theory, written analysis, and classroom discussions. Coding removed.",
    criteria: [
      { id: "attendance", name: "Classroom Attendance", max_marks: 10, type: "check", canDelete: false },
      { id: "oral", name: "Oral Discussion & Viva", max_marks: 30, type: "check" },
      { id: "written", name: "Written Analysis & Notes", max_marks: 35, type: "check" },
      { id: "homework", name: "Homework & Pre-reading", max_marks: 15, type: "check" },
      { id: "soft_skills", name: "Engagement & Communication", max_marks: 10, type: "rating" },
    ],
  },
  {
    key: "lab",
    name: "Practical / Hands-On Lab",
    icon: FlaskConical,
    desc: "Focus on practical experiments, technical coding implementation, and viva voce.",
    criteria: [
      { id: "attendance", name: "Lab Attendance", max_marks: 10, type: "check", canDelete: false },
      { id: "coding", name: "Lab Experiment Execution", max_marks: 40, type: "score" },
      { id: "oral", name: "Viva Voce", max_marks: 20, type: "score" },
      { id: "written", name: "Lab Manual & Journal", max_marks: 15, type: "check" },
      { id: "homework", name: "Pre-Lab Preparation", max_marks: 15, type: "check" },
    ],
  },
  {
    key: "seminar",
    name: "Seminar & Viva Presentation",
    icon: GraduationCap,
    desc: "Focus on oral delivery, research notes, confidence, and communicative poise.",
    criteria: [
      { id: "attendance", name: "Session Attendance", max_marks: 10, type: "check", canDelete: false },
      { id: "oral", name: "Presentation & Delivery", max_marks: 40, type: "score" },
      { id: "written", name: "Research Report / Slides", max_marks: 25, type: "check" },
      { id: "soft_skills", name: "Poise, Comm. & Q&A", max_marks: 15, type: "rating" },
      { id: "homework", name: "Handouts / Preparation", max_marks: 10, type: "check" },
    ],
  },
];

const SUGGESTIONS = [
  { name: "Live Quiz / Test", defaultMarks: 15, type: "score" },
  { name: "Presentation / Pitch", defaultMarks: 20, type: "score" },
  { name: "Lab Practical Task", defaultMarks: 25, type: "score" },
  { name: "Mini Project Demo", defaultMarks: 30, type: "score" },
  { name: "Group Activity", defaultMarks: 15, type: "check" },
  { name: "Code Review / Debugging", defaultMarks: 20, type: "score" },
];

function RubricSettingsModal({
  open,
  onClose,
  subjectId,
  subjectName,
  currentRubric,
  onRubricSaved,
}) {
  const [criteria, setCriteria] = useState([]);
  const [subjectType, setSubjectType] = useState("coding");
  const [saving, setSaving] = useState(false);

  // New Custom Assessment Component Inputs
  const [newPartName, setNewPartName] = useState("");
  const [newPartMarks, setNewPartMarks] = useState(15);
  const [newPartType, setNewPartType] = useState("check");
  const [showAddForm, setShowAddForm] = useState(false);

  const applyRubricData = (rubric) => {
    if (!rubric) {
      setCriteria(PRESETS[0].criteria.map((c) => ({ ...c })));
      setSubjectType("coding");
      return;
    }

    setSubjectType(rubric.subject_type || "coding");

    if (Array.isArray(rubric.custom_criteria) && rubric.custom_criteria.length > 0) {
      setCriteria(
        rubric.custom_criteria.map((c) => ({
          ...c,
          max_marks: Number(c.max_marks || 0),
        }))
      );
    } else {
      // Build initial criteria from rubric weights
      const list = [
        {
          id: "attendance",
          name: "Classroom Attendance",
          max_marks: Number(rubric.attendance_weight ?? 10),
          type: "check",
          canDelete: false,
        },
      ];
      if (rubric.show_coding !== false && Number(rubric.coding_weight ?? 25) > 0) {
        list.push({
          id: "coding",
          name: "Coding & Problem Solving",
          max_marks: Number(rubric.coding_weight ?? 25),
          type: "check",
        });
      }
      if (rubric.show_homework !== false && Number(rubric.homework_weight ?? 15) > 0) {
        list.push({
          id: "homework",
          name: "Homework / Assignment",
          max_marks: Number(rubric.homework_weight ?? 15),
          type: "check",
        });
      }
      if (rubric.show_oral !== false && Number(rubric.oral_weight ?? 20) > 0) {
        list.push({
          id: "oral",
          name: "Oral Discussion / Viva",
          max_marks: Number(rubric.oral_weight ?? 20),
          type: "check",
        });
      }
      if (rubric.show_written !== false && Number(rubric.written_weight ?? 20) > 0) {
        list.push({
          id: "written",
          name: "Written Work & Notes",
          max_marks: Number(rubric.written_weight ?? 20),
          type: "check",
        });
      }
      if (rubric.show_soft_skills !== false && Number(rubric.soft_skills_weight ?? 10) > 0) {
        list.push({
          id: "soft_skills",
          name: "Conduct & Soft Skills",
          max_marks: Number(rubric.soft_skills_weight ?? 10),
          type: "rating",
        });
      }
      setCriteria(list);
    }
  };

  useEffect(() => {
    if (!open) return;

    if (currentRubric && (Number(currentRubric.subject) === Number(subjectId) || !currentRubric.subject)) {
      applyRubricData(currentRubric);
    } else if (subjectId) {
      getSubjectRubric(subjectId)
        .then((rub) => applyRubricData(rub))
        .catch((err) => {
          console.warn("Could not load rubric for subject, applying default:", err);
          applyRubricData(null);
        });
    } else {
      applyRubricData(null);
    }
  }, [currentRubric, open, subjectId]);

  if (!open) return null;

  const totalPoints = criteria
    .filter((c) => !c.excluded)
    .reduce((sum, c) => sum + (Number(c.max_marks) || 0), 0);

  const applyPreset = (preset) => {
    setSubjectType(preset.key);
    setCriteria(preset.criteria.map((c) => ({ ...c })));
    toast.success(`Applied ${preset.name} template!`);
  };

  const handleUpdateCriterion = (index, field, value) => {
    setCriteria((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
    setSubjectType("custom");
  };

  const handleRemoveCriterion = (index) => {
    setCriteria((prev) => prev.filter((_, i) => i !== index));
    setSubjectType("custom");
  };

  const handleAddCustomPart = (e) => {
    if (e) e.preventDefault();
    if (!newPartName.trim()) {
      toast.error("Please enter a name for the evaluation component.");
      return;
    }

    const uniqueId =
      "custom_" +
      newPartName.toLowerCase().replace(/[^a-z0-9]/g, "_") +
      "_" +
      Date.now().toString(36);

    const newCriterion = {
      id: uniqueId,
      name: newPartName.trim(),
      max_marks: Number(newPartMarks) || 10,
      type: newPartType || "check",
    };

    setCriteria((prev) => [...prev, newCriterion]);
    setNewPartName("");
    setNewPartMarks(15);
    setNewPartType("check");
    setShowAddForm(false);
    setSubjectType("custom");
    toast.success(`Added "${newCriterion.name}" (${newCriterion.max_marks} pts)`);
  };

  const handleAddSuggestion = (sug) => {
    const uniqueId =
      "custom_" +
      sug.name.toLowerCase().replace(/[^a-z0-9]/g, "_") +
      "_" +
      Date.now().toString(36);

    const newCriterion = {
      id: uniqueId,
      name: sug.name,
      max_marks: sug.defaultMarks,
      type: sug.type,
    };

    setCriteria((prev) => [...prev, newCriterion]);
    setSubjectType("custom");
    toast.success(`Added "${sug.name}" (${sug.defaultMarks} pts)`);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!subjectId) {
      toast.error("Subject ID is missing.");
      return;
    }

    if (criteria.length === 0) {
      toast.error("Please include at least one assessment component.");
      return;
    }

    try {
      setSaving(true);

      const activeCriteriaList = criteria.filter((c) => !c.excluded);
      if (activeCriteriaList.length === 0) {
        toast.error("Please include at least one active assessment component.");
        setSaving(false);
        return;
      }

      // Map dynamic criteria back to legacy fields for backward compatibility
      const attendanceItem = activeCriteriaList.find((c) => c.id === "attendance");
      const codingItem = activeCriteriaList.find(
        (c) => c.id === "coding" || c.id === "coding_answer"
      );
      const homeworkItem = activeCriteriaList.find(
        (c) => c.id === "homework" || c.id === "homework_completed"
      );
      const oralItem = activeCriteriaList.find(
        (c) => c.id === "oral" || c.id === "oral_answer"
      );
      const writtenItem = activeCriteriaList.find(
        (c) => c.id === "written" || c.id === "written_answer"
      );
      const softSkillsItem = activeCriteriaList.find((c) => c.id === "soft_skills");

      const payload = {
        subject_id: subjectId,
        subject_type: subjectType,
        custom_criteria: activeCriteriaList,
        attendance_weight: attendanceItem ? Number(attendanceItem.max_marks) : 0,
        coding_weight: codingItem ? Number(codingItem.max_marks) : 0,
        homework_weight: homeworkItem ? Number(homeworkItem.max_marks) : 0,
        oral_weight: oralItem ? Number(oralItem.max_marks) : 0,
        written_weight: writtenItem ? Number(writtenItem.max_marks) : 0,
        soft_skills_weight: softSkillsItem ? Number(softSkillsItem.max_marks) : 0,
        show_coding: Boolean(codingItem),
        show_homework: Boolean(homeworkItem),
        show_oral: Boolean(oralItem),
        show_written: Boolean(writtenItem),
        show_soft_skills: Boolean(softSkillsItem),
      };

      const res = await saveSubjectRubric(payload);
      toast.success(
        `Scoring criteria saved for ${subjectName || "this subject"}! (${totalPoints} max pts)`
      );
      if (onRubricSaved) {
        onRubricSaved(res);
      }
      onClose();
    } catch (err) {
      console.error("Save rubric error:", err);
      toast.error("Failed to save scoring rubric.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-4 backdrop-blur-xs animate-fade-in">
      <div className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-3xl bg-white p-5 sm:p-7 shadow-2xl border border-slate-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <Sliders size={22} />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-800">
                Configure evaluation criteria
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Decide which assessment components to include, remove what you don't need, and set maximum marks for <strong className="text-slate-800">{subjectName || "Java Programming"}</strong>.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Preset Archetypes Bar */}
        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
              QUICK ARCHETYPES
            </label>
            <span className="text-[11px] text-slate-400">
              Pick a baseline, then customize
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {PRESETS.map((p) => {
              const Icon = p.icon;
              const isSelected = subjectType === p.key;
              return (
                <div
                  key={p.key}
                  onClick={() => applyPreset(p)}
                  className={`group relative flex flex-col justify-between p-3.5 rounded-2xl border-2 transition-all duration-200 cursor-pointer select-none ${
                    isSelected
                      ? "border-indigo-600 bg-indigo-50/70 shadow-sm ring-2 ring-indigo-500/20"
                      : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/80 shadow-2xs"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2.5">
                    <div
                      className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${
                        isSelected
                          ? "bg-indigo-600 text-white shadow-xs"
                          : "bg-slate-100 text-slate-600 group-hover:bg-slate-200"
                      }`}
                    >
                      <Icon size={18} />
                    </div>

                    {/* Selecting Option Checkmark Box */}
                    <div
                      className={`flex h-5 w-5 items-center justify-center rounded-full transition-all ${
                        isSelected
                          ? "bg-indigo-600 text-white shadow-xs scale-100 ring-2 ring-indigo-500/20"
                          : "border-2 border-slate-300 bg-white group-hover:border-slate-400 scale-95"
                      }`}
                    >
                      {isSelected && <Check size={12} className="stroke-[3]" />}
                    </div>
                  </div>

                  <div>
                    <p className={`text-xs font-black tracking-tight line-clamp-1 ${
                      isSelected ? "text-indigo-950" : "text-slate-800"
                    }`}>
                      {p.name.split("/")[0]}
                    </p>
                    <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">
                      {p.key === "coding"
                        ? "Technical labs & code"
                        : p.key === "theory"
                        ? "Lectures & discussion"
                        : p.key === "lab"
                        ? "Practical execution"
                        : "Presentation & viva"}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Active Assessment Components List */}
        <form onSubmit={handleSave} className="mt-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-800">
                ACTIVE COMPONENTS & SCORE DISTRIBUTION
              </span>
              <p className="text-[11px] text-slate-500">
                Rename, adjust marks or remove any component. Only active criteria appear in live class.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-bold">
              <span className="text-slate-500">Total max marks:</span>
              <span
                className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                  totalPoints === 100
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-indigo-100 text-indigo-800"
                }`}
              >
                {totalPoints} pts
              </span>
            </div>
          </div>

          {/* List of Criteria Rows with Selecting Checkmark Box */}
          <div className="space-y-2.5 max-h-[38vh] overflow-y-auto pr-1">
            {criteria.map((c, index) => {
              const isAttendance = c.id === "attendance";
              const isExcluded = c.excluded === true;

              return (
                <div
                  key={c.id || index}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl border transition-all ${
                    isExcluded
                      ? "border-dashed border-slate-200 bg-slate-100/60 opacity-60"
                      : "border-slate-200 bg-white hover:border-slate-300 shadow-2xs"
                  }`}
                >
                  {/* Selecting Option Checkmark Box & Part Name */}
                  <div className="flex-1 min-w-0 flex items-start sm:items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (isAttendance) return;
                        handleUpdateCriterion(index, "excluded", !isExcluded);
                      }}
                      disabled={isAttendance}
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition cursor-pointer mt-0.5 sm:mt-0 ${
                        isAttendance
                          ? "border-emerald-600 bg-emerald-600 text-white cursor-default shadow-2xs"
                          : !isExcluded
                          ? "border-indigo-600 bg-indigo-600 text-white shadow-2xs"
                          : "border-slate-300 bg-white text-transparent hover:border-slate-400"
                      }`}
                      title={
                        isAttendance
                          ? "Mandatory criterion"
                          : !isExcluded
                          ? "Included in scoring (Click to exclude)"
                          : "Excluded from scoring (Click to include)"
                      }
                    >
                      {(!isExcluded || isAttendance) && <Check size={14} className="stroke-[3]" />}
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold text-slate-400 shrink-0">
                          #{index + 1}
                        </span>
                        <input
                          type="text"
                          value={c.name}
                          disabled={isExcluded}
                          onChange={(e) =>
                            handleUpdateCriterion(index, "name", e.target.value)
                          }
                          className="flex-1 text-xs font-bold text-slate-800 bg-transparent border-b border-dashed border-slate-300 hover:border-indigo-400 focus:border-indigo-600 focus:bg-white px-1.5 py-0.5 rounded outline-none transition disabled:text-slate-400"
                          placeholder="e.g. Coding Task, Homework, Quiz"
                        />
                      </div>

                      <div className="flex items-center gap-2 mt-1.5 ml-6">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Mode:
                        </span>
                        <select
                          value={c.type || "check"}
                          disabled={isExcluded}
                          onChange={(e) =>
                            handleUpdateCriterion(index, "type", e.target.value)
                          }
                          className="text-[11px] font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-2 py-0.5 cursor-pointer outline-none focus:border-indigo-500 focus:bg-white"
                        >
                          <option value="check">Checkmark (Complete / Incomplete)</option>
                          <option value="score">Numeric Marks Input (0 to Max)</option>
                          <option value="rating">5-Star Qualitative Rating</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Marks Input & Delete Button */}
                  <div className="flex items-center justify-end gap-2.5 self-end sm:self-auto shrink-0">
                    <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl shadow-2xs">
                      <span className="text-[11px] font-bold text-slate-500">Max Marks:</span>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={c.max_marks}
                        disabled={isExcluded}
                        onChange={(e) =>
                          handleUpdateCriterion(
                            index,
                            "max_marks",
                            Number(e.target.value) || 0
                          )
                        }
                        className="w-14 text-center font-black text-xs text-slate-900 border-none bg-white shadow-inner rounded px-1.5 py-0.5 outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-slate-100 disabled:text-slate-400"
                      />
                      <span className="text-xs font-bold text-indigo-600">pts</span>
                    </div>

                    {/* Remove Button */}
                    {!isAttendance && (
                      <button
                        type="button"
                        onClick={() => handleRemoveCriterion(index)}
                        className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 border border-transparent hover:border-rose-200 transition cursor-pointer"
                        title={`Remove "${c.name}" from live assessment`}
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Quick Suggestions & Add Custom Component Form */}
          <div className="rounded-2xl border border-dashed border-indigo-200 bg-indigo-50/40 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-xs font-bold text-indigo-900 flex items-center gap-1.5">
                <Sparkles size={14} className="text-indigo-600" />
                Quick Suggestions to Add
              </span>
              {!showAddForm && (
                <button
                  type="button"
                  onClick={() => setShowAddForm(true)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700 hover:text-indigo-900 transition cursor-pointer"
                >
                  <Plus size={14} />
                  <span>Custom Component...</span>
                </button>
              )}
            </div>

            {/* Quick Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              {SUGGESTIONS.filter(
                (s) =>
                  !criteria.some(
                    (c) => c.name.toLowerCase() === s.name.toLowerCase()
                  )
              ).map((sug) => (
                <button
                  key={sug.name}
                  type="button"
                  onClick={() => handleAddSuggestion(sug)}
                  className="inline-flex items-center gap-1 text-xs font-semibold bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-600 hover:text-white px-2.5 py-1 rounded-full transition shadow-2xs cursor-pointer"
                >
                  <Plus size={11} />
                  <span>{sug.name}</span>
                  <span className="opacity-75 font-mono text-[10px]">
                    ({sug.defaultMarks}p)
                  </span>
                </button>
              ))}
            </div>

            {/* Custom Component Input Form */}
            {showAddForm && (
              <div className="pt-2 border-t border-indigo-100 flex flex-col sm:flex-row items-center gap-2">
                <input
                  type="text"
                  value={newPartName}
                  onChange={(e) => setNewPartName(e.target.value)}
                  placeholder="Component Name (e.g. Live Quiz, Viva Exam, Practical Task)"
                  className="flex-1 w-full text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-indigo-600"
                />
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={newPartMarks}
                    onChange={(e) => setNewPartMarks(e.target.value)}
                    placeholder="Marks"
                    className="w-20 text-xs font-bold text-slate-800 bg-white border border-slate-200 rounded-xl px-2.5 py-2 text-center outline-none focus:border-indigo-600"
                    title="Max Marks"
                  />
                  <select
                    value={newPartType}
                    onChange={(e) => setNewPartType(e.target.value)}
                    className="text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-xl px-2 py-2 outline-none focus:border-indigo-600 cursor-pointer"
                  >
                    <option value="check">Checkmark</option>
                    <option value="score">Numeric Marks</option>
                    <option value="rating">5-Star</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleAddCustomPart}
                    className="rounded-xl bg-indigo-600 text-white px-3 py-2 text-xs font-bold hover:bg-indigo-700 transition cursor-pointer shrink-0"
                  >
                    Add
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="rounded-xl bg-white border border-slate-200 text-slate-500 px-2.5 py-2 text-xs font-bold hover:bg-slate-50 transition cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Action Footer */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100">
            <span className="text-[11px] text-slate-400">
              Only the active criteria above will appear in the classroom live evaluation table.
            </span>
            <div className="flex items-center justify-end gap-2">
              <Button variant="secondary" size="sm" type="button" onClick={onClose}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                type="submit"
                icon={Save}
                loading={saving}
                className="font-bold shadow-sm"
              >
                Save & apply to live classroom
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default RubricSettingsModal;

