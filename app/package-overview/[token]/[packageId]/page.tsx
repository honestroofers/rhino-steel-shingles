// app/package-overview/[token]/[packageId]/page.tsx
'use client'

import React, { useState, useEffect, use } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import UniversalHeader from '@/app/components/UniversalHeader';
import { ArrowLeft, Printer } from 'lucide-react';

// Import components
import { ImageGallery } from './components/ImageGallery';
import { PackageHeader } from './components/PackageHeader';
import { PriceBreakdown } from './components/PriceBreakdown';
import { Specifications } from './components/Specifications';
import { StandoutFeatures } from './components/StandoutFeatures';
import { WarrantyTabs } from './components/WarrantyTabs';
import { ProductsSection } from './components/ProductsSection';
import { Modals } from './components/Modals';
import { PrintStyles } from './components/PrintStyles';
import { WhatsIncludedWide } from './components/WhatsIncludedWide';

// Import types
import type { Package, PackageProduct, PackageService, Quote } from './types';

export default function PackageOverview({ 
  params 
}: { 
  params: Promise<{ token: string; packageId: string }>
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { token, packageId } = use(params);
  
  // State management
  const [packageData, setPackageData] = useState<Package | null>(null);
  const [products, setProducts] = useState<PackageProduct[]>([]);
  const [services, setServices] = useState<PackageService[]>([]);
  const [loading, setLoading] = useState(true);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [showWhyModal, setShowWhyModal] = useState<PackageProduct | null>(null);
  const [showProductModal, setShowProductModal] = useState<PackageProduct | null>(null);
  const [showVideoModal, setShowVideoModal] = useState<string | null>(null);

  const fromPage = searchParams.get('from') || 'quote-builder';
  const fromStep = searchParams.get('step') || '2';

  useEffect(() => {
    fetchPackageData();
    fetchQuoteData();
  }, [packageId, token]);

  const fetchQuoteData = async () => {
    try {
      const response = await fetch(`/api/status/${token}`);
      if (response.ok) {
        const data = await response.json();
        setQuote({
          first_name: data.first_name,
          last_name: data.last_name,
          street: data.street,
          city: data.city,
          state: data.state,
          zip: data.zip,
          replace_skylights: data.replace_skylights,
          include_garage: data.include_garage,
          measurements: data.measurements,
          garage_measurements: data.garage_measurements
        });
      }
    } catch (error) {
      console.error('Error fetching quote data:', error);
    }
  };

  const fetchPackageData = async () => {
    try {
      const packageResponse = await fetch(`/api/packages/${packageId}/products`);
      
      if (packageResponse.ok) {
        const data = await packageResponse.json();
        
        if (data.id && data.products) {
          setPackageData({
            id: data.id,
            brand: data.brand,
            line: data.line,
            price: data.price,
            warranty: data.warranty,
            description: data.description,
            features: data.features || [],
            categories: data.categories || [],
            active: data.active,
            wind_rating: data.wind_rating,
            hail_rating: data.hail_rating,
            algae_protection: data.algae_protection,
            est_lifespan: data.est_lifespan,
            images: data.images,
            created_at: data.created_at,
            updated_at: data.updated_at,
            material_warranty_summary: data.material_warranty_summary,
            material_warranty_full: data.material_warranty_full,
            material_warranty_document_url: data.material_warranty_document_url,
            workmanship_warranty_years: data.workmanship_warranty_years,
            workmanship_warranty_summary: data.workmanship_warranty_summary,
            workmanship_warranty_full: data.workmanship_warranty_full
          });
          
          const transformedProducts = data.products.map((product: any) => ({
            product_id: product.id,
            product_name: product.name,
            category: product.category || '',
            sku: product.sku,
            unit_of_measure: product.unit_of_measure,
            price_per_unit: product.price_per_unit,
            brand: product.brand,
            description: product.description,
            video_url: product.video_url,
            image_url: product.image_url,
            why_needed: product.why_needed
          }));
          
          setProducts(transformedProducts);
          
          if (data.services) {
            const transformedServices = data.services.map((service: any) => ({
              service_id: service.id,
              service_name: service.service_name,
              category: service.category || '',
              price_per_unit: service.price_per_unit,
              unit_of_measure: service.unit_of_measure
            }));
            setServices(transformedServices);
          }
        }
      }
    } catch (error) {
      console.error('Error fetching package data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleBackNavigation = () => {
    if (fromPage === 'quote-builder') {
      router.push(`/quote-builder/${token}?step=${fromStep}`);
    } else {
      router.back();
    }
  };

  const handleHeaderStepClick = (stepNumber: number) => {
    if (stepNumber === 2) {
      handleBackNavigation();
    } else if (stepNumber === 1) {
      router.push(`/quote-builder/${token}?step=1`);
    }
  };

  const handleSelectPackage = async () => {
  // Just navigate directly without saving anything yet
  router.push(`/color-selection/${token}/${packageId}`);
};

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-md p-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-center text-gray-600">Loading package details...</p>
        </div>
      </div>
    );
  }

  if (!packageData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-md p-8 text-center">
          <h2 className="text-xl font-bold text-gray-900 mb-2">Package Not Found</h2>
          <p className="text-gray-600">Unable to load package information.</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <PrintStyles />
      
      {/* Universal Header */}
      <div className="no-print">
        {quote && (
          <UniversalHeader 
            currentStep="package-overview"
            customerName={`${quote.first_name} ${quote.last_name}`}
            customerAddress={`${quote.street}, ${quote.city}, ${quote.state} ${quote.zip}`}
            token={token}
            onStepClick={handleHeaderStepClick}
          />
        )}
      </div>
      
      <div id="print-content" className="min-h-screen bg-gray-50 print:bg-white">
        {/* Add padding bottom on mobile to account for fixed button */}
        <div className="pb-20 sm:pb-0">
          {/* Print Header */}
          <div className="hidden print-only print-section">
            <div className="flex items-start justify-between border-b-2 border-gray-300 pb-4 mb-6">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Honest Roofers</h1>
                <p className="text-sm text-gray-600 mt-1">Professional Roofing Solutions</p>
                <p className="text-sm text-gray-600">Package Proposal</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold text-gray-900">{new Date().toLocaleDateString()}</p>
                {quote && (
                  <>
                    <p className="text-sm text-gray-700 mt-1">{quote.first_name} {quote.last_name}</p>
                    <p className="text-sm text-gray-600">{quote.street}</p>
                    <p className="text-sm text-gray-600">{quote.city}, {quote.state} {quote.zip}</p>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Modals */}
          <Modals
            showWhyModal={showWhyModal}
            setShowWhyModal={setShowWhyModal}
            showProductModal={showProductModal}
            setShowProductModal={setShowProductModal}
            showVideoModal={showVideoModal}
            setShowVideoModal={setShowVideoModal}
          />

          {/* Back Button and Print Button on Mobile */}
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 no-print">
            <div className="flex items-center justify-between">
              <button
                onClick={handleBackNavigation}
                className="flex items-center text-gray-600 hover:text-gray-900 transition-colors"
              >
                <ArrowLeft className="w-5 h-5 mr-2" />
                Back to Packages
              </button>
              {/* Print button for mobile - visible only on mobile */}
              <button
                onClick={handlePrint}
                className="sm:hidden p-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
                title="Print Package Details"
              >
                <Printer className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8 print:py-0 print:px-0 print:max-w-none">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8 print:grid-cols-2 print:gap-6">
              {/* Left Column - Images */}
              <div>
                <ImageGallery 
                  images={packageData.images || []} 
                  packageName={`${packageData.brand} ${packageData.line}`}
                />
              </div>

              {/* Right Column - Details */}
              <div>
                <PackageHeader
                  brand={packageData.brand}
                  line={packageData.line}
                  onPrint={handlePrint}
                  onSelectPackage={handleSelectPackage}
                  hideSelectButtonOnMobile={true}
                />
                
                <PriceBreakdown 
                  price={packageData.price} 
                  costBreakdown={null}
                  token={token}
                  packageId={packageId}
                  quote={quote}
                />

                <Specifications 
                  packageData={packageData} 
                  products={products}
                />

                <StandoutFeatures features={packageData.features} />
              </div>
            </div>

            {/* Full Width Sections */}
            <WarrantyTabs packageData={packageData} />
            
            {/* What's Included Section */}
            {quote && (
              <div className="mb-8">
                <WhatsIncludedWide 
                  quote={quote} 
                  packageBrand={packageData?.brand}
                />
              </div>
            )}
            
            <ProductsSection
              products={products}
              onShowWhyModal={setShowWhyModal}
              onShowProductModal={setShowProductModal}
              onShowVideoModal={setShowVideoModal}
              token={token}
              packageId={packageId}
            />

            {/* Action Buttons - Hide on mobile since we have the fixed button */}
            <div className="hidden sm:flex flex-col sm:flex-row gap-4 justify-center no-print">
              <button
                onClick={handlePrint}
                className="flex items-center justify-center gap-2 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition-colors"
              >
                <Printer className="w-5 h-5" />
                Print Package Details
              </button>
              <button
                onClick={handleSelectPackage}
                className="px-8 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
              >
                Continue to Color Selection
              </button>
              <button
                onClick={handleBackNavigation}
                className="px-8 py-3 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition-colors"
              >
                Back to All Packages
              </button>
            </div>
          </div>
        </div>

        {/* Fixed Bottom Button - Mobile Only */}
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg sm:hidden z-50">
          <button
            onClick={handleSelectPackage}
            className="w-full bg-blue-600 text-white py-4 font-semibold text-base hover:bg-blue-700 transition-colors"
          >
            Continue to Color Selection
          </button>
        </div>

        {/* Push Intercom chat button up on mobile */}
        <style jsx global>{`
          @media (max-width: 639px) {
            #intercom-container,
            .intercom-lightweight-app,
            .intercom-launcher,
            .intercom-messenger-frame,
            iframe#intercom-frame {
              bottom: 72px !important;
            }
          }
        `}</style>
      </div>
    </>
  );
}