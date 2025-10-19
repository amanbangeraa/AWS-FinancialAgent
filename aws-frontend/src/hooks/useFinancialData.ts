/**
 * Custom React Query Hooks
 * Provides data fetching with automatic caching and refetching
 * 
 * Toggle USE_MOCK_DATA to switch between mock and real API:
 * - Set VITE_USE_MOCK_DATA=false in .env to use real backend
 * - Default: true (mock data for development)
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../lib/queryClient';
import { toast } from 'react-hot-toast';
import * as api from '../aws/client';

// Toggle between mock and real API
const USE_MOCK_DATA = import.meta.env.VITE_USE_MOCK_DATA !== 'false';

// Mock delay to simulate network latency
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Hook to fetch spending analysis data
 * 
 * Fetches transaction data and processes it for the spending chart
 * 
 * @param userId - User identifier
 * @param days - Number of days to analyze (default 30)
 */

/**
 * Hook to fetch spending analysis data
 * 
 * Fetches transaction data and processes it for the spending chart
 * 
 * @param userId - User identifier
 * @param days - Number of days to analyze (default 30)
 */
export function useSpendingData(userId: string, days: number = 30) {
  return useQuery({
    queryKey: queryKeys.spending(userId, days),
    queryFn: async () => {
      if (USE_MOCK_DATA) {
        // Mock data for development
        await delay(800);
        return {
          categoryStats: {
            'Groceries': { mean: 85.50, stdev: 20.30, min: 45.20, max: 150.00, count: 12 },
            'Dining': { mean: 45.75, stdev: 15.80, min: 12.50, max: 95.00, count: 18 },
            'Transportation': { mean: 35.20, stdev: 12.40, min: 8.00, max: 75.00, count: 15 },
            'Entertainment': { mean: 28.90, stdev: 18.60, min: 5.00, max: 85.00, count: 8 },
            'Shopping': { mean: 125.40, stdev: 45.20, min: 25.00, max: 250.00, count: 6 },
          },
          anomalies: [
            { category: 'Shopping', amount: 500, severity: 'high' },
            { category: 'Dining', amount: 120, severity: 'medium' }
          ],
          transactionCount: 59
        };
      }
      
      // Real API call
      const response = await api.fetchTransactions(userId, days);
      
      // Process transactions for spending chart
      const items = response.items || [];
      const categoryMap = new Map<string, number[]>();
      
      // Group amounts by category
      items.forEach((item: any) => {
        const category = item.merchantCategory || 'Uncategorized';
        const amount = parseFloat(item.amount) || 0;
        
        if (!categoryMap.has(category)) {
          categoryMap.set(category, []);
        }
        categoryMap.get(category)!.push(amount);
      });
      
      // Calculate statistics per category
      const categoryStats: any = {};
      categoryMap.forEach((amounts, category) => {
        const sum = amounts.reduce((a, b) => a + b, 0);
        const mean = sum / amounts.length;
        const stdev = Math.sqrt(
          amounts.reduce((sq, n) => sq + Math.pow(n - mean, 2), 0) / amounts.length
        );
        
        categoryStats[category] = {
          mean: Math.round(mean * 100) / 100,
          stdev: Math.round(stdev * 100) / 100,
          min: Math.round(Math.min(...amounts) * 100) / 100,
          max: Math.round(Math.max(...amounts) * 100) / 100,
          count: amounts.length,
        };
      });
      
      return {
        categoryStats,
        anomalies: [], // Anomalies come from alerts endpoint
        transactionCount: items.length
      };
    },
    enabled: !!userId,
  });
}

/**
 * Hook to fetch bills data
 * 
 * Fetches all bills for a user and calculates urgency levels
 * 
 * @param userId - User identifier
 */
