import React, { useEffect, useState } from 'react'
import { fetchAlerts } from '../aws/client'

export default function Alerts() {
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const userId = 'test-user-1'

  useEffect(() => {
    let mounted = true
    setLoading(true)
    fetchAlerts(userId).then((res) => {
      if (!mounted) return
      setItems(res.items || res || [])
    }).catch(() => {}).finally(() => setLoading(false))
    return () => { mounted = false }
  }, [])

  return (
    <section className="card-dark p-6">
      <h2 className="text-2xl font-bold text-white mb-4">Alerts</h2>
      {loading ? <div className="text-gray-400">Loading…</div> : (
        <ul className="space-y-3">
          {items.length === 0 && <li className="text-sm text-gray-400">No alerts.</li>}
          {items.map((a, i) => (
            <li key={i} className="border border-gray-700 rounded-lg p-4 hover:bg-white/5 transition-all">
              <div className="font-medium text-white">{a.title || a.message}</div>
              <div className="text-sm text-gray-400">{a.timestamp || ''}</div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
