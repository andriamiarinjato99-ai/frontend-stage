import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react'
import { Button } from '../components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table'
import { api } from '../lib/api'
import { BUT_FACTURES, CASHPOINTS, CODES_AGENCES, niveauPerformance, nomAgence } from '../lib/agences'

// Section « Agences et Cashpoints » (lecture seule).
//
//  1. Choix d'un cashpoint (EQ-0001 à EQ-0100) ou d'une agence (230 à 257), puis « Afficher » : on charge TOUTES les
//     transactions (/api/agences/transactions) et on filtre dans le navigateur :
//       cashpoint : « caissier » commence par la valeur choisie ; agence : « refFacture » commence par le code agence.
//     On garde les paiements « success », puis on regroupe par jour (somme de montantFacture, nombre de factures).
//  2. Résumé du jour le plus récent (total, moyenne, nombre de factures, message de performance), puis deux graphiques
//     (montants, nombre de factures avec la ligne « But »), 7 jours par page avec Semaine précédente / suivante.
//  3. Top agence du jour (rafraîchi toutes les 20 s) et top cashpoint du jour (toutes les 2 min).
//  Le dernier choix affiché est relancé toutes les 2 minutes.

const DEUX_MINUTES = 120_000
const VINGT_SECONDES = 20_000
const JOURS_PAR_PAGE = 7

// Nombres en fr-FR avec « . » comme séparateur de milliers : 1234567 -> « 1.234.567 »
const milliers = (n) => Math.round(Number(n) || 0).toLocaleString('fr-FR').replace(/\s/g, '.')

const pad = (n) => String(n).padStart(2, '0')
const aujourdhui = () => {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
const jourMois = (s) => {
  const [, m, d] = String(s).split('-')
  return `${d}/${m}`
}
const jourComplet = (s) => {
  const [y, m, d] = String(s).split('-')
  return `${d}/${m}/${y}`
}

/** 42000 -> « 42k », 1250000 -> « 1,3M » */
function abrege(n) {
  const arrondi = (v) => String(Math.round(v * 10) / 10).replace('.', ',')
  if (n >= 1e6) return `${arrondi(n / 1e6)}M`
  if (n >= 1e3) return `${arrondi(n / 1e3)}k`
  return String(Math.round(n))
}

/** Transactions -> une ligne par jour { jour, montant, nombre }, le jour le plus récent en premier. */
function regrouperParJour(transactions, { type, valeur }) {
  const parJour = new Map()
  for (const t of transactions) {
    if (String(t?.etat ?? '').toLowerCase() !== 'success') continue
    const cible = type === 'cashpoint' ? t.caissier : t.refFacture
    if (!String(cible ?? '').startsWith(valeur)) continue
    const jour = String(t.datePaiement ?? '').slice(0, 10)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(jour)) continue
    const ligne = parJour.get(jour) ?? { jour, montant: 0, nombre: 0 }
    ligne.montant += Number(t.montantFacture) || 0
    ligne.nombre += 1
    parJour.set(jour, ligne)
  }
  return [...parJour.values()].sort((a, b) => (a.jour < b.jour ? 1 : -1))
}

const STYLES_PERFORMANCE = {
  risque: 'border-red-500/50 bg-red-500/10 text-red-400',
  moyenne: 'border-orange-500/50 bg-orange-500/10 text-orange-400',
  atteinte: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-400',
}
const messagePerformance = (niveau, n) => {
  const factures = `${n} facture${n > 1 ? 's' : ''}`
  if (niveau === 'risque') return `Performance à risque : ${factures} pour un objectif de ${BUT_FACTURES}.`
  if (niveau === 'moyenne') return `Performance moyenne : ${factures}, l'objectif est de ${BUT_FACTURES}.`
  return `Objectif atteint : ${factures}.`
}

// ---------------------------------------------------------------- graphique en barres (SVG, sans bibliothèque)

const W = 720
const H = 300
const MARGE = { haut: 28, droite: 16, bas: 38, gauche: 60 }

