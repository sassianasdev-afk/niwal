// Central app configuration.
// VITE_BACKEND_URL (set in Vercel / .env) wins; otherwise we fall back to the
// deployed production backend so the cloud build never calls localhost.
const PRODUCTION_BACKEND_URL = 'https://niwalserverjs.vercel.app'

const rawBackendUrl =
  import.meta.env.VITE_BACKEND_URL || PRODUCTION_BACKEND_URL

export const backendUrl = String(rawBackendUrl).replace(/\/+$/, '')
export const currency = 'MAD :'
