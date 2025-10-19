/**
 * Smart Bill Timeline Component
 * Visual timeline with urgency indicators and countdown timers
 */

import React from 'react';
import { motion } from 'framer-motion';
import { Calendar, Clock, AlertCircle, CheckCircle2, DollarSign, RefreshCw } from 'lucide-react';
import { formatCurrency, formatDate, getDaysUntil, getUrgencyColor, getUrgencyLabel } from '../utils/format';
import { useBills, useMarkBillPaid } from '../hooks/useFinancialData';
import { TimelineSkeleton } from './LoadingSkeletons';
import toast from 'react-hot-toast';

interface Bill {
  billId?: string;
  billName?: string;
  name?: string;
  payee?: string;
  amount: number | string;
  dueDate: string;
  due?: string;
  status?: string;
}

export default function BillTimeline({ userId = 'test-user-1' }: { userId?: string }) {
  const { data, isLoading, error, refetch, isRefetching } = useBills(userId);
  const markPaidMutation = useMarkBillPaid();

  const handleRefresh = async () => {
    toast.loading('Refreshing bills...', { id: 'refresh-bills' });
    try {
      await refetch();
      toast.success('Bills updated!', { id: 'refresh-bills' });
    } catch (err) {
      toast.error('Failed to refresh bills', { id: 'refresh-bills' });
    }
  };

  const handleMarkAsPaid = async (billId: string, billName: string) => {
    toast.loading(`Marking ${billName} as paid...`, { id: `bill-${billId}` });
    try {
      await markPaidMutation.mutateAsync({ userId, billId });
      toast.success(`${billName} marked as paid!`, { id: `bill-${billId}` });
    } catch (err) {
      toast.error('Failed to mark bill as paid', { id: `bill-${billId}` });
    }
  };

  if (isLoading) {
    return <TimelineSkeleton />;
  }

  if (error) {
    return (
      <div className="card-dark p-6">
        <div className="text-red-400 flex items-center gap-2 mb-4">
          <AlertCircle size={20} />
          <span>Failed to load bills</span>
        </div>
        <button
          onClick={handleRefresh}
          className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg hover:from-purple-700 hover:to-pink-700 transition-all"
        >
          Try Again
        </button>
      </div>
    );
  }

  const bills: Bill[] = data?.items || [];


  // Sort bills by due date
  const sortedBills = [...bills].sort((a, b) => {
    const dateA = new Date(a.dueDate || a.due || '').getTime();
    const dateB = new Date(b.dueDate || b.due || '').getTime();
    return dateA - dateB;
  });

  const totalDue = sortedBills.reduce((sum, bill) => {
    const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : bill.amount;
    return sum + (isNaN(amount) ? 0 : amount);
  }, 0);

  const upcomingBills = sortedBills.filter(bill => {
    const daysUntil = getDaysUntil(bill.dueDate || bill.due || '');
    return daysUntil >= 0 && daysUntil <= 7;
  });

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="card-dark p-8"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Calendar className="text-blue-400" />
          Upcoming Bills
        </h2>
        <div className="flex items-center gap-4">
          <button
            onClick={handleRefresh}
            disabled={isRefetching}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors disabled:opacity-50"
            title="Refresh bills"
          >
            <RefreshCw size={20} className={`text-gray-300 ${isRefetching ? 'animate-spin' : ''}`} />
          </button>
          <div className="text-right">
            <p className="text-sm text-gray-400">Total Due</p>
            <p className="text-3xl font-bold gradient-cred bg-clip-text text-transparent">{formatCurrency(totalDue)}</p>
            <p className="text-sm text-gray-500">{bills.length} bills</p>
          </div>
        </div>
      </div>

      {/* Urgent Bills Alert */}
      {upcomingBills.length > 0 && (
        <motion.div
          initial={{ scale: 0.95 }}
          animate={{ scale: 1 }}
          className="mb-6 bg-orange-500/10 border-l-4 border-orange-500 p-4 rounded-lg"
        >
          <div className="flex items-center gap-3">
            <AlertCircle className="text-orange-400 flex-shrink-0" size={20} />
            <div>
              <p className="font-semibold text-orange-300">
                {upcomingBills.length} Bill{upcomingBills.length > 1 ? 's' : ''} Due in Next 7 Days
              </p>
              <p className="text-sm text-orange-400 mt-1">
                Total: {formatCurrency(upcomingBills.reduce((sum, bill) => sum + (typeof bill.amount === 'string' ? parseFloat(bill.amount) : bill.amount), 0))}
              </p>
            </div>
          </div>
        </motion.div>
      )}

      {/* Bills Timeline */}
      {sortedBills.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <CheckCircle2 size={48} className="mx-auto mb-4 text-green-400" />
          <p className="text-lg font-semibold text-white">No upcoming bills</p>
          <p className="text-sm">You're all caught up!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {sortedBills.map((bill, index) => {
            const dueDate = bill.dueDate || bill.due || '';
            const daysUntil = getDaysUntil(dueDate);
            const urgencyColor = getUrgencyColor(daysUntil);
            const urgencyLabel = getUrgencyLabel(daysUntil);
            const amount = typeof bill.amount === 'string' ? parseFloat(bill.amount) : bill.amount;

            return (
              <motion.div
                key={bill.billId || index}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className={`border-l-4 rounded-lg p-4 hover:bg-white/5 transition-all ${
                  daysUntil <= 1 ? 'border-red-500 bg-red-500/10' :
                  daysUntil <= 3 ? 'border-orange-500 bg-orange-500/10' :
                  daysUntil <= 7 ? 'border-yellow-500 bg-yellow-500/10' :
                  'border-gray-700 bg-gray-800/50'
                }`}
              >
                <div className="flex items-start justify-between">
                  {/* Bill Info */}
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold text-white">
                        {bill.billName || bill.name || bill.payee || 'Unknown Bill'}
                      </h3>
                      <span className={`px-2 py-1 text-xs font-bold rounded ${urgencyColor} uppercase`}>
                        {urgencyLabel}
                      </span>
                    </div>

                    <div className="flex items-center gap-4 text-sm text-gray-400">
                      <div className="flex items-center gap-1">
                        <Calendar size={16} />
                        <span>Due: {formatDate(dueDate)}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock size={16} />
                        <span>
                          {daysUntil < 0 ? `${Math.abs(daysUntil)} days overdue` :
                           daysUntil === 0 ? 'Due today' :
                           daysUntil === 1 ? 'Due tomorrow' :
                           `In ${daysUntil} days`}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Amount */}
                  <div className="text-right">
                    <p className="text-2xl font-bold text-emerald-400">
                      {formatCurrency(amount)}
                    </p>
                    <button
                      onClick={() => handleMarkAsPaid(bill.billId || '', bill.billName || bill.name || 'Bill')}
                      disabled={markPaidMutation.isPending}
                      className="mt-2 px-3 py-1 text-xs bg-gradient-to-r from-emerald-600 to-lime-600 text-white rounded-lg hover:from-emerald-700 hover:to-lime-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {markPaidMutation.isPending ? 'Processing...' : 'Mark as Paid'}
                    </button>
                  </div>
                </div>

                {/* Progress Indicator */}
                <div className="mt-3">
                  <div className="w-full bg-gray-700 rounded-full h-1.5">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: daysUntil <= 0 ? '100%' : `${Math.max(0, 100 - (daysUntil / 30 * 100))}%` }}
                      transition={{ duration: 0.5, delay: index * 0.1 }}
                      className={`h-1.5 rounded-full ${
                        daysUntil <= 1 ? 'bg-red-600' :
                        daysUntil <= 3 ? 'bg-orange-500' :
                        daysUntil <= 7 ? 'bg-yellow-500' :
                        'bg-blue-500'
                      }`}
                    ></motion.div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Summary Footer */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="mt-6 pt-6 border-t border-gray-200"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-gray-700">
            <DollarSign size={20} />
            <span className="font-semibold">Payment Summary</span>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-600">Total Amount Due</p>
            <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalDue)}</p>
          </div>
        </div>
      </motion.div>
    </motion.section>
  );
}
