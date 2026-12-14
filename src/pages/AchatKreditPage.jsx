import { useState } from 'react'
import { ChevronLeft, ChevronRight, Download, Loader2 } from 'lucide-react'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table'
import DetailModal from '../components/DetailModal'
import FactureDetailModal from '../components/FactureDetailModal'
import Pagination from '../components/Pagination'
import { api } from '../lib/api'
import { telechargerCsv } from '../lib/csv'
import { NOMBRES_ITEMS } from '../lib/kredit'

// Page de liste paginée PAR LE SERVEUR, configurée par page : Achat Kredit et Achat en détail (lib/kredit.js), Factures
// JIRAMA (lib/jirama.js). Le tableau ne se remplit qu'au clic sur un bouton d'affichage ; la page est en base 0 ; les lignes
// gardent l'ordre de l'API. Export CSV des lignes chargées.
//
// Configuration d'une page (item) :
//   titre, path, saisies                  obligatoires
//   colonnes                              colonnes fixes ; sans elles, elles sont déduites des champs reçus (+ libelles)
//   colonnesPlus                          colonnes ajoutées, { name, label, constante }
//   variantes                             boutons d'affichage { libelle, params } (par défaut : « Afficher »)
//   nombres, fichierCsv, vocabulaire      choix du nombre d'éléments, nom du CSV, textes
//   detail                                true : un clic sur une ligne ouvre la fenêtre de détail ; 'facture' : même chose, au format Jirakairy (facture JIRAMA) ; 'fiche' : au format Jirakairy avec tous les champs reçus
//   normaliser                            fonction qui ramène une réponse { content, totalPages, … } au format { data, totalPage, totalItem }
//   masquer                               noms de champs à ne pas afficher en colonnes (quand les colonnes sont déduites des champs reçus)

const LIGNES_LOCALES = 200     // au-delà de 500 lignes reçues (« Tous »), on affiche 200 lignes à la fois pour ne pas figer le navigateur
const SEUIL_LOCAL = 500

const MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre']
const ANNEE_COURANTE = new Date().getFullYear()
const ANNEES = Array.from({ length: 11 }, (_, i) => ANNEE_COURANTE - i)   // l'année en cours et les 10 précédentes

const VOCABULAIRE_DEFAUT = {
  sousTitre: 'Achats de crédit (Kredit), en lecture seule.',
  nombre: "Nombre d'achats à afficher",
  unite: 'achat',
  aucun: 'Aucun achat.',
}
const VARIANTES_DEFAUT = [{ libelle: 'Afficher', params: {} }]

const milliers = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')   // 1234567.4 -> « 1 234 567 »
const humaniser = (nom) => nom.replace(/([A-Z])/g, ' $1').replace(/[_-]+/g, ' ').replace(/^./, (c) => c.toUpperCase())
const estObjet = (v) => v !== null && typeof v === 'object'

function formater(colonne, valeur) {
  if (valeur === null || valeur === undefined || valeur === '') return ''
  if (colonne.type === 'montant') {
    const n = Number(valeur)
    return Number.isFinite(n) ? milliers(n) : String(valeur)
  }
  if (typeof valeur === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(valeur)) {
    const d = new Date(valeur)
    if (!Number.isNaN(d.getTime())) return d.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
  }
  return String(valeur)
}

/** Colonne déduite d'un nom de champ : les montants, frais et totaux sont alignés à droite avec séparateur de milliers. */
const colonneDe = (nom, libelles = {}) => ({
  name: nom,
  label: libelles[nom] ?? humaniser(nom),
  type: /montant|^frais|^total|somme/i.test(nom) ? 'montant' : undefined,
})

/** Colonnes déduites des champs réellement reçus (hors objets imbriqués), dans l'ordre d'apparition. */
function colonnesDepuis(lignes, libelles, masquer = []) {
  const noms = []
  lignes.slice(0, 200).forEach((l) => Object.keys(l || {}).forEach((k) => !noms.includes(k) && !masquer.includes(k) && !estObjet(l[k]) && noms.push(k)))
  return noms.map((n) => colonneDe(n, libelles))
}