export function useBills(userId: string) {
  return useQuery({
    queryKey: queryKeys.bills(userId),
    queryFn: async () => {
      if (USE_MOCK_DATA) {
        // Mock data for development
        await delay(600);
        const today = new Date();
        return [
          {
            id: '1',
            name: 'Netflix Subscription',
            amount: 15.99,
            dueDate: new Date(today.getTime() + 1 * 24 * 60 * 60 * 1000).toISOString(),
            status: 'pending',
            urgency: 'high' as const
          },
          {
            id: '2',
            name: 'Electric Bill',
            amount: 120.50,
            dueDate: new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString(),
            status: 'pending',
            urgency: 'high' as const
          },
          {
            id: '3',
            name: 'Internet - Comcast',
            amount: 79.99,
            dueDate: new Date(today.getTime() + 5 * 24 * 60 * 60 * 1000).toISOString(),
            status: 'pending',
            urgency: 'medium' as const
          },
          {
            id: '4',
            name: 'Water Utility',
            amount: 45.00,
            dueDate: new Date(today.getTime() + 12 * 24 * 60 * 60 * 1000).toISOString(),
            status: 'pending',
            urgency: 'low' as const
          },
          {
            id: '5',
            name: 'Car Insurance',
            amount: 185.00,
            dueDate: new Date(today.getTime() + 20 * 24 * 60 * 60 * 1000).toISOString(),
            status: 'pending',
            urgency: 'low' as const
          }
        ];
      }
      
      // Real API call
      const response = await api.fetchBills(userId);
      const items = response.items || [];
      
      // Process bills and calculate urgency
      const today = new Date();
      return items.map((item: any) => {
        const dueDate = new Date(item.dueDate || item.due);
        const daysUntilDue = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        
        let urgency: 'high' | 'medium' | 'low' = 'low';
        if (daysUntilDue <= 2) urgency = 'high';
        else if (daysUntilDue <= 7) urgency = 'medium';
        
        return {
          id: item.billId || item.id,
          name: item.billName || item.name,
          amount: parseFloat(item.amount) || 0,
          dueDate: item.dueDate || item.due,
          status: item.status || 'pending',
          urgency,
        };
      });
    },
    enabled: !!userId,
  });
}

/**
 * Hook to fetch alerts/anomalies data
 * 
 * Fetches active anomaly alerts from the backend
 * 
 * @param userId - User identifier
 */
export function useAnomalies(userId: string) {
  return useQuery({
    queryKey: queryKeys.anomalies(userId),
    queryFn: async () => {
      if (USE_MOCK_DATA) {
        // Mock data for development
        await delay(700);
        return {
          items: [
            {
              alertId: '1',
              type: 'spending_anomaly',
              severity: 'high',
              category: 'Shopping',
              merchant: 'Electronics Megastore',
              amount: 1299.99,
              threshold: 250,
              timestamp: new Date().toISOString(),
              description: 'Unusual large purchase detected',
              status: 'active'
            },
            {
              alertId: '2',
              type: 'spending_anomaly',
              severity: 'medium',
              category: 'Dining',
              merchant: 'Fine Dining Restaurant',
              amount: 185.50,
              threshold: 75,
              timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
              description: 'Above average dining expense',
              status: 'active'
            },
            {
              alertId: '3',
              type: 'spending_anomaly',
              severity: 'medium',
              category: 'Transportation',
              merchant: 'Ride Share Service',
              amount: 95.00,
              threshold: 40,
              timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
              description: 'Unusual transportation cost',
              status: 'active'
            }
          ]
        };
      }
      
      // Real API call
      const response = await api.fetchAlerts(userId);
      
      // Return alerts in expected format
      return {
        items: (response.items || [])
          .filter((item: any) => item.status === 'active')
          .map((item: any) => ({
            alertId: item.alertId || item.id,
            type: item.type || 'spending_anomaly',
            severity: item.severity || 'medium',
            category: item.category || 'Uncategorized',
            merchant: item.merchant || 'Unknown',
            amount: parseFloat(item.amount) || 0,
            threshold: parseFloat(item.threshold) || 0,
            timestamp: item.timestamp,
            description: item.description || `Unusual transaction: $${item.amount} at ${item.merchant}`,
            status: item.status || 'active'
          }))
      };
    },
    enabled: !!userId,
  });
}

/**
 * Mutation to dismiss an alert
 * 
 * Note: This currently just optimistically updates the UI.
 * To persist dismissals, add a PUT/DELETE endpoint to your backend.
 */
