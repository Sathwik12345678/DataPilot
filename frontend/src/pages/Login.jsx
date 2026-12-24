import { useCallback, useState } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import API, { errorMessage } from "../api/api"
import GoogleButton from "../components/GoogleButton"
import { useAuth } from "../context/auth-context"

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const { signIn } = useAuth()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const destination = location.state?.from || "/dashboard"

  async function submit(event) {
    event.preventDefault()
    setBusy(true); setError("")
    try {
      const { data } = await API.post("/auth/login", { email, password })
      signIn(data); navigate(destination, { replace: true })
    } catch (err) { setError(errorMessage(err, "Could not sign in.")) }
    finally { setBusy(false) }
  }

  const googleSignIn = useCallback(async (credential) => {
    setBusy(true); setError("")
    try {
      const { data } = await API.post("/auth/google", { credential })
      signIn(data); navigate(destination, { replace: true })
    } catch (err) { setError(errorMessage(err, "Google sign in failed.")) }
    finally { setBusy(false) }
  }, [destination, navigate, signIn])

  return <main className="auth-page page-container"><div className="auth-intro"><div className="pill"><span className="pill-dot" /> WELCOME BACK</div><h1>Pick up where your data left off.</h1><p>Your analyses, reports, and next discoveries are waiting in your workspace.</p></div><section className="auth-card"><h2>Sign in</h2><p className="muted">Access your DataPilot workspace.</p><form onSubmit={submit}><label htmlFor="email">Email address</label><input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /><label htmlFor="password">Password</label><input id="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Your password" /><button className="button button-primary button-full" type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign in →"}</button></form>{error && <p className="form-error" role="alert">{error}</p>}{import.meta.env.VITE_GOOGLE_CLIENT_ID && <><div className="divider"><span>or</span></div><GoogleButton onCredential={googleSignIn} /></>}<p className="auth-switch">New to DataPilot? <Link to="/signup">Create an account</Link></p><p className="auth-privacy"><Link to="/privacy">Privacy policy</Link></p></section></main>
}