function GraphiqueJours({ titre, jours, champ, couleur, but, compact = false, unite = '' }) {
  const valeurs = jours.map((j) => j[champ])
  const haut = Math.max(1, ...valeurs, but ?? 0) * 1.12
  const largeurUtile = W - MARGE.gauche - MARGE.droite
  const hauteurUtile = H - MARGE.haut - MARGE.bas
  const pasX = largeurUtile / Math.max(jours.length, 1)
  const largeurBarre = Math.min(pasX * 0.6, 56)
  const y = (v) => MARGE.haut + hauteurUtile * (1 - v / haut)
  const format = (v) => (compact ? abrege(v) : String(Math.round(v)))
  const graduations = [0, 1, 2, 3, 4].map((i) => (haut * i) / 4)

  return (
    <div className="rounded-md border bg-card p-4">
      <h3 className="mb-2 text-sm font-semibold">{titre}</h3>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={titre}>
        {graduations.map((g) => (
          <g key={g}>
            <line x1={MARGE.gauche} x2={W - MARGE.droite} y1={y(g)} y2={y(g)} stroke="currentColor" strokeOpacity="0.12" />
            <text x={MARGE.gauche - 8} y={y(g) + 4} textAnchor="end" fontSize="11" fill="currentColor" fillOpacity="0.6">
              {format(g)}
            </text>
          </g>
        ))}

        {jours.map((j, i) => {
          const x = MARGE.gauche + pasX * i + (pasX - largeurBarre) / 2
          const v = j[champ]
          return (
            <g key={j.jour}>
              <rect
                className="week-bar"
                style={{ animationDelay: `${i * 60}ms` }}
                x={x}
                y={y(v)}
                width={largeurBarre}
                height={Math.max(y(0) - y(v), 0)}
                rx="3"
                fill={couleur}
              >
                <title>{`${jourComplet(j.jour)} : ${milliers(v)}${unite}`}</title>
              </rect>
              <text className="week-label" x={x + largeurBarre / 2} y={y(v) - 6} textAnchor="middle" fontSize="11" fill="currentColor">
                {format(v)}
              </text>
              <text x={x + largeurBarre / 2} y={H - MARGE.bas + 18} textAnchor="middle" fontSize="11" fill="currentColor" fillOpacity="0.7">
                {jourMois(j.jour)}
              </text>
            </g>
          )
        })}

        {but != null && (
          <g>
            <line x1={MARGE.gauche} x2={W - MARGE.droite} y1={y(but)} y2={y(but)} stroke="#f59e0b" strokeWidth="2" strokeDasharray="6 4" />
            <text x={W - MARGE.droite} y={y(but) - 6} textAnchor="end" fontSize="12" fontWeight="600" fill="#f59e0b">
              But : {but}
            </text>
          </g>
        )}
      </svg>
    </div>
  )
}

// ---------------------------------------------------------------- tops rafraîchis automatiquement

const paramsAgence = () => ({ date: aujourdhui() })
const paramsCashpoint = () => ({ date: aujourdhui(), top: 10 })

/** Appelle `chemin` tout de suite, puis toutes les `intervalleMs`. Un appel en cours n'est pas doublé. */
function useRafraichi(chemin, params, intervalleMs) {
  const [etat, setEtat] = useState({ data: null, erreur: '' })

  useEffect(() => {
    let annule = false
    let enCours = false
    async function lire() {
      if (enCours) return
      enCours = true
      try {
        const data = await api(chemin, { params: params() })
        if (!annule) setEtat({ data: Array.isArray(data) ? data : [], erreur: '' })
      } catch (e) {
        if (!annule) setEtat((s) => ({ ...s, erreur: e.message }))
      } finally {
        enCours = false
      }
    }
    lire()
    const id = setInterval(lire, intervalleMs)
    return () => {
      annule = true
      clearInterval(id)
    }
  }, [chemin, params, intervalleMs])

  return etat
}

