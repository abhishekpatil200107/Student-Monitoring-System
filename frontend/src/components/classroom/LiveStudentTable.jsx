import React from "react";
import LiveStudentRow from "./LiveStudentRow";
import { getActiveCriteria } from "../../utils/rubricUtils";
import { Award } from "lucide-react";

function LiveStudentTable({ activities, onUpdate, rubric, criterionTasks = {} }) {
  const criteria = getActiveCriteria(rubric);
  const totalMaxMarks = criteria.reduce((sum, c) => sum + Number(c.max_marks || 0), 0);

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200/90 shadow-2xs">
      <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
        <thead className="bg-slate-50/90 text-xs font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap">
          <tr>
            <th className="px-4 py-3.5">Roll</th>
            <th className="px-4 py-3.5">Student</th>

            {/* Dynamic Assessment Criteria Headers */}
            {criteria.map((c) => (
              <th key={c.id} className="px-3 py-3.5 text-center">
                <div className="flex flex-col items-center justify-center">
                  <span className="font-bold text-slate-700">{c.name}</span>
                  <span className="text-[10px] text-blue-600 font-medium">
                    ({c.max_marks} pts)
                  </span>
                </div>
              </th>
            ))}

            <th className="px-4 py-3.5 text-center">
              <div className="flex flex-col items-center justify-center">
                <span className="font-bold text-slate-700">Total Score</span>
                <span className="text-[10px] text-slate-400 font-normal">
                  (Max {totalMaxMarks})
                </span>
              </div>
            </th>
            <th className="px-4 py-3.5 text-center">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {activities.map((activity) => (
            <LiveStudentRow
              key={activity.id}
              activity={activity}
              rubric={rubric}
              criteria={criteria}
              criterionTasks={criterionTasks}
              onUpdate={onUpdate}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default LiveStudentTable;
