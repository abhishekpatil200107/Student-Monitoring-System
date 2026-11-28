import React, { useState, useEffect, useRef } from "react";
import {
  Bell,
  Search,
  LogOut,
  Sparkles,
  Menu,
  CheckCircle2,
  AlertCircle,
  Clock,
  X,
  ExternalLink,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";

function Navbar({ portal = "admin" }) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const notifRef = useRef(null);

  const portalData = {
    admin: {
      subtitle: "Admin Command Center",
      badgeTitle: "Admin Command",
      searchPlaceholder: "Search students, faculty, records... (Press Enter)",
      defaultName: "Admin",
      role: "Administrator",
      avatarBg: "4f46e5",
      dotColor: "bg-indigo-600",
      pillClass: "bg-indigo-50/90 text-indigo-700 border-indigo-200",
      sparkleColor: "text-indigo-600",
      searchRoute: "/admin/students",
    },
    student: {
      subtitle: "Student Portal",
      badgeTitle: "Student Hub",
      searchPlaceholder: "Search courses, lectures, assignments...",
      defaultName: "Student",
      role: "Student",
      avatarBg: "2563eb",
      dotColor: "bg-blue-600",
      pillClass: "bg-blue-50/90 text-blue-700 border-blue-200",
      sparkleColor: "text-blue-600",
      searchRoute: "/student/attendance",
    },
    faculty: {
      subtitle: "Faculty Hub",
      badgeTitle: "Faculty Portal",
      searchPlaceholder: "Search students, subjects, attendance... (Press Enter)",
      defaultName: "Faculty",
      role: "Faculty Member",
      avatarBg: "059669",
      dotColor: "bg-emerald-600",
      pillClass: "bg-emerald-50/90 text-emerald-700 border-emerald-200",
      sparkleColor: "text-emerald-600",
      searchRoute: "/faculty/students",
    },
  };

  const data = portalData[portal] || portalData.admin;

  const displayName =
    user?.first_name ||
    user?.username ||
    data.defaultName;

  const displayRole =
    user?.role === "ADMIN"
      ? "Administrator"
      : user?.role === "FACULTY"
        ? "Faculty Member"
        : user?.role === "STUDENT"
          ? "Student"
          : data.role;

  // Handle outside click to close notification drawer
  useEffect(() => {
    function handleClickOutside(event) {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    if (logout) {
      logout();
    } else {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      localStorage.removeItem("user");
    }
    navigate("/login");
  };

  const handleSidebarToggle = () => {
    if (window.innerWidth <= 1024) {
      window.dispatchEvent(new Event("toggle-mobile-sidebar"));
    } else {
      window.dispatchEvent(new Event("toggle-sidebar"));
    }
  };

  const handleSearchSubmit = (e) => {
    if (e.key === "Enter" && searchQuery.trim()) {
      if (portal === "faculty") {
        navigate(`/faculty/students?q=${encodeURIComponent(searchQuery.trim())}`);
      } else if (portal === "admin") {
        navigate(`/admin/students?q=${encodeURIComponent(searchQuery.trim())}`);
      }
    }
  };

  const sampleNotifications = [
    {
      id: 1,
      title: "Attendance Warning Notice",
      desc: "3 students fell below 75% attendance benchmark in Computer Dept.",
      time: "10 mins ago",
      type: "alert",
      icon: AlertCircle,
      link: portal === "faculty" ? "/faculty/attendance-dashboard" : "/admin/attendance-dashboard",
    },
    {
      id: 2,
      title: "Daily Diary Logs Synced",
      desc: "14 new classroom diary entries verified today.",
      time: "1 hour ago",
      type: "success",
      icon: CheckCircle2,
      link: portal === "faculty" ? "/faculty/daily-diary" : "/admin/daily-diary",
    },
    {
      id: 3,
      title: "Classroom Session Archived",
      desc: "Database Systems live lecture report generated.",
      time: "3 hours ago",
      type: "info",
      icon: Clock,
      link: portal === "faculty" ? "/faculty/history" : "/admin/history",
    },
  ];

  return (
    <header className="app-topbar relative">
      {/* Left: Branding, Subtitle & Slidebar Option Button */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        {/* Universal Slidebar Toggle Option Button */}
        <button
          type="button"
          aria-label="Toggle navigation slidebar"
          title="Toggle slidebar menu"
          onClick={handleSidebarToggle}
          className="btn-icon btn-secondary text-slate-600 hover:text-slate-900 transition flex items-center justify-center cursor-pointer shadow-xs active:scale-95 shrink-0"
        >
          <Menu size={19} />
        </button>

        <div className="min-w-0">
          <h2 className="text-xs sm:text-base font-bold tracking-tight text-slate-800 sm:text-lg truncate max-w-[140px] xs:max-w-[210px] sm:max-w-none">
            Student Monitoring System
          </h2>
          <div className="flex items-center gap-1.5">
            <span className={`h-1.5 w-1.5 rounded-full ${data.dotColor} shrink-0`}></span>
            <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-slate-400 truncate">
              {data.subtitle}
            </p>
          </div>
        </div>
      </div>

      {/* Center: Search Field */}
      <div className="hidden lg:flex flex-1 max-w-md mx-6">
        <div className="nav-search-box w-full">
          <Search size={17} className="absolute left-3.5 text-slate-400 pointer-events-none" />
          <input
            type="text"
            placeholder={data.searchPlaceholder}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={handleSearchSubmit}
            className="w-full"
          />
          <span className="nav-shortcut-badge">⌘K</span>
        </div>
      </div>

      {/* Right: Actions, Notifications, User Profile & Logout */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Status / Portal Pill */}
        <div className={`hidden md:inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold border transition ${
          portal === "faculty"
            ? "bg-emerald-50 text-emerald-700 border-emerald-200/80"
            : portal === "student"
              ? "bg-blue-50 text-blue-700 border-blue-200/80"
              : "bg-indigo-50 text-indigo-700 border-indigo-200/80"
        }`}>
          <Sparkles size={13} className={
            portal === "faculty" ? "text-emerald-600" : portal === "student" ? "text-blue-600" : "text-indigo-600"
          } />
          <span>{data.badgeTitle}</span>
        </div>

        {/* Notifications Button with Dropdown Container */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setShowNotifications((prev) => !prev)}
            className={`h-9 w-9 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 relative transition flex items-center justify-center cursor-pointer shadow-2xs ${
              showNotifications ? "bg-slate-100 text-slate-900 border-slate-300" : ""
            }`}
            title="Notifications"
          >
            <Bell size={17} />
            <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" />
          </button>

          {/* Notifications Flyout */}
          {showNotifications && (
            <div className="absolute right-0 mt-2 w-[calc(100vw-2rem)] max-w-sm sm:w-96 rounded-2xl border border-slate-200/90 bg-white/95 backdrop-blur-xl p-4 shadow-2xl z-50 animate-fade-in">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-2 w-2 rounded-full bg-emerald-500"></span>
                  <h3 className="text-sm font-bold text-slate-800">Notifications</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowNotifications(false)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <X size={15} />
                </button>
              </div>

              <div className="mt-3 divide-y divide-slate-100 max-h-72 overflow-y-auto">
                {sampleNotifications.map((notif) => {
                  const Icon = notif.icon;
                  return (
                    <div
                      key={notif.id}
                      onClick={() => {
                        setShowNotifications(false);
                        navigate(notif.link);
                      }}
                      className="group flex items-start gap-3 py-3 hover:bg-slate-50/80 px-2 rounded-xl cursor-pointer transition"
                    >
                      <div className={`mt-0.5 rounded-lg p-2 shrink-0 ${
                        notif.type === "success"
                          ? "bg-emerald-50 text-emerald-600"
                          : notif.type === "alert"
                            ? "bg-amber-50 text-amber-600"
                            : "bg-blue-50 text-blue-600"
                      }`}>
                        <Icon size={16} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold text-slate-800 truncate group-hover:text-emerald-700">
                            {notif.title}
                          </p>
                          <span className="text-[10px] text-slate-400 shrink-0 ml-1">
                            {notif.time}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">
                          {notif.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-slate-100 pt-2.5 mt-2 flex justify-between items-center text-xs">
                <span className="text-slate-400 text-[11px]">3 new alerts</span>
                <button
                  type="button"
                  onClick={() => {
                    setShowNotifications(false);
                    if (portal === "faculty") navigate("/faculty/attendance");
                    else if (portal === "admin") navigate("/admin/reports");
                  }}
                  className="text-emerald-700 font-bold hover:underline inline-flex items-center gap-1 text-[11px]"
                >
                  View Activity <ExternalLink size={11} />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* User Card */}
        <div className="flex items-center gap-2.5 sm:gap-3 pl-1">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-600 text-white font-extrabold text-xs shadow-xs shrink-0 ring-2 ring-emerald-500/20">
            {displayName.substring(0, 2).toUpperCase()}
          </div>

          <div className="hidden md:block text-left">
            <h4 className="text-xs font-bold text-slate-900 leading-tight">
              {displayName}
            </h4>
            <p className="text-[11px] font-medium text-slate-500 leading-tight">
              {displayRole}
            </p>
          </div>
        </div>

        {/* Logout Button */}
        <button
          type="button"
          onClick={handleLogout}
          title="Logout"
          className="flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 font-bold text-xs transition cursor-pointer px-3 py-2 shadow-2xs shrink-0"
        >
          <LogOut size={14} className="text-slate-500" />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
}

export default Navbar;
