// app/quote-builder/[token]/components/shared/QuoteHeader.tsx

import React from 'react';
import { CustomerData } from '../../types';

interface QuoteHeaderProps {
  customerData: CustomerData;
  currentStep: number;
}

export default function QuoteHeader({ customerData, currentStep }: QuoteHeaderProps) {
  const progressPercentage = Math.round((currentStep / 4) * 100);

  return (
    <div className="bg-white rounded-lg shadow-md p-4 md:p-6 mb-6">
      <div className="text-center">
        {/* Logo */}
        <div className="mb-4">
          <img 
            src="/logo.webp" 
            alt="Company Logo" 
            className="h-20 mx-auto object-contain"
          />
        </div>
        
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-3">
          Build Your Quote
        </h1>
        <div className="text-base md:text-lg text-gray-700 mb-1 font-medium">
          {customerData.first_name} {customerData.last_name}
        </div>
        <div className="text-sm md:text-base text-gray-500 mb-6">
          {customerData.street}, {customerData.city}, {customerData.state}
        </div>
        
        {/* Progress Bar */}
        <div className="max-w-md mx-auto">
          <div className="flex items-center justify-between mb-2">
            <div className="text-sm text-gray-500">Step {currentStep} of 4</div>
            <div className="text-sm text-gray-500">{progressPercentage}% Complete</div>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${progressPercentage}%` }}
            ></div>
          </div>
        </div>
      </div>
    </div>
  );
}
