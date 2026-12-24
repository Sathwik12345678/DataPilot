import { Navigate, useLocation } from "react-router-dom"
import { useAuth } from "../context/auth-context"

export default function ProtectedRoute({ children }) {
  const { user, checking } = useAuth()
  const location = useLocation()
  if (checking) return <div className="page-loader">Checking your session…</div>
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return children
}
