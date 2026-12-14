import { useEffect, useState } from 'react'

// Fenêtre de détail au format Jirakairy (facture JIRAMA, code de recharge, duplicata) : fond blanc, logo Jirakairy, lignes « Libellé : valeur » centrées (valeurs en bleu)
// et bouton « Ok » orange. Se ferme avec Ok, Échap ou un clic à côté.
//
// Le logo se place dans le dossier public/ sous le nom ci-dessous. S'il est absent, la fenêtre s'affiche simplement sans logo.
const LOGO_JIRAKAIRY = '/jirakairy.png'

const MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre']

/** Première valeur non vide parmi plusieurs noms de champ possibles (l'API n'a pas toujours exactement le même nom). */
function premier(facture, noms) {
  for (const nom of noms) {
    const v = facture?.[nom]
    if (v !== undefined && v !== null && v !== '') return v
  }
  return ''
}

/** 11 -> « Novembre » ; une valeur déjà en lettres est gardée telle quelle. */
function libelleMois(valeur) {
  const n = Number(valeur)
  return Number.isInteger(n) && n >= 1 && n <= 12 ? MOIS[n - 1] : valeur
}

/** Les lignes affichées, dans l'ordre de la maquette. */
function lignesDe(f) {
  const montant = premier(f, ['montantFacture', 'montant'])
  const etat = premier(f, ['etat', 'statut'])
  return [
    ['id', premier(f, ['id'])],
    ['Nom Client', premier(f, ['nomClient', 'client'])],
    ['Adresse', premier(f, ['adresse'])],
    ['Ref Client', premier(f, ['refClient'])],
    ['Ref Facture', premier(f, ['refFacture'])],
    ['Ref Transaction', premier(f, ['refTransaction'])],
    ['N° Payeur', premier(f, ['numeroPayeur'])],
    ['N° Cashpoint', premier(f, ['numeroCashpoint'])],
    ['N° Reçu Jirama', premier(f, ['numeroRecuJirama', 'numeroRecu', 'codeRecu'])],
    ['Montant Facture', montant === '' ? '' : `${montant} Ariary`],
    ['Mois', libelleMois(premier(f, ['mois']))],
    ['Année', premier(f, ['annee'])],
    ['Operateur', premier(f, ['operateur'])],
    ['Caissier', premier(f, ['caissier'])],
    ['Statut Paiement', String(etat).toUpperCase()],
    ['Date de paiement', premier(f, ['datePaiement'])],
  ]
}

// facture : une facture JIRAMA (lignes et ordre fixés ci-dessus).
// champs  : à la place, une liste [{ label, valeur }] déjà prête (tous les champs d'un code de recharge, par exemple).
export default function FactureDetailModal({ facture, champs, onClose }) {
  const [logoOk, setLogoOk] = useState(true)
  const lignes = champs ? champs.map((c) => [c.label, c.valeur]) : lignesDe(facture)

  useEffect(() => {
    const surTouche = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', surTouche)
    return () => window.removeEventListener('keydown', surTouche)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose} role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Détail de la facture"
        className="max-h-[90vh] w-full max-w-md overflow-auto rounded-lg bg-white p-6 text-slate-900 shadow-xl animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        {logoOk && (
          <img
            src={LOGO_JIRAKAIRY}
            alt="Jirakairy"
            className="mx-auto mb-4 h-20 w-auto"
            onError={() => setLogoOk(false)}
          />
        )}

        <div className="space-y-1 text-center text-sm">
          {lignes.map(([libelle, valeur]) => (
            <p key={libelle} className="break-words">
              {libelle} : <span className="text-blue-700">{valeur === '' ? '—' : valeur}</span>
            </p>
          ))}
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="rounded-md bg-orange-500 px-6 py-2 text-sm font-semibold text-white transition-colors hover:bg-orange-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
          >
            Ok
          </button>
        </div>
      </div>
    </div>
  )
}