// app/package-overview/[token]/[packageId]/components/Specifications.tsx
import { Clock, Droplets, Wind, Shield, Home, Palette } from 'lucide-react';
import { Package, Product } from '../types';
import { useState, useEffect } from 'react';

interface SpecificationsProps {
  packageData: Package;
  products?: Product[];
}

export function Specifications({ packageData, products }: SpecificationsProps) {
  const [colorCount, setColorCount] = useState<number | null>(null);
  
  useEffect(() => {
    const fetchColorCount = async () => {
      if (!products || products.length === 0) {
        console.log('No products provided to Specifications');
        return;
      }
      
      console.log('Products in Specifications:', products);
      
      // Find shingle product - check both 'Shingle' and 'shingle'
      const shingleProduct = products.find(p => {
        const category = p.category?.toLowerCase();
        console.log(`Product ${p.name} category:`, p.category, 'matches shingle?', category === 'shingle');
        return category === 'shingle';
      });
      
      console.log('Found shingle product:', shingleProduct);
      
      if (shingleProduct && shingleProduct.product_id) {
        try {
          // Use product_id instead of id based on the structure
          const productId = shingleProduct.product_id || shingleProduct.id;
          console.log('Fetching variants for product ID:', productId);
          
          const response = await fetch(`/api/admin/products/${productId}/variants`);
          console.log('Variants API response status:', response.status);
          
          if (response.ok) {
            const variants = await response.json();
            console.log('Variants fetched:', variants);
            // Set the count of variants
            setColorCount(variants.length || 0);
          } else {
            console.error('Failed to fetch variants, status:', response.status);
            // Try to get response text for debugging
            const errorText = await response.text();
            console.error('Error response:', errorText);
            setColorCount(0);
          }
        } catch (error) {
          console.error('Error fetching color variants:', error);
          setColorCount(0);
        }
      } else {
        console.log('No shingle product found or missing product_id');
        setColorCount(0);
      }
    };
    
    fetchColorCount();
  }, [products]);

  return (
    <div className="bg-white rounded-lg shadow-md p-6 mb-6 print:shadow-none print:border print:border-gray-300 print:p-4">
      <h3 className="font-semibold text-gray-900 mb-3">Key Specifications</h3>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex items-center">
          <Clock className="w-5 h-5 text-gray-400 mr-2" />
          <div>
            <div className="text-xs text-gray-500">Warranty Length</div>
            <div className="font-semibold">{packageData.warranty}</div>
          </div>
        </div>
        <div className="flex items-center">
          <Droplets className="w-5 h-5 text-gray-400 mr-2" />
          <div>
            <div className="text-xs text-gray-500">Algae Resistance</div>
            <div className="font-semibold">{packageData.algae_protection || '10 Years'}</div>
          </div>
        </div>
        <div className="flex items-center">
          <Wind className="w-5 h-5 text-gray-400 mr-2" />
          <div>
            <div className="text-xs text-gray-500">Wind Rating</div>
            <div className="font-semibold">{packageData.wind_rating || '110 mph'}</div>
          </div>
        </div>
        <div className="flex items-center">
          <Shield className="w-5 h-5 text-gray-400 mr-2" />
          <div>
            <div className="text-xs text-gray-500">Hail Rating</div>
            <div className="font-semibold">{packageData.hail_rating || 'Class 2'}</div>
          </div>
        </div>
        <div className="flex items-center">
          <Home className="w-5 h-5 text-gray-400 mr-2" />
          <div>
            <div className="text-xs text-gray-500">Est. Life Span</div>
            <div className="font-semibold">{packageData.est_lifespan || '25-30 Years'}</div>
          </div>
        </div>
        <div className="flex items-center">
          <Palette className="w-5 h-5 text-gray-400 mr-2" />
          <div>
            <div className="text-xs text-gray-500">Colors Available</div>
            <div className="font-semibold">
              {colorCount !== null ? (colorCount > 0 ? colorCount : 'Multiple') : 'Loading...'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}