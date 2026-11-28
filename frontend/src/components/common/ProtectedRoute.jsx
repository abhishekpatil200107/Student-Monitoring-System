import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";

/**
 * Role-based Protected Route Guard
 * Enforces that:
 * 1. Unauthenticated users are redirected to /login
 * 2. Authenticated users can ONLY access routes matching their role
 *    - Students can ONLY access /student
 *    - Faculty can ONLY access /faculty
 *    - Admins can ONLY access /admin
 */
function ProtectedRoute({ allowedRoles = [] }) {
  const { user, token, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-indigo-600 border-t-transparent" />
          <p className="text-xs font-semibold text-slate-500">Verifying session...</p>
        </div>
      </div>
    );
  }

  // Not logged in -> send to login
  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  const userRole = (user.role || "").toUpperCase();
  const normalizedAllowed = allowedRoles.map((r) => r.toUpperCase());

  // Role mismatch -> redirect user to their assigned portal
  if (normalizedAllowed.length > 0 && !normalizedAllowed.includes(userRole)) {
    if (userRole === "STUDENT") {
      return <Navigate to="/student" replace />;
    }
    if (userRole === "FACULTY") {
      return <Navigate to="/faculty" replace />;
    }
    if (userRole === "ADMIN") {
      return <Navigate to="/admin" replace />;
    }
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;

