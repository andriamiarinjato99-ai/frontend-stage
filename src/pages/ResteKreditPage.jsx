import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Download, Loader2, RotateCcw, Search } from 'lucide-react'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table'
import LiveBadge from '../components/LiveBadge'
import { api } from '../lib/api'
import { useRealtime } from '../lib/realtime'

const PAGE_SIZES = [10, 25, 50, 100]

const reste = (r) => Number(r.resteCredit || 0).toFixed(2)
const statut = (r) => (r.validation ? 'Actif' : 'Inactif')

/** Export CSV (séparateur « ; » et BOM pour Excel) de toutes les lignes affichées par le filtre. */
function exportCsv(rows) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const lines = [
    ['Id', 'Nom Cashpoint', 'Reste du crédit', 'Validation', 'Date'],
    ...rows.map((r) => [r.id, r.nomCashpoint, reste(r), statut(r), r.date]),
  ].map((l) => l.map(esc).join(';'))
  const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `reste-credit-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

/** Crédit restant de chaque CashPoint. Réservé au rôle eqima (et admin). */
export default function ResteKreditPage() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [idInput, setIdInput] = useState('')
  const [idFilter, setIdFilter] = useState('')
  const [search, setSearch] = useState('')
  const [size, setSize] = useState(10)
  const [page, setPage] = useState(0)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setRows((await api('/api/credits/reste', { params: { idCashpoint: idFilter } })) || [])
    } catch (e) {
      setError(e.message)
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [idFilter])

  useEffect(() => {
    load()
  }, [load])

  // Mises à jour en direct : un achat ou une consommation de crédit recharge la liste (sans actualiser la page)
  const refreshTimer = useRef(null)
  const connected = useRealtime(['/topic/credit/reste'], () => {
    clearTimeout(refreshTimer.current)
    refreshTimer.current = setTimeout(load, 300)
  })
  useEffect(() => () => clearTimeout(refreshTimer.current), [])

  // « Chercher » : recherche dans toutes les colonnes
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return rows
    return rows.filter((r) =>
      [r.id, r.nomCashpoint, reste(r), statut(r), r.date].some((v) => String(v ?? '').toLowerCase().includes(q)),
    )
  }, [rows, search])

  const pageCount = Math.max(1, Math.ceil(filtered.length / size))
  const current = Math.min(page, pageCount - 1)
  const visible = filtered.slice(current * size, current * size + size)
  const debut = filtered.length === 0 ? 0 : current * size + 1
  const fin = Math.min(filtered.length, current * size + size)

  const applyFilter = (e) => {
    e.preventDefault()
    setPage(0)
    setIdFilter(idInput.trim())
  }

  const reset = () => {
    setIdInput('')
    setIdFilter('')
    setSearch('')
    setPage(0)
  }

  return (
    <div className="overflow-hidden rounded-md bg-card shadow-md">
      <div className="relative border-b border-white/10 py-4 text-center">
        <h1 className="text-xl font-semibold">Reste du crédit</h1>
        <div className="absolute right-4 top-1/2 hidden -translate-y-1/2 sm:block">
          <LiveBadge connected={connected} />
        </div>
      </div>

      <div className="space-y-5 p-5">
        {/* ------------------------------------------------ Recherche par id */}
        <form onSubmit={applyFilter} className="flex flex-wrap items-end gap-3 rounded-md border p-4">
          <div className="space-y-2">
            <label htmlFor="idCashpoint" className="block text-sm font-bold uppercase">
              Rechercher par idCashpoint
            </label>
            <Input
              id="idCashpoint"
              type="number"
              min="1"
              placeholder="Ex : 1"
              className="w-48"
              value={idInput}
              onChange={(e) => setIdInput(e.target.value)}
            />
          </div>
          <Button type="submit" className="bg-blue-600 text-white hover:bg-blue-500">
            <Search /> Filtrer
          </Button>
          <Button type="button" className="bg-[#6a5acd] text-white hover:bg-[#7b6be0]" onClick={reset}>
            <RotateCcw /> Réinitialiser
          </Button>
          <Button
            type="button"
            className="ml-auto bg-eqima-green text-white hover:bg-eqima-green/90"
            onClick={() => exportCsv(filtered)}
            disabled={filtered.length === 0}
          >
            <Download /> Exporter en CSV
          </Button>
        </form>

        {error && (
          <p className="rounded-md border border-red-500/50 bg-red-500/10 p-3 text-sm text-red-400">{error}</p>
        )}

        {/* ------------------------------------------------ Afficher / Chercher */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <label className="flex items-center gap-2">
            Afficher
            <select
              className="h-8 rounded-md border border-input bg-background px-2 text-sm"
              value={size}
              onChange={(e) => { setSize(Number(e.target.value)); setPage(0) }}
            >
              {PAGE_SIZES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            Chercher
            <Input className="h-8 w-44" value={search} onChange={(e) => { setSearch(e.target.value); setPage(0) }} />
          </label>
        </div>

        {/* ------------------------------------------------ Tableau */}
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="text-sm text-white">Id</TableHead>
                <TableHead className="text-sm text-white">Nom Cashpoint</TableHead>
                <TableHead className="text-sm text-white">Reste du crédit</TableHead>
                <TableHead className="text-sm text-white">Validation</TableHead>
                <TableHead className="text-sm text-white">Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={5} className="h-24 text-center">
                    <Loader2 className="mx-auto size-5 animate-spin text-muted-foreground" />
                  </TableCell>
                </TableRow>
              ) : visible.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                    Aucun résultat.
                  </TableCell>
                </TableRow>
              ) : (
                visible.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{r.id}</TableCell>
                    <TableCell>{r.nomCashpoint || '—'}</TableCell>
                    <TableCell>{reste(r)}</TableCell>
                    <TableCell>{statut(r)}</TableCell>
                    <TableCell>{r.date || '—'}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* ------------------------------------------------ Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
          <span>
            Affichage de {debut} à {fin} sur {filtered.length} CashPoint{filtered.length > 1 ? 's' : ''}
          </span>
          <div className="flex items-center gap-2">
            <span>Page {current + 1} / {pageCount}</span>
            <Button variant="outline" size="icon" disabled={current === 0} onClick={() => setPage(current - 1)} aria-label="Page précédente">
              <ChevronLeft />
            </Button>
            <Button variant="outline" size="icon" disabled={current >= pageCount - 1} onClick={() => setPage(current + 1)} aria-label="Page suivante">
              <ChevronRight />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}