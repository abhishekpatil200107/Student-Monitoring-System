import React from "react";
import Sidebar from "../components/common/Sidebar";
import Navbar from "../components/common/Navbar";
import { Outlet } from "react-router-dom";

function AdminLayout() {
  return (
    <div className="app-shell">
      <Sidebar />

      <div className="app-main-container">
        <Navbar portal="admin" />

        <main className="app-content-area">
          <div className="w-full space-y-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
