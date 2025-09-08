// app/package-overview/[token]/[packageId]/components/ImageGallery.tsx
'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, Image as ImageIcon } from 'lucide-react';

interface ImageGalleryProps {
  images: string[];
  packageName: string;
}

export function ImageGallery({ images, packageName }: ImageGalleryProps) {
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  
  // Default placeholder images
  const defaultImages = [
    '/api/placeholder/600/600',
    '/api/placeholder/600/600',
    '/api/placeholder/600/600',
    '/api/placeholder/600/600',
  ];
  
  const displayImages = images && images.length > 0 ? images : defaultImages;

  const handleSwipe = (direction: 'left' | 'right') => {
    if (displayImages.length <= 1) return;
    
    if (direction === 'left') {
      setActiveImageIndex((prev) => (prev + 1) % displayImages.length);
    } else {
      setActiveImageIndex((prev) => (prev - 1 + displayImages.length) % displayImages.length);
    }
  };

  return (
    <div>
      {/* Main Image - Changed mb-4 to mb-2 sm:mb-4 for 0.5rem on mobile, 1rem on desktop */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden mb-2 sm:mb-4 print:shadow-none print:border print:border-gray-300">
        <div 
          className="relative aspect-square bg-gray-200 print:aspect-auto print:h-64"
          onTouchStart={(e) => {
            const touch = e.touches[0];
            const startX = touch.clientX;
            let endX = startX;
            
            const handleTouchMove = (e: TouchEvent) => {
              endX = e.touches[0].clientX;
            };
            
            const handleTouchEnd = () => {
              const diff = startX - endX;
              const threshold = 50;
              
              if (Math.abs(diff) > threshold && displayImages.length > 1) {
                handleSwipe(diff > 0 ? 'left' : 'right');
              }
              
              document.removeEventListener('touchmove', handleTouchMove);
              document.removeEventListener('touchend', handleTouchEnd);
            };
            
            document.addEventListener('touchmove', handleTouchMove);
            document.addEventListener('touchend', handleTouchEnd);
          }}
        >
          {displayImages.length > 0 ? (
            <>
              <img
                src={displayImages[activeImageIndex]}
                alt={`${packageName} - Image ${activeImageIndex + 1}`}
                className="w-full h-full object-cover print:object-contain"
              />
              
              {/* Navigation buttons */}
              {displayImages.length > 1 && (
                <>
                  <button
                    onClick={() => handleSwipe('right')}
                    className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white rounded-full p-2 shadow-md transition-colors no-print"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => handleSwipe('left')}
                    className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white rounded-full p-2 shadow-md transition-colors no-print"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
              
              {/* Image counter */}
              {displayImages.length > 1 && (
                <div className="absolute bottom-4 right-4 bg-black/50 text-white text-sm px-2 py-1 rounded no-print">
                  {activeImageIndex + 1} / {displayImages.length}
                </div>
              )}
            </>
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-400">
              <ImageIcon className="w-20 h-20" />
            </div>
          )}
        </div>
      </div>

      {/* Thumbnail Gallery */}
      {displayImages.length > 1 && (
        <div className="relative no-print">
          <div className="overflow-hidden">
            <div 
              className="flex gap-2 transition-transform duration-300 ease-in-out"
              style={{
                transform: `translateX(-${Math.floor(activeImageIndex / 4) * 100}%)`
              }}
            >
              {displayImages.map((img, index) => (
                <button
                  key={index}
                  onClick={() => setActiveImageIndex(index)}
                  className={`relative flex-shrink-0 w-[calc(25%-6px)] aspect-square rounded-lg overflow-hidden border-2 transition-all ${
                    activeImageIndex === index ? 'border-blue-500' : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <img
                    src={img}
                    alt={`Thumbnail ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                  {images && images.length > 0 && index === 0 && (
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent flex items-end p-1">
                      <span className="text-white text-xs font-medium">Primary</span>
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Print view - show all images */}
      <div className="hidden print-only">
        {displayImages.length > 1 && (
          <div className="grid grid-cols-3 gap-2 mt-4">
            {displayImages.slice(1).map((img, index) => (
              <img
                key={index + 1}
                src={img}
                alt={`${packageName} - Image ${index + 2}`}
                className="w-full aspect-square object-cover border border-gray-300"
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}