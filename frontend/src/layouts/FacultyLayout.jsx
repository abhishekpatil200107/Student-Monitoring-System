import React from "react";
import FacultySidebar from "../components/common/FacultySidebar";
import Navbar from "../components/common/Navbar";
import { Outlet } from "react-router-dom";

function FacultyLayout() {
  return (
    <div className="app-shell">
      <FacultySidebar />

      <div className="app-main-container">
        <Navbar portal="faculty" />

        <main className="app-content-area">
          <div className="w-full space-y-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

export default FacultyLayout;
