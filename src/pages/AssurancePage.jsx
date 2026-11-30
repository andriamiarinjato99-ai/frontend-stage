import { useCallback, useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Loader2, RefreshCw, Search } from 'lucide-react'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Badge } from '../components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table'
import { api } from '../lib/api'
import { VOYAZERA_COLUMNS } from '../lib/assurance'

const PAGE_SIZES = [10, 20, 50, 100]

const TITRES = { liste: 'Liste', dates: 'Entre 2 dates', success: 'Transactions réussies', tout: 'Voyages' }
const GROUPES = { 'auto-moto': 'Auto Moto', voyazera: 'Voyazera', 'voyazera-pro': 'Voyazera Pro' }

const humanize = (key) => key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase())
const isMoney = (name) => /montant|frais|total|prime/i.test(name)
const isStatus = (name) => /statut|etat/i.test(name)

function formatValue(name, v) {
  if (v === null || v === undefined || v === '') return '—'
  if (Array.isArray(v)) return `${v.length} élément${v.length > 1 ? 's' : ''}`
  if (typeof v === 'object') {
    const label = v.nom ?? v.libelle ?? v.name ?? v.titre
    if (label) return String(label)
    const json = JSON.stringify(v)
    return json.length > 60 ? `${json.slice(0, 57)}…` : json
  }
  if (typeof v === 'number' && isMoney(name)) return v.toLocaleString('fr-FR')
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v)) {
    const d = new Date(v)
    if (!Number.isNaN(d.getTime())) return d.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
  }
  return String(v)
}

const CHUNK = 200       // taille d'un lot demandé à l'API
const MAX_CHUNKS = 25   // garde-fou : 5 000 lignes au plus
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/

/** Liste contenue dans la réponse : tableau direct, « content » (page Spring) ou première propriété tableau. */
function extractList(data) {
  if (Array.isArray(data)) return data
  if (data && typeof data === 'object') {
    if (Array.isArray(data.content)) return data.content
    const first = Object.values(data).find((v) => Array.isArray(v))
    if (first) return first
  }
  return []
}

/** On charge toute la liste (par lots de 200, avec les dates en plus pour « Entre 2 dates ») pour la trier du plus récent au plus ancien. */
async function fetchAll(path, extra = {}) {
  const out = []
  let previous = ''
  for (let p = 0; p < MAX_CHUNKS; p++) {
    const data = await api(path, { params: { page: p, size: CHUNK, ...extra } })
    const list = extractList(data)
    const signature = JSON.stringify(list)
    if (list.length === 0 || signature === previous) break // fin, ou l'API ignore « page » et renvoie le même lot
    out.push(...list)
    previous = signature
    if (list.length < CHUNK || (data && !Array.isArray(data) && data.last === true)) break
  }
  return out
}

/** Du plus récent au plus ancien : par date de transaction, puis par identifiant. */
function sortDescending(rows) {
  if (rows.length < 2) return rows
  const sample = rows[0] || {}
  const dateKey = 'dateTransaction' in sample
    ? 'dateTransaction'
    : Object.keys(sample).find((k) => /date/i.test(k) && ISO.test(String(sample[k] ?? '')))
  const idKey = ['idTransaction', 'id'].find((k) => k in sample)
  const time = (r) => {
    const v = dateKey ? Date.parse(r[dateKey]) : NaN
    return Number.isNaN(v) ? -Infinity : v
  }
  return [...rows].sort((a, b) => (time(b) - time(a)) || (idKey ? Number(b[idKey]) - Number(a[idKey]) : 0))
}

/** Colonnes Auto Moto : toutes les clés présentes dans les lignes reçues (la structure n'est pas figée). */
function dynamicColumns(rows) {
  const keys = []
  rows.forEach((row) => Object.keys(row || {}).forEach((k) => { if (!keys.includes(k)) keys.push(k) }))
  return keys.map((name) => ({ name, label: humanize(name) }))
}

