// Export CSV commun aux pages : séparateur « ; », BOM UTF-8 (Excel lit les accents), fin de ligne Windows.
// entetes : tableau de textes ; lignes : tableau de tableaux de valeurs déjà mises en forme ; fichier : nom du fichier.
export function telechargerCsv(entetes, lignes, fichier) {
    const cellule = (v) => {
      const t = String(v ?? '')
      return /[;"\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t
    }
    const contenu = [entetes, ...lignes].map((l) => l.map(cellule).join(';')).join('\r\n')
    const blob = new Blob([`\ufeff${contenu}`], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const lien = document.createElement('a')
    lien.href = url
    lien.download = fichier
    lien.click()
    URL.revokeObjectURL(url)
  }