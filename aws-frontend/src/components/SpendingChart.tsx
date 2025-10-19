/**
 * Interactive Spending Breakdown Component
 * Displays category-based spending with pie chart and trend analysis
 */

import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { TrendingUp, DollarSign, AlertTriangle, RefreshCw } from 'lucide-react';
import { formatCurrency, formatPercent } from '../utils/format';
import { motion } from 'framer-motion';
import { useSpendingData } from '../hooks/useFinancialData';
import { ChartSkeleton } from './LoadingSkeletons';
import toast from 'react-hot-toast';

const COLORS = [
  '#0ea5e9', // sky-500
  '#10b981', // emerald-500
  '#f59e0b', // amber-500
  '#ef4444', // red-500
  '#8b5cf6', // violet-500
  '#ec4899', // pink-500
  '#f97316', // orange-500
  '#06b6d4'  // cyan-500
];

export default function SpendingChart({ userId = 'test-user-1', days = 30 }: { userId?: string; days?: number }) {
  const { data, isLoading, error, refetch, isRefetching } = useSpendingData(userId, days);

  const handleRefresh = async () => {
    toast.loading('Refreshing spending data...', { id: 'refresh-spending' });
    try {
      await refetch();
      toast.success('Spending data updated!', { id: 'refresh-spending' });
    } catch (err) {
      toast.error('Failed to refresh data', { id: 'refresh-spending' });
    }
  };

  if (isLoading) {
    return <ChartSkeleton />;
  }

  if (error) {
    return (
      <div className="card-dark p-6">
        <div className="text-red-400 flex items-center gap-2 mb-4">
          <AlertTriangle size={20} />
          <span>Failed to load spending data</span>
        </div>
        <button
          onClick={handleRefresh}
          className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-lime-600 text-white rounded-lg hover:from-emerald-700 hover:to-lime-700 transition-all"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (!data?.categoryStats) {
    return (
      <div className="card-dark p-6">
        <p className="text-gray-400">No spending data available</p>
      </div>
    );
  }

  // Calculate total spending and prepare chart data
  const categoryData = Object.entries(data.categoryStats).map(([category, stats]) => ({
    name: category,
    value: stats.mean * stats.count,
    count: stats.count,
    average: stats.mean
  }));

  const totalSpending = categoryData.reduce((sum, item) => sum + item.value, 0);

  // Sort by value for better visualization
  categoryData.sort((a, b) => b.value - a.value);

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="card-dark p-8"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <DollarSign className="text-blue-400" />
          Spending Breakdown
        </h2>
        <div className="flex items-center gap-4">
          <button
            onClick={handleRefresh}
            disabled={isRefetching}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors disabled:opacity-50"
            title="Refresh data"
          >
            <RefreshCw size={20} className={`text-gray-300 ${isRefetching ? 'animate-spin' : ''}`} />
          </button>
          <div className="text-right">
            <p className="text-sm text-gray-400">Total Spending (30 days)</p>
            <p className="text-3xl font-bold gradient-cred bg-clip-text text-transparent">{formatCurrency(totalSpending)}</p>
            <p className="text-sm text-gray-500">{data.transactionCount} transactions</p>
          </div>
        </div>
      </div>

      {/* Anomaly Alert */}
      {data.anomalies && data.anomalies.length > 0 && (
        <motion.div
          initial={{ scale: 0.95 }}
          animate={{ scale: 1 }}
          className="mb-6 bg-red-500/10 border-l-4 border-red-500 p-4 rounded-lg"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="text-red-400 flex-shrink-0 mt-0.5" size={20} />
            <div>
              <p className="font-semibold text-red-300">
                {data.anomalies.length} Unusual Transaction{data.anomalies.length > 1 ? 's' : ''} Detected
              </p>
              <ul className="text-sm text-red-400 mt-1 space-y-1">
                {data.anomalies.map((anomaly, idx) => (
                  <li key={idx}>
                    {formatCurrency(anomaly.amount)} in {anomaly.category} ({anomaly.severity} severity)
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </motion.div>
      )}

      {/* Charts Grid */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Pie Chart */}
        <div>
          <h3 className="text-lg font-semibold mb-4 text-gray-300">By Category</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={categoryData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${formatPercent(percent * 100, 0)}`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {categoryData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value: number) => formatCurrency(value)} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Category List with Details */}
        <div>
          <h3 className="text-lg font-semibold mb-4 text-gray-300">Category Details</h3>
          <div className="space-y-3 max-h-[300px] overflow-y-auto">
            {categoryData.map((category, index) => {
              const percentage = (category.value / totalSpending) * 100;
              return (
                <motion.div
                  key={category.name}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="border border-gray-700 rounded-lg p-3 hover:bg-white/5 transition-all"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: COLORS[index % COLORS.length] }}
                      ></div>
                      <span className="font-semibold text-gray-200">{category.name}</span>
                    </div>
                    <span className="font-bold text-white">{formatCurrency(category.value)}</span>
                  </div>
                  
                  {/* Progress Bar */}
                  <div className="w-full bg-gray-800 rounded-full h-2 mb-2">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${percentage}%` }}
                      transition={{ duration: 0.5, delay: index * 0.1 }}
                      className="h-2 rounded-full"
                      style={{ backgroundColor: COLORS[index % COLORS.length] }}
                    ></motion.div>
                  </div>
                  
                  <div className="flex justify-between text-xs text-gray-400">
                    <span>{category.count} transactions</span>
                    <span>Avg: {formatCurrency(category.average)}</span>
                    <span className="font-semibold">{formatPercent(percentage, 1)}</span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>

      {/* AI Insight */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="mt-6 bg-blue-500/10 border-l-4 border-blue-500 p-4 rounded-lg"
      >
        <div className="flex items-start gap-3">
          <TrendingUp className="text-blue-400 flex-shrink-0 mt-0.5" size={20} />
          <div>
            <p className="font-semibold text-blue-300">AI Insight</p>
            <p className="text-sm text-blue-400 mt-1">
              Your top spending category is <strong className="text-blue-200">{categoryData[0]?.name}</strong> at{' '}
              {formatCurrency(categoryData[0]?.value)} ({formatPercent((categoryData[0]?.value / totalSpending) * 100, 0)} of total).
              Consider setting a budget to track this category.
            </p>
          </div>
        </div>
      </motion.div>
    </motion.section>
  );
}
