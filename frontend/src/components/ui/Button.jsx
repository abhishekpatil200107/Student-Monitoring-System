import React from "react";
import { Loader2 } from "lucide-react";

/**
 * Enterprise Attractive Button Component
 * Fully responsive across all mobile & desktop viewports with fluid icon scaling.
 */
function Button({
  children,
  type = "button",
  variant = "primary",
  size = "md",
  fullWidth = false,
  loading = false,
  disabled = false,
  icon: Icon = null,
  iconPosition = "left",
  className = "",
  onClick,
  ...props
}) {
  const variantStyles = {
    primary: "btn-primary",
    secondary: "btn-secondary",
    outline: "btn-outline",
    ghost: "btn-ghost",
    danger: "btn-danger",
    success: "btn-success",
    glow: "btn-glow",
  };

  const sizeStyles = {
    xs: "btn-xs",
    sm: "btn-sm",
    md: "btn-md",
    lg: "btn-lg",
  };

  const appliedVariant = variantStyles[variant] || variantStyles.primary;
  const appliedSize = sizeStyles[size] || sizeStyles.md;
  const widthClass = fullWidth ? "w-full" : "";

  const iconClasses =
    size === "xs" || size === "sm"
      ? "h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0"
      : "h-4 w-4 sm:h-4.5 sm:w-4.5 shrink-0";

  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      className={`btn ${appliedVariant} ${appliedSize} ${widthClass} ${className}`.trim()}
      {...props}
    >
      {loading ? (
        <>
          <Loader2 className={`animate-spin ${iconClasses}`} />
          <span>{typeof children === "string" ? "Processing..." : children}</span>
        </>
      ) : (
        <>
          {Icon && iconPosition === "left" && (
            <Icon className={iconClasses} />
          )}
          <span>{children}</span>
          {Icon && iconPosition === "right" && (
            <Icon className={iconClasses} />
          )}
        </>
      )}
    </button>
  );
}

export default Button;
