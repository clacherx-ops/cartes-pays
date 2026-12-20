import { useEffect, useState } from 'react'
import { supabase } from './supabase.js'
import { PAYS, RARETES, tirerCarte } from './pays.js'

const MAX_PAQUETS = 5
const RECHARGE_MS = 15 * 60 * 1000

function Carte({ pays }) {
  const r = RARETES.find((x) => x.id === pays.rarete)
  const style = { '--c': r.couleur === 'ultra' ? '#8e44ad' : r.couleur }
  return (
    <div className={'carte ' + pays.rarete} style={style}>
      <img src={'https://flagcdn.com/w80/' + pays.code + '.png'} alt={pays.nom} />
      <div className="nom">{pays.nom}</div>
      <div className="rar">{r.nom}</div>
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
    if (pseudo.trim().length < 3 || mdp.length < 6) {
      setMsg('Pseudo : 3 lettres minimum. Mot de passe : 6 caractères minimum.')
      return
    }
    const { data, error } = await supabase.auth.signUp({ email: email(pseudo), password: mdp })
    if (error) { setMsg(error.message); return }
    if (data.user) {
      await supabase.from('profiles').insert({ id: data.user.id, pseudo: pseudo.trim() })
    }
  }

  return (
    <div className="page">
      <h1>Cartes des pays</h1>
      <input placeholder="Pseudo" value={pseudo} onChange={(e) => setPseudo(e.target.value)} />
      <input placeholder="Mot de passe" type="password" value={mdp} onChange={(e) => setMdp(e.target.value)} />
      <div className="ligne">
        <button onClick={entrer}>Se connecter</button>
        <button className="second" onClick={creer}>Créer un compte</button>
      </div>
      <p className="petit">{msg}</p>
    </div>
  )
}

