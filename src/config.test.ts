import { afterEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_API_BASE_URL, resolveApiBaseUrl } from './config'

describe('config', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  it('falls back to the default API URL when VITE_API_URL is unset or blank', async () => {
    vi.stubEnv('VITE_API_URL', '')
    vi.resetModules()

    const { API_BASE_URL } = await import('./config')
    expect(API_BASE_URL).toBe(DEFAULT_API_BASE_URL)
    expect(resolveApiBaseUrl(undefined)).toBe('http://localhost:8080')
    expect(resolveApiBaseUrl('   ')).toBe('http://localhost:8080')
  })

  it('reads API_BASE_URL from VITE_API_URL when configured', async () => {
    vi.stubEnv('VITE_API_URL', 'https://api.example.com')
    vi.resetModules()

    const { API_BASE_URL } = await import('./config')
    expect(API_BASE_URL).toBe('https://api.example.com')
  })

  it('trims surrounding whitespace from VITE_API_URL', () => {
    expect(resolveApiBaseUrl('  http://localhost:9090  ')).toBe(
      'http://localhost:9090',
    )
  })
})
