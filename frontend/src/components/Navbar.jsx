import { Link, NavLink, useNavigate } from "react-router-dom"
import { useAuth } from "../context/auth-context"
import API from "../api/api"

export default function Navbar() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  async function logout() {
    try {
      await API.post("/auth/logout")
    } catch {
      // A local sign out still clears an expired session.
    } finally {
      signOut()
      navigate("/")
    }
  }
  return (
    <header className="site-header">
      <nav className="nav-wrap" aria-label="Main navigation">
        <Link to="/" className="brand" aria-label="DataPilot home">
          <span className="brand-mark" aria-hidden="true">D</span><span>DataPilot</span>
        </Link>
        <div className="nav-links">
          <NavLink to="/" end>Home</NavLink>
          {user && <NavLink to="/dashboard">Workspace</NavLink>}
          {user && <NavLink to="/profile">History</NavLink>}
        </div>
        <div className="nav-actions">
          {user ? (
            <><span className="nav-user">{user.name}</span><button className="button button-ghost button-small" onClick={logout}>Sign out</button></>
          ) : (
            <><Link className="nav-login" to="/login">Sign in</Link><Link className="button button-primary button-small" to="/signup">Get started</Link></>
          )}
        </div>
      </nav>
    </header>
  )
}
