import { cn } from '../lib/utils'
const LOGO_SRC = '/logo.png'

export default function Logo({ className }) {
  if (LOGO_SRC) {
    return <img src={LOGO_SRC} alt="EQIMA" className={cn('h-10 w-auto', className)} />
  }
  return (
    <div
      className={cn(
        'flex h-10 w-28 items-center justify-center rounded-md border border-dashed border-white/30 text-xs font-semibold tracking-widest text-white/50',
        className,
      )}
    >
      LOGO
    </div>
  )
}