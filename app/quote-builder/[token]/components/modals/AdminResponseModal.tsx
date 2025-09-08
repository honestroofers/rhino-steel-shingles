// app/quote-builder/[token]/components/modals/AdminResponseModal.tsx

import React from 'react';
import { X } from 'lucide-react';
import { CustomerData } from '../../types';

interface AdminResponseModalProps {
  customerData: CustomerData;
  onClose: () => void;
}

export default function AdminResponseModal({ customerData, onClose }: AdminResponseModalProps) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-900">Measurement Update</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="mb-4">
          <div className="text-sm text-gray-600 mb-3">
            <strong>Your original report:</strong>
          </div>
          <div className="bg-gray-50 p-3 rounded-lg text-sm text-gray-700 mb-4">
            "{customerData.measurement_issue_description}"
          </div>
          
          <div className="text-sm text-gray-600 mb-3">
            <strong>Our response:</strong>
          </div>
          <div className="bg-blue-50 p-3 rounded-lg text-sm text-gray-800 border-l-4 border-blue-400">
            {customerData.measurement_issue_admin_response}
          </div>
        </div>
        
        <div className="flex justify-center">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
