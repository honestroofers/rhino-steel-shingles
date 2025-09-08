'use client';

import { useState, useEffect } from 'react';
import QuoteManagement from '../components/quotes/QuoteManagement';
import { adminAPI } from '../utils/api-client';
import type { Quote } from '../types';

export default function QuotesPage() {
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchQuotes = async () => {
    try {
      setLoading(true);
      const data = await adminAPI.get('/api/admin/quotes');
      setQuotes(data);
    } catch (error) {
      console.error('Error fetching quotes:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuotes();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Quote Management</h1>
        <p className="text-gray-600">Manage customer quotes and measurements</p>
      </div>
      
      <QuoteManagement 
        quotes={quotes}
        onRefresh={fetchQuotes}
      />
    </div>
  );
}