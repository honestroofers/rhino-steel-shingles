// app/package-overview/[token]/[packageId]/components/PriceBreakdown.tsx
import { useEffect, useState } from 'react';
import { CostBreakdown, Quote } from '../types';

interface PriceBreakdownProps {
  price: number;
  costBreakdown: CostBreakdown | null;
  token: string;
  packageId: string;
  quote?: Quote; // Add quote data for skylight calculations
}

interface DynamicCostBreakdown extends CostBreakdown {
  loading: boolean;
  error?: string;
  salesTax?: {
    state: string;
    rate: number;
    amount: number;
  };
  managementFeeDetails?: {
    base_fee: number;
    excess_squares: number;
    rate_per_excess_square: number;
    total_squares: number;
  };
  totalSquares?: number; // Add total squares to track roof size
}

export function PriceBreakdown({ price, costBreakdown, token, packageId, quote }: PriceBreakdownProps) {
  const [dynamicCosts, setDynamicCosts] = useState<DynamicCostBreakdown>({
    material: costBreakdown?.material || Math.round(price * 0.5),
    labor: costBreakdown?.labor || Math.round(price * 0.35),
    dumpster: costBreakdown?.dumpster || 450,
    permit: costBreakdown?.permit || 175,
    rooftopDelivery: costBreakdown?.rooftopDelivery || 100,
    projectFee: costBreakdown?.projectFee || 2500,
    loading: true
  });

  useEffect(() => {
    const fetchCachedPricing = async () => {
      try {
        console.log('🚀 Fetching cached pricing for package overview...');
        
        // Single API call to get cached calculations
        const response = await fetch('/api/get-package-calculations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token })
        });

        if (!response.ok) {
          throw new Error('Failed to fetch cached calculations');
        }

        const data = await response.json();
        console.log('📦 Cached data received:', data);
        
        // Get total squares from the response
        const totalSquares = data.totalSquares || 0;
        
        // Check if we need to trigger precalculation
        if (data.needsCalculation) {
          console.log('No cache found, triggering precalculation...');
          
          // Trigger precalculation
          const precalcResponse = await fetch('/api/precalculate-all-packages', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token })
          });
          
          if (precalcResponse.ok) {
            // Retry fetching cached data
            const retryResponse = await fetch('/api/get-package-calculations', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ token })
            });
            
            if (retryResponse.ok) {
              const retryData = await retryResponse.json();
              processCachedData(retryData.calculations, retryData.totalSquares || totalSquares);
            }
          }
        } else {
          // Use cached calculations
          processCachedData(data.calculations, totalSquares);
        }

      } catch (error) {
        console.error('Error fetching cached pricing:', error);
        // Fall back to estimated costs
        setDynamicCosts(prev => ({
          ...prev,
          loading: false,
          error: 'Using estimated costs'
        }));
      }
    };

    const processCachedData = (calculations: any, totalSquaresFromResponse: number) => {
      // Get the specific package's cached data
      const packageData = calculations[packageId];
      console.log(`💰 Package ${packageId} cached data:`, packageData);
      console.log('Total squares from response:', totalSquaresFromResponse);
      
      if (packageData) {
        // Material cost already includes tax in the cache
        const materialWithTax = Math.round(packageData.material_cost || 0);
        const materialTax = Math.round(packageData.material_tax || 0);
        const laborCost = Math.round(packageData.labor_cost || 0);
        const managementFee = Math.round(packageData.management_fee || 2500);
        const dumpster = Math.round(packageData.dumpster || 450);
        const permit = Math.round(packageData.permit || 175);
        const delivery = Math.round(packageData.delivery || 100);
        // Use total_squares from cache, response, or package data
        const totalSquares = packageData.total_squares || totalSquaresFromResponse || 0;
        
        setDynamicCosts({
          material: materialWithTax, // This already includes tax
          labor: laborCost,
          dumpster: dumpster,
          permit: permit,
          rooftopDelivery: delivery,
          projectFee: managementFee,
          totalSquares: totalSquares, // Add total squares to state
          loading: false,
          salesTax: materialTax > 0 ? {
            state: 'MI',
            rate: materialTax / (materialWithTax - materialTax),
            amount: materialTax
          } : undefined
        });
      } else {
        // Fallback if this specific package isn't in cache
        console.warn(`Package ${packageId} not found in cache, using estimates`);
        setDynamicCosts(prev => ({
          ...prev,
          totalSquares: totalSquaresFromResponse,
          loading: false,
          error: 'Using estimated costs'
        }));
      }
    };

    if (token && packageId) {
      fetchCachedPricing();
    }
  }, [token, packageId, price]);

  // Calculate skylight costs if replacing - Convert strings to numbers
  const roofSkylights = Number(quote?.measurements?.skylights) || 0;
  const garageSkylights = quote?.include_garage ? (Number(quote?.garage_measurements?.skylights) || 0) : 0;
  const skylightCount = roofSkylights + garageSkylights;
  const skylightCost = quote?.replace_skylights ? skylightCount * 750 : 0;

  // Calculate total including skylights
  const total = dynamicCosts.material + dynamicCosts.labor + dynamicCosts.dumpster + 
                dynamicCosts.permit + dynamicCosts.rooftopDelivery + dynamicCosts.projectFee + skylightCost;

  return (
    <div className="bg-white rounded-lg shadow-md p-6 mb-6 print:shadow-none print:border print:border-gray-300 print:p-4">
      <div className="flex items-center justify-between mb-4 pb-4 border-b border-gray-200">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">
            Complete System
            {dynamicCosts.loading && (
              <span className="text-sm font-normal text-gray-500 ml-2">(Loading...)</span>
            )}
            {dynamicCosts.error && (
              <span className="text-sm font-normal text-gray-500 ml-2">({dynamicCosts.error})</span>
            )}
          </h3>
          {dynamicCosts.totalSquares > 0 && (
            <p className="text-xs text-gray-500 mt-1">
              Based on your {(dynamicCosts.totalSquares * 100).toFixed(0)} sq. ft. roof
            </p>
          )}
        </div>
        <div className="text-right">
          <div className="text-3xl font-bold text-gray-900">
            ${total.toLocaleString()}
          </div>
          <div className="text-sm text-gray-600 mt-1">
            <span className="font-medium">
              ${(() => {
                // Calculate monthly payment: M = P * [r(1+r)^n] / [(1+r)^n - 1]
                const principal = total;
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
        </div>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2 sm:gap-x-20 sm:gap-y-2 text-base relative">
        {/* Vertical divider - only on desktop */}
        <div className="hidden sm:block absolute left-1/2 top-0 bottom-0 w-px bg-gray-200 -translate-x-1/2"></div>
        
        <div className="flex justify-between items-center py-1.5 sm:py-0">
          <span className="text-gray-600">
            Materials
            {dynamicCosts.salesTax && (
              <span className="text-xs text-gray-500 ml-1">
                (incl. {dynamicCosts.salesTax.state} tax)
              </span>
            )}
          </span>
          <span className="font-semibold text-gray-900">
            ${dynamicCosts.material.toLocaleString()}
          </span>
        </div>
        <div className="flex justify-between items-center py-1.5 sm:py-0">
          <span className="text-gray-600">Install Labor</span>
          <span className="font-semibold text-gray-900">
            ${dynamicCosts.labor.toLocaleString()}
          </span>
        </div>
        <div className="flex justify-between items-center py-1.5 sm:py-0">
          <span className="text-gray-600">Dump Trailer</span>
          <span className="font-semibold text-gray-900">
            ${dynamicCosts.dumpster.toLocaleString()}
          </span>
        </div>
        <div className="flex justify-between items-center py-1.5 sm:py-0">
          <span className="text-gray-600">Building Permit</span>
          <span className="font-semibold text-gray-900">
            ${dynamicCosts.permit.toLocaleString()}
          </span>
        </div>
        <div className="flex justify-between items-center py-1.5 sm:py-0">
          <span className="text-gray-600">Rooftop Delivery</span>
          <span className="font-semibold text-gray-900">
            ${dynamicCosts.rooftopDelivery.toLocaleString()}
          </span>
        </div>
        <div className="flex justify-between items-center py-1.5 sm:py-0">
          <span className="text-gray-600">Project Fee</span>
          <span className="font-semibold text-gray-900">
            ${dynamicCosts.projectFee.toLocaleString()}
          </span>
        </div>
      </div>
      
      {/* Skylights - separate section with divider */}
      {quote?.replace_skylights && skylightCount > 0 && (
        <>
          <div className="border-t border-gray-200 mt-4 pt-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">
                Skylights ({skylightCount} × $750 estimated)
              </span>
              <span className="font-semibold text-gray-900">
                ${skylightCost.toLocaleString()}
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}