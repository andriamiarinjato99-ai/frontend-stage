import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api'

// Graphique hebdomadaire en barres groupées (2 ou 3 séries par jour), avec les boutons Semaine Précédente / Suivante.
// Une « semaine » = 7 jours consécutifs, le plus récent (hier) à gauche. Le jour en cours n'est pas affiché : il est déjà dans
// les cartes du haut de l'accueil. Un appel à GET /api/dashboard/semaine. Dessiné en SVG : aucune bibliothèque à installer.
//
// Props :
//   titre      titre de la carte
//   series     [{ champ, nom, couleur }, …] : champs lus dans chaque jour de la réponse
//   unite      suffixe des valeurs dans l'info-bulle (ex. « Ar »)
//   boutons    { suivante, precedente } : couleurs des deux boutons (par défaut vert et teal)
//   compact    true : valeurs abrégées sur l'axe et au-dessus des barres (42k, 1,2M), pour les montants
//   refreshKey change à chaque rafraîchissement du dashboard (minuterie ou événement en direct) -> rechargement

const JOURS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']
/** « 2026-12-16 » -> « Mer » (le jour de la semaine de la date, quelle que soit sa place dans le graphique) */
const nomJour = (s) => {
  const [y, m, d] = String(s).split('-').map(Number)
  return JOURS[(new Date(y, m - 1, d).getDay() + 6) % 7]
}

const W = 720
const H = 320

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const jourMois = (s) => {
  const [, m, d] = String(s).split('-')
  return `${d}/${m}`
}
const complet = (s) => {
  const [y, m, d] = String(s).split('-')
  return `${d}/${m}/${y}`
}
const entier = (n) => Number(n || 0).toLocaleString('de-DE') // 6100547 -> « 6.100.547 »

/** 42000 -> « 42k », 1250000 -> « 1,3M » */
function abrege(n) {
  const arrondi = (v) => String(Math.round(v * 10) / 10).replace('.', ',')
  if (n >= 1e6) return `${arrondi(n / 1e6)}M`
  if (n >= 1e3) return `${arrondi(n / 1e3)}k`
  return String(n)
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

function Legende({ couleur, texte }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="inline-block size-3 rounded-sm" style={{ background: couleur }} />
      {texte}
    </span>
  )
}