/** Pages « Assurance » en lecture seule : Liste, Entre 2 dates et Success, pour Auto Moto et Voyazera. */
export default function AssurancePage({ item }) {
  const [all, setAll] = useState([]) // toute la liste, déjà triée du plus récent au plus ancien
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(20)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [range, setRange] = useState(null) // dates appliquées (mode « Entre 2 dates »)

  const isDates = item.mode === 'dates'
  const isAll = item.mode === 'tout'
  // Toutes les pages sont triées du plus récent au plus ancien : la liste est chargée en entier puis paginée ici
  // (changer de page ou de nombre de lignes ne relance pas d'appel)
  const titre = isAll ? item.label : `${GROUPES[item.type] || item.label} — ${TITRES[item.mode] || ''}`

  const load = useCallback(async () => {
    if (isDates && !range) return
    setLoading(true)
    setError('')
    try {
      const lignes = isAll ? extractList(await api(item.path)) : await fetchAll(item.path, isDates ? range : {})
      setAll(sortDescending(lignes))
    } catch (e) {
      setError(e.message)
      setAll([])
    } finally {
      setLoading(false)
    }
  }, [item.path, isDates, isAll, range])

  useEffect(() => {
    load()
  }, [load])

  const search = (e) => {
    e.preventDefault()
    if (!from || !to) return setError('Choisis la date de début et la date de fin.')
    if (from > to) return setError('La date de début doit précéder la date de fin.')
    setError('')
    setPage(0)
    setRange({ from, to })
  }

  const shown = all.slice(page * size, (page + 1) * size)
  const next = (page + 1) * size < all.length
  const columns = item.type === 'voyazera' ? VOYAZERA_COLUMNS : dynamicColumns(all)
  const cell = (c, row) => {
    const v = row[c.name]
    if (isStatus(c.name) && v) return <Badge className="bg-secondary text-secondary-foreground">{String(v)}</Badge>
    return formatValue(c.name, v)
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{titre}</h1>
        <p className="text-sm text-muted-foreground">
          {isAll ? 'Voyages Voyazera Pro' : 'Transactions Aro (assurance)'}, en lecture seule, du plus récent au plus ancien.
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-2">
        {isDates && (
          <form onSubmit={search} className="flex flex-wrap items-end gap-2">
            <label className="space-y-1 text-xs text-muted-foreground">
              Du
              <Input type="date" className="w-40" value={from} onChange={(e) => setFrom(e.target.value)} />
            </label>
            <label className="space-y-1 text-xs text-muted-foreground">
              Au
              <Input type="date" className="w-40" value={to} onChange={(e) => setTo(e.target.value)} />
            </label>
            <Button type="submit" disabled={loading}>
              <Search /> Rechercher
            </Button>
          </form>
        )}
        <Button variant="outline" size="sm" className="ml-auto" onClick={load} disabled={loading || (isDates && !range)}>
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
              {columns.map((c) => (
                <TableHead key={c.name}>{c.label}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading && shown.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={Math.max(columns.length, 1)} className="h-24 text-center text-muted-foreground">
                  <Loader2 className="mx-auto size-5 animate-spin" />
                </TableCell>
              </TableRow>
            ) : shown.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={Math.max(columns.length, 1)} className="h-24 text-center text-muted-foreground">
                  {isDates && !range ? 'Choisis deux dates puis clique sur Rechercher.' : 'Aucun résultat.'}
                </TableCell>
              </TableRow>
            ) : (
              shown.map((row, i) => (
                <TableRow key={row.idTransaction ?? row.id ?? i}>
                  {columns.map((c) => (
                    <TableCell key={c.name}>{cell(c, row)}</TableCell>
                  ))}
                </TableRow>
              ))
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
            {`${all.length} ${isAll ? 'voyage' : 'transaction'}${all.length > 1 ? 's' : ''} · `}Page {page + 1}
          </span>
          <Button variant="outline" size="icon" disabled={page === 0 || loading} onClick={() => setPage(page - 1)} aria-label="Page précédente">
            <ChevronLeft />
          </Button>
          <Button variant="outline" size="icon" disabled={!next || loading} onClick={() => setPage(page + 1)} aria-label="Page suivante">
            <ChevronRight />
          </Button>
        </div>
      </div>
    </div>
  )
}