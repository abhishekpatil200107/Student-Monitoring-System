import React from "react";
import Login from "../auth/Login";

/**
 * Unified Student Registration Page
 * Re-uses the unified role-based Auth component in registration mode.
 */
function StudentRegister() {
  return <Login initialMode="register" />;
}

export default StudentRegister;
