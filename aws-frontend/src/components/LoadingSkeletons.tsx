/**
 * Loading Skeleton Components
 * Reusable skeleton loaders for better UX
 */

import React from 'react';

export function ChartSkeleton() {
  return (
    <div className="bg-white p-6 rounded-lg shadow-md animate-pulse">
      <div className="flex items-center justify-between mb-6">
        <div className="h-8 bg-gray-200 rounded w-1/3"></div>
        <div className="space-y-2">
          <div className="h-4 bg-gray-200 rounded w-24"></div>
          <div className="h-6 bg-gray-200 rounded w-32"></div>
        </div>
      </div>
      
      <div className="grid md:grid-cols-2 gap-6">
        <div className="h-64 bg-gray-100 rounded"></div>
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="border rounded p-3">
              <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
              <div className="h-2 bg-gray-100 rounded w-full mb-2"></div>
              <div className="h-3 bg-gray-200 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function TimelineSkeleton() {
  return (
    <div className="bg-white p-6 rounded-lg shadow-md animate-pulse">
      <div className="flex items-center justify-between mb-6">
        <div className="h-8 bg-gray-200 rounded w-1/4"></div>
        <div className="space-y-2">
          <div className="h-4 bg-gray-200 rounded w-20"></div>
          <div className="h-6 bg-gray-200 rounded w-28"></div>
        </div>
      </div>
      
      <div className="space-y-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="border-l-4 border-gray-300 rounded-lg p-4 bg-gray-50">
            <div className="flex items-start justify-between mb-2">
              <div className="flex-1">
                <div className="h-5 bg-gray-200 rounded w-1/2 mb-2"></div>
                <div className="h-4 bg-gray-100 rounded w-3/4"></div>
              </div>
              <div className="h-8 bg-gray-200 rounded w-24"></div>
            </div>
            <div className="h-2 bg-gray-100 rounded w-full mt-3"></div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AlertSkeleton() {
  return (
    <div className="bg-white p-6 rounded-lg shadow-md animate-pulse">
      <div className="flex items-center justify-between mb-6">
        <div className="h-8 bg-gray-200 rounded w-1/3"></div>
        <div className="h-6 bg-gray-200 rounded w-24"></div>
      </div>
      
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="border rounded-lg p-4 bg-gray-50">
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <div className="h-6 bg-gray-200 rounded w-20"></div>
                  <div className="h-6 bg-gray-200 rounded w-16"></div>
                </div>
                <div className="h-5 bg-gray-200 rounded w-2/3 mb-2"></div>
                <div className="h-4 bg-gray-100 rounded w-full"></div>
              </div>
              <div className="h-8 bg-gray-200 rounded w-24"></div>
            </div>
            <div className="h-16 bg-gray-100 rounded mb-3"></div>
            <div className="flex gap-2">
              <div className="h-10 bg-gray-200 rounded flex-1"></div>
              <div className="h-10 bg-gray-200 rounded flex-1"></div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ChatSkeleton() {
  return (
    <div className="space-y-4 p-4">
      {[1, 2, 3].map((i) => (
        <div key={i} className={`flex gap-3 ${i % 2 === 0 ? 'justify-end' : 'justify-start'}`}>
          {i % 2 === 1 && (
            <div className="w-8 h-8 bg-gray-300 rounded-full animate-pulse"></div>
          )}
          <div className={`max-w-[70%] ${i % 2 === 0 ? 'order-1' : ''}`}>
            <div className={`rounded-lg p-4 animate-pulse ${
              i % 2 === 0 ? 'bg-blue-100' : 'bg-gray-100'
            }`}>
              <div className="h-4 bg-gray-300 rounded w-full mb-2"></div>
              <div className="h-4 bg-gray-300 rounded w-3/4"></div>
            </div>
          </div>
          {i % 2 === 0 && (
            <div className="w-8 h-8 bg-gray-300 rounded-full animate-pulse"></div>
          )}
        </div>
      ))}
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="bg-white p-6 rounded-lg shadow-md animate-pulse">
      <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
      <div className="space-y-3">
        <div className="h-4 bg-gray-100 rounded w-full"></div>
        <div className="h-4 bg-gray-100 rounded w-5/6"></div>
        <div className="h-4 bg-gray-100 rounded w-4/6"></div>
      </div>
    </div>
  );
}

export function HeroSkeleton() {
  return (
    <div className="bg-gray-300 p-8 rounded-2xl shadow-xl animate-pulse">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-8 bg-gray-400 rounded w-48"></div>
          <div className="h-4 bg-gray-400 rounded w-36"></div>
        </div>
        <div className="text-center">
          <div className="h-16 w-16 bg-gray-400 rounded-full mx-auto mb-2"></div>
          <div className="h-6 bg-gray-400 rounded w-24 mx-auto"></div>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-gray-400">
        {[1, 2, 3].map((i) => (
          <div key={i} className="space-y-2">
            <div className="h-4 bg-gray-400 rounded w-3/4"></div>
            <div className="h-8 bg-gray-400 rounded w-1/2"></div>
          </div>
        ))}
      </div>
    </div>
  );
}
