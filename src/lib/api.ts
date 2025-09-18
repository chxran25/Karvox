// src/lib/api.ts
import axios, { AxiosRequestConfig } from 'axios'

/* =========================
   Token Service (localStorage)
========================= */
const ACCESS_KEY = 'accessToken'
const REFRESH_KEY = 'refreshToken'

export const tokenService = {
  get access(): string | null {
    return localStorage.getItem(ACCESS_KEY)
  },
  get refresh(): string | null {
    return localStorage.getItem(REFRESH_KEY)
  },
  setAccess(token: string) {
    localStorage.setItem(ACCESS_KEY, token)
  },
  setRefresh(token: string) {
    localStorage.setItem(REFRESH_KEY, token)
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY)
    localStorage.removeItem(REFRESH_KEY)
  },
}

/* =========================
   Axios instance
========================= */
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE, // e.g. https://hackathon-oiu3.onrender.com/api/SA
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true, // ✅ allows cookies (httpOnly refresh if you use them)
  timeout: 20000,
})

/* =========================
   Interceptor: Attach access token
========================= */
api.interceptors.request.use(
  (config) => {
    const token = tokenService.access
    if (token) {
      ;(config.headers as Record<string, string>)['Authorization'] = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error),
)

/* =========================
   Interceptor: Auto refresh on 401
========================= */
let refreshing: Promise<string> | null = null

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config as AxiosRequestConfig & { _retry?: boolean }
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true

      if (!refreshing) {
        refreshing = refreshSuperAdminToken()
      }

      try {
        const newToken = await refreshing
        refreshing = null

        tokenService.setAccess(newToken)

        original.headers = {
          ...original.headers,
          Authorization: `Bearer ${newToken}`,
        }

        return api(original)
      } catch (refreshErr) {
        refreshing = null
        tokenService.clear()
        if (window.location.pathname !== '/login') window.location.href = '/login'
        return Promise.reject(refreshErr)
      }
    }
    return Promise.reject(err)
  },
)

/* =========================
   Generic helpers
========================= */
export const get = <T = unknown>(url: string, cfg?: AxiosRequestConfig) => api.get<T>(url, cfg)
export const post = <T = unknown>(url: string, data?: unknown, cfg?: AxiosRequestConfig) =>
  api.post<T>(url, data, cfg)
export const patch = <T = unknown>(url: string, data?: unknown, cfg?: AxiosRequestConfig) =>
  api.patch<T>(url, data, cfg)
export const del = <T = unknown>(url: string, cfg?: AxiosRequestConfig) => api.delete<T>(url, cfg)

/* =========================
   🔶 BLOCK: SuperAdmin Auth
========================= */
interface Tokens {
  accessToken: string
  refreshToken: string
}

interface LoginResponse {
  superAdmin: {
    id: string
    email: string
    name?: string
  }
  tokens: Tokens
}

export const loginSuperAdmin = async (payload: { email: string; password: string }) => {
  const { data } = await post<LoginResponse>('/login', payload)

  tokenService.setAccess(data.tokens.accessToken)
  tokenService.setRefresh(data.tokens.refreshToken)

  return data
}

export const refreshSuperAdminToken = async (): Promise<string> => {
  const { data } = await post<{ tokens: Tokens }>('/refresh-token', {})

  tokenService.setAccess(data.tokens.accessToken)
  tokenService.setRefresh(data.tokens.refreshToken)

  return data.tokens.accessToken
}

/* =========================
   🔶 BLOCK: SuperAdmin Mine Map
========================= */
export interface MineMapResponse {
  mineMap: string | null
  pins: {
    hazard: Array<{ _id: string; type: 'Hazard'; description?: string; createdAt?: string }>
    progress: Array<{ _id: string; type: 'Progress'; description?: string; createdAt?: string }>
  }
}

export const fetchMineMapWithPins = async (): Promise<MineMapResponse> => {
  const { data } = await get<MineMapResponse>('/mine-map')
  return data
}

export async function getHazardPin(pinId: string) {
  // Your backend route (with auth): router.get("/hazard/:pinId", authSuperAdmin, getSafetyHazardPin)
  const { data } = await api.get(`/hazard/${pinId}`)
  return data?.hazardPin
}
