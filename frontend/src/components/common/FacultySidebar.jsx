import React, { useState, useEffect } from "react";
import {
  LayoutDashboard,
  Users,
  UserCheck,
  ClipboardCheck,
  CalendarCheck,
  MonitorPlay,
  History,
  BarChart3,
  BookOpenCheck,
  BookOpen,
  FileText,
  UserCircle,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Briefcase,
  Paperclip,
  X,
} from "lucide-react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";

const facultyNavigationGroups = [
  {
    category: "Main Navigation",
    items: [
      {
        title: "Dashboard",
        icon: LayoutDashboard,
        path: "/faculty",
        exact: true,
      },
      {
        title: "Live Classroom",
        icon: MonitorPlay,
        path: "/faculty/classroom",
        badge: "Live",
        badgeColor: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
      },
      {
        title: "Attendance Analytics",
        icon: CalendarCheck,
        path: "/faculty/attendance-dashboard",
      },
    ],
  },
  {
    category: "Academic & Students",
    items: [
      {
        title: "Attendance",
        icon: ClipboardCheck,
        path: "/faculty/attendance",
      },
      {
        title: "Student Directory",
        icon: Users,
        path: "/faculty/students",
      },
      {
        title: "Daily Diary",
        icon: BookOpenCheck,
        path: "/faculty/daily-diary",
      },
      {
        title: "Lecture History",
        icon: History,
        path: "/faculty/lecture-history",
      },
      {
        title: "Task History",
        icon: Paperclip,
        path: "/faculty/task-history",
      },
      {
        title: "My Subjects",
        icon: BookOpen,
        path: "/faculty/subjects",
      },
    ],
  },
  {
    category: "Insights & Account",
    items: [
      {
        title: "Performance",
        icon: BarChart3,
        path: "/faculty/performance",
      },
      {
        title: "Academic Reports",
        icon: FileText,
        path: "/faculty/reports",
      },
      {
        title: "Faculty Profile",
        icon: UserCircle,
        path: "/faculty/profile",
      },
    ],
  },
];

function FacultySidebar() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(() => {
    return localStorage.getItem("faculty_sidebar_collapsed") === "true";
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem("faculty_sidebar_collapsed", String(next));
      return next;
    });
  };

  useEffect(() => {
    const handleMobileToggle = () => setMobileOpen((open) => !open);
    const handleClose = () => setMobileOpen(false);
    const handleDesktopToggle = () => toggleCollapse();

    window.addEventListener("toggle-mobile-sidebar", handleMobileToggle);
    window.addEventListener("close-mobile-sidebar", handleClose);
    window.addEventListener("toggle-sidebar", handleDesktopToggle);

    return () => {
      window.removeEventListener("toggle-mobile-sidebar", handleMobileToggle);
      window.removeEventListener("close-mobile-sidebar", handleClose);
      window.removeEventListener("toggle-sidebar", handleDesktopToggle);
    };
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

  const displayName = user?.first_name || user?.username || "Faculty";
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
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-emerald-600 via-teal-600 to-indigo-600 text-white font-black text-base shadow-md ring-1 ring-white/20">
                  SM
                </div>

                <div className="min-w-0 transition-opacity duration-200">
                  <h1 className="truncate text-sm font-bold tracking-tight text-white leading-tight">
                    Student Monitor
                  </h1>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400"></span>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 leading-none">
                      Faculty Command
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
                className="group relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-emerald-600 via-teal-600 to-indigo-600 text-white font-black text-base shadow-md ring-1 ring-white/20 hover:scale-105 active:scale-95 transition cursor-pointer"
              >
                <span className="group-hover:hidden">SM</span>
                <ChevronRight size={18} className="hidden group-hover:block text-white" />
              </button>
            </div>
          )}
        </div>

        {/* Slidebar Navigation Menu */}
        <nav className="slidebar-scroll flex-1 overflow-y-auto px-2.5 py-4 space-y-4">
          {facultyNavigationGroups.map((group, groupIdx) => (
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
                          "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                        }`}
                      >
                        {menu.badge}
                      </span>
                    )}

                    {/* Tooltip in collapsed mode */}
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

        {/* Footer Actions & Profile */}
        <div className="border-t border-white/10 p-3 space-y-2">
          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold text-rose-300/80 hover:bg-rose-500/10 hover:text-rose-200 transition cursor-pointer ${
              !isExpanded ? "justify-center px-2" : ""
            }`}
          >
            <LogOut size={16} />
            {isExpanded && <span>Sign out</span>}
          </button>

          <div
            className={`slidebar-footer ${
              !isExpanded ? "justify-center p-2" : "justify-between"
            }`}
          >
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="relative shrink-0">
                <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-emerald-600 text-white font-extrabold text-xs shadow-xs ring-2 ring-emerald-500/40">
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
                    Faculty Member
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

export default FacultySidebar;
