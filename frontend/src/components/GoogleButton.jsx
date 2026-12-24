import { useEffect, useRef, useState } from "react"

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID
let scriptPromise

function loadGoogle() {
  if (window.google?.accounts?.id) return Promise.resolve()
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script")
      script.src = "https://accounts.google.com/gsi/client"
      script.async = true
      script.onload = resolve
      script.onerror = () => {
        scriptPromise = null
        script.remove()
        reject(new Error("Google sign in could not load"))
      }
      document.head.appendChild(script)
    })
  }
  return scriptPromise
}

export default function GoogleButton({ onCredential, text = "signin_with" }) {
  const container = useRef(null)
  const [error, setError] = useState("")

  useEffect(() => {
    if (!CLIENT_ID) return
    let active = true
    loadGoogle().then(() => {
      if (!active || !container.current) return
      container.current.replaceChildren()
      window.google.accounts.id.initialize({ client_id: CLIENT_ID, callback: ({ credential }) => onCredential(credential) })
      window.google.accounts.id.renderButton(container.current, {
        type: "standard", theme: "outline", size: "large", shape: "pill",
        text, width: Math.min(container.current.clientWidth || 320, 360),
      })
    }).catch(() => { if (active) setError("Google sign in is temporarily unavailable.") })
    return () => { active = false }
  }, [onCredential, text])

  if (!CLIENT_ID) return null
  return <div className="google-wrap">{error ? <p role="alert" className="form-error">{error}</p> : <div ref={container} />}</div>
}