export default function WeekChart({ titre, series, unite = '', compact = false, boutons, refreshKey }) {
  const [decalage, setDecalage] = useState(0) // 0 = les 7 jours qui finissent hier, -1 = les 7 d'avant…
  const [semaine, setSemaine] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const d = new Date()
      d.setDate(d.getDate() - 1 + decalage * 7) // dernier jour de la période : hier, puis 7 jours de moins à chaque « précédente »
      setSemaine(await api('/api/dashboard/semaine', { params: { date: iso(d) } }))
      setError('')
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [decalage])

  useEffect(() => {
    load()
  }, [load, refreshKey])

  const M = { l: compact ? 60 : 48, r: 16, t: 22, b: 52 }
  const jours = semaine?.jours ?? []
  const max = Math.max(1, ...jours.flatMap((j) => series.map((s) => Number(j[s.champ]) || 0)))
  const graduation = pas(max)
  const haut = Math.ceil(max / graduation) * graduation
  const plotW = W - M.l - M.r
  const plotH = H - M.t - M.b
  const groupW = plotW / 7
  const n = Math.max(series.length, 1)
  const ecart = n > 2 ? 4 : 6
  const bw = Math.min(28, (groupW - 12) / (n + 0.6))
  const largeurGroupe = n * bw + (n - 1) * ecart
  const hauteur = (v) => (v / haut) * plotH
  const graduations = Array.from({ length: Math.round(haut / graduation) + 1 }, (_, i) => i * graduation)
  const etiquette = (v) => (compact ? abrege(v) : String(v))

  const bouton = 'rounded-md px-4 py-2 text-sm font-medium text-white transition-colors disabled:cursor-not-allowed disabled:opacity-40'

  return (
    <section className="animate-fade-in overflow-hidden rounded-md bg-card text-center shadow-md">
      <div className="border-b border-white/10 px-4 py-4">
        <h2 className="text-xl font-semibold">{titre}</h2>
        {semaine && (
          <p className="mt-1 text-sm text-muted-foreground">
            Semaine du {complet(semaine.debut)} au {complet(semaine.fin)}
          </p>
        )}
        <p className="mt-2 flex justify-center gap-5 text-sm">
          {series.map((s) => (
            <Legende key={s.champ} couleur={s.couleur} texte={s.nom} />
          ))}
        </p>
      </div>

      <div className="px-3 pt-4">
        {error && (
          <p className="mb-3 rounded-md border border-red-500/50 bg-red-500/10 p-3 text-sm text-red-400">{error}</p>
        )}
        {!semaine && !error && <p className="py-16 text-sm text-muted-foreground">Chargement…</p>}
        {semaine && (
          <svg key={semaine.debut} viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={titre}>
            {/* graduations horizontales */}
            {graduations.map((g) => {
              const y = M.t + plotH - hauteur(g)
              return (
                <g key={g}>
                  <line x1={M.l} x2={W - M.r} y1={y} y2={y} className="stroke-white/10" />
                  <text x={M.l - 8} y={y + 4} textAnchor="end" className="fill-muted-foreground text-[11px]">
                    {etiquette(g)}
                  </text>
                </g>
              )
            })}

            {/* barres */}
            {jours.map((j, i) => {
              const centre = M.l + i * groupW + groupW / 2
              const barres = series.map((s, k) => ({
                ...s,
                valeur: Number(j[s.champ]) || 0,
                rang: k,
                x: centre - largeurGroupe / 2 + k * (bw + ecart),
              }))
              return (
                <g key={j.date}>
                  {barres.map((b) => {
                    const h = hauteur(b.valeur)
                    const y = M.t + plotH - h
                    return (
                      <g key={b.champ}>
                        <rect
                          x={b.x}
                          y={y}
                          width={bw}
                          height={h}
                          rx={3}
                          fill={b.couleur}
                          className="week-bar"
                          style={{ animationDelay: `${i * 70 + b.rang * 40}ms` }}
                        >
                          <title>{`${b.nom} le ${jourMois(j.date)} : ${entier(b.valeur)}${unite ? ` ${unite}` : ''}`}</title>
                        </rect>
                        {b.valeur > 0 && (
                          <text
                            x={b.x + bw / 2}
                            y={y - 5}
                            textAnchor="middle"
                            className="week-label fill-foreground text-[11px] font-semibold"
                            style={{ animationDelay: `${i * 70 + b.rang * 40 + 450}ms` }}
                          >
                            {etiquette(b.valeur)}
                          </text>
                        )}
                      </g>
                    )
                  })}
                  <text
                    x={centre}
                    y={H - M.b + 20}
                    textAnchor="middle"
                    className="fill-foreground text-[12px]"
                  >
                    {nomJour(j.date)}
                  </text>
                  <text x={centre} y={H - M.b + 36} textAnchor="middle" className="fill-muted-foreground text-[11px]">
                    {jourMois(j.date)}
                  </text>
                </g>
              )
            })}
          </svg>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2 px-4 pb-5 pt-2">
        <button
          type="button"
          className={`${bouton} ${boutons ? 'hover:brightness-110' : 'bg-emerald-600 hover:bg-emerald-500'}`}
          style={boutons ? { backgroundColor: boutons.suivante } : undefined}
          onClick={() => setDecalage(decalage + 1)}
          disabled={decalage >= 0 || loading}
        >
          Semaine Suivante
        </button>
        <button
          type="button"
          className={`${bouton} ${boutons ? 'hover:brightness-110' : 'bg-teal-600 hover:bg-teal-500'}`}
          style={boutons ? { backgroundColor: boutons.precedente } : undefined}
          onClick={() => setDecalage(decalage - 1)}
          disabled={loading}
        >
          Semaine Précédente
        </button>
      </div>
    </section>
  )
}