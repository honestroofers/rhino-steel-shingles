// app/quote-review/[token]/components/shared/StatusBanner.tsx

import { AlertCircle, CheckCircle } from 'lucide-react';
import { Quote } from '../../types';

interface StatusBannerProps {
  quote: Quote;
}

export function StatusBanner({ quote }: StatusBannerProps) {
  if (quote.has_measurement_issue && !quote.measurement_issue_resolved_at) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <div className="flex items-start">
          <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5 mr-3 flex-shrink-0" />
          <div>
            <h3 className="font-medium text-yellow-800">Measurement Issue Reported</h3>
            <p className="text-sm text-yellow-700 mt-1">
              {quote.measurement_issue_description}
            </p>
            <p className="text-sm text-yellow-600 mt-2">
              Our team is reviewing this issue and will contact you soon.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (quote.measurement_issue_resolved_at && quote.measurement_issue_admin_response) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
        <div className="flex items-start">
          <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 mr-3 flex-shrink-0" />
          <div>
            <h3 className="font-medium text-green-800">Issue Resolved</h3>
            <p className="text-sm text-green-700 mt-1">
              {quote.measurement_issue_admin_response}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return null;
}