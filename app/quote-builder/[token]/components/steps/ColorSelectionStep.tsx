// app/quote-builder/[token]/components/steps/ColorSelectionStep.tsx

import React from 'react';
import { CheckCircle } from 'lucide-react';
import { Package, Color } from '../../types';

interface ColorSelectionStepProps {
  selectedPackage: Package;
  selectedColor: Color | null;
  onSelectColor: (color: Color) => void;
}

export default function ColorSelectionStep({
  selectedPackage,
  selectedColor,
  onSelectColor
}: ColorSelectionStepProps) {
  
  // Sample colors - in a real app, these would come from the package or API
  const getColorOptions = (packageId: string): Color[] => {
    return [
      { name: 'Charcoal', hex: '#36454F' },
      { name: 'Weathered Wood', hex: '#8B7355' },
      { name: 'Mission Brown', hex: '#654321' },
      { name: 'Pewter Gray', hex: '#A8A8A8' },
      { name: 'Hunter Green', hex: '#355E3B' },
      { name: 'Slate', hex: '#708090' },
      { name: 'Colonial Red', hex: '#8B0000' },
      { name: 'Desert Tan', hex: '#C19A6B' },
      { name: 'Onyx Black', hex: '#353839' },
      { name: 'Ocean Blue', hex: '#006994' },
      { name: 'Antique Silver', hex: '#A8A8A8' },
      { name: 'Terracotta', hex: '#C65D00' }
    ];
  };

  const colors = getColorOptions(selectedPackage.id);

  return (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">Choose Your Color</h2>
        <p className="text-lg text-gray-600">
          Select the perfect color for your {selectedPackage.brand} {selectedPackage.line} roof
        </p>
        <p className="text-sm text-gray-500 mt-2">
          Colors shown are representative. Actual shingle colors may vary slightly.
        </p>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
        <div className="flex items-start">
          <svg className="w-5 h-5 text-blue-600 mr-2 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
          </svg>
          <div className="text-sm text-blue-800">
            <p className="font-medium mb-1">Color Selection Tips:</p>
            <ul className="space-y-1">
              <li>• Consider your home's siding and trim colors</li>
              <li>• Lighter colors can help reflect heat in warmer climates</li>
              <li>• Darker colors may show less dirt and debris</li>
              <li>• Check HOA guidelines if applicable</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
        {colors.map((color) => {
          const isSelected = selectedColor?.name === color.name;
          
          return (
            <div
              key={color.name}
              onClick={() => onSelectColor(color)}
              className={`group cursor-pointer transition-all transform hover:scale-105 ${
                isSelected ? 'scale-105' : ''
              }`}
            >
              <div className={`p-4 rounded-lg border-2 ${
                isSelected
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300 bg-white'
              }`}>
                <div className="text-center">
                  <div className="relative mb-3">
                    <div
                      className="w-20 h-20 mx-auto rounded-lg shadow-md border-2 border-gray-300 transition-all group-hover:shadow-lg"
                      style={{ backgroundColor: color.hex }}
                    ></div>
                    {isSelected && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="bg-white rounded-full p-1">
                          <CheckCircle className="w-6 h-6 text-blue-600" />
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="text-sm font-medium text-gray-900">{color.name}</div>
                  <div className="text-xs text-gray-500 mt-1">{color.hex}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Popular Colors Section */}
      <div className="mt-8 bg-gray-50 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Most Popular Colors</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="flex items-center">
            <div className="w-8 h-8 rounded border border-gray-300 mr-3" style={{ backgroundColor: '#36454F' }}></div>
            <div>
              <div className="font-medium">Charcoal</div>
              <div className="text-gray-500">Classic & versatile</div>
            </div>
          </div>
          <div className="flex items-center">
            <div className="w-8 h-8 rounded border border-gray-300 mr-3" style={{ backgroundColor: '#8B7355' }}></div>
            <div>
              <div className="font-medium">Weathered Wood</div>
              <div className="text-gray-500">Natural & warm</div>
            </div>
          </div>
          <div className="flex items-center">
            <div className="w-8 h-8 rounded border border-gray-300 mr-3" style={{ backgroundColor: '#A8A8A8' }}></div>
            <div>
              <div className="font-medium">Pewter Gray</div>
              <div className="text-gray-500">Modern & neutral</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
