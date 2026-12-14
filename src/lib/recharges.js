import { AlignJustify, LayoutGrid } from 'lucide-react'

// Section « CODE DE RECHARGES » du menu : Listes, Duplicata, et le groupe Trier (Année, Mois, Entre 2 dates, Date précise).
// Les données viennent de l'API recharge, relayée par notre backend (/api/recharges/...), en lecture seule.
// Rôles en minuscules ; le backend vérifie aussi.
export const RECHARGES_ROLES = ['admin', 'eqima', 'jirama']

// Titres des colonnes connues. Les colonnes viennent des champs réellement renvoyés par l'API : un champ absent de cette
// liste est affiché avec son nom mis en forme (« montantFacture » -> « Montant Facture »).
export const LIBELLES_RECHARGE = {
  id: 'ID',
  nomClient: 'Nom client',
  client: 'Client',
  numeroPayeur: 'N° payeur',
  numeroCashpoint: 'N° cashpoint',
  numeroRecu: 'N° reçu',
  numeroCompteur: 'N° compteur',
  caissier: 'Caissier',
  montant: 'Montant',
  frais: 'Frais',
  fraisTransaction: 'Frais transaction',
  total: 'Total',
  etat: 'Statut',
  datePaiement: 'Date paiement',
  token1: 'Token 1',
  token2: 'Token 2',
  token3: 'Token 3',
}

const VOCABULAIRE = {
  sousTitre: 'Codes de recharges, en lecture seule.',
  nombre: "Nombre d'éléments à afficher",
  unite: 'recharge',
  aucun: 'Aucune recharge.',
}

// Un clic sur une ligne ouvre le détail au format Jirakairy (logo, tous les champs reçus, bouton Ok).
const COMMUN = {
  vocabulaire: VOCABULAIRE,
  libelles: LIBELLES_RECHARGE,
  detail: 'fiche',
  fichierCsv: 'CodesRecharges.csv',
}

// Deux boutons : « Afficher » et « Afficher success » (qui ajoute success=true à l'appel).
const VARIANTES = [
  { libelle: 'Afficher', params: {} },
  { libelle: 'Afficher success', params: { success: true } },
]

export const RECHARGES_LISTE = {
  ...COMMUN,
  key: 'recharges-liste',
  label: 'Listes',
  icon: AlignJustify,
  titre: 'Liste des codes de recharges',
  path: '/api/recharges/liste',
  saisies: [],
  variantes: VARIANTES,
}

// Duplicata : l'API répond { content, totalPages, totalElements } (et non { data, totalPage, totalItem }) ;
// « normaliser » la ramène au format commun. Seul le token 3 est affiché (token1 et token2 sont masqués).
export const RECHARGES_DUPLICATA = {
  ...COMMUN,
  key: 'recharges-duplicata',
  label: 'Duplicata',
  icon: AlignJustify,
  titre: 'Demandes de duplicata',
  path: '/api/recharges/duplicata',
  saisies: [],
  vocabulaire: { ...VOCABULAIRE, sousTitre: 'Demandes de duplicata, en lecture seule.', unite: 'demande', aucun: 'Aucune demande de duplicata.' },
  libelles: { ...LIBELLES_RECHARGE, token3: 'Token' },
  masquer: ['token1', 'token2'],
  fichierCsv: 'Duplicata.csv',
  normaliser: (d) => ({ data: d?.content ?? [], totalPage: d?.totalPages ?? 0, totalItem: d?.totalElements ?? 0 }),
}

export const RECHARGES_TRIER = {
  key: 'recharges-trier',
  label: 'Trier',
  icon: LayoutGrid,
  items: [
    { ...COMMUN, key: 'recharges-annee', label: 'Année', titre: 'Recharges par année', path: '/api/recharges/annee', saisies: ['annee'], variantes: VARIANTES },
    { ...COMMUN, key: 'recharges-mois', label: 'Mois', titre: 'Recharges par mois', path: '/api/recharges/mois', saisies: ['mois', 'annee'], variantes: VARIANTES },
    { ...COMMUN, key: 'recharges-entre-dates', label: 'Entre 2 dates', titre: 'Recharges entre 2 dates', path: '/api/recharges/entre-dates', saisies: ['dateDebut', 'dateFin'], variantes: VARIANTES },
    { ...COMMUN, key: 'recharges-date-precise', label: 'Date précise', titre: 'Recharges à une date précise', path: '/api/recharges/date-precise', saisies: ['date'], variantes: VARIANTES },
  ],
}

export const RECHARGES_ENTREES = [RECHARGES_LISTE, RECHARGES_DUPLICATA, RECHARGES_TRIER]
export const RECHARGES_ITEMS = [RECHARGES_LISTE, RECHARGES_DUPLICATA, ...RECHARGES_TRIER.items]