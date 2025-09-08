// app/components/UniversalHeader.tsx
'use client';

import React from 'react';
import { CheckCircle2, Phone } from 'lucide-react';

interface HeaderProps {
  currentStep?: 'quote-method' | 'package-selection' | 'package-overview' | 'color-selection' | 'quote-review';
  customerName: string;
  customerAddress: string;
  logoUrl?: string;
  token?: string;
  onStepClick?: (step: number) => void;
  hideProgress?: boolean;
}

const UniversalHeader: React.FC<HeaderProps> = ({ 
  currentStep = 'quote-method', 
  customerName, 
  customerAddress,
  logoUrl = '/logo.webp',
  token,
  onStepClick,
  hideProgress = false
}) => {
  const steps = [
    { id: 'quote-method', label: 'Get Started', route: 'quote-method' },
    { id: 'package-selection', label: 'Select Package', route: 'package-selection' },
    { id: 'package-overview', label: 'Package Details', route: 'package-overview' },
    { id: 'color-selection', label: 'Choose Colors', route: 'color-selection' },
    { id: 'quote-review', label: 'Review Quote', route: 'quote-review' }
  ];

  const currentStepIndex = steps.findIndex(step => step.id === currentStep);

  // Function to open Intercom chat
  const openChat = () => {
    if (typeof window !== 'undefined' && window.Intercom) {
      window.Intercom('show');
    }
  };

  // Scroll to top when component mounts or currentStep changes
  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, [currentStep]);

  // Debug logging
  if (typeof window !== 'undefined') {
    console.log('Current step prop:', currentStep);
    console.log('Current step index:', currentStepIndex);
    console.log('Steps:', steps.map(s => s.id));
  }

  return (
    <>
      {/* Main Header - Not sticky */}
      <header className="bg-white border-b border-gray-200 py-[10px]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
          {/* Mobile Layout */}
          <div className="sm:hidden">
            <div className="flex items-center justify-between mb-3">
              <img 
                src={logoUrl} 
                alt="Honest Roofers" 
                className="h-16 w-auto"
              />
              <div className="flex gap-2">
                <a href="tel:586-300-2525" className="bg-transparent border border-[#1a2957] text-[#1a2957] p-2 rounded-sm">
                  <Phone className="h-5 w-5" />
                </a>
                <button 
                  onClick={openChat}
                  className="bg-[#00b4d8] text-white px-4 py-2 rounded-sm text-base font-medium"
                >
                  Help
                </button>
              </div>
            </div>
            <div className="text-center">
              <div className="text-sm font-medium text-gray-900">{customerName}</div>
              <div className="text-xs text-gray-500">{customerAddress}</div>
            </div>
          </div>

          {/* Desktop Layout */}
          <div className="hidden sm:flex items-center justify-between">
            {/* Logo */}
            <div className="flex-shrink-0">
              <img 
                src={logoUrl} 
                alt="Honest Roofers" 
                className="h-[73px] w-auto"
              />
            </div>

            {/* Customer Info - Centered */}
            <div className="text-center absolute left-1/2 transform -translate-x-1/2">
              <div className="text-base font-medium text-gray-900">{customerName}</div>
              <div className="text-sm text-gray-500">{customerAddress}</div>
            </div>

            {/* Buttons */}
            <div className="flex items-center gap-4">
              <a href="tel:586-300-2525" className="bg-transparent border border-[#1a2957] text-[#1a2957] px-6 py-2.5 rounded-sm hover:bg-gray-50 transition-colors font-medium">
                586-300-2525
              </a>
              <button 
                onClick={openChat}
                className="bg-[#00b4d8] text-white px-6 py-2.5 rounded-sm hover:bg-[#0096b8] transition-colors font-medium"
              >
                Help
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Progress Bar Section - Sticky */}
      {!hideProgress && (
        <div className="sticky top-0 z-50 bg-gray-50 border-t border-gray-200 border-b-2 border-b-gray-200">
          <div className="max-w-[1080px] mx-auto px-4 sm:px-6 lg:px-8 py-3">
            {/* Mobile Progress */}
            <div className="sm:hidden">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-gray-500">
                  Step {currentStepIndex + 1} of {steps.length}
                </span>
                <span className="text-xs font-medium text-gray-900">
                  {steps[currentStepIndex]?.label}
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${((currentStepIndex + 1) / steps.length) * 100}%` }}
                />
              </div>
            </div>

            {/* Desktop Progress */}
            <div className="hidden sm:block">
              <nav aria-label="Progress">
                <ol className="flex items-center">
                  {steps.map((step, index) => {
                    const isCompleted = index < currentStepIndex;
                    const isCurrent = index === currentStepIndex;
                    const isLast = index === steps.length - 1;

                    return (
                      <li key={step.id} className={`relative ${!isLast ? 'pr-8 sm:pr-20' : ''} flex-1`}>
                        <button
                          className="flex items-center w-full text-left focus:outline-none"
                          onClick={() => {
                            // Handle navigation based on step
                            if ((isCompleted || isCurrent) && onStepClick) {
                              onStepClick(index + 1);
                            }
                          }}
                          disabled={!isCompleted && !isCurrent}
                        >
                          {/* Step Circle and Label in single row */}
                          <div className={`flex items-center space-x-3 ${(isCompleted || isCurrent) ? 'cursor-pointer hover:opacity-80' : 'cursor-default'}`}>
                            <div className={`
                              relative flex items-center justify-center w-8 h-8 rounded-full flex-shrink-0
                              ${isCompleted ? 'bg-blue-600' : isCurrent ? 'bg-blue-600 ring-4 ring-blue-200' : 'bg-gray-300'}
                            `}>
                              {isCompleted ? (
                                <CheckCircle2 className="w-5 h-5 text-white" />
                              ) : (
                                <span className={`text-xs font-medium ${isCurrent ? 'text-white' : 'text-gray-600'}`}>
                                  {index + 1}
                                </span>
                              )}
                            </div>

                            {/* Step Label */}
                            <span className={`
                              text-xs font-medium whitespace-nowrap
                              ${isCurrent ? 'text-blue-600 font-bold' : isCompleted ? 'text-gray-900' : 'text-gray-500'}
                              ${index > 2 ? 'hidden lg:block' : ''}
                            `}>
                              {step.label}
                            </span>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </nav>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default UniversalHeader;