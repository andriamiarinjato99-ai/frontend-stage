import { Bike, Globe, Luggage } from 'lucide-react'

// Section « Assurance » du menu (données de l'API externe Aro, via notre backend /api/aro/...).
// Rôles autorisés en minuscules : le backend vérifie aussi.
export const ASSURANCE_ROLES = ['admin', 'eqima', 'aro']

const trois = (type, base) => [
  { key: `${type}-liste`, label: 'Liste', mode: 'liste', type, path: base },
  { key: `${type}-dates`, label: 'Entre 2 dates', mode: 'dates', type, path: `${base}/dates` },
  { key: `${type}-success`, label: 'Success', mode: 'success', type, path: `${base}/success` },
]

export const ASSURANCE_GROUPS = [
  { key: 'auto-moto', label: 'Auto Moto', icon: Bike, items: trois('auto-moto', '/api/aro/auto-moto') },
  { key: 'voyazera', label: 'Voyazera', icon: Luggage, items: trois('voyazera', '/api/aro/voyazera') },
]

// Voyazera Pro : autre plateforme (liste complète des voyages, chargée d'un coup puis paginée dans la page).
export const ASSURANCE_SINGLE = { key: 'voyazera-pro', label: 'Voyazera Pro', icon: Globe, mode: 'tout', type: 'voyazera-pro', path: '/api/aro/voyazera-pro' }

export const ASSURANCE_ITEMS = [...ASSURANCE_GROUPS.flatMap((g) => g.items), ASSURANCE_SINGLE]

// Colonnes Voyazera (structure connue). Pour Auto Moto, les colonnes sont déduites des données reçues.
export const VOYAZERA_COLUMNS = [
  ['idTransaction', 'ID'],
  ['numRecu', 'N° reçu'],
  ['dateTransaction', 'Date'],
  ['typeContrat', 'Contrat'],
  ['typeTransaction', 'Transaction'],
  ['statutPaiement', 'Statut'],
  ['nomSouscripteur', 'Souscripteur'],
  ['nomAssure', 'Assuré'],
  ['nomBeneficiaire', 'Bénéficiaire'],
  ['lieuDepart', 'Départ'],
  ['lieuArrivee', 'Arrivée'],
  ['dateDepart', 'Date de départ'],
  ['montantPrime', 'Prime (Ar)'],
  ['fraisOperateur', 'Frais opérateur'],
  ['fraisRelais', 'Frais relais'],
  ['totalPaye', 'Total payé (Ar)'],
  ['operateur', 'Opérateur'],
  ['numeroPayeur', 'N° payeur'],
  ['refTransaction', 'Réf. transaction'],
  ['caissier', 'Caissier'],
  ['pointRelais', 'Point relais'],
  ['contact', 'Contact'],
  ['email', 'E-mail'],
].map(([name, label]) => ({ name, label }))