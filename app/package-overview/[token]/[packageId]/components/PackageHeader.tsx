// app/package-overview/[token]/[packageId]/components/PackageHeader.tsx
import { Printer } from 'lucide-react';

interface PackageHeaderProps {
  brand: string;
  line: string;
  onPrint: () => void;
  onSelectPackage: () => void;
  hideSelectButtonOnMobile?: boolean;
}

export function PackageHeader({ 
  brand, 
  line, 
  onPrint, 
  onSelectPackage,
  hideSelectButtonOnMobile = false 
}: PackageHeaderProps) {
  return (
    <div className="bg-white rounded-lg shadow-md p-4 sm:p-6 mb-6 print:shadow-none print:border print:border-gray-300 print:p-4">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1 sm:mb-2 print:print-title">{brand}</h1>
          <h2 className="text-lg sm:text-xl text-gray-600 print:print-subtitle">{line}</h2>
        </div>
        {/* Desktop: Show both print icon and select button */}
        <div className="hidden sm:flex items-center gap-2">
          <button
            onClick={onPrint}
            className="p-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors no-print"
            title="Print Package Details"
          >
            <Printer className="w-5 h-5" />
          </button>
          <button
            onClick={onSelectPackage}
            className="px-6 py-2.5 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap no-print text-base"
          >
            Continue to Color Selection
          </button>
        </div>
        {/* Mobile: Hide select button if prop is set (print icon moved to top nav bar) */}
        {!hideSelectButtonOnMobile && (
          <div className="flex sm:hidden items-center gap-2">
            <button
              onClick={onSelectPackage}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap text-sm"
            >
              Select Package
            </button>
          </div>
        )}
      </div>
    </div>
  );
}