/** item : la configuration d'une page (voir l'en-tête). */
export default function AchatKreditPage({ item }) {
  const [nombreItem, setNombreItem] = useState(10)
  const [saisie, setSaisie] = useState({
    idCashpoint: '', dateDebut: '', dateFin: '', date: '', annee: String(ANNEE_COURANTE), mois: String(new Date().getMonth() + 1),
  })
  const [resultat, setResultat] = useState(null)   // { data, totalPage, totalItem, page, params }
  const [pageLocale, setPageLocale] = useState(0)
  const [chargement, setChargement] = useState(false)
  const [erreur, setErreur] = useState('')
  const [detail, setDetail] = useState(null)       // ligne dont la fenêtre de détail est ouverte

  const v = { ...VOCABULAIRE_DEFAUT, ...item.vocabulaire }
  const variantes = item.variantes ?? VARIANTES_DEFAUT
  const change = (champ) => (e) => setSaisie((s) => ({ ...s, [champ]: e.target.value }))

  /** Problème éventuel dans la saisie, avant d'appeler le serveur. */
  function verifier() {
    const s = item.saisies
    if (s.includes('idCashpoint') && !/^\d+$/.test(saisie.idCashpoint.trim())) return "Saisis l'identifiant du cashpoint (un nombre)."
    if (s.includes('dateDebut') && (!saisie.dateDebut || !saisie.dateFin)) return 'Renseigne la date de début et la date de fin.'
    if (s.includes('dateDebut') && saisie.dateDebut > saisie.dateFin) return 'La date de début doit précéder la date de fin.'
    if (s.includes('date') && !saisie.date) return 'Choisis la date.'
    return ''
  }

  async function lancer(page, params) {
    if (chargement) return   // un clic pendant un chargement est ignoré
    setChargement(true)
    setErreur('')
    try {
      const brut = await api(item.path, { params: { page, ...params } })
      const data = item.normaliser ? item.normaliser(brut) : brut
      setResultat({ data: data?.data ?? [], totalPage: data?.totalPage ?? 0, totalItem: data?.totalItem ?? 0, page, params })
      setPageLocale(0)
    } catch (e) {
      setErreur(e.message)
    } finally {
      setChargement(false)
    }
  }

  function afficher(variante) {
    const probleme = verifier()
    if (probleme) return setErreur(probleme)
    const params = { nombreItem, ...variante.params }
    item.saisies.forEach((champ) => {
      params[champ] = champ === 'idCashpoint' ? saisie.idCashpoint.trim() : saisie[champ]
    })
    lancer(0, params)   // un nouvel affichage repart de la première page
  }

  // La pagination réutilise les paramètres de l'affichage en cours (dont « success »), même si les champs ont été modifiés depuis
  const aller = (page) => lancer(page, resultat.params)

  const lignes = resultat?.data ?? []
  const colonnes = [...(item.colonnes ?? colonnesDepuis(lignes, item.libelles, item.masquer)), ...(item.colonnesPlus ?? [])]
  const valeurCellule = (c, l) => (c.constante !== undefined ? c.constante : formater(c, l[c.name]))

  function exporterCsv() {
    telechargerCsv(
      colonnes.map((c) => c.label),
      lignes.map((l) => colonnes.map((c) => valeurCellule(c, l))),
      item.fichierCsv ?? 'AchatKredit.csv',
    )
  }

  /** Détail d'une ligne : tous ses champs, dans l'ordre reçu. */
  const champsDetail = (l) =>
    Object.keys(l)
      .filter((k) => !estObjet(l[k]) && !(item.masquer ?? []).includes(k))
      .map((k) => ({ label: item.libelles?.[k] ?? humaniser(k), valeur: formater(colonneDe(k, item.libelles), l[k]) }))

  const local = lignes.length > SEUIL_LOCAL
  const visibles = local ? lignes.slice(pageLocale * LIGNES_LOCALES, (pageLocale + 1) * LIGNES_LOCALES) : lignes
  const pagesLocales = Math.ceil(lignes.length / LIGNES_LOCALES)
  const paginationServeur = resultat && resultat.totalPage > 1 && resultat.params.nombreItem < resultat.totalItem
  const largeur = Math.max(colonnes.length, 1)

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{item.titre}</h1>
        <p className="text-sm text-muted-foreground">{v.sousTitre}</p>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <label className="space-y-1 text-xs text-muted-foreground">
          {v.nombre}
          <select
            className="block h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground"
            value={nombreItem}
            onChange={(e) => setNombreItem(Number(e.target.value))}
          >
            {(item.nombres ?? NOMBRES_ITEMS).map((n) => (
              <option key={n.valeur} value={n.valeur}>{n.libelle}</option>
            ))}
          </select>
        </label>

        {item.saisies.includes('idCashpoint') && (
          <label className="space-y-1 text-xs text-muted-foreground">
            Id Cashpoint
            <Input type="number" min="0" className="w-36" value={saisie.idCashpoint} onChange={change('idCashpoint')} />
          </label>
        )}
        {item.saisies.includes('mois') && (
          <label className="space-y-1 text-xs text-muted-foreground">
            Mois
            <select className="block h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground" value={saisie.mois} onChange={change('mois')}>
              {MOIS.map((nom, i) => (
                <option key={nom} value={i + 1}>{nom}</option>
              ))}
            </select>
          </label>
        )}
        {item.saisies.includes('annee') && (
          <label className="space-y-1 text-xs text-muted-foreground">
            Année
            <select className="block h-9 rounded-md border border-input bg-background px-2 text-sm text-foreground" value={saisie.annee} onChange={change('annee')}>
              {ANNEES.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </label>
        )}
        {item.saisies.includes('dateDebut') && (
          <>
            <label className="space-y-1 text-xs text-muted-foreground">
              Date début
              <Input type="date" className="w-40" value={saisie.dateDebut} onChange={change('dateDebut')} />
            </label>
            <label className="space-y-1 text-xs text-muted-foreground">
              Date Fin
              <Input type="date" className="w-40" value={saisie.dateFin} onChange={change('dateFin')} />
            </label>
          </>
        )}
        {item.saisies.includes('date') && (
          <label className="space-y-1 text-xs text-muted-foreground">
            Date
            <Input type="date" className="w-40" value={saisie.date} onChange={change('date')} />
          </label>
        )}

        {variantes.map((variante, i) => (
          <Button key={variante.libelle} variant={i === 0 ? undefined : 'outline'} onClick={() => afficher(variante)} disabled={chargement}>
            {chargement && i === 0 && <Loader2 className="animate-spin" />} {variante.libelle}
          </Button>
        ))}
        <Button className="ml-auto bg-emerald-600 text-white hover:bg-emerald-500" onClick={exporterCsv} disabled={!resultat || lignes.length === 0}>
          <Download /> Exporter en CSV
        </Button>
      </div>

      {erreur && <p className="rounded-md border border-red-500/50 bg-red-500/10 p-3 text-sm text-red-400">{erreur}</p>}

      <div className="max-h-[34rem] overflow-auto rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {colonnes.map((c) => (
                <TableHead key={c.name} className={c.type === 'montant' ? 'whitespace-nowrap text-right' : 'whitespace-nowrap'}>{c.label}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {chargement && !resultat ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={largeur} className="h-24 text-center text-muted-foreground">
                  <Loader2 className="mx-auto size-5 animate-spin" />
                </TableCell>
              </TableRow>
            ) : visibles.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={largeur} className="h-24 text-center text-muted-foreground">
                  {resultat ? v.aucun : 'Choisis les options puis clique sur Afficher.'}
                </TableCell>
              </TableRow>
            ) : (
              visibles.map((l, i) => (
                <TableRow
                  key={`${l.id ?? 'x'}-${pageLocale}-${i}`}
                  className={item.detail ? 'cursor-pointer' : undefined}
                  onClick={item.detail ? () => setDetail(l) : undefined}
                >
                  {colonnes.map((c) => (
                    <TableCell key={c.name} className={c.type === 'montant' ? 'whitespace-nowrap text-right' : 'whitespace-nowrap'}>
                      {valeurCellule(c, l)}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {resultat && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <p className="text-muted-foreground">
            {resultat.totalItem} {v.unite}{resultat.totalItem > 1 ? 's' : ''} au total
            {paginationServeur && ` · page ${resultat.page + 1} sur ${resultat.totalPage}`}
          </p>
          <div className="flex flex-wrap items-center gap-4">
            {local && (
              <div className="flex items-center gap-2 text-muted-foreground">
                Lignes {pageLocale * LIGNES_LOCALES + 1}–{Math.min((pageLocale + 1) * LIGNES_LOCALES, lignes.length)} sur {lignes.length}
                <Button variant="outline" size="icon" disabled={pageLocale === 0} onClick={() => setPageLocale(pageLocale - 1)} aria-label="Lignes précédentes">
                  <ChevronLeft />
                </Button>
                <Button variant="outline" size="icon" disabled={pageLocale >= pagesLocales - 1} onClick={() => setPageLocale(pageLocale + 1)} aria-label="Lignes suivantes">
                  <ChevronRight />
                </Button>
              </div>
            )}
            {paginationServeur && <Pagination page={resultat.page} total={resultat.totalPage} onChange={aller} disabled={chargement} />}
          </div>
        </div>
      )}

      {detail && (item.detail === 'facture' ? (
        <FactureDetailModal facture={detail} onClose={() => setDetail(null)} />
      ) : item.detail === 'fiche' ? (
        <FactureDetailModal champs={champsDetail(detail)} onClose={() => setDetail(null)} />
      ) : (
        <DetailModal titre={item.titre} champs={champsDetail(detail)} onClose={() => setDetail(null)} />
      ))}
    </div>
  )
}