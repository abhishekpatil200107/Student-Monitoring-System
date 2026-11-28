import { useEffect, useState } from "react";
import {
  BookOpenCheck,
  Search,
  Plus,
  Calendar,
  Clock,
  BookOpen,
  Eye,
  Pencil,
  Trash2,
  X,
  ChevronLeft,
  ChevronRight,
  Filter,
  CheckCircle2,
  GraduationCap,
} from "lucide-react";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import Badge from "../../components/ui/Badge";
import AddDiaryModal from "../../components/dailyDiary/AddDiaryModal";
import EditDiaryModal from "../../components/dailyDiary/EditDiaryModal";
import ViewDiaryModal from "../../components/dailyDiary/ViewDiaryModal";
import ReviewDiaryModal from "../../components/dailyDiary/ReviewDiaryModal";
import { useAuth } from "../../contexts/AuthContext";
import { getMySubjects } from "../../services/subjectService";

import {
  getDailyDiaries,
  deleteDailyDiary,
  reviewDailyDiary,
} from "../../services/dailyDiaryService";
import toast from "react-hot-toast";

function DailyDiary() {
  const { user } = useAuth();
  const isFaculty = user?.role === "FACULTY";

  const [diaries, setDiaries] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("");
  const [facultySubjects, setFacultySubjects] = useState([]);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [nextPage, setNextPage] = useState(null);
  const [previousPage, setPreviousPage] = useState(null);

  const [openModal, setOpenModal] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);

  const [selectedDiary, setSelectedDiary] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load faculty subjects if faculty role
  useEffect(() => {
    if (isFaculty) {
      getMySubjects()
        .then((subs) => {
          const list = Array.isArray(subs) ? subs : subs?.results || [];
          setFacultySubjects(list);
        })
        .catch((err) => console.error("Failed to load faculty subjects:", err));
    }
  }, [isFaculty]);

  // Load diaries when page or filter changes
  useEffect(() => {
    loadDiaries(currentPage, selectedSubject);
  }, [currentPage, selectedSubject]);

  const loadDiaries = async (page = currentPage, subject = selectedSubject) => {
    try {
      setLoading(true);
      const params = { page };
      if (subject) {
        params.subject = subject;
      }
      const data = await getDailyDiaries(params);

      setDiaries(data.results || []);
      setTotalRecords(data.count || 0);
      setNextPage(data.next);
      setPreviousPage(data.previous);
    } catch (err) {
      console.error("Diary Error:", err);
    } finally {
      setLoading(false);
    }
  };

  // Delete diary (admin only)
  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this diary entry?"
    );

    if (!confirmDelete) return;

    try {
      await deleteDailyDiary(id);
      await loadDiaries(currentPage, selectedSubject);
    } catch (err) {
      console.error("Delete diary error:", err);
    }
  };

  // Open edit modal (admin)
  const handleEdit = (diary) => {
    setSelectedDiary(diary);
    setEditOpen(true);
  };

  // Open review modal (faculty)
  const handleReview = (diary) => {
    setSelectedDiary(diary);
    setReviewOpen(true);
  };

  const handleBatchApprove = async () => {
    const pendingList = filteredDiaries.filter(
      (d) => !d.status || d.status.toLowerCase() === "pending"
    );
    if (!pendingList.length) {
      toast("No pending diary entries to approve in this view.");
      return;
    }
    try {
      for (const d of pendingList) {
        await reviewDailyDiary(d.id, {
          status: "Approved",
          remarks: "Verified and approved by subject instructor.",
        }).catch(() => {});
      }
      toast.success(`Batch approved ${pendingList.length} student diary entries!`);
      await loadDiaries(currentPage, selectedSubject);
    } catch (err) {
      console.error(err);
      toast.error("Failed to batch approve entries.");
    }
  };

  // Search diaries locally
  const filteredDiaries = diaries.filter((item) => {
    const searchText = search.toLowerCase();
    return (
      item.student_name?.toLowerCase().includes(searchText) ||
      item.student_roll_no?.toLowerCase().includes(searchText) ||
      item.subject?.toLowerCase().includes(searchText) ||
      item.status?.toLowerCase().includes(searchText) ||
      item.date?.includes(searchText)
    );
  });

  return (
    <div className="space-y-6 sm:space-y-7 w-full max-w-full">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 border border-indigo-100">
            <BookOpenCheck size={13} />
            <span>Academic Work Logs</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
            {isFaculty ? "Faculty Daily Diary Monitoring" : "Daily Study Diary"}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            {isFaculty
              ? "Monitor and review study logs submitted by students for your assigned courses."
              : "Track daily student self-study hours, syllabus coverage, and homework completion logs."}
          </p>
        </div>

        {/* Action Button: Batch Approve for Faculty, Add Entry for Admin */}
        {isFaculty ? (
          <Button
            variant="primary"
            size="sm"
            icon={CheckCircle2}
            onClick={handleBatchApprove}
            className="self-start sm:self-auto font-semibold shadow-sm bg-emerald-600 hover:bg-emerald-700"
          >
            Batch Approve Visible Pending Logs
          </Button>
        ) : (
          <Button
            variant="primary"
            size="sm"
            icon={Plus}
            onClick={() => setOpenModal(true)}
            className="self-start sm:self-auto font-semibold shadow-sm"
          >
            Add Diary Entry
          </Button>
        )}
      </div>

      {/* Diary Table Card */}
      <Card padding="none" className="overflow-hidden w-full">
        {/* Table Filter & Search Header */}
        <div className="border-b border-slate-100 p-4 sm:p-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-800">
              {isFaculty ? "Assigned Subject Diary Submissions" : "Recorded Study Logs"}
            </h2>
            <p className="text-xs text-slate-500">
              Showing page {currentPage} of {Math.max(1, Math.ceil(totalRecords / 10))} • {totalRecords} total entries
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
            {/* Subject Selector for Faculty */}
            {isFaculty && (
              <div className="relative min-w-[200px]">
                <Filter size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <select
                  value={selectedSubject}
                  onChange={(e) => {
                    setSelectedSubject(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-2 pl-8 pr-8 text-xs font-semibold text-slate-700 transition focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 cursor-pointer"
                >
                  <option value="">All My Assigned Subjects</option>
                  {facultySubjects.map((sub) => (
                    <option key={sub.id} value={sub.name}>
                      {sub.name} ({sub.code})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Search Box */}
            <div className="relative w-full sm:w-64">
              <Search
                size={15}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                placeholder="Search by student, roll no, subject..."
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
        </div>

        {/* Content Table */}
        <div className="overflow-x-auto w-full -webkit-overflow-scrolling-touch">
          {loading ? (
            <div className="py-16 text-center text-slate-400">
              <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
              <p className="mt-3 text-xs font-medium">Loading diary records...</p>
            </div>
          ) : filteredDiaries.length === 0 ? (
            <div className="py-16 text-center text-slate-400 px-4">
              <BookOpenCheck size={36} className="mx-auto text-slate-300" />
              <h4 className="mt-3 text-sm font-bold text-slate-700">No diary records found</h4>
              <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                {isFaculty
                  ? "No student study diaries found for your assigned subjects yet."
                  : search
                  ? "No entries match your search query."
                  : "Click Add Diary Entry above to log the first study session."}
              </p>
            </div>
          ) : (
            <table className="table-premium w-full text-left">
              <thead>
                <tr>
                  <th className="whitespace-nowrap">Date</th>
                  <th className="whitespace-nowrap">Student</th>
                  <th className="whitespace-nowrap">Subject</th>
                  <th className="whitespace-nowrap">Study Hours</th>
                  <th>Homework / Notes</th>
                  <th className="whitespace-nowrap">Status</th>
                  <th className="text-right whitespace-nowrap">Actions</th>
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
                      <div className="flex items-center gap-2.5">
                        <img
                          src={`https://ui-avatars.com/api/?name=${encodeURIComponent(
                            item.student_name || "Student"
                          )}&background=4f46e5&color=fff&bold=true`}
                          alt={item.student_name}
                          className="h-8 w-8 rounded-lg ring-1 ring-indigo-500/20 shrink-0"
                        />
                        <div>
                          <span className="font-bold text-xs text-slate-800 block">
                            {item.student_name}
                          </span>
                          {item.student_roll_no && (
                            <span className="text-[11px] text-slate-400 font-mono">
                              #{item.student_roll_no}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="whitespace-nowrap">
                      <div className="flex items-center gap-1.5 text-xs text-slate-700">
                        <BookOpen size={13} className="text-indigo-500 shrink-0" />
                        <span className="font-semibold text-indigo-900">{item.subject}</span>
                      </div>
                    </td>

                    <td className="whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
                        <Clock size={11} className="text-slate-400" />
                        {item.study_hours} hrs
                      </span>
                    </td>

                    <td className="max-w-xs truncate text-xs text-slate-600">
                      {item.homework || item.topics || "—"}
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

                    <td className="text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDiary(item);
                            setViewOpen(true);
                          }}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer"
                          title="View Diary Details"
                        >
                          <Eye size={15} />
                        </button>

                        {/* Faculty review action */}
                        {isFaculty && (
                          <button
                            type="button"
                            onClick={() => handleReview(item)}
                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 transition cursor-pointer"
                            title="Review & Feedback"
                          >
                            <CheckCircle2 size={13} />
                            <span>Review</span>
                          </button>
                        )}

                        {/* Admin actions */}
                        {!isFaculty && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleEdit(item)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 transition cursor-pointer"
                              title="Edit Diary Entry"
                            >
                              <Pencil size={15} />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDelete(item.id)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                              title="Delete Diary Entry"
                            >
                              <Trash2 size={15} />
                            </button>
                          </>
                        )}
                      </div>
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

      {/* Modals */}
      {!isFaculty && (
        <AddDiaryModal
          open={openModal}
          onClose={() => setOpenModal(false)}
          reload={() => loadDiaries(currentPage, selectedSubject)}
        />
      )}

      {!isFaculty && (
        <EditDiaryModal
          open={editOpen}
          onClose={() => setEditOpen(false)}
          diary={selectedDiary}
          reload={() => loadDiaries(currentPage, selectedSubject)}
        />
      )}

      <ReviewDiaryModal
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
        diary={selectedDiary}
        reload={() => loadDiaries(currentPage, selectedSubject)}
      />

      <ViewDiaryModal
        open={viewOpen}
        onClose={() => setViewOpen(false)}
        diary={selectedDiary}
      />
    </div>
  );
}

export default DailyDiary;
