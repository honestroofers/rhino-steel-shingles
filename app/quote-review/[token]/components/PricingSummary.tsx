// app/quote-review/[token]/components/PricingSummary.tsx

import { useState, useEffect } from 'react';
import { DollarSign, Info, CheckCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { PackageWithRelations, Quote } from '../types';
import { ScheduleModal } from './modals/ScheduleModal';

interface PricingSummaryProps {
  package: PackageWithRelations;
  totalSquares: number;
  quote: Quote;
  hideInspectionSection?: boolean;
  hideScheduleButtonOnMobile?: boolean;
  onScheduleClick?: () => void;
  onTotalCalculated?: (total: number) => void;
}

interface DynamicCosts {
  materialCost: number;
  materialTax: number;
  laborCost: number;
  dumpsterCost: number;
  permitCost: number;
  deliveryCost: number;
  projectFeeCost: number;
  loading: boolean;
  error?: string;
  salesTaxInfo?: {
    state: string;
    rate: number;
    rate_percent: string;
  };
}

export function PricingSummary({ 
  package: pkg, 
  totalSquares, 
  quote, 
  hideInspectionSection = false,
  hideScheduleButtonOnMobile = false,
  onScheduleClick,
  onTotalCalculated
}: PricingSummaryProps) {
  const [showInfo, setShowInfo] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [dynamicCosts, setDynamicCosts] = useState<DynamicCosts>({
    materialCost: 0,
    materialTax: 0,
    laborCost: 0,
    dumpsterCost: 695,
    permitCost: 350,
    deliveryCost: 100,
    projectFeeCost: 2500,
    loading: true
  });
  const [storedTotal, setStoredTotal] = useState(0);

  const handleScheduleClick = () => {
    if (onScheduleClick) {
      onScheduleClick();
    } else {
      setShowScheduleModal(true);
    }
  };
  
  useEffect(() => {
    const fetchStoredCalculation = async () => {
      try {
        console.log('Fetching stored calculation from quote_calculations table...');
        
        const response = await fetch('/api/get-package-calculations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: quote.token })
        });

        if (!response.ok) {
          throw new Error('Failed to fetch stored calculation');
        }

        const data = await response.json();
        const packageData = data.calculations[pkg.id];
        console.log(`Package ${pkg.id} stored data:`, packageData);
        
        if (packageData) {
          // Use all stored values directly from the database
          const materialCost = parseFloat(packageData.material_cost) || 0;
          const materialTax = parseFloat(packageData.material_tax) || 0;
          const laborCost = parseFloat(packageData.labor_cost) || 0;
          const managementFee = parseFloat(packageData.management_fee) || 2500;
          const dumpster = parseFloat(packageData.dumpster) || 695;
          const permit = parseFloat(packageData.permit) || 350;
          const delivery = parseFloat(packageData.delivery) || 100;
          const totalCost = parseFloat(packageData.total_cost) || 0;
          
          setDynamicCosts({
            materialCost: materialCost,
            materialTax: materialTax,
            laborCost: laborCost,
            dumpsterCost: dumpster,
            permitCost: permit,
            deliveryCost: delivery,
            projectFeeCost: managementFee,
            loading: false,
            salesTaxInfo: materialTax > 0 ? {
              state: 'MI',
              rate: materialTax / materialCost,
              rate_percent: ((materialTax / materialCost) * 100).toFixed(3)
            } : undefined
          });

          // Use the stored total_cost directly
          setStoredTotal(totalCost);
          
          // Pass stored total to parent component
          if (onTotalCalculated) {
            onTotalCalculated(totalCost);
          }
          
          console.log(`Using stored total: $${totalCost}`);
        } else {
          console.warn(`Package ${pkg.id} not found in stored calculations`);
          setDynamicCosts(prev => ({
            ...prev,
            loading: false,
            error: 'Stored calculation not found'
          }));
          
          if (onTotalCalculated) {
            onTotalCalculated(0);
          }
        }

      } catch (error) {
        console.error('Error fetching stored calculation:', error);
        setDynamicCosts(prev => ({
          ...prev,
          loading: false,
          error: 'Failed to load stored calculation'
        }));
        
        // Fallback to package price
        if (onTotalCalculated) {
          onTotalCalculated(pkg.price || 0);
        }
      }
    };

    if (quote.token && pkg.id) {
      fetchStoredCalculation();
    }
  }, [quote.token, pkg.id, onTotalCalculated]);
  
  // Calculate skylights for display (if needed)
  const roofSkylights = Number(quote.measurements?.skylights) || 0;
  const garageSkylights = quote.include_garage ? (Number(quote.garage_measurements?.skylights) || 0) : 0;
  const skylightCount = roofSkylights + garageSkylights;
  const skylightCost = quote.replace_skylights ? skylightCount * 750 : 0;

  // Use stored total instead of calculating
  const finalTotal = storedTotal;
  const materialWithTax = dynamicCosts.materialCost + dynamicCosts.materialTax;

  return (
    <>
      <div className="bg-white rounded-lg shadow-md p-4 sm:p-6 mb-6 print:shadow-none print:border print:border-gray-300 print:p-4">
        {/* Header Section */}
        <div className="flex items-center justify-between mb-4 pb-4 border-b border-gray-200">
          <div>
            <h3 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center">
              Complete System Estimate
              {dynamicCosts.loading && (
                <span className="text-sm font-normal text-gray-500 ml-2">(Loading...)</span>
              )}
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              Based on your {(totalSquares * 100).toFixed(0)} sq. ft. roof
            </p>
          </div>
          <div className="text-right">
            <div className="text-2xl sm:text-3xl font-bold text-blue-600">
              {dynamicCosts.loading ? (
                <span className="inline-block animate-pulse">...</span>
              ) : (
                `$${finalTotal.toLocaleString()}`
              )}
            </div>
            {!dynamicCosts.loading && (
              <>
                <div className="text-sm text-gray-600 mt-1">
                  <span className="font-medium">
                    ${(() => {
                      // Calculate monthly payment: M = P * [r(1+r)^n] / [(1+r)^n - 1]
                      const principal = finalTotal;
                      const monthlyRate = 0.0899 / 12; // 8.99% APR / 12 months
                      const numPayments = 120; // 10 years
                      
                      const monthlyPayment = principal * 
                        (monthlyRate * Math.pow(1 + monthlyRate, numPayments)) / 
                        (Math.pow(1 + monthlyRate, numPayments) - 1);
                      
                      return monthlyPayment.toFixed(0);
                    })()}
                  </span>/mo
                </div>
                <div className="text-xs text-gray-500">
                  120 months @ 8.99% APR
                </div>
              </>
            )}
          </div>
        </div>

        {/* Cost Breakdown Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2 sm:gap-x-20 sm:gap-y-2 text-base relative mb-4">
          {/* Vertical divider - only on desktop */}
          <div className="hidden sm:block absolute left-1/2 top-0 bottom-0 w-px bg-gray-200 -translate-x-1/2"></div>
          
          <div className="flex justify-between items-center py-1.5 sm:py-0">
            <span className="text-gray-600">
              Materials
              {dynamicCosts.salesTaxInfo && (
                <span className="text-xs text-gray-500 ml-1">
                  (incl. {dynamicCosts.salesTaxInfo.state} tax)
                </span>
              )}
            </span>
            <span className="font-semibold text-gray-900">
              {dynamicCosts.loading ? (
                <span className="inline-block animate-pulse">...</span>
              ) : (
                `$${materialWithTax.toLocaleString()}`
              )}
            </span>
          </div>

          <div className="flex justify-between items-center py-1.5 sm:py-0">
            <span className="text-gray-600">Install Labor</span>
            <span className="font-semibold text-gray-900">
              {dynamicCosts.loading ? (
                <span className="inline-block animate-pulse">...</span>
              ) : (
                `$${dynamicCosts.laborCost.toLocaleString()}`
              )}
            </span>
          </div>

          <div className="flex justify-between items-center py-1.5 sm:py-0">
            <span className="text-gray-600">Dump Trailer</span>
            <span className="font-semibold text-gray-900">
              ${dynamicCosts.dumpsterCost.toLocaleString()}
            </span>
          </div>

          <div className="flex justify-between items-center py-1.5 sm:py-0">
            <span className="text-gray-600">Building Permit</span>
            <span className="font-semibold text-gray-900">
              ${dynamicCosts.permitCost.toLocaleString()}
            </span>
          </div>

          <div className="flex justify-between items-center py-1.5 sm:py-0">
            <span className="text-gray-600">Rooftop Delivery</span>
            <span className="font-semibold text-gray-900">
              ${dynamicCosts.deliveryCost.toLocaleString()}
            </span>
          </div>

          <div className="flex justify-between items-center py-1.5 sm:py-0">
            <span className="text-gray-600">Flat Project Fee</span>
            <span className="font-semibold text-gray-900">
              ${dynamicCosts.projectFeeCost.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Skylights - separate section with divider */}
        {quote.replace_skylights && skylightCount > 0 && (
          <div className="border-t border-gray-200 pt-4 mb-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">
                Skylights ({skylightCount} × $750 estimated)
              </span>
              <span className="font-semibold text-gray-900">
                ${skylightCost.toLocaleString()}
              </span>
            </div>
          </div>
        )}

        {/* Error message if using estimates */}
        {dynamicCosts.error && (
          <div className="mb-4 text-xs text-gray-500 text-center">
            {dynamicCosts.error}
          </div>
        )}

        {/* Conditionally render the Schedule Pre-Install Inspection section */}
        {!hideInspectionSection && (
          <>
            {/* Desktop: Collapsible button and info */}
            <div className="hidden sm:block">
              {/* Schedule Pre-Install Inspection Button */}
              <div className="mt-6">
                <button
                  onClick={handleScheduleClick}
                  className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center justify-center text-base"
                >
                  <CheckCircle className="w-5 h-5 mr-2" />
                  Schedule Pre-Install Inspection
                </button>
                <button
                  onClick={() => setShowInfo(!showInfo)}
                  className="mt-2 text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center justify-center w-full"
                >
                  {showInfo ? <ChevronUp className="w-4 h-4 mr-1" /> : <ChevronDown className="w-4 h-4 mr-1" />}
                  {showInfo ? 'Hide details' : "What's this?"}
                </button>
              </div>

              {/* Expandable Info Section for Desktop */}
              {showInfo && (
                <div className="mt-4 bg-blue-50 rounded-lg p-4 text-sm">
                  <p className="text-gray-700 leading-relaxed mb-2">
                    Before our crew arrives to replace your roof, our project manager will conduct a pre-installation inspection to check for:
                  </p>
                  <ul className="space-y-1 text-gray-600 ml-4 mb-3">
                    <li>• Ventilation issues</li>
                    <li>• Rotted wood or structural concerns</li>
                    <li>• Unvented bathroom fans in the attic</li>
                    <li>• Exact skylight measurements</li>
                  </ul>
                  <p className="text-gray-700 font-medium">
                    This helps us avoid any surprise charges during installation. If no issues are found, your current quote remains your final price!
                  </p>
                </div>
              )}
            </div>

            {/* Mobile: Always show info, hide button if prop is set */}
            <div className="sm:hidden">
              {/* Always visible info section on mobile */}
              <div className="mt-4 bg-blue-50 rounded-lg p-3 text-xs">
                <h3 className="font-semibold text-gray-900 mb-2">Pre-Install Inspection</h3>
                <p className="text-gray-700 leading-relaxed mb-2">
                  Before our crew arrives to replace your roof, our project manager will conduct a pre-installation inspection to check for:
                </p>
                <ul className="space-y-1 text-gray-600 ml-4 mb-3">
                  <li>• Ventilation issues</li>
                  <li>• Rotted wood or structural concerns</li>
                  <li>• Unvented bathroom fans in the attic</li>
                  <li>• Exact skylight measurements</li>
                </ul>
                <p className="text-gray-700 font-medium">
                  This helps us avoid any surprise charges during installation. If no issues are found, your current quote remains your final price!
                </p>
              </div>

              {/* Only show button on mobile if hideScheduleButtonOnMobile is false */}
              {!hideScheduleButtonOnMobile && (
                <div className="mt-4">
                  <button
                    onClick={handleScheduleClick}
                    className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center justify-center text-sm"
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Schedule Pre-Install Inspection
                  </button>
                </div>
              )}
            </div>
          </>
        )}

        {/* Disclaimer */}
        <div className="mt-4 p-3 bg-gray-50 rounded-lg">
          <div className="flex items-start">
            <Info className="w-4 h-4 text-gray-400 mt-0.5 mr-2 flex-shrink-0" />
            <div className="text-xs text-gray-600">
              <p>This estimate reflects your selections and roof measurements. If no additional issues are found during the pre-installation inspection, this will be your final price. Potential findings could include rotted wood, skylight concerns, or ventilation problems.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Schedule Modal - only show if not using external handler */}
      {showScheduleModal && !onScheduleClick && (
        <ScheduleModal 
          quote={quote}
          onClose={() => setShowScheduleModal(false)}
        />
      )}
    </>
  );
}