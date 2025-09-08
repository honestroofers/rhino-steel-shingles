// app/quote-review/[token]/components/CustomerInfoSection.tsx

import { User, MapPin, Phone, Mail } from 'lucide-react';
import { Quote } from '../types';

interface CustomerInfoSectionProps {
  quote: Quote;
}

export function CustomerInfoSection({ quote }: CustomerInfoSectionProps) {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
        <User className="w-5 h-5 mr-2" />
        Customer Information
      </h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <p className="text-sm text-gray-500">Name</p>
          <p className="font-medium">{quote.first_name} {quote.last_name}</p>
        </div>
        
        <div>
          <p className="text-sm text-gray-500">Email</p>
          <p className="font-medium flex items-center">
            <Mail className="w-4 h-4 mr-1 text-gray-400" />
            {quote.email}
          </p>
        </div>
        
        <div>
          <p className="text-sm text-gray-500">Phone</p>
          <p className="font-medium flex items-center">
            <Phone className="w-4 h-4 mr-1 text-gray-400" />
            {quote.phone}
          </p>
        </div>
        
        <div>
          <p className="text-sm text-gray-500">Address</p>
          <p className="font-medium flex items-center">
            <MapPin className="w-4 h-4 mr-1 text-gray-400" />
            {quote.street}, {quote.city}, {quote.state} {quote.zip}
          </p>
        </div>
      </div>
      
      <div className="mt-4 pt-4 border-t">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-gray-500">Roof Type</p>
            <p className="font-medium">{quote.roof_type}</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Project Urgency</p>
            <p className="font-medium">{quote.urgency}</p>
          </div>
        </div>
        
        {quote.current_issues && (
          <div className="mt-4">
            <p className="text-sm text-gray-500">Current Issues</p>
            <p className="text-sm mt-1">{quote.current_issues}</p>
          </div>
        )}
      </div>
    </div>
  );
}