// Configuration lue UNIQUEMENT dans le fichier .env de l'environnement (.env.development, .env.preprod, .env.production).
// Le code est identique partout : pour passer de dev à preprod ou à prod, seul le fichier .env change.
// Aucune adresse n'est écrite en dur ici : si une variable manque, la page l'indique au lieu de viser localhost sans le dire.
//
// Les API externes (Aro, Voyazera Pro, cashless) ne sont PAS appelées par le navigateur : elles passent par notre backend,
// parce que leurs identifiants ne doivent jamais être dans le code envoyé au navigateur. Leur configuration est donc côté
// backend (application-dev / preprod / prod.properties et variables d'environnement), pas ici.

function exiger(nom, valeur) {
    if (typeof valeur !== 'string' || valeur.trim() === '') {
      const message = `Variable ${nom} manquante : renseigne-la dans le fichier .env de cet environnement (voir .env.example).`
      if (typeof document !== 'undefined') {
        document.body.innerHTML = `<pre style="padding:24px;color:#ff6b6b;font:14px/1.5 monospace;white-space:pre-wrap">Configuration manquante\n\n${message}</pre>`
      }
      throw new Error(message)
    }
    return valeur.trim()
  }
  
  const sansSlash = (url) => url.replace(/\/$/, '')
  
  /** Adresse de notre backend Spring Boot, sans « /api » à la fin (les appels ajoutent « /api/... »). */
  export const API_URL = sansSlash(exiger('VITE_API_URL', import.meta.env.VITE_API_URL))
  
  /** Keycloak de l'environnement. */
  export const KEYCLOAK_URL = sansSlash(exiger('VITE_KEYCLOAK_URL', import.meta.env.VITE_KEYCLOAK_URL))
  export const KEYCLOAK_REALM = exiger('VITE_KEYCLOAK_REALM', import.meta.env.VITE_KEYCLOAK_REALM)
  export const KEYCLOAK_CLIENT_ID = exiger('VITE_KEYCLOAK_CLIENT_ID', import.meta.env.VITE_KEYCLOAK_CLIENT_ID)