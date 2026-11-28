import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ClipboardCheck,
  CheckCircle2,
  XCircle,
  Clock,
  BookOpen,
  Calendar,
  Building2,
  AlertCircle,
  ArrowRight,
  Sparkles,
} from "lucide-react";

import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import {
  openCRAttendanceAccess,
  submitCRAttendance,
} from "../../services/attendanceService";

function CRAttendance() {
  const { token } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [sessionData, setSessionData] = useState(null);
  const [students, setStudents] = useState([]);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [secondsRemaining, setSecondsRemaining] = useState(0);

  useEffect(() => {
    const loadSession = async () => {
      try {
        setLoading(true);
        setError("");
        const data = await openCRAttendanceAccess(token);
        setSessionData(data);

        // Prepopulate students
        const initialStudents = (data.students || []).map((s) => ({
          student: s.student,
          name: s.name,
          roll_no: s.roll_no,
          department: s.department,
          status: s.status || "Present",
        }));
        setStudents(initialStudents);

        if (data.remaining_seconds) {
          setSecondsRemaining(data.remaining_seconds);
        } else if (data.session_expires_at) {
          const expires = new Date(data.session_expires_at).getTime();
          const now = Date.now();
          setSecondsRemaining(Math.max(0, Math.floor((expires - now) / 1000)));
        }
      } catch (err) {
        console.error("Open CR Access Error:", err);
        setError(
          err.response?.data?.message ||
            err.response?.data?.detail ||
            "Unable to access attendance session. The link may have expired or you are not authorized."
        );
      } finally {
        setLoading(false);
      }
    };

    if (token) {
      loadSession();
    } else {
      setError("No session token provided.");
      setLoading(false);
    }
  }, [token]);

  // Session countdown timer
  useEffect(() => {
    if (secondsRemaining <= 0 || submitted) return;

    const interval = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          toast.error("Attendance session has expired.");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [secondsRemaining, submitted]);

  const setAllStatus = (newStatus) => {
    setStudents((prev) =>
      prev.map((s) => ({
        ...s,
        status: newStatus,
      }))
    );
  };

  const toggleStudentStatus = (studentId) => {
    setStudents((prev) =>
      prev.map((s) =>
        s.student === studentId
          ? {
              ...s,
              status: s.status === "Present" ? "Absent" : "Present",
            }
          : s
      )
    );
  };

  const handleSubmit = async () => {
    if (secondsRemaining <= 0) {
      toast.error("This session has expired and can no longer be submitted.");
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        attendance: students.map((s) => ({
          student: s.student,
          status: s.status,
        })),
      };

      await submitCRAttendance(token, payload);
      setSubmitted(true);
      toast.success("Attendance submitted successfully!");
    } catch (err) {
      console.error("Submit CR Attendance Error:", err);
      toast.error(
        err.response?.data?.message ||
          err.response?.data?.detail ||
          "Failed to submit attendance."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Format countdown mm:ss
  const formatTimer = (totalSeconds) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  const presentCount = students.filter((s) => s.status === "Present").length;
  const absentCount = students.filter((s) => s.status === "Absent").length;

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
          <p className="mt-4 font-semibold text-slate-600">
            Verifying CR Attendance Access...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-lg border border-slate-200">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 mb-4">
            <AlertCircle size={32} />
          </div>
          <h2 className="text-xl font-bold text-slate-800">Access Restricted</h2>
          <p className="mt-2 text-sm text-slate-500 leading-relaxed">{error}</p>
          <div className="mt-6 flex flex-col gap-2">
            <Link
              to="/student"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-indigo-500/20 hover:bg-indigo-700 transition"
            >
              Return to Student Portal
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center justify-center text-xs font-semibold text-slate-500 hover:text-slate-800 py-1 transition"
            >
              Sign In with different account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div className="w-full max-w-lg rounded-2xl bg-white p-8 text-center shadow-xl border border-slate-200">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 mb-4 ring-8 ring-emerald-50/50">
            <CheckCircle2 size={36} />
          </div>
          <h2 className="text-2xl font-bold text-slate-800">
            Attendance Submitted!
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Class attendance for{" "}
            <span className="font-semibold text-slate-700">
              {sessionData?.subject?.name || "Subject"}
            </span>{" "}
            has been successfully synced with the college system.
          </p>

          <div className="my-6 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 border border-slate-100">
            <div className="text-center">
              <span className="text-xs font-medium text-slate-400">Present</span>
              <p className="text-2xl font-extrabold text-emerald-600">
                {presentCount}
              </p>
            </div>
            <div className="text-center">
              <span className="text-xs font-medium text-slate-400">Absent</span>
              <p className="text-2xl font-extrabold text-rose-600">
                {absentCount}
              </p>
            </div>
          </div>

          <button
            onClick={() => navigate("/student")}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-indigo-500/20 hover:bg-indigo-700 transition w-full"
          >
            <span>Back to Dashboard</span>
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/80 py-8 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Header Bar */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-2xl bg-white p-6 shadow-sm border border-slate-200">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-md shadow-indigo-500/20">
              <ClipboardCheck size={26} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700 border border-indigo-200">
                  CR Delegate Session
                </span>
                <span className="text-xs font-medium text-slate-500">
                  Date: {sessionData?.date}
                </span>
              </div>
              <h1 className="mt-0.5 text-xl font-extrabold text-slate-800 sm:text-2xl">
                {sessionData?.subject?.name || "Subject Attendance"}
              </h1>
            </div>
          </div>

          {/* Countdown Clock */}
          <div className="flex items-center gap-2 self-start sm:self-auto rounded-xl bg-amber-50 px-4 py-2 border border-amber-200 text-amber-800">
            <Clock size={18} className="animate-pulse text-amber-600" />
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-amber-600">
                Time Remaining
              </p>
              <p className="text-base font-extrabold font-mono leading-none">
                {formatTimer(secondsRemaining)}
              </p>
            </div>
          </div>
        </div>

        {/* Quick Summary & Bulk Controls */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-2xl bg-white p-4 shadow-sm border border-slate-200">
          <div className="flex items-center gap-3 text-sm">
            <div className="flex items-center gap-1.5 font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
              <CheckCircle2 size={16} />
              <span>Present: {presentCount}</span>
            </div>
            <div className="flex items-center gap-1.5 font-bold text-rose-700 bg-rose-50 px-3 py-1.5 rounded-lg border border-rose-200">
              <XCircle size={16} />
              <span>Absent: {absentCount}</span>
            </div>
            <span className="text-xs text-slate-400 font-medium">
              Total: {students.length}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAllStatus("Present")}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 transition"
            >
              Mark All Present
            </button>
            <button
              type="button"
              onClick={() => setAllStatus("Absent")}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition"
            >
              Mark All Absent
            </button>
          </div>
        </div>

        {/* Student List Table */}
        <div className="overflow-hidden rounded-2xl bg-white shadow-sm border border-slate-200">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Roll No</th>
                <th className="px-5 py-3.5">Student Name</th>
                <th className="px-5 py-3.5">Department</th>
                <th className="px-5 py-3.5 text-center">Status</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((student) => {
                const isPresent = student.status === "Present";
                return (
                  <tr
                    key={student.student}
                    className="hover:bg-slate-50/70 transition"
                  >
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span className="font-mono text-xs font-bold text-slate-600 bg-slate-100 px-2 py-1 rounded-md">
                        {student.roll_no || "—"}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700 font-bold text-xs shrink-0">
                          {student.name?.charAt(0) || "S"}
                        </div>
                        <span className="font-semibold text-slate-800">
                          {student.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-xs text-slate-500">
                      {student.department || "—"}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-center">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          isPresent
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-rose-50 text-rose-700 border border-rose-200"
                        }`}
                      >
                        {isPresent ? (
                          <CheckCircle2 size={12} />
                        ) : (
                          <XCircle size={12} />
                        )}
                        <span>{student.status}</span>
                      </span>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-right">
                      <button
                        type="button"
                        onClick={() => toggleStudentStatus(student.student)}
                        className={`rounded-lg px-3 py-1 text-xs font-bold transition shadow-2xs ${
                          isPresent
                            ? "bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200"
                            : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200"
                        }`}
                      >
                        Set {isPresent ? "Absent" : "Present"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Submit Footer */}
        <div className="flex items-center justify-between rounded-2xl bg-white p-5 shadow-sm border border-slate-200">
          <p className="text-xs text-slate-500 font-medium">
            Please verify attendee list before submitting. Once submitted, records are finalized.
          </p>

          <button
            type="button"
            disabled={submitting || secondsRemaining <= 0}
            onClick={handleSubmit}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-indigo-500/20 hover:bg-indigo-700 active:scale-95 transition disabled:opacity-50"
          >
            {submitting ? (
              <>
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                <span>Submitting...</span>
              </>
            ) : (
              <>
                <CheckCircle2 size={16} />
                <span>Submit Attendance</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default CRAttendance;

