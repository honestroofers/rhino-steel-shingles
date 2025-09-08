// app/quote-review/[token]/components/ProductSelections.tsx

import { Palette } from 'lucide-react';
import { Product } from '../types';

interface ProductSelectionsProps {
  products: Product[];
  packageProducts: Product[];
}

export function ProductSelections({ products, packageProducts }: ProductSelectionsProps) {
  // Group products by category
  const groupedProducts = products.reduce((acc, product) => {
    const category = product.category || 'Other';
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(product);
    return acc;
  }, {} as Record<string, Product[]>);

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
      <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-4 flex items-center">
        <Palette className="w-5 h-5 mr-2" />
        Color Selections
      </h2>

      <div className="space-y-4">
        {Object.entries(groupedProducts).map(([category, categoryProducts]) => (
          <div key={category}>
            <h3 className="font-medium text-gray-900 mb-2 text-sm sm:text-base">{category}</h3>
            <div className="space-y-2">
              {categoryProducts.map((product) => {
                // Find the parent product to get base info
                const parentProduct = packageProducts.find(p => p.id === product.parent_product_id);
                
                return (
                  <div key={product.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      {/* Product Image */}
                      {product.image_url && (
                        <img 
                          src={product.image_url} 
                          alt={product.color_name || product.name}
                          className="w-12 h-12 sm:w-14 sm:h-14 rounded object-cover flex-shrink-0"
                        />
                      )}
                      
                      {/* Product Info */}
                      <div className="min-w-0 flex-1">
                        {product.color_name && (
                          <p className="font-medium text-gray-900 text-sm sm:text-base">
                            {product.color_name}
                          </p>
                        )}
                        <p className="text-xs sm:text-sm text-gray-600 truncate">
                          {parentProduct?.name || product.name.split(' - ')[0]}
                        </p>
                      </div>
                    </div>
                    
                    {/* SKU and Popular Badge - Below on mobile, right side on desktop */}
                    <div className="mt-2 sm:mt-0 flex items-center justify-between sm:justify-end sm:flex-col sm:items-end sm:space-y-1 ml-15 sm:ml-0">
                      {product.sku && (
                        <p className="text-xs text-gray-500">SKU: {product.sku}</p>
                      )}
                      {product.is_popular && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          Popular Choice
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}