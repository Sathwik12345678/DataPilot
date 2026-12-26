import axios from "axios"
import { getSession } from "../utils/auth"

const API = axios.create({
  baseURL: import.meta.env.DEV
    ? (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000")
    : "https://datapilot-0b2k.onrender.com",
  timeout: 60000,
})

API.interceptors.request.use((config) => {
  const token = getSession()?.access_token
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export function errorMessage(error, fallback = "Something went wrong. Please try again.") {
  const detail = error?.response?.data?.detail
  return typeof detail === "string" ? detail : fallback
}

export default API
