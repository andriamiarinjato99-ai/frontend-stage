import { AlignJustify, LayoutGrid } from 'lucide-react'

// Section « FACTURES JIRAMA » du menu : Listes, et le groupe Trier (Année, Mois, Entre 2 dates, Date précise).
// Les données viennent de l'API cashless (/api/paiement_facture/...), relayée par notre backend (/api/jirama/factures/...).
// Rôles en minuscules ; le backend vérifie aussi.
export const JIRAMA_ROLES = ['admin', 'eqima', 'jirama']

// Titres des colonnes connues. Les colonnes viennent des champs réellement renvoyés par l'API : un champ absent de cette
// liste est affiché avec son nom mis en forme (« montantFacture » -> « Montant Facture »).
export const LIBELLES_FACTURE = {
  id: 'ID',
  nomClient: 'Nom client',
  client: 'Client',
  adresse: 'Adresse',
  numeroPayeur: 'N° payeur',
  numeroCashpoint: 'N° cashpoint',
  caissier: 'Caissier',
  operateur: 'Opérateur',
  refClient: 'Réf. client',
  refTransaction: 'Réf. transaction',
  refFacture: 'Réf. facture',
  codeRecu: 'Code reçu',
  montantFacture: 'Montant facture',
  montant: 'Montant',
  frais: 'Frais',
  fraisTransaction: 'Frais transaction',
  total: 'Total',
  mois: 'Mois',
  annee: 'Année',
  etat: 'Statut',
  datePaiement: 'Date paiement',
}

const VOCABULAIRE = {
  sousTitre: 'Factures JIRAMA, en lecture seule.',
  nombre: "Nombre d'éléments à afficher",
  unite: 'facture',
  aucun: 'Aucune facture.',
}

// La colonne « Type » vaut toujours « Facture » ; un clic sur une ligne ouvre le détail au format Jirakairy (FactureDetailModal).
const COMMUN = {
  vocabulaire: VOCABULAIRE,
  libelles: LIBELLES_FACTURE,
  colonnesPlus: [{ name: '__type', label: 'Type', constante: 'Facture' }],
  detail: 'facture',
  fichierCsv: 'Factures.csv',
}

// Deux boutons : « Afficher » et « Afficher success » (qui ajoute success=true à l'appel).
const VARIANTES = [
  { libelle: 'Afficher', params: {} },
  { libelle: 'Afficher success', params: { success: true } },
]

export const FACTURES_LISTE = {
  ...COMMUN,
  key: 'factures-liste',
  label: 'Listes',
  icon: AlignJustify,
  titre: 'Listes des factures',
  path: '/api/jirama/factures/liste',
  saisies: [],
}

export const FACTURES_TRIER = {
  key: 'factures-trier',
  label: 'Trier',
  icon: LayoutGrid,
  items: [
    { ...COMMUN, key: 'factures-annee', label: 'Année', titre: 'Factures par année', path: '/api/jirama/factures/annee', saisies: ['annee'], variantes: VARIANTES },
    { ...COMMUN, key: 'factures-mois', label: 'Mois', titre: 'Factures par mois', path: '/api/jirama/factures/mois', saisies: ['mois', 'annee'], variantes: VARIANTES },
    { ...COMMUN, key: 'factures-entre-dates', label: 'Entre 2 dates', titre: 'Factures entre 2 dates', path: '/api/jirama/factures/entre-dates', saisies: ['dateDebut', 'dateFin'], variantes: VARIANTES },
    { ...COMMUN, key: 'factures-date-precise', label: 'Date précise', titre: 'Factures à une date précise', path: '/api/jirama/factures/date-precise', saisies: ['date'], variantes: VARIANTES },
  ],
}

export const FACTURES_ENTREES = [FACTURES_LISTE, FACTURES_TRIER]
export const FACTURES_ITEMS = [FACTURES_LISTE, ...FACTURES_TRIER.items]