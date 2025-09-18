import type { AxiosError } from 'axios'

export function getErrorMessage(err: unknown): string {
  // Axios-style error first
  const ax = err as AxiosError<{ message?: string }>
  if (ax?.isAxiosError) {
    return ax.response?.data?.message || ax.response?.statusText || ax.message || 'Request failed'
  }

  // Native Error
  if (err instanceof Error) return err.message

  // Anything else (string, object, null)
  try {
    return JSON.stringify(err)
  } catch {
    return 'Unexpected error'
  }
}
