// src/types.ts

/* =============== AUTH / USER TYPES =============== */

// SuperAdmin object returned from backend
export interface SuperAdmin {
  id: string
  email: string
  name?: string
  mineMapUrl?: string // ✅ add this
}

// Login API response
export interface LoginResponse {
  message: string
  superAdmin: SuperAdmin
  tokens: {
    accessToken: string
    refreshToken: string
    mineMapUrl?: string // (legacy/temporary) if backend still sends it here
  }
}

// Refresh token API response
export interface RefreshResponse {
  accessToken?: string
  tokens?: {
    accessToken: string
  }
}

/* =============== GENERIC API ERROR =============== */
export interface ApiError {
  message?: string
  status?: number
}
