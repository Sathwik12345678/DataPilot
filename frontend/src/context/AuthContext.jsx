import { useEffect, useState } from "react"
import API from "../api/api"
import { clearSession, getSession, saveSession } from "../utils/auth"
import { AuthContext } from "./auth-context"

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => getSession())
  const [checking, setChecking] = useState(Boolean(getSession()))

  useEffect(() => {
    if (!session?.access_token) return
    let active = true
    API.get("/auth/me").then(({ data }) => {
      if (active) {
        const updated = { ...session, user: data.user }
        saveSession(updated)
        setSession(updated)
      }
    }).catch(() => {
      if (active) {
        clearSession()
        setSession(null)
      }
    }).finally(() => {
      if (active) setChecking(false)
    })
    return () => { active = false }
    // Validate the persisted session once on app startup.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function signIn(data) {
    saveSession(data)
    setSession(data)
    setChecking(false)
  }

  function signOut() {
    clearSession()
    setSession(null)
  }

  return (
    <AuthContext.Provider value={{ user: session?.user || null, checking, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}
