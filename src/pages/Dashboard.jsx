import { useCallback, useEffect, useRef, useState } from 'react'
import { cn } from '../lib/utils'
import { loadDashboardData } from '../lib/dashboardData'
import { useRealtime } from '../lib/realtime'
import LiveBadge from '../components/LiveBadge'
import WeekChart from '../components/WeekChart'
import CreditJourChart from '../components/CreditJourChart'
import CreditMensuel from '../components/CreditMensuel'
import HistoriqueAnnuel from '../components/HistoriqueAnnuel'
import { currentUser } from '../lib/auth'

// 6100547 -> « 6.100.547 »
// Nombres entiers : les Ariary sont arrondis (302,84 -> 303 ; 302,30 -> 302), puis « 1.777.303 »
const fmt = (n) => Math.round(Number(n || 0)).toLocaleString('de-DE')
const ar = (n) => `${fmt(n)} Ar`
const mga = (n) => `${fmt(n)} MGA`
const arOuTiret = (n) => (n === null || n === undefined ? '—' : ar(n))   // « — » quand l'API externe est indisponible

function Card({ children }) {
  return <section className="overflow-hidden rounded-md bg-card text-center shadow-md">{children}</section>
}

function CardTitle({ children, value }) {
  return (
    <div className="border-b border-white/10 px-4 py-4">
      <h2 className="text-xl font-semibold">{children}</h2>
      {value !== undefined && <p className="text-lg font-semibold text-eqima-green">{value}</p>}
    </div>
  )
}

function Divider() {
  return <div className="mx-6 border-t border-white/70" />
}

/** Libellé blanc + valeur colorée. */
function Stat({ label, value, color = 'text-eqima-green', big = false }) {
  return (
    <div className="px-2">
      <p className={cn('font-semibold', big ? 'text-base' : 'text-lg')}>{label}</p>
      <p className={cn('font-semibold', color, big ? 'text-3xl' : 'text-lg')}>{value}</p>
    </div>
  )
}

/** Plusieurs statistiques côte à côte. */
function Row({ items }) {
  return (
    <div className="flex justify-around gap-2 px-2 pb-4">
      {items.map((it) => (
        <Stat key={it.label} {...it} />
      ))}
    </div>
  )
}

function Group({ title, value, children }) {
  return (
    <div className="pt-4">
      <Stat label={title} value={value} />
      <div className="pt-3">{children}</div>
    </div>
  )
}

// '2026-11-05' -> '05-11-2026'
/** Intercale un séparateur entre les éléments. */
function withDividers(items) {
  return items.flatMap((item, i) => (i === 0 ? [item] : [<Divider key={`sep-${i}`} />, item]))
}

const NOMS_INDISPO = { factures: 'Factures', recharges: 'Recharges', loowatt: 'Loowatt' }

