import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { Splash } from "./components/Splash";
import { ConfirmHost } from "./components/ui/Confirm";
import { ToastProvider } from "./components/ui/Toast";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { roleHome } from "./lib/nav";
import { AdminAnnouncementsPage } from "./pages/admin/AdminAnnouncementsPage";
import { AdminAssignmentsPage } from "./pages/admin/AdminAssignmentsPage";
import { AdminAssistantPage } from "./pages/admin/AdminAssistantPage";
import { AdminAttendancePage } from "./pages/admin/AdminAttendancePage";
import { AdminClassesPage } from "./pages/admin/AdminClassesPage";
import { AdminDashboard } from "./pages/admin/AdminDashboard";
import { AdminGradesPage } from "./pages/admin/AdminGradesPage";
import { AdminLivePage } from "./pages/admin/AdminLivePage";
import { AdminSettingsPage } from "./pages/admin/AdminSettingsPage";
import { AdminSmsPage } from "./pages/admin/AdminSmsPage";
import { AdminStudentsPage } from "./pages/admin/AdminStudentsPage";
import { AdminSubjectsPage } from "./pages/admin/AdminSubjectsPage";
import { AdminTeachersPage } from "./pages/admin/AdminTeachersPage";
import { AdminTuitionPage } from "./pages/admin/AdminTuitionPage";
import { LiveRoomPage } from "./pages/LiveRoomPage";
import { LoginPage } from "./pages/LoginPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { ParentAttendancePage } from "./pages/parent/ParentAttendancePage";
import { ParentDashboard } from "./pages/parent/ParentDashboard";
import { ParentGradesPage } from "./pages/parent/ParentGradesPage";
import { ParentMessagesPage } from "./pages/parent/ParentMessagesPage";
import { ParentTuitionPage } from "./pages/parent/ParentTuitionPage";
import { StudentAssignmentsPage } from "./pages/student/StudentAssignmentsPage";
import { StudentAssistantPage } from "./pages/student/StudentAssistantPage";
import { StudentDashboard } from "./pages/student/StudentDashboard";
import { StudentGradesPage } from "./pages/student/StudentGradesPage";
import { StudentLivePage } from "./pages/student/StudentLivePage";
import { StudentResourcesPage } from "./pages/student/StudentResourcesPage";
import { StudentSchedulePage } from "./pages/student/StudentSchedulePage";
import { TeacherAssignmentsPage } from "./pages/teacher/TeacherAssignmentsPage";
import { TeacherAttendancePage } from "./pages/teacher/TeacherAttendancePage";
import { TeacherClassesPage } from "./pages/teacher/TeacherClassesPage";
import { TeacherDashboard } from "./pages/teacher/TeacherDashboard";
import { TeacherGradesPage } from "./pages/teacher/TeacherGradesPage";
import { TeacherLivePage } from "./pages/teacher/TeacherLivePage";
import { TeacherMessagesPage } from "./pages/teacher/TeacherMessagesPage";

function ProtectedLayout() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <Splash message="در حال بررسی نشست کاربر…" />;
  if (!user) return <Navigate to="/login" replace />;

  const expected = roleHome[user.role];
  if (!location.pathname.startsWith(expected)) return <Navigate to={expected} replace />;

  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <Splash />;
  return <Navigate to={user ? roleHome[user.role] : "/login"} replace />;
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <BrowserRouter>
          <AuthProvider>
            <ConfirmHost />
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route element={<ProtectedLayout />}>
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/admin/students" element={<AdminStudentsPage />} />
                <Route path="/admin/teachers" element={<AdminTeachersPage />} />
                <Route path="/admin/classes" element={<AdminClassesPage />} />
                <Route path="/admin/subjects" element={<AdminSubjectsPage />} />
                <Route path="/admin/grades" element={<AdminGradesPage />} />
                <Route path="/admin/attendance" element={<AdminAttendancePage />} />
                <Route path="/admin/assignments" element={<AdminAssignmentsPage />} />
                <Route path="/admin/announcements" element={<AdminAnnouncementsPage />} />
                <Route path="/admin/sms" element={<AdminSmsPage />} />
                <Route path="/admin/tuition" element={<AdminTuitionPage />} />
                <Route path="/admin/assistant" element={<AdminAssistantPage />} />
                <Route path="/admin/live" element={<AdminLivePage />} />
                <Route path="/admin/live/:id" element={<LiveRoomPage basePath="/admin/live" />} />
                <Route path="/admin/settings" element={<AdminSettingsPage />} />

                <Route path="/teacher" element={<TeacherDashboard />} />
                <Route path="/teacher/classes" element={<TeacherClassesPage />} />
                <Route path="/teacher/grades" element={<TeacherGradesPage />} />
                <Route path="/teacher/attendance" element={<TeacherAttendancePage />} />
                <Route path="/teacher/assignments" element={<TeacherAssignmentsPage />} />
                <Route path="/teacher/messages" element={<TeacherMessagesPage />} />
                <Route path="/teacher/live" element={<TeacherLivePage />} />
                <Route path="/teacher/live/:id" element={<LiveRoomPage basePath="/teacher/live" />} />

                <Route path="/student" element={<StudentDashboard />} />
                <Route path="/student/schedule" element={<StudentSchedulePage />} />
                <Route path="/student/assignments" element={<StudentAssignmentsPage />} />
                <Route path="/student/grades" element={<StudentGradesPage />} />
                <Route path="/student/resources" element={<StudentResourcesPage />} />
                <Route path="/student/assistant" element={<StudentAssistantPage />} />
                <Route path="/student/live" element={<StudentLivePage />} />
                <Route path="/student/live/:id" element={<LiveRoomPage basePath="/student/live" />} />

                <Route path="/parent" element={<ParentDashboard />} />
                <Route path="/parent/grades" element={<ParentGradesPage />} />
                <Route path="/parent/attendance" element={<ParentAttendancePage />} />
                <Route path="/parent/messages" element={<ParentMessagesPage />} />
                <Route path="/parent/tuition" element={<ParentTuitionPage />} />

                <Route path="*" element={<NotFoundPage />} />
              </Route>
              <Route path="/" element={<HomeRedirect />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </AuthProvider>
        </BrowserRouter>
      </ToastProvider>
    </ThemeProvider>
  );
}
