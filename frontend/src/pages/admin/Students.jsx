import { useState } from "react";
import toast from "react-hot-toast";
import { Link as LinkIcon, Copy, Check, X, Sparkles, Mail, CheckCircle2 } from "lucide-react";

import useStudents from "../../hooks/useStudents";
import { resendStudentVerification } from "../../services/studentService";

import StudentRow from "../../components/students/StudentRow";
import StudentFilters from "../../components/students/StudentFilters";
import StudentHeader from "../../components/students/StudentHeader";
import AddStudentModal from "../../components/students/AddStudentModal";

import Card from "../../components/ui/Card";
import Table from "../../components/ui/Table";
import Button from "../../components/ui/Button";

function Students() {
  const {
    students,
    loading,
    reload,
    createStudent,
    updateStudent,
    deleteStudent,
  } = useStudents();

  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [openModal, setOpenModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);

  // Resend invitation modal state
  const [resendModalData, setResendModalData] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedOtp, setCopiedOtp] = useState(false);

  const filteredStudents = students.filter((student) => {
    const matchName = (student.name || "")
      .toLowerCase()
      .includes(search.toLowerCase()) ||
      (student.roll_no || "")
      .toLowerCase()
      .includes(search.toLowerCase()) ||
      (student.email || "")
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchDepartment =
      department === "" ||
      student.department === department;

    return matchName && matchDepartment;
  });

  const handleAdd = () => {
    setEditingStudent(null);
    setOpenModal(true);
  };

  const handleEdit = (student) => {
    setEditingStudent(student);
    setOpenModal(true);
  };

  const handleSave = async (studentData) => {
    try {
      if (editingStudent) {
        await updateStudent(editingStudent.id, studentData);
        toast.success("Student updated successfully!");
      }
      reload();
    } catch (error) {
      console.error("Save error:", error.response?.data || error);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this student record?")) return;

    try {
      await deleteStudent(id);
      reload();
      toast.success("Student removed successfully.");
    } catch (error) {
      console.error("Delete error:", error);
      toast.error("Failed to delete student.");
    }
  };

  const handleResendInvite = async (student) => {
    if (!student.email) {
      toast.error("This student does not have an email address recorded.");
      return;
    }

    try {
      const res = await resendStudentVerification({
        email: student.email,
        roll_no: student.roll_no,
        phone: student.phone,
        department: student.department,
        year: student.year,
        division: student.division,
      });

      const fullLink = `${window.location.origin}${
        res.verification_link || `/student/verify-email?token=${res.verification_token}&email=${res.email}`
      }`;

      setResendModalData({
        name: student.name || "Student",
        email: student.email,
        phone: student.phone,
        roll_no: student.roll_no,
        department: student.department,
        otp: res.otp,
        verificationLink: fullLink,
      });

      setCopiedLink(false);
      setCopiedOtp(false);
      toast.success(`Verification email resent to ${student.email}!`);
      reload();
    } catch (err) {
      console.error("Resend error:", err);
      const msg = err.response?.data?.message || "Failed to resend verification email.";
      toast.error(msg);
    }
  };

  const handleCopyLink = () => {
    if (!resendModalData?.verificationLink) return;
    navigator.clipboard.writeText(resendModalData.verificationLink);
    setCopiedLink(true);
    toast.success("Verification link copied!");
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleCopyOtp = () => {
    if (!resendModalData?.otp) return;
    navigator.clipboard.writeText(resendModalData.otp);
    setCopiedOtp(true);
    toast.success("OTP copied!");
    setTimeout(() => setCopiedOtp(false), 2500);
  };

  if (loading) {
    return (
      <div className="py-16 text-center text-slate-400">
        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-3 border-blue-600 border-t-transparent" />
        <p className="mt-3 text-xs font-semibold text-slate-600">Loading Student records...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <StudentHeader onAdd={handleAdd} />

      <Card className="overflow-hidden p-0">
        <StudentFilters
          search={search}
          setSearch={setSearch}
          department={department}
          setDepartment={setDepartment}
        />

        <Table
          columns={[
            "Roll No",
            "Student",
            "Department",
            "Year",
            "Attendance",
            "Status",
            "Action",
          ]}
        >
          {filteredStudents.length > 0 ? (
            filteredStudents.map((student) => (
              <StudentRow
                key={student.id}
                student={student}
                onDelete={handleDelete}
                onEdit={handleEdit}
                onResendInvite={handleResendInvite}
              />
            ))
          ) : (
            <tr>
              <td colSpan={7} className="py-10 text-center text-slate-500">
                No Students Found
              </td>
            </tr>
          )}
        </Table>
      </Card>

      <AddStudentModal
        open={openModal}
        editingStudent={editingStudent}
        onClose={() => {
          setOpenModal(false);
          setEditingStudent(null);
          reload();
        }}
        onSave={handleSave}
      />

      {/* Resend Verification Link Modal */}
      {resendModalData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="relative my-8 w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5 bg-gradient-to-r from-blue-50/70 to-white">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-500/30">
                  <Mail size={22} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-800">
                    Verification Mail Dispatched
                  </h3>
                  <p className="text-xs text-slate-500">
                    Student email link & mobile OTP re-issued
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setResendModalData(null)}
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 transition"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-4 text-xs text-blue-900 space-y-1.5">
                <p className="font-bold flex items-center gap-1.5 text-blue-800">
                  <CheckCircle2 size={15} className="text-blue-600" />
                  Invitation re-sent to {resendModalData.email}
                </p>
                <p className="text-[11px] text-blue-700">
                  Roll No: <strong className="font-mono">{resendModalData.roll_no}</strong> · Dept: <strong>{resendModalData.department}</strong>
                </p>
              </div>

              {/* 1-Click Copy Link */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <LinkIcon size={13} className="text-blue-600" />
                  <span>Student Verification Link:</span>
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={resendModalData.verificationLink}
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-mono text-slate-700 select-all focus:outline-none"
                  />
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    icon={copiedLink ? Check : Copy}
                    onClick={handleCopyLink}
                    className={`shrink-0 font-bold ${
                      copiedLink ? "bg-emerald-600 hover:bg-emerald-500" : "bg-blue-600 hover:bg-blue-500"
                    }`}
                  >
                    {copiedLink ? "Copied!" : "Copy"}
                  </Button>
                </div>
              </div>

              {/* Mobile OTP (Demo Helper) */}
              {resendModalData.otp && (
                <div className="flex items-center justify-between rounded-xl border border-indigo-100 bg-indigo-50/50 p-3 text-xs">
                  <span className="font-semibold text-indigo-900 flex items-center gap-1.5">
                    <Sparkles size={13} className="text-indigo-600" />
                    SMS OTP (Phone Verification):
                  </span>
                  <div className="flex items-center gap-2">
                    <strong className="font-mono text-sm tracking-widest text-indigo-700 bg-white px-2.5 py-0.5 rounded-lg border border-indigo-200 shadow-2xs">
                      {resendModalData.otp}
                    </strong>
                    <button
                      type="button"
                      onClick={handleCopyOtp}
                      className="p-1 rounded text-indigo-600 hover:bg-indigo-100 transition"
                      title="Copy OTP"
                    >
                      {copiedOtp ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                    </button>
                  </div>
                </div>
              )}

              <div className="flex justify-end pt-2">
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={() => setResendModalData(null)}
                  className="bg-slate-800 hover:bg-slate-700 px-6 font-bold"
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Students;
