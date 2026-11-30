import { cn } from '../lib/utils'


export default function LiveBadge({ connected }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs text-muted-foreground"
      title={connected ? 'Mises à jour en direct actives' : 'Hors ligne : utilise Actualiser'}
    >
      <span className={cn('size-2 rounded-full', connected ? 'bg-green-500' : 'bg-muted-foreground/50')} />
      {connected ? 'En direct' : 'Hors ligne'}
    </span>
  )
}