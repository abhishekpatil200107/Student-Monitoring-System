import { Navigate, Route, Routes } from "react-router-dom";
import ErrorBoundary from "./components/common/ErrorBoundary";

// Auth & Protection
import Login from "./pages/auth/Login";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ProtectedRoute from "./components/common/ProtectedRoute";

// Admin
import AdminLayout from "./layouts/AdminLayout";
import Dashboard from "./pages/admin/Dashboard";
import Students from "./pages/admin/Students";
import Faculty from "./pages/admin/Faculty";
import Attendance from "./pages/admin/Attendance";
import AttendanceDashboard from "./pages/admin/AttendanceDashboard";
import Subjects from "./pages/admin/Subjects";
import AcademicStructure from "./pages/admin/AcademicStructure";
import Reports from "./pages/admin/Reports";
import Settings from "./pages/admin/Settings";
import LiveClassroom from "./pages/admin/LiveClassroom";
import LectureHistory from "./pages/admin/LectureHistory";
import PerformanceDashboard from "./pages/admin/PerformanceDashboard";
import AttendancePermission from "./components/attendance/AttendancePermission";
import StudentReport from "./pages/admin/StudentReport";
import ReportsDashboard from "./pages/admin/ReportsDashboard";
import DailyDiary from "./pages/admin/DailyDiary";
import Coding from "./pages/admin/Coding";

// Student
import StudentLayout from "./layouts/StudentLayout";
import StudentDashboard from "./pages/student/Dashboard";
import StudentProfile from "./pages/student/Profile";
import StudentAttendance from "./pages/student/Attendance";
import StudentRegister from "./pages/student/StudentRegister";
import CRAttendance from "./pages/student/CRAttendance";
import StudentDiary from "./pages/student/Diary";
import StudentClassroom from "./pages/student/Classroom";
import StudentCodingProfile from "./pages/student/CodingProfile";
import StudentReports from "./pages/student/Reports";
import StudentPerformance from "./pages/student/Performance";
import StudentOnboarding from "./pages/student/StudentOnboarding";

// Faculty
import FacultyLayout from "./layouts/FacultyLayout";
import FacultyDashboard from "./pages/faculty/Dashboard";
import PendingStudents from "./pages/faculty/PendingStudents";
import FacultyStudents from "./pages/faculty/Students";
import FacultyAttendance from "./pages/faculty/Attendance";
import FacultySubjects from "./pages/faculty/Subjects";
import FacultyReports from "./pages/faculty/Reports";
import FacultyProfile from "./pages/faculty/Profile";
import FacultyPerformance from "./pages/faculty/Performance";
import FacultyOnboarding from "./pages/faculty/FacultyOnboarding";

