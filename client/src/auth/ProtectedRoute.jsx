import { usePlatform } from "../services/platform";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "./useAuth";
import { portalFor } from "../services/session";
export default function ProtectedRoute({ allowedRole, children }) {
  const data = usePlatform(),
    { pathname } = useLocation();
  const { user, checking, error, retry } = useAuth();
  if (checking)
    return (
      <p role="status" className="api-state">
        Checking your session…
      </p>
    );
  if (error)
    return (
      <div className="api-state" role="alert">
        {error}
        <button className="btn" onClick={retry}>
          Retry
        </button>
      </div>
    );
  if (!user) return <Navigate to="/login" replace />;
  if (![].concat(allowedRole).includes(user.role))
    return <Navigate to={portalFor[user.role] || "/"} replace />;
  if (
    data.loading ||
    data.error ||
    data.path !== pathname ||
    data.actor?.user_id !== user.id
  )
    return null;
  return children;
}
