export const RARETES = [
  { id: 'rare', nom: 'Rare', poids: 61.74, couleur: '#2ecc71' },
  { id: 'super_rare', nom: 'Super rare', poids: 23.75, couleur: '#3498db' },
  { id: 'epique', nom: 'Épique', poids: 9.13, couleur: '#9b59b6' },
  { id: 'mythique', nom: 'Mythique', poids: 3.51, couleur: '#e74c3c' },
  { id: 'legendaire', nom: 'Légendaire', poids: 1.35, couleur: '#f1c40f' },
  { id: 'ultra', nom: 'Ultra légendaire', poids: 0.52, couleur: 'ultra' }
]

export const PAYS = [
  { nom: 'France', code: 'fr', rarete: 'ultra' },
  { nom: 'États-Unis', code: 'us', rarete: 'ultra' },
  { nom: 'Chine', code: 'cn', rarete: 'ultra' },
  { nom: 'Russie', code: 'ru', rarete: 'ultra' },
  { nom: 'Royaume-Uni', code: 'gb', rarete: 'ultra' },
  { nom: 'Allemagne', code: 'de', rarete: 'legendaire' },
  { nom: 'Japon', code: 'jp', rarete: 'legendaire' },
  { nom: 'Inde', code: 'in', rarete: 'legendaire' },
  { nom: 'Brésil', code: 'br', rarete: 'legendaire' },
  { nom: 'Italie', code: 'it', rarete: 'legendaire' },
  { nom: 'Monaco', code: 'mc', rarete: 'legendaire' },
  { nom: 'Vatican', code: 'va', rarete: 'legendaire' },
  { nom: 'Suisse', code: 'ch', rarete: 'mythique' },
  { nom: 'Suède', code: 'se', rarete: 'mythique' },
  { nom: 'Pays-Bas', code: 'nl', rarete: 'mythique' },
  { nom: 'Grèce', code: 'gr', rarete: 'mythique' },
  { nom: 'Danemark', code: 'dk', rarete: 'epique' },
  { nom: 'Maroc', code: 'ma', rarete: 'epique' },
  { nom: 'Pologne', code: 'pl', rarete: 'epique' },
  { nom: 'Islande', code: 'is', rarete: 'epique' },
  { nom: 'Estonie', code: 'ee', rarete: 'super_rare' },
  { nom: 'Népal', code: 'np', rarete: 'super_rare' },
  { nom: 'Sénégal', code: 'sn', rarete: 'super_rare' },
  { nom: 'Paraguay', code: 'py', rarete: 'super_rare' },
  { nom: 'Fidji', code: 'fj', rarete: 'rare' },
  { nom: 'Tonga', code: 'to', rarete: 'rare' },
  { nom: 'Belize', code: 'bz', rarete: 'rare' },
  { nom: 'Gambie', code: 'gm', rarete: 'rare' }
]

export function tirerCarte() {
  const total = RARETES.reduce((s, r) => s + r.poids, 0)
  let t = Math.random() * total
  let rarete = RARETES[0]
  for (const r of RARETES) {
    t -= r.poids
    if (t <= 0) { rarete = r; break }
  }
  const candidats = PAYS.filter((p) => p.rarete === rarete.id)
  const liste = candidats.length ? candidats : PAYS
  return liste[Math.floor(Math.random() * liste.length)]
}
