import { useCallback, useEffect, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import API, { errorMessage } from "../api/api"
import GoogleButton from "../components/GoogleButton"
import { useAuth } from "../context/auth-context"

const PAGE_SIZE = 20
function formatDate(value) {
  return new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })
}

export default function Profile() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [items, setItems] = useState([])
  const [total, setTotal] = useState(0)
  const [linked, setLinked] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")

  useEffect(() => {
    let active = true
    Promise.all([API.get("/auth/me"), API.get("/analyses", { params: { limit: PAGE_SIZE } })])
      .then(([me, history]) => {
        if (active) {
          setLinked(me.data.google_linked)
          setItems(history.data.items)
          setTotal(history.data.total)
        }
      }).catch((err) => { if (active) setError(errorMessage(err, "Could not load your history.")) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  async function loadMore() {
    try {
      const { data } = await API.get("/analyses", { params: { limit: PAGE_SIZE, offset: items.length } })
      setItems((current) => [...current, ...data.items])
      setTotal(data.total)
    } catch (err) { setError(errorMessage(err)) }
  }

  async function removeAnalysis(item) {
    if (!window.confirm(`Delete the analysis for ${item.filename}?`)) return
    try {
      await API.delete(`/analyses/${item.id}`)
      setItems((current) => current.filter((entry) => entry.id !== item.id))
      setTotal((current) => current - 1)
      setMessage("Analysis deleted.")
    } catch (err) { setError(errorMessage(err)) }
  }

  async function removeAccount() {
    if (!window.confirm("Delete your account and all saved analyses? This cannot be undone.")) return
    try {
      await API.delete("/auth/me")
      signOut()
      navigate("/", { replace: true })
    } catch (err) { setError(errorMessage(err, "Could not delete your account.")) }
  }

  const linkGoogle = useCallback(async (credential) => {
    setError(""); setMessage("")
    try {
      await API.post("/auth/link-google", { credential })
      setLinked(true)
      setMessage("Your Google account is linked. You can use it to sign in next time.")
    } catch (err) { setError(errorMessage(err, "Could not link Google.")) }
  }, [])

  return <main className="workspace page-container profile-layout"><div className="workspace-header"><div><span className="eyebrow">YOUR ACCOUNT</span><h1>Analysis history</h1><p>Revisit, export, or remove the summaries you have saved.</p></div><Link className="button button-primary" to="/dashboard">New analysis →</Link></div>{error && <div className="alert-error" role="alert">{error}</div>}{message && <div className="alert-success" role="status">{message}</div>}<div className="profile-grid"><section className="panel history-panel"><div className="panel-heading"><span className="eyebrow">SAVED ANALYSES</span><h2>{total} {total === 1 ? "dataset" : "datasets"}</h2></div>{loading ? <p className="muted">Loading your history…</p> : items.length ? <><div className="history-list">{items.map((item) => <article className="history-item" key={item.id}><div className="history-icon" aria-hidden="true">▤</div><div className="history-info"><h3>{item.filename}</h3><p>{formatDate(item.created_at)} · {item.rows.toLocaleString()} rows · {item.columns} columns</p></div><div className="history-actions"><Link className="button button-outline button-small" to={`/dashboard/${item.id}`}>Open</Link><button className="text-button danger" onClick={() => removeAnalysis(item)} aria-label={`Delete ${item.filename}`}>Delete</button></div></article>)}</div>{items.length < total && <button className="button button-outline load-more" onClick={loadMore}>Load more</button>}</> : <div className="empty-history"><span aria-hidden="true">◫</span><h3>No analyses yet</h3><p>Upload your first file to build your history.</p><Link className="button button-primary" to="/dashboard">Open workspace</Link></div>}</section><aside className="profile-side"><section className="panel"><div className="avatar">{user?.name?.slice(0, 1)?.toUpperCase()}</div><h2>{user?.name}</h2><p className="muted">{user?.email}</p>{import.meta.env.VITE_GOOGLE_CLIENT_ID && <><div className="account-divider" /><span className="eyebrow">SIGN IN OPTIONS</span><p className="side-copy">{linked ? "Your Google account is connected." : "Link your Google account for a quicker way to sign in."}</p>{linked ? <span className="linked-badge">✓ Google connected</span> : <GoogleButton onCredential={linkGoogle} text="continue_with" />}</>}</section><section className="panel danger-panel"><h3>Account controls</h3><p>Deleting your account also removes all saved analysis summaries.</p><button className="text-button danger" onClick={removeAccount}>Delete my account</button></section></aside></div></main>
}
