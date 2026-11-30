import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api'

// Graphique « Chiffre d'affaire par jour » (API externe cashless, via GET /api/dashboard/credit-journalier).
// Il montre 7 jours d'achat par page, du plus récent (à gauche) au plus ancien. « Semaine Précédente » passe aux 7
// jours plus anciens, « Semaine Suivante » revient vers les plus récents. Un clic sur une barre affiche la date et
// le chiffre d'affaires de ce jour.

const TAILLE = 7
const W = 560
const H = 340
const M = { l: 74, r: 12, t: 14, b: 70 }

const COULEUR_BARRE = '#96c8ff'
const COULEUR_SELECTION = '#ffffff'
const COULEURS_BOUTONS = { suivante: '#106099', precedente: '#0094e8' }

const nombre = (n) => Number(n || 0).toLocaleString('de-DE')   // 320000 -> « 320.000 »
const kredit = (n) => Number(n || 0).toFixed(1)                // 640 -> « 640.0 »
const ddmmyyyy = (iso) => String(iso).split('-').reverse().join('/')
const dateComplete = (iso) => {
  const [y, m, d] = String(iso).split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}

/** Pas de l'échelle verticale : au plus 5 graduations, au moins 1. */
function pas(max) {
  const brut = max / 5
  const p = Math.pow(10, Math.floor(Math.log10(brut)))
  for (const m of [1, 2, 5, 10]) {
    if (brut <= m * p) return Math.max(1, m * p)
  }
  return Math.max(1, 10 * p)
}

/** refreshKey : change à chaque rafraîchissement du dashboard (le backend garde l'API 60 s). */
export default function CreditJourChart({ refreshKey }) {
  const [page, setPage] = useState(0)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [selection, setSelection] = useState(null) // date (yyyy-MM-dd) de la barre cliquée

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setData(await api('/api/dashboard/credit-journalier', { params: { page, taille: TAILLE } }))
      setError('')
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [page])

  useEffect(() => {
    load()
  }, [load, refreshKey])

  const aller = (nouvellePage) => {
    setSelection(null)
    setPage(nouvellePage)
  }

  const jours = data?.jours ?? []
  const max = Math.max(1, ...jours.map((j) => j.chiffreAffaire))
  const graduation = pas(max)
  const haut = Math.ceil(max / graduation) * graduation
  const plotW = W - M.l - M.r
  const plotH = H - M.t - M.b
  const groupW = plotW / TAILLE
  const bw = groupW * 0.62
  const hauteur = (v) => (v / haut) * plotH
  const graduations = Array.from({ length: Math.round(haut / graduation) + 1 }, (_, i) => i * graduation)
  const choisi = jours.find((j) => j.date === selection)

  const bouton = 'rounded-md px-4 py-2 text-sm font-medium text-white transition-colors hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40'

  return (
    <section className="animate-fade-in overflow-hidden rounded-md bg-card text-center shadow-md">
      <div className="border-b border-white/10 px-4 py-4">
        <h2 className="text-xl font-semibold">Chiffre d'affaire par jour</h2>
        <p className="mt-2 flex justify-center gap-5 text-sm">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-8 rounded-sm" style={{ background: COULEUR_BARRE }} />
            Chiffre d'affaire par jour
          </span>
        </p>
      </div>

      <div className="px-3 pt-4">
        {error && (
          <p className="mb-3 rounded-md border border-red-500/50 bg-red-500/10 p-3 text-sm text-red-400">{error}</p>
        )}
        {!data && !error && <p className="py-16 text-sm text-muted-foreground">Chargement…</p>}
        {data && jours.length === 0 && !error && (
          <p className="py-16 text-sm text-muted-foreground">Aucun achat de crédit.</p>
        )}
        {data && jours.length > 0 && (
          <svg key={page} viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Chiffre d'affaire par jour">
            {/* graduations horizontales */}
            {graduations.map((g) => {
              const y = M.t + plotH - hauteur(g)
              return (
                <g key={g}>
                  <line x1={M.l} x2={W - M.r} y1={y} y2={y} className="stroke-white/10" />
                  <text x={M.l - 8} y={y + 4} textAnchor="end" className="fill-foreground text-[11px]">
                    {nombre(g)}
                  </text>
                </g>
              )
            })}

            {/* barres : un clic affiche la date et le chiffre d'affaires du jour */}
            {jours.map((j, i) => {
              const centre = M.l + i * groupW + groupW / 2
              const h = hauteur(j.chiffreAffaire)
              const y = M.t + plotH - h
              const actif = j.date === selection
              const choisir = () => setSelection(actif ? null : j.date)
              return (
                <g key={j.date}>
                  <rect
                    x={centre - bw / 2}
                    y={y}
                    width={bw}
                    height={h}
                    rx={2}
                    fill={COULEUR_BARRE}
                    stroke={actif ? COULEUR_SELECTION : 'none'}
                    strokeWidth={2}
                    className="week-bar cursor-pointer"
                    style={{ animationDelay: `${i * 70}ms`, opacity: selection && !actif ? 0.55 : 1 }}
                    role="button"
                    tabIndex={0}
                    aria-label={`${ddmmyyyy(j.date)} : ${nombre(j.chiffreAffaire)} Ar`}
                    onClick={choisir}
                    onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && choisir()}
                  >
                    <title>{`${ddmmyyyy(j.date)} : ${nombre(j.chiffreAffaire)} Ar`}</title>
                  </rect>
                  <text
                    x={centre}
                    y={H - M.b + 16}
                    textAnchor="end"
                    transform={`rotate(-25 ${centre} ${H - M.b + 16})`}
                    className={`${actif ? 'font-semibold' : ''} fill-foreground text-[11px]`}
                  >
                    {ddmmyyyy(j.date)}
                  </text>
                </g>
              )
            })}
          </svg>
        )}

        {/* détail du jour cliqué */}
        {data && jours.length > 0 && (
          <div className="mx-1 mt-1 min-h-14 rounded-md border border-white/10 bg-background/40 px-3 py-2 text-sm">
            {choisi ? (
              <>
                <p className="font-semibold capitalize">{dateComplete(choisi.date)}</p>
                <p className="mt-1">
                  Chiffre d'affaires du jour : <span className="font-semibold text-eqima-green">{nombre(choisi.chiffreAffaire)} Ar</span>
                  <span className="mx-2 text-muted-foreground">·</span>
                  Kredit : <span className="font-semibold">{kredit(choisi.kredit)}</span>
                </p>
              </>
            ) : (
              <p className="py-2 text-muted-foreground">Clique sur une barre pour voir la date et le chiffre d'affaires du jour.</p>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2 px-4 pb-5 pt-3">
        <button
          type="button"
          className={bouton}
          style={{ backgroundColor: COULEURS_BOUTONS.suivante }}
          onClick={() => aller(page - 1)}
          disabled={page <= 0 || loading}
        >
          Semaine Suivante
        </button>
        <button
          type="button"
          className={bouton}
          style={{ backgroundColor: COULEURS_BOUTONS.precedente }}
          onClick={() => aller(page + 1)}
          disabled={!data || (page + 1) * TAILLE >= data.total || loading}
        >
          Semaine Précédente
        </button>
      </div>
    </section>
  )
}