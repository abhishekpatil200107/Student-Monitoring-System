import React, { useEffect, useState, useMemo } from "react";
import {
  BookOpenCheck,
  Plus,
  Calendar,
  Clock,
  BookOpen,
  Search,
  X,
  Eye,
  CheckCircle2,
  Clock3,
  AlertCircle,
  MessageSquare,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  RotateCcw,
  Timer,
  Sparkles,
  Flame,
} from "lucide-react";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import Badge from "../../components/ui/Badge";
import AddStudentDiaryModal from "../../components/dailyDiary/AddStudentDiaryModal";
import ViewDiaryModal from "../../components/dailyDiary/ViewDiaryModal";
import { getDailyDiaries } from "../../services/dailyDiaryService";

function StudentDiary() {
  const [diaries, setDiaries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [openAddModal, setOpenAddModal] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [selectedDiary, setSelectedDiary] = useState(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [nextPage, setNextPage] = useState(null);
  const [previousPage, setPreviousPage] = useState(null);

  // Live Stopwatch State
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [prefillHours, setPrefillHours] = useState(null);

  useEffect(() => {
    let interval = null;
    if (isTimerRunning) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning]);

  const formatTimer = (secs) => {
    const hrs = Math.floor(secs / 3600);
    const mins = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return `${hrs.toString().padStart(2, "0")}:${mins.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  useEffect(() => {
    loadDiaries(currentPage);
  }, [currentPage]);

  const loadDiaries = async (page = currentPage) => {
    try {
      setLoading(true);
      const data = await getDailyDiaries(page);
      setDiaries(data.results || []);
      setTotalRecords(data.count || 0);
      setNextPage(data.next);
      setPreviousPage(data.previous);
    } catch (err) {
      console.error("Error loading student diaries:", err);
    } finally {
      setLoading(false);
    }
  };

  // Compute metrics
  const totalHours = diaries.reduce((acc, d) => acc + (parseFloat(d.study_hours) || 0), 0);
  const approvedCount = diaries.filter((d) => d.status === "Approved" || d.status === "Completed").length;
  const pendingCount = diaries.filter((d) => d.status === "Pending").length;

  // Consistency Streak
  const streakCount = useMemo(() => {
    if (!diaries || diaries.length === 0) return 0;
    const uniqueDates = [...new Set(diaries.map((d) => d.date))].filter(Boolean).sort().reverse();
    if (uniqueDates.length === 0) return 0;

    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const firstDate = new Date(uniqueDates[0]);
    firstDate.setHours(0, 0, 0, 0);
    const diffDays = Math.round((today - firstDate) / (1000 * 60 * 60 * 24));

    if (diffDays <= 1) {
      streak = 1;
      let curr = firstDate;
      for (let i = 1; i < uniqueDates.length; i++) {
        const next = new Date(uniqueDates[i]);
        next.setHours(0, 0, 0, 0);
        const dayGap = Math.round((curr - next) / (1000 * 60 * 60 * 24));
        if (dayGap === 1) {
          streak++;
          curr = next;
        } else {
          break;
        }
      }
    }
    return streak;
  }, [diaries]);

  // Filter
  const filteredDiaries = diaries.filter((item) => {
    const text = search.toLowerCase();
    const matchesSearch =
      item.subject?.toLowerCase().includes(text) ||
      item.topics?.toLowerCase().includes(text) ||
      item.homework?.toLowerCase().includes(text) ||
      item.date?.includes(text);

    if (selectedStatus === "ALL") return matchesSearch;
    return matchesSearch && item.status?.toUpperCase() === selectedStatus.toUpperCase();
  });

  return (
    <div className="space-y-6 sm:space-y-7 w-full max-w-full">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 border border-indigo-100">
            <BookOpenCheck size={13} />
            <span>Self-Study & Homework Journal</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
            My Daily Study Diary
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Log your daily study sessions, track homework assignments, and receive teacher reviews.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          icon={Plus}
          onClick={() => setOpenAddModal(true)}
          className="self-start sm:self-auto font-semibold shadow-sm"
        >
          Add Study Log
        </Button>
      </div>

      {/* Live Self-Study Stopwatch Tool */}
      <div className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 via-blue-50 to-indigo-50 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shrink-0">
            <Timer size={22} className={isTimerRunning ? "animate-spin" : ""} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs sm:text-sm font-bold text-slate-800">
                Live Self-Study Session Stopwatch
              </h3>
              {isTimerRunning && (
                <span className="flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-700 px-2 py-0.5 text-[10px] font-bold">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
                  Recording
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Track your daily study duration live and automatically log verified hours to your diary.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0 flex-wrap">
          <span className="font-mono text-xl sm:text-2xl font-black text-indigo-900 tracking-wider bg-white px-3.5 py-1.5 rounded-xl border border-indigo-100 shadow-2xs">
            {formatTimer(timerSeconds)}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsTimerRunning((prev) => !prev)}
              className={`btn btn-sm ${
                isTimerRunning ? "btn-secondary text-amber-600 font-bold" : "btn-primary font-bold"
              }`}
            >
              {isTimerRunning ? <><Pause size={13} /> Pause</> : <><Play size={13} /> Start Study</>}
            </button>

            {timerSeconds > 0 && (
              <button
                type="button"
                onClick={() => {
                  setIsTimerRunning(false);
                  setTimerSeconds(0);
                }}
                className="btn btn-secondary btn-sm p-2 text-slate-500"
                title="Reset timer"
              >
                <RotateCcw size={13} />
              </button>
            )}

            {timerSeconds >= 60 && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  const hrs = (timerSeconds / 3600).toFixed(1);
                  setPrefillHours(Number(hrs) > 0 ? hrs : "0.5");
                  setOpenAddModal(true);
                }}
                className="text-xs font-bold bg-emerald-600 hover:bg-emerald-700"
              >
                Log to Diary
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Entries</span>
            <div className="rounded-xl bg-indigo-50 p-2 text-indigo-600">
              <BookOpen size={15} />
            </div>
          </div>
          <p className="mt-3 text-2xl font-black text-slate-800 sm:text-3xl">{totalRecords}</p>
          <span className="text-[10px] font-medium text-slate-400">Logged logs</span>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Hours</span>
            <div className="rounded-xl bg-blue-50 p-2 text-blue-600">
              <Clock size={15} />
            </div>
          </div>
          <p className="mt-3 text-2xl font-black text-blue-600 sm:text-3xl">{totalHours.toFixed(1)} hrs</p>
          <span className="text-[10px] font-medium text-slate-400">Self-study time</span>
        </div>

        {/* Study Habit Streak */}
        <div className="rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/60 to-orange-50/50 p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between text-amber-600">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">Study Streak</span>
            <div className="rounded-xl bg-amber-500 text-white p-2 shadow-2xs">
              <Flame size={15} />
            </div>
          </div>
          <p className="mt-3 text-2xl font-black text-amber-900 sm:text-3xl flex items-center gap-1.5">
            <span>{streakCount}</span>
            <span className="text-sm font-bold text-amber-700">Days</span>
          </p>
          <span className="text-[10px] font-bold text-amber-600">
            {streakCount > 0 ? "Daily habit on fire!" : "Start today's streak"}
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Approved</span>
            <div className="rounded-xl bg-emerald-50 p-2 text-emerald-600">
              <CheckCircle2 size={15} />
            </div>
          </div>
          <p className="mt-3 text-2xl font-black text-emerald-600 sm:text-3xl">{approvedCount}</p>
          <span className="text-[10px] font-medium text-slate-400">Faculty validated</span>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Pending</span>
            <div className="rounded-xl bg-purple-50 p-2 text-purple-600">
              <Clock3 size={15} />
            </div>
          </div>
          <p className="mt-3 text-2xl font-black text-purple-600 sm:text-3xl">{pendingCount}</p>
          <span className="text-[10px] font-medium text-slate-400">Awaiting review</span>
        </div>
      </div>

      {/* Diary Table Card */}
      <Card padding="none" className="overflow-hidden w-full">
        {/* Filter Bar */}
        <div className="border-b border-slate-100 p-4 sm:p-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {["ALL", "APPROVED", "REVIEWED", "PENDING"].map((st) => (
              <button
                key={st}
                onClick={() => setSelectedStatus(st)}
                className={`rounded-xl px-3 py-1.5 text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                  selectedStatus === st
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {st.charAt(0) + st.slice(1).toLowerCase()}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64">
            <Search
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              placeholder="Search by subject, topic..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-9.5 pr-8 text-xs text-slate-800 placeholder-slate-400 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:text-slate-600"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="overflow-x-auto w-full -webkit-overflow-scrolling-touch">
          {loading ? (
            <div className="py-16 text-center text-slate-400">
              <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
              <p className="mt-3 text-xs font-medium">Loading your study logs...</p>
            </div>
          ) : filteredDiaries.length === 0 ? (
            <div className="py-16 text-center text-slate-400 px-4">
              <BookOpenCheck size={36} className="mx-auto text-slate-300" />
              <h4 className="mt-3 text-sm font-bold text-slate-700">No study logs found</h4>
              <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                {search
                  ? "No logs match your filter criteria."
                  : "You haven't logged any daily study sessions yet. Click Add Study Log to start!"}
              </p>
              {!search && (
                <div className="mt-4">
                  <Button variant="primary" size="sm" icon={Plus} onClick={() => setOpenAddModal(true)}>
                    Add First Study Log
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <table className="table-premium w-full text-left">
              <thead>
                <tr>
                  <th className="whitespace-nowrap">Date</th>
                  <th className="whitespace-nowrap">Subject</th>
                  <th className="whitespace-nowrap">Study Hours</th>
                  <th>Topics Covered</th>
                  <th>Homework & Tasks</th>
                  <th className="whitespace-nowrap">Status</th>
                  <th className="whitespace-nowrap">Faculty Feedback</th>
                  <th className="text-right whitespace-nowrap">Details</th>
                </tr>
              </thead>
              <tbody>
                {filteredDiaries.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition group">
                    <td className="whitespace-nowrap">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                        <Calendar size={13} className="text-slate-400 shrink-0" />
                        <span>{item.date}</span>
                      </div>
                    </td>

                    <td className="whitespace-nowrap">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-900">
                        <BookOpen size={13} className="text-indigo-500 shrink-0" />
                        <span>{item.subject}</span>
                      </div>
                    </td>

                    <td className="whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
                        <Clock size={11} className="text-slate-400" />
                        {item.study_hours} hrs
                      </span>
                    </td>

                    <td className="max-w-xs truncate text-xs text-slate-700">
                      {item.topics || "—"}
                    </td>

                    <td className="max-w-xs truncate text-xs text-slate-600">
                      {item.homework || "—"}
                    </td>

                    <td className="whitespace-nowrap">
                      <Badge
                        color={
                          item.status === "Approved" || item.status === "Completed"
                            ? "emerald"
                            : item.status === "Reviewed"
                            ? "blue"
                            : item.status === "Pending"
                            ? "amber"
                            : "rose"
                        }
                        size="sm"
                        dot={true}
                      >
                        {item.status || "Pending"}
                      </Badge>
                    </td>

                    <td className="max-w-xs truncate text-xs">
                      {item.remarks ? (
                        <span className="inline-flex items-center gap-1 text-slate-700 bg-indigo-50/80 px-2 py-0.5 rounded-lg border border-indigo-100 font-medium">
                          <MessageSquare size={11} className="text-indigo-600 shrink-0" />
                          <span className="truncate">{item.remarks}</span>
                        </span>
                      ) : (
                        <span className="text-slate-400 text-[11px]">—</span>
                      )}
                    </td>

                    <td className="text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDiary(item);
                          setViewOpen(true);
                        }}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer"
                        title="View Full Entry"
                      >
                        <Eye size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination Bar */}
        <div className="border-t border-slate-100 p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-xs text-slate-500">
            Total Records: <strong className="text-slate-800">{totalRecords}</strong>
          </span>

          <div className="flex items-center gap-2 self-center sm:self-auto">
            <Button
              variant="secondary"
              size="xs"
              icon={ChevronLeft}
              disabled={!previousPage}
              onClick={() => setCurrentPage((prev) => prev - 1)}
            >
              Previous
            </Button>
            <span className="text-xs font-semibold px-2 text-slate-700">
              Page {currentPage}
            </span>
            <Button
              variant="secondary"
              size="xs"
              icon={ChevronRight}
              iconPosition="right"
              disabled={!nextPage}
              onClick={() => setCurrentPage((prev) => prev + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </Card>

      {/* Add Modal */}
      <AddStudentDiaryModal
        open={openAddModal}
        initialHours={prefillHours}
        onClose={() => {
          setOpenAddModal(false);
          setPrefillHours(null);
        }}
        reload={() => loadDiaries(currentPage)}
      />

      {/* View Modal */}
      <ViewDiaryModal
        open={viewOpen}
        onClose={() => setViewOpen(false)}
        diary={selectedDiary}
      />
    </div>
  );
}

export default StudentDiary;

