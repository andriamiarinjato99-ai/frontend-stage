import { Building2 } from 'lucide-react'

// Section « AGENCES ET CASHPOINTS » du menu. Les données viennent de l'API cashless (toutes les transactions, top agence)
// et de l'API prod1 (top cashpoint), relayées par notre backend (/api/agences/...), en lecture seule.
// Rôles en minuscules ; le backend vérifie aussi.
export const AGENCES_ROLES = ['admin', 'eqima', 'jirama']

/** Objectif de factures par jour : c'est la ligne « But » du graphique. */
export const BUT_FACTURES = 100

/** EQ-0001 à EQ-0100 */
export const CASHPOINTS = Array.from({ length: 100 }, (_, i) => `EQ-${String(i + 1).padStart(4, '0')}`)

/** 230 à 257 */
export const CODES_AGENCES = Array.from({ length: 28 }, (_, i) => String(230 + i))

// Nom de chaque agence, par code. À COMPLÉTER : un code sans nom est affiché tel quel (« 230 »).
//   exemple :  '230': "Nom de l'agence 230",
export const NOMS_AGENCES = {}

export const nomAgence = (code) => NOMS_AGENCES[String(code)] ?? String(code)

/** 50 ou moins : risque ; 51 à 98 : moyenne ; 99 ou plus : objectif atteint. */
export function niveauPerformance(nombreFactures) {
  if (nombreFactures <= 50) return 'risque'
  if (nombreFactures <= 98) return 'moyenne'
  return 'atteinte'
}

export const AGENCES_ITEM = { key: 'agences-cashpoints', label: 'Agences et CashPoints', icon: Building2 }
export const AGENCES_ENTREES = [AGENCES_ITEM]