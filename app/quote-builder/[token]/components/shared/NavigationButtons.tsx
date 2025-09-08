// app/quote-builder/[token]/components/shared/NavigationButtons.tsx

import React from 'react';
import { ArrowLeft, ChevronRight } from 'lucide-react';

interface NavigationButtonsProps {
  currentStep: number;
  canProceed: boolean;
  onNext: () => void;
  onPrev: () => void;
}

export default function NavigationButtons({
  currentStep,
  canProceed,
  onNext,
  onPrev
}: NavigationButtonsProps) {
  return (
    <div className="flex justify-between items-center mb-4">
      <button
        onClick={onPrev}
        disabled={currentStep === 1}
        className={`flex items-center px-6 py-3 rounded-lg font-semibold transition-colors ${
          currentStep === 1
            ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
            : 'bg-gray-600 text-white hover:bg-gray-700'
        }`}
      >
        <ArrowLeft className="w-5 h-5 mr-2" />
        Back
      </button>

      <button
        onClick={onNext}
        disabled={!canProceed}
        className={`flex items-center px-6 py-3 rounded-lg font-semibold transition-colors ${
          canProceed
            ? 'bg-blue-600 text-white hover:bg-blue-700'
            : 'bg-gray-200 text-gray-400 cursor-not-allowed'
        }`}
      >
        Continue
        <ChevronRight className="w-5 h-5 ml-2" />
      </button>
    </div>
  );
}
