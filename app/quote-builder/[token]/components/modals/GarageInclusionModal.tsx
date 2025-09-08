// app/quote-builder/[token]/components/modals/GarageInclusionModal.tsx

import React from 'react';
import { X } from 'lucide-react';

interface GarageInclusionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (includeGarage: boolean) => void;
}

export default function GarageInclusionModal({ 
  isOpen, 
  onClose, 
  onConfirm 
}: GarageInclusionModalProps) {
  if (!isOpen) return null;

  const handleChoice = (includeGarage: boolean) => {
    onConfirm(includeGarage);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
        <div className="border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">
              Additional Structure Detected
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
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
                <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
              </div>
            </div>
            
            <p className="text-gray-700 text-center mb-2 font-semibold">
              We've identified that your property includes an additional structure (garage/detached building).
            </p>
            
            <p className="text-gray-900 text-center text-lg font-medium bg-blue-50 py-2 px-4 rounded-lg">
              Would you like to include this structure in your roofing quote?
            </p>
          </div>

          <div className="bg-gray-50 rounded-lg p-4 mb-4">
            <p className="text-sm text-gray-600 text-center">
              <span className="font-medium">Note:</span> Including additional structures will provide a more comprehensive quote but may increase the total cost.
            </p>
          </div>
        </div>

        <div className="border-t border-gray-200 px-6 py-4 bg-gray-50 rounded-b-lg">
          <div className="flex gap-3">
            <button
              onClick={() => handleChoice(false)}
              className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 transition-colors font-medium"
            >
              Main House Only
            </button>
            <button
              onClick={() => handleChoice(true)}
              className="flex-1 px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors font-medium"
            >
              Include All Structures
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
