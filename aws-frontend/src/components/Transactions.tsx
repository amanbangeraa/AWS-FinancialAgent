import React, { useEffect, useState } from 'react'
import { fetchTransactions } from '../aws/client'

export default function Transactions() {
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const userId = 'test-user-1'

  useEffect(() => {
    let mounted = true
    setLoading(true)
    fetchTransactions(userId).then((res) => {
      if (!mounted) return
      setItems(res.items || res || [])
    }).catch(() => {}).finally(() => setLoading(false))
    return () => { mounted = false }
  }, [])

  return (
    <section className="card-dark p-6">
      <h2 className="text-2xl font-bold text-white mb-4">Recent Transactions</h2>
      {loading ? <div className="text-gray-400">Loading…</div> : (
        <ul className="space-y-3">
          {items.length === 0 && <li className="text-sm text-gray-400">No transactions found.</li>}
          {items.map((t, i) => (
            <li key={i} className="flex justify-between border border-gray-700 rounded-lg p-4 hover:bg-white/5 transition-all">
              <div>
                <div className="font-medium text-white">{t.title || t.merchant || t.description || 'Transaction'}</div>
                <div className="text-sm text-gray-400">{t.category || t.type || ''}</div>
              </div>
              <div className="text-right">
                <div className="font-semibold text-emerald-400">{t.amount ? `$${t.amount}` : t.amount || ''}</div>
                <div className="text-sm text-gray-400">{t.date || ''}</div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
