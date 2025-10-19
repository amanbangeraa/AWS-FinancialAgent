import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  TrendingUp,
  Receipt,
  AlertTriangle,
  MessageSquare,
  Menu,
  X,
  Sparkles,
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export function Sidebar({ activeTab, onTabChange }: SidebarProps) {
  const [isOpen, setIsOpen] = useState(true);

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'spending', label: 'Spending', icon: TrendingUp },
    { id: 'bills', label: 'Bills', icon: Receipt },
    { id: 'alerts', label: 'Alerts', icon: AlertTriangle },
    { id: 'chat', label: 'AI Assistant', icon: MessageSquare },
  ];

  return (
    <>
      {/* Mobile Toggle */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 rounded-xl bg-gradient-to-br from-emerald-600 to-lime-600 text-white shadow-lg"
      >
        {isOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Overlay for mobile */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
            className="lg:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-30"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <motion.aside
        initial={{ x: -300 }}
        animate={{ x: isOpen ? 0 : -300 }}
        transition={{ type: 'spring', damping: 25 }}
        className={`
          fixed lg:sticky top-0 left-0 h-screen w-72 z-40
          bg-[#0F0F0F] border-r border-white/5
          flex flex-col
          ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        {/* Header */}
        <div className="p-6 border-b border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 via-lime-600 to-teal-500 flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">FinanceAI</h1>
              <p className="text-xs text-gray-400">Smart Money Manager</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <motion.button
                key={tab.id}
                onClick={() => {
                  onTabChange(tab.id);
                  if (window.innerWidth < 1024) setIsOpen(false);
                }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className={`
                  w-full flex items-center gap-3 px-4 py-3 rounded-xl
                  transition-all duration-200 group relative overflow-hidden
                  ${
                    isActive
                      ? 'bg-gradient-to-r from-emerald-600/20 to-lime-600/20 text-white'
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }
                `}
              >
                {/* Active indicator */}
                {isActive && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-emerald-500 via-lime-500 to-teal-500"
                    transition={{ type: 'spring', damping: 25 }}
                  />
                )}

                {/* Glow effect */}
                {isActive && (
                  <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/10 to-lime-500/10 blur-xl" />
                )}

                <Icon
                  size={20}
                  className={`relative z-10 ${
                    isActive ? 'text-emerald-400' : 'text-gray-400 group-hover:text-white'
                  }`}
                />
                <span className="relative z-10 font-medium">{tab.label}</span>

                {/* Badge for alerts */}
                {tab.id === 'alerts' && (
                  <span className="ml-auto relative z-10 px-2 py-0.5 text-xs font-bold bg-red-500 text-white rounded-full">
                    3
                  </span>
                )}
              </motion.button>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-white/5 space-y-2">
          {/* User Profile */}
          <div className="p-3 rounded-xl bg-gradient-to-br from-emerald-600/10 to-lime-600/10 border border-white/5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-lime-500 flex items-center justify-center text-white font-bold">
                U
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">User</p>
                <p className="text-xs text-gray-400 truncate">user123</p>
              </div>
            </div>
          </div>
        </div>
      </motion.aside>
    </>
  );
}
