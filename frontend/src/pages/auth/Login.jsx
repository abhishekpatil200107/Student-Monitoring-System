import React, { useState, useEffect } from "react";
import {
  GraduationCap,
  Briefcase,
  Shield,
  User,
  Lock,
  Eye,
  EyeOff,
  Mail,
  Phone,
  Hash,
  Building2,
  Layers,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Sparkles,
  AlertCircle,
  BookOpen,
  ChevronDown,
  Check,
  QrCode,
  Award,
  Activity,
  Zap,
  Smartphone,
  RefreshCw,
  Send,
} from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-hot-toast";

import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";
import {
  loginUser,
  registerStudent,
  verifyFacultyOTP,
  verifyFacultyEmail,
  sendFacultyPhoneOTP,
  completeFacultySetup,
} from "../../services/authService";
import api, { API_BASE_URL } from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";

function Login({ initialMode }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login } = useAuth();

  // Mode: "login" or "register"
  const defaultMode =
    initialMode || (searchParams.get("mode") === "register" ? "register" : "login");
  const [mode, setMode] = useState(defaultMode);

  // Role: "student", "faculty", "admin"
  const defaultRole = searchParams.get("role") || "student";
  const [role, setRole] = useState(defaultRole);

  // Remember me toggle
  const [rememberMe, setRememberMe] = useState(() => {
    return localStorage.getItem("sms_remember_me") !== "false";
  });

  // Visibility toggles
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Dropdown data for student registration
  const [departments, setDepartments] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loadingData, setLoadingData] = useState(false);

  // Sign In Form State
  const [loginForm, setLoginForm] = useState({
    username: localStorage.getItem("sms_saved_username") || "",
    password: "",
  });
  const [loginErrors, setLoginErrors] = useState({});

  // Student Register Form State
  const [studentForm, setStudentForm] = useState({
    username: "",
    password: "",
    confirmPassword: "",
    name: "",
    email: "",
    phone: "",
    roll_no: "",
    department_id: "",
    class_id: "",
    division: "A",
  });
  const [studentErrors, setStudentErrors] = useState({});

  // Redirect if verification link was passed to /login
  useEffect(() => {
    const t = searchParams.get("token");
    const e = searchParams.get("email");
    const r = searchParams.get("role");
    if (t && e) {
      if (r === "student" || window.location.pathname.includes("student")) {
        navigate(`/student/verify-email?token=${t}&email=${encodeURIComponent(e)}`);
      } else {
        navigate(`/faculty/verify-email?token=${t}&email=${encodeURIComponent(e)}`);
      }
    }
  }, [searchParams, navigate]);

  // Load department & class data if in student register mode
  useEffect(() => {
    if (mode === "register" && role === "student" && departments.length === 0) {
      loadRegistrationData();
    }
  }, [mode, role]);

  const loadRegistrationData = async () => {
    try {
      setLoadingData(true);
      const [depRes, clsRes] = await Promise.all([
        api.get("/departments/").catch(() => ({ data: [] })),
        api.get("/classes/").catch(() => ({ data: [] })),
      ]);
      const depData = depRes.data?.results || depRes.data || [];
      const clsData = clsRes.data?.results || clsRes.data || [];
      setDepartments(Array.isArray(depData) ? depData : []);
      setClasses(Array.isArray(clsData) ? clsData : []);
    } catch (err) {
      console.error("Failed to load departments/classes:", err);
    } finally {
      setLoadingData(false);
    }
  };

  const filteredClasses = classes.filter(
    (c) =>
      !studentForm.department_id ||
      String(c.department || c.department_id) === String(studentForm.department_id)
  );

  // Quick Demo Login Helper
  const handleQuickDemoFill = (targetRole, username, password) => {
    setRole(targetRole);
    setMode("login");
    setLoginForm({
      username,
      password,
    });
    setLoginErrors({});
    toast.success(`Demo credentials filled for ${targetRole.toUpperCase()}`);
  };

  // Handle Login Submit
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    const errors = {};
    if (!loginForm.username.trim()) errors.username = "Email address is required.";
    if (!loginForm.password) errors.password = "Password is required.";

    setLoginErrors(errors);
    if (Object.keys(errors).length > 0) return;

    try {
      setLoading(true);
      localStorage.setItem("sms_remember_me", String(rememberMe));
      if (rememberMe) {
        localStorage.setItem("sms_saved_username", loginForm.username.trim());
      } else {
        localStorage.removeItem("sms_saved_username");
      }

      const identifier = loginForm.username.trim();
      const data = await loginUser({
        email: identifier,
        username: identifier,
        password: loginForm.password,
      });

      const actualRole = (data.user?.role || "").toUpperCase();

      login(data);
      toast.success(`Welcome back! Logged in as ${actualRole}.`);

      if (actualRole === "ADMIN") {
        navigate("/admin");
      } else if (actualRole === "FACULTY") {
        navigate("/faculty");
      } else if (actualRole === "STUDENT") {
        navigate("/student");
      } else {
        navigate("/login");
      }
    } catch (error) {
      const responseData = error.response?.data;
      const accountStatus = responseData?.account_status;

      if (accountStatus === "INVITED" || accountStatus === "EMAIL_VERIFIED") {
        toast.error(
          "Your faculty account is pending verification. Please click the verification link received in your institutional email to authenticate via phone OTP and set your password.",
          { duration: 7000 }
        );
        setLoading(false);
        return;
      }

      if (!error.response) {
        toast.error(
          `Cannot connect to backend (${API_BASE_URL}). Wait ~50s if Render is waking up, or verify VITE_API_BASE_URL.`,
          { duration: 7000 }
        );
        return;
      }

      if (error.response.status === 404) {
        toast.error(
          `Login endpoint not found (404) at ${API_BASE_URL}. Check VITE_API_BASE_URL.`,
          { duration: 7000 }
        );
        return;
      }

      if (error.response.status >= 500) {
        toast.error(
          `Backend server error (${error.response.status}). Check Render backend logs.`,
          { duration: 7000 }
        );
        return;
      }

      const message =
        responseData?.message ||
        responseData?.detail ||
        "Invalid username or password. Please check your credentials.";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  // Handle Student Registration
  const handleStudentRegister = async (e) => {
    e.preventDefault();
    const errors = {};
    if (!studentForm.name.trim()) errors.name = "Full name is required.";
    if (!studentForm.email.trim()) errors.email = "Email is required.";
    if (!studentForm.phone.trim()) errors.phone = "Phone number is required.";
    if (!studentForm.roll_no.trim()) errors.roll_no = "Roll number is required.";
    if (!studentForm.department_id) errors.department_id = "Please select your department.";
    if (!studentForm.class_id) errors.class_id = "Please select your class.";
    if (!studentForm.password) errors.password = "Password is required.";
    else if (studentForm.password.length < 6)
      errors.password = "Password must be at least 6 characters.";
    if (studentForm.password !== studentForm.confirmPassword)
      errors.confirmPassword = "Passwords do not match.";

    setStudentErrors(errors);
    if (Object.keys(errors).length > 0) return;

    try {
      setLoading(true);
      const usernameDerived = studentForm.username.trim() || studentForm.email.trim().split("@")[0];
      await registerStudent({
        username: usernameDerived,
        password: studentForm.password,
        email: studentForm.email.trim(),
        name: studentForm.name.trim(),
        phone: studentForm.phone.trim(),
        roll_no: studentForm.roll_no.trim(),
        department_id: Number(studentForm.department_id),
        class_id: Number(studentForm.class_id),
        division: studentForm.division,
      });

      toast.success(
        "Registration submitted! Please wait for faculty review and approval before signing in.",
        { duration: 5000 }
      );
      setMode("login");
    } catch (error) {
      console.error("Student registration error:", error.response?.data || error);
      const data = error.response?.data;
      const msg =
        (typeof data === "object" && Object.values(data).flat()[0]) ||
        data?.message ||
        "Registration failed. Please check your inputs.";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const roleOptions = [
    {
      key: "student",
      label: "Student",
      desc: "Attendance, live classroom, study diaries & performance",
      icon: GraduationCap,
      color: "text-indigo-600 bg-indigo-50 border-indigo-200",
      activeBg: "bg-indigo-600 text-white shadow-md shadow-indigo-600/20 font-bold",
      theme: "indigo",
    },
    {
      key: "faculty",
      label: "Faculty",
      desc: "Live lecturing, dynamic rubrics, QR scan & approvals",
      icon: Briefcase,
      color: "text-emerald-600 bg-emerald-50 border-emerald-200",
      activeBg: "bg-emerald-600 text-white shadow-md shadow-emerald-600/20 font-bold",
      theme: "emerald",
    },
    {
      key: "admin",
      label: "Admin",
      desc: "Institutional command, faculty rosters & global audits",
      icon: Shield,
      color: "text-purple-600 bg-purple-50 border-purple-200",
      activeBg: "bg-purple-600 text-white shadow-md shadow-purple-600/20 font-bold",
      theme: "purple",
    },
  ];

  const currentRole = roleOptions.find((r) => r.key === role) || roleOptions[0];

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background Ambient Glowing Gradient Orbs */}
      <div className="pointer-events-none absolute -top-48 -left-48 h-[550px] w-[550px] rounded-full bg-indigo-600/25 blur-[140px]" />
      <div className="pointer-events-none absolute -bottom-48 -right-48 h-[550px] w-[550px] rounded-full bg-blue-600/20 blur-[140px]" />
      <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[650px] w-[650px] rounded-full bg-purple-600/15 blur-[160px]" />

      {/* Subtle Geometric Tech Dot Grid Pattern */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:24px_24px]" />

      <div className="max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
        {/* Left Side: Institutional Brand & Features Showcase */}
        <div className="lg:col-span-5 text-white space-y-6 lg:pr-4">
          {/* Institution Header Badge */}
          <div className="flex items-center gap-3.5">
            <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-600 shadow-xl shadow-indigo-500/30 ring-2 ring-white/20">
              <GraduationCap className="h-7 w-7 text-white" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/15 border border-indigo-400/30 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-widest text-indigo-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>NextGen Academic ERP</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white mt-0.5">
                Apex Institute of Tech
              </h1>
            </div>
          </div>

          <div>
            <h2 className="text-3xl sm:text-4xl font-black text-white leading-tight">
              Unified Campus <br />
              <span className="bg-gradient-to-r from-blue-400 via-indigo-300 to-emerald-300 bg-clip-text text-transparent">
                Monitoring & Intelligence
              </span>
            </h2>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed font-normal">
              Empowering students, faculty, and administrators with dynamic live classroom scoring, anti-proxy QR attendance, and continuous academic dossiers.
            </p>
          </div>

          {/* Interactive Live Classroom Mini Mockup Card */}
          <div className="rounded-2xl border border-white/15 bg-white/[0.07] p-4.5 backdrop-blur-xl shadow-2xl relative overflow-hidden space-y-3.5">
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                </span>
                <span className="text-xs font-black tracking-wide text-white uppercase">Live Session Demo</span>
              </div>
              <span className="text-[10px] font-mono font-bold text-indigo-300 bg-indigo-500/20 border border-indigo-400/30 px-2 py-0.5 rounded-md">
                MCA 01 • Java Programming
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-white/5 border border-white/10 p-2.5 text-center">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Present</span>
                <span className="text-base font-black text-emerald-400">42 / 45</span>
              </div>
              <div className="rounded-xl bg-white/5 border border-white/10 p-2.5 text-center">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Class Avg</span>
                <span className="text-base font-black text-indigo-300">89%</span>
              </div>
              <div className="rounded-xl bg-white/5 border border-white/10 p-2.5 text-center">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Criteria</span>
                <span className="text-base font-black text-amber-300">4 Active</span>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-300 bg-white/5 rounded-xl px-3 py-2 border border-white/10">
              <span className="flex items-center gap-1.5 font-medium">
                <QrCode size={13} className="text-emerald-400" />
                <span>Anti-Proxy Dynamic QR: Active</span>
              </span>
              <span className="font-bold text-emerald-400">● 100% Verified</span>
            </div>
          </div>

          {/* Institutional Trust Badges */}
          <div className="flex items-center gap-4 text-xs font-semibold text-slate-300 pt-2 border-t border-white/10">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 size={15} className="text-emerald-400" />
              <span>3,500+ Students</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 size={15} className="text-indigo-400" />
              <span>99.8% Uptime</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 size={15} className="text-blue-400" />
              <span>ISO 9001:2015</span>
            </div>
          </div>
        </div>

        {/* Right Side: Glassmorphic Interactive Login Card */}
        <div className="lg:col-span-7">
          <div className="rounded-3xl border border-white/20 bg-white/95 p-6 sm:p-8 md:p-9 shadow-2xl backdrop-blur-2xl ring-1 ring-black/5 relative overflow-hidden">
            {/* Ambient inner glow */}
            <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-indigo-500/10 blur-3xl" />

            {/* Role Selector Tabs */}
            <div className="mb-5 relative z-10">
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">
                Select Your Portal Role
              </label>
              <div className="grid grid-cols-3 gap-2 rounded-2xl bg-slate-100/90 p-1.5 border border-slate-200">
                {roleOptions.map((opt) => {
                  const Icon = opt.icon;
                  const isSelected = role === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setRole(opt.key)}
                      className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 rounded-xl py-2.5 px-3 text-xs transition-all cursor-pointer ${
                        isSelected
                          ? opt.activeBg
                          : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 font-semibold"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="font-extrabold">{opt.label}</span>
                      {isSelected && <Check size={12} className="stroke-[3] hidden sm:inline" />}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-slate-500 mt-2 text-center font-medium">
                {currentRole.desc}
              </p>
            </div>

            {/* Quick Demo Credentials Bar */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-slate-50 via-indigo-50/30 to-slate-50 border border-slate-200/90 rounded-2xl p-2.5 shadow-2xs">
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-slate-700">
                <Zap size={13} className="text-amber-500 fill-amber-500 animate-pulse" />
                <span>1-Click Demo:</span>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => handleQuickDemoFill("admin", "admin", "admin@123")}
                  className="rounded-lg bg-purple-100/90 text-purple-800 hover:bg-purple-200 border border-purple-200 px-2.5 py-1 text-[11px] font-bold transition shadow-2xs cursor-pointer active:scale-95"
                  title="Fill Admin demo credentials (admin / admin@123)"
                >
                  Admin (admin)
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickDemoFill("admin", "abhishek", "akash@123")}
                  className="rounded-lg bg-indigo-100/90 text-indigo-800 hover:bg-indigo-200 border border-indigo-200 px-2.5 py-1 text-[11px] font-bold transition shadow-2xs cursor-pointer active:scale-95"
                  title="Fill Abhishek admin credentials (abhishek / akash@123)"
                >
                  Admin (abhishek)
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickDemoFill("faculty", "akashpatil", "akash@123")}
                  className="rounded-lg bg-emerald-100/90 text-emerald-800 hover:bg-emerald-200 border border-emerald-200 px-2.5 py-1 text-[11px] font-bold transition shadow-2xs cursor-pointer active:scale-95"
                  title="Fill Faculty demo credentials (akashpatil / akash@123)"
                >
                  Faculty
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickDemoFill("student", "test.student.flow@college.edu", "StudentSecret123")}
                  className="rounded-lg bg-blue-100/90 text-blue-800 hover:bg-blue-200 border border-blue-200 px-2.5 py-1 text-[11px] font-bold transition shadow-2xs cursor-pointer active:scale-95"
                  title="Fill Student demo credentials"
                >
                  Student
                </button>
              </div>
            </div>

            {/* Form Mode Header */}
            <div className="mb-4">
              {mode === "register" && (
                <button
                  type="button"
                  onClick={() => setMode("login")}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-800 transition mb-2 cursor-pointer"
                >
                  <ArrowRight size={13} className="rotate-180" />
                  <span>Back to sign in</span>
                </button>
              )}
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {mode === "register"
                  ? role === "student"
                    ? "Student registration"
                    : role === "faculty"
                    ? "Faculty Account Activation"
                    : "Administrator Provisioning"
                  : `Sign in to ${currentRole.label} portal`}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                {mode === "register"
                  ? "Enter your academic credentials below to create your portal account."
                  : "Enter your username and password to access your dashboard."}
              </p>
            </div>

            {/* ========================================================
                MODE 1: SIGN IN FORM
            ======================================================== */}
            {mode === "login" && (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <Input
                  label="Email Address / ID"
                  name="username"
                  type="text"
                  placeholder={`Enter your registered ${role} email`}
                  value={loginForm.username}
                  onChange={(e) => {
                    setLoginForm((p) => ({ ...p, username: e.target.value }));
                    if (loginErrors.username) setLoginErrors((p) => ({ ...p, username: "" }));
                  }}
                  error={loginErrors.username}
                  icon={Mail}
                  roleColor={currentRole.theme}
                  required
                />

                <div>
                  <Input
                    label="Password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your account password"
                    value={loginForm.password}
                    onChange={(e) => {
                      setLoginForm((p) => ({ ...p, password: e.target.value }));
                      if (loginErrors.password) setLoginErrors((p) => ({ ...p, password: "" }));
                    }}
                    error={loginErrors.password}
                    icon={Lock}
                    roleColor={currentRole.theme}
                    required
                    rightElement={
                      <button
                        type="button"
                        onClick={() => setShowPassword((p) => !p)}
                        className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition cursor-pointer"
                        title={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    }
                  />
                </div>

                {/* Remember Me Checkmark Box & Forgot Password */}
                <div className="flex items-center justify-between pt-0.5 pb-0.5">
                  <div
                    onClick={() => setRememberMe((p) => !p)}
                    className="inline-flex items-center gap-2 cursor-pointer select-none text-xs font-semibold text-slate-600 hover:text-slate-800 transition"
                  >
                    <div
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-md border transition-all ${
                        rememberMe
                          ? "border-indigo-600 bg-indigo-600 text-white shadow-2xs"
                          : "border-slate-300 bg-white hover:border-slate-400"
                      }`}
                    >
                      {rememberMe && <Check size={11} className="stroke-[3]" />}
                    </div>
                    <span>Remember me</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate(`/forgot-password?role=${role}`)}
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline transition cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  fullWidth
                  loading={loading}
                  icon={ArrowRight}
                  iconPosition="right"
                  className={`mt-3 h-12 text-sm font-extrabold rounded-2xl shadow-xl transition-all duration-300 hover:shadow-2xl active:scale-[0.98] ${
                    role === "faculty"
                      ? "!bg-gradient-to-r !from-emerald-600 !to-teal-600 hover:!from-emerald-700 hover:!to-teal-700 !shadow-emerald-500/30 ring-2 ring-emerald-400/20"
                      : role === "admin"
                      ? "!bg-gradient-to-r !from-purple-600 !to-indigo-600 hover:!from-purple-700 hover:!to-indigo-700 !shadow-purple-500/30 ring-2 ring-purple-400/20"
                      : "!bg-gradient-to-r !from-indigo-600 !to-blue-600 hover:!from-indigo-700 hover:!to-blue-700 !shadow-indigo-500/30 ring-2 ring-indigo-400/20"
                  }`}
                >
                  Sign in to {currentRole.label} portal
                </Button>

                <div className="pt-2 text-center text-xs text-slate-500 space-y-2">
                  {role === "student" && (
                    <p className="text-[11px] text-slate-500 leading-relaxed pt-1">
                      Student accounts are enrolled by College Administration by Department, Roll Number, Year & Division. Please click the verification link sent to your email to authenticate and set your password.
                    </p>
                  )}
                  {role === "faculty" && (
                    <p className="text-[11px] text-slate-500 leading-relaxed pt-1">
                      Faculty accounts are provisioned via Administrator email invitation. Please click the verification link inside your email to authenticate and set your password.
                    </p>
                  )}
                  {role === "admin" && (
                    <p className="text-slate-400 text-[11px]">
                      Institutional administrator credentials required
                    </p>
                  )}

                  <div className="pt-2 border-t border-slate-100 text-center text-slate-400 text-[11px] flex items-center justify-center gap-1.5 font-medium">
                    <Lock size={12} className="text-slate-400" />
                    <span>256-bit SSL encrypted session · Campus IT verified</span>
                  </div>
                </div>
              </form>
            )}

            {/* ========================================================
                MODE 2 (A): STUDENT INVITATION NOTICE
            ======================================================== */}
            {mode === "register" && role === "student" && (
              <div className="space-y-4 py-6 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 ring-1 ring-blue-500/20">
                  <Mail className="h-7 w-7" />
                </div>
                <h3 className="text-base font-bold text-slate-800">
                  Student Enrollment Is Invitation-Only
                </h3>
                <p className="mx-auto max-w-sm text-xs text-slate-500 leading-relaxed">
                  Student accounts are provisioned by college administration by Department, Roll Number, Year & Division. If you have been enrolled, please check your student email for your personal verification link.
                </p>
                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 text-xs text-slate-600 max-w-sm mx-auto text-left space-y-1.5">
                  <p className="font-bold text-slate-700">Didn't receive your email link?</p>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Please contact your department coordinator or college Administrator to send or re-send your student verification email.
                  </p>
                </div>
                <div className="pt-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="md"
                    onClick={() => setMode("login")}
                    className="w-full justify-center bg-blue-600 hover:bg-blue-500 font-bold"
                  >
                    Back to Sign In
                  </Button>
                </div>
              </div>
            )}

            {/* ========================================================
                MODE 2 (B): FACULTY INVITATION NOTICE
            ======================================================== */}
            {mode === "register" && role === "faculty" && (
              <div className="space-y-4 py-6 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-500/20">
                  <Mail className="h-7 w-7" />
                </div>
                <h3 className="text-base font-bold text-slate-800">
                  Institutional Invitation Required
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed max-w-sm mx-auto">
                  Faculty accounts are provisioned exclusively via Administrator email invitation.
                  Please check your institutional email and click the verification link received to
                  authenticate via mobile OTP and set your password.
                </p>
                <div className="pt-2">
                  <Button
                    variant="primary"
                    size="md"
                    fullWidth
                    onClick={() => setMode("login")}
                    className="h-11 sm:h-12 text-sm font-bold rounded-2xl !bg-emerald-600 hover:!bg-emerald-700 !shadow-emerald-600/25"
                  >
                    Return to Faculty Sign In
                  </Button>
                </div>
              </div>
            )}

            {/* ========================================================
                MODE 2 (C): ADMIN CREATION NOTICE
            ======================================================== */}
            {mode === "register" && role === "admin" && (
              <div className="space-y-4 py-4 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 ring-1 ring-amber-500/20">
                  <Shield className="h-7 w-7" />
                </div>
                <h3 className="text-base font-bold text-slate-800">
                  Administrator Access Notice
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed max-w-sm mx-auto">
                  Administrator accounts are strictly provisioned by institutional IT administrators. Public registration is not permitted for this role.
                </p>
                <div className="pt-2">
                  <Button
                    variant="primary"
                    size="md"
                    fullWidth
                    onClick={() => setMode("login")}
                    className="h-11 sm:h-12 text-sm font-bold rounded-2xl !bg-purple-600 hover:!bg-purple-700 !shadow-purple-600/25"
                  >
                    Switch to Admin Sign In
                  </Button>
                </div>
              </div>
            )}

            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-center gap-2 text-[11px] text-slate-400 font-medium">
              <Lock size={12} className="text-slate-400" />
              <span>256-Bit SSL Encrypted Session • Campus IT Verified</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
