// app/quote-review/[token]/components/PackageSummary.tsx

import { Package, Shield, Wind, Clock, ShoppingBag, HelpCircle, Palette } from 'lucide-react';
import { PackageWithRelations, Product } from '../types';
import { useState, useEffect } from 'react';

interface PackageSummaryProps {
  package: PackageWithRelations;
  totalSquares: number;
  colorSelections?: Record<string, string>; // productId -> variantId
  allProducts?: Product[]; // All products including variants
  token: string; // Added for API call
  packageId: string; // Added for API call
}

export function PackageSummary({ 
  package: pkg, 
  totalSquares, 
  colorSelections, 
  allProducts,
  token,
  packageId 
}: PackageSummaryProps) {
  const [showWhyModal, setShowWhyModal] = useState<Product | null>(null);
  const [quantities, setQuantities] = useState<{ [key: string]: number }>({});
  const [additionalProducts, setAdditionalProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Fetch dynamic quantities
  useEffect(() => {
    const fetchQuantities = async () => {
      try {
        const response = await fetch('/api/calculate-material-cost', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token, packageId })
        });

        if (!response.ok) {
          throw new Error('Failed to calculate materials');
        }

        const data = await response.json();
        
        // Create a map of product_id to quantity_needed
        const quantityMap: { [key: string]: number } = {};
        const additionalProductsData: Product[] = [];
        
        if (data.calculations) {
          data.calculations.forEach((calc: any) => {
            quantityMap[calc.product_id] = calc.quantity_needed;
            
            // Check if this is an additional product (not in the package products list)
            const isAdditionalProduct = !pkg.products?.find(p => p.id === calc.product_id);
            
            if (isAdditionalProduct && calc.quantity_needed > 0) {
              // Create a Product object for the additional product
              additionalProductsData.push({
                id: calc.product_id,
                name: calc.product_name,
                category: calc.category || 'Additional Materials',
                brand: calc.brand || '',
                price_per_unit: calc.unit_price,
                unit_of_measure: calc.unit_of_measure,
                coverage_per_unit: null,
                sku: calc.sku || '',
                description: calc.description || null,
                video_url: calc.video_url || null,
                image_url: calc.image_url || null,
                why_needed: getWhyNeededText(calc.calculation_type),
                is_parent: false,
                color_name: null,
                color_code: null,
                parent_product_id: null
              });
            }
          });
        }
        
        setQuantities(quantityMap);
        setAdditionalProducts(additionalProductsData);
      } catch (error) {
        console.error('Error fetching quantities:', error);
        // Keep default quantities on error
      } finally {
        setLoading(false);
      }
    };

    if (token && packageId && pkg.products?.length > 0) {
      fetchQuantities();
    }
  }, [token, packageId, pkg.products]);

  // Helper function to provide why needed text for additional products
  const getWhyNeededText = (calculationType: string): string => {
    switch (calculationType) {
      case 'edge_vent':
        return 'Edge vent provides intake ventilation at the roof edge, essential for proper attic air circulation.';
      case 'attic_baffles':
        return 'Attic baffles maintain proper airflow from soffit vents to ridge vents, preventing insulation from blocking ventilation.';
      case 'plywood_sheets':
        return 'OSB sheets replace damaged or rotted roof decking to provide a solid nailing surface for new shingles.';
      case 'wood_boards':
        return 'Wood boards are used to replace damaged fascia boards or roof decking planks.';
      case 'box_vent':
        return 'Box vents provide exhaust ventilation for proper attic airflow when ridge venting is not suitable.';
      case 'step_flashing':
        return 'Step flashing prevents water intrusion where the roof meets walls, chimneys, or dormers.';
      case 'wall_flashing':
        return 'Wall flashing creates a watertight seal where the roof meets vertical walls.';
      case 'aluminum_trim_coil':
        return 'Aluminum trim coil is used for custom flashing around chimneys and other roof penetrations.';
      case 'pipe_boots':
        return 'Pipe boots seal around plumbing vent pipes to prevent water intrusion.';
      case 'drip_edge':
        return 'Premium drip edge directs water away from fascia and into gutters, protecting the roof deck edges.';
      case 'plastic_cap_nails':
        return 'Plastic cap nails secure underlayment without tearing, providing better wind resistance.';
      case 'coil_nails':
        return 'Coil nails are used with pneumatic nailers to secure shingles to the roof deck.';
      case 'pipe_boot_cover':
        return 'Pipe boot covers provide additional protection and extend the life of pipe boot flashings.';
      case 'bathroom_vent':
        return 'Bathroom exhaust vents remove moisture from bathrooms, preventing mold and structural damage.';
      case 'kitchen_vent':
        return 'Kitchen exhaust vents remove cooking odors, grease, and moisture from the kitchen area.';
      default:
        return 'This material is required based on your roof measurements and configuration.';
    }
  };
  
  // Debug logging
  console.log('PackageSummary Debug:', {
    colorSelections,
    allProductsCount: allProducts?.length,
    packageProducts: pkg.products?.map(p => ({ id: p.id, name: p.name, is_parent: p.is_parent }))
  });
  
  // Default placeholder image for package
  const defaultPackageImage = '/api/placeholder/600/600';
  const packageImage = pkg.images && pkg.images.length > 0 
    ? pkg.images[0] 
    : defaultPackageImage;

  // Helper function to get selected color info for a product
  const getSelectedColorForProduct = (productId: string) => {
    if (!colorSelections || !allProducts) {
      console.log(`No colorSelections or allProducts for product ${productId}`);
      return null;
    }
    
    const selectedVariantId = colorSelections[productId];
    console.log(`Looking for color selection for product ${productId}:`, selectedVariantId);
    
    if (!selectedVariantId) {
      console.log(`No variant selected for product ${productId}`);
      return null;
    }
    
    // Find the selected variant
    const selectedVariant = allProducts.find(p => p.id === selectedVariantId);
    console.log(`Found variant for ${productId}:`, selectedVariant);
    
    return selectedVariant;
  };

  // Format quantity display
  const formatQuantity = (productId: string, unitOfMeasure?: string) => {
    const qty = quantities[productId];
    if (qty === undefined) return '0'; // Changed from 24 to 0
    
    // For items measured in "each", show whole numbers
    if (unitOfMeasure?.toLowerCase() === 'each') {
      return Math.round(qty).toString();
    }
    
    // For other units, show one decimal if needed
    return qty % 1 === 0 ? qty.toString() : qty.toFixed(1);
  };

  // Format unit with singular/plural
  const formatUnit = (quantity: number, unit: string | undefined) => {
    // If no unit or unit is "each", use piece/pieces
    if (!unit || unit.toLowerCase() === 'each') {
      const qty = parseFloat(quantity.toString());
      return qty === 1 ? 'piece' : 'pieces';
    }
    
    const qty = parseFloat(quantity.toString());
    
    // Common unit conversions
    const unitMap: { [key: string]: { singular: string; plural: string } } = {
      'sq ft': { singular: 'sq ft', plural: 'sq ft' }, // Square feet stays the same
      'linear ft': { singular: 'linear ft', plural: 'linear ft' }, // Linear feet stays the same
      'bundle': { singular: 'bundle', plural: 'bundles' },
      'roll': { singular: 'roll', plural: 'rolls' },
      'piece': { singular: 'piece', plural: 'pieces' },
      'box': { singular: 'box', plural: 'boxes' },
      'bag': { singular: 'bag', plural: 'bags' },
      'tube': { singular: 'tube', plural: 'tubes' },
      'sheet': { singular: 'sheet', plural: 'sheets' },
      'gallon': { singular: 'gallon', plural: 'gallons' },
      'lb': { singular: 'lb', plural: 'lbs' },
      'package': { singular: 'package', plural: 'packages' }
    };
    
    const unitLower = unit.toLowerCase();
    if (unitMap[unitLower]) {
      return qty === 1 ? unitMap[unitLower].singular : unitMap[unitLower].plural;
    }
    
    // For unknown units, just return as-is
    return unit;
  };

  // Get package products with quantity > 0
  const getPackageProductsWithQuantity = () => {
    if (!pkg.products) return [];
    
    // During loading, show all products
    if (loading) return pkg.products;
    
    // After loading, filter out products with 0 or undefined quantity
    return pkg.products.filter(product => {
      const quantity = quantities[product.id];
      return quantity !== undefined && quantity > 0;
    });
  };

  const packageProductsToDisplay = getPackageProductsWithQuantity();

  // Helper to render product item (reused for both package and additional products)
  const renderProductItem = (product: Product, isAdditional: boolean = false) => {
    const selectedColor = !isAdditional ? getSelectedColorForProduct(product.id) : null;
    const displayImage = selectedColor?.image_url || product.image_url;
    const productQuantity = quantities[product.id] || 0;
    
    return (
      <div key={product.id} className="bg-gray-50 rounded-lg p-3">
        {/* Mobile Layout */}
        <div className="sm:hidden">
          {/* Row 1: Image, Name, and Help Button */}
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 flex-shrink-0 bg-gray-200 rounded overflow-hidden">
              {displayImage ? (
                <img 
                  src={displayImage} 
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400">
                  <ShoppingBag className="w-6 h-6" />
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-gray-900 text-sm truncate">
                {product.name}
              </p>
              <p className="text-xs text-gray-600">
                {product.category || 'Roofing Component'}
              </p>
            </div>
            <button
              onClick={() => setShowWhyModal(product)}
              className="text-gray-400 hover:text-gray-600 transition-colors p-1"
              title="Why is this needed?"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
          </div>
          
          {/* Row 2: Color selection if applicable */}
          {selectedColor && (
            <div className="mb-2">
              <p className="text-xs text-gray-700 flex items-center bg-blue-50 px-2 py-0.5 rounded-full inline-flex">
                <Palette className="w-3 h-3 mr-1 text-blue-600" />
                <span className="font-medium">{selectedColor.color_name}</span>
              </p>
            </div>
          )}
          
          {/* Row 3: Quantity and Pricing */}
          <div className="flex items-center justify-between">
            <div className="bg-blue-50 px-3 py-1 rounded-full">
              <span className="text-xs font-semibold text-blue-700">
                {loading ? (
                  <span className="inline-block animate-pulse">...</span>
                ) : (
                  <>
                    {formatQuantity(product.id, product.unit_of_measure)}
                    <span className="font-normal ml-1">
                      {formatUnit(productQuantity, product.unit_of_measure)}
                    </span>
                  </>
                )}
              </span>
            </div>
            {product.price_per_unit && (
              <div className="text-right">
                <p className="text-xs text-gray-500">
                  ${product.price_per_unit.toFixed(2)}/{product.unit_of_measure || 'piece'}
                </p>
                <p className="text-sm font-semibold text-gray-900">
                  ${loading ? (
                    <span className="inline-block animate-pulse">...</span>
                  ) : (
                    (productQuantity * product.price_per_unit).toFixed(2)
                  )}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Desktop Layout - Keep as before */}
        <div className="hidden sm:flex sm:items-center sm:space-x-3">
          {/* Product Thumbnail and Info */}
          <div className="flex items-center space-x-3 flex-1">
            <div className="w-12 h-12 flex-shrink-0 bg-gray-200 rounded overflow-hidden">
              {displayImage ? (
                <img 
                  src={displayImage} 
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-400">
                  <ShoppingBag className="w-6 h-6" />
                </div>
              )}
            </div>
            
            <div className="flex-1 min-w-0">
              <p className="font-medium text-gray-900 text-sm truncate">
                {product.name}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-xs text-gray-600">
                  {product.category || 'Roofing Component'}
                </p>
                {selectedColor && (
                  <p className="text-xs text-gray-700 flex items-center bg-blue-50 px-2 py-0.5 rounded-full">
                    <Palette className="w-3 h-3 mr-1 text-blue-600" />
                    <span className="font-medium">{selectedColor.color_name}</span>
                  </p>
                )}
              </div>
            </div>
          </div>
          
          {/* Actions */}
          <div className="flex items-center gap-2">
            {product.price_per_unit && (
              <div className="text-right">
                <p className="text-xs text-gray-500">
                  ${product.price_per_unit.toFixed(2)}/{product.unit_of_measure || 'piece'}
                </p>
                <p className="text-sm font-semibold text-gray-900">
                  ${loading ? (
                    <span className="inline-block animate-pulse">...</span>
                  ) : (
                    (productQuantity * product.price_per_unit).toFixed(2)
                  )}
                </p>
              </div>
            )}
            <div className="bg-blue-50 px-2 py-0.5 rounded-full">
              <span className="text-xs font-semibold text-blue-700">
                Qty: {loading ? (
                  <span className="inline-block animate-pulse">...</span>
                ) : (
                  <>
                    {formatQuantity(product.id, product.unit_of_measure)}
                    <span className="font-normal ml-1">
                      {formatUnit(productQuantity, product.unit_of_measure)}
                    </span>
                  </>
                )}
              </span>
            </div>
            <button
              onClick={() => setShowWhyModal(product)}
              className="text-gray-400 hover:text-gray-600 transition-colors p-1"
              title="Why is this needed?"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
        <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-4 flex items-center">
          <Package className="w-5 h-5 mr-2" />
          Selected Package
          {loading && (
            <span className="text-sm font-normal text-gray-500 ml-2">(Calculating quantities...)</span>
          )}
        </h2>

        {/* Package Header with Image - Stack on mobile */}
        <div className="flex flex-col sm:flex-row items-start gap-4 mb-6">
          {/* Package Thumbnail */}
          <div className="w-full sm:w-32 h-48 sm:h-32 flex-shrink-0 bg-gray-200 rounded-lg overflow-hidden">
            <img 
              src={packageImage}
              alt={`${pkg.brand} ${pkg.line}`}
              className="w-full h-full object-cover"
            />
          </div>
          
          {/* Package Info */}
          <div className="flex-1 w-full">
            <h3 className="text-base sm:text-lg font-semibold text-gray-900">{pkg.brand} {pkg.line}</h3>
            
            {/* Package Specifications Grid - 1 column on mobile */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3 mt-3">
              {pkg.warranty && (
                <div className="flex items-center text-sm">
                  <Shield className="w-4 h-4 text-blue-600 mr-2 flex-shrink-0" />
                  <div>
                    <span className="text-gray-500">Warranty:</span>
                    <span className="font-medium ml-1">{pkg.warranty}</span>
                  </div>
                </div>
              )}
              
              {pkg.wind_rating && (
                <div className="flex items-center text-sm">
                  <Wind className="w-4 h-4 text-blue-600 mr-2 flex-shrink-0" />
                  <div>
                    <span className="text-gray-500">Wind:</span>
                    <span className="font-medium ml-1">{pkg.wind_rating}</span>
                  </div>
                </div>
              )}
              
              {pkg.hail_rating && (
                <div className="flex items-center text-sm">
                  <Shield className="w-4 h-4 text-blue-600 mr-2 flex-shrink-0" />
                  <div>
                    <span className="text-gray-500">Hail:</span>
                    <span className="font-medium ml-1">{pkg.hail_rating}</span>
                  </div>
                </div>
              )}
              
              {pkg.est_lifespan && (
                <div className="flex items-center text-sm">
                  <Clock className="w-4 h-4 text-blue-600 mr-2 flex-shrink-0" />
                  <div>
                    <span className="text-gray-500">Lifespan:</span>
                    <span className="font-medium ml-1">{pkg.est_lifespan}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-gray-200 my-4 sm:my-6"></div>

        {/* All Package Products */}
        <div>
          <h3 className="font-medium text-gray-900 mb-3 text-sm sm:text-base">Materials in This Package:</h3>
          {packageProductsToDisplay.length > 0 || additionalProducts.length > 0 ? (
            <>
              {/* Package Products */}
              {packageProductsToDisplay.length > 0 && (
                <div className="space-y-2 sm:space-y-3">
                  {packageProductsToDisplay.map((product) => renderProductItem(product))}
                </div>
              )}
              
              {/* Additional Materials Section */}
              {additionalProducts.length > 0 && (
                <>
                  <div className="mt-4 mb-3 border-t pt-4">
                    <h4 className="font-medium text-gray-900 text-sm">
                      Additional Materials Required
                      <span className="text-xs font-normal text-gray-500 ml-1">
                        (Based on your roof configuration)
                      </span>
                    </h4>
                  </div>
                  <div className="space-y-2 sm:space-y-3">
                    {additionalProducts.map((product) => renderProductItem(product, true))}
                  </div>
                </>
              )}
            </>
          ) : (
            <div className="text-center py-8 text-gray-500">
              {loading ? 'Loading products...' : 'No products needed for this roof configuration.'}
            </div>
          )}
        </div>
      </div>

      {/* Why Do I Need This Modal - Mobile optimized */}
      {showWhyModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-md w-full max-h-[80vh] overflow-y-auto">
            <div className="p-4 sm:p-6">
              <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-4">
                {showWhyModal.name}
              </h3>
              <p className="text-sm sm:text-base text-gray-700 leading-relaxed">
                {showWhyModal.why_needed || `This ${showWhyModal.category || 'component'} is an essential part of your roofing system that ensures proper installation and long-term performance.`}
              </p>
              <button
                onClick={() => setShowWhyModal(null)}
                className="mt-4 sm:mt-6 w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm sm:text-base"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}