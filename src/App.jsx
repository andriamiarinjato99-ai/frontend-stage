import { useEffect, useState } from 'react'
import Sidebar from './components/layout/Sidebar'
import Header from './components/layout/Header'
import ResourcePage from './components/ResourcePage'
import Dashboard from './pages/Dashboard'
import ResteKreditPage from './pages/ResteKreditPage'
import AssurancePage from './pages/AssurancePage'
import VoyazeraProPage from './pages/VoyazeraProPage'
import AchatKreditPage from './pages/AchatKreditPage'
import ConsommationsPage from './pages/ConsommationsPage'
import AgencesCashpointsPage from './pages/AgencesCashpointsPage'
import { Button } from './components/ui/button'
import { DASHBOARD_ROLES, PAGES, RESOURCES } from './lib/resources'
import { ASSURANCE_ITEMS, ASSURANCE_ROLES } from './lib/assurance'
import { KREDIT_ITEMS, KREDIT_ROLES } from './lib/kredit'
import { FACTURES_ITEMS, JIRAMA_ROLES } from './lib/jirama'
import { AGENCES_ITEM, AGENCES_ROLES } from './lib/agences'
import { RECHARGES_ITEMS, RECHARGES_ROLES } from './lib/recharges'
import { currentUser, initAuth, logout } from './lib/auth'
import { cn } from './lib/utils'

function Message({ title, text, children }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background p-6 text-center">
      <p className="text-lg font-semibold text-eqima-red">{title}</p>
      {text && <p className="max-w-md text-sm text-muted-foreground">{text}</p>}
      {children}
    </div>
  )
}

export default function App() {
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [current, setCurrent] = useState('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth >= 768)

  // Démarrage : si l'utilisateur n'est pas connecté, Keycloak affiche sa page de connexion
  useEffect(() => {
    initAuth()
      .then(() => setReady(true))
      .catch((e) => setError(e?.message || 'Keycloak injoignable : vérifie VITE_KEYCLOAK_URL et que Keycloak tourne.'))
  }, [])

  if (error) {
    return (
      <Message title="Connexion impossible" text={error}>
        <Button onClick={() => window.location.reload()}>Réessayer</Button>
      </Message>
    )
  }
  if (!ready) return <Message title="Connexion à Keycloak…" />

  const user = currentUser()
  if (!user) {
    return (
      <Message title="Connexion impossible" text="Aucune session Keycloak.">
        <Button onClick={() => window.location.reload()}>Réessayer</Button>
      </Message>
    )
  }

  // Droits d'affichage selon le rôle Keycloak (l'API vérifie aussi, côté serveur)
  const allowed = (roles) => user.roles.some((r) => roles.includes(r))
  const resources = RESOURCES.filter((r) => allowed(r.roles))
  const resource = resources.find((r) => r.key === current)
  const pages = PAGES.filter((p) => allowed(p.roles))
  const page = pages.find((p) => p.key === current)
  const assuranceOk = allowed(ASSURANCE_ROLES)
  const assuranceItem = assuranceOk ? ASSURANCE_ITEMS.find((i) => i.key === current) : undefined
  const kreditOk = allowed(KREDIT_ROLES)
  const kreditItem = kreditOk ? KREDIT_ITEMS.find((i) => i.key === current) : undefined
  const jiramaOk = allowed(JIRAMA_ROLES)
  const jiramaItem = jiramaOk ? FACTURES_ITEMS.find((i) => i.key === current) : undefined
  const agencesOk = allowed(AGENCES_ROLES)
  const agencesPage = agencesOk && current === AGENCES_ITEM.key
  const rechargesOk = allowed(RECHARGES_ROLES)
  const rechargeItem = rechargesOk ? RECHARGES_ITEMS.find((i) => i.key === current) : undefined

  if (!allowed(DASHBOARD_ROLES)) {
    return (
      <Message
        title="Accès refusé"
        text={`Ton compte (${user.username}) n'a aucun des rôles autorisés : eqima, jirama, aro ou loowatt.`}
      >
        <Button onClick={logout}>Se déconnecter</Button>
      </Message>
    )
  }

  const select = (key) => {
    setCurrent(key)
    if (window.innerWidth < 768) setSidebarOpen(false)
  }

  return (
    <div className="min-h-screen bg-background">
      {sidebarOpen && <div className="fixed inset-0 z-30 bg-black/50 md:hidden" onClick={() => setSidebarOpen(false)} />}
      <Sidebar
        open={sidebarOpen}
        current={current}
        onSelect={select}
        onToggle={() => setSidebarOpen((o) => !o)}
        resources={resources}
        pages={pages}
        assurance={assuranceOk}
        kredit={kreditOk}
        jirama={jiramaOk}
        agences={agencesOk}
        recharges={rechargesOk}
        user={user}
        onLogout={logout}
      />
      <div className={cn('flex min-h-screen flex-col transition-[padding] duration-200', sidebarOpen && 'md:pl-64')}>
        <Header sidebarOpen={sidebarOpen} onToggleSidebar={() => setSidebarOpen((o) => !o)} />
        <main className="flex-1 p-4 md:p-6">
          {resource ? (
            <ResourcePage key={resource.key} resource={resource} />
          ) : assuranceItem ? (
            assuranceItem.mode === 'tout' ? (
              <VoyazeraProPage key={assuranceItem.key} />
            ) : (
              <AssurancePage key={assuranceItem.key} item={assuranceItem} />
            )
          ) : kreditItem ? (
            kreditItem.type === 'consommation' ? (
              <ConsommationsPage key={kreditItem.key} item={kreditItem} />
            ) : (
              <AchatKreditPage key={kreditItem.key} item={kreditItem} />
            )
          ) : jiramaItem ? (
            <AchatKreditPage key={jiramaItem.key} item={jiramaItem} />
          ) : agencesPage ? (
            <AgencesCashpointsPage key={AGENCES_ITEM.key} />
          ) : rechargeItem ? (
            <AchatKreditPage key={rechargeItem.key} item={rechargeItem} />
          ) : page ? (
            <ResteKreditPage key={page.key} />
          ) : (
            <Dashboard />
          )}
        </main>
      </div>
    </div>
  )
}