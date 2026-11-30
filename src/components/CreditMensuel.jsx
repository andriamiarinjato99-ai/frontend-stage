import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api'

// Tableau « Kredit et chiffre d'affaires par mois » : une année à la fois, choisie dans la liste, avec en bas les totaux
// de l'année PRÉCÉDENTE (ceux de l'année en cours sont dans la carte « Chiffre d'affaires » en haut de l'accueil).
// Les données viennent de GET /api/dashboard/credit-mensuel (API externe cashless, via le backend).
//
// Hauteur : la carte prend la hauteur du graphe voisin (voir Dashboard.jsx). Si les 12 mois ne tiennent pas, la zone du
// tableau défile (l'en-tête du tableau reste visible) ; les totaux restent toujours visibles en bas de la carte.

const MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre']

const kredit = (n) => Number(n || 0).toFixed(1)                                          // 20 -> « 20.0 »
const chiffre = (n) => Number(n || 0).toLocaleString('de-DE')                            // 22500 -> « 22.500 »
const kreditTotal = (n) => Number(n || 0).toLocaleString('de-DE', { maximumFractionDigits: 1 }) // 1900 -> « 1.900 »

const TH = 'sticky top-0 z-10 h-10 whitespace-nowrap bg-card px-3 align-middle text-xs font-medium text-muted-foreground'
const TD = 'whitespace-nowrap px-3 py-2.5 align-middle'

/** Totaux d'une année : « Chiffres d'affaires 2025 : 736.000 MGA » à gauche, « Kredits 2025 : 1.900 » à droite. */
function TotauxAnnee({ annee, kredit: k, chiffreAffaire }) {
  return (
    <div className="grid grid-cols-2 gap-4 px-4 py-3 text-center">
      <div>
        <p className="text-sm font-semibold">Chiffres d'affaires {annee} :</p>
        <p className="text-xl font-bold text-eqima-blue">{chiffre(chiffreAffaire)} MGA</p>
      </div>
      <div>
        <p className="text-sm font-semibold">Kredits {annee} :</p>
        <p className="text-xl font-bold text-eqima-orange">{kreditTotal(k)}</p>
      </div>
    </div>
  )
}

/** refreshKey : change à chaque rafraîchissement du dashboard -> le tableau se recharge (le backend garde l'API 60 s). */
export default function CreditMensuel({ refreshKey }) {
  const [annee, setAnnee] = useState('') // '' = l'année choisie par le serveur (en cours, sinon la plus récente)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      setData(await api('/api/dashboard/credit-mensuel', { params: annee ? { annee } : {} }))
      setError('')
    } catch (e) {
      setError(e.message)
    }
  }, [annee])

  useEffect(() => {
    load()
  }, [load, refreshKey])

  const lignes = data?.mois ?? []
  const precedente = data?.totaux?.[1]   // totaux = [année en cours, année précédente]

  return (
    <section className="animate-fade-in flex max-h-[34rem] flex-col overflow-hidden rounded-md bg-card shadow-md lg:h-full lg:max-h-none">
      <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-white/10 px-4 py-4">
        <h2 className="text-xl font-semibold">Kredit et chiffre d'affaires par mois</h2>
        <label className="ml-auto flex items-center gap-2 text-sm text-muted-foreground">
          Année :
          <select
            className="h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground"
            value={data?.annee ?? ''}
            onChange={(e) => setAnnee(e.target.value)}
            disabled={!data}
          >
            {(data?.annees ?? []).map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
        </label>
      </div>

      {/* zone qui défile quand les mois ne tiennent pas dans la hauteur du graphe */}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-2">
        {error && (
          <p className="mt-4 rounded-md border border-red-500/50 bg-red-500/10 p-3 text-sm text-red-400">{error}</p>
        )}
        {!data && !error && <p className="py-8 text-center text-sm text-muted-foreground">Chargement…</p>}
        {data && (
          <table className="w-full caption-bottom text-sm">
            <thead>
              <tr className="border-b">
                <th className={`${TH} text-left`}>Mois</th>
                <th className={`${TH} text-right`}>Kredit</th>
                <th className={`${TH} text-right`}>Chiffre d'Affaire</th>
                <th className={`${TH} text-right`}>Année</th>
              </tr>
            </thead>
            <tbody>
              {lignes.length === 0 ? (
                <tr>
                  <td colSpan={4} className="h-20 text-center text-muted-foreground">
                    Aucun achat de crédit pour {data.annee}.
                  </td>
                </tr>
              ) : (
                lignes.map((l) => (
                  <tr key={`${l.annee}-${l.mois}`} className="border-b transition-colors hover:bg-muted/50">
                    <td className={TD}>{MOIS[l.mois - 1] ?? l.mois}</td>
                    <td className={`${TD} text-right`}>{kredit(l.kredit)}</td>
                    <td className={`${TD} text-right`}>{chiffre(l.chiffreAffaire)}</td>
                    <td className={`${TD} text-right`}>{l.annee}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* totaux de l'année précédente, toujours visibles en bas de la carte */}
      {precedente && (
        <div className="shrink-0 border-t border-white/10">
          <TotauxAnnee annee={precedente.annee} kredit={precedente.kredit} chiffreAffaire={precedente.chiffreAffaire} />
        </div>
      )}
    </section>
  )
}