import { useState, useEffect } from 'react'
import { getNevizitate, totalZile } from './utils/destinatii.js'
import {
  getDestinatii,
  patchVizitat,
  postDestinatie,
  stergeDestinatie,
} from './api/destinatii.js'
import { citesteSesiune, scrieSesiune, stergeSesiune } from './sesiune.js'

import PaginaAutentificare from './components/PaginaAutentificare.jsx'
import BaraCont from './components/BaraCont.jsx'
import Rezumat from './components/Rezumat.jsx'
import FormularDestinatie from './components/FormularDestinatie.jsx'
import ListaDestinatii from './components/ListaDestinatii.jsx'
import Cautare from './components/Cautare.jsx'
import PanouStatistici from './PanouStatistici'
import './App.css'

function explica(error) {
  if (error.message.includes('401')) {
    return 'Serverul a refuzat operația: sesiunea nu este valabilă.'
  }

  return `Operația nu a reușit: ${error.message}`
}

export default function App() {
  const [sesiune, setSesiune] = useState(citesteSesiune)
  const [destinatii, setDestinatii] = useState([])
  const [incarcare, setIncarcare] = useState(true)
  const [eroare, setEroare] = useState(null)
  const [eroareOperatie, setEroareOperatie] = useState(null)

  const [textCautare, setTextCautare] = useState('')
  const [seTrimite, setSeTrimite] = useState(false)

  useEffect(() => {
    async function incarca() {
      try {
        const date = await getDestinatii()
        setDestinatii(date)
      } catch (err) {
        setEroare(err.message)
      } finally {
        setIncarcare(false)
      }
    }
    incarca()
  }, [])

  function handleIntrare(token, email) {
    const nouaSesiune = { rol: 'utilizator', email, token }
    scrieSesiune(nouaSesiune)
    setSesiune(nouaSesiune)
    setEroareOperatie(null)
  }

  function handleVizitator() {
    const nouaSesiune = { rol: 'vizitator' }
    scrieSesiune(nouaSesiune)
    setSesiune(nouaSesiune)
    setEroareOperatie(null)
  }

  function handleIesire() {
    stergeSesiune()
    setSesiune(null)
    setEroareOperatie(null)
  }

  async function handleToggle(id) {
    const dest = destinatii.find((d) => d.id === id)
    if (!dest) return
    setEroareOperatie(null)
    try {
      const salvata = await patchVizitat(id, !dest.vizitat, sesiune.token)
      setDestinatii((curent) => curent.map((d) => (d.id === id ? salvata : d)))
    } catch (err) {
      setEroareOperatie(explica(err))
    }
  }

  async function handleAdd(nouaDestinatie) {
    setEroareOperatie(null)
    setSeTrimite(true)
    try {
      const salvata = await postDestinatie(nouaDestinatie, sesiune.token)
      setDestinatii((curent) => [...curent, salvata])
    } catch (err) {
      setEroareOperatie(explica(err))
    } finally {
      setSeTrimite(false)
    }
  }

  async function handleSterge(id) {
    setEroareOperatie(null)
    try {
      await stergeDestinatie(id, sesiune.token)
      setDestinatii((curent) => curent.filter((d) => d.id !== id))
    } catch (err) {
      setEroareOperatie(explica(err))
    }
  }

  if (!sesiune) {
    return <PaginaAutentificare onIntrare={handleIntrare} onVizitator={handleVizitator} />
  }

  if (incarcare) return <p className="stare">Se încarcă destinațiile...</p>
  if (eroare) return <p className="stare eroare">Nu am putut încărca datele: {eroare}</p>

  const autentificat = sesiune.rol === 'utilizator'
  const nevizitate = getNevizitate(destinatii)
  const text = textCautare.trim().toLowerCase()
  const afisate = destinatii.filter(
    (d) => d.oras.toLowerCase().includes(text) || d.tara.toLowerCase().includes(text),
  )

  return (
    <main>
      <h1>City Explorer</h1>
      <BaraCont sesiune={sesiune} onIesire={handleIesire} />
      {eroareOperatie && <p className="stare eroare">{eroareOperatie}</p>}
      <Rezumat
        total={destinatii.length}
        nevizitate={nevizitate.length}
        zile={totalZile(nevizitate)}
      />
      {autentificat ? (
        <FormularDestinatie onAdd={handleAdd} seTrimite={seTrimite} />
      ) : (
        <p className="doar-citire">
          Ești vizitator. Intră în cont ca să adaugi, să marchezi sau să ștergi destinații.
        </p>
      )}
      <Cautare valoare={textCautare} onChange={(e) => setTextCautare(e.target.value)} />

      {destinatii.length === 0 ? (
        <p className="gol">Nu există nicio destinație. Adaugă prima din formular.</p>
      ) : afisate.length === 0 ? (
        <p className="gol">Niciun rezultat pentru „{textCautare}”.</p>
      ) : (
        <ListaDestinatii
          destinatii={afisate}
          onToggle={handleToggle}
          onSterge={handleSterge}
          autentificat={autentificat}
        />
      )}

      <PanouStatistici destinatii={destinatii} />
    </main>
  )
}
