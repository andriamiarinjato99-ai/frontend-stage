import { useEffect } from 'react'
import { X } from 'lucide-react'

// Fenêtre de détail d'une ligne de tableau. champs : [{ label, valeur }]. Se ferme avec Échap, la croix ou un clic à côté.
export default function DetailModal({ titre, champs, onClose }) {
  useEffect(() => {
    const surTouche = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', surTouche)
    return () => window.removeEventListener('keydown', surTouche)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose} role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titre}
        className="max-h-[85vh] w-full max-w-2xl overflow-auto rounded-md border border-white/10 bg-card p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold">{titre}</h2>
          <button type="button" onClick={onClose} aria-label="Fermer" className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-white/10 hover:text-foreground">
            <X className="size-5" />
          </button>
        </div>
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          {champs.map((c) => (
            <div key={c.label} className="border-b border-white/5 pb-1.5">
              <dt className="text-xs text-muted-foreground">{c.label}</dt>
              <dd className="break-words text-sm">{c.valeur === '' || c.valeur == null ? '—' : c.valeur}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  )
}