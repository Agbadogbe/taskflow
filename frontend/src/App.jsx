import { lazy, useEffect } from 'react';
import { App as AntApp, Spin } from 'antd';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './auth/AuthContext';
import { TaskProvider } from './tasks/TaskContext';
import AppLayout from './components/AppLayout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

// Pages privées chargées à la demande : la page de connexion s'affiche sans télécharger tout le reste.
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const TasksPage = lazy(() => import('./pages/TasksPage'));
const TaskDetailPage = lazy(() => import('./pages/TaskDetailPage'));
const ProjectsPage = lazy(() => import('./pages/ProjectsPage'));
const ProjectDetailPage = lazy(() => import('./pages/ProjectDetailPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

/** Pages privées : sans session, redirection vers /login en mémorisant la page demandée. */
function RequireAuth({ children }) {
  const { isLoggedIn, checking } = useAuth();
  const location = useLocation();
  if (checking) {
    return (
      <div className="auth-page">
        <Spin size="large" description="Chargement de votre session…" />
      </div>
    );
  }
  if (!isLoggedIn) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return children;
}

/** Pages publiques : une fois connecté, on repart vers la page demandée avant la connexion (sinon le tableau de bord). */
function GuestOnly({ children }) {
  const { isLoggedIn, checking } = useAuth();
  const location = useLocation();
  if (checking) return null;
  return isLoggedIn ? <Navigate to={location.state?.from ?? '/'} replace /> : children;
}

export default function App() {
  const { expired } = useAuth();
  const { message } = AntApp.useApp();

  useEffect(() => {
    if (expired) message.warning('Votre session a expiré, reconnectez-vous.');
  }, [expired, message]);

  return (
    <Routes>
      <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />
      <Route path="/register" element={<GuestOnly><RegisterPage /></GuestOnly>} />
      <Route
        element={
          <RequireAuth>
            <TaskProvider>
              <AppLayout />
            </TaskProvider>
          </RequireAuth>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="tasks" element={<TasksPage />} />
        <Route path="tasks/:id" element={<TaskDetailPage />} />
        <Route path="projects" element={<ProjectsPage />} />
        <Route path="projects/:id" element={<ProjectDetailPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
