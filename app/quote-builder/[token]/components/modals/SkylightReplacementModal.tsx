// app/quote-builder/[token]/components/modals/SkylightReplacementModal.tsx

import React from 'react';
import { X } from 'lucide-react';

interface SkylightReplacementModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (replaceSkylights: boolean) => void;
}

export default function SkylightReplacementModal({ 
  isOpen, 
  onClose, 
  onConfirm 
}: SkylightReplacementModalProps) {
  if (!isOpen) return null;

  const handleChoice = (replaceSkylights: boolean) => {
    onConfirm(replaceSkylights);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-lg w-full">
        <div className="border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">
              Skylights Detected on Your Roof
            </h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-500 transition-colors"
              aria-label="Close modal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="px-6 py-4">
          <div className="mb-4">
            <div className="flex items-center justify-center mb-4">
              <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center">
                <svg className="w-8 h-8 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              </div>
            </div>
            
            <p className="text-gray-700 text-center mb-4 font-semibold">
              We noticed skylights on your roof. Would you like to include skylight replacement in your roofing project?
            </p>
            
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-4">
              <div className="flex items-start">
                <svg className="w-5 h-5 text-amber-600 mr-2 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
                <div className="text-sm">
                  <p className="font-semibold text-amber-800 mb-1">
                    Why Replace Skylights During Roofing?
                  </p>
                  <ul className="text-amber-700 space-y-1">
                    <li>• Skylights have similar lifespans to roofing materials</li>
                    <li>• Manufacturers won't protect you from skylight-related leaks unless they were replaced with the roof</li>
                    <li>• Prevents future leaks and water damage</li>
                    <li>• More cost-effective than replacing separately</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-blue-50 rounded-lg p-4">
            <p className="text-sm text-blue-800 text-center">
              <span className="font-medium">Note:</span> Skylight costs are estimated until the pre-installation inspection. We'll measure the exact skylight opening size to select the correct Velux model.
            </p>
          </div>
        </div>

        <div className="border-t border-gray-200 px-6 py-4 bg-gray-50 rounded-b-lg">
          <div className="flex gap-3">
            <button
              onClick={() => handleChoice(false)}
              className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 transition-colors font-medium"
            >
              No, Keep Existing Skylights
            </button>
            <button
              onClick={() => handleChoice(true)}
              className="flex-1 px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors font-medium"
            >
              Yes, Replace Skylights
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
