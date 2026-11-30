import { Banknote, Receipt, Wallet, Zap } from 'lucide-react'

// ---------------------------------------------------------------- helpers de champs
const text = (name, label, o = {}) => ({ name, label, type: 'text', ...o })
const num = (name, label, o = {}) => ({ name, label, type: 'number', ...o })
const int = (name, label, o = {}) => ({ name, label, type: 'integer', ...o })
const dt = (name, label, o = {}) => ({ name, label, type: 'datetime', ...o })

/** Champs communs à tous les paiements (miroir de la classe mère Paiement côté Java). */
function commonFields(len, required = []) {
  const r = (n) => required.includes(n)
  return [
    text('nomClient', 'Nom du client', { max: len.nomClient, required: r('nomClient'), group: 'Client' }),
    text('adresse', 'Adresse', { max: len.adresse, required: r('adresse'), group: 'Client', wide: true }),
    text('refClient', 'Réf. client', { max: len.refClient, required: r('refClient'), group: 'Client' }),
    text('numeroPayeur', 'N° payeur', { max: len.numeroPayeur, required: r('numeroPayeur'), group: 'Client' }),
    text('operateur', 'Opérateur', { max: len.operateur, required: r('operateur'), group: 'Paiement' }),
    text('refTransaction', 'Réf. transaction', { max: len.refTransaction, required: r('refTransaction'), group: 'Paiement' }),
    num('frais', 'Frais (Ar)', { required: r('frais'), group: 'Paiement' }),
    num('montant', 'Montant (Ar)', { required: r('montant'), group: 'Paiement' }),
    num('total', 'Total (Ar)', { required: r('total'), group: 'Paiement' }),
    text('etat', 'État', { max: len.etat, required: r('etat'), group: 'Paiement', badge: true }),
  ]
}

// ---------------------------------------------------------------- les trois ressources
// Rôles Keycloak autorisés (en minuscules). admin et eqima voient tout.
export const DASHBOARD_ROLES = ['admin', 'eqima', 'jirama', 'aro', 'loowatt']

// Pages de la section « Gestion Kréditéo » (hors paiements). Rôles autorisés en minuscules.
export const PAGES = [
  { key: 'reste-kredit', label: 'Reste du Kredit', icon: Banknote, roles: ['admin', 'eqima'] },
]

