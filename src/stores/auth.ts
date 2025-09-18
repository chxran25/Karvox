// src/stores/auth.ts
import { defineStore } from 'pinia'
import type { SuperAdmin } from '@/types'
import { tokenService } from '@/services/tokenService'

interface AuthState {
  user: SuperAdmin | null
}

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({
    user: null,
  }),

  actions: {
    /* ✅ Save user + tokens */
    setSession(p: { user: SuperAdmin | null; accessToken: string; refreshToken?: string | null }) {
      this.user = p.user
      tokenService.setAccess(p.accessToken)
      if (p.refreshToken) tokenService.setRefresh(p.refreshToken)
    },

    /* ✅ Restore only user (pinia-plugin-persistedstate takes care of persistence) */
    restoreUser(user: SuperAdmin | null) {
      this.user = user
    },

    /* ✅ Clear everything */
    clear() {
      this.user = null
      tokenService.clear()
    },
  },

  persist: true, // ✅ persist user across reloads
})
