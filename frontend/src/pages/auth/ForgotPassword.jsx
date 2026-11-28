import React, { useState } from "react";
import {
  KeyRound,
  User,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  Briefcase,
  Shield,
  Check,
} from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";

import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";
import { resetPassword } from "../../services/authService";

function ForgotPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const defaultRole = searchParams.get("role") || "student";
  const [role, setRole] = useState(defaultRole);
  const [identifier, setIdentifier] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState({});

  const roleOptions = [
    {
      key: "student",
      label: "Student",
      icon: GraduationCap,
      activeBg: "bg-white text-indigo-700 shadow-xs ring-1 ring-slate-200 font-bold",
      theme: "indigo",
    },
    {
      key: "faculty",
      label: "Faculty",
      icon: Briefcase,
      activeBg: "bg-white text-emerald-700 shadow-xs ring-1 ring-slate-200 font-bold",
      theme: "emerald",
    },
    {
      key: "admin",
      label: "Admin",
      icon: Shield,
      activeBg: "bg-white text-purple-700 shadow-xs ring-1 ring-slate-200 font-bold",
      theme: "purple",
    },
  ];

  const currentRole = roleOptions.find((r) => r.key === role) || roleOptions[0];

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};

    if (!identifier.trim()) {
      newErrors.identifier = "Please enter your username or registered email.";
    }
    if (!newPassword.trim()) {
      newErrors.newPassword = "New password is required.";
    } else if (newPassword.length < 6) {
      newErrors.newPassword = "Password must be at least 6 characters.";
    }
    if (newPassword !== confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match.";
    }

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    try {
      setLoading(true);
      await resetPassword({
        identifier: identifier.trim(),
        role: role.toUpperCase(),
        password: newPassword,
      });

      setSubmitted(true);
      toast.success("Password updated successfully!");
    } catch (err) {
      console.error("Password reset error:", err);
      const msg =
        err.response?.data?.message ||
        "Failed to reset password. Please verify your details.";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-slate-50 via-slate-100/90 to-indigo-50/50 flex flex-col items-center justify-start sm:justify-center px-4 py-8 sm:py-12 overflow-x-hidden">
      {/* Ambient background decoration */}
      <div className="pointer-events-none absolute -top-40 -right-40 h-80 sm:h-96 w-80 sm:w-96 rounded-full bg-indigo-200/40 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -left-40 h-80 sm:h-96 w-80 sm:w-96 rounded-full bg-blue-200/40 blur-3xl" />

      {/* Brand Header — Fully visible */}
      <div className="relative z-10 w-full max-w-md text-center mb-6">
        <div className="inline-flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-600 via-blue-600 to-indigo-700 text-white shadow-lg ring-4 ring-white/80">
          <GraduationCap className="h-6 w-6 sm:h-7 sm:w-7" />
        </div>
        <h1 className="mt-3 text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900">
          Reset Password
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-slate-500 font-medium">
          Secure self-service password recovery for your account
        </p>
      </div>

      {/* Main Card */}
      <div className="relative z-10 w-full max-w-md rounded-3xl border border-slate-200/90 bg-white/95 p-5 sm:p-7 md:p-8 shadow-xl backdrop-blur-xl">
        {/* Back Link */}
        <button
          type="button"
          onClick={() => navigate(`/login?role=${role}`)}
          className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 transition cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" />
          <span>Back to Sign In</span>
        </button>

        {/* Ultra-Compact Role Switcher */}
        <div className="mb-4 max-w-xs mx-auto">
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100/90 p-0.5 border border-slate-200/60">
            {roleOptions.map((opt) => {
              const Icon = opt.icon;
              const isSelected = role === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setRole(opt.key)}
                  className={`flex items-center justify-center gap-1 rounded-md py-1 px-1.5 text-[11px] transition cursor-pointer ${
                    isSelected
                      ? "bg-white text-indigo-700 shadow-2xs font-bold ring-1 ring-slate-200/80"
                      : "text-slate-500 hover:text-slate-800 font-medium"
                  }`}
                >
                  <Icon className="h-3 w-3 shrink-0" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {submitted ? (
          <div className="space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5 sm:p-6 text-center animate-fade-in">
            <div className="mx-auto flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 shadow-xs">
              <CheckCircle2 className="h-6 w-6 sm:h-7 sm:w-7" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-emerald-900">
                Password Reset Successfully!
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-emerald-700 leading-relaxed">
                Your new password has been updated. You can now sign into your{" "}
                <strong>{role.toUpperCase()}</strong> portal.
              </p>
            </div>

            <Button
              variant="primary"
              size="md"
              fullWidth
              onClick={() => navigate(`/login?role=${role}`)}
              className="h-11 sm:h-12 text-xs sm:text-sm font-bold rounded-2xl !bg-emerald-600 hover:!bg-emerald-700"
            >
              Sign In Now
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Username or Email"
              name="identifier"
              type="text"
              placeholder={`Enter your ${role} username or email`}
              value={identifier}
              onChange={(e) => {
                setIdentifier(e.target.value);
                if (errors.identifier) setErrors((p) => ({ ...p, identifier: "" }));
              }}
              error={errors.identifier}
              icon={User}
              roleColor={currentRole.theme}
              required
            />

            <Input
              label="New Password"
              name="newPassword"
              type={showPassword ? "text" : "password"}
              placeholder="At least 6 characters"
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                if (errors.newPassword) setErrors((p) => ({ ...p, newPassword: "" }));
              }}
              error={errors.newPassword}
              icon={Lock}
              roleColor={currentRole.theme}
              required
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 active:bg-slate-200 transition cursor-pointer"
                  title={showPassword ? "Hide password" : "Show password"}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
                  ) : (
                    <Eye className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
                  )}
                </button>
              }
            />

            <Input
              label="Confirm New Password"
              name="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              placeholder="Re-enter your new password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (errors.confirmPassword) setErrors((p) => ({ ...p, confirmPassword: "" }));
              }}
              error={errors.confirmPassword}
              icon={Lock}
              roleColor={currentRole.theme}
              required
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((p) => !p)}
                  className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 active:bg-slate-200 transition cursor-pointer"
                  title={showConfirmPassword ? "Hide password" : "Show password"}
                  aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
                  ) : (
                    <Eye className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
                  )}
                </button>
              }
            />

            {/* Password Requirement / Match Checklist */}
            {newPassword && (
              <div className="flex flex-wrap items-center gap-3 px-1 text-[11px] font-semibold text-slate-500">
                <span
                  className={`inline-flex items-center gap-1 ${
                    newPassword.length >= 6 ? "text-emerald-600" : "text-slate-400"
                  }`}
                >
                  <Check size={12} className={newPassword.length >= 6 ? "stroke-[3]" : "opacity-40"} />
                  6+ characters
                </span>
                <span
                  className={`inline-flex items-center gap-1 ${
                    confirmPassword && newPassword === confirmPassword
                      ? "text-emerald-600"
                      : "text-slate-400"
                  }`}
                >
                  <Check
                    size={12}
                    className={
                      confirmPassword && newPassword === confirmPassword
                        ? "stroke-[3]"
                        : "opacity-40"
                    }
                  />
                  Passwords match
                </span>
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              loading={loading}
              icon={ArrowRight}
              iconPosition="right"
              className="mt-2 h-11 sm:h-12 text-xs sm:text-sm font-bold rounded-2xl"
            >
              Update Password
            </Button>
          </form>
        )}
      </div>

      <p className="mt-5 sm:mt-6 text-center text-[11px] sm:text-xs text-slate-400">
        Protected by enterprise encryption • Student Monitoring System v1.0
      </p>
    </div>
  );
}

export default ForgotPassword;