function Classement({ titre, sousTitre, etat, colonnes, ligne }) {
  const { data, erreur } = etat
  return (
    <div className="space-y-2">
      <div>
        <h2 className="text-lg font-semibold">{titre}</h2>
        <p className="text-xs text-muted-foreground">{sousTitre}</p>
      </div>
      {erreur && <p className="rounded-md border border-red-500/50 bg-red-500/10 p-3 text-sm text-red-400">{erreur}</p>}
      <div className="overflow-auto rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {colonnes.map((c) => (
                <TableHead key={c.label} className={c.droite ? 'whitespace-nowrap text-right' : 'whitespace-nowrap'}>{c.label}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data === null ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={colonnes.length} className="h-20 text-center text-muted-foreground">
                  {erreur ? '—' : <Loader2 className="mx-auto size-5 animate-spin" />}
                </TableCell>
              </TableRow>
            ) : data.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={colonnes.length} className="h-20 text-center text-muted-foreground">Aucune donnée pour aujourd'hui.</TableCell>
              </TableRow>
            ) : (
              data.map((l, i) => (
                <TableRow key={i}>
                  {ligne(l, i).map((cellule, k) => (
                    <TableCell key={k} className={colonnes[k].droite ? 'whitespace-nowrap text-right' : 'whitespace-nowrap'}>{cellule}</TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- page

const selectClasse = 'block h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground'

export default function AgencesCashpointsPage() {
  const [type, setType] = useState('cashpoint')
  const [valeur, setValeur] = useState(CASHPOINTS[0])
  const [jours, setJours] = useState(null)        // null : rien n'a encore été affiché
  const [choix, setChoix] = useState(null)        // le choix actuellement affiché { type, valeur }
  const [semaine, setSemaine] = useState(0)       // 0 = les 7 jours les plus récents
  const [chargement, setChargement] = useState(false)
  const [erreur, setErreur] = useState('')

  const dernier = useRef(null)                    // dernier choix demandé, relancé toutes les 2 min
  const enCours = useRef(false)

  const topAgence = useRafraichi('/api/agences/top-agence', paramsAgence, VINGT_SECONDES)
  const topCashpoint = useRafraichi('/api/agences/top-cashpoint', paramsCashpoint, DEUX_MINUTES)

  async function charger(c, silencieux = false) {
    if (enCours.current) return
    enCours.current = true
    if (!silencieux) {
      setChargement(true)
      setErreur('')
    }
    try {
      const brut = await api('/api/agences/transactions')
      const liste = Array.isArray(brut) ? brut : brut?.data ?? []
      setJours(regrouperParJour(liste, c))
      setChoix(c)
      if (!silencieux) setSemaine(0)
      setErreur('')
    } catch (e) {
      setErreur(e.message)
    } finally {
      enCours.current = false
      setChargement(false)
    }
  }

  const chargerRef = useRef(charger)
  chargerRef.current = charger

  useEffect(() => {
    const id = setInterval(() => {
      if (dernier.current) chargerRef.current(dernier.current, true)
    }, DEUX_MINUTES)
    return () => clearInterval(id)
  }, [])

  function changerType(nouveau) {
    setType(nouveau)
    setValeur(nouveau === 'cashpoint' ? CASHPOINTS[0] : CODES_AGENCES[0])
  }

  function afficher() {
    const c = { type, valeur }
    dernier.current = c
    charger(c)
  }

  const liste = type === 'cashpoint' ? CASHPOINTS : CODES_AGENCES
  const pages = jours ? Math.max(1, Math.ceil(jours.length / JOURS_PAR_PAGE)) : 1
  const page = Math.min(semaine, pages - 1)
  const joursPage = jours ? jours.slice(page * JOURS_PAR_PAGE, (page + 1) * JOURS_PAR_PAGE).reverse() : []   // du plus ancien au plus récent
  const recent = jours?.[0]
  const niveau = recent ? niveauPerformance(recent.nombre) : null
  const nomChoix = choix ? (choix.type === 'cashpoint' ? choix.valeur : `Agence ${choix.valeur} — ${nomAgence(choix.valeur)}`) : ''

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Agences et Cashpoints</h1>
        <p className="text-sm text-muted-foreground">Performance par cashpoint ou par agence, en lecture seule.</p>
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex gap-1">
            <Button variant={type === 'cashpoint' ? undefined : 'outline'} onClick={() => changerType('cashpoint')}>Cashpoint</Button>
            <Button variant={type === 'agence' ? undefined : 'outline'} onClick={() => changerType('agence')}>Agence</Button>
          </div>
          <label className="space-y-1 text-xs text-muted-foreground">
            {type === 'cashpoint' ? 'Cashpoint' : 'Agence'}
            <select className={selectClasse} value={valeur} onChange={(e) => setValeur(e.target.value)}>
              {liste.map((v) => (
                <option key={v} value={v}>{type === 'agence' && nomAgence(v) !== v ? `${v} — ${nomAgence(v)}` : v}</option>
              ))}
            </select>
          </label>
          <Button onClick={afficher} disabled={chargement}>
            {chargement && <Loader2 className="animate-spin" />} Afficher
          </Button>
        </div>

        {erreur && <p className="rounded-md border border-red-500/50 bg-red-500/10 p-3 text-sm text-red-400">{erreur}</p>}

        {jours === null ? (
          <p className="text-sm text-muted-foreground">
            {chargement ? 'Chargement des transactions…' : 'Choisis un cashpoint ou une agence, puis clique sur Afficher.'}
          </p>
        ) : jours.length === 0 ? (
          <p className="rounded-md border bg-card p-4 text-sm text-muted-foreground">Aucune facture réussie pour {nomChoix}.</p>
        ) : (
          <>
            <div className="rounded-md border bg-card p-4">
              <p className="text-sm text-muted-foreground">
                {nomChoix} · jour le plus récent : <span className="font-medium text-foreground">{jourComplet(recent.jour)}</span>
              </p>
              <div className="mt-3 grid gap-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-muted-foreground">Total</p>
                  <p className="text-xl font-bold">{milliers(recent.montant)} Ar</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Nombre de factures</p>
                  <p className="text-xl font-bold">{milliers(recent.nombre)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Moyenne par facture</p>
                  <p className="text-xl font-bold">{milliers(recent.montant / recent.nombre)} Ar</p>
                </div>
              </div>
              <p className={`mt-4 rounded-md border p-3 text-sm font-medium ${STYLES_PERFORMANCE[niveau]}`}>
                {messagePerformance(niveau, recent.nombre)}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button variant="outline" onClick={() => setSemaine(page + 1)} disabled={page >= pages - 1}>
                <ChevronLeft /> Semaine précédente
              </Button>
              <p className="text-sm text-muted-foreground">
                {jourComplet(joursPage[0].jour)} au {jourComplet(joursPage[joursPage.length - 1].jour)} · page {page + 1} sur {pages}
              </p>
              <Button variant="outline" onClick={() => setSemaine(page - 1)} disabled={page <= 0}>
                Semaine suivante <ChevronRight />
              </Button>
            </div>

            <div key={page} className="grid gap-4 lg:grid-cols-2">
              <GraphiqueJours titre="Montants par jour (Ar)" jours={joursPage} champ="montant" couleur="#48a4d4" compact unite=" Ar" />
              <GraphiqueJours titre="Nombre de factures par jour" jours={joursPage} champ="nombre" couleur="#34d399" but={BUT_FACTURES} unite=" factures" />
            </div>
          </>
        )}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Classement
          titre="Top agence du jour"
          sousTitre="Mis à jour toutes les 20 secondes."
          etat={topAgence}
          colonnes={[{ label: 'Rang' }, { label: 'Agence' }, { label: 'Montant', droite: true }, { label: 'Factures', droite: true }]}
          ligne={(l, i) => [i + 1, nomAgence(l.agence), `${milliers(l.totalMontant)} Ar`, milliers(l.nombre)]}
        />
        <Classement
          titre="Top cashpoint du jour"
          sousTitre="Mis à jour toutes les 2 minutes."
          etat={topCashpoint}
          colonnes={[{ label: 'Rang' }, { label: 'Caissier' }, { label: 'Somme', droite: true }, { label: 'Factures', droite: true }]}
          ligne={(l, i) => [i + 1, l.caissier, `${milliers(l.somme)} Ar`, milliers(l.nombre_facture)]}
        />
      </div>
    </div>
  )
}