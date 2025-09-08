import React, { useState } from 'react';
import { Calendar, Phone, MessageSquare, AlertCircle, CheckCircle, Clock, Trash2, AlertTriangle, ChevronDown, ChevronUp, MapPin, FileText, ClipboardList, Send, CalendarCheck, Eye, MessageCircle, Package } from 'lucide-react';
import { Quote } from '../../types';
import { QUOTE_STATUSES, getQuoteStatus as getStandardQuoteStatus } from '@/lib/constants';

interface QuoteTableProps {
  quotes: Quote[];
  selectedQuote: Quote | null;
  setSelectedQuote: (quote: Quote | null) => void;
  onMarkReady: (quote: Quote) => void;
  onResolveIssue: (quote: Quote) => void;
  onDeleteQuote: (quote: Quote) => void;
}

export default function QuoteTable({ 
  quotes, 
  selectedQuote, 
  setSelectedQuote, 
  onMarkReady, 
  onResolveIssue,
  onDeleteQuote
}: QuoteTableProps) {
  const [markingComplete, setMarkingComplete] = useState<string | null>(null);
  const [sortField, setSortField] = useState<'created_at' | 'name' | 'status' | 'last_opened' | 'last_update'>('created_at');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  const formatDate = (dateString: string | null | undefined) => {
    if (!dateString) return '—';
    
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      if (diffHours === 0) {
        const diffMins = Math.floor(diffMs / (1000 * 60));
        return `${diffMins}m ago`;
      }
      return `${diffHours}h ago`;
    } else if (diffDays === 1) {
      return 'Yesterday';
    } else if (diffDays < 7) {
      return `${diffDays}d ago`;
    } else {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
  };

  const getQuoteDisplayStatus = (quote: Quote) => {
    const status = getStandardQuoteStatus(quote);
    
    switch(status) {
      case QUOTE_STATUSES.AWAITING_MEASUREMENTS:
        return { 
          label: 'Awaiting Measurements', 
          shortLabel: 'Awaiting Measurements',
          color: 'bg-orange-100 text-orange-800', 
          icon: ClipboardList 
        };
      case QUOTE_STATUSES.QUOTES_SENT:
        return { 
          label: 'Quotes Sent', 
          shortLabel: 'Quotes Sent',
          color: 'bg-cyan-100 text-cyan-800', 
          icon: Send 
        };
      case QUOTE_STATUSES.QUOTES_OPENED:
        return { 
          label: 'Quotes Opened', 
          shortLabel: 'Quotes Opened',
          color: 'bg-blue-100 text-blue-800', 
          icon: Eye 
        };
      case QUOTE_STATUSES.PACKAGE_SELECTED:
        return { 
          label: 'Package Selected', 
          shortLabel: 'Package Selected',
          color: 'bg-purple-100 text-purple-800', 
          icon: Package 
        };
      case QUOTE_STATUSES.INSPECTION_SCHEDULED:
        return { 
          label: 'Inspection Scheduled', 
          shortLabel: 'Inspection Scheduled',
          color: 'bg-indigo-100 text-indigo-800', 
          icon: CalendarCheck 
        };
      case QUOTE_STATUSES.INSPECTION_COMPLETED:
        return { 
          label: 'Inspection Completed', 
          shortLabel: 'Inspection Completed',
          color: 'bg-teal-100 text-teal-800', 
          icon: CheckCircle 
        };
      case QUOTE_STATUSES.QUOTE_FINALIZED:
        return { 
          label: 'Quote Finalized', 
          shortLabel: 'Quote Finalized',
          color: 'bg-emerald-100 text-emerald-800', 
          icon: FileText 
        };
      case QUOTE_STATUSES.QUOTE_APPROVED:
        return { 
          label: 'Quote Approved', 
          shortLabel: 'Quote Approved',
          color: 'bg-green-100 text-green-800', 
          icon: CheckCircle 
        };
      case QUOTE_STATUSES.REPLACEMENT_SCHEDULED:
        return { 
          label: 'Replacement Scheduled', 
          shortLabel: 'Replacement Scheduled',
          color: 'bg-pink-100 text-pink-800', 
          icon: Calendar 
        };
      default:
        return { 
          label: 'Unknown Status', 
          shortLabel: 'Unknown',
          color: 'bg-gray-100 text-gray-800', 
          icon: Clock 
        };
    }
  };

  const sortedQuotes = [...quotes].sort((a, b) => {
    let aValue, bValue;
    
    switch(sortField) {
      case 'name':
        aValue = `${a.last_name} ${a.first_name}`;
        bValue = `${b.last_name} ${b.first_name}`;
        break;
      case 'status':
        const statusOrder = {
          [QUOTE_STATUSES.AWAITING_MEASUREMENTS]: 1,
          [QUOTE_STATUSES.QUOTES_SENT]: 2,
          [QUOTE_STATUSES.QUOTES_OPENED]: 3,
          [QUOTE_STATUSES.PACKAGE_SELECTED]: 4,
          [QUOTE_STATUSES.INSPECTION_SCHEDULED]: 5,
          [QUOTE_STATUSES.INSPECTION_COMPLETED]: 6,
          [QUOTE_STATUSES.QUOTE_FINALIZED]: 7,
          [QUOTE_STATUSES.QUOTE_APPROVED]: 8,
          [QUOTE_STATUSES.REPLACEMENT_SCHEDULED]: 9,
        };
        aValue = statusOrder[getStandardQuoteStatus(a)] || 0;
        bValue = statusOrder[getStandardQuoteStatus(b)] || 0;
        break;
      case 'last_opened':
        aValue = a.last_opened_at ? new Date(a.last_opened_at).getTime() : 0;
        bValue = b.last_opened_at ? new Date(b.last_opened_at).getTime() : 0;
        break;
      case 'last_update':
        aValue = a.last_contact_at ? new Date(a.last_contact_at).getTime() : 0;
        bValue = b.last_contact_at ? new Date(b.last_contact_at).getTime() : 0;
        break;
      default:
        aValue = new Date(a.created_at).getTime();
        bValue = new Date(b.created_at).getTime();
    }
    
    if (sortDirection === 'asc') {
      return aValue > bValue ? 1 : -1;
    }
    return aValue < bValue ? 1 : -1;
  });

  const handleSort = (field: typeof sortField) => {
    if (field === sortField) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const handleMarkInspectionComplete = async (quote: Quote) => {
    if (markingComplete) return; // Prevent multiple clicks
    
    const confirmComplete = confirm(`Mark inspection as completed for ${quote.first_name} ${quote.last_name}?`);
    if (!confirmComplete) return;
    
    setMarkingComplete(quote.token);
    
    try {
      const response = await fetch('/api/admin/mark-inspection-complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: quote.token })
      });
      
      if (response.ok) {
        alert('Inspection marked as completed and customer notified!');
        // Refresh the page or call a refresh function if available
        window.location.reload();
      } else {
        const error = await response.json();
        alert(`Failed to mark inspection as complete: ${error.error}`);
      }
    } catch (error) {
      console.error('Error marking inspection complete:', error);
      alert('An error occurred. Please try again.');
    } finally {
      setMarkingComplete(null);
    }
  };

  const handleFinalizeQuote = async (quote: Quote) => {
    if (markingComplete) return; // Prevent multiple clicks
    
    const confirmFinalize = confirm(`Finalize quote for ${quote.first_name} ${quote.last_name}? This will send them the final quote for approval.`);
    if (!confirmFinalize) return;
    
    setMarkingComplete(quote.token);
    
    try {
      const response = await fetch('/api/admin/mark-quote-finalized', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: quote.token })
      });
      
      if (response.ok) {
        alert('Quote finalized and customer notified!');
        window.location.reload();
      } else {
        const error = await response.json();
        alert(`Failed to finalize quote: ${error.error}`);
      }
    } catch (error) {
      console.error('Error finalizing quote:', error);
      alert('An error occurred. Please try again.');
    } finally {
      setMarkingComplete(null);
    }
  };

  if (quotes.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="text-center py-12">
          <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No quotes found</h3>
          <p className="text-gray-500">Try adjusting your search or filter criteria.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-3 text-left">
                <button
                  onClick={() => handleSort('name')}
                  className="flex items-center text-xs font-medium text-gray-500 uppercase tracking-wider hover:text-gray-700"
                >
                  Customer
                  {sortField === 'name' && (
                    sortDirection === 'asc' ? <ChevronUp className="w-4 h-4 ml-1" /> : <ChevronDown className="w-4 h-4 ml-1" />
                  )}
                </button>
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Property Address
              </th>
              <th className="px-6 py-3 text-left">
                <button
                  onClick={() => handleSort('status')}
                  className="flex items-center text-xs font-medium text-gray-500 uppercase tracking-wider hover:text-gray-700"
                >
                  Status
                  {sortField === 'status' && (
                    sortDirection === 'asc' ? <ChevronUp className="w-4 h-4 ml-1" /> : <ChevronDown className="w-4 h-4 ml-1" />
                  )}
                </button>
              </th>
              <th className="px-6 py-3 text-left">
                <button
                  onClick={() => handleSort('last_opened')}
                  className="flex items-center text-xs font-medium text-gray-500 uppercase tracking-wider hover:text-gray-700"
                >
                  Last Opened
                  {sortField === 'last_opened' && (
                    sortDirection === 'asc' ? <ChevronUp className="w-4 h-4 ml-1" /> : <ChevronDown className="w-4 h-4 ml-1" />
                  )}
                </button>
              </th>
              <th className="px-6 py-3 text-left">
                <button
                  onClick={() => handleSort('last_update')}
                  className="flex items-center text-xs font-medium text-gray-500 uppercase tracking-wider hover:text-gray-700"
                >
                  Last Update
                  {sortField === 'last_update' && (
                    sortDirection === 'asc' ? <ChevronUp className="w-4 h-4 ml-1" /> : <ChevronDown className="w-4 h-4 ml-1" />
                  )}
                </button>
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {sortedQuotes.map((quote) => {
              const status = getQuoteDisplayStatus(quote);
              const StatusIcon = status.icon;
              
              return (
                <tr 
                  key={quote.token}
                  className={`hover:bg-gray-50 transition-colors ${quote.has_measurement_issue ? 'bg-red-50 hover:bg-red-100' : ''}`}
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      {quote.has_measurement_issue && (
                        <AlertTriangle
                          className="w-4 h-4 text-red-500 mr-2 flex-shrink-0"
                          title="Customer reported measurement issue"
                        />
                      )}
                      <div>
                        <a
                          href={`/admin/customer/${quote.token}`}
                          className="text-sm font-medium text-blue-600 hover:text-blue-800 hover:underline"
                        >
                          {quote.first_name} {quote.last_name}
                        </a>
                        <div className="text-xs text-gray-500 mt-0.5">
                          Created {formatDate(quote.created_at)}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-900">{quote.street}</div>
                    <div className="text-sm text-gray-500">{quote.city}, {quote.state} {quote.zip}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col gap-1">
                      {(status.shortLabel === 'Inspection Scheduled' || status.shortLabel === 'Inspection Completed') ? (
                        <button
                          onClick={() => {
                            if (status.shortLabel === 'Inspection Scheduled') {
                              handleMarkInspectionComplete(quote);
                            } else if (status.shortLabel === 'Inspection Completed') {
                              handleFinalizeQuote(quote);
                            }
                          }}
                          disabled={markingComplete === quote.token}
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${status.color} w-fit hover:opacity-80 transition-opacity cursor-pointer ${
                            markingComplete === quote.token ? 'opacity-50 cursor-not-allowed' : ''
                          }`}
                          title={
                            status.shortLabel === 'Inspection Scheduled' 
                              ? "Click to mark inspection as completed" 
                              : "Click to finalize quote"
                          }
                        >
                          <StatusIcon className="w-3 h-3 mr-1" />
                          {markingComplete === quote.token ? 'Updating...' : status.shortLabel}
                        </button>
                      ) : (
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${status.color} w-fit`}>
                          <StatusIcon className="w-3 h-3 mr-1" />
                          {status.shortLabel}
                        </span>
                      )}
                      {quote.has_measurement_issue && (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 w-fit">
                          <AlertTriangle className="w-3 h-3 mr-1" />
                          Issue Reported
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-500">
                      {quote.last_opened_at ? (
                        <div className="flex items-center gap-1">
                          <Eye className="w-3 h-3" />
                          {formatDate(quote.last_opened_at)}
                        </div>
                      ) : (
                        <span className="text-gray-400">Never</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-500">
                      {quote.last_contact_at ? (
                        <div>
                          <div className="flex items-center gap-1">
                            <MessageCircle className="w-3 h-3" />
                            {formatDate(quote.last_contact_at)}
                          </div>
                          {quote.last_contact_type && (
                            <div className="text-xs text-gray-400 mt-0.5">
                              {quote.last_contact_type}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-gray-400">No contact</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors opacity-50 cursor-not-allowed"
                        title="Click-to-call (coming soon)"
                        disabled
                      >
                        <Phone className="h-4 w-4" />
                      </button>
                      <button
                        className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors opacity-50 cursor-not-allowed"
                        title="Send message (coming soon)"
                        disabled
                      >
                        <MessageSquare className="h-4 w-4" />
                      </button>
                      {quote.has_measurement_issue && (
                        <button
                          onClick={() => onResolveIssue(quote)}
                          className="px-3 py-1 bg-red-600 text-white text-xs rounded hover:bg-red-700 transition-colors"
                        >
                          Resolve
                        </button>
                      )}
                      <button
                        onClick={() => {
                          if (confirm(`Delete quote for ${quote.first_name} ${quote.last_name}?`)) {
                            onDeleteQuote(quote);
                          }
                        }}
                        className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}