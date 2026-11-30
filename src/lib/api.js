import { expireSession, getAccessToken } from './auth'
import { API_URL } from './config'

// Accès à l'API Spring Boot avec le token Keycloak de l'utilisateur connecté.
const BASE = API_URL // adresse du backend, lue dans le fichier .env de l'environnement

export const API_BASE = BASE

export async function api(path, { method = 'GET', body, params } = {}) {
  const url = new URL(BASE + path)
  Object.entries(params || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v)
  })

  const headers = {}
  const token = await getAccessToken()
  if (token) headers.Authorization = `Bearer ${token}`
  if (body) headers['Content-Type'] = 'application/json'

  let res
  try {
    res = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined })
  } catch {
    throw new Error(`API injoignable : vérifie que le serveur tourne sur ${BASE}.`)
  }

  if (res.status === 401) {
    expireSession()
    throw new Error('Session expirée, reconnecte-toi.')
  }
  if (res.status === 403) throw new Error("Accès refusé : ton rôle n'a pas accès à ces données.")
  if (res.status === 204) return null

  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error(data?.message || data?.error || `Erreur ${res.status}`)
  return data
}