import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  Search,
  X,
  CheckCircle,
  XCircle,
  RefreshCw,
  UserCheck,
  Mail,
  Phone,
  Building2,
  Sparkles,
} from "lucide-react";

import api from "../../services/api";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";

function PendingStudents() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [search, setSearch] = useState("");

  const loadStudents = async () => {
    try {
      setLoading(true);
      const response = await api.get("/faculty/pending-students/");
      setStudents(Array.isArray(response.data) ? response.data : response.data.results || []);
    } catch (error) {
      console.error("PENDING STUDENTS ERROR:", error.response?.data || error);
      toast.error(error.response?.data?.message || "Failed to load pending students.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, []);

  const approveStudent = async (studentId) => {
    try {
      setProcessingId(studentId);
      const response = await api.post(`/faculty/${studentId}/approve-student/`);
      toast.success(response.data?.message || "Student approved successfully.");
      setStudents((prev) => prev.filter((s) => s.id !== studentId));
    } catch (error) {
      console.error("APPROVE STUDENT ERROR:", error.response?.data || error);
      toast.error(error.response?.data?.message || "Failed to approve student.");
    } finally {
      setProcessingId(null);
    }
  };

  const rejectStudent = async (studentId) => {
    if (!window.confirm("Are you sure you want to reject this registration request?")) {
      return;
    }
    try {
      setProcessingId(studentId);
      const response = await api.post(`/faculty/${studentId}/reject-student/`);
      toast.success(response.data?.message || "Student rejected.");
      setStudents((prev) => prev.filter((s) => s.id !== studentId));
    } catch (error) {
      console.error("REJECT STUDENT ERROR:", error.response?.data || error);
      toast.error(error.response?.data?.message || "Failed to reject student.");
    } finally {
      setProcessingId(null);
    }
  };

  const filteredStudents = students.filter((s) => {
    if (!search.trim()) return true;
    const term = search.toLowerCase();
    return (
      (s.name && s.name.toLowerCase().includes(term)) ||
      (s.roll_no && s.roll_no.toLowerCase().includes(term)) ||
      (s.department && s.department.toLowerCase().includes(term))
    );
  });

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 border border-amber-200">
            <Sparkles size={13} />
            <span>Verification Queue</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
            Pending Student Approvals
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Review self-registered students and authorize class roster access.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          icon={RefreshCw}
          loading={loading}
          onClick={loadStudents}
          className="self-start sm:self-auto text-xs font-semibold"
        >
          Refresh Queue
        </Button>
      </div>

      {/* Loading */}
      {loading && (
        <Card className="py-16 text-center text-slate-400">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-3 border-emerald-600 border-t-transparent" />
          <p className="mt-3 text-sm font-medium text-slate-600">Loading pending students...</p>
        </Card>
      )}

      {/* Empty State */}
      {!loading && students.length === 0 && (
        <Card className="py-16 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-500/20">
            <CheckCircle size={30} />
          </div>
          <h3 className="mt-4 text-base font-bold text-slate-800">
            All Caught Up!
          </h3>
          <p className="mt-1 text-sm text-slate-500 max-w-sm mx-auto">
            There are no student registration requests currently waiting for your review.
          </p>
        </Card>
      )}

      {/* Table */}
      {!loading && students.length > 0 && (
        <Card padding="none" className="overflow-hidden">
          <div className="border-b border-slate-200/80 bg-white/70 p-4 sm:p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-800">
                  Awaiting Authorization
                </h2>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                  {students.length} Pending
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Verify identity, department, and semester assignment.
              </p>
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                placeholder="Search name, roll no..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-9.5 pr-8 text-xs text-slate-800 placeholder-slate-400 transition focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-500/10"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-600 transition cursor-pointer"
                  title="Clear search"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="table-premium w-full">
              <thead>
                <tr>
                  <th>Roll No</th>
                  <th>Student</th>
                  <th>Department</th>
                  <th>Year</th>
                  <th>Division</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map((student) => {
                  const isProcessing = processingId === student.id;
                  const filteredStudents = students.filter((s) => {
    if (!search.trim()) return true;
    const term = search.toLowerCase();
    return (
      (s.name && s.name.toLowerCase().includes(term)) ||
      (s.roll_no && s.roll_no.toLowerCase().includes(term)) ||
      (s.department && s.department.toLowerCase().includes(term))
    );
  });

  return (
                    <tr key={student.id} className="hover:bg-slate-50/80 transition">
                      <td className="font-bold text-slate-800 text-sm">
                        {student.roll_no}
                      </td>

                      <td>
                        <div className="flex items-center gap-3">
                          <img
                            src={`https://ui-avatars.com/api/?name=${encodeURIComponent(
                              student.name
                            )}&background=059669&color=fff&bold=true`}
                            alt={student.name}
                            className="h-10 w-10 rounded-xl ring-2 ring-emerald-500/20 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-sm text-slate-800 truncate">
                              {student.name}
                            </p>
                            <p className="flex items-center gap-1 text-xs text-slate-400 truncate">
                              <Mail size={11} /> {student.email}
                            </p>
                            {student.phone && (
                              <p className="flex items-center gap-1 text-[11px] text-slate-400">
                                <Phone size={10} /> {student.phone}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="text-xs font-semibold text-slate-600">
                        <div className="flex items-center gap-1">
                          <Building2 size={13} className="text-slate-400" />
                          <span>{student.department}</span>
                        </div>
                      </td>

                      <td>
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                          {student.year}
                        </span>
                      </td>

                      <td>
                        <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 border border-emerald-100">
                          Div {student.division || "A"}
                        </span>
                      </td>

                      <td className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            size="sm"
                            variant="success"
                            icon={CheckCircle}
                            loading={isProcessing}
                            onClick={() => approveStudent(student.id)}
                            className="text-xs font-bold shadow-xs"
                          >
                            Approve
                          </Button>

                          <Button
                            size="sm"
                            variant="danger"
                            icon={XCircle}
                            disabled={isProcessing}
                            onClick={() => rejectStudent(student.id)}
                            className="text-xs font-bold shadow-xs"
                          >
                            Reject
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}

export default PendingStudents;
