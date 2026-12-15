import { api } from './api'

// Bloc « Chiffre d'affaires » : tout vient du backend.
//  - « Chiffres d'affaires de l'année » et « Kredits de l'année » : API cashless (année en cours) ;
//  - « Kredit » (achats de crédit du jour affiché) et « Dettes » (dette actuelle) : API cashless et API des dettes ;
//    null = API indisponible, la carte affiche « — » au lieu d'un 0 trompeur ;
//  - « Cashpoints » : commission du jour, calculée par le backend ;
//  - « Moyenne des transactions » : Montant total ÷ Nombre de transactions du jour (voir moyenneTransactions).
export const CHIFFRE_AFFAIRES_EXEMPLE = {
  kredit: null,
  cashpoints: 0,
  dettes: null,
  annee: new Date().getFullYear(),
  caAnnee: 0,
  kreditsAnnee: 0,
  moyenne: 0,
}

/**
 * Totaux de l'année en cours (chiffre d'affaires en MGA et Kredits achetés), d'après l'API externe cashless
 * via GET /api/dashboard/credit-mensuel. Si cette API est en panne, ils restent à 0 et le reste du dashboard s'affiche.
 */
async function chiffreAffairesAnneeEnCours(sections) {
  if (!sections?.chiffreAffaires) return CHIFFRE_AFFAIRES_EXEMPLE
  try {
    const credit = await api('/api/dashboard/credit-mensuel')
    const courante = credit?.totaux?.[0]   // l'année en cours, puis l'année précédente
    if (!courante) return CHIFFRE_AFFAIRES_EXEMPLE
    return {
      ...CHIFFRE_AFFAIRES_EXEMPLE,
      annee: courante.annee,
      caAnnee: courante.chiffreAffaire ?? 0,
      kreditsAnnee: courante.kredit ?? 0,
    }
  } catch {
    return CHIFFRE_AFFAIRES_EXEMPLE
  }
}

/**
 * Chiffres du tableau de bord.
 * « Montant total » et « Nombre de transactions » viennent du backend (GET /api/dashboard/paiements),
 * pour le jour courant :
 *   total = Jirakaiky + Aro + Loowatt ; Jirakaiky = factures + recharges.
 */
/**
 * Lignes « Kredit » et « Dettes » du jour affiché (API externes, via GET /api/dashboard/chiffre-affaires-jour).
 * Réservé aux rôles qui voient le chiffre d'affaires. Si l'appel échoue, les deux valent null (affichées « — »).
 */
async function kreditEtDettes(stats) {
  if (!stats.sections?.chiffreAffaires) return { kredit: null, dettes: null }
  try {
    const r = await api('/api/dashboard/chiffre-affaires-jour', { params: { date: stats.date } })
    return {
      kredit: r.kredit ?? null,
      dettes: r.dettes ?? null,
      erreurKredit: r.erreurKredit ?? '',   // la cause, affichée sous la ligne quand l'API externe est indisponible
      erreurDettes: r.erreurDettes ?? '',
    }
  } catch (e) {
    const cause = e?.message || 'appel impossible'
    return { kredit: null, dettes: null, erreurKredit: cause, erreurDettes: cause }
  }
}

/**
 * Moyenne des transactions = Montant total ÷ Nombre de transactions du jour affiché (arrondie à l'Ariary).
 * 0 s'il n'y a aucune transaction (pas de division par zéro).
 */
export function moyenneTransactions(stats) {
  const montantTotal = Number(stats?.montant?.total) || 0
  const nombre = Number(stats?.transactions?.total) || 0
  return nombre > 0 ? Math.round(montantTotal / nombre) : 0
}

export async function loadDashboardData() {
  const stats = await api('/api/dashboard/paiements')
  const [annee, jour] = await Promise.all([chiffreAffairesAnneeEnCours(stats.sections), kreditEtDettes(stats)])
  const chiffreAffaires = {
    ...annee,
    kredit: jour.kredit,
    dettes: jour.dettes,
    erreurKredit: jour.erreurKredit,
    erreurDettes: jour.erreurDettes,
    cashpoints: stats.commissionCashpoints ?? 0,   // commission des cashpoints du jour, calculée par le backend
    moyenne: moyenneTransactions(stats),
  }
  return {
    date: stats.date,   // le jour des chiffres (yyyy-MM-dd), donné par le serveur
    sections: stats.sections,   // blocs autorisés pour le rôle de l'utilisateur
    chiffreAffaires,
    montant: stats.montant,
    transactions: stats.transactions,
    indisponibles: stats.indisponibles ?? [],   // blocs (factures, recharges, loowatt) dont l'API externe n'a pas répondu
  }
}