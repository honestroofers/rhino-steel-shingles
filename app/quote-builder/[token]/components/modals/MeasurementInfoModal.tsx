// app/quote-builder/[token]/components/modals/MeasurementInfoModal.tsx

import React from 'react';
import { X } from 'lucide-react';
import { measurementInfo } from '../utils/measurements';

interface MeasurementInfoModalProps {
  measurementType: string;
  onClose: () => void;
}

export default function MeasurementInfoModal({ measurementType, onClose }: MeasurementInfoModalProps) {
  const info = measurementInfo[measurementType as keyof typeof measurementInfo];
  
  if (!info) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-900">{info.title}</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-gray-600 leading-relaxed">{info.description}</p>
        <button
          onClick={onClose}
          className="mt-4 w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
        >
          Got it
        </button>
      </div>
    </div>
  );
}