function formatDate(iso) {
  const [y, m, day] = String(iso).split('-')
  return `${day}-${m}-${y}`
}

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [tick, setTick] = useState(0) // change à chaque rechargement : le graphique de la semaine se recharge avec

  const load = useCallback(async () => {
    try {
      setData(await loadDashboardData())
      setError('')
      setTick((t) => t + 1)
    } catch (e) {
      setError(e.message)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  // Le jour change à minuit : on redemande les chiffres chaque minute
  useEffect(() => {
    const id = setInterval(load, 60000)
    return () => clearInterval(id)
  }, [load])

  // Mises à jour en direct : tout changement de paiement recalcule les chiffres
  const refreshTimer = useRef(null)
  const connected = useRealtime(
    ['/topic/paiements/facture', '/topic/paiements/recharge', '/topic/paiements/loowatt', '/topic/paiements/aro'],
    () => {
      clearTimeout(refreshTimer.current)
      refreshTimer.current = setTimeout(load, 300)
    },
  )
  useEffect(() => () => clearTimeout(refreshTimer.current), [])

  const errorBox = error && (
    <p className="rounded-md border border-red-500/50 bg-red-500/10 p-3 text-sm text-red-400">{error}</p>
  )

  if (!data) return errorBox || <p className="text-sm text-muted-foreground">Chargement…</p>
  const { chiffreAffaires: ca, montant, transactions } = data
  // Blocs dont l'API externe n'a pas répondu : « — » à la place d'un 0 trompeur
  const indispo = new Set(data.indisponibles || [])
  const montantOu = (cle, n) => (indispo.has(cle) ? '—' : ar(n))
  const nombreOu = (cle, n) => (indispo.has(cle) ? '—' : fmt(n))
  const jirakaikyIndispo = indispo.has('factures') || indispo.has('recharges')
  // Blocs visibles selon le rôle (renvoyés par l'API) : eqima = tout, jirama = Jirakaiky, aro = Aro, loowatt = Loowatt
  // Graphiques de la semaine : réservés au seul rôle eqima (le backend refuse aussi les autres)
  const peutVoirGraphiques = !!currentUser()?.roles.includes('eqima')
  const sections = data.sections || { chiffreAffaires: true, jirakaiky: true, aro: true, loowatt: true }
  const nbCartes = (sections.chiffreAffaires ? 1 : 0) + 2

  const groupesMontant = []
  if (sections.jirakaiky) {
    groupesMontant.push(
      <Group key="jirakaiky" title="Jirakaiky" value={jirakaikyIndispo ? '—' : ar(montant.jirakaiky.total)}>
        <Row
          items={[
            { label: 'Factures', value: montantOu('factures', montant.jirakaiky.factures) },
            { label: 'Recharges', value: montantOu('recharges', montant.jirakaiky.recharges) },
          ]}
        />
      </Group>,
    )
  }
  if (sections.aro) {
    groupesMontant.push(
      <Group key="aro" title="Aro" value={ar(montant.aro.total)}>
        <Row
          items={[
            { label: 'Auto Moto', value: ar(montant.aro.autoMoto) },
            { label: 'Voyazera', value: ar(montant.aro.voyazera) },
            { label: 'Voyazera Pro', value: ar(montant.aro.voyazeraPro) },
          ]}
        />
      </Group>,
    )
  }
  if (sections.loowatt) {
    groupesMontant.push(
      <div key="loowatt" className="pb-4 pt-4">
        <Stat label="Loowatt" value={montantOu('loowatt', montant.loowatt)} />
      </div>,
    )
  }

  const groupesNombre = []
  if (sections.jirakaiky) {
    groupesNombre.push(
      <Group key="jirakaiky" title="Jirakaiky" value={jirakaikyIndispo ? '—' : fmt(transactions.jirakaiky.total)}>
        <Row
          items={[
            { label: 'Factures', value: nombreOu('factures', transactions.jirakaiky.factures) },
            { label: 'Recharges', value: nombreOu('recharges', transactions.jirakaiky.recharges) },
          ]}
        />
      </Group>,
    )
  }
  if (sections.aro) {
    groupesNombre.push(
      <Group key="aro" title="Aro" value={fmt(transactions.aro.total)}>
        <Row
          items={[
            { label: 'Auto Moto', value: fmt(transactions.aro.autoMoto) },
            { label: 'Voyazera', value: fmt(transactions.aro.voyazera) },
            { label: 'Voyazera Pro', value: fmt(transactions.aro.voyazeraPro) },
          ]}
        />
      </Group>,
    )
  }
  if (sections.loowatt) {
    groupesNombre.push(
      <div key="loowatt" className="pb-4 pt-4">
        <Stat label="Loowatt" value={nombreOu('loowatt', transactions.loowatt)} />
      </div>,
    )
  }

  return (
    <div className="space-y-5">
      {errorBox}
      <div className="relative rounded-md border-b border-white/10 bg-card py-3 text-center text-lg">
        Situation au {formatDate(data.date)}
        <div className="absolute right-3 top-1/2 hidden -translate-y-1/2 sm:block">
          <LiveBadge connected={connected} />
        </div>
      </div>

      {indispo.size > 0 && (
        <p className="rounded-md border border-amber-500/50 bg-amber-500/10 p-3 text-center text-sm text-amber-400">
          Chiffres indisponibles : {[...indispo].map((c) => NOMS_INDISPO[c] ?? c).join(', ')}. Leur API ne répond pas ou répond autrement que prévu ; ils sont comptés comme 0 dans les totaux.
        </p>
      )}

      <div className={cn('grid gap-5', nbCartes === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-2')}>
        {/* ------------------------------------------------ Chiffre d'affaires (eqima / admin) */}
        {sections.chiffreAffaires && (
          <Card>
            <CardTitle>Chiffre d'affaires</CardTitle>
            <div className="space-y-0.5 px-5 py-4 text-left text-xl font-semibold">
              <p>Kredit : <span className="text-eqima-green">{arOuTiret(ca.kredit)}</span></p>
              {ca.erreurKredit && <p className="px-2 text-xs font-normal text-red-400">{ca.erreurKredit}</p>}
              <p>Cashpoints : <span className="text-eqima-green">{ar(ca.cashpoints)}</span></p>
              <p>Dettes : <span className="text-eqima-green">{arOuTiret(ca.dettes)}</span></p>
              {ca.erreurDettes && <p className="px-2 text-xs font-normal text-red-400">{ca.erreurDettes}</p>}
            </div>
            <Divider />
            <div className="py-4">
              <Stat big label={`Chiffres d'affaires ${ca.annee} :`} value={mga(ca.caAnnee)} color="text-eqima-blue" />
            </div>
            <Divider />
            <div className="py-4">
              <Stat big label={`Kredits ${ca.annee} :`} value={fmt(ca.kreditsAnnee)} color="text-eqima-orange" />
            </div>
            <Divider />
            <div className="py-4">
              <Stat big label="Moyenne des transactions :" value={mga(ca.moyenne)} color="text-eqima-orange" />
            </div>
          </Card>
        )}

        {/* ------------------------------------------------ Montant total */}
        <Card>
          <CardTitle value={ar(montant.total)}>Montant total</CardTitle>
          {withDividers(groupesMontant)}
        </Card>

        {/* ------------------------------------------------ Nombre de transactions */}
        <Card>
          <CardTitle value={fmt(transactions.total)}>Nombre de transactions</CardTitle>
          {withDividers(groupesNombre)}
        </Card>
      </div>

      {/* ------------------------------------------------ Factures, recharges et Loowatt par jour : nombre et montant (rôle eqima seulement) */}
      {peutVoirGraphiques && (
        <div className="grid gap-5 lg:grid-cols-2">
          <WeekChart
            titre="Nombre de FACTURE, RECHARGE ET LOOWATT par jour"
            refreshKey={tick}
            series={[
              { champ: 'factures', nom: 'Factures', couleur: '#48a4d4' },
              { champ: 'recharges', nom: 'Recharges', couleur: '#f0a11a' },
              { champ: 'loowatt', nom: 'Loowatt', couleur: '#21c82e' },
            ]}
          />
          <WeekChart
            titre="Montant FACTURE, RECHARGE ET LOOWATT par jour"
            refreshKey={tick}
            unite="Ar"
            compact
            boutons={{ suivante: '#ff6347', precedente: '#ff7f50' }}
            series={[
              { champ: 'montantFactures', nom: 'Factures', couleur: '#48a4d4' },
              { champ: 'montantRecharges', nom: 'Recharges', couleur: '#f0a11a' },
              { champ: 'montantLoowatt', nom: 'Loowatt', couleur: '#21c82e' },
            ]}
          />
        </div>
      )}

      {/* ------------------------------------------------ Chiffre d'affaire par jour (à gauche) et Kredit / chiffre d'affaires par mois (API cashless, admin / eqima) */}
      {sections.chiffreAffaires && (
        <div className="grid gap-5 lg:grid-cols-2">
          <CreditJourChart refreshKey={tick} />
          {/* Même hauteur que le graphe de gauche : sur grand écran la carte est posée en absolu dans une cellule dont la
              hauteur vient du seul graphe, donc le tableau défile s'il est plus long (12 mois et totaux). */}
          <div className="relative">
            <div className="lg:absolute lg:inset-0">
              <CreditMensuel refreshKey={tick} />
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------ Historique Year to day : transactions par mois (API recharge, rôle eqima) */}
      {peutVoirGraphiques && <HistoriqueAnnuel refreshKey={tick} />}
    </div>
  )
}