// Pagination commune : « Précédent », la première page, les pages autour de la courante, la dernière, « Suivant »,
// avec des « … » (6 numéros visibles au plus). page : index de la page courante en base 0 ; total : nombre de pages.

/** Pages à montrer : la première, la dernière et celles autour de la page courante, avec des « … ». */
function pagesVisibles(page, total) {
    if (total <= 6) return Array.from({ length: total }, (_, i) => i)
    const bornes = [...new Set([0, total - 1, page - 1, page, page + 1].filter((p) => p >= 0 && p < total))].sort((a, b) => a - b)
    const sortie = []
    bornes.forEach((p, i) => {
      if (i > 0 && p - bornes[i - 1] > 1) sortie.push('…')
      sortie.push(p)
    })
    return sortie
  }
  
  export default function Pagination({ page, total, onChange, disabled = false }) {
    const bouton = 'h-8 min-w-8 rounded-md border border-input px-2 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40'
    return (
      <nav className="flex flex-wrap items-center gap-1" aria-label="Pagination">
        <button type="button" className={`${bouton} hover:bg-white/10`} disabled={disabled || page === 0} onClick={() => onChange(page - 1)}>
          Précédent
        </button>
        {pagesVisibles(page, total).map((p, i) =>
          p === '…' ? (
            <span key={`e${i}`} className="px-1 text-muted-foreground">…</span>
          ) : (
            <button
              key={p}
              type="button"
              className={`${bouton} ${p === page ? 'border-transparent bg-white font-semibold text-eqima-bg' : 'hover:bg-white/10'}`}
              disabled={disabled}
              onClick={() => onChange(p)}
              aria-current={p === page ? 'page' : undefined}
            >
              {p + 1}
            </button>
          ),
        )}
        <button type="button" className={`${bouton} hover:bg-white/10`} disabled={disabled || page >= total - 1} onClick={() => onChange(page + 1)}>
          Suivant
        </button>
      </nav>
    )
  }