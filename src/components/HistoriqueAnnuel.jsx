import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api'

// Bloc « Historique Year to day » de l'accueil : une année au choix (bouton « Afficher »), avec à gauche le tableau
// mensuel, à droite « Somme des transactions », « Nombre de transactions » et le graphique des montants par mois
// (factures et recharges). Données : GET /api/dashboard/historique-annuel (API externe recharge, via le backend).
// Réservé au rôle eqima (le backend refuse les autres).

const MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre']
const MOIS_COURTS = ['Janv', 'Févr', 'Mars', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sept', 'Oct', 'Nov', 'Déc']

const COULEUR_FACTURE = '#f8c8c0'   // rose : « Evolution de la facture »
const COULEUR_RECHARGE = '#06c1f1'  // cyan : « Evolution Code de Recharge »

// L'année en cours est la première de la liste et celle qui s'affiche d'emblée, même avant la réponse de l'API.
const ANNEE_COURANTE = new Date().getFullYear()
const ANNEES_PAR_DEFAUT = Array.from({ length: 6 }, (_, i) => ANNEE_COURANTE - i)   // 2026, 2025, 2024…

const entier = (n) => Math.round(Number(n || 0)).toLocaleString('de-DE')   // 4643352337.4 -> « 4.643.352.337 »

/** 400000000 -> « 400M », 1500 -> « 1,5k » (axe du graphique) */
function abrege(n) {
  const arrondi = (v) => String(Math.round(v * 10) / 10).replace('.', ',')
  if (n >= 1e6) return `${arrondi(n / 1e6)}M`
  if (n >= 1e3) return `${arrondi(n / 1e3)}k`
  return String(n)
}

/** Pas de l'échelle verticale : au plus 6 graduations (échelle plus fine, les montants se chiffrent en centaines de millions). */
function pas(max) {
  const brut = max / 6
  const p = Math.pow(10, Math.floor(Math.log10(brut)))
  for (const m of [1, 2, 5, 10]) {
    if (brut <= m * p) return Math.max(1, m * p)
  }
  return Math.max(1, 10 * p)
}

const TH = 'sticky top-0 z-10 h-12 bg-card px-3 align-middle text-xs font-medium text-muted-foreground'
const TD = 'whitespace-nowrap px-3 py-2.5 align-middle'

/** Barres groupées : montant des factures et des recharges pour chacun des 12 mois (un mois absent laisse un vide). */
function GraphiqueMontants({ mois }) {
  const W = 560
  const H = 300
  const M = { l: 58, r: 10, t: 12, b: 34 }
  const parMois = new Map(mois.map((m) => [m.mois, m]))
  const max = Math.max(1, ...mois.flatMap((m) => [m.montantFacture, m.montantRecharge]))
  const graduation = pas(max)
  const haut = Math.ceil(max / graduation) * graduation
  const plotW = W - M.l - M.r
  const plotH = H - M.t - M.b
  const groupW = plotW / 12
  const bw = groupW * 0.34
  const hauteur = (v) => (v / haut) * plotH
  const graduations = Array.from({ length: Math.round(haut / graduation) + 1 }, (_, i) => i * graduation)

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Montant des factures et des recharges par mois">
      {graduations.map((g) => {
        const y = M.t + plotH - hauteur(g)
        return (
          <g key={g}>
            <line x1={M.l} x2={W - M.r} y1={y} y2={y} className="stroke-white/10" />
            <text x={M.l - 8} y={y + 4} textAnchor="end" className="fill-foreground text-[11px]">{abrege(g)}</text>
          </g>
        )
      })}
      {MOIS_COURTS.map((nom, i) => {
        const m = parMois.get(i + 1)
        const centre = M.l + i * groupW + groupW / 2
        const barres = m
          ? [
              { cle: 'facture', nom: 'Facture', valeur: m.montantFacture, couleur: COULEUR_FACTURE, x: centre - bw - 1 },
              { cle: 'recharge', nom: 'Recharge', valeur: m.montantRecharge, couleur: COULEUR_RECHARGE, x: centre + 1 },
            ]
          : []
        return (
          <g key={nom}>
            {barres.map((b, k) => {
              const h = hauteur(b.valeur)
              return (
                <rect
                  key={b.cle}
                  x={b.x}
                  y={M.t + plotH - h}
                  width={bw}
                  height={h}
                  rx={2}
                  fill={b.couleur}
                  className="week-bar"
                  style={{ animationDelay: `${i * 50 + k * 30}ms` }}
                >
                  <title>{`${b.nom} - ${MOIS[i]} : ${entier(b.valeur)} Ar`}</title>
                </rect>
              )
            })}
            <text x={centre} y={H - M.b + 18} textAnchor="middle" className="fill-foreground text-[11px]">{nom}</text>
          </g>
        )
      })}
    </svg>
  )
}

