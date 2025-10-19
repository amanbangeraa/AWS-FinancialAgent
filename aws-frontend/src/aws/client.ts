/* small wrapper to call the deployed API Gateway endpoints.
   Uses VITE_ environment variables.
*/

const API_BASE = import.meta.env.VITE_API_ENDPOINT || ''
const REGION = import.meta.env.VITE_AWS_REGION || 'us-east-1'

export async function postQuery(userId: string, query: string) {
  const url = `${API_BASE}/financial-agent/query`
  const body = { userId, query }
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  })
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export async function fetchTransactions(userId: string, days = 30) {
  const url = `${API_BASE}/transactions?userId=${encodeURIComponent(userId)}&days=${days}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export async function fetchBills(userId: string) {
  const url = `${API_BASE}/bills?userId=${encodeURIComponent(userId)}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export async function fetchAlerts(userId: string) {
  const url = `${API_BASE}/alerts?userId=${encodeURIComponent(userId)}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}
