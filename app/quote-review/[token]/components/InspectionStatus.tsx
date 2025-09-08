// app/quote-review/[token]/components/InspectionStatus.tsx

import { Calendar, Clock, CheckCircle, XCircle } from 'lucide-react';
import { format, parseISO, isPast } from 'date-fns';
import { Quote } from '../types';

interface InspectionStatusProps {
  quote: Quote;
  onReschedule?: () => void;
}

export function InspectionStatus({ quote, onReschedule }: InspectionStatusProps) {
  if (!quote.inspection_scheduled_at || quote.inspection_status === 'not_scheduled') {
    return null;
  }

  const scheduledDate = parseISO(quote.inspection_scheduled_at);
  const isCompleted = quote.inspection_status === 'completed';
  const isCancelled = quote.inspection_status === 'cancelled';
  const isPastDate = isPast(scheduledDate) && !isCompleted && !isCancelled;

  const getStatusColor = () => {
    if (isCompleted) return 'bg-green-50 border-green-200';
    if (isCancelled) return 'bg-red-50 border-red-200';
    if (isPastDate) return 'bg-yellow-50 border-yellow-200';
    return 'bg-blue-50 border-blue-200';
  };

  const getStatusIcon = () => {
    if (isCompleted) return <CheckCircle className="w-5 h-5 text-green-600" />;
    if (isCancelled) return <XCircle className="w-5 h-5 text-red-600" />;
    return <Calendar className="w-5 h-5 text-blue-600" />;
  };

  const getStatusText = () => {
    if (isCompleted) return 'Inspection Completed';
    if (isCancelled) return 'Inspection Cancelled';
    if (isPastDate) return 'Inspection Date Passed';
    return 'Inspection Scheduled';
  };

  return (
    <div className={`rounded-lg border p-4 mb-6 ${getStatusColor()}`}>
      <div className="flex items-start justify-between">
        <div className="flex items-start space-x-3">
          {getStatusIcon()}
          <div>
            <h3 className="font-medium text-gray-900">{getStatusText()}</h3>
            <div className="mt-1 space-y-1">
              <p className="text-sm text-gray-600 flex items-center">
                <Calendar className="w-4 h-4 mr-1" />
                {format(scheduledDate, 'EEEE, MMMM d, yyyy')}
              </p>
              <p className="text-sm text-gray-600 flex items-center">
                <Clock className="w-4 h-4 mr-1" />
                {format(scheduledDate, 'h:mm a')}
              </p>
              {quote.inspector_name && (
                <p className="text-sm text-gray-600">
                  Inspector: {quote.inspector_name}
                </p>
              )}
            </div>
          </div>
        </div>
        
        {!isCompleted && !isCancelled && onReschedule && (
          <button
            onClick={onReschedule}
            className="text-sm text-blue-600 hover:text-blue-700 font-medium"
          >
            Reschedule
          </button>
        )}
      </div>
      
      {quote.inspection_notes && (
        <div className="mt-3 pt-3 border-t border-gray-200">
          <p className="text-sm text-gray-700">{quote.inspection_notes}</p>
        </div>
      )}
    </div>
  );
}