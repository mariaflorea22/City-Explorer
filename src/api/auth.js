const API_URL = 'http://localhost:3000/api/auth'

async function trimiteCerereAuth(cale, email, parola) {
  const response = await fetch(`${API_URL}${cale}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, parola }),
  })

  const date = await response.json()

  if (!response.ok) {
    throw new Error(date.eroare ?? `Serverul a răspuns cu ${response.status}`)
  }

  return date
}

export function inregistrare(email, parola) {
  return trimiteCerereAuth('/inregistrare', email, parola)
}

export function autentificare(email, parola) {
  return trimiteCerereAuth('/autentificare', email, parola)
}
