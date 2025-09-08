// app/package-overview/[token]/[packageId]/components/ProductCard.tsx
import { HelpCircle, Info } from 'lucide-react';
import { PackageProduct } from '../types';

interface ProductCardProps {
  product: PackageProduct;
  category: string;
  onShowWhyModal: () => void;
  onShowDetails: () => void;
  onShowVideo?: () => void;
  quantity?: number;
  loading?: boolean;
}

export function ProductCard({ 
  product, 
  category, 
  onShowWhyModal, 
  onShowDetails, 
  onShowVideo,
  quantity,
  loading = false
}: ProductCardProps) {
  // Format quantity display
  const formatQuantity = (qty: number | undefined, unitOfMeasure: string) => {
    if (qty === undefined) return '0'; // Changed default from 24 to 0
    
    // For items measured in "each", show whole numbers
    if (unitOfMeasure.toLowerCase() === 'each') {
      return Math.round(qty).toString();
    }
    
    // For other units, show one decimal if needed
    return qty % 1 === 0 ? qty.toString() : qty.toFixed(1);
  };

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden hover:shadow-md transition-shadow print-avoid-break">
      <div className="flex flex-col sm:flex-row">
        <div className="w-full aspect-square sm:aspect-auto sm:w-48 md:w-56 sm:h-auto bg-gray-200 flex-shrink-0 print:w-32 print:h-32">
          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.product_name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-400">
              <svg className="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
          )}
        </div>        
        <div className="flex-1 p-4 sm:p-6 flex flex-col print:p-3">
          <div className="mb-2">
            <span className="inline-block px-2 py-1 bg-gray-100 text-gray-700 text-xs font-medium rounded">
              {category}
            </span>
          </div>
          
          <h4 className="font-semibold text-base sm:text-lg text-gray-900 mb-1 print:text-sm">{product.product_name}</h4>
          {product.brand && <p className="text-sm text-gray-600 mb-2">{product.brand}</p>}
          
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 mb-4">
            <p className="text-sm text-gray-500">
              ${product.price_per_unit?.toFixed(2) || '0.00'}/{product.unit_of_measure}
            </p>
            <div className="bg-blue-50 px-3 py-1 rounded-full inline-block">
              <span className="text-xs text-gray-600">Qty needed:</span>
              {loading ? (
                <span className="text-sm text-blue-700 ml-1">
                  <span className="inline-block animate-pulse">...</span>
                </span>
              ) : (
                <span className="text-sm font-semibold text-blue-700 ml-1">
                  {formatQuantity(quantity, product.unit_of_measure)}
                </span>
              )}
            </div>
          </div>
          
          {/* Show SKU if available for identification */}
          {product.sku && (
            <p className="text-xs text-gray-500 mb-2">SKU: {product.sku}</p>
          )}
          
          <div className="flex flex-wrap items-center gap-3 mt-auto print:hidden">
            <button
              onClick={onShowWhyModal}
              className="flex items-center gap-1 text-sm text-gray-600 hover:text-gray-800 transition-colors"
            >
              <HelpCircle className="w-4 h-4" />
              <span>Why needed?</span>
            </button>
            
            <span className="text-gray-300">•</span>
            
            <button
              onClick={onShowDetails}
              className="flex items-center gap-1 text-sm text-gray-600 hover:text-gray-800 transition-colors"
            >
              <Info className="w-4 h-4" />
              <span>Details</span>
            </button>
            
            {product.video_url && onShowVideo && (
              <>
                <span className="text-gray-300">•</span>
                <button
                  onClick={onShowVideo}
                  className="flex items-center gap-1 text-sm text-gray-600 hover:text-gray-800 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>Video</span>
                </button>
              </>
            )}
          </div>
          
          <div className="hidden print:block mt-2 text-xs text-gray-600">
            {product.description || product.why_needed || 'Essential roofing component for system integrity.'}
          </div>
        </div>
      </div>
    </div>
  );
}