/** refreshKey : change à chaque rafraîchissement du dashboard (le backend garde l'API 60 s). */
export default function HistoriqueAnnuel({ refreshKey }) {
  const [annee, setAnnee] = useState(String(ANNEE_COURANTE))   // année affichée : l'année en cours au départ
  const [choix, setChoix] = useState(String(ANNEE_COURANTE))   // année sélectionnée dans la liste, appliquée au clic sur « Afficher »
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setData(await api('/api/dashboard/historique-annuel', { params: { annee } }))
      setError('')
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [annee])

  useEffect(() => {
    load()
  }, [load, refreshKey])

  const mois = data?.mois ?? []
  const lignes = [...mois].reverse()   // tableau : du plus récent au plus ancien

  return (
    <section className="animate-fade-in overflow-hidden rounded-md bg-card shadow-md">
      <div className="flex flex-wrap items-center gap-3 border-b border-white/10 px-4 py-4">
        <h2 className="text-xl font-semibold">Historique Year to day</h2>
        <label className="ml-auto flex items-center gap-2 text-sm font-semibold">
          Veuillez choisir l'année :
          <select
            className="h-9 rounded-md border border-input bg-background px-3 text-sm font-normal text-foreground"
            value={choix}
            onChange={(e) => setChoix(e.target.value)}
            disabled={loading}
          >
            {(data?.annees ?? ANNEES_PAR_DEFAUT).map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={() => setAnnee(choix)}
          disabled={loading}
          className="rounded-md bg-eqima-orange px-4 py-2 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-50"
        >
          Afficher
        </button>
      </div>

      {error && (
        <p className="m-4 rounded-md border border-red-500/50 bg-red-500/10 p-3 text-sm text-red-400">{error}</p>
      )}
      {!data && !error && <p className="py-12 text-center text-sm text-muted-foreground">Chargement…</p>}

      {data && (
        <div className="grid gap-5 p-4 lg:grid-cols-2">
          {/* tableau mensuel : défile si les 12 mois ne tiennent pas, en-tête toujours visible */}
          <div className="max-h-[30rem] overflow-auto rounded-md border border-white/10">
            <table className="w-full caption-bottom text-sm">
              <thead>
                <tr className="border-b">
                  <th className={`${TH} text-left`}>Mois</th>
                  <th className={`${TH} text-right`}>CP</th>
                  <th className={`${TH} text-right`}>Moyenne CP</th>
                  <th className={`${TH} text-right`}>Nb Factures</th>
                  <th className={`${TH} text-right`}>Nb Recharges</th>
                  <th className={`${TH} text-right`}>Nb Total</th>
                  <th className={`${TH} text-right`}>Montant Facture</th>
                  <th className={`${TH} text-right`}>Montant Recharge</th>
                  <th className={`${TH} text-right`}>Montant Total</th>
                </tr>
              </thead>
              <tbody>
                {lignes.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="h-20 text-center text-muted-foreground">Aucune transaction pour {data.annee}.</td>
                  </tr>
                ) : (
                  lignes.map((l) => (
                    <tr key={`${l.annee}-${l.mois}`} className="border-b transition-colors hover:bg-muted/50">
                      <td className={TD}>{MOIS[l.mois - 1] ?? l.mois}</td>
                      <td className={`${TD} text-right`}>{entier(l.cp)}</td>
                      <td className={`${TD} text-right`}>{entier(l.moyenneCp)}</td>
                      <td className={`${TD} text-right`}>{entier(l.nbFactures)}</td>
                      <td className={`${TD} text-right`}>{entier(l.nbRecharges)}</td>
                      <td className={`${TD} text-right`}>{entier(l.nbTotal)}</td>
                      <td className={`${TD} text-right`}>{entier(l.montantFacture)}</td>
                      <td className={`${TD} text-right`}>{entier(l.montantRecharge)}</td>
                      <td className={`${TD} text-right`}>{entier(l.montantTotal)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* totaux de l'année puis graphique des montants */}
          <div className="text-center">
            <p className="text-lg font-semibold">Somme des transactions :</p>
            <p className="mb-4 mt-1 text-3xl font-bold text-eqima-orange">{entier(data.sommeTransactions)} Ar</p>
            <p className="text-lg font-semibold">Nombre de transactions :</p>
            <p className="mb-4 mt-1 text-3xl font-bold text-eqima-green">{entier(data.nombreTransactions)}</p>

            <p className="mb-1 flex flex-wrap justify-center gap-5 text-sm font-semibold">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-3 w-8 rounded-sm" style={{ background: COULEUR_RECHARGE }} />
                Evolution Code de Recharge
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-3 w-8 rounded-sm" style={{ background: COULEUR_FACTURE }} />
                Evolution de la facture
              </span>
            </p>
            <GraphiqueMontants key={data.annee} mois={mois} />
          </div>
        </div>
      )}
    </section>
  )
}