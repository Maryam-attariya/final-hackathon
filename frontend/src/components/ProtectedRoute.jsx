import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth, homeFor } from '../context/AuthContext';
import { Spinner } from './ui';
import Navbar from './Navbar';

// Client-side guard for UX only. Real security is enforced by the API (JWT + role + ownership).
export default function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;
  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8"><Outlet /></main>
    </>
  );
}
