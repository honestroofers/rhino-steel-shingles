// app/package-overview/[token]/[packageId]/components/Modals.tsx
import { PackageProduct } from '../types';

interface ModalsProps {
  showWhyModal: PackageProduct | null;
  setShowWhyModal: (product: PackageProduct | null) => void;
  showProductModal: PackageProduct | null;
  setShowProductModal: (product: PackageProduct | null) => void;
  showVideoModal: string | null;
  setShowVideoModal: (url: string | null) => void;
}

export function Modals({
  showWhyModal,
  setShowWhyModal,
  showProductModal,
  setShowProductModal,
  showVideoModal,
  setShowVideoModal
}: ModalsProps) {
  return (
    <>
      {/* Why Do I Need This Modal */}
      {showWhyModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-lg max-w-md w-full max-h-[80vh] overflow-y-auto">
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                {showWhyModal.product_name}
              </h3>
              <p className="text-gray-700 leading-relaxed">
                {showWhyModal.why_needed || `This ${showWhyModal.category || 'component'} is an essential part of your roofing system that ensures proper installation and long-term performance.`}
              </p>
              <button
                onClick={() => setShowWhyModal(null)}
                className="mt-6 w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Product Description Modal */}
      {showProductModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-lg max-w-md w-full max-h-[80vh] overflow-y-auto">
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {showProductModal.product_name}
              </h3>
              {showProductModal.brand && (
                <p className="text-sm text-gray-600 mb-4">by {showProductModal.brand}</p>
              )}
              <div className="space-y-3">
                <div>
                  <h4 className="font-medium text-gray-900 mb-1">Product Description</h4>
                  <p className="text-gray-700 leading-relaxed">
                    {showProductModal.description || 'High-quality roofing component designed for durability and performance.'}
                  </p>
                </div>
                <div>
                  <h4 className="font-medium text-gray-900 mb-1">Specifications</h4>
                  <div className="text-sm text-gray-600 space-y-1">
                    {showProductModal.sku && <p>SKU: {showProductModal.sku}</p>}
                    <p>Price: ${showProductModal.price_per_unit?.toFixed(2) || '0.00'} per {showProductModal.unit_of_measure}</p>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setShowProductModal(null)}
                className="mt-6 w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Video Modal */}
      {showVideoModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden">
            <div className="p-4 border-b flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">Product Video</h3>
              <button
                onClick={() => setShowVideoModal(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="aspect-video bg-black">
              <iframe
                src={showVideoModal}
                className="w-full h-full"
                allowFullScreen
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}