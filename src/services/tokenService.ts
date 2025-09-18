// src/services/tokenService.ts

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
