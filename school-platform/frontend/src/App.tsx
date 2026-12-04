import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { Splash } from "./components/Splash";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { findNavItem, roleHome } from "./lib/nav";
import { AdminDashboard } from "./pages/admin/AdminDashboard";
import { ComingSoonPage } from "./pages/ComingSoonPage";
import { LoginPage } from "./pages/LoginPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { RoleHome } from "./pages/RoleHome";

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

function SectionPlaceholder() {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) return null;
  const item = findNavItem(user.role, location.pathname);
  if (!item) return <NotFoundPage />;

  return (
    <ComingSoonPage
      title={item.label}
      stage={item.stage ?? 1}
      description={item.description}
    />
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
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<ProtectedLayout />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/*" element={<SectionPlaceholder />} />
              <Route path="/teacher" element={<RoleHome role="teacher" />} />
              <Route path="/teacher/*" element={<SectionPlaceholder />} />
              <Route path="/student" element={<RoleHome role="student" />} />
              <Route path="/student/*" element={<SectionPlaceholder />} />
              <Route path="/parent" element={<RoleHome role="parent" />} />
              <Route path="/parent/*" element={<SectionPlaceholder />} />
            </Route>
            <Route path="/" element={<HomeRedirect />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}
