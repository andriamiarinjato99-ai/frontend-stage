import { Fragment, useCallback, useEffect, useMemo, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, Loader2, RefreshCw } from 'lucide-react'
import { Button } from '../components/ui/button'
import { Badge } from '../components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table'
import { api } from '../lib/api'

const PAGE_SIZES = [10, 20, 50, 100]
const NB_COLONNES = 12

const montant = (n) => (typeof n === 'number' ? n.toLocaleString('fr-FR') : '—')
// « 2026-04-19 » -> « 19/04/2026 »
const jour = (d) => (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}/.test(d) ? d.slice(0, 10).split('-').reverse().join('/') : '—')
const dateHeure = (d) => {
  const date = d ? new Date(d) : null
  return date && !Number.isNaN(date.getTime()) ? date.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '—'
}
const texte = (v) => (v === null || v === undefined || v === '' ? '—' : String(v))

const liste = (data) => {
  if (Array.isArray(data)) return data
  if (data && Array.isArray(data.content)) return data.content
  return []
}

/** Du plus récent au plus ancien : date de création, puis identifiant. */
const plusRecentsDabord = (rows) =>
  [...rows].sort((a, b) => {
    const ta = Date.parse(a.createdAt) || 0
    const tb = Date.parse(b.createdAt) || 0
    return tb - ta || (Number(b.id) || 0) - (Number(a.id) || 0)
  })

function StatutBadge({ statut }) {
  const classe = statut === 'PAYE' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-secondary text-secondary-foreground'
  return <Badge className={classe}>{texte(statut)}</Badge>
}