export const RESOURCES = [
  {
    key: 'facture',
    roles: ['admin', 'eqima', 'jirama'],
    label: 'Paiements de facture',
    singular: 'paiement de facture',
    description: 'Paiements de factures encaissés par les cashpoints.',
    path: '/api/paiements-facture',
    icon: Receipt,
    filter: { param: 'numeroCashpoint', placeholder: 'Filtrer par n° cashpoint…' },
    columns: ['nomClient', 'numeroCashpoint', 'operateur', 'refFacture', 'montant', 'total', 'etat', 'dateId'],
    readOnly: [{ name: 'dateId', label: 'Date', type: 'datetime' }],
    fields: [
      ...commonFields({
        nomClient: 120, adresse: 120, refClient: 120, numeroPayeur: 20,
        operateur: 7, refTransaction: 40, etat: 10,
      }),
      text('numeroCashpoint', 'N° cashpoint', { max: 20, group: 'Cashpoint' }),
      text('caissier', 'Caissier', { max: 150, group: 'Cashpoint' }),
      text('signature', 'Signature', { max: 2, group: 'Cashpoint' }),
      text('androidId', 'Android ID', { max: 255, group: 'Cashpoint' }),
      text('latitude', 'Latitude', { max: 20, group: 'Cashpoint' }),
      text('longitude', 'Longitude', { max: 20, group: 'Cashpoint' }),
      int('idDistributeur', 'ID distributeur', { group: 'Cashpoint', raw: true }),
      int('paiementDistributeur', 'Paiement distributeur', { group: 'Cashpoint', raw: true }),
      text('refFacture', 'Réf. facture', { max: 70, group: 'Facture' }),
      dt('datePaiement', 'Date de paiement', { group: 'Facture' }),
      text('codeRecu', 'Code reçu', { max: 100, group: 'Facture' }),
      text('mois', 'Mois', { max: 30, group: 'Facture' }),
      text('annee', 'Année', { max: 20, group: 'Facture' }),
      text('anterieur', 'Antérieur', { max: 100, group: 'Facture' }),
      int('codeTemporaire', 'Code temporaire', { group: 'Facture', raw: true }),
    ],
  },
  {
    key: 'recharge',
    roles: ['admin', 'eqima', 'jirama'],
    label: 'Achats de recharge',
    singular: 'achat de recharge',
    description: 'Achats de recharge de compteur (tokens).',
    path: '/api/paiements-recharge',
    icon: Zap,
    filter: { param: 'numeroCashpoint', placeholder: 'Filtrer par n° cashpoint…' },
    columns: ['nomClient', 'numeroCashpoint', 'operateur', 'compteurCode', 'montant', 'total', 'etat', 'dateId'],
    readOnly: [{ name: 'dateId', label: 'Date', type: 'datetime' }],
    fields: [
      ...commonFields(
        {
          nomClient: 255, adresse: 255, refClient: 150, numeroPayeur: 40,
          operateur: 255, refTransaction: 170, etat: 255,
        },
        ['nomClient', 'adresse', 'refClient', 'numeroPayeur', 'operateur', 'frais', 'montant', 'etat'],
      ),
      text('numeroCashpoint', 'N° cashpoint', { max: 40, required: true, group: 'Cashpoint' }),
      text('caissier', 'Caissier', { max: 255, required: true, group: 'Cashpoint' }),
      text('signature', 'Signature', { max: 2, group: 'Cashpoint' }),
      text('androidId', 'Android ID', { max: 255, group: 'Cashpoint' }),
      num('latitude', 'Latitude', { required: true, group: 'Cashpoint', raw: true }),
      num('longitude', 'Longitude', { required: true, group: 'Cashpoint', raw: true }),
      text('idDistributeur', 'ID distributeur', { max: 255, group: 'Cashpoint' }),
      text('paiementDistributeur', 'Paiement distributeur', { max: 255, group: 'Cashpoint' }),
      text('compteurCode', 'Code compteur', { max: 150, required: true, group: 'Recharge' }),
      text('numeroRecuJirama', 'N° reçu Jirama', { max: 150, group: 'Recharge' }),
      text('token1', 'Token 1', { max: 200, group: 'Recharge' }),
      text('token2', 'Token 2', { max: 200, group: 'Recharge' }),
      text('token3', 'Token 3', { max: 200, group: 'Recharge' }),
      text('dateOperation', 'Date d\'opération', { max: 255, group: 'Recharge' }),
    ],
  },
  {
    key: 'loowatt',
    roles: ['admin', 'eqima', 'loowatt'],
    label: 'Paiements Loowatt',
    singular: 'paiement Loowatt',
    description: 'Paiements Loowatt, liés à un cashpoint (clé étrangère).',
    path: '/api/paiements-loowatt',
    icon: Wallet,
    filter: { param: 'idCashpoint', placeholder: 'Filtrer par ID cashpoint…' },
    columns: ['idCashpoint', 'nomClient', 'operateur', 'refProduit', 'montant', 'total', 'etat', 'createdDate'],
    readOnly: [
      { name: 'numeroCashpoint', label: 'N° cashpoint', type: 'text' },
      { name: 'createdDate', label: 'Créé le', type: 'datetime' },
    ],
    fields: [
      int('idCashpoint', 'ID cashpoint', { required: true, group: 'Cashpoint', raw: true }),
      ...commonFields(
        {
          nomClient: 150, adresse: 255, refClient: 100, numeroPayeur: 20,
          operateur: 50, refTransaction: 150, etat: 20,
        },
        ['operateur', 'refClient', 'etat'],
      ),
      text('cin', 'CIN', { max: 30, group: 'Loowatt' }),
      text('refProduit', 'Réf. produit', { max: 100, group: 'Loowatt' }),
      text('numeroRecu', 'N° reçu', { max: 255, group: 'Loowatt' }),
    ],
  },
]

// ---------------------------------------------------------------- conversions formulaire <-> API
/** API « 2026-11-02 10:34:06 » -> champ datetime-local « 2026-11-02T10:34 ». */
const toLocalInput = (v) => (v ? String(v).replace(' ', 'T').slice(0, 16) : '')
/** Champ datetime-local -> API « yyyy-MM-dd HH:mm:ss ». */
const toApiDate = (v) => {
  const s = v.replace('T', ' ')
  return s.length === 16 ? `${s}:00` : s
}

export function toFormValues(resource, row) {
  const values = {}
  resource.fields.forEach((f) => {
    const v = row ? row[f.name] : ''
    if (v === null || v === undefined) values[f.name] = ''
    else if (f.type === 'datetime') values[f.name] = toLocalInput(v)
    else values[f.name] = String(v)
  })
  return values
}

/** Les champs vides sont omis : à la modification, le serveur ne change que les champs envoyés. */
export function toPayload(resource, values) {
  const body = {}
  resource.fields.forEach((f) => {
    const raw = (values[f.name] ?? '').toString().trim()
    if (raw === '') return
    if (f.type === 'number') body[f.name] = Number(raw)
    else if (f.type === 'integer') body[f.name] = parseInt(raw, 10)
    else if (f.type === 'datetime') body[f.name] = toApiDate(raw)
    else body[f.name] = raw
  })
  return body
}

export function formatCell(value, type) {
  if (value === null || value === undefined || value === '') return '—'
  if (type === 'number' || type === 'integer') return Number(value).toLocaleString('fr-FR')
  return String(value)
}