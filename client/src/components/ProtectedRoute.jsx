import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ children }) {
  const { user, loading, error, retry } = useAuth();
  if (loading) return <p className="muted center">Loading…</p>;
  if (error) {
    return (
      <div className="alert alert-error" role="alert">
        {error} <button className="btn btn-ghost" onClick={retry}>Retry</button>
      </div>
    );
  }
  return user ? children : <Navigate to="/login" replace />;
}
