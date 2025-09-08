// app/admin/components/quotes/QuoteManagement.tsx
'use client';

import { useState } from 'react';
import QuoteStats from './QuoteStats';
import QuoteFilters from './QuoteFilters';
import QuoteTable from './QuoteTable';
import ResolveModal from '../modals/ResolveModal';
import { adminAPI } from '../../utils/api-client';
import type { Quote } from '../../types';

interface QuoteManagementProps {
  quotes: Quote[];
  onRefresh: () => void;
}

export default function QuoteManagement({ quotes, onRefresh }: QuoteManagementProps) {
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [processingToken, setProcessingToken] = useState<string | null>(null);
  const [showResolveModal, setShowResolveModal] = useState<Quote | null>(null);
  const [resolveResponse, setResolveResponse] = useState('');
  const [resolvingIssue, setResolvingIssue] = useState(false);
  const [selectedQuote, setSelectedQuote] = useState<Quote | null>(null);

  // Filter quotes
  const filteredQuotes = quotes.filter(quote => {
    const matchesFilter = filter === 'all' || 
                         (filter === 'pending' && !quote.measurements_ready) ||
                         (filter === 'ready' && quote.measurements_ready) ||
                         (filter === 'issues' && quote.has_measurement_issue);
    
    const matchesSearch = searchTerm === '' ||
                         quote.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         quote.last_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         quote.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         quote.street.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesFilter && matchesSearch;
  });

  // Mark quote as ready
  const handleMarkReady = async (quote: Quote) => {
    setProcessingToken(quote.token);
    
    try {
      // Note: /api/mark-ready is not an admin route, so we use regular fetch
      const response = await fetch('/api/mark-ready', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: quote.token })
      });
      
      if (response.ok) {
        await onRefresh();
        alert(`✅ ${quote.first_name}'s quote marked as ready and SMS sent!`);
      } else {
        alert('❌ Failed to mark quote as ready');
      }
    } catch (error) {
      console.error('Error marking quote as ready:', error);
      alert('❌ Error occurred');
    } finally {
      setProcessingToken(null);
    }
  };

  // Delete quote
  const handleDeleteQuote = async (quote: Quote) => {
    try {
      await adminAPI.delete(`/api/admin/quotes/${quote.id}`);
      
      // Refresh the quotes list
      onRefresh();
      
      // Show success message
      alert('Quote deleted successfully');
    } catch (error: any) {
      console.error('Error deleting quote:', error);
      alert(`Failed to delete quote: ${error.message}`);
    }
  };

  // Resolve measurement issue
  const resolveIssue = async (token: string) => {
    setResolvingIssue(true);
    
    try {
      // Note: /api/resolve-measurement-issue is not an admin route, so we use regular fetch
      const response = await fetch('/api/resolve-measurement-issue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          token,
          admin_response: resolveResponse
        })
      });
      
      if (response.ok) {
        await onRefresh();
        setShowResolveModal(null);
        setResolveResponse('');
        alert('✅ Issue resolved with response!');
      } else {
        alert('❌ Failed to resolve issue');
      }
    } catch (error) {
      console.error('Error resolving issue:', error);
      alert('❌ Error occurred');
    } finally {
      setResolvingIssue(false);
    }
  };

  return (
    <>
      {/* Stats Cards */}
      <QuoteStats quotes={quotes} />

      {/* Filters and Search */}
      <QuoteFilters
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        filter={filter}
        setFilter={setFilter}
        quotes={quotes}
      />

      {/* Quotes Table */}
      <QuoteTable
        quotes={filteredQuotes}
        selectedQuote={selectedQuote}
        setSelectedQuote={setSelectedQuote}
        onMarkReady={handleMarkReady}
        onResolveIssue={setShowResolveModal}
        onDeleteQuote={handleDeleteQuote}
      />

      {/* Resolve Modal */}
      <ResolveModal 
        isOpen={!!showResolveModal}
        quote={showResolveModal} 
        onClose={() => {
          setShowResolveModal(null);
          setResolveResponse('');
        }}
        resolveResponse={resolveResponse}
        setResolveResponse={setResolveResponse}
        resolvingIssue={resolvingIssue}
        onResolve={resolveIssue}
      />
    </>
  );
}