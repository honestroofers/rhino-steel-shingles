// app/quote-builder/[token]/components/measurements/MeasurementPill.tsx

import React from 'react';
import { Info } from 'lucide-react';

interface MeasurementPillProps {
  label: string;
  value: string;
  measurementType: string;
  isHighlighted?: boolean;
  onShowInfo: (type: string) => void;
}

export default function MeasurementPill({ 
  label, 
  value, 
  measurementType, 
  isHighlighted = false,
  onShowInfo
}: MeasurementPillProps) {
  return (
    <div className={`px-3 py-1.5 rounded-full text-sm flex items-center gap-2 ${
      isHighlighted 
        ? 'bg-red-100 text-red-800' 
        : 'bg-gray-200 text-gray-800'
    }`}>
      <span>{value} {label}</span>
      <button
        onClick={() => onShowInfo(measurementType)}
        className={`transition-colors ${
          isHighlighted 
            ? 'text-red-500 hover:text-red-700' 
            : 'text-gray-500 hover:text-gray-700'
        }`}
      >
        <Info className="w-3 h-3" />
      </button>
    </div>
  );
}