/** Voyazera Pro : liste des voyages (transactions assurance web), avec les voyageurs de chaque voyage dépliables. */
export default function VoyazeraProPage() {
  const [voyages, setVoyages] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(20)
  const [statut, setStatut] = useState('')
  const [ouverts, setOuverts] = useState({})

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setVoyages(plusRecentsDabord(liste(await api('/api/aro/voyazera-pro'))))
    } catch (e) {
      setError(e.message)
      setVoyages([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const statuts = useMemo(() => [...new Set(voyages.map((v) => v.statut).filter(Boolean))], [voyages])
  const filtres = statut ? voyages.filter((v) => v.statut === statut) : voyages
  const visibles = filtres.slice(page * size, (page + 1) * size)
  const suivant = (page + 1) * size < filtres.length

  const basculer = (id) => setOuverts((o) => ({ ...o, [id]: !o[id] }))

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Voyazera Pro</h1>
        <p className="text-sm text-muted-foreground">
          Liste des transactions assurance web, du plus récent au plus ancien, en lecture seule.
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-2">
        <label className="space-y-1 text-xs text-muted-foreground">
          Statut
          <select
            className="block h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground"
            value={statut}
            onChange={(e) => { setStatut(e.target.value); setPage(0) }}
          >
            <option value="">Tous</option>
            {statuts.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>
        <Button variant="outline" size="sm" className="ml-auto" onClick={load} disabled={loading}>
          <RefreshCw className={loading ? 'animate-spin' : ''} /> Actualiser
        </Button>
      </div>

      {error && (
        <p className="rounded-md border border-red-500/50 bg-red-500/10 p-3 text-sm text-red-400">{error}</p>
      )}

      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-10" />
              <TableHead>N° Contrat</TableHead>
              <TableHead>Lieu départ</TableHead>
              <TableHead>Lieu destination</TableHead>
              <TableHead>Date aller</TableHead>
              <TableHead>Voyageurs</TableHead>
              <TableHead>Montant</TableHead>
              <TableHead>Commission</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead>Paiement</TableHead>
              <TableHead>Date paiement</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading && visibles.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={NB_COLONNES} className="h-24 text-center text-muted-foreground">
                  <Loader2 className="mx-auto size-5 animate-spin" />
                </TableCell>
              </TableRow>
            ) : visibles.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={NB_COLONNES} className="h-24 text-center text-muted-foreground">
                  Aucun résultat.
                </TableCell>
              </TableRow>
            ) : (
              visibles.map((v, i) => {
                const voyageurs = Array.isArray(v.voyageurs) ? v.voyageurs : []
                const ouvert = !!ouverts[v.id]
                const nb = v.nbVoyageurs ?? voyageurs.length
                return (
                  <Fragment key={v.id ?? i}>
                    <TableRow className="cursor-pointer" onClick={() => basculer(v.id)}>
                      <TableCell>
                        <ChevronRight className={`size-4 transition-transform ${ouvert ? 'rotate-90' : ''}`} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap">{texte(v.numeroContrat)}</TableCell>
                      <TableCell>{texte(v.lieuDepart)}</TableCell>
                      <TableCell>{texte(v.lieuDestination)}</TableCell>
                      <TableCell className="whitespace-nowrap">{jour(v.dateAllerDepart)}</TableCell>
                      <TableCell>
                        <Badge className="bg-sky-500/20 text-sky-300">{nb} voyageur(s)</Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">{montant(v.montantTotal)}</TableCell>
                      <TableCell className="whitespace-nowrap">{montant(v.montantCommission)}</TableCell>
                      <TableCell className="whitespace-nowrap">{montant(v.montantTotalAvecCommission)}</TableCell>
                      <TableCell><StatutBadge statut={v.statut} /></TableCell>
                      <TableCell>{texte(v.methodePaiement)}</TableCell>
                      <TableCell className="whitespace-nowrap">{dateHeure(v.datePaiement)}</TableCell>
                    </TableRow>
                    {ouvert && (
                      <TableRow className="bg-background/40 hover:bg-background/40">
                        <TableCell colSpan={NB_COLONNES} className="p-3">
                          {voyageurs.length === 0 ? (
                            <p className="text-sm text-muted-foreground">Aucun voyageur enregistré.</p>
                          ) : (
                            <Table>
                              <TableHeader>
                                <TableRow className="hover:bg-transparent">
                                  <TableHead className="w-10">#</TableHead>
                                  <TableHead>Nom</TableHead>
                                  <TableHead>Prénom</TableHead>
                                  <TableHead>CIN</TableHead>
                                  <TableHead>Sexe</TableHead>
                                  <TableHead>Bénéficiaire</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {voyageurs.map((p, k) => (
                                  <TableRow key={p.id ?? k}>
                                    <TableCell>{p.ordre ?? k + 1}</TableCell>
                                    <TableCell>{texte(p.nom)}</TableCell>
                                    <TableCell>{texte(p.prenom)}</TableCell>
                                    <TableCell>{texte(p.cinAssure)}</TableCell>
                                    <TableCell>{texte(p.sexeAssure)}</TableCell>
                                    <TableCell>
                                      {[p.prenomBeneficiaire, p.nomBeneficiaire].filter(Boolean).join(' ') || '—'}
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          )}
                        </TableCell>
                      </TableRow>
                    )}
                  </Fragment>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <div className="flex items-center gap-2 text-muted-foreground">
          Lignes par page
          <select
            className="h-8 rounded-md border border-input bg-background px-2 text-sm text-foreground"
            value={size}
            onChange={(e) => { setSize(Number(e.target.value)); setPage(0) }}
          >
            {PAGE_SIZES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground">
            {filtres.length} voyage{filtres.length > 1 ? 's' : ''} · Page {page + 1}
          </span>
          <Button variant="outline" size="icon" disabled={page === 0 || loading} onClick={() => setPage(page - 1)} aria-label="Page précédente">
            <ChevronLeft />
          </Button>
          <Button variant="outline" size="icon" disabled={!suivant || loading} onClick={() => setPage(page + 1)} aria-label="Page suivante">
            <ChevronRight />
          </Button>
        </div>
      </div>
    </div>
  )
}