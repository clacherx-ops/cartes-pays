const cache = {}

export async function chargerInfos(pays) {
  if (cache[pays.code]) return cache[pays.code]
  const resultat = { photo: null, description: '', capitale: null, habitants: null, superficie: null, region: null, langues: null, monnaie: null }
  try {
    const r = await fetch('https://restcountries.com/v3.1/alpha/' + pays.code + '?fields=name,capital,population,area,subregion,region,languages,currencies')
    if (r.ok) {
      const d = await r.json()
      const c = Array.isArray(d) ? d[0] : d
      if (c) {
        resultat.capitale = c.capital && c.capital[0] ? c.capital[0] : null
        resultat.habitants = c.population != null ? c.population : null
        resultat.superficie = c.area != null ? c.area : null
        resultat.region = c.subregion || c.region || null
        resultat.langues = c.languages ? Object.values(c.languages).join(', ') : null
        resultat.monnaie = c.currencies ? Object.values(c.currencies).map((m) => m.name).join(', ') : null
      }
    }
  } catch (e) {}
  try {
    const titre = encodeURIComponent(pays.nom.replace(/ /g, '_'))
    const w = await fetch('https://fr.wikipedia.org/api/rest_v1/page/summary/' + titre)
    if (w.ok) {
      const s = await w.json()
      resultat.photo = s.originalimage ? s.originalimage.source : (s.thumbnail ? s.thumbnail.source : null)
      resultat.description = s.extract || ''
    }
  } catch (e) {}
  cache[pays.code] = resultat
  return resultat
}

export function courte(texte) {
  if (!texte) return ''
  const t = texte.length > 110 ? texte.slice(0, 107) + '...' : texte
  return t
}
