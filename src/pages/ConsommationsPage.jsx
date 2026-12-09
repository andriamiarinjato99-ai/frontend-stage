import { useCallback, useEffect, useState } from 'react'
import { Download, Loader2 } from 'lucide-react'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table'
import ConsommationJourChart from '../components/ConsommationJourChart'
import Pagination from '../components/Pagination'
import { api } from '../lib/api'
import { telechargerCsv } from '../lib/csv'

// Pages « Consommations » et « Trier » (Date précise, Entre 2 dates) du menu Gestion Kréditéo.
//  - Consommations (mode 'toutes') : le tableau et le graphique « Total des consommations par jour en Kredit » se chargent
//    seuls à l'ouverture.
//  - Trier : le tableau reste vide jusqu'au clic sur « Afficher » (date, ou deux dates).
// Les API renvoient un TABLEAU JSON direct, sans pagination serveur : le tableau est paginé ici, trié sur Id décroissant
// (puis date décroissante). L'export CSV contient toutes les lignes chargées.

const TAILLES = [10, 25, 50, 100]

const liste = (data) => (Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [])

/** Id (idCashpoint) décroissant, puis date décroissante. */
const trier = (lignes) =>
  [...lignes].sort(
    (a, b) => (Number(b.idCashpoint) || 0) - (Number(a.idCashpoint) || 0) || String(b.daty ?? '').localeCompare(String(a.daty ?? '')),
  )

/** item : une entrée de lib/kredit.js (type 'consommation'). */
export default function ConsommationsPage({ item }) {
  const toutes = item.mode === 'toutes'
  const [saisie, setSaisie] = useState({ date: '', dateDebut: '', dateFin: '' })
  const [lignes, setLignes] = useState(null)         // null = rien n'est encore chargé
  const [graphique, setGraphique] = useState(null)   // lignes brutes pour le graphique
  const [erreur, setErreur] = useState('')
  const [erreurGraphique, setErreurGraphique] = useState('')
  const [chargement, setChargement] = useState(false)
  const [taille, setTaille] = useState(10)
  const [page, setPage] = useState(0)

  const change = (champ) => (e) => setSaisie((s) => ({ ...s, [champ]: e.target.value }))

  const charger = useCallback(
    async (params) => {
      setChargement(true)
      setErreur('')
      try {
        setLignes(trier(liste(await api(item.path, { params }))))
        setPage(0)
      } catch (e) {
        setErreur(e.message)
      } finally {
        setChargement(false)
      }
    },
    [item.path],
  )

  // Page « Consommations » : tableau et graphique se chargent seuls (indépendamment : un échec du graphique ne bloque pas le tableau)
  useEffect(() => {
    if (!toutes) return
    charger({})
    api(item.pathGraphique)
      .then((d) => setGraphique(liste(d)))
      .catch((e) => setErreurGraphique(e.message))
  }, [toutes, charger, item.pathGraphique])

  function afficher() {
    if (item.saisies.includes('date') && !saisie.date) return setErreur('Choisis la date.')
    if (item.saisies.includes('dateDebut')) {
      if (!saisie.dateDebut || !saisie.dateFin) return setErreur('Renseigne la date de début et la date de fin.')
      if (saisie.dateDebut > saisie.dateFin) return setErreur('La date de début doit précéder la date de fin.')
    }
    const params = {}
    item.saisies.forEach((champ) => {
      params[champ] = saisie[champ]
    })
    charger(params)
  }

  function exporterCsv() {
    telechargerCsv(
      item.colonnes.map((c) => c.label),
      lignes.map((l) => item.colonnes.map((c) => l[c.name])),
      'Consommations.csv',
    )
  }

  const toutesLesLignes = lignes ?? []
  const nbPages = Math.max(1, Math.ceil(toutesLesLignes.length / taille))
  const visibles = toutesLesLignes.slice(page * taille, (page + 1) * taille)

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{item.titre}</h1>
        <p className="text-sm text-muted-foreground">Consommations de Kredit par cashpoint et par date, en lecture seule.</p>
      </div>

      {!toutes && (
        <div className="flex flex-wrap items-end gap-3">
          {item.saisies.includes('date') && (
            <label className="space-y-1 text-xs text-muted-foreground">
              Date
              <Input type="date" className="w-40" value={saisie.date} onChange={change('date')} />
            </label>
          )}
          {item.saisies.includes('dateDebut') && (
            <>
              <label className="space-y-1 text-xs text-muted-foreground">
                Date début
                <Input type="date" className="w-40" value={saisie.dateDebut} onChange={change('dateDebut')} />
              </label>
              <label className="space-y-1 text-xs text-muted-foreground">
                Date Fin
                <Input type="date" className="w-40" value={saisie.dateFin} onChange={change('dateFin')} />
              </label>
            </>
          )}
          <Button onClick={afficher} disabled={chargement}>
            {chargement && <Loader2 className="animate-spin" />} Afficher
          </Button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Lignes par page
          <select
            className="h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground"
            value={taille}
            onChange={(e) => {
              setTaille(Number(e.target.value))
              setPage(0)
            }}
          >
            {TAILLES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </label>
        <Button className="ml-auto bg-emerald-600 text-white hover:bg-emerald-500" onClick={exporterCsv} disabled={toutesLesLignes.length === 0}>
          <Download /> Exporter
        </Button>
      </div>

      {erreur && <p className="rounded-md border border-red-500/50 bg-red-500/10 p-3 text-sm text-red-400">{erreur}</p>}

      <div className="max-h-[34rem] overflow-auto rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {item.colonnes.map((c) => (
                <TableHead key={c.name}>{c.label}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {chargement && lignes === null ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={item.colonnes.length} className="h-24 text-center text-muted-foreground">
                  <Loader2 className="mx-auto size-5 animate-spin" />
                </TableCell>
              </TableRow>
            ) : visibles.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={item.colonnes.length} className="h-24 text-center text-muted-foreground">
                  {lignes === null ? 'Choisis la date puis clique sur Afficher.' : 'Aucune consommation.'}
                </TableCell>
              </TableRow>
            ) : (
              visibles.map((l, i) => (
                <TableRow key={`${l.idCashpoint}-${l.daty}-${page}-${i}`}>
                  {item.colonnes.map((c) => (
                    <TableCell key={c.name} className="whitespace-nowrap">{l[c.name] ?? ''}</TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {lignes !== null && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <p className="text-muted-foreground">
            {lignes.length} consommation{lignes.length > 1 ? 's' : ''}
            {nbPages > 1 && ` · page ${page + 1} sur ${nbPages}`}
          </p>
          {nbPages > 1 && <Pagination page={page} total={nbPages} onChange={setPage} />}
        </div>
      )}

      {toutes && <ConsommationJourChart donnees={graphique} erreur={erreurGraphique} />}
    </div>
  )
}