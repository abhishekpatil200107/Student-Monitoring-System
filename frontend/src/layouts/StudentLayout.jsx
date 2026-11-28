import React from "react";
import StudentSidebar from "../components/common/StudentSidebar";
import Navbar from "../components/common/Navbar";
import { Outlet } from "react-router-dom";

function StudentLayout() {
  return (
    <div className="app-shell">
      <StudentSidebar />

      <div className="app-main-container">
        <Navbar portal="student" />

        <main className="app-content-area">
          <div className="w-full space-y-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

export default StudentLayout;
