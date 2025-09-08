// app/quote-builder/[token]/components/shared/StatusBanners.tsx

import React from 'react';
import { Info } from 'lucide-react';
import { CustomerData } from '../../types';

interface StatusBannersProps {
  customerData: CustomerData;
  onChangeGarage: () => void;
  onChangeSkylight: () => void;
}

export default function StatusBanners({ 
  customerData, 
  onChangeGarage, 
  onChangeSkylight 
}: StatusBannersProps) {
  
  const hasGarageMeasurements = customerData?.garage_measurements && 
    Object.keys(customerData.garage_measurements).length > 0 &&
    Object.values(customerData.garage_measurements).some(value => 
      value && value !== '' && value !== '0'
    );

  const hasSkylights = (
    (customerData?.measurements?.skylights && parseInt(customerData.measurements.skylights) > 0) || 
    (customerData?.garage_measurements?.skylights && parseInt(customerData.garage_measurements.skylights) > 0)
  );

  return (
    <>
      {/* Garage Inclusion Status */}
      {hasGarageMeasurements && customerData.include_garage !== null && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <Info className="w-5 h-5 text-blue-600 mr-2" />
              <p className="text-sm text-blue-800">
                <span className="font-medium">Additional Structures:</span>{' '}
                {customerData.include_garage ? 'Included in your quote' : 'Not included in your quote'}
              </p>
            </div>
            <button 
              onClick={onChangeGarage}
              className="text-blue-600 hover:text-blue-700 text-sm font-medium underline"
            >
              Change
            </button>
          </div>
        </div>
      )}

      {/* Skylight Replacement Status */}
      {hasSkylights && customerData.replace_skylights !== null && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <Info className="w-5 h-5 text-amber-600 mr-2" />
              <p className="text-sm text-amber-800">
                <span className="font-medium">Skylight Replacement:</span>{' '}
                {customerData.replace_skylights 
                  ? 'Included in your quote (estimate pending inspection)' 
                  : 'Not included - keeping existing skylights'}
              </p>
            </div>
            <button 
              onClick={onChangeSkylight}
              className="text-amber-600 hover:text-amber-700 text-sm font-medium underline"
            >
              Change
            </button>
          </div>
        </div>
      )}
    </>
  );
}
