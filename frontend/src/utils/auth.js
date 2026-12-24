const KEY = "datapilot_session"

export function getSession() {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) || "null")
  } catch {
    return null
  }
}

export function saveSession(session) {
  sessionStorage.setItem(KEY, JSON.stringify(session))
}

export function clearSession() {
  sessionStorage.removeItem(KEY)
}
