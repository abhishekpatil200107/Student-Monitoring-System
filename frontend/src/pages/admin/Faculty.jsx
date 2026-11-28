import { useState } from "react";
import toast from "react-hot-toast";
import { KeyRound, Copy, Check, X, Sparkles, Mail, Send, Link as LinkIcon } from "lucide-react";

import useFaculty from "../../hooks/useFaculty";
import { inviteFaculty } from "../../services/facultyService";

import Card from "../../components/ui/Card";
import Table from "../../components/ui/Table";
import Button from "../../components/ui/Button";

import FacultyHeader from "../../components/faculty/FacultyHeader";
import FacultyFilters from "../../components/faculty/FacultyFilters";
import FacultyRow from "../../components/faculty/FacultyRow";
import AddFacultyModal from "../../components/faculty/AddFacultyModal";
import AssignCourseModal from "../../components/faculty/AssignCourseModal";

function Faculty() {
  const {
    faculty,
    loading,
    reload,
    createFaculty,
    updateFaculty,
    deleteFaculty,
  } = useFaculty();

  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");

  const [openModal, setOpenModal] = useState(false);
  const [editingFaculty, setEditingFaculty] = useState(null);

  // Assign courses modal state
  const [assignCourseFaculty, setAssignCourseFaculty] = useState(null);

  // Invitation link popup state
  const [inviteModalData, setInviteModalData] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedOtp, setCopiedOtp] = useState(false);

  const filteredFaculty = faculty.filter((item) => {
    const matchSearch =
      (item.name || "")
        .toLowerCase()
        .includes(search.toLowerCase()) ||
      (item.email || "")
        .toLowerCase()
        .includes(search.toLowerCase());

    const matchDepartment =
      department === "" ||
      item.department === department;

    return matchSearch && matchDepartment;
  });

  const handleAdd = () => {
    setEditingFaculty(null);
    setOpenModal(true);
  };

  const handleEdit = (facultyMember) => {
    setEditingFaculty(facultyMember);
    setOpenModal(true);
  };

  const handleSave = async (data) => {
    try {
      if (editingFaculty) {
        await updateFaculty(editingFaculty.id, data);
      } else {
        // Handled directly inside AddFacultyModal via inviteFaculty
      }
      await reload();
    } catch (err) {
      console.error("FACULTY SAVE ERROR:", err.response?.data || err);
      throw err;
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to remove this faculty member?")) {
      return;
    }

    try {
      await deleteFaculty(id);
      await reload();
      toast.success("Faculty record deleted.");
    } catch (err) {
      console.error(err);
      toast.error("Failed to delete faculty member.");
    }
  };

  const handleInvite = async (facultyMember) => {
    if (!facultyMember.email) {
      toast.error("This faculty member does not have an email address recorded.");
      return;
    }

    try {
      const res = await inviteFaculty({
        email: facultyMember.email,
        phone: facultyMember.phone,
        department_id: facultyMember.department_relation_id,
      });

      const fullLink = `${window.location.origin}${res.verification_link || `/faculty/verify-email?token=${res.verification_token}&email=${res.email}`}`;

      setInviteModalData({
        name: facultyMember.name || "Faculty Member",
        email: facultyMember.email,
        phone: facultyMember.phone,
        otp: res.otp,
        verificationLink: fullLink,
      });

      setCopiedLink(false);
      setCopiedOtp(false);
      toast.success(`Verification email resent to ${facultyMember.email}!`);
      reload();
    } catch (err) {
      console.error("Invite error:", err);
      const msg = err.response?.data?.message || "Failed to generate invitation link.";
      toast.error(msg);
    }
  };

  const handleCopyLink = () => {
    if (!inviteModalData?.verificationLink) return;
    navigator.clipboard.writeText(inviteModalData.verificationLink);
    setCopiedLink(true);
    toast.success("Verification link copied!");
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleCopyOTP = () => {
    if (!inviteModalData?.otp) return;
    navigator.clipboard.writeText(inviteModalData.otp);
    setCopiedOtp(true);
    toast.success("OTP copied!");
    setTimeout(() => setCopiedOtp(false), 2500);
  };

  if (loading) {
    return (
      <div className="py-16 text-center text-slate-400">
        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-3 border-emerald-600 border-t-transparent" />
        <p className="mt-3 text-xs font-semibold text-slate-600">Loading Faculty records...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <FacultyHeader
        onAdd={handleAdd}
      />

      <Card className="overflow-hidden p-0">
        <FacultyFilters
          search={search}
          setSearch={setSearch}
          department={department}
          setDepartment={setDepartment}
        />

        <Table
          columns={[
            "Employee ID",
            "Faculty",
            "Department",
            "Teaching Allocations",
            "Phone",
            "Status",
            "Action",
          ]}
        >
          {filteredFaculty.length > 0 ? (
            filteredFaculty.map((item) => (
              <FacultyRow
                key={item.id}
                faculty={item}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onInvite={handleInvite}
                onResendMail={handleInvite}
                onAssignCourses={(fac) => setAssignCourseFaculty(fac)}
              />
            ))
          ) : (
            <tr>
              <td
                colSpan={7}
                className="py-10 text-center text-slate-500 text-xs font-medium"
              >
                No Faculty Found
              </td>
            </tr>
          )}
        </Table>
      </Card>

      {/* Add / Edit Faculty Modal */}
      <AddFacultyModal
        open={openModal}
        onClose={() => {
          setOpenModal(false);
          setEditingFaculty(null);
        }}
        onSave={() => reload()}
        editingFaculty={editingFaculty}
      />

      {/* Assign Subjects, Semester, Division & Class Modal */}
      <AssignCourseModal
        open={Boolean(assignCourseFaculty)}
        onClose={() => setAssignCourseFaculty(null)}
        faculty={assignCourseFaculty}
        onSaved={() => reload()}
      />

      {/* Faculty Invitation Link & OTP Modal */}
      {inviteModalData && (
        <div className="modal-overlay">
          <div className="modal-panel max-w-md p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <Mail size={18} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Faculty Invitation & Link</h3>
                  <p className="text-xs text-slate-500">Provide this verification link to faculty</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInviteModalData(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5">
                <p className="text-xs text-slate-500">Faculty Member:</p>
                <p className="text-sm font-bold text-slate-800">{inviteModalData.name}</p>
                <p className="text-xs text-slate-600 flex items-center gap-1 mt-0.5">
                  <Mail size={12} className="text-slate-400" /> {inviteModalData.email}
                </p>
                {inviteModalData.phone && (
                  <p className="text-xs text-slate-600 flex items-center gap-1 mt-0.5">
                    Phone: <strong className="text-slate-800">{inviteModalData.phone}</strong>
                  </p>
                )}
              </div>

              {/* Verification Link */}
              <div>
                <p className="text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1">
                  <LinkIcon size={13} className="text-emerald-600" />
                  <span>Email Verification Link:</span>
                </p>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={inviteModalData.verificationLink}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-mono text-slate-700 select-all"
                  />
                  <Button
                    type="button"
                    variant={copiedLink ? "primary" : "secondary"}
                    size="sm"
                    icon={copiedLink ? Check : Copy}
                    onClick={handleCopyLink}
                    className="shrink-0 text-xs font-bold"
                  >
                    {copiedLink ? "Copied" : "Copy"}
                  </Button>
                </div>
              </div>

              {/* OTP Fallback */}
              {inviteModalData.otp && (
                <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200 bg-slate-50">
                  <div>
                    <span className="text-[11px] text-slate-500">Phone Authentication OTP:</span>
                    <p className="font-mono text-sm font-bold tracking-wider text-slate-800">
                      {inviteModalData.otp}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyOTP}
                    className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
                  >
                    {copiedOtp ? <Check size={12} /> : <Copy size={12} />}
                    {copiedOtp ? "Copied" : "Copy OTP"}
                  </button>
                </div>
              )}

              <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-3 text-xs text-emerald-900 flex items-start gap-2">
                <Sparkles size={15} className="text-emerald-700 shrink-0 mt-0.5" />
                <span>
                  Faculty clicks this link to verify their email, enters phone OTP, sets their
                  password, and enters profile info.
                </span>
              </div>

              <div className="flex justify-end pt-2">
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => setInviteModalData(null)}
                  className="w-full justify-center font-bold"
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

export default Faculty;
