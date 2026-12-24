import axios from "axios"
import { getSession } from "../utils/auth"

const API = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? "http://localhost:8000" : ""),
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
