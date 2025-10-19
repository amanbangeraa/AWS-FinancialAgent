/**
 * Formatting utilities for the Financial Intelligence Agent
 */

import { format, formatDistanceToNow, parseISO, differenceInDays } from 'date-fns';

/**
 * Format currency values
 */
export const formatCurrency = (amount: number | string): string => {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(num)) return '$0.00';
  
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
};

/**
 * Format percentage values
 */
export const formatPercent = (value: number, decimals: number = 1): string => {
  return `${value.toFixed(decimals)}%`;
};

/**
 * Format date from ISO string
 */
export const formatDate = (dateString: string): string => {
  try {
    return format(parseISO(dateString), 'MMM dd, yyyy');
  } catch {
    return dateString;
  }
};

/**
 * Format date with time
 */
export const formatDateTime = (dateString: string): string => {
  try {
    return format(parseISO(dateString), 'MMM dd, yyyy h:mm a');
  } catch {
    return dateString;
  }
};

/**
 * Format relative time (e.g., "2 days ago")
 */
export const formatRelativeTime = (dateString: string): string => {
  try {
    return formatDistanceToNow(parseISO(dateString), { addSuffix: true });
  } catch {
    return dateString;
  }
};

/**
 * Get days until a date
 */
export const getDaysUntil = (dateString: string): number => {
  try {
    return differenceInDays(parseISO(dateString), new Date());
  } catch {
    return 0;
  }
};

/**
 * Get urgency color based on days until due
 */
export const getUrgencyColor = (daysUntil: number): string => {
  if (daysUntil < 0) return 'text-gray-500'; // overdue
  if (daysUntil <= 1) return 'text-red-600'; // urgent
  if (daysUntil <= 3) return 'text-orange-500'; // warning
  if (daysUntil <= 7) return 'text-yellow-600'; // upcoming
  return 'text-gray-600'; // future
};

/**
 * Get urgency label
 */
export const getUrgencyLabel = (daysUntil: number): string => {
  if (daysUntil < 0) return 'OVERDUE';
  if (daysUntil === 0) return 'DUE TODAY';
  if (daysUntil === 1) return 'DUE TOMORROW';
  if (daysUntil <= 3) return 'URGENT';
  if (daysUntil <= 7) return 'UPCOMING';
  return 'SCHEDULED';
};

/**
 * Get severity color for anomalies (Dark Theme)
 */
export const getSeverityColor = (severity: string): string => {
  // Dark-theme friendly styles: no light backgrounds; use subtle rings + colored borders
  switch (severity?.toLowerCase()) {
    case 'high':
      return 'border-red-500/60 ring-1 ring-inset ring-red-500/20';
    case 'medium':
      return 'border-yellow-500/60 ring-1 ring-inset ring-yellow-500/20';
    case 'low':
      return 'border-blue-500/60 ring-1 ring-inset ring-blue-500/20';
    default:
      return 'border-gray-600';
  }
};

/**
 * Truncate text with ellipsis
 */
export const truncate = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength - 3) + '...';
};

/**
 * Calculate percentage change
 */
export const calculatePercentChange = (current: number, previous: number): number => {
  if (previous === 0) return 100;
  return ((current - previous) / previous) * 100;
};

/**
 * Format large numbers (e.g., 1.2K, 1.5M)
 */
export const formatCompactNumber = (num: number): string => {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M';
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K';
  }
  return num.toString();
};
