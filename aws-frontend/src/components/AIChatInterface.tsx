/**
 * Enhanced AI Chat Interface
 * Chat bubble UI with suggested queries and markdown rendering
 */

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Sparkles, User, Bot, Loader2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { formatDateTime } from '../utils/format';
import { useSendQuery } from '../hooks/useFinancialData';
import toast from 'react-hot-toast';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

const SUGGESTED_QUERIES = [
  "Analyze my spending for the last 30 days",
  "What are my upcoming bills?",
  "Show me any unusual transactions",
  "What's my biggest spending category?",
  "How much did I spend on dining this month?",
  "Are there any bills due soon?",
];

export default function AIChatInterface({ userId = 'test-user-1' }: { userId?: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const sendQueryMutation = useSendQuery();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || sendQueryMutation.isPending) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date().toISOString(),
    };

    setMessages(prev => [...prev, userMessage]);
    const currentQuery = input.trim();
    setInput('');

    try {
      const result = await sendQueryMutation.mutateAsync({ 
        userId, 
        query: currentQuery 
      });
      
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: result.response,
        timestamp: result.timestamp,
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (err: any) {
      toast.error('Failed to get AI response');
      
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: '❌ Sorry, I encountered an error processing your request. Please try again.',
        timestamp: new Date().toISOString(),
      };
      
      setMessages(prev => [...prev, errorMessage]);
    }
  }

  function handleSuggestedQuery(query: string) {
    setInput(query);
  }

  const isLoading = sendQueryMutation.isPending;

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="card-dark overflow-hidden"
    >
      {/* Header */}
  <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-4">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Sparkles size={28} />
          AI Financial Assistant
        </h2>
        <p className="text-sm text-blue-100 mt-1">
          Powered by Claude 3.5 Sonnet · Ask me anything about your finances
        </p>
      </div>

      {/* Messages Area */}
  <div className="h-[500px] overflow-y-auto p-4 bg-transparent">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center">
            <Bot size={64} className="text-gray-300 mb-4" />
            <h3 className="text-lg font-semibold text-white mb-2">
              Welcome! I'm your AI financial assistant
            </h3>
            <p className="text-sm text-gray-400 mb-6 max-w-md">
              I can analyze your spending, track bills, detect unusual transactions, 
              and provide personalized financial insights.
            </p>
            
            {/* Suggested Queries */}
            <div className="w-full max-w-2xl">
              <p className="text-sm font-semibold text-gray-300 mb-3">Try asking:</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {SUGGESTED_QUERIES.map((query, idx) => (
                  <motion.button
                    key={idx}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    onClick={() => handleSuggestedQuery(query)}
                    className="text-left p-3 bg-blue-500/10 hover:bg-blue-500/20 rounded-lg text-sm text-blue-200 border border-blue-500/30 transition-colors"
                  >
                    💬 {query}
                  </motion.button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <AnimatePresence>
              {messages.map((message) => (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {message.role === 'assistant' && (
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
                      <Bot size={18} className="text-white" />
                    </div>
                  )}
                  
                  <div className={`max-w-[80%] ${message.role === 'user' ? 'order-1' : ''}`}>
                    <div className={`rounded-lg p-4 ${
                      message.role === 'user'
                        ? 'bg-blue-600 text-white'
                        : 'bg-white/5 text-gray-200 border border-gray-700'
                    }`}>
                      {message.role === 'assistant' ? (
                        <div className="prose prose-sm max-w-none">
                          <ReactMarkdown>{message.content}</ReactMarkdown>
                        </div>
                      ) : (
                        <p className="text-sm">{message.content}</p>
                      )}
                    </div>
                    <p className={`text-xs text-gray-500 mt-1 ${
                      message.role === 'user' ? 'text-right' : ''
                    }`}>
                      {formatDateTime(message.timestamp)}
                    </p>
                  </div>

                  {message.role === 'user' && (
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-600 flex items-center justify-center">
                      <User size={18} className="text-white" />
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>

            {isLoading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex gap-3"
              >
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
                  <Bot size={18} className="text-white" />
                </div>
                <div className="bg-white/5 border border-gray-700 rounded-lg p-4">
                  <Loader2 className="animate-spin text-blue-400" size={20} />
                </div>
              </motion.div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input Area */}
  <form onSubmit={handleSubmit} className="border-t border-gray-700 p-4 bg-transparent">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about your spending, bills, or financial insights..."
            className="flex-1 px-4 py-3 border border-gray-700 bg-gray-800 text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="px-6 py-3 bg-gradient-to-r from-emerald-600 to-lime-600 text-white rounded-lg hover:from-emerald-700 hover:to-lime-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
          >
            {isLoading ? (
              <Loader2 className="animate-spin" size={20} />
            ) : (
              <Send size={20} />
            )}
          </button>
        </div>
        
        {sendQueryMutation.isError && (
          <p className="text-red-400 text-sm mt-2">
            Failed to get response. Please try again.
          </p>
        )}
      </form>
    </motion.section>
  );
}
