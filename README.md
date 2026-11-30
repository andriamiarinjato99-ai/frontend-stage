# Paiements — console d'administration

Interface React inspirée de [shadcn-admin](https://shadcn-admin.netlify.app/) (Vite, Tailwind, composants style shadcn/ui)
pour gérer les trois types de paiement de l'API `cashless` : factures, recharges et Loowatt.

## Lancer

```bash
npm install
cp .env.example .env     # sous Windows : copy .env.example .env
npm run dev              # http://localhost:5173
```

Il faut que l'API Spring Boot tourne (par défaut sur http://localhost:8081).

## Configuration (.env)

| Variable | Rôle | Défaut |
|---|---|---|
| `VITE_API_URL` | URL de l'API | `http://localhost:8081` |
| `VITE_API_TOKEN` | Facultatif : token envoyé à l'API si elle est protégée | vide |

## Sans connexion (temporaire)

Il n'y a pas de page de connexion pour l'instant : l'application s'ouvre directement sur le tableau de bord.
L'API doit donc accepter les appels sans token sur `/api/paiements-*` (voir `SecurityConfig.java` de dev).
**À ne pas laisser ainsi en production** : n'importe qui pourrait modifier ou supprimer des paiements.

## Fonctionnement

- Les trois pages sont générées par **une seule configuration** : `src/lib/resources.js`
  (champs, longueurs max, champs obligatoires, colonnes du tableau). Pour ajouter un type de paiement :
  ajouter un objet dans `RESOURCES`.
- Liste paginée côté serveur (`page`, `size`), avec filtre par n° cashpoint (facture, recharge) ou par ID cashpoint (Loowatt).
- Formulaire dans un panneau latéral : création (`POST`) et modification (`PUT`).
  À la modification, seuls les champs renseignés sont envoyés : un champ laissé vide reste inchangé côté serveur.
- Les dates s'envoient au format `yyyy-MM-dd HH:mm:ss`, comme attend l'API.

## Structure

```
src/
  App.jsx                      mise en page, thème, bouton Token
  lib/        api.js  auth.js  config.js  resources.js  utils.js
  components/ ResourcePage.jsx  ResourceFormSheet.jsx  TokenDialog.jsx
              layout/ (Sidebar, Header)   ui/ (button, input, table, sheet, ...)
```

## CORS

L'API autorise par défaut toutes les origines (`app.cors.allowed-origins`). En production, mets l'adresse exacte du frontend.
