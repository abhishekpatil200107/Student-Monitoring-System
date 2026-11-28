import React from "react";
import { AlertCircle } from "lucide-react";

/**
 * Enterprise Form Input Field Component
 * Premium tactile design with responsive sizing (44px on mobile, 48px on sm/desktop),
 * guaranteed left & right padding clearance for icons, and clear error states.
 */
function Input({
  label,
  name,
  type = "text",
  placeholder,
  value,
  onChange,
  error,
  helperText,
  required = false,
  disabled = false,
  icon: Icon = null,
  rightElement = null,
  className = "",
  inputClassName = "",
  roleColor = "indigo", // "indigo" | "emerald" | "purple"
  style,
  ...props
}) {
  const hasLeftIcon = Boolean(Icon);
  const hasRightElement = Boolean(rightElement);

  const focusRingClasses = {
    indigo: "focus:border-indigo-600 focus:ring-indigo-500/15 group-focus-within:text-indigo-600",
    emerald: "focus:border-emerald-600 focus:ring-emerald-500/15 group-focus-within:text-emerald-600",
    purple: "focus:border-purple-600 focus:ring-purple-500/15 group-focus-within:text-purple-600",
  }[roleColor] || "focus:border-indigo-600 focus:ring-indigo-500/15 group-focus-within:text-indigo-600";

  return (
    <div className={`field-wrapper w-full ${className}`}>
      {label && (
        <label
          htmlFor={name}
          className="mb-1.5 flex items-center justify-between text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-600"
        >
          <span>{label}</span>
          {required && (
            <span className="text-rose-500 font-bold ml-1 text-xs">*</span>
          )}
        </label>
      )}

      <div className="relative w-full group">
        {Icon && (
          <div
            className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center justify-center text-slate-400 transition-colors z-10 ${focusRingClasses}`}
          >
            <Icon className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
          </div>
        )}

        <input
          id={name}
          name={name}
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          disabled={disabled}
          required={required}
          style={{
            paddingLeft: hasLeftIcon ? "2.75rem" : "1rem",
            paddingRight: hasRightElement ? "2.75rem" : "1rem",
            ...style,
          }}
          className={`h-11 sm:h-12 w-full rounded-2xl border text-xs sm:text-sm text-slate-800 placeholder-slate-400 transition-all focus:outline-none focus:ring-4 disabled:opacity-50 disabled:cursor-not-allowed shadow-2xs ${
            error
              ? "border-rose-300 bg-rose-50/40 focus:border-rose-500 focus:bg-white focus:ring-rose-500/15 text-rose-900"
              : `border-slate-200/90 bg-slate-50/70 hover:bg-slate-50 focus:bg-white ${focusRingClasses}`
          } ${inputClassName}`}
          {...props}
        />

        {rightElement && (
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center justify-center z-10">
            {rightElement}
          </div>
        )}
      </div>

      {error && (
        <div className="mt-1.5 flex items-center gap-1.5 text-[11px] sm:text-xs text-rose-600 font-medium animate-fade-in">
          <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-500" />
          <span>{error}</span>
        </div>
      )}

      {!error && helperText && (
        <div className="mt-1.5 text-[11px] sm:text-xs text-slate-500">
          <span>{helperText}</span>
        </div>
      )}
    </div>
  );
}

export default Input;
