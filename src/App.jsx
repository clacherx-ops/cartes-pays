import { useEffect, useState } from 'react'
import { supabase } from './supabase.js'
import { PAYS, RARETES, tirerCarte } from './pays.js'
import { chargerInfos, courte } from './infos.js'

const MAX_PAQUETS = 5
const RECHARGE_MS = 10 * 60 * 1000
const PRIX_PAQUET = 50
const RECOMPENSES = [5, 10, 15, 20, 25, 30, 35]
const ORDRE = ['ultra', 'legendaire', 'mythique', 'epique', 'super_rare', 'rare']

function Logo({ taille }) {
  return (
    <svg viewBox="0 0 100 100" width={taille} height={taille}>
      <circle cx="50" cy="52" r="26" fill="rgba(109,124,255,0.2)" stroke="#8fa0ff" strokeWidth="3" />
      <path d="M24 52H76M50 26C38 40 38 64 50 78M50 26C62 40 62 64 50 78" fill="none" stroke="#8fa0ff" strokeWidth="2" />
      <ellipse cx="50" cy="52" rx="44" ry="13" fill="none" stroke="#c58bff" strokeWidth="3" transform="rotate(-24 50 52)" />
      <path d="M80 18L83 27L92 28L85 34L87 43L80 38L73 43L75 34L68 28L77 27Z" fill="#f7c948" />
    </svg>
  )
}

let audioCtx = null
function son(freq, duree, type = 'sine', volume = 0.15, delai = 0) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)()
    const o = audioCtx.createOscillator()
    const g = audioCtx.createGain()
    o.type = type
    o.frequency.value = freq
    const t = audioCtx.currentTime + delai
    g.gain.setValueAtTime(volume, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree)
    o.connect(g)
    g.connect(audioCtx.destination)
    o.start(t)
    o.stop(t + duree)
  } catch (e) {}
}
function sonOuverture() { son(180, 0.5, 'sawtooth', 0.12); son(260, 0.5, 'sawtooth', 0.1, 0.15); son(520, 0.35, 'triangle', 0.15, 0.5) }
function sonClic() { son(660, 0.12, 'triangle', 0.15) }
function sonRevele(rarete) {
  const notes = { rare: [523], super_rare: [523, 659], epique: [523, 659, 784], mythique: [523, 659, 784, 1047], legendaire: [523, 659, 784, 1047, 1319], ultra: [523, 659, 784, 1047, 1319, 1568, 2093] }
  const l = notes[rarete] || [523]
  l.forEach((f, i) => son(f, 0.4, 'triangle', 0.16, i * 0.09))
}
function sonRoue() { for (let i = 0; i < 14; i++) son(300 + i * 25, 0.08, 'square', 0.06, i * 0.22) }

function Carte({ pays, grise, onClick, grande, nouveau }) {
  const r = RARETES.find((x) => x.id === pays.rarete)
  const style = { '--c': r.couleur === 'ultra' ? '#8e44ad' : r.couleur }
  const [infos, setInfos] = useState(null)
  useEffect(() => {
    let vivant = true
    chargerInfos(pays).then((i) => { if (vivant) setInfos(i) })
    return () => { vivant = false }
  }, [pays.code])
  const fond = infos && infos.photo ? infos.photo : 'https://picsum.photos/seed/' + pays.code + '/400/260'
  return (
    <div className={'carte ' + pays.rarete + (grise ? ' grise' : '') + (grande ? ' carte-grande' : '') + (nouveau ? ' entree' : '')} style={style} onClick={onClick}>
      <div className="haut">
        <div className="nom">{pays.nom}</div>
        <img className="drapeau" src={'https://flagcdn.com/w80/' + pays.code + '.png'} alt="" />
      </div>
      <div className="image" style={{ backgroundImage: 'url(' + fond + ')' }} />
      <div className="description">{infos ? courte(infos.description) : '...'}</div>
      <div className="bas">{r.nom}</div>
    </div>
  )
}

