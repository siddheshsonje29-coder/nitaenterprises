const DEFAULT_BACKEND_URL = 'https://nitaenterprises.onrender.com'

const configuredBase = import.meta.env.VITE_API_URL?.trim()

export const API_BASE_URL = (configuredBase || DEFAULT_BACKEND_URL).replace(
  /\/+$/,
  '',
)

export function apiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return `${API_BASE_URL}${normalizedPath}`
}
