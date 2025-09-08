// app/quote-review/[token]/components/QuoteActions.tsx

import { useState } from 'react';
import { Phone, Mail, MessageSquare, Printer } from 'lucide-react';
import { Quote } from '../types';
import { ContactModal } from './modals/ContactModal';

interface QuoteActionsProps {
  quote: Quote;
  packageData?: any;
  selectedProducts?: any[];
}

export function QuoteActions({ quote, packageData, selectedProducts }: QuoteActionsProps) {
  const [showContactModal, setShowContactModal] = useState(false);

  const handlePrint = () => {
    // Add print-specific class to body
    document.body.classList.add('printing');
    
    // Trigger print
    window.print();
    
    // Remove print-specific class after print dialog
    setTimeout(() => {
      document.body.classList.remove('printing');
    }, 500);
  };

  const handleOpenIntercom = () => {
    // Check if Intercom is available on the window object
    if (typeof window !== 'undefined' && (window as any).Intercom) {
      (window as any).Intercom('show');
    } else {
      // Fallback: try to click the Intercom launcher if it exists
      const intercomLauncher = document.querySelector('.intercom-launcher, #intercom-container iframe, .intercom-lightweight-app');
      if (intercomLauncher instanceof HTMLElement) {
        intercomLauncher.click();
      } else {
        // If Intercom is not available, fall back to the contact modal
        setShowContactModal(true);
      }
    }
  };

  return (
    <>
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6 print:hidden">
        <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-4">Still have questions?</h2>
        
        <div className="space-y-3">
          {/* Contact Options */}
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => window.location.href = 'tel:586-300-2525'}
              className="bg-gray-100 text-gray-700 py-2 px-3 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors flex items-center justify-center"
            >
              <Phone className="w-4 h-4 mr-1.5" />
              Call Us
            </button>
            
            <button
              onClick={handleOpenIntercom}
              className="bg-gray-100 text-gray-700 py-2 px-3 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors flex items-center justify-center"
            >
              <MessageSquare className="w-4 h-4 mr-1.5" />
              Message
            </button>
          </div>

          {/* Print Quote Button - Now outlined instead of filled */}
          <button
            onClick={handlePrint}
            className="w-full border border-gray-300 text-gray-700 py-2.5 px-4 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors flex items-center justify-center"
          >
            <Printer className="w-4 h-4 mr-2" />
            Print Quote
          </button>
        </div>

        {/* Contact Info */}
        <div className="mt-6 pt-6 border-t">
          <h3 className="text-sm font-medium text-gray-900 mb-3">Contact Us</h3>
          <div className="space-y-2 text-sm">
            <a href="tel:586-300-2525" className="flex items-center text-gray-600 hover:text-blue-600 transition-colors">
              <Phone className="w-4 h-4 mr-2 flex-shrink-0" />
              586-300-2525
            </a>
            <a href="mailto:office@honestroofers.com" className="flex items-center text-gray-600 hover:text-blue-600 transition-colors">
              <Mail className="w-4 h-4 mr-2 flex-shrink-0" />
              office@honestroofers.com
            </a>
          </div>
        </div>
      </div>
      
      {showContactModal && (
        <ContactModal 
          quote={quote}
          onClose={() => setShowContactModal(false)}
        />
      )}
    </>
  );
}