function App() {
  return (
    <ErrorBoundary>
      <Routes>

      {/* ========================================================
          Public Routes (No Authentication Required)
      ======================================================== */}

      <Route
        path="/login"
        element={<Login />}
      />

      <Route
        path="/forgot-password"
        element={<ForgotPassword />}
      />

      <Route
        path="/student/register"
        element={<StudentRegister />}
      />

      <Route
        path="/faculty/verify-email"
        element={<FacultyOnboarding />}
      />

      <Route
        path="/student/verify-email"
        element={<StudentOnboarding />}
      />

      <Route
        path="/cr-attendance/:token"
        element={<CRAttendance />}
      />


      {/* ========================================================
          Admin Portal (Only ADMIN Role Allowed)
      ======================================================== */}

      <Route element={<ProtectedRoute allowedRoles={["ADMIN"]} />}>
        <Route
          path="/admin"
          element={<AdminLayout />}
        >
          <Route
            index
            element={<Dashboard />}
          />

          <Route
            path="students"
            element={<Students />}
          />

          <Route
            path="student-report/:id"
            element={<StudentReport />}
          />

          <Route
            path="faculty"
            element={<Faculty />}
          />

          <Route
            path="attendance"
            element={<Attendance />}
          />

          <Route
            path="attendance-permissions"
            element={<Attendance defaultTab="permissions" />}
          />

          <Route
            path="subjects"
            element={<Subjects />}
          />

          <Route
            path="academic-structure"
            element={<AcademicStructure />}
          />

          <Route
            path="reports"
            element={<Reports />}
          />

          <Route
            path="settings"
            element={<Settings />}
          />

          <Route
            path="classroom"
            element={<LiveClassroom />}
          />

          <Route
            path="history"
            element={<LectureHistory />}
          />

          <Route
            path="lecture-history"
            element={<LectureHistory defaultTab="lectures" />}
          />

          <Route
            path="task-history"
            element={<LectureHistory defaultTab="tasks" />}
          />

          <Route
            path="performance"
            element={<StudentPerformance />}
          />

          <Route
            path="attendance-dashboard"
            element={<AttendanceDashboard />}
          />

          <Route
            path="reports-dashboard"
            element={<ReportsDashboard />}
          />

          <Route
            path="daily-diary"
            element={<DailyDiary />}
          />

          <Route
            path="coding"
            element={<Coding />}
          />
        </Route>
      </Route>


      {/* ========================================================
          Student Portal (Only STUDENT Role Allowed)
      ======================================================== */}

      <Route element={<ProtectedRoute allowedRoles={["STUDENT"]} />}>
        <Route
          path="/student"
          element={<StudentLayout />}
        >
          <Route
            index
            element={<StudentDashboard />}
          />

          <Route
            path="profile"
            element={<StudentProfile />}
          />

          <Route
            path="attendance"
            element={<StudentAttendance />}
          />

          <Route
            path="classroom"
            element={<StudentClassroom />}
          />

          <Route
            path="daily-diary"
            element={<StudentDiary />}
          />

          <Route
            path="diary"
            element={<StudentDiary />}
          />

          <Route
            path="coding"
            element={<StudentCodingProfile />}
          />

          <Route
            path="coding-profile"
            element={<StudentCodingProfile />}
          />

          <Route
            path="assignments"
            element={<StudentDiary />}
          />

          <Route
            path="history"
            element={<LectureHistory />}
          />

          <Route
            path="lecture-history"
            element={<LectureHistory defaultTab="lectures" />}
          />

          <Route
            path="task-history"
            element={<LectureHistory defaultTab="tasks" />}
          />

          <Route
            path="performance"
            element={<StudentPerformance />}
          />

          <Route
            path="reports"
            element={<StudentReports />}
          />
        </Route>
      </Route>


      {/* ========================================================
          Faculty Portal (Only FACULTY Role Allowed)
      ======================================================== */}

      <Route element={<ProtectedRoute allowedRoles={["FACULTY"]} />}>
        <Route
          path="/faculty"
          element={<FacultyLayout />}
        >
          <Route
            index
            element={<FacultyDashboard />}
          />

          <Route
            path="classroom"
            element={<LiveClassroom />}
          />

          <Route
            path="attendance"
            element={<FacultyAttendance />}
          />

          <Route
            path="attendance-dashboard"
            element={<FacultyAttendance defaultTab="analysis" />}
          />

          <Route
            path="pending-students"
            element={<Navigate to="/faculty/students" replace />}
          />

          <Route
            path="students"
            element={<FacultyStudents />}
          />

          <Route
            path="student-report/:id"
            element={<StudentReport />}
          />

          <Route
            path="daily-diary"
            element={<DailyDiary />}
          />

          <Route
            path="history"
            element={<LectureHistory />}
          />

          <Route
            path="lecture-history"
            element={<LectureHistory defaultTab="lectures" />}
          />

          <Route
            path="task-history"
            element={<LectureHistory defaultTab="tasks" />}
          />

          <Route
            path="subjects"
            element={<FacultySubjects />}
          />

          <Route
            path="performance"
            element={<FacultyPerformance />}
          />

          <Route
            path="reports"
            element={<FacultyReports />}
          />

          <Route
            path="profile"
            element={<FacultyProfile />}
          />
        </Route>
      </Route>


      {/* ========================================================
          Catch-All Unknown Routes
      ======================================================== */}

      <Route
        path="*"
        element={<Navigate to="/login" replace />}
      />

    </Routes>
    </ErrorBoundary>
  );
}

export default App;
