import { useState, useEffect } from 'react'
import { Sidebar } from './components/Sidebar'
import { Dashboard } from './components/Dashboard'
import SpendingChart from './components/SpendingChart'
import BillTimeline from './components/BillTimeline'
import AnomalyDetective from './components/AnomalyDetective'
import AIChatInterface from './components/AIChatInterface'

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [userId] = useState('user123')

  // Listen for tab change events from Dashboard
  useEffect(() => {
    const handleTabChange = (e: Event) => {
      const customEvent = e as CustomEvent;
      setActiveTab(customEvent.detail);
    };

    window.addEventListener('changeTab', handleTabChange);
    return () => window.removeEventListener('changeTab', handleTabChange);
  }, []);

  return (
    <div className="flex min-h-screen bg-[#0F0F0F]">
      {/* Sidebar */}
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        {activeTab === 'dashboard' && <Dashboard userId={userId} />}
        
        {activeTab === 'spending' && (
          <div className="p-6 lg:p-8 space-y-6">
            <div>
              <h1 className="text-3xl lg:text-4xl font-bold text-white mb-2">
                Spending Analytics 📊
              </h1>
              <p className="text-gray-400">Track your expenses and identify spending patterns</p>
            </div>
            <SpendingChart userId={userId} />
          </div>
        )}
        
        {activeTab === 'bills' && (
          <div className="p-6 lg:p-8 space-y-6">
            <div>
              <h1 className="text-3xl lg:text-4xl font-bold text-white mb-2">
                Bill Management 📄
              </h1>
              <p className="text-gray-400">Never miss a payment with smart reminders</p>
            </div>
            <BillTimeline userId={userId} />
          </div>
        )}
        
        {activeTab === 'alerts' && (
          <div className="p-6 lg:p-8 space-y-6">
            <div>
              <h1 className="text-3xl lg:text-4xl font-bold text-white mb-2">
                Anomaly Alerts 🚨
              </h1>
              <p className="text-gray-400">AI-detected unusual transactions and spending patterns</p>
            </div>
            <AnomalyDetective userId={userId} />
          </div>
        )}
        
        {activeTab === 'chat' && (
          <div className="p-6 lg:p-8 space-y-6">
            <div>
              <h1 className="text-3xl lg:text-4xl font-bold text-white mb-2">
                AI Financial Assistant 🤖
              </h1>
              <p className="text-gray-400">Ask anything about your finances - powered by Claude 3.5 Sonnet</p>
            </div>
            <AIChatInterface userId={userId} />
          </div>
        )}
      </main>
    </div>
  )
}

