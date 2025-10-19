import React, { useState } from 'react'
import { postQuery } from '../aws/client'

export default function QueryForm() {
  const [userId, setUserId] = useState('test-user-1')
  const [query, setQuery] = useState('What are my spending trends?')
  const [response, setResponse] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const res = await postQuery(userId, query)
      setResponse(res)
    } catch (err: any) {
      setError(err.message || String(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="card-dark p-6 max-w-4xl">
      <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
        <span>💬</span> Ask AI Assistant
      </h2>
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-3">
          <input 
            className="w-full border border-gray-700 bg-gray-800 text-white rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500" 
            placeholder="User ID"
            value={userId} 
            onChange={(e) => setUserId(e.target.value)} 
          />
          <textarea 
            className="w-full border border-gray-700 bg-gray-800 text-white rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500 min-h-[100px]" 
            placeholder="Ask about your finances..."
            value={query} 
            onChange={(e) => setQuery(e.target.value)} 
          />
          <button 
            type="submit" 
            className="w-full bg-gradient-to-r from-emerald-600 to-lime-600 text-white px-6 py-3 rounded-lg font-semibold hover:from-emerald-700 hover:to-lime-700 transition-all disabled:opacity-50" 
            disabled={loading}
          >
            {loading ? 'Asking...' : 'Ask AI Assistant'}
          </button>
        </div>
        {error && (
          <div className="bg-red-500/10 border border-red-500 text-red-300 p-3 rounded-lg">
            {error}
          </div>
        )}
        {response && (
          <div className="bg-gray-800 border border-gray-700 p-4 rounded-lg">
            <p className="text-sm text-gray-400 mb-2">Response:</p>
            <pre className="text-sm text-gray-200 overflow-auto whitespace-pre-wrap">
              {JSON.stringify(response, null, 2)}
            </pre>
          </div>
        )}
      </form>
    </section>
  )
}
