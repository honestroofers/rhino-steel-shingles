// app/admin/components/quotes/QuoteStats.tsx
import { ClipboardList, Send, AlertTriangle, CalendarCheck, Eye, Package, CheckCircle, FileText, Calendar } from 'lucide-react';
import { QUOTE_STATUSES, getQuoteStatus } from '@/lib/constants';
import type { Quote } from '../../types';

interface QuoteStatsProps {
  quotes: Quote[];
}

export default function QuoteStats({ quotes }: QuoteStatsProps) {
  // Calculate counts based on standardized status logic
  const awaitingMeasurementsCount = quotes.filter(quote => 
    getQuoteStatus(quote) === QUOTE_STATUSES.AWAITING_MEASUREMENTS
  ).length;
  
  const quotesSentCount = quotes.filter(quote => 
    getQuoteStatus(quote) === QUOTE_STATUSES.QUOTES_SENT
  ).length;
  
  const quotesOpenedCount = quotes.filter(quote => 
    getQuoteStatus(quote) === QUOTE_STATUSES.QUOTES_OPENED
  ).length;
  
  const packageSelectedCount = quotes.filter(quote => 
    getQuoteStatus(quote) === QUOTE_STATUSES.PACKAGE_SELECTED
  ).length;
  
  const inspectionsScheduledCount = quotes.filter(quote => 
    getQuoteStatus(quote) === QUOTE_STATUSES.INSPECTION_SCHEDULED
  ).length;
  
  const inspectionsCompletedCount = quotes.filter(quote => 
    getQuoteStatus(quote) === QUOTE_STATUSES.INSPECTION_COMPLETED
  ).length;
  
  const quotesApprovedCount = quotes.filter(quote => 
    getQuoteStatus(quote) === QUOTE_STATUSES.QUOTE_APPROVED
  ).length;
  
  const replacementScheduledCount = quotes.filter(quote => 
    getQuoteStatus(quote) === QUOTE_STATUSES.REPLACEMENT_SCHEDULED
  ).length;
  
  // Keep issue count separate since it can occur at any status
  const issuesCount = quotes.filter(q => q.has_measurement_issue).length;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4 mb-6">
      {/* Row 1 - Initial Process */}
      <div className="bg-yellow-50 rounded-lg p-4">
        <div className="flex items-center">
          <ClipboardList className="w-8 h-8 text-yellow-600 mr-3" />
          <div>
            <div className="text-2xl font-bold text-yellow-600">
              {awaitingMeasurementsCount}
            </div>
            <div className="text-sm text-yellow-700">Awaiting Measurements</div>
          </div>
        </div>
      </div>
      
      <div className="bg-green-50 rounded-lg p-4">
        <div className="flex items-center">
          <Send className="w-8 h-8 text-green-600 mr-3" />
          <div>
            <div className="text-2xl font-bold text-green-600">
              {quotesSentCount}
            </div>
            <div className="text-sm text-green-700">Quotes Sent</div>
          </div>
        </div>
      </div>

      <div className="bg-blue-50 rounded-lg p-4">
        <div className="flex items-center">
          <Eye className="w-8 h-8 text-blue-600 mr-3" />
          <div>
            <div className="text-2xl font-bold text-blue-600">
              {quotesOpenedCount}
            </div>
            <div className="text-sm text-blue-700">Quotes Opened</div>
          </div>
        </div>
      </div>

      <div className="bg-purple-50 rounded-lg p-4">
        <div className="flex items-center">
          <Package className="w-8 h-8 text-purple-600 mr-3" />
          <div>
            <div className="text-2xl font-bold text-purple-600">
              {packageSelectedCount}
            </div>
            <div className="text-sm text-purple-700">Package Selected</div>
          </div>
        </div>
      </div>

      {/* Row 2 - Inspection & Completion Process */}
      <div className="bg-indigo-50 rounded-lg p-4">
        <div className="flex items-center">
          <CalendarCheck className="w-8 h-8 text-indigo-600 mr-3" />
          <div>
            <div className="text-2xl font-bold text-indigo-600">
              {inspectionsScheduledCount}
            </div>
            <div className="text-sm text-indigo-700">Inspections Scheduled</div>
          </div>
        </div>
      </div>

      <div className="bg-teal-50 rounded-lg p-4">
        <div className="flex items-center">
          <CheckCircle className="w-8 h-8 text-teal-600 mr-3" />
          <div>
            <div className="text-2xl font-bold text-teal-600">
              {inspectionsCompletedCount}
            </div>
            <div className="text-sm text-teal-700">Inspections Completed</div>
          </div>
        </div>
      </div>

      <div className="bg-emerald-50 rounded-lg p-4">
        <div className="flex items-center">
          <FileText className="w-8 h-8 text-emerald-600 mr-3" />
          <div>
            <div className="text-2xl font-bold text-emerald-600">
              {quotesApprovedCount}
            </div>
            <div className="text-sm text-emerald-700">Quotes Approved</div>
          </div>
        </div>
      </div>

      <div className="bg-slate-50 rounded-lg p-4">
        <div className="flex items-center">
          <Calendar className="w-8 h-8 text-slate-600 mr-3" />
          <div>
            <div className="text-2xl font-bold text-slate-600">
              {replacementScheduledCount}
            </div>
            <div className="text-sm text-slate-700">Replacement Scheduled</div>
          </div>
        </div>
      </div>

      {/* Issues Card - Always show, can occur at any status */}
      <div className="bg-red-50 rounded-lg p-4">
        <div className="flex items-center">
          <AlertTriangle className="w-8 h-8 text-red-600 mr-3" />
          <div>
            <div className="text-2xl font-bold text-red-600">
              {issuesCount}
            </div>
            <div className="text-sm text-red-700">Measurement Issues</div>
          </div>
        </div>
      </div>
    </div>
  );
}