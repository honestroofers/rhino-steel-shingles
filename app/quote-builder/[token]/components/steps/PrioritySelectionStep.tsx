// app/quote-builder/[token]/components/steps/PrioritySelectionStep.tsx

import React from 'react';
import { DollarSign, Shield, Clock, Wind, Zap, Leaf, CheckCircle, ChevronRight } from 'lucide-react';
import { Priority } from '../../types';

interface PrioritySelectionStepProps {
  selectedPriority: Priority | null;
  onSelectPriority: (priority: Priority) => void;
  onViewAll: () => void;
}

export default function PrioritySelectionStep({
  selectedPriority,
  onSelectPriority,
  onViewAll
}: PrioritySelectionStepProps) {
  
  const priorities: Priority[] = [
    {
      id: 'lowest-price',
      title: 'Lowest Price',
      icon: DollarSign,
      description: 'Budget-friendly options that provide excellent value',
      color: 'green'
    },
    {
      id: 'best-warranty',
      title: 'Best Warranty',
      icon: Shield,
      description: 'Maximum protection with industry-leading warranty coverage',
      color: 'blue'
    },
    {
      id: 'longest-lifespan',
      title: 'Longest Lifespan',
      icon: Clock,
      description: 'Premium materials designed to last 30+ years',
      color: 'purple'
    },
    {
      id: 'wind-resistance',
      title: 'Highest Wind Resistance',
      icon: Wind,
      description: 'Maximum protection against high winds and storms',
      color: 'gray'
    },
    {
      id: 'hail-resistance',
      title: 'Best Hail Resistance',
      icon: Zap,
      description: 'Class 4 impact rating for maximum hail protection',
      color: 'orange'
    },
    {
      id: 'algae-protection',
      title: 'Best Algae Protection',
      icon: Leaf,
      description: 'Advanced protection against algae and discoloration',
      color: 'emerald'
    }
  ];

  const getBgColor = (color: string, isSelected: boolean) => {
    if (!isSelected) return '';
    
    const colorMap: { [key: string]: string } = {
      green: 'border-green-500 bg-green-50',
      blue: 'border-blue-500 bg-blue-50',
      purple: 'border-purple-500 bg-purple-50',
      gray: 'border-gray-500 bg-gray-50',
      orange: 'border-orange-500 bg-orange-50',
      emerald: 'border-emerald-500 bg-emerald-50'
    };
    return colorMap[color] || '';
  };
  
  const getIconBgColor = (color: string) => {
    const colorMap: { [key: string]: string } = {
      green: 'bg-green-600',
      blue: 'bg-blue-600',
      purple: 'bg-purple-600',
      gray: 'bg-gray-600',
      orange: 'bg-orange-600',
      emerald: 'bg-emerald-600'
    };
    return colorMap[color] || 'bg-gray-600';
  };
  
  const getCheckColor = (color: string) => {
    const colorMap: { [key: string]: string } = {
      green: 'text-green-600',
      blue: 'text-blue-600',
      purple: 'text-purple-600',
      gray: 'text-gray-600',
      orange: 'text-orange-600',
      emerald: 'text-emerald-600'
    };
    return colorMap[color] || 'text-gray-600';
  };

  return (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-4">What's Most Important to You?</h2>
      </div>

      {/* View All Packages Option - Moved to top */}
      <div className="text-center">
        <button
          onClick={onViewAll}
          className="inline-flex items-center px-6 py-3 border border-gray-300 rounded-lg text-base font-medium text-gray-700 bg-white hover:bg-gray-50 hover:border-gray-400 transition-colors"
        >
          View All Available Packages
          <ChevronRight className="w-5 h-5 ml-2" />
        </button>
      </div>

      {/* Divider with "or" */}
      <div className="mb-4">
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-300"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-3 bg-white text-gray-500">or</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
        {priorities.map((priority) => {
          const Icon = priority.icon;
          const isSelected = selectedPriority?.id === priority.id;
          
          return (
            <div
              key={priority.id}
              onClick={() => onSelectPriority(priority)}
              className={`p-4 md:p-6 rounded-xl border-2 cursor-pointer transition-all ${
                isSelected
                  ? getBgColor(priority.color, true)
                  : 'border-gray-200 hover:border-gray-300 hover:shadow-md'
              }`}
            >
              {/* Mobile: Horizontal layout | Desktop: Centered layout */}
              <div className="flex items-center md:block md:text-center">
                {/* Icon - Left on mobile, centered on desktop */}
                <div className={`w-12 h-12 md:w-16 md:h-16 flex-shrink-0 mr-4 md:mr-auto md:ml-auto mb-0 md:mb-4 rounded-full ${getIconBgColor(priority.color)} flex items-center justify-center`}>
                  <Icon className="w-6 h-6 md:w-8 md:h-8 text-white" />
                </div>
                
                {/* Text content - Left aligned on mobile, centered on desktop */}
                <div className="flex-1 md:flex-none text-left md:text-center">
                  <h3 className="text-lg md:text-xl font-bold text-gray-900 mb-1 md:mb-2">{priority.title}</h3>
                  <p className="text-gray-600 text-sm">{priority.description}</p>
                  {isSelected && (
                    <div className="mt-2 md:mt-4">
                      <CheckCircle className={`w-5 h-5 md:w-6 md:h-6 ${getCheckColor(priority.color)} md:mx-auto`} />
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}