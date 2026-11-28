import React, { useEffect, useState } from "react";
import {
  LayoutDashboard,
  User,
  ClipboardCheck,
  MonitorPlay,
  History,
  BookOpenCheck,
  ClipboardList,
  BarChart3,
  Code2,
  Bell,
  Settings,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  X,
} from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";

const studentGroups = [
  {
    category: "Main",
    items: [
      {
        title: "Dashboard",
        icon: LayoutDashboard,
        path: "/student",
        exact: true,
      },
      {
        title: "Live Classroom",
        icon: MonitorPlay,
        path: "/student/classroom",
        badge: "Live",
        badgeColor: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
      },
      {
        title: "My Attendance",
        icon: ClipboardCheck,
        path: "/student/attendance",
      },
    ],
  },
  {
    category: "Academics",
    items: [
      {
        title: "Daily Diary",
        icon: BookOpenCheck,
        path: "/student/daily-diary",
      },
      {
        title: "Assignments",
        icon: ClipboardList,
        path: "/student/assignments",
      },
      {
        title: "Lecture History",
        icon: History,
        path: "/student/history",
      },
      {
        title: "Coding Practice",
        icon: Code2,
        path: "/student/coding",
      },
    ],
  },
  {
    category: "Analytics & Profile",
    items: [
      {
        title: "My Performance",
        icon: BarChart3,
        path: "/student/performance",
      },
      {
        title: "My Reports",
        icon: BarChart3,
        path: "/student/reports",
      },
      {
        title: "My Profile",
        icon: User,
        path: "/student/profile",
      },
      {
        title: "Notifications",
        icon: Bell,
        path: "/student/notifications",
      },
      {
        title: "Settings",
        icon: Settings,
        path: "/student/settings",
      },
    ],
  },
];

function StudentSidebar() {
  const [collapsed, setCollapsed] = useState(() => {
    return localStorage.getItem("student_sidebar_collapsed") === "true";
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useAuth();
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem("student_sidebar_collapsed", String(next));
      return next;
    });
  };

  useEffect(() => {
    const handleToggle = () => setMobileOpen((open) => !open);
    const handleClose = () => setMobileOpen(false);
    const handleDesktopToggle = () => toggleCollapse();

    window.addEventListener("toggle-mobile-sidebar", handleToggle);
    window.addEventListener("close-mobile-sidebar", handleClose);
    window.addEventListener("toggle-sidebar", handleDesktopToggle);

    return () => {
      window.removeEventListener("toggle-mobile-sidebar", handleToggle);
      window.removeEventListener("close-mobile-sidebar", handleClose);
      window.removeEventListener("toggle-sidebar", handleDesktopToggle);
    };
  }, []);

  const displayName = user?.first_name || user?.username || "Student";
  const isExpanded = mobileOpen || !collapsed;

  return (
    <>
      <button
        type="button"
        aria-label="Close navigation"
        onClick={() => setMobileOpen(false)}
        className={`mobile-sidebar-backdrop ${mobileOpen ? "is-visible" : ""}`}
      />
      <aside
        className={`app-sidebar ${
          collapsed ? "is-collapsed" : "is-expanded"
        } ${mobileOpen ? "mobile-open" : ""}`}
      >
        {/* Brand Header */}
        <div className="h-16 lg:h-[4.25rem] flex items-center justify-between border-b border-white/10 px-3.5 shrink-0">
          {isExpanded ? (
            <>
              <div className="flex items-center gap-3 overflow-hidden min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-500 text-white font-black text-base shadow-md ring-1 ring-white/20">
                  SM
                </div>

                <div className="min-w-0 transition-opacity duration-200">
                  <h1 className="truncate text-sm font-bold tracking-tight text-white leading-tight">
                    Student Monitor
                  </h1>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-blue-400"></span>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 leading-none">
                      Student Portal
                    </p>
                  </div>
                </div>
              </div>

              {/* Desktop Slidebar Collapse Toggle Button */}
              <button
                type="button"
                onClick={toggleCollapse}
                title="Collapse Sidebar"
                className="hidden lg:flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white transition cursor-pointer"
              >
                <ChevronLeft size={16} />
              </button>

              {/* Mobile Close Button */}
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                title="Close Menu"
                className="flex lg:hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white transition cursor-pointer"
              >
                <X size={17} />
              </button>
            </>
          ) : (
            <div className="flex w-full items-center justify-center">
              <button
                type="button"
                onClick={toggleCollapse}
                title="Expand Sidebar"
                className="group relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-500 text-white font-black text-base shadow-md ring-1 ring-white/20 hover:scale-105 active:scale-95 transition cursor-pointer"
              >
                <span className="group-hover:hidden">SM</span>
                <ChevronRight size={18} className="hidden group-hover:block text-white" />
              </button>
            </div>
          )}
        </div>

        {/* Slidebar Navigation Menu */}
        <nav className="slidebar-scroll flex-1 overflow-y-auto px-2.5 py-4 space-y-4">
          {studentGroups.map((group, groupIdx) => (
            <div key={groupIdx} className="space-y-1">
              {isExpanded && (
                <div className="nav-category">
                  <span>{group.category}</span>
                </div>
              )}

              {group.items.map((menu) => {
                const Icon = menu.icon;

                return (
                  <NavLink
                    key={menu.path}
                    to={menu.path}
                    end={menu.exact}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `slidebar-item ${isActive ? "active" : ""} ${
                        !isExpanded ? "!justify-center !px-0" : ""
                      }`
                    }
                  >
                    <div className="icon-wrapper">
                      <Icon size={19} />
                    </div>

                    {isExpanded && (
                      <span className="truncate flex-1">{menu.title}</span>
                    )}

                    {isExpanded && menu.badge && (
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md border ${
                          menu.badgeColor ||
                          "bg-indigo-500/20 text-indigo-300 border-indigo-500/30"
                        }`}
                      >
                        {menu.badge}
                      </span>
                    )}

                    {/* Tooltip on collapsed mode */}
                    {!isExpanded && (
                      <div className="slidebar-tooltip">
                        {menu.title}
                      </div>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Footer Profile Mini-Card */}
        <div className="border-t border-white/10 p-3">
          <div
            className={`slidebar-footer ${
              !isExpanded ? "justify-center p-2" : "justify-between"
            }`}
          >
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="relative shrink-0">
                <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-blue-600 text-white font-extrabold text-xs shadow-xs ring-2 ring-blue-500/40">
                  {displayName.substring(0, 2).toUpperCase()}
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-slate-900" />
              </div>

              {isExpanded && (
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-white">
                    {displayName}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Student
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

export default StudentSidebar;
