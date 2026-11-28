import { useState, useEffect } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import {
  Mail,
  ShieldCheck,
  Smartphone,
  Lock,
  User,
  Building2,
  GraduationCap,
  Briefcase,
  CheckCircle2,
  ArrowRight,
  RefreshCw,
  Sparkles,
  AlertCircle,
  Clock,
  Eye,
  EyeOff,
  Check,
} from "lucide-react";
import toast from "react-hot-toast";

import {
  verifyFacultyEmail,
  sendFacultyPhoneOTP,
  completeFacultySetup,
} from "../../services/authService";
import { useAuth } from "../../contexts/AuthContext";
import api from "../../services/api";
import Button from "../../components/ui/Button";

function FacultyOnboarding() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login } = useAuth();

  // URL parameters from admin invitation email
  const tokenFromUrl = searchParams.get("token") || "";
  const emailFromUrl = searchParams.get("email") || "";

  // Stepper state: 1 = Email Verified confirmation, 2 = Phone OTP, 3 = Password & Profile, 4 = Success
  const [step, setStep] = useState(1);

  // Email Verification State
  const [emailVerifying, setEmailVerifying] = useState(Boolean(tokenFromUrl && emailFromUrl));
  const [emailVerified, setEmailVerified] = useState(false);
  const [maskedPhone, setMaskedPhone] = useState("");

  // OTP State
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [otpSending, setOtpSending] = useState(false);
  const [simulatedOtp, setSimulatedOtp] = useState("");
  const [resendCountdown, setResendCountdown] = useState(0);

  // Profile & Password State
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [designation, setDesignation] = useState("Assistant Professor");
  const [qualification, setQualification] = useState("");
  const [experience, setExperience] = useState(3);

  // Dynamic Departments from backend (MBA, MCA, BBA, BCA, CSE, etc.)
  const [departments, setDepartments] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  // Load available departments
  useEffect(() => {
    api
      .get("/departments/")
      .then((res) => {
        const list = res.data.results || res.data || [];
        setDepartments(list);
        if (list.length > 0 && !departmentId) {
          setDepartmentId(list[0].id);
        }
      })
      .catch((err) => console.error("Failed to load departments:", err));
  }, []);

  // Countdown timer for OTP resend
  useEffect(() => {
    if (resendCountdown > 0) {
      const timer = setTimeout(() => setResendCountdown((c) => c - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCountdown]);

  // Auto-verify if email and token are in URL (Faculty clicked the email link)
  useEffect(() => {
    if (tokenFromUrl && emailFromUrl) {
      handleVerifyEmailFromLink(emailFromUrl, tokenFromUrl);
    }
  }, [tokenFromUrl, emailFromUrl]);

  const handleVerifyEmailFromLink = async (em, tok) => {
    try {
      setEmailVerifying(true);
      const res = await verifyFacultyEmail({ email: em, token: tok });
      setEmailVerified(true);
      setMaskedPhone(res.masked_phone || "registered mobile phone");
      toast.success(res.message || "Email verified successfully!");
    } catch (err) {
      console.error("Verify email failed:", err);
      const msg = err.response?.data?.message || "Invalid or expired verification link.";
      toast.error(msg);
    } finally {
      setEmailVerifying(false);
    }
  };

  const handleSendPhoneOtp = async () => {
    try {
      setOtpSending(true);
      const res = await sendFacultyPhoneOTP({ email: emailFromUrl });
      if (res.otp) {
        setSimulatedOtp(res.otp);
      }
      setResendCountdown(60);
      toast.success(`OTP sent to ${res.masked_phone || maskedPhone || "your mobile phone"}!`);
      setStep(2);
    } catch (err) {
      console.error("Failed to send OTP:", err);
      const msg = err.response?.data?.message || "Failed to send mobile OTP.";
      toast.error(msg);
    } finally {
      setOtpSending(false);
    }
  };

  const handleOtpChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);

    // Auto-focus next input
    if (value && index < 5) {
      const nextInput = document.getElementById(`otp-input-${index + 1}`);
      nextInput?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      const prevInput = document.getElementById(`otp-input-${index - 1}`);
      prevInput?.focus();
    }
  };

  const handleVerifyOtpNext = () => {
    const fullOtp = otp.join("");
    if (fullOtp.length < 6) {
      toast.error("Please enter the complete 6-digit OTP received on your phone.");
      return;
    }
    setStep(3);
  };

  const handleCompleteRegistration = async (e) => {
    e.preventDefault();

    if (!fullName.trim()) {
      toast.error("Please enter your full name.");
      return;
    }

    if (!password) {
      toast.error("Please enter a secure password.");
      return;
    }

    if (password.length < 6) {
      toast.error("Password must be at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    const fullOtp = otp.join("");

    try {
      setSubmitting(true);
      const payload = {
        email: emailFromUrl.trim(),
        otp: fullOtp,
        password,
        name: fullName.trim(),
        department_id: departmentId || null,
        designation,
        qualification: qualification.trim(),
        experience: Number(experience) || 0,
      };

      const res = await completeFacultySetup(payload);
      toast.success(res.message || "Registration completed successfully!");

      // Store auth session
      if (res.access && res.user) {
        localStorage.setItem("sms_access_token", res.access);
        if (res.refresh) localStorage.setItem("sms_refresh_token", res.refresh);
        if (login) login(res.user, res.access);
      }

      setStep(4);
      setTimeout(() => {
        navigate("/faculty");
      }, 1800);
    } catch (err) {
      console.error("Setup error:", err);
      const msg = err.response?.data?.message || "Failed to complete profile setup.";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  // If no token or email in URL: Faculty has not clicked an email link
  const isDirectAccessWithoutLink = !tokenFromUrl || !emailFromUrl;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 flex flex-col justify-center items-center p-4 sm:p-6 text-slate-100 font-sans">
      {/* Background Decorative Rings */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-indigo-500/10 blur-3xl" />
      </div>

      <div className="relative w-full max-w-xl">
        {/* Header Branding */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold mb-3">
            <Sparkles size={14} />
            <span>Official Faculty Verification & Activation</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Faculty Account Activation
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Complete institutional email verification, mobile OTP, and set your password.
          </p>
        </div>

        {/* Card Container */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
          {/* CASE A: No link clicked */}
          {isDirectAccessWithoutLink ? (
            <div className="text-center py-6 space-y-4">
              <div className="mx-auto h-16 w-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                <Mail size={32} />
              </div>
              <h2 className="text-xl font-bold text-white">Email Invitation Link Required</h2>
              <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                This verification and password setup page is accessible only by clicking the verification link received in your institutional email.
              </p>
              <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-4 text-xs text-slate-400 max-w-sm mx-auto text-left space-y-1.5">
                <p className="font-bold text-slate-300">Didn't receive your invitation email?</p>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Please ask your college Administrator to send or re-send your faculty invitation email.
                </p>
              </div>
              <div className="pt-2">
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={() => navigate("/login")}
                  className="w-full justify-center bg-emerald-600 hover:bg-emerald-500 font-bold py-3"
                >
                  Go to Login Page
                </Button>
              </div>
            </div>
          ) : (
            <>
              {/* Multi-Step Indicator */}
              <div className="mb-6 grid grid-cols-3 gap-2 p-1.5 bg-slate-900/80 border border-slate-800 rounded-2xl backdrop-blur-xl">
                <div
                  className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                    step >= 1
                      ? "bg-emerald-600 text-white shadow-lg shadow-emerald-600/30"
                      : "text-slate-500"
                  }`}
                >
                  <Mail size={14} />
                  <span className="hidden sm:inline">1. Email</span>
                </div>

                <div
                  className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                    step >= 2
                      ? "bg-emerald-600 text-white shadow-lg shadow-emerald-600/30"
                      : "text-slate-500"
                  }`}
                >
                  <Smartphone size={14} />
                  <span className="hidden sm:inline">2. Phone OTP</span>
                </div>

                <div
                  className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                    step >= 3
                      ? "bg-emerald-600 text-white shadow-lg shadow-emerald-600/30"
                      : "text-slate-500"
                  }`}
                >
                  <Lock size={14} />
                  <span className="hidden sm:inline">3. Password</span>
                </div>
              </div>

              {/* STEP 1: EMAIL VERIFIED & OPTION TO SEND OTP */}
              {step === 1 && (
                <div className="space-y-6">
                  {emailVerifying ? (
                    <div className="py-10 text-center text-emerald-400 space-y-3">
                      <div className="mx-auto h-9 w-9 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
                      <p className="text-xs font-semibold">Verifying your institutional invitation link...</p>
                    </div>
                  ) : emailVerified ? (
                    <div className="space-y-5">
                      <div className="text-center space-y-2">
                        <div className="mx-auto h-14 w-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                          <CheckCircle2 size={32} />
                        </div>
                        <h2 className="text-xl font-bold text-white">Email Address Verified!</h2>
                        <p className="text-xs text-slate-400 max-w-sm mx-auto">
                          Your faculty institutional email is verified. Now authenticate via One-Time Password (OTP) on your registered phone.
                        </p>
                      </div>

                      <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">Verified Email:</span>
                          <strong className="text-emerald-400 flex items-center gap-1 font-mono">
                            <Check size={13} strokeWidth={3} /> {emailFromUrl}
                          </strong>
                        </div>
                        <div className="flex items-center justify-between border-t border-slate-800/80 pt-2">
                          <span className="text-slate-400">Registered Mobile:</span>
                          <strong className="text-white font-mono">{maskedPhone || "Registered phone"}</strong>
                        </div>
                      </div>

                      {/* Prominent Option to Send OTP to Registered Mobile */}
                      <Button
                        type="button"
                        variant="primary"
                        size="lg"
                        loading={otpSending}
                        disabled={otpSending}
                        icon={Smartphone}
                        onClick={handleSendPhoneOtp}
                        className="w-full justify-center bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 shadow-lg shadow-indigo-600/30 text-xs sm:text-sm"
                      >
                        {otpSending ? "Sending OTP..." : `Send OTP on Registered Mobile (${maskedPhone || "Phone"})`}
                      </Button>
                    </div>
                  ) : (
                    <div className="text-center py-6 space-y-4">
                      <div className="mx-auto h-12 w-12 rounded-xl bg-rose-500/10 text-rose-400 flex items-center justify-center">
                        <AlertCircle size={28} />
                      </div>
                      <h3 className="text-base font-bold text-white">Invalid or Expired Link</h3>
                      <p className="text-xs text-slate-400 max-w-sm mx-auto">
                        This verification link could not be verified or has expired. Please contact your college Administrator to re-send your invitation.
                      </p>
                      <Button
                        type="button"
                        variant="secondary"
                        size="md"
                        onClick={() => navigate("/login")}
                        className="w-full justify-center text-slate-300 border-slate-700 bg-slate-800 font-semibold"
                      >
                        Return to Sign In
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {/* STEP 2: ENTER PHONE OTP */}
              {step === 2 && (
                <div className="space-y-6">
                  <div className="text-center space-y-2">
                    <div className="mx-auto h-14 w-14 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                      <Smartphone size={28} />
                    </div>
                    <h2 className="text-xl font-bold text-white">Enter Mobile OTP</h2>
                    <p className="text-xs text-slate-400 max-w-sm mx-auto">
                      A 6-digit one-time code was dispatched to your registered phone number{" "}
                      <strong className="text-white">{maskedPhone}</strong>.
                    </p>
                  </div>

                  {/* Dev/Demo Helper Badge */}
                  {simulatedOtp && (
                    <div className="rounded-2xl border border-indigo-500/30 bg-indigo-950/40 p-3 text-center">
                      <p className="text-[11px] font-semibold text-indigo-300 flex items-center justify-center gap-1.5">
                        <Sparkles size={13} className="text-indigo-400" />
                        <span>Demo Simulated SMS Delivery:</span>
                        <strong className="font-mono text-sm tracking-widest text-emerald-400 bg-slate-950 px-2 py-0.5 rounded-md border border-emerald-500/30">
                          {simulatedOtp}
                        </strong>
                      </p>
                    </div>
                  )}

                  {/* 6 Digit OTP Inputs */}
                  <div>
                    <label className="block text-center text-xs font-semibold text-slate-300 mb-3">
                      Enter 6-Digit Verification Code
                    </label>
                    <div className="flex items-center justify-center gap-2 sm:gap-3">
                      {otp.map((digit, idx) => (
                        <input
                          key={idx}
                          id={`otp-input-${idx}`}
                          type="text"
                          maxLength={1}
                          value={digit}
                          onChange={(e) => handleOtpChange(idx, e.target.value)}
                          onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                          className="h-12 w-10 sm:h-14 sm:w-12 text-center text-xl font-black bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 transition"
                        />
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
                    <span>Didn't receive code?</span>
                    <button
                      type="button"
                      disabled={resendCountdown > 0 || otpSending}
                      onClick={handleSendPhoneOtp}
                      className="font-bold text-emerald-400 hover:text-emerald-300 disabled:text-slate-600 transition flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw size={12} className={otpSending ? "animate-spin" : ""} />
                      {resendCountdown > 0 ? `Resend OTP in ${resendCountdown}s` : "Resend OTP"}
                    </button>
                  </div>

                  <div className="flex gap-3">
                    <Button
                      type="button"
                      variant="secondary"
                      size="md"
                      onClick={() => setStep(1)}
                      className="w-1/3 justify-center text-slate-300 border-slate-700 bg-slate-800 hover:bg-slate-700 font-semibold"
                    >
                      Back
                    </Button>
                    <Button
                      type="button"
                      variant="primary"
                      size="md"
                      icon={ArrowRight}
                      onClick={handleVerifyOtpNext}
                      className="w-2/3 justify-center bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 shadow-lg shadow-emerald-600/30"
                    >
                      Proceed to Set Password
                    </Button>
                  </div>
                </div>
              )}

              {/* STEP 3: SET PASSWORD & PROFILE */}
              {step === 3 && (
                <form onSubmit={handleCompleteRegistration} className="space-y-4">
                  <div className="text-center space-y-1 mb-4">
                    <div className="mx-auto h-12 w-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                      <Lock size={24} />
                    </div>
                    <h2 className="text-lg font-bold text-white">Set Password & Profile</h2>
                    <p className="text-xs text-slate-400">
                      Phone authentication confirmed! Create your secure password and fill your institutional profile.
                    </p>
                  </div>

                  {/* Password & Confirm */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">
                        Set Login Password *
                      </label>
                      <div className="relative">
                        <Lock
                          size={14}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                        />
                        <input
                          type={showPassword ? "text" : "password"}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Min 6 characters"
                          required
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-9 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                        >
                          {showPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">
                        Confirm Password *
                      </label>
                      <div className="relative">
                        <Lock
                          size={14}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                        />
                        <input
                          type={showPassword ? "text" : "password"}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Re-enter password"
                          required
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Full Name */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Full Name (with Academic Prefix) *
                    </label>
                    <div className="relative">
                      <User
                        size={14}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                      />
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Dr. Rajesh Kulkarni"
                        required
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  {/* Department (Admin-managed: MBA, MCA, BBA, BCA, CSE) & Designation */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">
                        Department *
                      </label>
                      <div className="relative">
                        <Building2
                          size={14}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                        />
                        <select
                          value={departmentId}
                          onChange={(e) => setDepartmentId(e.target.value)}
                          required
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 appearance-none"
                        >
                          {departments.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.code} - {d.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">
                        Designation *
                      </label>
                      <div className="relative">
                        <Briefcase
                          size={14}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                        />
                        <select
                          value={designation}
                          onChange={(e) => setDesignation(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 appearance-none"
                        >
                          <option value="Assistant Professor">Assistant Professor</option>
                          <option value="Associate Professor">Associate Professor</option>
                          <option value="Professor">Professor</option>
                          <option value="Lecturer">Lecturer</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Qualification & Experience */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">
                        Highest Qualification
                      </label>
                      <div className="relative">
                        <GraduationCap
                          size={14}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                        />
                        <input
                          type="text"
                          value={qualification}
                          onChange={(e) => setQualification(e.target.value)}
                          placeholder="e.g. Ph.D, MBA, MCA, M.Tech"
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">
                        Experience (Years)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={50}
                        value={experience}
                        onChange={(e) => setExperience(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-[11px] text-slate-400 flex items-start gap-2">
                    <AlertCircle size={14} className="text-emerald-400 shrink-0 mt-0.5" />
                    <span>
                      After setting your password, your subjects, semester, division, and class will be
                      allocated by your college Administrator before live lecturing begins.
                    </span>
                  </div>

                  <div className="flex gap-3 pt-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="md"
                      onClick={() => setStep(2)}
                      className="w-1/3 justify-center text-slate-300 border-slate-700 bg-slate-800 hover:bg-slate-700 font-semibold"
                    >
                      Back
                    </Button>

                    <Button
                      type="submit"
                      variant="primary"
                      size="md"
                      disabled={submitting}
                      icon={CheckCircle2}
                      className="w-2/3 justify-center bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 shadow-lg shadow-emerald-600/30"
                    >
                      {submitting ? "Activating Profile..." : "Complete Setup & Sign In"}
                    </Button>
                  </div>
                </form>
              )}

              {/* STEP 4: SUCCESS */}
              {step === 4 && (
                <div className="text-center py-8 space-y-4">
                  <div className="mx-auto h-16 w-16 rounded-full bg-emerald-500/20 border-2 border-emerald-500 flex items-center justify-center text-emerald-400 animate-bounce">
                    <CheckCircle2 size={36} />
                  </div>
                  <h2 className="text-2xl font-black text-white">Activation Complete!</h2>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto">
                    Your password has been saved and your faculty account is active. Redirecting to your dashboard...
                  </p>
                  <div className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer info */}
        <div className="text-center mt-6 text-xs text-slate-500">
          Already set your password?{" "}
          <Link to="/login" className="text-emerald-400 hover:underline font-bold">
            Sign in to existing account
          </Link>
        </div>
      </div>
    </div>
  );
}

export default FacultyOnboarding;
