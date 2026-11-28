import { useState, useEffect } from "react";
import {
  X,
  User,
  Mail,
  Phone,
  GraduationCap,
  Building2,
  Hash,
  Layers,
  Send,
  Copy,
  Check,
  Sparkles,
  Link as LinkIcon,
  CheckCircle2,
} from "lucide-react";
import toast from "react-hot-toast";

import api from "../../services/api";
import { inviteStudent } from "../../services/authService";
import { getYears } from "../../services/yearService";
import { getDivisions } from "../../services/divisionService";
import Button from "../ui/Button";

function AddStudentModal({ open, onClose, onSave, editingStudent }) {
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [rollNo, setRollNo] = useState("");
  const [name, setName] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [departmentName, setDepartmentName] = useState("MCA");
  const [year, setYear] = useState("FY");
  const [division, setDivision] = useState("A");

  const [departments, setDepartments] = useState([]);
  const [availableYears, setAvailableYears] = useState([]);
  const [availableDivisions, setAvailableDivisions] = useState([]);
  const [loadingDepts, setLoadingDepts] = useState(false);
  const [saving, setSaving] = useState(false);

  // Success invitation result modal state
  const [inviteResult, setInviteResult] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedOtp, setCopiedOtp] = useState(false);

  useEffect(() => {
    if (!open) return;

    const loadDepartments = async () => {
      try {
        setLoadingDepts(true);
        const [deptRes, yearRes, divRes] = await Promise.allSettled([
          api.get("/departments/"),
          getYears(),
          getDivisions(),
        ]);

        if (deptRes.status === "fulfilled") {
          const list = deptRes.value.data.results || deptRes.value.data || [];
          setDepartments(list);
          if (list.length > 0 && !departmentId) {
            setDepartmentId(list[0].id);
            setDepartmentName(list[0].name || list[0].code || "MCA");
          }
        }
        if (yearRes.status === "fulfilled") {
          const yList = Array.isArray(yearRes.value) ? yearRes.value : yearRes.value?.results || [];
          setAvailableYears(yList);
        }
        if (divRes.status === "fulfilled") {
          const dList = Array.isArray(divRes.value) ? divRes.value : divRes.value?.results || [];
          setAvailableDivisions(dList);
        }
      } catch (err) {
        console.error("Failed to load departments:", err);
      } finally {
        setLoadingDepts(false);
      }
    };

    loadDepartments();

    if (editingStudent) {
      setEmail(editingStudent.email || "");
      setPhone(editingStudent.phone || "");
      setRollNo(editingStudent.roll_no || "");
      setName(editingStudent.name || "");
      setDepartmentId(editingStudent.department_relation_id || editingStudent.department_id || "");
      setDepartmentName(editingStudent.department || "MCA");
      setYear(editingStudent.year || "FY");
      setDivision(editingStudent.division || "A");
      setInviteResult(null);
    } else {
      setEmail("");
      setPhone("");
      setRollNo("");
      setName("");
      setYear("FY");
      setDivision("A");
      setInviteResult(null);
      setCopiedLink(false);
      setCopiedOtp(false);
    }
  }, [open, editingStudent]);

  if (!open) return null;

  const handleDepartmentChange = (e) => {
    const val = e.target.value;
    setDepartmentId(val);
    const found = departments.find((d) => String(d.id) === String(val) || d.code === val);
    if (found) {
      setDepartmentName(found.name || found.code);
    } else {
      setDepartmentName(val);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!email.trim()) {
      toast.error("Student email address is required.");
      return;
    }

    if (!phone.trim()) {
      toast.error("Student mobile phone number is required.");
      return;
    }

    if (!rollNo.trim()) {
      toast.error("Student roll number is required.");
      return;
    }

    try {
      setSaving(true);

      if (editingStudent) {
        if (onSave) {
          await onSave({
            email: email.trim(),
            phone: phone.trim(),
            roll_no: rollNo.trim(),
            name: name.trim(),
            department: departmentName,
            department_id: departmentId || null,
            year,
            division,
          });
        }
        toast.success("Student updated successfully!");
        onClose();
      } else {
        const payload = {
          email: email.trim(),
          phone: phone.trim(),
          roll_no: rollNo.trim(),
          name: name.trim(),
          department: departmentName,
          department_id: departmentId || null,
          year,
          division,
        };

        const res = await inviteStudent(payload);

        const fullLink = `${window.location.origin}${
          res.verification_link || `/student/verify-email?token=${res.verification_token}&email=${res.email}`
        }`;

        setInviteResult({
          email: res.email,
          phone: res.phone,
          roll_no: res.roll_no,
          department: res.department,
          year: res.year,
          division: res.division,
          verificationLink: fullLink,
          otp: res.otp,
        });

        toast.success(`Verification link sent to ${res.email}!`);
        if (onSave) onSave(res);
      }
    } catch (err) {
      console.error("Student save error:", err);
      const msg = err.response?.data?.message || "Failed to save or invite student.";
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

  const handleCopyOtp = () => {
    if (!inviteResult?.otp) return;
    navigator.clipboard.writeText(inviteResult.otp);
    setCopiedOtp(true);
    toast.success("Mobile OTP copied!");
    setTimeout(() => setCopiedOtp(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="relative my-8 w-full max-w-xl rounded-3xl bg-white shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5 bg-gradient-to-r from-blue-50/70 via-indigo-50/40 to-white">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-500/30">
              <GraduationCap size={22} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                {editingStudent ? "Edit Student Profile" : "Add Student & Send Verification Link"}
              </h2>
              <p className="text-xs text-slate-500">
                {editingStudent
                  ? "Update academic and contact information"
                  : "Invite student by Department, Roll No, Year, Division & Email"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6">
          {inviteResult ? (
            /* CASE 1: INVITATION SENT POPUP WITH COPY LINK */
            <div className="space-y-5 py-2">
              <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 text-emerald-800">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-md shadow-emerald-500/20">
                  <CheckCircle2 size={22} />
                </div>
                <div>
                  <h4 className="text-sm font-bold">Verification Link & Login Request Sent!</h4>
                  <p className="text-xs text-emerald-700 mt-0.5">
                    Student email verification email dispatched to{" "}
                    <strong className="underline">{inviteResult.email}</strong>.
                  </p>
                </div>
              </div>

              {/* Student Summary */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-xs space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Roll Number:</span>
                  <span className="font-mono font-bold text-slate-800">{inviteResult.roll_no}</span>
                </div>
                <div className="flex justify-between items-center border-t border-slate-200/60 pt-2">
                  <span className="text-slate-500">Department:</span>
                  <span className="font-bold text-blue-700">{inviteResult.department}</span>
                </div>
                <div className="flex justify-between items-center border-t border-slate-200/60 pt-2">
                  <span className="text-slate-500">Year & Division:</span>
                  <span className="font-semibold text-slate-700">
                    {inviteResult.year} - Division {inviteResult.division}
                  </span>
                </div>
                <div className="flex justify-between items-center border-t border-slate-200/60 pt-2">
                  <span className="text-slate-500">Phone (for OTP):</span>
                  <span className="font-mono text-slate-700">{inviteResult.phone}</span>
                </div>
                {inviteResult.otp && (
                  <div className="flex justify-between items-center border-t border-slate-200/60 pt-2">
                    <span className="text-slate-500 flex items-center gap-1 font-semibold text-indigo-700">
                      <Sparkles size={12} /> Mobile OTP (Demo):
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-extrabold text-sm tracking-widest text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                        {inviteResult.otp}
                      </span>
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
              </div>

              {/* 1-Click Copy Verification Link */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <LinkIcon size={14} className="text-blue-600" />
                  <span>Student Verification Link (Share or Open Directly):</span>
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={inviteResult.verificationLink}
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-100/80 px-3.5 py-2.5 text-xs font-mono text-slate-700 select-all focus:outline-none"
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
                    {copiedLink ? "Copied!" : "Copy Link"}
                  </Button>
                </div>
                <p className="text-[11px] text-slate-400">
                  Student will click this link to verify email, receive mobile OTP, set their password, and enter their profile name.
                </p>
              </div>

              {/* Modal Actions */}
              <div className="flex justify-end pt-3">
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={onClose}
                  className="bg-slate-800 hover:bg-slate-700 px-6 font-bold"
                >
                  Done & Close
                </Button>
              </div>
            </div>
          ) : (
            /* CASE 2: INPUT FORM */
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="rounded-2xl border border-blue-100 bg-blue-50/40 p-3.5 text-xs text-blue-900 leading-relaxed flex items-start gap-2.5">
                <Sparkles size={16} className="text-blue-600 shrink-0 mt-0.5" />
                <p>
                  Fill in the student's <strong>Department</strong>, <strong>Roll Number</strong>, <strong>Year</strong>, <strong>Division</strong>, and contact details. A personalized verification link will be sent to their email.
                </p>
              </div>

              {/* Academic Details Row 1: Department & Roll No */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* Department Selection */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                    <Building2 size={13} className="text-blue-600" />
                    <span>Department *</span>
                  </label>
                  <select
                    value={departmentId || departmentName}
                    onChange={handleDepartmentChange}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 shadow-2xs focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition cursor-pointer"
                  >
                    {departments.length > 0 ? (
                      departments.map((dept) => (
                        <option key={dept.id} value={dept.id}>
                          {dept.name} ({dept.code})
                        </option>
                      ))
                    ) : (
                      <>
                        <option value="MBA">MBA (Master of Business Administration)</option>
                        <option value="MCA">MCA (Master of Computer Applications)</option>
                        <option value="BBA">BBA (Bachelor of Business Administration)</option>
                        <option value="BCA">BCA (Bachelor of Computer Applications)</option>
                        <option value="CSE">CSE (Computer Science & Engineering)</option>
                      </>
                    )}
                  </select>
                </div>

                {/* Roll Number */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                    <Hash size={13} className="text-blue-600" />
                    <span>Roll Number *</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. MCA-2026-001"
                    value={rollNo}
                    onChange={(e) => setRollNo(e.target.value.toUpperCase())}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm font-mono font-bold text-slate-800 shadow-2xs focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition"
                  />
                </div>
              </div>

              {/* Academic Details Row 2: Year & Division */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* Year Selection */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                    <GraduationCap size={13} className="text-blue-600" />
                    <span>Academic Year *</span>
                  </label>
                  <select
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 shadow-2xs focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition cursor-pointer"
                  >
                    {availableYears.length > 0 ? (
                      availableYears.map((y) => (
                        <option key={y.id} value={y.code}>
                          {y.code} - {y.name}
                        </option>
                      ))
                    ) : (
                      <>
                        <option value="FY">FY - First Year</option>
                        <option value="SY">SY - Second Year</option>
                        <option value="TY">TY - Third Year</option>
                        <option value="LY">LY - Last Year</option>
                      </>
                    )}
                  </select>
                </div>

                {/* Division Selection */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                    <Layers size={13} className="text-blue-600" />
                    <span>Division *</span>
                  </label>
                  <select
                    value={division}
                    onChange={(e) => setDivision(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 shadow-2xs focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition cursor-pointer"
                  >
                    {availableDivisions.length > 0 ? (
                      availableDivisions.map((d) => (
                        <option key={d.id} value={d.name}>
                          Division {d.name} {d.description ? `(${d.description})` : ""}
                        </option>
                      ))
                    ) : (
                      <>
                        <option value="A">Division A</option>
                        <option value="B">Division B</option>
                        <option value="C">Division C</option>
                        <option value="D">Division D</option>
                      </>
                    )}
                  </select>
                </div>
              </div>

              {/* Student Contact Row: Email & Mobile */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* Student Email */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                    <Mail size={13} className="text-blue-600" />
                    <span>Student Email Address *</span>
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="student@college.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm text-slate-800 shadow-2xs focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">Verification link is delivered here.</p>
                </div>

                {/* Mobile Phone */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                    <Phone size={13} className="text-blue-600" />
                    <span>Mobile Phone Number *</span>
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="e.g. 9876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm text-slate-800 shadow-2xs focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">Required for mobile OTP sign-in verification.</p>
                </div>
              </div>

              {/* Student Name (Optional) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                  <User size={13} className="text-slate-400" />
                  <span>Student Full Name (Optional - Student can also set during onboarding)</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Jane Smith"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm text-slate-800 shadow-2xs focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition"
                />
              </div>

              {/* Form Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={onClose}
                  className="font-semibold text-slate-600"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  loading={saving}
                  disabled={saving}
                  icon={editingStudent ? Check : Send}
                  className="bg-blue-600 hover:bg-blue-500 font-bold px-5 shadow-lg shadow-blue-600/30 text-white"
                >
                  {saving
                    ? "Sending..."
                    : editingStudent
                    ? "Update Student"
                    : "Send Verification & Invitation"}
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default AddStudentModal;
