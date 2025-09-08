// app/package-overview/[token]/[packageId]/components/ProductsSection.tsx
import { useEffect, useState } from 'react';
import { PackageProduct } from '../types';
import { ProductCard } from './ProductCard';

interface ProductsSectionProps {
  products: PackageProduct[];
  onShowWhyModal: (product: PackageProduct) => void;
  onShowProductModal: (product: PackageProduct) => void;
  onShowVideoModal: (url: string) => void;
  token: string;
  packageId: string;
}

interface ProductQuantity {
  product_id: string;
  quantity_needed: number;
}

export function ProductsSection({ 
  products, 
  onShowWhyModal, 
  onShowProductModal, 
  onShowVideoModal,
  token,
  packageId
}: ProductsSectionProps) {
  const [quantities, setQuantities] = useState<{ [key: string]: number }>({});
  const [additionalProducts, setAdditionalProducts] = useState<PackageProduct[]>([]);
  const [loading, setLoading] = useState(true);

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
        const additionalProductsData: PackageProduct[] = [];
        
        if (data.calculations) {
          data.calculations.forEach((calc: any) => {
            quantityMap[calc.product_id] = calc.quantity_needed;
            
            // Check if this is an additional product (not in the package products list)
            const isAdditionalProduct = !products.find(p => p.product_id === calc.product_id);
            
            if (isAdditionalProduct && calc.quantity_needed > 0) {
              // Create a PackageProduct object for the additional product
              additionalProductsData.push({
                product_id: calc.product_id,
                product_name: calc.product_name,
                category: calc.category || 'Additional Materials',
                brand: calc.brand || '',
                price_per_unit: calc.unit_price,
                unit_of_measure: calc.unit_of_measure,
                coverage_per_unit: null,
                sku: calc.sku || '',
                description: calc.description || null,
                video_url: calc.video_url || null,
                image_url: calc.image_url || null,
                why_needed: getWhyNeededText(calc.calculation_type)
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

    if (token && packageId && products.length > 0) {
      fetchQuantities();
    }
  }, [token, packageId, products]);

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

  const groupProductsByCategory = () => {
    const grouped: { [key: string]: PackageProduct[] } = {};
    
    // Combine package products and additional products
    const allProducts = [...products, ...additionalProducts];
    
    // Filter out products with 0 or undefined quantity
    const productsWithQuantity = allProducts.filter(product => {
      const quantity = quantities[product.product_id];
      return quantity !== undefined && quantity > 0;
    });
    
    productsWithQuantity.forEach(product => {
      const category = product.category || 'Other';
      if (!grouped[category]) {
        grouped[category] = [];
      }
      grouped[category].push(product);
    });
    
    return grouped;
  };

  const groupedProducts = groupProductsByCategory();
  
  // Sort categories to put Additional Materials at the end
  const sortedCategories = Object.keys(groupedProducts).sort((a, b) => {
    if (a === 'Additional Materials') return 1;
    if (b === 'Additional Materials') return -1;
    return a.localeCompare(b);
  });

  return (
    <div className="bg-white rounded-lg shadow-md p-6 sm:p-8 mb-8 print:shadow-none print:border print:border-gray-300 print:p-4">
      <h2 className="text-2xl font-bold text-gray-900 mb-8 print:print-section-title print:mb-4">
        Materials in This Package
        {loading && (
          <span className="text-sm font-normal text-gray-500 ml-2">(Calculating quantities...)</span>
        )}
      </h2>
      
      {!loading && sortedCategories.length > 0 ? (
        <>
          {/* Show package products first */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6 print:products-print-grid">
            {sortedCategories
              .filter(category => category !== 'Additional Materials')
              .map(category => 
                groupedProducts[category].map((product, index) => (
                  <ProductCard 
                    key={`${category}-${index}`} 
                    product={product} 
                    category={category}
                    onShowWhyModal={() => onShowWhyModal(product)}
                    onShowDetails={() => onShowProductModal(product)}
                    onShowVideo={product.video_url ? () => onShowVideoModal(product.video_url!) : undefined}
                    quantity={quantities[product.product_id]}
                    loading={loading}
                  />
                ))
              )}
          </div>
          
          {/* Show additional materials separately if they exist */}
          {groupedProducts['Additional Materials'] && (
            <>
              <div className="mt-8 mb-4 border-t pt-8">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Additional Materials Required
                  <span className="text-sm font-normal text-gray-500 ml-2">
                    (Based on your roof configuration)
                  </span>
                </h3>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6 print:products-print-grid">
                {groupedProducts['Additional Materials'].map((product, index) => (
                  <ProductCard 
                    key={`additional-${index}`} 
                    product={product} 
                    category="Additional Materials"
                    onShowWhyModal={() => onShowWhyModal(product)}
                    onShowDetails={() => onShowProductModal(product)}
                    onShowVideo={product.video_url ? () => onShowVideoModal(product.video_url!) : undefined}
                    quantity={quantities[product.product_id]}
                    loading={loading}
                  />
                ))}
              </div>
            </>
          )}
        </>
      ) : (
        <div className="text-center py-12">
          <p className="text-gray-500">
            {loading ? 'Loading products...' : 'No products needed for this roof configuration.'}
          </p>
        </div>
      )}
    </div>
  );
}