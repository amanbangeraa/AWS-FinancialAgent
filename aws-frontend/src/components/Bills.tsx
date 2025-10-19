import React, { useEffect, useState } from 'react'
import { fetchBills } from '../aws/client'

export default function Bills() {
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const userId = 'test-user-1'

  useEffect(() => {
    let mounted = true
    setLoading(true)
    fetchBills(userId).then((res) => {
      if (!mounted) return
      setItems(res.items || res || [])
    }).catch(() => {}).finally(() => setLoading(false))
    return () => { mounted = false }
  }, [])

  return (
    <section className="card-dark p-6">
      <h2 className="text-2xl font-bold text-white mb-4">Upcoming Bills</h2>
      {loading ? <div className="text-gray-400">Loading…</div> : (
        <ul className="space-y-3">
          {items.length === 0 && <li className="text-sm text-gray-400">No upcoming bills.</li>}
          {items.map((b, i) => (
            <li key={i} className="flex justify-between border border-gray-700 rounded-lg p-4 hover:bg-white/5 transition-all">
              <div>
                <div className="font-medium text-white">{b.payee || b.name}</div>
                <div className="text-sm text-gray-400">Due: {b.dueDate || b.due || ''}</div>
              </div>
              <div className="text-right font-semibold text-emerald-400">{b.amount ? `$${b.amount}` : ''}</div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
