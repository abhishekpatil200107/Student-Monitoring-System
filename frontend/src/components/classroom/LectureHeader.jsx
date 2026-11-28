import React from "react";
import { Play, Square, MonitorSmartphone, Sliders } from "lucide-react";
import Button from "../ui/Button";

function LectureHeader({
  onStart,
  onEnd,
  hasLecture,
  onConfigureRubric,
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-2xl bg-white p-6 shadow-sm border border-slate-200/90">
      <div className="flex items-center gap-4">
        <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/20 shrink-0">
          <MonitorSmartphone size={26} />
        </div>

        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-800 sm:text-2xl">
              Live classroom
            </h1>
            {hasLecture && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 border border-emerald-200">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                <span>Session Live</span>
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
            Monitor classroom activity, track oral and written participation, and score students in real time.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0 flex-wrap">
        {onConfigureRubric && (
          <Button
            variant="outline"
            size="md"
            icon={Sliders}
            onClick={onConfigureRubric}
            className="font-bold border-slate-200 hover:border-blue-400 hover:text-blue-600 bg-white"
          >
            Customize criteria
          </Button>
        )}

        {hasLecture ? (
          <Button
            variant="danger"
            size="md"
            icon={Square}
            onClick={onEnd}
            className="shadow-sm font-bold"
          >
            End Lecture
          </Button>
        ) : (
          <Button
            variant="primary"
            size="md"
            icon={Play}
            onClick={onStart}
            className="shadow-md shadow-blue-500/20 font-bold"
          >
            Start lecture
          </Button>
        )}
      </div>
    </div>
  );
}

export default LectureHeader;
