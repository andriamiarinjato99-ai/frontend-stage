import { useState } from 'react'
import { ChevronDown, ChevronUp, Home, LogOut, Menu } from 'lucide-react'
import Logo from '../Logo'
import { cn } from '../../lib/utils'
import { ASSURANCE_GROUPS, ASSURANCE_SINGLE } from '../../lib/assurance'
import { KREDIT_APRES_RESTE, KREDIT_AVANT_RESTE, KREDIT_GROUPS } from '../../lib/kredit'
import { FACTURES_ENTREES } from '../../lib/jirama'
import { AGENCES_ENTREES } from '../../lib/agences'
import { RECHARGES_ENTREES } from '../../lib/recharges'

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

/**
 * Menu d'entrées dans l'ordre voulu : chaque entrée est soit un GROUPE dépliable (avec items : ses sous-pages), soit un
 * élément simple (sans items). Utilisé par « Assurance » et par « Gestion Kréditéo ».
 */
function GroupMenu({ entrees, current, onSelect }) {
  const [opened, setOpened] = useState({})
  // Un groupe est ouvert si l'utilisateur l'a ouvert, ou s'il contient la page affichée
  const isOpen = (g) => opened[g.key] ?? g.items.some((i) => i.key === current)

  return (
    <ul className="space-y-1">
      {entrees.map((e) => {
        if (!e.items) {
          return (
            <li key={e.key}>
              <NavItem active={current === e.key} onClick={() => onSelect(e.key)} icon={e.icon}>
                {e.label}
              </NavItem>
            </li>
          )
        }
        const open = isOpen(e)
        const Chevron = open ? ChevronUp : ChevronDown
        return (
          <li key={e.key}>
            <button
              type="button"
              onClick={() => setOpened((o) => ({ ...o, [e.key]: !open }))}
              className={cn(
                'flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm text-white/90 transition-colors hover:bg-white/10',
                open && 'bg-white/10',
              )}
            >
              <e.icon className="size-[18px] shrink-0" />
              <span className="flex-1 text-left">{e.label}</span>
              <Chevron className="size-4 shrink-0" />
            </button>
            {open && (
              <ul className="mt-1 space-y-0.5">
                {e.items.map((i) => (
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
    </ul>
  )
}

const ASSURANCE_ENTREES = [...ASSURANCE_GROUPS, ASSURANCE_SINGLE]

/**
 * resources et pages : uniquement ce qui est autorisé pour le rôle de l'utilisateur connecté.
 * assurance : true si le rôle peut voir la section « Assurance ».
 * kredit : true si le rôle peut voir les pages Achat Kredit et Achat en détail (Gestion Kréditéo).
 * jirama : true si le rôle peut voir la section « Factures JIRAMA ».
 * agences, recharges : true si le rôle peut voir « Agences et Cashpoints » et « Code de recharges » (placées sous « Accueil », comme Jirama).
 */
export default function Sidebar({ open, current, onSelect, onToggle, resources, pages = [], assurance = false, kredit = false, jirama = false, agences = false, recharges = false, user, onLogout }) {
  // Gestion Kréditéo, dans l'ordre de la capture : Achat Kredit, Achat en détail, Consommations, Reste du Kredit (pages), Kredit entrant, Trier
  const entreesKredit = kredit ? [...KREDIT_GROUPS, ...KREDIT_AVANT_RESTE, ...pages, ...KREDIT_APRES_RESTE] : pages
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

        {/* Juste sous « Accueil » : 1. Factures JIRAMA, 2. Agences et Cashpoints, 3. Code de recharges */}
        {jirama && (
          <>
            <SectionLabel>Factures JIRAMA</SectionLabel>
            <GroupMenu entrees={FACTURES_ENTREES} current={current} onSelect={onSelect} />
          </>
        )}

        {agences && (
          <>
            <SectionLabel>Agences et Cashpoints</SectionLabel>
            <GroupMenu entrees={AGENCES_ENTREES} current={current} onSelect={onSelect} />
          </>
        )}

        {recharges && (
          <>
            <SectionLabel>Code de recharges</SectionLabel>
            <GroupMenu entrees={RECHARGES_ENTREES} current={current} onSelect={onSelect} />
          </>
        )}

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
            <GroupMenu entrees={ASSURANCE_ENTREES} current={current} onSelect={onSelect} />
          </>
        )}

        {entreesKredit.length > 0 && (
          <>
            <SectionLabel>Gestion Kréditéo</SectionLabel>
            <GroupMenu entrees={entreesKredit} current={current} onSelect={onSelect} />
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