export function useDismissAlert() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ userId, alertId }: { userId: string; alertId: string }) => {
      if (USE_MOCK_DATA) {
        // Mock dismissal
        await delay(500);
        return { success: true };
      }
      
      // Real API call (when backend endpoint exists)
      // TODO: Add endpoint: PUT /alerts/{alertId} with status: 'dismissed'
      // const response = await fetch(`${API_BASE}/alerts/${alertId}`, {
      //   method: 'PUT',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({ status: 'dismissed' })
      // });
      // if (!response.ok) throw new Error('Failed to dismiss alert');
      // return response.json();
      
      // For now, just simulate success
      await delay(500);
      return { success: true };
    },
    onSuccess: (_, variables) => {
      // Invalidate and refetch alerts
      queryClient.invalidateQueries({ queryKey: queryKeys.anomalies(variables.userId) });
      toast.success('Alert dismissed');
    },
  });
}

/**
 * Mutation to mark bill as paid
 * 
 * Note: This currently just optimistically updates the UI.
 * To persist changes, add a PUT endpoint to your backend.
 */
export function useMarkBillPaid() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ userId, billId }: { userId: string; billId: string }) => {
      if (USE_MOCK_DATA) {
        // Mock mark as paid
        await delay(500);
        return { success: true };
      }
      
      // Real API call (when backend endpoint exists)
      // TODO: Add endpoint: PUT /bills/{billId} with status: 'paid'
      // const response = await fetch(`${API_BASE}/bills/${billId}`, {
      //   method: 'PUT',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({ status: 'paid' })
      // });
      // if (!response.ok) throw new Error('Failed to mark bill as paid');
      // return response.json();
      
      // For now, just simulate success
      await delay(500);
      return { success: true };
    },
    onSuccess: (_, variables) => {
      // Invalidate and refetch bills
      queryClient.invalidateQueries({ queryKey: queryKeys.bills(variables.userId) });
      toast.success('Bill marked as paid');
    },
  });
}

/**
 * Mutation to send AI query
 */
export function useSendQuery() {
  return useMutation({
    mutationFn: async ({ userId, query }: { userId: string; query: string }) => {
      // TODO: Replace with actual API call
      // const response = await api.postQuery(userId, query);
      
      // Mock response for now
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      const lowerQuery = query.toLowerCase();
      let response = '';
      
      if (lowerQuery.includes('spending') || lowerQuery.includes('analyze')) {
        response = `## 📊 Spending Analysis (Last 30 Days)

**Total Spent:** $3,245.67

### Category Breakdown:
- **Groceries**: $850.23 (26%)
- **Dining**: $645.50 (20%)
- **Transportation**: $425.00 (13%)
- **Shopping**: $750.40 (23%)
- **Entertainment**: $315.54 (10%)
- **Other**: $259.00 (8%)

### 🎯 Key Insights:
- You spent **12% less** than last month
- **Top category**: Groceries at $850.23
- **2 anomalies detected**: Unusual $500 purchase at Electronics Store

### 💡 Recommendations:
- Your spending is trending downward - great job! 👍
- Consider setting a $700 budget for Shopping to save more`;
      } else if (lowerQuery.includes('bill') || lowerQuery.includes('due')) {
        response = `## 📅 Upcoming Bills

You have **5 bills** coming up:

| Bill | Amount | Due Date | Status |
|------|--------|----------|--------|
| Electric Bill | $125.50 | In 2 days | ⚠️ **Urgent** |
| Internet | $79.99 | In 5 days | 🟡 Soon |
| Phone | $45.00 | In 7 days | 🟡 Soon |
| Netflix | $15.99 | In 10 days | ✅ OK |
| Gym | $49.99 | In 14 days | ✅ OK |

**Total Due:** $316.47

⚠️ **Alert**: Electric bill is due in 2 days. Make sure you have funds ready!`;
      } else {
        response = `I understand you're asking about: "${query}"

Based on your financial data, I can help you with:
- 📊 Spending analysis and trends
- 📅 Bill tracking and reminders
- 🚨 Unusual transaction detection
- 💰 Budget recommendations

Could you be more specific about what you'd like to know?`;
      }
      
      return {
        success: true,
        response,
        timestamp: new Date().toISOString()
      };
    },
  });
}
