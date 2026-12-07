import express from 'express'
import cors from 'cors'
import { pool } from './db.js'
import statistici from './rute/statistici.js'
import { jurnal } from './jurnal.js'
import rutaJurnal from './rute/jurnal.js'
import auth from './rute/auth.js'
import { cereToken } from './autentificare.js'

const app = express()

// Middleware de afișare a cererilor în terminal (Secțiunea 3.1)
app.use((req, res, next) => {
  console.log(req.method, req.originalUrl)
  next()
})

app.use(jurnal)
app.use(cors())
app.use(express.json())
app.use('/api/auth', auth)
app.use('/api/jurnal', rutaJurnal)
app.use('/api/statistici', statistici)

// Exercițiul 1c: ruta de ecou
app.all('/api/ecou/:id', (req, res) => {
  res.json({ params: req.params, query: req.query, body: req.body })
})

// Exercițiul 1b: citirea tuturor destinațiilor
app.get('/api/destinatii', async (req, res) => {
  const [randuri] = await pool.query(
    'SELECT id, oras, tara, zile, vizitat FROM destinatii ORDER BY id',
  )
  res.json(randuri.map((d) => ({ ...d, id: String(d.id), vizitat: Boolean(d.vizitat) })))
})

// Exercițiul 2: adăugarea unei destinații cu validare
app.post('/api/destinatii', cereToken, async (req, res) => {
  const { oras, tara, zile } = req.body

  if (
    typeof oras !== 'string' || oras.trim() === '' ||
    typeof tara !== 'string' || tara.trim() === '' ||
    !Number.isInteger(zile) || zile < 1 || zile > 30
  ) {
    return res.status(400).json({ eroare: 'Date invalide.' })
  }

  const [rezultat] = await pool.query(
    'INSERT INTO destinatii (oras, tara, zile, vizitat) VALUES (?, ?, ?, ?)',
    [oras.trim(), tara.trim(), zile, false],
  )

  res.status(201).json({
    id: String(rezultat.insertId),
    oras: oras.trim(),
    tara: tara.trim(),
    zile,
    vizitat: false,
  })
})

// Exercițiul 3a: marcarea ca vizitat/nevizitat
app.patch('/api/destinatii/:id', cereToken, async (req, res) => {
  const id = Number(req.params.id)
  const { vizitat } = req.body

  const [rezultat] = await pool.query(
    'UPDATE destinatii SET vizitat = ? WHERE id = ?',
    [Boolean(vizitat), id],
  )

  if (rezultat.affectedRows === 0) {
    return res.status(404).json({ eroare: 'Destinația nu există.' })
  }

  const [randuri] = await pool.query(
    'SELECT id, oras, tara, zile, vizitat FROM destinatii WHERE id = ?',
    [id],
  )

  const d = randuri[0]
  res.json({ ...d, id: String(d.id), vizitat: Boolean(d.vizitat) })
})

// Lab 6, Exercițiul 2c: ștergerea unei destinații
app.delete('/api/destinatii/:id', cereToken, async (req, res) => {
  const id = Number(req.params.id)

  const [rezultat] = await pool.query(
    'DELETE FROM destinatii WHERE id = ?',
    [id],
  )

  if (rezultat.affectedRows === 0) {
    return res.status(404).json({ eroare: 'Destinația nu există.' })
  }

  res.status(204).end()
})

const PORT = Number(process.env.PORT) || 3000
app.listen(PORT, () => {
  console.log(`API pornit pe http://localhost:${PORT}`)
})