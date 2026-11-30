import { useState } from 'react'
import { ChevronDown, ChevronUp, Home, LogOut, Menu } from 'lucide-react'
import Logo from '../Logo'
import { cn } from '../../lib/utils'
import { ASSURANCE_GROUPS, ASSURANCE_SINGLE } from '../../lib/assurance'

const ROLE_LABELS = [
  ['admin', 'Administrateur'],
  ['eqima', 'EQIMA'],
  ['jirama', 'Jirama'],
  ['aro', 'Aro'],
  ['loowatt', 'Loowatt'],
]

function roleLabel(roles) {
  const found = ROLE_LABELS.find(([role]) => roles.includes(role))
  return found ? found[1] : 'Sans rôle'
}

function SectionLabel({ children }) {
  return (
    <p className="px-3 pb-2 pt-5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{children}</p>
  )
}

function NavItem({ active, onClick, icon: Icon, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm transition-colors',
        active ? 'bg-white font-semibold text-eqima-bg' : 'text-white/90 hover:bg-white/10',
      )}
    >
      <Icon className="size-[18px] shrink-0" />
      {children}
    </button>
  )
}

/** Section « Assurance » : groupes dépliables (Auto Moto, Voyazera) et Voyazera Pro. */
function AssuranceMenu({ current, onSelect }) {
  const [opened, setOpened] = useState({})
  // Un groupe est ouvert si l'utilisateur l'a ouvert, ou s'il contient la page affichée
  const isOpen = (g) => opened[g.key] ?? g.items.some((i) => i.key === current)

  return (
    <ul className="space-y-1">
      {ASSURANCE_GROUPS.map((g) => {
        const open = isOpen(g)
        const Chevron = open ? ChevronUp : ChevronDown
        return (
          <li key={g.key}>
            <button
              type="button"
              onClick={() => setOpened((o) => ({ ...o, [g.key]: !open }))}
              className={cn(
                'flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm text-white/90 transition-colors hover:bg-white/10',
                open && 'bg-white/10',
              )}
            >
              <g.icon className="size-[18px] shrink-0" />
              <span className="flex-1 text-left">{g.label}</span>
              <Chevron className="size-4 shrink-0" />
            </button>
            {open && (
              <ul className="mt-1 space-y-0.5">
                {g.items.map((i) => (
                  <li key={i.key}>
                    <button
                      type="button"
                      onClick={() => onSelect(i.key)}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-md py-2 pl-10 pr-3 text-sm transition-colors',
                        current === i.key ? 'bg-white font-semibold text-eqima-bg' : 'text-white/80 hover:bg-white/10',
                      )}
                    >
                      <span className="size-1 shrink-0 rounded-full bg-current" />
                      {i.label}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </li>
        )
      })}
      <li>
        <NavItem active={current === ASSURANCE_SINGLE.key} onClick={() => onSelect(ASSURANCE_SINGLE.key)} icon={ASSURANCE_SINGLE.icon}>
          {ASSURANCE_SINGLE.label}
        </NavItem>
      </li>
    </ul>
  )
}

/**
 * resources et pages : uniquement ce qui est autorisé pour le rôle de l'utilisateur connecté.
 * assurance : true si le rôle peut voir la section « Assurance ».
 */
export default function Sidebar({ open, current, onSelect, onToggle, resources, pages = [], assurance = false, user, onLogout }) {
  return (
    <aside
      className={cn(
        'fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-eqima-sidebar transition-transform duration-200',
        open ? 'translate-x-0' : '-translate-x-full',
      )}
    >
      <div className="flex h-16 items-center justify-between px-4">
        <Logo />
        <button type="button" onClick={onToggle} className="rounded-md p-1.5 hover:bg-white/10" aria-label="Masquer le menu">
          <Menu className="size-5" />
        </button>
      </div>
      <div className="mx-4 border-t border-white/10" />

      <nav className="flex-1 overflow-y-auto p-3">
        <NavItem active={current === 'dashboard'} onClick={() => onSelect('dashboard')} icon={Home}>
          Accueil
        </NavItem>

        {resources.length > 0 && (
          <>
            <SectionLabel>Paiements</SectionLabel>
            <ul className="space-y-1">
              {resources.map((r) => (
                <li key={r.key}>
                  <NavItem active={current === r.key} onClick={() => onSelect(r.key)} icon={r.icon}>
                    {r.label}
                  </NavItem>
                </li>
              ))}
            </ul>
          </>
        )}

        {assurance && (
          <>
            <SectionLabel>Assurance</SectionLabel>
            <AssuranceMenu current={current} onSelect={onSelect} />
          </>
        )}

        {pages.length > 0 && (
          <>
            <SectionLabel>Gestion Kréditéo</SectionLabel>
            <ul className="space-y-1">
              {pages.map((p) => (
                <li key={p.key}>
                  <NavItem active={current === p.key} onClick={() => onSelect(p.key)} icon={p.icon}>
                    {p.label}
                  </NavItem>
                </li>
              ))}
            </ul>
          </>
        )}
      </nav>

      <div className="flex items-center gap-3 border-t border-white/10 p-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-semibold uppercase">
          {user.username.slice(0, 2)}
        </div>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-sm font-medium">{user.username}</p>
          <p className="text-xs text-slate-400">{roleLabel(user.roles)}</p>
        </div>
        <button type="button" onClick={onLogout} className="rounded-md p-1.5 hover:bg-white/10" aria-label="Se déconnecter" title="Se déconnecter">
          <LogOut className="size-[18px]" />
        </button>
      </div>
    </aside>
  )
}