// app/package-overview/[token]/[packageId]/components/WhatsIncludedWide.tsx

import { CheckCircle } from 'lucide-react';

interface Quote {
  replace_skylights?: boolean;
}

interface WhatsIncludedWideProps {
  quote: Quote;
  packageBrand?: string; // Add this prop to receive package brand
}

export function WhatsIncludedWide({ quote, packageBrand }: WhatsIncludedWideProps) {
  // Determine Ice & Water Shield coverage based on package brand
  const iceWaterShieldCoverage = packageBrand === 'Honest Basics' ? '3 Ft' : '6 Ft';
  
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
      <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-4 flex items-center">
        <CheckCircle className="w-5 h-5 mr-2 text-green-600" />
        What's Included
      </h2>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-2">
        <div className="flex items-start">
          <span className="text-green-500 mr-2 text-base">✔</span>
          <span className="text-base text-gray-700">All Materials in Selected Package</span>
        </div>
        <div className="flex items-start">
          <span className="text-green-500 mr-2 text-base">✔</span>
          <span className="text-base text-gray-700">{iceWaterShieldCoverage} Ice & Water Shield</span>
        </div>
        <div className="flex items-start">
          <span className="text-green-500 mr-2 text-base">✔</span>
          <span className="text-base text-gray-700">Full Tear-Off & Replacement</span>
        </div>
        <div className="flex items-start">
          <span className="text-green-500 mr-2 text-base">✔</span>
          <span className="text-base text-gray-700">Disposal & Dumpster</span>
        </div>
        <div className="flex items-start">
          <span className="text-green-500 mr-2 text-base">✔</span>
          <span className="text-base text-gray-700">Permit & Filing</span>
        </div>
        <div className="flex items-start">
          <span className="text-green-500 mr-2 text-base">✔</span>
          <span className="text-base text-gray-700">All Replacement Labor</span>
        </div>
        {quote.replace_skylights && (
          <div className="flex items-start">
            <span className="text-green-500 mr-2 text-base">✔</span>
            <span className="text-base text-gray-700">Skylight Replacement</span>
          </div>
        )}
        <div className="flex items-start">
          <span className="text-green-500 mr-2 text-base">✔</span>
          <span className="text-base text-gray-700">5 Year Workmanship Warranty</span>
        </div>
        <div className="flex items-start">
          <span className="text-green-500 mr-2 text-base">✔</span>
          <span className="text-base text-gray-700">Manufacturer Warranty</span>
        </div>
        <div className="flex items-start">
          <span className="text-green-500 mr-2 text-base">✔</span>
          <span className="text-base text-gray-700">Pre-Installation Inspection</span>
        </div>
        <div className="flex items-start">
          <span className="text-green-500 mr-2 text-base">✔</span>
          <span className="text-base text-gray-700">One-Day Installation</span>
        </div>
        <div className="flex items-start">
          <span className="text-green-500 mr-2 text-base">✔</span>
          <span className="text-base text-gray-700">On-Site Project Manager</span>
        </div>
        <div className="flex items-start">
          <span className="text-green-500 mr-2 text-base">✔</span>
          <span className="text-base text-gray-700">Final Quality Inspection</span>
        </div>
      </div>
    </div>
  );
}