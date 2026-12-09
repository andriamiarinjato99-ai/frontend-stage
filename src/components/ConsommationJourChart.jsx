import { useMemo, useState } from 'react'

// Graphique « Total des consommations par jour en Kredit » (courbe) : les consommations de chaque date sont additionnées,
// puis on affiche 30 jours à la fois. « Mois Précédent » remonte de 30 jours, « Mois Suivant » redescend vers les plus
// récents. Données : GET /api/kredit/consommations-journalier (champs daty et creditConsomme), via le backend.

const PAR_PAGE = 30
const W = 560
const H = 330
const M = { l: 74, r: 18, t: 16, b: 66 }
const COULEUR_COURBE = '#96c8ff'
const COULEURS_BOUTONS = { suivant: '#106099', precedent: '#0094e8' }   // comme le graphe « Chiffre d'affaire par jour »

const nombre = (n) => Number(n || 0).toLocaleString('de-DE', { maximumFractionDigits: 1 })
const ddmm = (iso) => (/^\d{4}-\d{2}-\d{2}/.test(iso) ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : iso)
const ddmmyyyy = (iso) => (/^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(0, 10).split('-').reverse().join('/') : iso)

/** Pas de l'échelle verticale : au plus 5 graduations, au moins 1. */
function pas(max) {
  const brut = max / 5
  const p = Math.pow(10, Math.floor(Math.log10(brut)))
  for (const m of [1, 2, 5, 10]) {
    if (brut <= m * p) return Math.max(1, m * p)
  }
  return Math.max(1, 10 * p)
}

/** [{ daty, creditConsomme }] -> [{ date, total }] : total par date, de la plus ancienne à la plus récente. */
function agreger(lignes) {
  const parDate = new Map()
  lignes.forEach((l) => {
    const date = String(l.daty ?? '').trim()
    if (!date) return
    const valeur = parseFloat(l.creditConsomme)
    parDate.set(date, (parDate.get(date) ?? 0) + (Number.isFinite(valeur) ? valeur : 0))
  })
  const liste = [...parDate.entries()].map(([date, total]) => ({ date, total }))
  // Dates au format yyyy-MM-dd : tri chronologique. Sinon on garde l'ordre de l'API.
  if (liste.every((e) => /^\d{4}-\d{2}-\d{2}/.test(e.date))) liste.sort((a, b) => a.date.localeCompare(b.date))
  return liste
}

/** donnees : tableau renvoyé par l'API (null = pas encore chargé) ; erreur : message à afficher si le chargement a échoué. */
export default function ConsommationJourChart({ donnees, erreur }) {
  const [page, setPage] = useState(0)   // 0 = les 30 derniers jours
  const totaux = useMemo(() => agreger(donnees ?? []), [donnees])
  const nbPages = Math.max(1, Math.ceil(totaux.length / PAR_PAGE))
  const fin = totaux.length - page * PAR_PAGE
  const jours = totaux.slice(Math.max(0, fin - PAR_PAGE), fin)

  const max = Math.max(1, ...jours.map((j) => j.total))
  const graduation = pas(max)
  const haut = Math.ceil(max / graduation) * graduation
  const plotW = W - M.l - M.r
  const plotH = H - M.t - M.b
  const x = (i) => M.l + (jours.length <= 1 ? plotW / 2 : (i * plotW) / (jours.length - 1))
  const y = (v) => M.t + plotH - (v / haut) * plotH
  const graduations = Array.from({ length: Math.round(haut / graduation) + 1 }, (_, i) => i * graduation)
  const cadence = jours.length > 16 ? 2 : 1   // une date sur deux quand il y en a beaucoup

  const bouton = 'rounded-md px-4 py-2 text-sm font-medium text-white transition-colors hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40'

  return (
    <section className="animate-fade-in overflow-hidden rounded-md bg-card text-center shadow-md">
      <div className="border-b border-white/10 px-4 py-4">
        <h2 className="text-xl font-semibold">Total des consommations par jour en Kredit</h2>
        <p className="mt-2 flex justify-center text-sm">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-8 rounded-sm" style={{ background: COULEUR_COURBE }} />
            Total des consommations par jour en Kredit
          </span>
        </p>
      </div>

      <div className="px-3 pt-4">
        {erreur && <p className="mb-3 rounded-md border border-red-500/50 bg-red-500/10 p-3 text-sm text-red-400">{erreur}</p>}
        {!donnees && !erreur && <p className="py-16 text-sm text-muted-foreground">Chargement…</p>}
        {donnees && jours.length === 0 && <p className="py-16 text-sm text-muted-foreground">Aucune consommation.</p>}
        {jours.length > 0 && (
          <svg key={page} viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Total des consommations par jour en Kredit">
            {graduations.map((g) => (
              <g key={g}>
                <line x1={M.l} x2={W - M.r} y1={y(g)} y2={y(g)} className="stroke-white/10" />
                <text x={M.l - 8} y={y(g) + 4} textAnchor="end" className="fill-foreground text-[11px]">{nombre(g)}</text>
              </g>
            ))}

            <polyline
              fill="none"
              stroke={COULEUR_COURBE}
              strokeWidth={2.5}
              strokeLinejoin="round"
              strokeLinecap="round"
              points={jours.map((j, i) => `${x(i)},${y(j.total)}`).join(' ')}
              className="week-label"
            />
            {jours.map((j, i) => (
              <g key={j.date}>
                <circle cx={x(i)} cy={y(j.total)} r={4} fill={COULEUR_COURBE} className="week-label" style={{ animationDelay: `${i * 15}ms` }}>
                  <title>{`${ddmmyyyy(j.date)} : ${nombre(j.total)} Kredit`}</title>
                </circle>
                {i % cadence === 0 && (
                  <text
                    x={x(i)}
                    y={H - M.b + 16}
                    textAnchor="end"
                    transform={`rotate(-45 ${x(i)} ${H - M.b + 16})`}
                    className="fill-foreground text-[10px]"
                  >
                    {ddmm(j.date)}
                  </text>
                )}
              </g>
            ))}
          </svg>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2 px-4 pb-5 pt-3">
        <button
          type="button"
          className={bouton}
          style={{ backgroundColor: COULEURS_BOUTONS.suivant }}
          onClick={() => setPage(page - 1)}
          disabled={page <= 0}
        >
          Mois Suivant
        </button>
        <button
          type="button"
          className={bouton}
          style={{ backgroundColor: COULEURS_BOUTONS.precedent }}
          onClick={() => setPage(page + 1)}
          disabled={page >= nbPages - 1}
        >
          Mois Précédent
        </button>
      </div>
    </section>
  )
}