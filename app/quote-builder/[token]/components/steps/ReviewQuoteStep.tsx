// app/quote-builder/[token]/components/steps/ReviewQuoteStep.tsx

import React from 'react';
import { CheckCircle, Home, Shield, Calendar, DollarSign } from 'lucide-react';
import { CustomerData, Priority, Package, Color } from '../../types';

interface ReviewQuoteStepProps {
  customerData: CustomerData;
  selectedPriority: Priority;
  selectedPackage: Package;
  selectedColor: Color;
  total: number;
}

export default function ReviewQuoteStep({
  customerData,
  selectedPriority,
  selectedPackage,
  selectedColor,
  total
}: ReviewQuoteStepProps) {

  const handleScheduleInstallation = () => {
    // TODO: Implement scheduling logic
    console.log('Schedule installation clicked');
    alert('Installation scheduling feature coming soon!');
  };

  return (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">Your Custom Roof Quote</h2>
        <p className="text-lg text-gray-600">
          Review your selections and complete your order
        </p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {/* Quote Summary Header */}
        <div className="bg-gray-50 px-8 py-6 border-b border-gray-200">
          <h3 className="text-xl font-bold text-gray-900">Quote Summary</h3>
          <p className="text-sm text-gray-600 mt-1">
            Quote prepared for {customerData.first_name} {customerData.last_name}
          </p>
        </div>

        <div className="p-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Left Column - Selections */}
            <div>
              <h4 className="text-lg font-bold text-gray-900 mb-6 flex items-center">
                <Home className="w-5 h-5 mr-2 text-blue-600" />
                Your Selections
              </h4>
              
              <div className="space-y-4">
                <div className="pb-4 border-b border-gray-200">
                  <div className="text-sm text-gray-500">Priority</div>
                  <div className="font-semibold text-gray-900">{selectedPriority.title}</div>
                </div>
                
                <div className="pb-4 border-b border-gray-200">
                  <div className="text-sm text-gray-500">Roofing System</div>
                  <div className="font-semibold text-gray-900">{selectedPackage.brand} {selectedPackage.line}</div>
                  <div className="text-sm text-gray-600 mt-1">{selectedPackage.description}</div>
                </div>
                
                <div className="pb-4 border-b border-gray-200">
                  <div className="text-sm text-gray-500">Selected Color</div>
                  <div className="flex items-center mt-2">
                    <div
                      className="w-6 h-6 rounded border-2 border-gray-300 mr-3"
                      style={{ backgroundColor: selectedColor.hex }}
                    ></div>
                    <span className="font-semibold text-gray-900">{selectedColor.name}</span>
                  </div>
                </div>
                
                <div className="pb-4 border-b border-gray-200">
                  <div className="text-sm text-gray-500">Warranty Coverage</div>
                  <div className="font-semibold text-gray-900">{selectedPackage.warranty}</div>
                </div>
                
                <div>
                  <div className="text-sm text-gray-500">Property Address</div>
                  <div className="font-semibold text-gray-900">
                    {customerData.street}
                  </div>
                  <div className="text-gray-700">
                    {customerData.city}, {customerData.state} {customerData.zip}
                  </div>
                </div>

                {/* Additional Selections */}
                {customerData.include_garage && (
                  <div className="pt-4 border-t border-gray-200">
                    <div className="flex items-center text-green-700">
                      <CheckCircle className="w-4 h-4 mr-2" />
                      <span className="font-medium">Additional structure (garage) included</span>
                    </div>
                  </div>
                )}
                
                {customerData.replace_skylights && (
                  <div className="pt-2">
                    <div className="flex items-center text-green-700">
                      <CheckCircle className="w-4 h-4 mr-2" />
                      <span className="font-medium">Skylight replacement included</span>
                    </div>
                    <p className="text-xs text-gray-600 ml-6 mt-1">
                      *Final skylight pricing pending pre-installation inspection
                    </p>
                  </div>
                )}
              </div>
            </div>
            
            {/* Right Column - Investment Summary */}
            <div>
              <h4 className="text-lg font-bold text-gray-900 mb-6 flex items-center">
                <DollarSign className="w-5 h-5 mr-2 text-blue-600" />
                Investment Summary
              </h4>
              
              <div className="bg-gray-50 rounded-lg p-6">
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-700">Roofing System</span>
                    <span className="font-medium text-gray-900">${total.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-700">Professional Installation</span>
                    <span className="font-medium text-green-600">Included</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-700">Permits & Disposal</span>
                    <span className="font-medium text-green-600">Included</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-700">Warranty Registration</span>
                    <span className="font-medium text-green-600">Included</span>
                  </div>
                  
                  <div className="border-t pt-4 mt-4">
                    <div className="flex justify-between text-xl font-bold">
                      <span>Total Investment</span>
                      <span className="text-blue-600">${total.toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                {/* What's Included */}
                <div className="mt-6 bg-blue-50 rounded-lg p-4">
                  <h5 className="font-semibold text-blue-900 mb-2 flex items-center">
                    <Shield className="w-4 h-4 mr-2" />
                    What's Included:
                  </h5>
                  <ul className="text-sm text-blue-800 space-y-1">
                    <li>• Complete tear-off of existing roofing</li>
                    <li>• Installation of new roofing system</li>
                    <li>• All materials and labor</li>
                    <li>• Clean-up and debris disposal</li>
                    <li>• Manufacturer warranty registration</li>
                    <li>• Our workmanship guarantee</li>
                  </ul>
                </div>

                {/* CTA Button */}
                <button 
                  onClick={handleScheduleInstallation}
                  className="w-full mt-6 bg-green-600 text-white py-4 px-6 rounded-lg font-semibold hover:bg-green-700 transition-colors flex items-center justify-center"
                >
                  <Calendar className="w-5 h-5 mr-2" />
                  Schedule Installation
                </button>

                {/* Alternative Actions */}
                <div className="mt-4 text-center space-y-2">
                  <button className="text-blue-600 hover:text-blue-700 text-sm font-medium">
                    Download Quote PDF
                  </button>
                  <span className="text-gray-400 mx-2">•</span>
                  <button className="text-blue-600 hover:text-blue-700 text-sm font-medium">
                    Email Quote
                  </button>
                  <span className="text-gray-400 mx-2">•</span>
                  <button className="text-blue-600 hover:text-blue-700 text-sm font-medium">
                    Request Changes
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Additional Information */}
          <div className="mt-8 bg-amber-50 border border-amber-200 rounded-lg p-6">
            <h5 className="font-semibold text-amber-900 mb-2">Next Steps:</h5>
            <ol className="text-sm text-amber-800 space-y-2">
              <li>1. Review your quote and ensure all selections are correct</li>
              <li>2. Click "Schedule Installation" to select your preferred dates</li>
              <li>3. Our team will contact you within 24 hours to confirm</li>
              <li>4. Pre-installation inspection will be scheduled</li>
              <li>5. Installation typically occurs within 2-3 weeks</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
