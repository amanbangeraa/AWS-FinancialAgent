/**
 * React Query Client Configuration
 * Handles caching, refetching, and data synchronization
 */

import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Data stays fresh for 15 seconds
      staleTime: 15000,
      
      // Automatically refetch every 30 seconds
      refetchInterval: 30000,
      
      // Refetch on window focus
      refetchOnWindowFocus: true,
      
      // Retry failed requests twice
      retry: 2,
      
      // Exponential backoff for retries
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      
      // Cache data for 5 minutes
      gcTime: 5 * 60 * 1000,
    },
    mutations: {
      // Retry mutations once
      retry: 1,
    },
  },
});

// Query keys for consistent caching
export const queryKeys = {
  spending: (userId: string, days: number) => ['spending', userId, days] as const,
  bills: (userId: string) => ['bills', userId] as const,
  alerts: (userId: string) => ['alerts', userId] as const,
  anomalies: (userId: string) => ['anomalies', userId] as const,
  transactions: (userId: string, days: number) => ['transactions', userId, days] as const,
  chatHistory: (userId: string) => ['chatHistory', userId] as const,
};
