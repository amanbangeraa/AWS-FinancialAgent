/**
 * Anomaly Detective Component
 * Enhanced alerts with severity indicators and AI explanations
 */

import React from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, TrendingUp, XCircle, CheckCircle, Info, RefreshCw } from 'lucide-react';
import { formatCurrency, formatDateTime, getSeverityColor } from '../utils/format';
import { useAnomalies, useDismissAlert } from '../hooks/useFinancialData';
import { AlertSkeleton } from './LoadingSkeletons';
import toast from 'react-hot-toast';

interface Anomaly {
  alertId?: string;
  type?: string;
  severity: string;
  category: string;
  merchant: string;
  amount: number;
  threshold?: number;
  timestamp: string;
  description?: string;
  message?: string;
  status?: string;
}

export default function AnomalyDetective({ userId = 'test-user-1' }: { userId?: string }) {
  const { data, isLoading, error, refetch, isRefetching } = useAnomalies(userId);
  const dismissMutation = useDismissAlert();

  const handleRefresh = async () => {
    toast.loading('Refreshing alerts...', { id: 'refresh-alerts' });
    try {
      await refetch();
      toast.success('Alerts updated!', { id: 'refresh-alerts' });
    } catch (err) {
      toast.error('Failed to refresh alerts', { id: 'refresh-alerts' });
    }
  };

  const handleDismiss = async (alertId: string, merchant: string) => {
    toast.loading(`Dismissing alert...`, { id: `alert-${alertId}` });
    try {
      await dismissMutation.mutateAsync({ userId, alertId });
      toast.success(`Alert from ${merchant} dismissed`, { id: `alert-${alertId}` });
    } catch (err) {
      toast.error('Failed to dismiss alert', { id: `alert-${alertId}` });
    }
  };

  const handleAcknowledge = (alertId: string, merchant: string) => {
    toast.success(`Alert from ${merchant} acknowledged`);
    // TODO: Add acknowledge mutation if needed
  };

  if (isLoading) {
    return <AlertSkeleton />;
  }

  if (error) {
    return (
      <div className="card-dark p-6">
        <div className="text-red-400 flex items-center gap-2 mb-4">
          <AlertTriangle size={20} />
          <span>Failed to load alerts</span>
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

  const anomalies: Anomaly[] = data?.items || [];

  const activeAnomalies = anomalies.filter(a => a.status === 'active');
  const highSeverityCount = activeAnomalies.filter(a => a.severity === 'high').length;

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="card-dark p-8"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <AlertTriangle className="text-red-400" />
          Spending Anomalies
        </h2>
        <div className="flex items-center gap-3">
          <button
            onClick={handleRefresh}
            disabled={isRefetching}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors disabled:opacity-50"
            title="Refresh alerts"
          >
            <RefreshCw size={20} className={`text-gray-300 ${isRefetching ? 'animate-spin' : ''}`} />
          </button>
          {highSeverityCount > 0 && (
            <span className="px-3 py-1 bg-red-500/20 text-red-300 rounded-full text-sm font-semibold">
              {highSeverityCount} High Priority
            </span>
          )}
          <span className="text-gray-400 text-sm">
            {activeAnomalies.length} active alert{activeAnomalies.length !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {/* Info Box */}
      <div className="mb-6 bg-blue-500/10 border-l-4 border-blue-500 p-4 rounded-lg">
        <div className="flex items-start gap-3">
          <Info className="text-blue-400 flex-shrink-0 mt-0.5" size={20} />
          <div className="text-sm">
            <p className="font-semibold text-blue-300">How we detect anomalies</p>
            <p className="text-blue-400 mt-1">
              We use statistical analysis (2-sigma method) to identify transactions that are significantly
              higher than your normal spending patterns in each category.
            </p>
          </div>
        </div>
      </div>

      {/* Anomalies List */}
      {activeAnomalies.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <CheckCircle className="mx-auto mb-4 text-green-400" size={48} />
          <p className="text-lg font-semibold text-white">No unusual activity detected</p>
          <p className="text-sm">Your spending patterns look normal</p>
        </div>
      ) : (
        <div className="space-y-4">
          {activeAnomalies.map((anomaly, index) => {
            const multiplier = anomaly.threshold ? (anomaly.amount / anomaly.threshold).toFixed(1) : '0';
            
            return (
              <motion.div
                key={anomaly.alertId || index}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className={`bg-gray-800/40 border border-gray-700 rounded-lg p-4 hover:bg-white/5 transition-all ${getSeverityColor(anomaly.severity)}`}
              >
                <div className="flex items-start justify-between mb-3">
                  {/* Alert Info */}
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`px-2 py-1 text-xs font-bold rounded uppercase ${
                        anomaly.severity === 'high' ? 'bg-red-500/20 text-red-300' :
                        anomaly.severity === 'medium' ? 'bg-yellow-500/20 text-yellow-300' :
                        'bg-blue-500/20 text-blue-300'
                      }`}>
                        {anomaly.severity} severity
                      </span>
                      <span className="px-2 py-1 text-xs bg-gray-700 rounded border border-gray-600 text-gray-300">
                        {anomaly.category}
                      </span>
                    </div>
                    
                    <h3 className="text-lg font-semibold text-white mb-1">
                      {anomaly.merchant}
                    </h3>
                    
                    <p className="text-sm text-gray-300 mb-2">
                      {anomaly.description || anomaly.message || 'Unusual transaction detected'}
                    </p>
                    
                    <p className="text-xs text-gray-400">
                      {formatDateTime(anomaly.timestamp)}
                    </p>
                  </div>

                  {/* Amount */}
                  <div className="text-right ml-4">
                    <p className="text-2xl font-bold text-red-400">
                      {formatCurrency(anomaly.amount)}
                    </p>
                  </div>
                </div>

                {/* Comparison Visualization */}
                {anomaly.threshold && (
                  <div className="mb-3">
                    <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
                      <span>Normal spending</span>
                      <span>This transaction</span>
                    </div>
                    <div className="flex gap-2 items-end h-16">
                      {/* Normal bar */}
                      <div className="flex-1 bg-green-500/30 rounded-t flex items-end justify-center pb-1">
                        <span className="text-xs font-semibold text-green-300">
                          {formatCurrency(anomaly.threshold)}
                        </span>
                      </div>
                      {/* Anomaly bar */}
                      <div 
                        className={`flex-1 rounded-t flex items-end justify-center pb-1 ${
                          anomaly.severity === 'high' ? 'bg-red-500' : 'bg-yellow-500'
                        }`}
                        style={{ height: '100%' }}
                      >
                        <span className="text-xs font-semibold text-white">
                          {formatCurrency(anomaly.amount)}
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-center text-gray-400 mt-2">
                      <strong className="text-white">{multiplier}x</strong> your average {anomaly.category} spending
                    </p>
                  </div>
                )}

                {/* AI Explanation */}
                <div className="mb-3 bg-white/5 rounded-lg p-3 text-sm border border-gray-700">
                  <p className="font-semibold text-blue-300 flex items-center gap-2 mb-1">
                    <TrendingUp size={16} />
                    AI Analysis
                  </p>
                  <p className="text-gray-300">
                    This {formatCurrency(anomaly.amount)} transaction at <strong className="text-white">{anomaly.merchant}</strong> is{' '}
                    {anomaly.threshold ? `${multiplier}x higher than your typical ${anomaly.category} spending` : 'unusually high'}.
                    {anomaly.severity === 'high' && ' Please verify this is an expected purchase.'}
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2">
                  <button
                    onClick={() => handleAcknowledge(anomaly.alertId || '', anomaly.merchant)}
                    className="flex-1 px-3 py-2 text-sm bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-lg hover:from-blue-700 hover:to-cyan-700 transition-all flex items-center justify-center gap-2"
                  >
                    <CheckCircle size={16} />
                    Acknowledge
                  </button>
                  <button
                    onClick={() => handleDismiss(anomaly.alertId || '', anomaly.merchant)}
                    disabled={dismissMutation.isPending}
                    className="flex-1 px-3 py-2 text-sm bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <XCircle size={16} />
                    {dismissMutation.isPending ? 'Dismissing...' : 'Dismiss'}
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Summary Stats */}
      {activeAnomalies.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-6 pt-6 border-t border-gray-700 grid grid-cols-3 gap-4 text-center"
        >
          <div>
            <p className="text-2xl font-bold text-red-400">
              {activeAnomalies.filter(a => a.severity === 'high').length}
            </p>
            <p className="text-xs text-gray-400">High Severity</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-yellow-400">
              {activeAnomalies.filter(a => a.severity === 'medium').length}
            </p>
            <p className="text-xs text-gray-400">Medium Severity</p>
          </div>
          <div>
            <p className="text-2xl font-bold gradient-cred bg-clip-text text-transparent">
              {formatCurrency(activeAnomalies.reduce((sum, a) => sum + a.amount, 0))}
            </p>
            <p className="text-xs text-gray-400">Total Flagged</p>
          </div>
        </motion.div>
      )}
    </motion.section>
  );
}
