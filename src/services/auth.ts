// src/services/auth.ts
import { api } from '@/lib/api'
import type { LoginResponse } from '@/types'

export async function loginSuperAdmin(payload: {
  email: string
  password: string
}): Promise<LoginResponse> {
  const res = await api.post<LoginResponse>('/login', payload)
  return res.data
}
