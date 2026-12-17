import { lazy, Suspense } from 'react';
import { Navigate, NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import LoginPage from './pages/LoginPage.jsx';
import SignupPage from './pages/SignupPage.jsx';
import ReadingsPage from './pages/ReadingsPage.jsx';
import Logo from './components/Logo.jsx';

// The chart library is large, so the Reports page loads only when it is opened.
const ReportsPage = lazy(() => import('./pages/ReportsPage.jsx'));

function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const onLogout = async () => {
    await logout();
    navigate('/login');
  };
  return (
    <div className="app">
      <header className="topbar">
        <Logo />
        <nav>
          <NavLink to="/readings">Readings</NavLink>
          <NavLink to="/reports">Reports</NavLink>
        </nav>
        <div className="user">
          <span>{user.name}</span>
          <button type="button" className="link-button" onClick={onLogout}>
            Log out
          </button>
        </div>
      </header>
      <main className="content">
        <Suspense fallback={<p className="muted">Loading…</p>}>{children}</Suspense>
      </main>
    </div>
  );
}

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="center muted">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  return <Layout>{children}</Layout>;
}

function PublicOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="center muted">Loading…</p>;
  if (user) return <Navigate to="/readings" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<PublicOnly><LoginPage /></PublicOnly>} />
      <Route path="/signup" element={<PublicOnly><SignupPage /></PublicOnly>} />
      <Route path="/readings" element={<Protected><ReadingsPage /></Protected>} />
      <Route path="/reports" element={<Protected><ReportsPage /></Protected>} />
      <Route path="*" element={<Navigate to="/readings" replace />} />
    </Routes>
  );
}