function Fiche({ pays, onFermer }) {
  const [infos, setInfos] = useState(null)
  useEffect(() => { chargerInfos(pays).then(setInfos) }, [pays.code])
  const nombre = (n) => (n != null ? Number(n).toLocaleString('fr-FR') : 'inconnu')
  return (
    <div className="fiche" onClick={onFermer}>
      <div className="contenu" onClick={(e) => e.stopPropagation()}>
        <Carte pays={pays} grande />
        <div className="infos">
          <div className="info large"><b>Description</b>{infos ? (infos.description || 'inconnue') : '...'}</div>
          <div className="info"><b>Capitale</b>{infos ? (infos.capitale || 'inconnue') : '...'}</div>
          <div className="info"><b>Habitants</b>{infos ? nombre(infos.habitants) : '...'}</div>
          <div className="info"><b>Superficie</b>{infos ? (infos.superficie != null ? nombre(infos.superficie) + ' km2' : 'inconnue') : '...'}</div>
          <div className="info"><b>Région</b>{infos ? (infos.region || 'inconnue') : '...'}</div>
          <div className="info"><b>Langues</b>{infos ? (infos.langues || 'inconnues') : '...'}</div>
          <div className="info"><b>Monnaie</b>{infos ? (infos.monnaie || 'inconnue') : '...'}</div>
        </div>
        <p className="centre"><button className="second" onClick={onFermer}>Fermer</button></p>
      </div>
    </div>
  )
}

function Connexion() {
  const [pseudo, setPseudo] = useState('')
  const [mdp, setMdp] = useState('')
  const [msg, setMsg] = useState('')
  const email = (p) => p.trim().toLowerCase() + '@cartes-pays.app'
  async function entrer() {
    const { error } = await supabase.auth.signInWithPassword({ email: email(pseudo), password: mdp })
    if (error) setMsg('Pseudo ou mot de passe incorrect')
  }
  async function creer() {
    if (pseudo.trim().length < 3 || mdp.length < 6) { setMsg('Pseudo : 3 lettres minimum. Mot de passe : 6 caractères minimum.'); return }
    const { data, error } = await supabase.auth.signUp({ email: email(pseudo), password: mdp })
    if (error) { setMsg(error.message); return }
    if (data.user) await supabase.from('profiles').insert({ id: data.user.id, pseudo: pseudo.trim() })
  }
  return (
    <div className="page connexion">
      <div className="logo-centre" style={{ textAlign: 'center', marginTop: 30 }}><Logo taille={90} /></div>
      <div className="logo">EXPLORIUM</div>
      <div className="sous-logo">Collectionne tous les pays du monde</div>
      <div className="verre">
        <input placeholder="Pseudo" value={pseudo} onChange={(e) => setPseudo(e.target.value)} />
        <input placeholder="Mot de passe" type="password" value={mdp} onChange={(e) => setMdp(e.target.value)} />
        <div className="ligne">
          <button onClick={entrer}>Se connecter</button>
          <button className="second" onClick={creer}>Créer un compte</button>
        </div>
        <p className="petit">{msg}</p>
      </div>
    </div>
  )
}

