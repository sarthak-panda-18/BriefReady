import { Navigate } from 'react-router-dom';
import { getHomePathForRole, useAuth } from '../context/AuthContext.jsx';

function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <main className="page">
        <p className="muted">Checking your session...</p>
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const userRole = user.role || 'client';
  if (allowedRoles && !allowedRoles.includes(userRole)) {
    return <Navigate to={getHomePathForRole(userRole)} replace />;
  }

  return children;
}

export default ProtectedRoute;