function Jeu({ user }) {
  const [profil, setProfil] = useState(null)
  const [cartes, setCartes] = useState([])
  const [onglet, setOnglet] = useState('paquets')
  const [tirage, setTirage] = useState([])
  const [maintenant, setMaintenant] = useState(Date.now())
  const [amis, setAmis] = useState([])
  const [echanges, setEchanges] = useState([])
  const [ami, setAmi] = useState('')
  const [offre, setOffre] = useState('')
  const [demande, setDemande] = useState('')

  useEffect(() => { const t = setInterval(() => setMaintenant(Date.now()), 1000); return () => clearInterval(t) }, [])

  async function charger() {
    const { data: p } = await supabase.from('profiles').select('*').eq('id', user.id).single()
    const { data: c } = await supabase.from('cartes_possedees').select('*').eq('user_id', user.id)
    const { data: a } = await supabase.from('profiles').select('id,pseudo').neq('id', user.id)
    const { data: e } = await supabase.from('echanges').select('*').order('cree_le', { ascending: false })
    setProfil(p); setCartes(c || []); setAmis(a || []); setEchanges(e || [])
  }
  useEffect(() => { charger() }, [])

  function paquetsActuels() {
    if (!profil) return { n: 0, reste: 0 }
    const gagnes = Math.floor((maintenant - new Date(profil.derniere_recharge).getTime()) / RECHARGE_MS)
    const n = Math.min(MAX_PAQUETS, profil.paquets + Math.max(0, gagnes))
    const reste = n >= MAX_PAQUETS ? 0 : RECHARGE_MS - ((maintenant - new Date(profil.derniere_recharge).getTime()) % RECHARGE_MS)
    return { n, reste }
  }

  async function ouvrirPaquet() {
    const { n } = paquetsActuels()
    if (n < 1) return
    const sortis = [tirerCarte(), tirerCarte(), tirerCarte()]
    for (const p of sortis) {
      const existante = cartes.find((c) => c.pays === p.nom)
      if (existante) {
        await supabase.from('cartes_possedees').update({ quantite: existante.quantite + 1 }).eq('id', existante.id)
        existante.quantite += 1
      } else {
        const { data } = await supabase.from('cartes_possedees').insert({ user_id: user.id, pays: p.nom }).select().single()
        if (data) cartes.push(data)
      }
    }
    const reste = n - 1
    await supabase.from('profiles').update({ paquets: reste, derniere_recharge: new Date().toISOString() }).eq('id', user.id)
    setTirage(sortis)
    charger()
  }

  const rarete = (nom) => PAYS.find((p) => p.nom === nom)?.rarete

  async function proposer() {
    if (!ami || !offre || !demande) return
    if (rarete(offre) !== rarete(demande)) { alert('Il faut deux cartes de même rareté.'); return }
    await supabase.from('echanges').insert({ de_user: user.id, vers_user: ami, carte_offerte: offre, carte_demandee: demande })
    setOffre(''); setDemande(''); charger()
  }

  async function ajouter(userId, pays, delta) {
    const { data } = await supabase.from('cartes_possedees').select('*').eq('user_id', userId).eq('pays', pays).maybeSingle()
    if (data) await supabase.from('cartes_possedees').update({ quantite: data.quantite + delta }).eq('id', data.id)
    else if (delta > 0) await supabase.from('cartes_possedees').insert({ user_id: userId, pays, quantite: delta })
  }

  async function repondre(e, accepte) {
    if (!accepte) {
      await supabase.from('echanges').update({ statut: 'refuse' }).eq('id', e.id)
      charger(); return
    }
    const aCarte = cartes.find((c) => c.pays === e.carte_demandee && c.quantite > 0)
    if (!aCarte) { alert("Tu n'as pas la carte demandée."); return }
    await ajouter(user.id, e.carte_demandee, -1)
    await ajouter(user.id, e.carte_offerte, 1)
    await supabase.from('echanges').update({ statut: 'accepte' }).eq('id', e.id)
    charger()
  }

  if (!profil) return <div className="page">Chargement...</div>
  const { n, reste } = paquetsActuels()
  const min = Math.floor(reste / 60000), sec = Math.floor((reste % 60000) / 1000)
  const nomAmi = (id) => amis.find((a) => a.id === id)?.pseudo || 'Moi'
  const mesCartes = cartes.filter((c) => c.quantite > 0)

  return (
    <div className="page">
      <div className="barre">
        <h2>{profil.pseudo}</h2>
        <button className="second" onClick={() => supabase.auth.signOut()}>Déconnexion</button>
      </div>
      <div className="onglets">
        <button className={onglet === 'paquets' ? '' : 'second'} onClick={() => setOnglet('paquets')}>Paquets</button>
        <button className={onglet === 'collection' ? '' : 'second'} onClick={() => setOnglet('collection')}>Collection</button>
        <button className={onglet === 'echanges' ? '' : 'second'} onClick={() => setOnglet('echanges')}>Échanges</button>
      </div>

      {onglet === 'paquets' && (
        <div>
          <div className="paquets">
            {Array.from({ length: MAX_PAQUETS }).map((_, i) => <div key={i} className={'paquet ' + (i < n ? 'plein' : '')} />)}
          </div>
          <p className="petit">{n} paquets sur {MAX_PAQUETS}{n < MAX_PAQUETS ? ', le suivant dans ' + min + ' min ' + sec + ' s' : ''}</p>
          <button disabled={n < 1} onClick={ouvrirPaquet}>Ouvrir un paquet</button>
          <div className="grille" style={{ marginTop: 16 }}>
            {tirage.map((p, i) => <Carte key={i} pays={p} />)}
          </div>
        </div>
      )}

      {onglet === 'collection' && (
        <div>
          <p className="petit">{mesCartes.length} pays sur {PAYS.length}</p>
          <div className="grille">
            {mesCartes.map((c) => {
              const p = PAYS.find((x) => x.nom === c.pays)
              return p ? <div key={c.id}><Carte pays={p} /><div className="petit">x{c.quantite}</div></div> : null
            })}
          </div>
        </div>
      )}

      {onglet === 'echanges' && (
        <div>
          <div className="boite">
            <strong>Proposer un échange</strong>
            <div className="ligne">
              <select value={ami} onChange={(e) => setAmi(e.target.value)}>
                <option value="">Choisir un ami</option>
                {amis.map((a) => <option key={a.id} value={a.id}>{a.pseudo}</option>)}
              </select>
            </div>
            <div className="ligne">
              <select value={offre} onChange={(e) => setOffre(e.target.value)}>
                <option value="">Je donne</option>
                {mesCartes.map((c) => <option key={c.id} value={c.pays}>{c.pays}</option>)}
              </select>
              <select value={demande} onChange={(e) => setDemande(e.target.value)}>
                <option value="">Je veux</option>
                {PAYS.map((p) => <option key={p.nom} value={p.nom}>{p.nom}</option>)}
              </select>
            </div>
            <button onClick={proposer}>Proposer</button>
          </div>
          {echanges.map((e) => (
            <div className="boite" key={e.id}>
              <div>{nomAmi(e.de_user)} propose {e.carte_offerte} contre {e.carte_demandee}</div>
              <div className="petit">{e.statut}</div>
              {e.vers_user === user.id && e.statut === 'en_attente' && (
                <div className="ligne">
                  <button onClick={() => repondre(e, true)}>Accepter</button>
                  <button className="second" onClick={() => repondre(e, false)}>Refuser</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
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