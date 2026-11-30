import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Loader2, RefreshCw, Search } from 'lucide-react'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Badge } from './ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table'
import LiveBadge from './LiveBadge'
import { api } from '../lib/api'
import { formatCell } from '../lib/resources'
import { useRealtime } from '../lib/realtime'

const PAGE_SIZES = [10, 20, 50, 100]

/**
 * Liste des paiements en LECTURE SEULE : tous les attributs (classe mère + classe fille).
 * La création, la modification et la suppression se font avec Bruno (compte admin).
 */
export default function ResourcePage({ resource }) {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(20)
  const [filterInput, setFilterInput] = useState('')
  const [filter, setFilter] = useState('')

  // Tous les attributs : champs communs (classe mère), champs propres (classe fille), puis la date
  const columns = [...resource.fields, ...resource.readOnly]

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await api(resource.path, {
        params: { page, size, [resource.filter.param]: filter },
      })
      setRows(data || [])
    } catch (e) {
      setError(e.message)
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [resource, page, size, filter])

  useEffect(() => {
    load()
  }, [load])

  // Mises à jour en direct : un changement de ce type de paiement recharge la liste
  const refreshTimer = useRef(null)
  const connected = useRealtime([`/topic/paiements/${resource.key}`], () => {
    clearTimeout(refreshTimer.current)
    refreshTimer.current = setTimeout(load, 300)
  })
  useEffect(() => () => clearTimeout(refreshTimer.current), [])

  const applyFilter = (e) => {
    e.preventDefault()
    setPage(0)
    setFilter(filterInput.trim())
  }

  const renderCell = (f, row) => {
    const v = row[f.name]
    if (v === null || v === undefined || v === '') return '—'
    if (f.badge) return <Badge className="bg-secondary text-secondary-foreground">{String(v)}</Badge>
    if (f.raw) return String(v)
    return formatCell(v, f.type)
  }

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight">{resource.label}</h1>
          <LiveBadge connected={connected} />
        </div>
        <p className="text-sm text-muted-foreground">{resource.description}</p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <form onSubmit={applyFilter} className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input
            className="pl-8"
            placeholder={resource.filter.placeholder}
            value={filterInput}
            onChange={(e) => setFilterInput(e.target.value)}
          />
        </form>
        {filter && (
          <Button variant="ghost" size="sm" onClick={() => { setFilterInput(''); setFilter(''); setPage(0) }}>
            Réinitialiser
          </Button>
        )}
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
              <TableHead className="sticky left-0 z-10 bg-card">ID</TableHead>
              {columns.map((f) => (
                <TableHead key={f.name}>{f.label}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading && rows.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={columns.length + 1} className="h-24 text-center text-muted-foreground">
                  <Loader2 className="mx-auto size-5 animate-spin" />
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={columns.length + 1} className="h-24 text-center text-muted-foreground">
                  Aucun résultat.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="sticky left-0 z-10 bg-card font-medium">{row.id}</TableCell>
                  {columns.map((f) => (
                    <TableCell key={f.name}>{renderCell(f, row)}</TableCell>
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
          <span className="text-muted-foreground">Page {page + 1}</span>
          <Button variant="outline" size="icon" disabled={page === 0 || loading} onClick={() => setPage(page - 1)} aria-label="Page précédente">
            <ChevronLeft />
          </Button>
          <Button variant="outline" size="icon" disabled={rows.length < size || loading} onClick={() => setPage(page + 1)} aria-label="Page suivante">
            <ChevronRight />
          </Button>
        </div>
      </div>
    </div>
  )
}