import { motion } from 'framer-motion';
import { TrendingUp, CreditCard, AlertCircle, Sparkles, ArrowRight } from 'lucide-react';
import { useSpendingData, useBills, useAnomalies } from '../hooks/useFinancialData';
import { ChartSkeleton } from './LoadingSkeletons';

interface DashboardProps {
  userId: string;
}

export function Dashboard({ userId }: DashboardProps) {
  const { data: spendingData, isLoading: spendingLoading } = useSpendingData(userId, 30);
  const { data: billsData, isLoading: billsLoading } = useBills(userId);
  const { data: anomaliesData, isLoading: anomaliesLoading } = useAnomalies(userId);

  // Calculate real stats from actual data
  const totalSpending = spendingData 
    ? Object.values(spendingData.categoryStats).reduce((sum: number, cat: any) => sum + (cat.mean * cat.count), 0)
    : 0;

  const upcomingBillsTotal = billsData
    ? billsData.reduce((sum, bill) => sum + bill.amount, 0)
    : 0;

  const upcomingBillsCount = billsData?.length || 0;
  const activeAlertsCount = anomaliesData?.items?.length || 0;

  const stats = [
    {
      label: 'Monthly Spending',
      value: `$${totalSpending.toFixed(2)}`,
      change: `${spendingData?.transactionCount || 0} transactions`,
      icon: TrendingUp,
  gradient: 'from-emerald-500 to-lime-500',
      loading: spendingLoading,
    },
    {
      label: 'Upcoming Bills',
      value: `$${upcomingBillsTotal.toFixed(2)}`,
      change: `${upcomingBillsCount} bills`,
      icon: CreditCard,
      gradient: 'from-orange-500 to-yellow-500',
      loading: billsLoading,
    },
    {
      label: 'Active Alerts',
      value: `${activeAlertsCount}`,
      change: activeAlertsCount > 0 ? 'Needs attention' : 'All clear',
      icon: AlertCircle,
      gradient: 'from-red-500 to-pink-500',
      loading: anomaliesLoading,
    },
  ];

  return (
    <div className="p-6 lg:p-8 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl lg:text-4xl font-bold text-white mb-2">
          Financial Overview �
        </h1>
        <p className="text-gray-400">Real-time insights from your financial data</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="group relative"
            >
              {/* Glow effect */}
              <div className={`absolute inset-0 bg-gradient-to-br ${stat.gradient} opacity-0 group-hover:opacity-20 blur-xl transition-opacity rounded-2xl`} />

              <div className="relative bg-[#1A1A1A] border border-white/5 rounded-2xl p-6 hover:border-white/10 transition-all">
                {/* Icon */}
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${stat.gradient} flex items-center justify-center mb-4`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>

                {/* Value */}
                {stat.loading ? (
                  <div className="animate-pulse">
                    <div className="h-8 bg-white/10 rounded w-24 mb-2"></div>
                    <div className="h-4 bg-white/5 rounded w-32"></div>
                  </div>
                ) : (
                  <div className="mb-2">
                    <p className="text-2xl lg:text-3xl font-bold text-white">{stat.value}</p>
                    <p className="text-sm text-gray-400 mt-1">{stat.label}</p>
                  </div>
                )}

                {/* Change indicator */}
                {!stat.loading && (
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-400">
                      {stat.change}
                    </span>
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Quick Navigation to Details */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <motion.button
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="group relative overflow-hidden rounded-2xl p-6 bg-[#1A1A1A] border border-white/5 hover:border-purple-500/50 transition-all text-left"
          onClick={() => window.dispatchEvent(new CustomEvent('changeTab', { detail: 'spending' }))}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-pink-500/10 opacity-0 group-hover:opacity-100 transition-opacity" />
          <div className="relative">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-lg font-bold text-white">View Spending Details</h3>
              <ArrowRight className="text-purple-400 group-hover:translate-x-1 transition-transform" />
            </div>
            <p className="text-sm text-gray-400">Analyze your spending patterns</p>
          </div>
        </motion.button>

        <motion.button
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="group relative overflow-hidden rounded-2xl p-6 bg-[#1A1A1A] border border-white/5 hover:border-orange-500/50 transition-all text-left"
          onClick={() => window.dispatchEvent(new CustomEvent('changeTab', { detail: 'bills' }))}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-orange-500/10 to-yellow-500/10 opacity-0 group-hover:opacity-100 transition-opacity" />
          <div className="relative">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-lg font-bold text-white">Manage Bills</h3>
              <ArrowRight className="text-orange-400 group-hover:translate-x-1 transition-transform" />
            </div>
            <p className="text-sm text-gray-400">Track upcoming payments</p>
          </div>
        </motion.button>

        <motion.button
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="group relative overflow-hidden rounded-2xl p-6 bg-[#1A1A1A] border border-white/5 hover:border-red-500/50 transition-all text-left"
          onClick={() => window.dispatchEvent(new CustomEvent('changeTab', { detail: 'alerts' }))}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-red-500/10 to-pink-500/10 opacity-0 group-hover:opacity-100 transition-opacity" />
          <div className="relative">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-lg font-bold text-white">Review Alerts</h3>
              <ArrowRight className="text-red-400 group-hover:translate-x-1 transition-transform" />
            </div>
            <p className="text-sm text-gray-400">Check unusual transactions</p>
          </div>
        </motion.button>
      </div>

      {/* AI Assistant CTA */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
  className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-600/20 via-lime-600/20 to-teal-500/20 border border-white/10 p-8"
      >
  <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 to-lime-500/10 blur-2xl"></div>
        <div className="relative flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <Sparkles className="w-8 h-8 text-purple-400" />
              <h2 className="text-2xl font-bold text-white">Ask Your AI Assistant</h2>
            </div>
            <p className="text-gray-300 mb-4">
              Get instant insights about your finances with AI-powered analysis
            </p>
            <button
              onClick={() => window.dispatchEvent(new CustomEvent('changeTab', { detail: 'chat' }))}
              className="px-6 py-3 bg-gradient-to-r from-emerald-600 to-lime-600 text-white rounded-xl font-medium hover:from-emerald-500 hover:to-lime-500 transition-all shadow-lg hover:shadow-emerald-500/25"
            >
              Start Chat
            </button>
          </div>
          <div className="text-6xl">🤖</div>
        </div>
      </motion.div>
    </div>
  );
}
