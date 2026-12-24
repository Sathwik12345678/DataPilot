import { useCallback, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import API, { errorMessage } from "../api/api"
import GoogleButton from "../components/GoogleButton"
import { useAuth } from "../context/auth-context"

const allowPasswordSignup = import.meta.env.DEV || import.meta.env.VITE_ALLOW_PASSWORD_SIGNUP === "true"
const googleEnabled = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID)

export default function Signup() {
  const navigate = useNavigate()
  const { signIn } = useAuth()
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError("")
    try {
      const { data } = await API.post("/auth/signup", { name, email, password })
      signIn(data)
      navigate("/dashboard", { replace: true })
    } catch (err) {
      setError(errorMessage(err, "Could not create your account."))
    } finally {
      setBusy(false)
    }
  }

  const googleSignIn = useCallback(async (credential) => {
    setBusy(true)
    setError("")
    try {
      const { data } = await API.post("/auth/google", { credential })
      signIn(data)
      navigate("/dashboard", { replace: true })
    } catch (err) {
      setError(errorMessage(err, "Google sign in failed."))
    } finally {
      setBusy(false)
    }
  }, [navigate, signIn])

  return (
    <main className="auth-page page-container">
      <div className="auth-intro">
        <div className="pill"><span className="pill-dot" /> START HERE</div>
        <h1>Give every dataset a clearer story.</h1>
        <p>Create your workspace to inspect file quality, explore distributions, and keep the reports that matter.</p>
      </div>
      <section className="auth-card">
        <h2>Create your account</h2>
        <p className="muted">Your first analysis is only a few clicks away.</p>
        {googleEnabled && <GoogleButton onCredential={googleSignIn} text="signup_with" />}
        {!googleEnabled && !allowPasswordSignup && <p className="muted">Account creation is being configured. Please check back shortly.</p>}
        {googleEnabled && allowPasswordSignup && <div className="divider"><span>or use email</span></div>}
        {allowPasswordSignup && <form onSubmit={submit}>
          <label htmlFor="name">Full name</label>
          <input id="name" autoComplete="name" required maxLength={100} value={name}
            onChange={(event) => setName(event.target.value)} placeholder="Your name" />
          <label htmlFor="email">Email address</label>
          <input id="email" type="email" autoComplete="email" required value={email}
            onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
          <label htmlFor="password">Password</label>
          <input id="password" type="password" autoComplete="new-password" required minLength={10}
            value={password} onChange={(event) => setPassword(event.target.value)}
            placeholder="At least 10 characters" />
          <p className="field-hint">Use at least 10 characters.</p>
          <button className="button button-primary button-full" type="submit" disabled={busy}>
            {busy ? "Creating account…" : "Create account →"}
          </button>
        </form>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
        <p className="auth-privacy"><Link to="/privacy">Privacy policy</Link></p>
      </section>
    </main>
  )
}