function Jeu({ user }) {
  const [profil, setProfil] = useState(null)
  const [cartes, setCartes] = useState([])
  const [onglet, setOnglet] = useState('paquets')
  const [maintenant, setMaintenant] = useState(Date.now())
  const [erreur, setErreur] = useState('')
  const [scene, setScene] = useState(null)
  const [fiche, setFiche] = useState(null)
  const [angle, setAngle] = useState(0)
  const [gainRoue, setGainRoue] = useState(null)
  const [joueurs, setJoueurs] = useState([])
  const [toutesCartes, setToutesCartes] = useState([])
  const [mesAmis, setMesAmis] = useState([])
  const [pseudoAmi, setPseudoAmi] = useState('')
  const [msgAmi, setMsgAmi] = useState('')
  const [voirAmi, setVoirAmi] = useState(null)

  useEffect(() => { const t = setInterval(() => setMaintenant(Date.now()), 1000); return () => clearInterval(t) }, [])

  async function charger() {
    let { data: p } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle()
    if (!p) {
      const pseudo = (user.email || 'joueur').split('@')[0]
      const { data: cree, error } = await supabase.from('profiles').insert({ id: user.id, pseudo }).select().single()
      if (error) { setErreur(error.message); return }
      p = cree
    }
    const { data: c } = await supabase.from('cartes_possedees').select('*').eq('user_id', user.id)
    const { data: j } = await supabase.from('profiles').select('id,pseudo')
    const { data: tc } = await supabase.from('cartes_possedees').select('user_id,pays,quantite')
    const { data: am } = await supabase.from('amis').select('ami_id').eq('user_id', user.id)
    setProfil(p); setCartes(c || []); setJoueurs(j || []); setToutesCartes(tc || []); setMesAmis((am || []).map((x) => x.ami_id))
  }
  useEffect(() => { charger() }, [])

  function paquetsActuels() {
    if (!profil) return { n: 0, reste: 0 }
    const ecoule = maintenant - new Date(profil.derniere_recharge).getTime()
    const gagnes = Math.floor(ecoule / RECHARGE_MS)
    const n = Math.min(MAX_PAQUETS, profil.paquets + Math.max(0, gagnes))
    const reste = n >= MAX_PAQUETS ? 0 : RECHARGE_MS - (ecoule % RECHARGE_MS)
    return { n, reste }
  }

  async function ajouter(userId, nomPays, delta) {
    const { data } = await supabase.from('cartes_possedees').select('*').eq('user_id', userId).eq('pays', nomPays).maybeSingle()
    if (data) await supabase.from('cartes_possedees').update({ quantite: data.quantite + delta }).eq('id', data.id)
    else if (delta > 0) await supabase.from('cartes_possedees').insert({ user_id: userId, pays: nomPays, quantite: delta })
  }

  async function ouvrirPaquet(nombre = 1) {
    const { n } = paquetsActuels()
    const k = Math.min(nombre, n)
    if (k < 1) return
    const sortis = []
    for (let i = 0; i < k * 3; i++) sortis.push(tirerCarte())
    for (const p of sortis) await ajouter(user.id, p.nom, 1)
    await supabase.from('profiles').update({ paquets: n - k, derniere_recharge: new Date().toISOString() }).eq('id', user.id)
    sonOuverture()
    setScene({ etape: 'paquet', cartes: sortis, i: 0 })
    setTimeout(() => { setScene((s) => (s ? { ...s, etape: 'carte' } : s)); sonRevele(sortis[0].rarete) }, 1700)
    charger()
  }

  function suivante() {
    sonClic()
    setScene((s) => {
      if (!s) return s
      if (s.i + 1 >= s.cartes.length) return null
      setTimeout(() => sonRevele(s.cartes[s.i + 1].rarete), 150)
      return { ...s, i: s.i + 1 }
    })
  }

  async function acheterPaquet() {
    if (profil.gemmes < PRIX_PAQUET) return
    const { n } = paquetsActuels()
    if (n >= MAX_PAQUETS) return
    sonClic()
    await supabase.from('profiles').update({ gemmes: profil.gemmes - PRIX_PAQUET, paquets: n + 1, derniere_recharge: new Date().toISOString() }).eq('id', user.id)
    charger()
  }

  const aujourdhui = () => new Date().toISOString().slice(0, 10)
  const hier = () => new Date(Date.now() - 86400000).toISOString().slice(0, 10)
  function etatSerie() {
    if (!profil) return { serie: 0, dispo: false }
    const d = profil.derniere_recompense
    if (d === aujourdhui()) return { serie: profil.serie, dispo: false }
    if (d === hier()) return { serie: profil.serie, dispo: true }
    return { serie: 0, dispo: true }
  }

  async function recupererRecompense() {
    const { serie, dispo } = etatSerie()
    if (!dispo) return
    const gain = RECOMPENSES[serie % 7]
    sonClic(); son(880, 0.3, 'triangle', 0.15, 0.1); son(1175, 0.4, 'triangle', 0.15, 0.25)
    await supabase.from('profiles').update({ gemmes: profil.gemmes + gain, serie: serie + 1, derniere_recompense: aujourdhui() }).eq('id', user.id)
    charger()
  }

  async function lancerRoue() {
    const { serie } = etatSerie()
    if (serie < 7 || gainRoue !== null) return
    const gain = 10 + Math.floor(Math.random() * 41)
    sonRoue()
    setAngle((a) => a + 1440 + Math.floor(Math.random() * 360))
    setTimeout(async () => {
      setGainRoue(gain)
      son(988, 0.3, 'triangle', 0.16); son(1319, 0.5, 'triangle', 0.16, 0.2)
      await supabase.from('profiles').update({ gemmes: profil.gemmes + gain, serie: 0, derniere_recompense: aujourdhui() }).eq('id', user.id)
      charger()
    }, 3300)
  }

  async function ajouterAmi() {
    setMsgAmi('')
    const cible = joueurs.find((j) => j.pseudo.toLowerCase() === pseudoAmi.trim().toLowerCase())
    if (!cible) { setMsgAmi('Aucun joueur avec ce pseudo.'); return }
    if (cible.id === user.id) { setMsgAmi("C'est toi !"); return }
    if (mesAmis.includes(cible.id)) { setMsgAmi('Déjà dans ta liste.'); return }
    const { error } = await supabase.from('amis').insert({ user_id: user.id, ami_id: cible.id })
    if (error) { setMsgAmi(error.message); return }
    setPseudoAmi(''); setMsgAmi('Ami ajouté !'); charger()
  }
  async function retirerAmi(id) {
    await supabase.from('amis').delete().eq('user_id', user.id).eq('ami_id', id)
    charger()
  }

  if (!profil) return <div className="page">{erreur ? 'Erreur : ' + erreur : 'Chargement...'}</div>
  const { n, reste } = paquetsActuels()
  const min = Math.floor(reste / 60000), sec = Math.floor((reste % 60000) / 1000)
  const poss = {}
  cartes.forEach((c) => { if (c.quantite > 0) poss[c.pays] = c.quantite })
  const mesCartes = PAYS.filter((p) => poss[p.nom])
  const { serie, dispo } = etatSerie()
  const pseudoDe = (id) => (joueurs.find((j) => j.id === id) || {}).pseudo || 'Joueur'

  const scores = joueurs.map((j) => {
    const noms = new Set(toutesCartes.filter((c) => c.user_id === j.id && c.quantite > 0).map((c) => c.pays))
    return { id: j.id, pseudo: j.pseudo, score: noms.size }
  }).sort((a, b) => b.score - a.score)

  const cartesDe = (id) => {
    const m = {}
    toutesCartes.filter((c) => c.user_id === id && c.quantite > 0).forEach((c) => { m[c.pays] = c.quantite })
    return m
  }

  const pourcent = Math.round((mesCartes.length / PAYS.length) * 100)

  function Classeur({ possedees, cliquable }) {
    return (
      <div>
        {ORDRE.map((id) => {
          const r = RARETES.find((x) => x.id === id)
          const liste = PAYS.filter((p) => p.rarete === id)
          const eu = liste.filter((p) => possedees[p.nom]).length
          return (
            <div key={id}>
              <div className="classeur-titre" style={{ '--c': r.couleur === 'ultra' ? '#8e44ad' : r.couleur }}>
                <span className="pastille" />{r.nom}<span className="compte">{eu} / {liste.length}</span>
              </div>
              <div className="grille">
                {liste.map((p) => <Carte key={p.nom} pays={p} grise={!possedees[p.nom]} onClick={() => possedees[p.nom] && cliquable && (sonClic(), setFiche(p))} />)}
              </div>
            </div>
          )
        })}
      </div>
    )
  }

  return (
    <div className="page">
      <div className="entete">
        <div className="entete-gauche">
          <div className="logo-bloc"><Logo taille={44} /><div className="marque">EXPLORIUM</div></div>
          <div className="menu">
            {[['paquets', 'Paquets'], ['collection', 'Classeur'], ['recompense', 'Récompense'], ['classement', 'Classement'], ['amis', 'Amis']].map(([id, nom]) => (
              <button key={id} className={onglet === id ? 'actif' : ''} onClick={() => { sonClic(); setOnglet(id); setVoirAmi(null) }}>{nom}</button>
            ))}
          </div>
        </div>
        <div className="entete-droite">
          <div className="pastille-info">{n < MAX_PAQUETS ? 'Prochain paquet ' + min + ':' + String(sec).padStart(2, '0') : 'Stock plein'}</div>
          <div className="pastille-info gemme">{'\u25C6'} {profil.gemmes}</div>
          <button className="second" onClick={() => supabase.auth.signOut()}>{profil.pseudo}</button>
        </div>
      </div>

      {onglet === 'paquets' && (
        <div className="mise-en-page">
          <div className="scene-paquets">
            <div className="halo">
              <div className="grand-paquet">
                <Logo taille={120} />
                <div className="nom-paquet">EXPLORIUM</div>
                <div className="trait" />
                <div className="collection">Collection Pays</div>
              </div>
            </div>
            <div className="stock">
              {Array.from({ length: MAX_PAQUETS }).map((_, i) => <div key={i} className={'dos ' + (i < n ? 'plein' : '')} />)}
            </div>
            <div className="compteur-paquet">{n} paquet{n > 1 ? 's' : ''} sur {MAX_PAQUETS}{n < MAX_PAQUETS ? ', le suivant dans ' + min + ' min ' + sec + ' s' : ''}</div>
            <div className="boutons-ouvrir">
              <button disabled={n < 1} onClick={() => ouvrirPaquet(1)}>Ouvrir x1</button>
              <button disabled={n < 5} onClick={() => ouvrirPaquet(5)}>Ouvrir x5</button>
              <button className="or" disabled={profil.gemmes < PRIX_PAQUET || n >= MAX_PAQUETS} onClick={acheterPaquet}>Acheter ({PRIX_PAQUET} {'\u25C6'})</button>
            </div>
          </div>
          <div className="panneau">
            <h3>COLLECTION PAYS</h3>
            <div className="petit">TA COLLECTION</div>
            <div className="gros">{mesCartes.length} <span className="petit">/ {PAYS.length}</span></div>
            <div className="barre-fond"><div className="barre-remplie" style={{ width: pourcent + '%' }} /></div>
            {ORDRE.map((id) => {
              const r = RARETES.find((x) => x.id === id)
              const total = PAYS.filter((p) => p.rarete === id).length
              const eu = PAYS.filter((p) => p.rarete === id && poss[p.nom]).length
              return (
                <div className="rang-ligne" key={id} style={{ '--c': r.couleur === 'ultra' ? '#8e44ad' : r.couleur }}>
                  <span className="pastille-rar" />{r.nom}<span className="valeur">{eu} / {total} · {r.poids} %</span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {onglet === 'collection' && (
        <div>
          <p className="petit">{mesCartes.length} pays sur {PAYS.length}</p>
          <Classeur possedees={poss} cliquable />
        </div>
      )}

      {onglet === 'recompense' && (
        <div className="verre centre">
          <h2>Récompense quotidienne</h2>
          <div className="jours">
            {RECOMPENSES.map((g, i) => (
              <div key={i} className={'jour ' + (i < serie % 7 || (serie >= 7 && !dispo) ? 'fait' : '') + (i === serie % 7 && dispo ? ' courant' : '')}>
                Jour {i + 1}<b>{g} {'\u25C6'}</b>
              </div>
            ))}
          </div>
          {serie < 7 && <button className="or" disabled={!dispo} onClick={recupererRecompense}>{dispo ? 'Récupérer ' + RECOMPENSES[serie % 7] + ' gemmes' : 'Reviens demain'}</button>}
          {serie >= 7 && (
            <div>
              <p>Série de 7 jours terminée ! Lance la roue : de 10 à 50 gemmes.</p>
              <div className="roue" style={{ transform: 'rotate(' + angle + 'deg)' }} />
              {gainRoue === null ? <button className="or" onClick={lancerRoue}>Lancer la roue</button> : <h2>Tu gagnes {gainRoue} {'\u25C6'} !</h2>}
            </div>
          )}
          <p className="petit">Si tu rates un jour, ta série repart de zéro.</p>
        </div>
      )}

      {onglet === 'classement' && (
        <div className="liste-joueurs">
          <h2>Classement mondial</h2>
          <p className="petit">Classé par nombre de pays différents collectionnés.</p>
          {scores.map((s, i) => (
            <div className="joueur" key={s.id}>
              <div className="rang">{i + 1}</div>
              <div className="pseudo">{s.pseudo}{s.id === user.id ? ' (toi)' : ''}</div>
              <div className="score">{s.score} / {PAYS.length}</div>
            </div>
          ))}
        </div>
      )}

      {onglet === 'amis' && !voirAmi && (
        <div className="liste-joueurs">
          <h2>Mes amis</h2>
          <div className="boite">
            <strong>Ajouter un ami</strong>
            <div className="ligne">
              <input placeholder="Pseudo de ton ami" value={pseudoAmi} onChange={(e) => setPseudoAmi(e.target.value)} />
              <button onClick={ajouterAmi}>Ajouter</button>
            </div>
            <p className="petit">{msgAmi}</p>
          </div>
          {mesAmis.length === 0 && <p className="petit">Tu n'as pas encore d'amis. Ajoute-en avec leur pseudo.</p>}
          {mesAmis.map((id) => {
            const s = scores.find((x) => x.id === id)
            return (
              <div className="joueur" key={id}>
                <div className="pseudo">{pseudoDe(id)}</div>
                <div className="score">{s ? s.score : 0} / {PAYS.length}</div>
                <button onClick={() => setVoirAmi(id)}>Voir ses cartes</button>
                <button className="second" onClick={() => retirerAmi(id)}>Retirer</button>
              </div>
            )
          })}
        </div>
      )}

      {onglet === 'amis' && voirAmi && (
        <div>
          <div className="ligne">
            <button className="second" onClick={() => setVoirAmi(null)}>Retour</button>
            <h2>Cartes de {pseudoDe(voirAmi)}</h2>
          </div>
          <Classeur possedees={cartesDe(voirAmi)} cliquable />
        </div>
      )}

      {scene && (
        <div className="scene" onClick={scene.etape === 'carte' ? suivante : undefined}>
          {scene.etape === 'paquet' && (<div><div className="gros-paquet">{'\u2726'}</div><div className="flash" /></div>)}
          {scene.etape === 'carte' && (
            <div className="centre">
              <Carte key={scene.i} pays={scene.cartes[scene.i]} grande nouveau />
              <p className="petit">Carte {scene.i + 1} sur {scene.cartes.length}. Touche pour continuer</p>
            </div>
          )}
        </div>
      )}

      {fiche && <Fiche pays={fiche} onFermer={() => setFiche(null)} />}
    </div>
  )
}

export default function App() {
  const [session, setSession] = useState(null)
  const [pret, setPret] = useState(false)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setPret(true) })
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  if (!pret) return <div className="page">Chargement...</div>
  return session ? <Jeu user={session.user} /> : <Connexion />
}
