import { CreditCard, LayoutGrid, ShoppingBasket, ShoppingCart, Zap } from 'lucide-react'

// Menu « GESTION KREDITEO » : Achat Kredit (3 pages) et Achat en détail (3 pages).
// Les données viennent de l'API cashless, relayée par notre backend (/api/kredit/...). Rôles en minuscules ;
// le backend vérifie aussi.
export const KREDIT_ROLES = ['admin', 'eqima']

/** Choix « nombre d'achats à afficher » ; 200000 = « Tous » (l'API le comprend ainsi). */
export const NOMBRES_ITEMS = [
  { valeur: 10, libelle: '10' },
  { valeur: 100, libelle: '100' },
  { valeur: 1000, libelle: '1000' },
  { valeur: 2000, libelle: '2000' },
  { valeur: 200000, libelle: 'Tous' },
]

// Colonnes : { name: champ JSON, label: titre affiché, type: 'montant' = séparateur de milliers (espace), 0 décimale }
const OPERATION = { name: 'id', label: 'N° Opération' }
const OPERATION_ID = { name: 'id', label: 'ID' }
const QUANTITE = { name: 'sommeEntree', label: 'Quantité' }
const MONTANT = { name: 'montantPaye', label: 'Montant Payé', type: 'montant' }
const DATE_ACHAT = { name: 'dateAchat', label: "Date d'achat" }

const COLONNES_GENERALE = [OPERATION, QUANTITE, MONTANT, DATE_ACHAT]
const COLONNES_CASHPOINT = [
  OPERATION,
  { name: 'nomCashpoint', label: 'Nom Cashpoint' },
  { name: 'idCashpoint', label: 'Id Cashpoint' },
  QUANTITE,
  MONTANT,
  DATE_ACHAT,
]
const COLONNES_DETAIL = [
  OPERATION,
  { name: 'entree', label: 'Quantité' },
  MONTANT,
  { name: 'refTransaction', label: 'Ref Transaction' },
  DATE_ACHAT,
]

// saisies : champs à renseigner avant « Afficher » (idCashpoint, dateDebut + dateFin, ou date)
export const KREDIT_GROUPS = [
  {
    key: 'achat-kredit',
    label: 'Achat Kredit',
    icon: ShoppingCart,
    items: [
      { key: 'kredit-generale', label: 'Générale', titre: 'Achat Kredit Générale', path: '/api/kredit/achat-generale', colonnes: COLONNES_GENERALE, saisies: [] },
      { key: 'kredit-cashpoints', label: 'Par CashPoints', titre: 'Achat par Cashpoint', path: '/api/kredit/achat-cashpoints', colonnes: COLONNES_CASHPOINT, saisies: [] },
      { key: 'kredit-cashpoint-unique', label: 'Par CashPoints unique', titre: 'Achat par Cashpoint unique', path: '/api/kredit/achat-cashpoint-unique', colonnes: COLONNES_CASHPOINT, saisies: ['idCashpoint'] },
    ],
  },
  {
    key: 'achat-detail',
    label: 'Achat en détail',
    icon: ShoppingBasket,
    items: [
      { key: 'kredit-liste', label: 'Listes', titre: 'Listes des achats', path: '/api/kredit/liste', colonnes: COLONNES_DETAIL, saisies: [] },
      { key: 'kredit-entre-dates', label: 'Entre 2 dates', titre: 'Entre 2 dates', path: '/api/kredit/entre-dates', colonnes: COLONNES_DETAIL, saisies: ['dateDebut', 'dateFin'] },
      { key: 'kredit-date-precise', label: 'Par date précise', titre: 'Date précise', path: '/api/kredit/date-precise', colonnes: COLONNES_DETAIL, saisies: ['date'] },
    ],
  },
]

// ----------------------------------------------------------------------------------------------------------------
// Consommations, Kredit entrant et Trier (même menu « Gestion Kréditéo », autres API cashless).
// Ordre du menu, comme sur la capture : groupes Achat Kredit et Achat en détail, Consommations, Reste du Kredit
// (page déjà existante), Kredit entrant, puis le groupe Trier.

// Les consommations arrivent en TABLEAU JSON DIRECT (pas de { data, totalPage, totalItem }) : pas de pagination serveur,
// le tableau est paginé dans le navigateur. type 'consommation' = page ConsommationsPage (les autres : AchatKreditPage).
const COLONNES_CONSOMMATION = [
  { name: 'idCashpoint', label: 'Id' },
  { name: 'nomCashpoint', label: 'Nom Cashpoint' },
  { name: 'creditConsomme', label: 'Crédits consommés' },
  { name: 'daty', label: 'Date' },
]

export const KREDIT_CONSOMMATIONS = {
  key: 'kredit-consommations',
  type: 'consommation',
  mode: 'toutes',   // se charge seule à l'ouverture, avec le graphique « Total des consommations par jour en Kredit »
  label: 'Consommations',
  icon: Zap,
  titre: 'Toutes les consommations',
  path: '/api/kredit/consommations',
  pathGraphique: '/api/kredit/consommations-journalier',
  colonnes: COLONNES_CONSOMMATION,
  saisies: [],
}

// Kredit entrant : même relais que « Listes » (liste-entree), avec 10 colonnes et un choix de plus (3000)
export const KREDIT_ENTRANT = {
  key: 'kredit-entrant',
  label: 'Kredit entrant',
  icon: CreditCard,
  titre: 'Toutes les kredits',
  path: '/api/kredit/liste',
  colonnes: [
    OPERATION_ID,
    { name: 'idCashpoint', label: 'ID Cashpoint' },
    { name: 'nomCashpoint', label: 'Nom Cashpoint' },
    { name: 'entree', label: 'Entrée' },
    { name: 'sortie', label: 'Sortie' },
    MONTANT,
    { name: 'numeroPaiement', label: 'Numéro Paiement' },
    { name: 'refTransaction', label: 'Référence Transaction' },
    { name: 'operateur', label: 'Opérateur' },
    { name: 'dateAchat', label: 'Date Achat' },
  ],
  saisies: [],
  nombres: [...NOMBRES_ITEMS.slice(0, 4), { valeur: 3000, libelle: '3000' }, NOMBRES_ITEMS[4]],
  fichierCsv: 'KreditEntrant.csv',
}

export const KREDIT_TRIER = {
  key: 'trier',
  label: 'Trier',
  icon: LayoutGrid,
  items: [
    {
      key: 'trier-date-precise',
      type: 'consommation',
      mode: 'date-precise',
      label: 'Date précise',
      titre: 'Consommations date précise',
      path: '/api/kredit/consommations-date-precise',
      colonnes: COLONNES_CONSOMMATION,
      saisies: ['date'],
    },
    {
      key: 'trier-entre-dates',
      type: 'consommation',
      mode: 'entre-dates',
      label: 'Entre 2 dates',
      titre: 'Consommations entre 2 dates',
      path: '/api/kredit/consommations-entre-dates',
      colonnes: COLONNES_CONSOMMATION,
      saisies: ['dateDebut', 'dateFin'],
    },
  ],
}

/** Entrées du menu avant et après « Reste du Kredit » (page déjà existante, fournie par le menu). */
export const KREDIT_AVANT_RESTE = [KREDIT_CONSOMMATIONS]
export const KREDIT_APRES_RESTE = [KREDIT_ENTRANT, KREDIT_TRIER]

export const KREDIT_ITEMS = [
  ...KREDIT_GROUPS.flatMap((g) => g.items),
  KREDIT_CONSOMMATIONS,
  KREDIT_ENTRANT,
  ...KREDIT_TRIER.items,
]