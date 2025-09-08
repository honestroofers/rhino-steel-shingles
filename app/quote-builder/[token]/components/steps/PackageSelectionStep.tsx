// app/quote-builder/[token]/components/steps/PackageSelectionStep.tsx

import React, { useState, useMemo, useEffect } from 'react';
import { CheckCircle, Image as ImageIcon } from 'lucide-react';
import { Priority, Package } from '../../types';
import { useRouter } from 'next/navigation';

interface PackageSelectionStepProps {
  selectedPriority: Priority;
  selectedPackage: Package | null;
  onSelectPackage: (pkg: Package) => void;
  allPackages: Package[];
  token: string;
}

interface MaterialCostData {
  packageId: string;
  materialCost: number;
  totalCost: number;
  loading: boolean;
  error?: string;
  salesTax?: {
    state: string;
    rate: number;
    amount: number;
  };
  managementFee?: number;
  colorCount?: number;
}

export default function PackageSelectionStep({
  selectedPriority,
  selectedPackage,
  onSelectPackage,
  allPackages,
  token
}: PackageSelectionStepProps) {
  const [sortBy, setSortBy] = useState('price');
  const [filterBrand, setFilterBrand] = useState('all');
  const [materialCosts, setMaterialCosts] = useState<{ [key: string]: MaterialCostData }>({});
  const [isCalculating, setIsCalculating] = useState(false);
  const router = useRouter();

  // Fetch all package calculations in ONE API call
  useEffect(() => {
    const fetchAllCalculations = async () => {
      try {
        console.log('🚀 STARTING: Fetching cached calculations from Supabase...');
        setIsCalculating(true);
        
        // Single API call to get ALL package calculations
        const response = await fetch('/api/get-package-calculations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token })
        });

        if (!response.ok) throw new Error('Failed to fetch calculations');

        const data = await response.json();
        console.log('📦 CACHE API RESPONSE:', data);
        console.log('✅ Number of cached packages:', Object.keys(data.calculations || {}).length);
        
        if (data.needsCalculation) {
          // No cache exists, trigger calculation
          console.log('No cached calculations found, triggering calculation...');
          
          const precalcResponse = await fetch('/api/precalculate-all-packages', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token })
          });
          
          if (precalcResponse.ok) {
            // Fetch again after precalculation
            const retryResponse = await fetch('/api/get-package-calculations', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ token })
            });
            
            if (retryResponse.ok) {
              const retryData = await retryResponse.json();
              processCalculations(retryData.calculations);
            }
          }
        } else {
          // Use cached calculations
          processCalculations(data.calculations);
        }
        
      } catch (error) {
        console.error('Error fetching calculations:', error);
        // Fallback to estimated costs
        setFallbackCosts();
      } finally {
        setIsCalculating(false);
      }
    };

    const processCalculations = async (calculations: any) => {
      console.log('📊 PROCESSING CACHED DATA FROM SUPABASE:', calculations);
      console.log('💰 Sample cached price (Package 1):', calculations[1]);
      const newCosts: { [key: string]: MaterialCostData } = {};
      
      // Process cached calculations - NO MORE FETCHING COLOR COUNTS!
      for (const pkg of allPackages) {
        const calc = calculations[pkg.id];
        
        if (calc) {
          // Color count is now cached - no need to fetch!
          newCosts[pkg.id] = {
            packageId: pkg.id,
            materialCost: Math.round(calc.material_cost),
            totalCost: Math.round(calc.total_cost),
            loading: false,
            managementFee: calc.management_fee,
            colorCount: calc.color_count || 0,  // Use cached color count
            salesTax: calc.material_tax ? {
              state: 'MI',
              rate: calc.material_tax / (calc.material_cost - calc.material_tax),
              amount: calc.material_tax
            } : undefined
          };
        } else {
          // No calculation found, use fallback
          newCosts[pkg.id] = {
            packageId: pkg.id,
            materialCost: Math.round(pkg.price * 0.5),
            totalCost: pkg.price,
            loading: false,
            error: 'Using estimated cost',
            managementFee: 2500,
            colorCount: 0
          };
        }
      }
      
      setMaterialCosts(newCosts);
    };

    const setFallbackCosts = () => {
      const fallbackCosts: { [key: string]: MaterialCostData } = {};
      
      allPackages.forEach(pkg => {
        fallbackCosts[pkg.id] = {
          packageId: pkg.id,
          materialCost: Math.round(pkg.price * 0.5),
          totalCost: pkg.price,
          loading: false,
          error: 'Using estimated cost',
          managementFee: 2500
        };
      });
      
      setMaterialCosts(fallbackCosts);
    };

    if (allPackages.length > 0 && token) {
      fetchAllCalculations();
    }
  }, [allPackages, token]);

  // Group packages by categories
  const packagesByPriority = useMemo(() => {
    const grouped: { [key: string]: Package[] } = {
      'lowest-price': [],
      'best-warranty': [],
      'longest-lifespan': [],
      'wind-resistance': [],
      'hail-resistance': [],
      'algae-protection': []
    };
    
    allPackages.forEach(pkg => {
      if (pkg.categories) {
        pkg.categories.forEach(category => {
          if (grouped[category]) {
            grouped[category].push(pkg);
          }
        });
      }
    });
    
    return grouped;
  }, [allPackages]);

  // Get all unique brands
  const getAllBrands = () => {
    const brands = [...new Set(allPackages.map(pkg => pkg.brand))];
    return brands.sort();
  };

  // Sort packages - now using dynamic total cost
  const sortPackages = (packages: Package[], sortBy: string) => {
    const sorted = [...packages];
    
    switch (sortBy) {
      case 'price':
        return sorted.sort((a, b) => {
          const aCost = materialCosts[a.id]?.totalCost || a.price;
          const bCost = materialCosts[b.id]?.totalCost || b.price;
          return aCost - bCost;
        });
      case 'price-desc':
        return sorted.sort((a, b) => {
          const aCost = materialCosts[a.id]?.totalCost || a.price;
          const bCost = materialCosts[b.id]?.totalCost || b.price;
          return bCost - aCost;
        });
      case 'warranty':
        return sorted.sort((a, b) => {
          const getWarrantyValue = (warranty: string) => {
            if (warranty.toLowerCase().includes('lifetime')) return 999;
            const years = warranty.match(/(\d+)\s*year/i);
            return years ? parseInt(years[1]) : 0;
          };
          return getWarrantyValue(b.warranty) - getWarrantyValue(a.warranty);
        });
      case 'brand':
        return sorted.sort((a, b) => a.brand.localeCompare(b.brand));
      case 'algae':
        return sorted.sort((a, b) => {
          const aHasAlgae = a.features.some(f => f.toLowerCase().includes('algae'));
          const bHasAlgae = b.features.some(f => f.toLowerCase().includes('algae'));
          return Number(bHasAlgae) - Number(aHasAlgae);
        });
      case 'durability':
        return sorted.sort((a, b) => {
          const getDurabilityScore = (pkg: Package) => {
            let score = 0;
            const features = pkg.features.join(' ').toLowerCase();
            if (features.includes('class 4') || features.includes('impact')) score += 3;
            if (features.includes('wind')) score += 2;
            if (features.includes('storm')) score += 1;
            return score;
          };
          return getDurabilityScore(b) - getDurabilityScore(a);
        });
      default:
        return sorted;
    }
  };

  // Filter packages by brand
  const filterPackagesByBrand = (packages: Package[], brand: string) => {
    if (brand === 'all') return packages;
    return packages.filter(pkg => pkg.brand === brand);
  };

  // Extract package characteristics
  const getPackageCharacteristics = (pkg: Package) => {
    const features = pkg.features.join(' ').toLowerCase();
    
    const getWarrantyLength = () => {
      return pkg.warranty || 'Standard';
    };
    
    const getAlgaeResistance = () => {
      if (pkg.algae_protection) return pkg.algae_protection;
      
      const warranty = pkg.warranty.toLowerCase();
      const featuresAndWarranty = `${features} ${warranty}`;
      const algaeMatch = featuresAndWarranty.match(/(\d+)\s*year.*algae/i);
      if (algaeMatch) return `${algaeMatch[1]} Years`;
      
      if (featuresAndWarranty.includes('stainb') || featuresAndWarranty.includes('stainguard')) return '25 Years';
      if (featuresAndWarranty.includes('scotchgard')) return '20 Years';
      if (featuresAndWarranty.includes('algae resistant granules')) return '15 Years';
      if (featuresAndWarranty.includes('algae protection') || featuresAndWarranty.includes('algae resistance')) return '10 Years';
      
      return 'Standard';
    };
    
    const getWindRating = () => {
      if (pkg.wind_rating) return pkg.wind_rating;
      
      const windMatch = features.match(/(\d+)\s*mph/i);
      if (windMatch) return `${windMatch[1]} mph`;
      if (features.includes('windproven') || features.includes('wind')) return '110+ mph';
      return 'Standard';
    };
    
    const getHailRating = () => {
      if (pkg.hail_rating) return pkg.hail_rating;
      
      if (features.includes('class 4') || features.includes('impact')) return 'Class 4';
      if (features.includes('impact') || features.includes('storm')) return 'Class 3';
      return 'Class 2';
    };
    
    const getEstLifespan = () => {
      if (pkg.est_lifespan) return pkg.est_lifespan;
      
      const warranty = pkg.warranty.toLowerCase();
      if (warranty.includes('lifetime') || features.includes('premium') || features.includes('ultra')) return '50+ Years';
      if (features.includes('enhanced') || features.includes('advanced')) return '30-40 Years';
      return '25-30 Years';
    };
    
    return {
      warrantyLength: getWarrantyLength(),
      algaeResistance: getAlgaeResistance(),
      windRating: getWindRating(),
      hailRating: getHailRating(),
      estLifespan: getEstLifespan()
    };
  };

  // Get packages based on priority
  let packages = selectedPriority.id === 'view-all' 
    ? allPackages
    : packagesByPriority[selectedPriority.id] || [];
  
  // Apply filtering and sorting - ALWAYS sort by price by default
  packages = filterPackagesByBrand(packages, filterBrand);
  packages = sortPackages(packages, sortBy);
  
  const getStepTitle = () => {
    if (selectedPriority.id === 'view-all') {
      return "All Available Roofing Packages";
    }
    return `Perfect! Here Are Your Best Options for ${selectedPriority.title}`;
  };
  
  const getStepDescription = () => {
    if (selectedPriority.id === 'view-all') {
      return "Browse our complete selection of roofing systems and find the perfect match for your needs";
    }
    return "These packages are specifically chosen to excel in what matters most to you";
  };

  return (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">
          {getStepTitle()}
        </h2>
        <p className="text-lg text-gray-600">
          {getStepDescription()}
        </p>
        {isCalculating && (
          <p className="text-sm text-blue-600 mt-2">
            Loading package prices...
          </p>
        )}
      </div>

      {/* Sorting and Filtering Controls - Only show for "View All" */}
      {selectedPriority.id === 'view-all' && (
        <div className="bg-gray-50 rounded-lg p-4 mb-6">
          {/* Mobile Layout - Compact side-by-side */}
          <div className="sm:hidden">
            <div className="flex gap-2 mb-3">
              <div className="flex-1">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="block w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                >
                  <optgroup label="Sort by">
                    <option value="price">Low Price</option>
                    <option value="price-desc">High Price</option>
                    <option value="warranty">Warranty</option>
                    <option value="brand">Brand</option>
                    <option value="algae">Algae</option>
                    <option value="durability">Durability</option>
                  </optgroup>
                </select>
              </div>
              
              <div className="flex-1">
                <select
                  value={filterBrand}
                  onChange={(e) => setFilterBrand(e.target.value)}
                  className="block w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                >
                  <option value="all">All Brands</option>
                  {getAllBrands().map(brand => (
                    <option key={brand} value={brand}>{brand}</option>
                  ))}
                </select>
              </div>
            </div>
            
            <div className="text-center text-sm text-gray-500">
              Showing {packages.length} package{packages.length !== 1 ? 's' : ''}
            </div>
          </div>

          {/* Desktop Layout - Original layout */}
          <div className="hidden sm:flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Sort by:</label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="block w-full sm:w-auto px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="price">Price (Low to High)</option>
                  <option value="price-desc">Price (High to Low)</option>
                  <option value="warranty">Warranty Length</option>
                  <option value="brand">Brand (A-Z)</option>
                  <option value="algae">Algae Resistance</option>
                  <option value="durability">Durability (Hail/Wind)</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Filter by brand:</label>
                <select
                  value={filterBrand}
                  onChange={(e) => setFilterBrand(e.target.value)}
                  className="block w-full sm:w-auto px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="all">All Brands</option>
                  {getAllBrands().map(brand => (
                    <option key={brand} value={brand}>{brand}</option>
                  ))}
                </select>
              </div>
            </div>
            
            <div className="text-sm text-gray-500">
              Showing {packages.length} package{packages.length !== 1 ? 's' : ''}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {packages.map((pkg) => {
          const isSelected = selectedPackage?.id === pkg.id;
          const characteristics = getPackageCharacteristics(pkg);
          const costData = materialCosts[pkg.id];
          const displayPrice = costData?.totalCost || pkg.price;
          
          return (
            <div
              key={pkg.id}
              onClick={() => router.push(`/package-overview/${token}/${pkg.id}?from=quote-builder&step=2`)}
              className={`p-6 rounded-xl border-2 cursor-pointer transition-all ${
                isSelected
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300 hover:shadow-lg'
              }`}
            >
              <div className="mb-4">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">{pkg.brand}</h3>
                    <p className="text-lg text-gray-600">{pkg.line}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold text-blue-600">
                      {isCalculating ? (
                        <span className="text-sm text-gray-500">Loading...</span>
                      ) : (
                        <>${displayPrice?.toLocaleString() || 'Contact'}</>
                      )}
                    </div>
                    <div className="text-sm text-gray-600">
                      <span className="font-medium">
                        ${displayPrice ? 
                          (() => {
                            // Calculate monthly payment: M = P * [r(1+r)^n] / [(1+r)^n - 1]
                            const principal = displayPrice;
                            const monthlyRate = 0.0899 / 12; // 8.99% APR / 12 months
                            const numPayments = 120; // 10 years
                            
                            const monthlyPayment = principal * 
                              (monthlyRate * Math.pow(1 + monthlyRate, numPayments)) / 
                              (Math.pow(1 + monthlyRate, numPayments) - 1);
                            
                            return monthlyPayment.toFixed(0);
                          })() : 
                          '0'}
                      </span>/mo
                    </div>
                    <div className="text-xs text-gray-500">
                      120 mos @ 8.99% APR
                    </div>
                  </div>
                </div>
                
                {/* Primary Package Image - Top aligned */}
                <div className="mb-4 rounded-lg overflow-hidden bg-gray-100">
                  {pkg.images && pkg.images.length > 0 ? (
                    <img
                      src={pkg.images[0]}
                      alt={`${pkg.brand} ${pkg.line}`}
                      className="w-full h-48 object-cover object-top"
                    />
                  ) : (
                    <div className="w-full h-48 flex items-center justify-center text-gray-400">
                      <ImageIcon className="w-16 h-16" />
                    </div>
                  )}
                </div>
                
                {/* Package Characteristics Comparison */}
                <div className="bg-gray-50 rounded-lg p-3 mb-4">
                  <div className="text-sm font-semibold text-gray-700 mb-2">Key Specifications:</div>
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Warranty:</span>
                      <span className="font-medium text-gray-900">{characteristics.warrantyLength}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Algae Resistance:</span>
                      <span className={`font-medium ${
                        characteristics.algaeResistance === 'Premium' ? 'text-green-700' :
                        characteristics.algaeResistance === 'Yes' ? 'text-green-600' : 'text-gray-700'
                      }`}>{characteristics.algaeResistance}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Wind Rating:</span>
                      <span className="font-medium text-gray-900">{characteristics.windRating}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Hail Rating:</span>
                      <span className={`font-medium ${
                        characteristics.hailRating === 'Class 4' ? 'text-blue-700' :
                        characteristics.hailRating === 'Class 3' ? 'text-blue-600' : 'text-gray-700'
                      }`}>{characteristics.hailRating}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Est. Life Span:</span>
                      <span className="font-medium text-gray-900">{characteristics.estLifespan}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Colors Available:</span>
                      <span className="font-medium text-gray-900">
                        {costData?.colorCount ? costData.colorCount : 'Multiple'}
                      </span>
                    </div>
                  </div>
                </div>
                
                <div>
                  <div className="text-sm font-semibold text-gray-700 mb-1">Standout Features:</div>
                  <ul className="text-sm text-gray-600 space-y-1">
                    {pkg.features?.slice(0, 3).map((feature, index) => (
                      <li key={index} className="flex items-start">
                        <CheckCircle className="w-3.5 h-3.5 text-green-500 mr-1.5 mt-0.5 flex-shrink-0" />
                        <span>{feature}</span>
                      </li>
                    ))}
                    {pkg.features?.length > 3 && (
                      <li className="text-gray-500 text-xs">
                        +{pkg.features.length - 3} more features
                      </li>
                    )}
                  </ul>
                </div>
              </div>
              
              {/* Action Button - Single View Package button */}
              <div className="flex justify-center">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    router.push(`/package-overview/${token}/${pkg.id}?from=quote-builder&step=2`);
                  }}
                  className="w-full px-4 py-2 border border-blue-600 text-blue-600 rounded-lg text-sm font-medium hover:bg-blue-50 transition-colors"
                >
                  View Package
                </button>
              </div>
            </div>
          );
        })}
      </div>
      
      {packages.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-500 mb-4">
            <h3 className="text-lg font-medium text-gray-900 mb-2">No packages available</h3>
            <p>No packages found for this priority category.</p>
          </div>
        </div>
      )}
    </div>
  );
}