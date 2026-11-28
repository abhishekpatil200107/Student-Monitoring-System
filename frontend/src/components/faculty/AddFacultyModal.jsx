import { useEffect, useState } from "react";
import { Mail, Phone, Building2, User, Briefcase, GraduationCap, Copy, Check, Sparkles, X, Send } from "lucide-react";
import toast from "react-hot-toast";

import api from "../../services/api";
import { inviteFaculty } from "../../services/facultyService";
import Button from "../ui/Button";

function AddFacultyModal({
  open,
  onClose,
  onSave,
  editingFaculty,
}) {
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [selectedDeptIds, setSelectedDeptIds] = useState([]);

  // Edit-only fields
  const [name, setName] = useState("");
  const [designation, setDesignation] = useState("Assistant Professor");
  const [qualification, setQualification] = useState("");
  const [experience, setExperience] = useState(0);

  const [departments, setDepartments] = useState([]);
  const [loadingDepts, setLoadingDepts] = useState(false);
  const [saving, setSaving] = useState(false);

  // Success invitation result modal state
  const [inviteResult, setInviteResult] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!open) return;

    const loadDepartments = async () => {
      try {
        setLoadingDepts(true);
        const res = await api.get("/departments/");
        const list = res.data.results || res.data || [];
        setDepartments(list);
        if (editingFaculty) {
          const initIds =
            editingFaculty.departments_details?.map((d) => d.id) ||
            (editingFaculty.department_relation_id ? [editingFaculty.department_relation_id] : []);
          setSelectedDeptIds(initIds);
        } else if (list.length > 0 && selectedDeptIds.length === 0) {
          setSelectedDeptIds([list[0].id]);
        }
      } catch (err) {
        console.error("Failed to load departments:", err);
      } finally {
        setLoadingDepts(false);
      }
    };

    loadDepartments();

    if (editingFaculty) {
      setEmail(editingFaculty.email || "");
      setPhone(editingFaculty.phone || "");
      const initIds =
        editingFaculty.departments_details?.map((d) => d.id) ||
        (editingFaculty.department_relation_id ? [editingFaculty.department_relation_id] : []);
      setSelectedDeptIds(initIds);
      setName(editingFaculty.name || "");
      setDesignation(editingFaculty.designation || "Assistant Professor");
      setQualification(editingFaculty.qualification || "");
      setExperience(editingFaculty.experience || 0);
    } else {
      setEmail("");
      setPhone("");
      setName("");
      setDesignation("Assistant Professor");
      setQualification("");
      setExperience(0);
      setInviteResult(null);
      setCopiedLink(false);
    }
  }, [open, editingFaculty]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!email.trim()) {
      toast.error("Faculty email address is required.");
      return;
    }

    if (!phone.trim()) {
      toast.error("Faculty mobile phone number is required.");
      return;
    }

    try {
      setSaving(true);

      if (editingFaculty) {
        // Edit mode
        await onSave({
          email: email.trim(),
          phone: phone.trim(),
          department_ids: selectedDeptIds,
          department_id: selectedDeptIds[0] || null,
          name: name.trim(),
          designation,
          qualification: qualification.trim(),
          experience: Number(experience) || 0,
        });
        toast.success("Faculty profile updated successfully!");
        onClose();
      } else {
        // Invite mode: Admin only provides Email and Mobile (and Department)
        const res = await inviteFaculty({
          email: email.trim(),
          phone: phone.trim(),
          department_ids: selectedDeptIds,
          department_id: selectedDeptIds[0] || null,
        });

        const fullLink = `${window.location.origin}${res.verification_link || `/faculty/verify-email?token=${res.verification_token}&email=${res.email}`}`;

        setInviteResult({
          email: res.email,
          phone: res.phone,
          verificationLink: fullLink,
          otp: res.otp,
        });

        toast.success(`Verification link generated for ${res.email}!`);
        if (onSave) onSave(res);
      }
    } catch (err) {
      console.error("Save faculty error:", err);
      const msg = err.response?.data?.message || err.response?.data?.email?.[0] || "Failed to add faculty.";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleCopyLink = () => {
    if (!inviteResult?.verificationLink) return;
    navigator.clipboard.writeText(inviteResult.verificationLink);
    setCopiedLink(true);
    toast.success("Verification link copied to clipboard!");
    setTimeout(() => setCopiedLink(false), 2500);
  };

  return (
    <div className="modal-overlay">
      <div className="modal-panel max-w-lg p-6 sm:p-7">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <Mail size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                {editingFaculty ? "Edit Faculty Profile" : "Add Faculty & Send Verification"}
              </h2>
              <p className="text-xs text-slate-500">
                {editingFaculty
                  ? "Update faculty profile and teaching allocations"
                  : "Invite faculty using their email & mobile phone"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* If Invitation Link was just generated, show Success Screen with 1-click Copy */}
        {inviteResult ? (
          <div className="space-y-4 py-2">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 text-center space-y-2">
              <div className="mx-auto h-12 w-12 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                <Check size={24} strokeWidth={3} />
              </div>
              <h3 className="text-base font-bold text-emerald-950">
                Verification Request Generated!
              </h3>
              <p className="text-xs text-emerald-800">
                An invitation email has been recorded for{" "}
                <strong className="text-emerald-950">{inviteResult.email}</strong>.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div>
                <p className="text-xs font-bold text-slate-700 mb-1">Faculty Verification Link:</p>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={inviteResult.verificationLink}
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
                    {copiedLink ? "Copied" : "Copy Link"}
                  </Button>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
                <span>Registered Mobile Phone:</span>
                <strong className="text-slate-800">{inviteResult.phone}</strong>
              </div>
            </div>

            <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-3 text-xs text-indigo-900 flex items-start gap-2">
              <Sparkles size={16} className="text-indigo-600 shrink-0 mt-0.5" />
              <span>
                <strong>Next Step:</strong> Faculty will open this link to verify their email, receive
                a mobile OTP on {inviteResult.phone}, set their password, and update their profile.
                After that, assign their classes and subjects!
              </span>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={onClose}
                className="w-full justify-center font-bold"
              >
                Done
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {!editingFaculty && (
              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-3.5 text-xs text-emerald-900 flex items-start gap-2.5">
                <Sparkles size={16} className="text-emerald-700 shrink-0 mt-0.5" />
                <p>
                  <strong>Admin Quick Add:</strong> You only need to enter the faculty's{" "}
                  <strong>Email</strong> and <strong>Mobile Phone</strong>. The faculty will verify
                  their email and mobile OTP, set their password, and enter their profile details.
                </p>
              </div>
            )}

            {/* Faculty Email */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Faculty Email Address *
              </label>
              <div className="relative">
                <Mail
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="faculty@college.edu"
                  required
                  disabled={Boolean(editingFaculty)}
                  className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-500 disabled:bg-slate-100"
                />
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                Verification link will be dispatched to this institutional address.
              </p>
            </div>

            {/* Mobile Phone Number */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Faculty Mobile Phone Number *
              </label>
              <div className="relative">
                <Phone
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 9876543210"
                  required
                  className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                One-Time Password (OTP) will be sent to this phone number during authentication.
              </p>
            </div>

            {/* Department (MBA, MCA, BBA, BCA, CSE, etc.) - Multi-select */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Building2 size={14} className="text-emerald-600" />
                  <span>Assigned Departments (Select Multiple)</span>
                </label>
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                  {selectedDeptIds.length} Selected
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 p-2 rounded-xl border border-slate-200 bg-slate-50/50">
                {departments.map((d) => {
                  const isChecked = selectedDeptIds.includes(d.id);
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        setSelectedDeptIds((prev) =>
                          prev.includes(d.id)
                            ? prev.length > 1
                              ? prev.filter((id) => id !== d.id)
                              : prev
                            : [...prev, d.id]
                        );
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer border ${
                        isChecked
                          ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                          : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <span>{d.code}</span>
                      {isChecked && <Check size={11} strokeWidth={3} />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Additional Fields if Editing Existing Faculty */}
            {editingFaculty && (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Faculty Full Name
                  </label>
                  <div className="relative">
                    <User
                      size={15}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Dr. Rajesh Kulkarni"
                      className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Designation
                    </label>
                    <select
                      value={designation}
                      onChange={(e) => setDesignation(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
                    >
                      <option value="Assistant Professor">Assistant Professor</option>
                      <option value="Associate Professor">Associate Professor</option>
                      <option value="Professor">Professor</option>
                      <option value="Lecturer">Lecturer</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Experience (Years)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={experience}
                      onChange={(e) => setExperience(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Qualification
                  </label>
                  <input
                    type="text"
                    value={qualification}
                    onChange={(e) => setQualification(e.target.value)}
                    placeholder="e.g. Ph.D, MBA, MCA, M.Tech"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </>
            )}

            {/* Actions */}
            <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 mt-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={onClose}
                className="text-xs font-semibold"
              >
                Cancel
              </Button>

              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={saving}
                icon={editingFaculty ? Check : Send}
                className="text-xs font-bold shadow-md shadow-emerald-600/20"
              >
                {saving
                  ? "Processing..."
                  : editingFaculty
                  ? "Update Faculty"
                  : "Send Login & Verification Link"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default AddFacultyModal;
