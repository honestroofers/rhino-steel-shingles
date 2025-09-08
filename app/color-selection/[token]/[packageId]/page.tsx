'use client'

import { use } from 'react';
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import UniversalHeader from '@/app/components/UniversalHeader';
import { ArrowLeft, ArrowRight, Check, Palette, Info, HelpCircle, X, Expand } from 'lucide-react'

interface Product {
  id: string
  name: string
  category: string
  sku: string
  image_url?: string
  brand?: string
}

interface ColorVariant {
  id: string
  parent_product_id: string
  color_name: string
  sku: string
  image_url?: string
  is_popular?: boolean
}

interface PackageProduct {
  id: string
  product_id: string
  package_id: string
  product: Product
}

interface Package {
  id: string
  brand: string
  line: string
  price: number
}

interface ColorSelection {
  productId: string
  variantId: string
  colorName: string
}

interface ImageModalProps {
  isOpen: boolean
  onClose: () => void
  imageUrl: string
  colorName: string
  productName: string
  sku: string
  productId: string
  variantId: string
  onSelectAndContinue: (productId: string, variantId: string, colorName: string) => void
}

// Image Modal Component
function ImageModal({ isOpen, onClose, imageUrl, colorName, productName, sku, productId, variantId, onSelectAndContinue }: ImageModalProps) {
  if (!isOpen) return null;

  const handleSelectColor = () => {
    onSelectAndContinue(productId, variantId, colorName);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-lg max-w-3xl w-full max-h-[90vh] overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">{productName}</h3>
            <p className="text-sm text-gray-600">{colorName} • {sku}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>
        <div className="p-4">
          <img
            src={imageUrl}
            alt={colorName}
            className="w-full h-auto max-h-[60vh] object-contain"
          />
          <button
            onClick={handleSelectColor}
            className="w-full mt-4 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            Select Color
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ColorSelectionPage({ params }: { params: Promise<{ token: string; packageId: string }> }) {
  const { token, packageId } = use(params);
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [packageData, setPackageData] = useState<Package | null>(null)
  const [productsWithVariants, setProductsWithVariants] = useState<{
    product: Product
    variants: ColorVariant[]
  }[]>([])
  const [colorSelections, setColorSelections] = useState<ColorSelection[]>([])
  const [saving, setSaving] = useState(false)
  const [quote, setQuote] = useState<any>(null)
  const [showTips, setShowTips] = useState(false)
  const [imageModal, setImageModal] = useState<{
    isOpen: boolean
    imageUrl: string
    colorName: string
    productName: string
    sku: string
    productId: string
    variantId: string
  }>({
    isOpen: false,
    imageUrl: '',
    colorName: '',
    productName: '',
    sku: '',
    productId: '',
    variantId: ''
  })

  // Only show shingle color selection
  const variantCategories = ['Shingle']

  useEffect(() => {
    fetchData()
    fetchQuoteData()
  }, [packageId, token])

  const fetchQuoteData = async () => {
    try {
      const response = await fetch(`/api/status/${token}`);
      if (response.ok) {
        const data = await response.json();
        setQuote(data);
      }
    } catch (error) {
      console.error('Error fetching quote data:', error);
    }
  };

  const fetchData = async () => {
    try {
      // Fetch package details with products using the new API
      const packageRes = await fetch(`/api/packages/${packageId}/products`)
      if (!packageRes.ok) throw new Error('Failed to fetch package')
      const response = await packageRes.json()
      console.log('Full API response:', response)

      // Handle the new API structure
      let packageInfo, products;
      
      if (response.id && response.products) {
        // New API structure - package with nested products
        packageInfo = {
          id: response.id,
          brand: response.brand,
          line: response.line,
          price: response.price
        }
        products = response.products;
        setPackageData(packageInfo)
      } else if (Array.isArray(response)) {
        // Old API structure fallback
        console.error('Received old API structure, expecting new structure')
        setLoading(false)
        return
      } else {
        throw new Error('Unexpected API response structure')
      }

      console.log('Package data:', packageInfo)
      console.log('Products:', products)

      // Filter products that support variants by matching categories
      const variantProducts = products.filter((product: any) => {
        const productCategory = product.category || ''
        return variantCategories.includes(productCategory)
      })
      
      console.log('Filtered variant products:', variantProducts)
      console.log('Categories being checked:', variantCategories)

      // Fetch variants for each product
      const productsWithVariantsData = await Promise.all(
        variantProducts.map(async (product: any) => {
          try {
            const variantsRes = await fetch(`/api/admin/products/${product.id}/variants`)
            let variants = variantsRes.ok ? await variantsRes.json() : []
            
            // DEBUG: Log fetched variants
            console.log(`=== VARIANTS FETCHED for product ${product.id} (${product.name}) ===`);
            console.log('Raw variants from API:', variants);
            console.log('Variant IDs:', variants.map((v: any) => ({ id: v.id, name: v.color_name })));
            
            // Sort variants: popular ones first, then others
            variants.sort((a: any, b: any) => {
              if (a.is_popular && !b.is_popular) return -1;
              if (!a.is_popular && b.is_popular) return 1;
              return 0;
            });
            
            // Add "Undecided" option at the beginning
            variants.unshift({
              id: `${product.id}-undecided`,
              parent_product_id: product.id,
              color_name: 'Undecided - Will Choose at Inspection',
              sku: 'TBD',
              is_undecided: true
            })
            
            console.log('Variants after adding undecided:', variants.map((v: any) => v.id));
            
            return { 
              product: {
                id: product.id,
                name: product.name,
                category: product.category,
                sku: product.sku,
                image_url: product.image_url,
                brand: product.brand
              }, 
              variants 
            }
          } catch (error) {
            console.error(`Error fetching variants for product ${product.id}:`, error)
            return { product, variants: [] }
          }
        })
      )
      console.log('Products with variants data:', productsWithVariantsData)

      // Filter out products with no variants
      const filteredProducts = productsWithVariantsData.filter(p => p.variants.length > 0)
      setProductsWithVariants(filteredProducts)
      console.log('Final filtered products:', filteredProducts)
      console.log('Number of products with variants:', filteredProducts.length)

      // If no products with variants, redirect immediately to quote review
      if (filteredProducts.length === 0) {
        console.log('No products with color variants found, redirecting to quote review')
        router.push(`/quote-review/${token}`)
        return
      }

      // Initialize selections with "Undecided" as default for all products
      const initialSelections = filteredProducts.map(({ product, variants }) => {
        const undecidedVariant = variants.find((v: any) => v.is_undecided) || variants[0]
        
        return {
          productId: product.id,
          variantId: undecidedVariant.id,
          colorName: undecidedVariant.color_name
        }
      })
      console.log('Initial selections set to:', initialSelections);
      setColorSelections(initialSelections)

    } catch (error) {
      console.error('Error fetching data:', error)
      alert('Failed to load color options. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleColorSelect = (productId: string, variantId: string, colorName: string) => {
    console.log('=== COLOR SELECTED ===');
    console.log('Product ID:', productId);
    console.log('Variant ID:', variantId);
    console.log('Color Name:', colorName);
    
    setColorSelections(prev => {
      const existing = prev.find(s => s.productId === productId)
      if (existing) {
        const updated = prev.map(s => 
          s.productId === productId 
            ? { ...s, variantId, colorName }
            : s
        )
        console.log('Updated selections:', updated);
        return updated;
      } else {
        const newSelections = [...prev, { productId, variantId, colorName }];
        console.log('New selections:', newSelections);
        return newSelections;
      }
    })
  }

  const handleImageClick = (e: React.MouseEvent, imageUrl: string, colorName: string, productName: string, sku: string, productId: string, variantId: string) => {
    e.stopPropagation(); // Prevent triggering the color selection
    setImageModal({
      isOpen: true,
      imageUrl,
      colorName,
      productName,
      sku,
      productId,
      variantId
    });
  }

  const closeImageModal = () => {
    setImageModal({
      isOpen: false,
      imageUrl: '',
      colorName: '',
      productName: '',
      sku: '',
      productId: '',
      variantId: ''
    });
  }

  const handleSelectAndContinue = async (productId: string, variantId: string, colorName: string) => {
  // Close the modal first
  closeImageModal();
  
  // Update the selection
  setColorSelections(prev => {
    const updated = prev.map(s => 
      s.productId === productId 
        ? { ...s, variantId, colorName }
        : s
    );
    
    // Save immediately with the updated selections
    setSaving(true);
    
    // Create color selections object with the updated data
    const colorSelectionsObject = updated.reduce((acc, selection) => {
      acc[selection.productId] = selection.variantId;
      return acc;
    }, {} as Record<string, string>);

    console.log('=== SAVING FROM MODAL ===');
    console.log('Updated selections:', updated);
    console.log('Color selections object to save:', colorSelectionsObject);

    // Save and navigate
    fetch('/api/save-color-selections', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: token,
        packageId: packageId,
        colorSelections: colorSelectionsObject
      })
    })
    .then(response => response.json())
    .then(responseData => {
      console.log('API Response:', responseData);
      setSaving(false);
      router.push(`/quote-review/${token}`);
    })
    .catch(error => {
      console.error('Error saving selections:', error);
      alert('Failed to save color selections. Please try again.');
      setSaving(false);
    });
    
    return updated;
  });
}

  const handleContinue = async () => {
    setSaving(true)
    try {
      console.log('=== SAVING COLOR SELECTIONS ===');
      console.log('Current colorSelections state:', colorSelections);
      
      // Create color selections object mapping product IDs to variant IDs
      const colorSelectionsObject = colorSelections.reduce((acc, selection) => {
        acc[selection.productId] = selection.variantId
        return acc
      }, {} as Record<string, string>)

      console.log('Color selections object to save:', colorSelectionsObject);
      console.log('Token:', token);
      console.log('Package ID:', packageId);

      // Save color selections to the quote
      const response = await fetch('/api/save-color-selections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: token,
          packageId: packageId,
          colorSelections: colorSelectionsObject
        })
      })

      const responseData = await response.json();
      console.log('API Response:', responseData);

      if (!response.ok) {
        console.error('API Error:', responseData);
        throw new Error('Failed to save selections')
      }

      // Navigate to quote review
      router.push(`/quote-review/${token}`)
    } catch (error) {
      console.error('Error saving selections:', error)
      alert('Failed to save color selections. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const getSelectedVariant = (productId: string) => {
    const selection = colorSelections.find(s => s.productId === productId)
    return selection?.variantId
  }

  const handleHeaderStepClick = (stepNumber: number) => {
    switch(stepNumber) {
      case 1:
        // Get Started - go to quote builder step 1
        router.push(`/quote-builder/${token}?step=1`);
        break;
      case 2:
        // Select Package - go to quote builder step 2
        router.push(`/quote-builder/${token}?step=2`);
        break;
      case 3:
        // Package Details - go back to package overview
        router.push(`/package-overview/${token}/${packageId}?from=color-selection`);
        break;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading color options...</p>
        </div>
      </div>
    )
  }

  // If no products with variants, show loading while redirecting
  if (productsWithVariants.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Preparing your quote review...</p>
        </div>
      </div>
    )
  }

  return (
    <>
      {/* Universal Header */}
      {quote && (
        <UniversalHeader 
          currentStep="color-selection"
          customerName={`${quote.first_name} ${quote.last_name}`}
          customerAddress={`${quote.street}, ${quote.city}, ${quote.state} ${quote.zip}`}
          token={token}
          onStepClick={handleHeaderStepClick}
        />
      )}
      
      <div className="min-h-screen bg-gray-50">
        {/* Main Content */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
          {/* Page Title */}
          <div className="mb-4 sm:mb-6">
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900">Select Your Shingle Color</h1>
            <p className="text-sm text-gray-600 mt-1">
              Choose the color for your roof shingles
            </p>
          </div>

          {/* Sample Notice */}
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-4 sm:mb-6">
            <div className="flex items-start">
              <Info className="h-5 w-5 text-amber-600 mr-3 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <p className="text-sm text-amber-800 font-medium mb-1">Physical Samples Available</p>
                <p className="text-sm text-amber-700">
                  Don't worry about making a final decision now. Your inspector will bring physical shingle samples to your pre-installation inspection so you can see the actual colors and textures before making your final choice.
                </p>
              </div>
            </div>
          </div>

          {/* Color Selection for Each Product */}
          <div className="space-y-4 sm:space-y-6">
            {productsWithVariants.map(({ product, variants }) => (
              <div key={product.id} className="bg-white rounded-lg shadow-sm border overflow-hidden">
                <div className="bg-gray-50 px-4 sm:px-6 py-3 sm:py-4 border-b">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                      <h3 className="text-base sm:text-lg font-semibold text-gray-900">{product.name}</h3>
                      <p className="text-sm text-gray-600">Select your shingle color</p>
                    </div>
                    <div className="flex items-center text-sm text-gray-600">
                      <Palette className="h-4 w-4 mr-1" />
                      {variants.length} colors available
                    </div>
                  </div>
                </div>

                <div className="p-4 sm:p-6">
                  {/* Updated grid: Mobile: 2 columns, Tablet/Desktop: 4 columns */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                    {variants.map((variant: any) => {
                      const isSelected = getSelectedVariant(product.id) === variant.id
                      const isPopular = variant.is_popular || false
                      const isUndecided = variant.is_undecided || false
                      
                      return (
                        <button
                          key={variant.id}
                          onClick={() => handleColorSelect(product.id, variant.id, variant.color_name)}
                          className={`relative rounded-lg border-2 p-2 sm:p-3 transition-all ${
                            isSelected 
                              ? 'border-blue-600 shadow-lg ring-2 ring-blue-200' 
                              : 'border-gray-200 hover:border-gray-300'
                          } ${isUndecided ? 'border-dashed' : ''}`}
                        >
                          {/* Popular Badge - Smaller on mobile */}
                          {isPopular && !isUndecided && (
                            <div className="absolute -top-1 -left-1 sm:-top-2 sm:-left-2 bg-orange-500 text-white text-xs font-semibold px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full z-10">
                              Popular
                            </div>
                          )}
                          
                          {/* Selection indicator - Smaller on mobile */}
                          {isSelected && (
                            <div className="absolute -top-1 -right-1 sm:-top-2 sm:-right-2 w-5 h-5 sm:w-6 sm:h-6 bg-blue-600 rounded-full flex items-center justify-center z-10">
                              <Check className="h-3 w-3 sm:h-4 sm:w-4 text-white" />
                            </div>
                          )}

                          {/* Color image or Undecided placeholder */}
                          <div className="aspect-square mb-2 bg-gray-100 rounded overflow-hidden relative group">
                            {isUndecided ? (
                              <div className="w-full h-full flex items-center justify-center bg-gray-50">
                                <div className="text-center p-2">
                                  <HelpCircle className="h-8 w-8 sm:h-10 sm:w-10 text-gray-400 mx-auto mb-1" />
                                  <p className="text-xs text-gray-500">Choose at inspection</p>
                                </div>
                              </div>
                            ) : variant.image_url ? (
                              <>
                                <img
                                  src={variant.image_url}
                                  alt={variant.color_name}
                                  className="w-full h-full object-cover"
                                />
                                {/* Expand icon on hover */}
                                <div 
                                  className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all duration-200 flex items-center justify-center"
                                  onClick={(e) => handleImageClick(e, variant.image_url, variant.color_name, product.name, variant.sku, product.id, variant.id)}
                                >
                                  <Expand className="h-6 w-6 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                                </div>
                              </>
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <div className="w-12 h-12 sm:w-16 sm:h-16 bg-gray-300 rounded"></div>
                              </div>
                            )}
                          </div>

                          {/* Color name - Smaller text on mobile */}
                          <p className={`text-xs sm:text-sm font-medium text-gray-900 text-center leading-tight ${
                            isUndecided ? 'text-gray-600' : ''
                          }`}>
                            {isUndecided ? 'Undecided' : variant.color_name}
                          </p>
                          {!isUndecided && (
                            <p className="text-xs text-gray-500 text-center mt-0.5 sm:mt-1 hidden sm:block">
                              {variant.sku}
                            </p>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Selected Color Summary - Simplified for single selection */}
          {productsWithVariants.length > 0 && (
            <div className="mt-6 sm:mt-8 bg-blue-50 rounded-lg p-4 sm:p-6">
              <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-3">Your Shingle Color Selection</h3>
              {productsWithVariants.map(({ product }) => {
                const selection = colorSelections.find(s => s.productId === product.id)
                const variant = product && selection ? 
                  productsWithVariants
                    .find(p => p.product.id === product.id)
                    ?.variants.find(v => v.id === selection.variantId)
                  : null

                return (
                  <div key={product.id} className="flex items-center space-x-3 bg-white rounded-lg p-3">
                    {variant?.image_url && !variant.is_undecided ? (
                      <img
                        src={variant.image_url}
                        alt={variant.color_name}
                        className="w-12 h-12 sm:w-16 sm:h-16 rounded object-cover flex-shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 sm:w-16 sm:h-16 bg-gray-200 rounded flex-shrink-0 flex items-center justify-center">
                        {variant?.is_undecided && <HelpCircle className="h-6 w-6 text-gray-400" />}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm sm:text-base font-medium text-gray-900">Shingle Color</p>
                      <p className="text-sm sm:text-base text-gray-600">{selection?.colorName || 'Not selected'}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* Navigation Buttons - Mobile Optimized */}
          <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row gap-3 sm:justify-between">
            <button
              onClick={() => router.back()}
              className="w-full sm:w-auto px-4 sm:px-6 py-2.5 sm:py-3 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors flex items-center justify-center"
            >
              <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5 mr-2" />
              Back to Package
            </button>
            <button
              onClick={handleContinue}
              disabled={saving || colorSelections.length === 0}
              className="w-full sm:w-auto px-4 sm:px-6 py-2.5 sm:py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {saving ? 'Saving...' : 'Continue to Review'}
              <ArrowRight className="h-4 w-4 sm:h-5 sm:w-5 ml-2" />
            </button>
          </div>
        </div>
      </div>

      {/* Image Modal */}
      <ImageModal
        isOpen={imageModal.isOpen}
        onClose={closeImageModal}
        imageUrl={imageModal.imageUrl}
        colorName={imageModal.colorName}
        productName={imageModal.productName}
        sku={imageModal.sku}
        productId={imageModal.productId}
        variantId={imageModal.variantId}
        onSelectAndContinue={handleSelectAndContinue}
      />
    </>
  );
}