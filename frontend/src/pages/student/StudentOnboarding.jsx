import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import {
  Mail,
  Smartphone,
  Lock,
  User,
  Building2,
  GraduationCap,
  Layers,
  Hash,
  CheckCircle2,
  ArrowRight,
  RefreshCw,
  Sparkles,
  AlertCircle,
  Eye,
  EyeOff,
  Check,
} from "lucide-react";
import toast from "react-hot-toast";

import {
  verifyStudentEmail,
  sendStudentPhoneOTP,
  completeStudentSetup,
} from "../../services/authService";
import { useAuth } from "../../contexts/AuthContext";
import Button from "../../components/ui/Button";

function StudentOnboarding() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login } = useAuth();

  // URL parameters from admin invitation email
  const tokenFromUrl = searchParams.get("token") || "";
  const emailFromUrl = searchParams.get("email") || "";

  // Stepper state: 1 = Email Verified, 2 = Phone OTP, 3 = Password & Profile, 4 = Success
  const [step, setStep] = useState(1);

  // Email Verification State
  const [emailVerifying, setEmailVerifying] = useState(Boolean(tokenFromUrl && emailFromUrl));
  const [emailVerified, setEmailVerified] = useState(false);
  const [maskedPhone, setMaskedPhone] = useState("");
  const [studentDetails, setStudentDetails] = useState({
    roll_no: "",
    department: "",
    year: "",
    division: "",
    name: "",
  });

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
  const [submitting, setSubmitting] = useState(false);

  // Countdown timer for OTP resend
  useEffect(() => {
    if (resendCountdown > 0) {
      const timer = setTimeout(() => setResendCountdown((c) => c - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCountdown]);

  // Auto-verify if email and token are in URL (Student clicked the email link)
  useEffect(() => {
    if (tokenFromUrl && emailFromUrl) {
      handleVerifyEmailFromLink(emailFromUrl, tokenFromUrl);
    }
  }, [tokenFromUrl, emailFromUrl]);

  const handleVerifyEmailFromLink = async (em, tok) => {
    try {
      setEmailVerifying(true);
      const res = await verifyStudentEmail({ email: em, token: tok });
      setEmailVerified(true);
      setMaskedPhone(res.masked_phone || "registered mobile phone");
      setStudentDetails({
        roll_no: res.roll_no || "",
        department: res.department || "",
        year: res.year || "",
        division: res.division || "",
        name: res.name || "",
      });
      if (res.name) {
        setFullName(res.name);
      }
      toast.success(res.message || "Student email verified successfully!");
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
      const res = await sendStudentPhoneOTP({ email: emailFromUrl });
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
      const nextInput = document.getElementById(`student-otp-input-${index + 1}`);
      nextInput?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      const prevInput = document.getElementById(`student-otp-input-${index - 1}`);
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
      };

      const res = await completeStudentSetup(payload);
      toast.success(res.message || "Registration completed successfully! Welcome aboard.");

      // Store auth session
      if (res.access && res.user) {
        localStorage.setItem("sms_access_token", res.access);
        if (res.refresh) localStorage.setItem("sms_refresh_token", res.refresh);
        if (login) login(res.user, res.access);
      }

      setStep(4);
      setTimeout(() => {
        navigate("/student");
      }, 1800);
    } catch (err) {
      console.error("Setup error:", err);
      const msg = err.response?.data?.message || "Failed to complete student setup.";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  // If no token or email in URL: Student has not clicked an email link
  const isDirectAccessWithoutLink = !tokenFromUrl || !emailFromUrl;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 flex flex-col justify-center items-center p-4 sm:p-6 text-slate-100 font-sans">
      {/* Background Decorative Rings */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-blue-500/10 blur-3xl" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-indigo-500/10 blur-3xl" />
      </div>

      <div className="relative w-full max-w-xl">
        {/* Header Branding */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold mb-3">
            <Sparkles size={14} />
            <span>Official Student Verification & Activation</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Student Account Activation
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Complete your email verification, mobile OTP authentication, and set your password.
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
                This student verification and password setup page is accessible only by clicking the verification link received in your student email.
              </p>
              <div className="rounded-2xl border border-slate-800 bg-slate-950/80 p-4 text-xs text-slate-400 max-w-sm mx-auto text-left space-y-1.5">
                <p className="font-bold text-slate-300">Didn't receive your invitation email?</p>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Please ask your college Administrator to send or re-send your student verification email.
                </p>
              </div>
              <div className="pt-2">
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={() => navigate("/login")}
                  className="w-full justify-center bg-blue-600 hover:bg-blue-500 font-bold py-3"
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
                      ? "bg-blue-600 text-white shadow-lg shadow-blue-600/30"
                      : "text-slate-500"
                  }`}
                >
                  <Mail size={14} />
                  <span className="hidden sm:inline">1. Email</span>
                </div>

                <div
                  className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                    step >= 2
                      ? "bg-blue-600 text-white shadow-lg shadow-blue-600/30"
                      : "text-slate-500"
                  }`}
                >
                  <Smartphone size={14} />
                  <span className="hidden sm:inline">2. Phone OTP</span>
                </div>

                <div
                  className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                    step >= 3
                      ? "bg-blue-600 text-white shadow-lg shadow-blue-600/30"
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
                    <div className="py-10 text-center text-blue-400 space-y-3">
                      <div className="mx-auto h-9 w-9 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
                      <p className="text-xs font-semibold">Verifying your student invitation link...</p>
                    </div>
                  ) : emailVerified ? (
                    <div className="space-y-5">
                      <div className="text-center space-y-2">
                        <div className="mx-auto h-14 w-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                          <CheckCircle2 size={32} />
                        </div>
                        <h2 className="text-xl font-bold text-white">Student Email Verified!</h2>
                        <p className="text-xs text-slate-400 max-w-sm mx-auto">
                          Your student account has been identified. Now verify your registered phone number with a One-Time Password (OTP).
                        </p>
                      </div>

                      {/* Student Academic Details Card */}
                      <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 space-y-2.5 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400">Verified Email:</span>
                          <strong className="text-emerald-400 flex items-center gap-1 font-mono">
                            <Check size={13} strokeWidth={3} /> {emailFromUrl}
                          </strong>
                        </div>
                        <div className="flex items-center justify-between border-t border-slate-800/80 pt-2">
                          <span className="text-slate-400">Roll Number:</span>
                          <strong className="text-white font-mono bg-blue-500/10 text-blue-300 px-2 py-0.5 rounded border border-blue-500/20">
                            {studentDetails.roll_no || "—"}
                          </strong>
                        </div>
                        <div className="flex items-center justify-between border-t border-slate-800/80 pt-2">
                          <span className="text-slate-400">Department & Year:</span>
                          <strong className="text-slate-200">
                            {studentDetails.department || "General"} · {studentDetails.year || "FY"} · Div {studentDetails.division || "A"}
                          </strong>
                        </div>
                        <div className="flex items-center justify-between border-t border-slate-800/80 pt-2">
                          <span className="text-slate-400">Registered Phone:</span>
                          <strong className="text-white font-mono">{maskedPhone || "Registered phone"}</strong>
                        </div>
                      </div>

                      {/* Option to Send OTP to Registered Mobile */}
                      <Button
                        type="button"
                        variant="primary"
                        size="lg"
                        loading={otpSending}
                        disabled={otpSending}
                        icon={Smartphone}
                        onClick={handleSendPhoneOtp}
                        className="w-full justify-center bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 shadow-lg shadow-blue-600/30 text-xs sm:text-sm"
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
                    <div className="mx-auto h-14 w-14 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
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
                    <div className="rounded-2xl border border-blue-500/30 bg-blue-950/40 p-3 text-center">
                      <p className="text-[11px] font-semibold text-blue-300 flex items-center justify-center gap-1.5">
                        <Sparkles size={13} className="text-blue-400" />
                        <span>Demo SMS Code:</span>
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
                          id={`student-otp-input-${idx}`}
                          type="text"
                          inputMode="numeric"
                          maxLength={1}
                          value={digit}
                          onChange={(e) => handleOtpChange(idx, e.target.value)}
                          onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                          className="h-12 w-11 sm:h-14 sm:w-12 text-center text-lg sm:text-xl font-extrabold font-mono rounded-xl border border-slate-700 bg-slate-950 text-white shadow-inner focus:border-blue-500 focus:ring-2 focus:ring-blue-500/40 focus:outline-none transition-all"
                        />
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
                    <button
                      type="button"
                      disabled={resendCountdown > 0 || otpSending}
                      onClick={handleSendPhoneOtp}
                      className="text-blue-400 hover:text-blue-300 font-semibold disabled:text-slate-600 disabled:cursor-not-allowed flex items-center gap-1.5 transition"
                    >
                      <RefreshCw size={13} className={otpSending ? "animate-spin" : ""} />
                      {resendCountdown > 0 ? `Resend OTP in ${resendCountdown}s` : "Resend OTP Code"}
                    </button>
                    <span className="text-[11px] text-slate-500">Expires in 10 mins</span>
                  </div>

                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    icon={ArrowRight}
                    iconPosition="right"
                    onClick={handleVerifyOtpNext}
                    className="w-full justify-center bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 shadow-lg shadow-blue-600/30 text-xs sm:text-sm"
                  >
                    Verify Phone & Continue
                  </Button>
                </div>
              )}

              {/* STEP 3: SET PASSWORD & PROFILE */}
              {step === 3 && (
                <form onSubmit={handleCompleteRegistration} className="space-y-4">
                  <div className="text-center space-y-1 mb-4">
                    <div className="mx-auto h-12 w-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-2">
                      <Lock size={24} />
                    </div>
                    <h2 className="text-xl font-bold text-white">Set Password & Profile</h2>
                    <p className="text-xs text-slate-400">
                      Enter your full name and choose a secure password to activate your student account.
                    </p>
                  </div>

                  {/* Academic Context Badge */}
                  <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs flex items-center justify-between">
                    <div>
                      <p className="text-[11px] text-slate-400">Department & Roll No</p>
                      <p className="font-semibold text-slate-200">
                        {studentDetails.department} · {studentDetails.roll_no}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-slate-400">Year & Division</p>
                      <p className="font-semibold text-blue-400">
                        {studentDetails.year} - Div {studentDetails.division}
                      </p>
                    </div>
                  </div>

                  {/* Full Name */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                      <User size={13} className="text-blue-400" />
                      <span>Full Name *</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. John Doe"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-white text-xs sm:text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 focus:outline-none transition"
                    />
                  </div>

                  {/* Password */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                      <Lock size={13} className="text-blue-400" />
                      <span>New Password (minimum 6 characters) *</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        required
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-white text-xs sm:text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 focus:outline-none pr-10 transition"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((p) => !p)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  {/* Confirm Password */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Confirm Password *
                    </label>
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      placeholder="••••••••"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-950 text-white text-xs sm:text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 focus:outline-none transition"
                    />
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    loading={submitting}
                    disabled={submitting}
                    icon={CheckCircle2}
                    className="w-full justify-center bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold py-3 mt-4 shadow-xl shadow-blue-600/30 text-xs sm:text-sm"
                  >
                    {submitting ? "Activating Student Account..." : "Complete Activation & Launch Portal"}
                  </Button>
                </form>
              )}

              {/* STEP 4: SUCCESS CONFIRMATION */}
              {step === 4 && (
                <div className="text-center py-8 space-y-4">
                  <div className="mx-auto h-16 w-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 animate-bounce">
                    <CheckCircle2 size={36} />
                  </div>
                  <h2 className="text-2xl font-extrabold text-white">Account Successfully Activated!</h2>
                  <p className="text-xs text-slate-400 max-w-xs mx-auto">
                    Welcome to the Student Monitoring System. Redirecting you directly to your Student Dashboard...
                  </p>
                  <div className="pt-4 flex items-center justify-center gap-2 text-xs font-semibold text-blue-400">
                    <RefreshCw size={14} className="animate-spin" />
                    <span>Launching Student Portal...</span>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Note */}
        <div className="mt-6 text-center text-xs text-slate-500">
          <p>Institutional Student Monitoring System · Campus IT Portal</p>
        </div>
      </div>
    </div>
  );
}

export default StudentOnboarding;
