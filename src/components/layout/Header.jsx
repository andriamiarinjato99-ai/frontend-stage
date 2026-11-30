import { Menu } from 'lucide-react'

export default function Header({ sidebarOpen, onToggleSidebar }) {
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center border-b border-white/10 bg-background/95 px-4 backdrop-blur">
      <div className="w-9">
        {!sidebarOpen && (
          <button type="button" onClick={onToggleSidebar} className="rounded-md p-1.5 hover:bg-white/10" aria-label="Afficher le menu">
            <Menu className="size-5" />
          </button>
        )}
      </div>
      <p className="flex h-full flex-1 items-center overflow-hidden">
        <span className="animate-pingpong-title whitespace-nowrap text-lg font-bold text-eqima-red">
          Plateforme de Production !
        </span>
      </p>
      <div className="w-9" />
    </header>
  )
}