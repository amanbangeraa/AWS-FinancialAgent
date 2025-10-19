import React, { useState } from 'react'

export default function Login() {
  const [userId, setUserId] = useState('test-user-1')

  return (
    <section className="bg-white p-4 rounded shadow">
      <h2 className="text-xl font-semibold mb-2">User</h2>
      <div className="flex gap-2 items-center">
        <input
          className="border rounded px-2 py-1"
          value={userId}
          onChange={(e) => setUserId(e.target.value)}
          placeholder="userId"
        />
        <div className="text-sm text-gray-600">(No auth → uses userId directly. Configure Cognito in env to enable login.)</div>
      </div>
    </section>
  )
}
