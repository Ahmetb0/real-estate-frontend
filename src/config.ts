export const DEFAULT_API_BASE_URL = 'http://localhost:8080'

export function resolveApiBaseUrl(rawUrl?: string): string {
  const trimmed = rawUrl?.trim()
  return trimmed ? trimmed : DEFAULT_API_BASE_URL
}

export const API_BASE_URL: string = resolveApiBaseUrl(
  import.meta.env.VITE_API_URL as string | undefined,
)
