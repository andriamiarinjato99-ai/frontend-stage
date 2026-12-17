import Keycloak from 'keycloak-js'
import { KEYCLOAK_CLIENT_ID as CLIENT_ID, KEYCLOAK_REALM as REALM, KEYCLOAK_URL as KC_URL } from './config'

// Connexion NATIVE Keycloak : la console redirige vers la page de connexion de Keycloak
// (flux « Authorization Code » avec PKCE), puis revient avec la session. Aucun mot de passe ne passe par la console.
// URL, realm et client viennent du fichier .env de l'environnement (voir config.js), jamais du code.

const keycloak = new Keycloak({ url: KC_URL, realm: REALM, clientId: CLIENT_ID })

let initPromise = null

/** À appeler au démarrage : redirige vers la page de connexion Keycloak si l'utilisateur n'est pas connecté. */
export function initAuth() {
  if (!initPromise) {
    initPromise = keycloak
      .init({ onLoad: 'login-required', pkceMethod: 'S256', checkLoginIframe: false })
      .then((authenticated) => {
        if (!authenticated) keycloak.login()
        // Renouvelle le token avant qu'il expire ; si la session Keycloak est perdue, retour à la page de connexion
        keycloak.onTokenExpired = () => {
          keycloak.updateToken(30).catch(() => keycloak.login())
        }
        return authenticated
      })
  }
  return initPromise
}

/** Token valide (renouvelé automatiquement s'il expire dans moins de 30 secondes). */
export async function getAccessToken() {
  await initAuth()
  try {
    await keycloak.updateToken(30)
  } catch {
    keycloak.login()
    return null
  }
  return keycloak.token
}

/** Appelé quand l'API refuse le token (401) : retour à la page de connexion Keycloak. */
export function expireSession() {
  keycloak.login()
}

export function logout() {
  return keycloak.logout({ redirectUri: window.location.origin })
}

// Groupes Keycloak (claim « user_groups ») reconnus par la console, et le rôle que chacun donne. Les autres groupes (Loowatt,
// Cashpoint, CNaPS…) n'ouvrent rien pour l'instant. Même liste que le backend (SecurityConfig.ROLE_PAR_GROUPE).
const ROLE_PAR_GROUPE = { EQIMA: 'eqima', JIRAMA: 'jirama', ARO: 'aro' }

/** ['EQIMA'], ['/JIRAMA'] ou ['/EQIMA/Tana'] -> ['eqima'], ['jirama'], ['eqima'] (chaque niveau d'un chemin de groupe compte). */
function rolesDepuisGroupes(groupes) {
  if (!Array.isArray(groupes)) return []
  return groupes
    .flatMap((g) => String(g).split('/'))
    .map((niveau) => ROLE_PAR_GROUPE[niveau.trim().toUpperCase()])
    .filter(Boolean)
}

/** Nom et rôles (en minuscules) lus dans le token : groupes user_groups + rôles realm. Les droits réels sont vérifiés par l'API. */
export function currentUser() {
  const p = keycloak.tokenParsed
  if (!p) return null
  const rolesRealm = (p.realm_access?.roles || []).map((r) => String(r).toLowerCase())
  return {
    username: p.preferred_username || p.name || 'utilisateur',
    roles: [...new Set([...rolesRealm, ...rolesDepuisGroupes(p.user_groups)])],
  }
}