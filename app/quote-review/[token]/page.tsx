'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import UniversalHeader from '@/app/components/UniversalHeader';
import { CheckCircle, Calendar } from 'lucide-react';
import { Quote, PackageWithRelations, Product } from './types';
import MeasurementDisplay from '../../quote-builder/[token]/components/measurements/MeasurementDisplay';
import MeasurementInfoModal from '../../quote-builder/[token]/components/modals/MeasurementInfoModal';
import AdminResponseModal from '../../quote-builder/[token]/components/modals/AdminResponseModal';
import GarageInclusionModal from '../../quote-builder/[token]/components/modals/GarageInclusionModal';
import SkylightReplacementModal from '../../quote-builder/[token]/components/modals/SkylightReplacementModal';
import { WhatsIncluded } from './components/WhatsIncluded';
import { JobSummary } from './components/JobSummary';
import { PackageSummary } from './components/PackageSummary';
import { ProductSelections } from './components/ProductSelections';
import { ServicesSummary } from './components/ServicesSummary';
import { PricingSummary } from './components/PricingSummary';
import { QuoteActions } from './components/QuoteActions';
import { StatusBanner } from './components/shared/StatusBanner';
import { WarrantyInformation } from './components/WarrantyInformation';
import { ScheduleModal } from './components/modals/ScheduleModal';
import { calculateTotalSquares } from './utils/calculations';

export default function QuoteReviewPage() {
  const params = useParams();
  const router = useRouter();
  const token = params.token as string;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [packageData, setPackageData] = useState<PackageWithRelations | null>(null);
  const [selectedProducts, setSelectedProducts] = useState<Product[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [dismissedResolution, setDismissedResolution] = useState(true);
  const [showMeasurementInfo, setShowMeasurementInfo] = useState<string | null>(null);
  const [showAdminResponse, setShowAdminResponse] = useState(false);
  const [showGarageModal, setShowGarageModal] = useState(false);
  const [showSkylightModal, setShowSkylightModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);

  useEffect(() => {
    if (token) {
      fetchQuoteData();
    }
  }, [token]);

  const fetchQuoteData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch quote details
      const quoteResponse = await fetch(`/api/status/${token}`);
      if (!quoteResponse.ok) {
        throw new Error('Failed to fetch quote');
      }
      const quoteData = await quoteResponse.json();
      setQuote(quoteData);

      // If package is selected, fetch package details with products and services
      if (quoteData.selected_package_id) {
        const packageResponse = await fetch(
          `/api/packages/${quoteData.selected_package_id}/products`
        );
        if (!packageResponse.ok) {
          throw new Error('Failed to fetch package details');
        }
        const packageData = await packageResponse.json();
        setPackageData(packageData);

        // Fetch all products including variants if we have color selections
        if (quoteData.color_selections && Object.keys(quoteData.color_selections).length > 0) {
          try {
            // First, get all products
            const allProductsResponse = await fetch('/api/admin/products');
            if (allProductsResponse.ok) {
              const parentProducts = await allProductsResponse.json();
              
              // Now fetch variants for each parent product that might have them
              const allProductsWithVariants: Product[] = [...parentProducts];
              
              // Get unique parent product IDs from color selections
              const parentProductIds = new Set<string>();
              for (const productId of Object.keys(quoteData.color_selections)) {
                parentProductIds.add(productId);
              }
              
              // Fetch variants for each parent product
              for (const parentId of parentProductIds) {
                try {
                  const variantsResponse = await fetch(`/api/admin/products/${parentId}/variants`);
                  if (variantsResponse.ok) {
                    const variants = await variantsResponse.json();
                    console.log(`Variants for product ${parentId}:`, variants);
                    allProductsWithVariants.push(...variants);
                  }
                } catch (error) {
                  console.error(`Error fetching variants for product ${parentId}:`, error);
                }
              }
              
              console.log('All products with variants:', allProductsWithVariants);
              setAllProducts(allProductsWithVariants);
              
              // Map color selections to actual products
              const selectedProductsList: Product[] = [];
              for (const [productId, variantId] of Object.entries(quoteData.color_selections)) {
                const product = allProductsWithVariants.find((p: Product) => p.id === variantId);
                console.log(`Looking for variant ${variantId}:`, product);
                if (product) {
                  selectedProductsList.push(product);
                }
              }
              setSelectedProducts(selectedProductsList);
            }
          } catch (error) {
            console.error('Error fetching all products:', error);
          }
        }
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      setError(error instanceof Error ? error.message : 'Failed to load quote');
    } finally {
      setLoading(false);
    }
  };

  const handleGarageChoice = async (includeGarage: boolean) => {
    try {
      const response = await fetch('/api/update-garage-inclusion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, include_garage: includeGarage }),
      });

      if (response.ok) {
        // Refresh the quote data
        await fetchQuoteData();
        setShowGarageModal(false);
      } else {
        alert('Failed to save your choice. Please try again.');
      }
    } catch (error) {
      console.error('Error saving garage choice:', error);
      alert('An error occurred. Please try again.');
    }
  };

  const handleSkylightChoice = async (replaceSkylights: boolean) => {
    try {
      const response = await fetch('/api/update-skylight-replacement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, replace_skylights: replaceSkylights }),
      });

      if (response.ok) {
        // Refresh the quote data
        await fetchQuoteData();
        setShowSkylightModal(false);
      } else {
        alert('Failed to save your choice. Please try again.');
      }
    } catch (error) {
      console.error('Error saving skylight choice:', error);
      alert('An error occurred. Please try again.');
    }
  };

  const handleScheduleInspection = () => {
    setShowScheduleModal(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading your quote...</p>
        </div>
      </div>
    );
  }

  if (error || !quote) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error || 'Quote not found'}</p>
          <button
            onClick={() => router.push('/')}
            className="text-blue-600 hover:text-blue-700 underline"
          >
            Return to Home
          </button>
        </div>
      </div>
    );
  }

  const totalSquares = calculateTotalSquares(quote);

  // Handle navigation from header steps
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
        // Package Details - go to package overview
        if (packageData?.id) {
          router.push(`/package-overview/${token}/${packageData.id}?from=quote-review`);
        }
        break;
      case 4:
        // Choose Colors - go to color selection
        if (packageData?.id) {
          router.push(`/color-selection/${token}/${packageData.id}`);
        }
        break;
    }
  };

  return (
    <>
      {/* Universal Header */}
      {quote && (
        <UniversalHeader 
          currentStep="quote-review"
          customerName={`${quote.first_name} ${quote.last_name}`}
          customerAddress={`${quote.street}, ${quote.city}, ${quote.state} ${quote.zip}`}
          token={token}
          onStepClick={handleHeaderStepClick}
        />
      )}
      
      <div className="min-h-screen bg-gray-50">
        {/* Add padding bottom on mobile to account for fixed button */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8 pb-20 sm:pb-6">
          {/* Page Title */}
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-4 sm:mb-6">
            Quote Review
          </h1>

          {/* Measurement Display - Above everything */}
          <div className="mb-4 sm:mb-6 lg:mb-8">
            <MeasurementDisplay
              customerData={quote}
              dismissedResolution={dismissedResolution}
              onDismissResolution={() => setDismissedResolution(true)}
              onShowAdminResponse={() => setShowAdminResponse(true)}
              onReportIssue={() => {/* Handle report issue modal */}}
              onShowInfo={(type) => setShowMeasurementInfo(type)}
              onChangeGarage={() => setShowGarageModal(true)}
              onChangeSkylight={() => setShowSkylightModal(true)}
            />
          </div>

          {/* Mobile Layout: Stack everything vertically */}
          {/* Desktop Layout: Keep the grid */}
          <div className="space-y-4 sm:space-y-6 lg:space-y-0 lg:grid lg:grid-cols-3 lg:gap-8">
            {/* Main Content - Full width on mobile */}
            <div className="lg:col-span-2 space-y-4 sm:space-y-6">
              {/* Pricing Summary - MOVED ABOVE WHAT'S INCLUDED */}
              {packageData && (
                <PricingSummary 
                  package={packageData} 
                  totalSquares={totalSquares}
                  quote={quote}
                  hideInspectionSection={true}  // Hide the entire inspection section on desktop
                  hideScheduleButtonOnMobile={true}  // Hide button on mobile (using fixed button)
                />
              )}

              {/* What's Included */}
              <WhatsIncluded 
                quote={quote} 
                packageBrand={packageData?.brand}
              />

              {/* Job Summary - NEW COMPONENT */}
              <JobSummary 
                summary={quote.job_summary || "Your roofing project includes comprehensive installation of premium materials with professional craftsmanship. Our experienced team will handle all aspects of the installation process, from initial preparation through final cleanup. We ensure proper ventilation, weatherproofing, and quality control throughout the project. All work is performed to manufacturer specifications and local building codes, with regular progress updates and inspections to guarantee the highest standards of workmanship and customer satisfaction."}
                previewLength={150}
              />

              {/* Package Summary - UPDATED WITH NEW PROPS */}
              {packageData && (
                <PackageSummary 
                  package={packageData} 
                  totalSquares={totalSquares}
                  colorSelections={quote.color_selections}
                  allProducts={allProducts}
                  token={token}
                  packageId={packageData.id}
                />
              )}

              {/* Product Selections */}
              {selectedProducts.length > 0 && (
                <ProductSelections 
                  products={selectedProducts} 
                  packageProducts={packageData?.products || []}
                />
              )}

              {/* Services Summary - UPDATED WITH TOKEN AND PACKAGEID */}
              {packageData && packageData.services.length > 0 && (
                <ServicesSummary 
                  services={packageData.services}
                  token={token}
                  packageId={packageData.id}
                />
              )}

              {/* Warranty Information - Only on desktop, moved to after pricing on mobile */}
              <div className="hidden lg:block">
                {packageData && (
                  <WarrantyInformation 
                    materialWarrantyYears={packageData.warranty}
                    materialWarrantySummary={packageData.material_warranty_summary}
                    materialWarrantyFull={packageData.material_warranty_full}
                    materialWarrantyDocumentUrl={packageData.material_warranty_document_url}
                    workmanshipWarrantyYears={packageData.workmanship_warranty_years}
                    workmanshipWarrantySummary={packageData.workmanship_warranty_summary}
                    workmanshipWarrantyFull={packageData.workmanship_warranty_full}
                  />
                )}
              </div>
            </div>

            {/* Pricing & Actions - Full width on mobile, sidebar on desktop */}
            <div className="lg:sticky lg:top-6 lg:h-fit space-y-4 sm:space-y-6">
              {/* Schedule Inspection Card - Desktop Only, Above Pricing */}
              <div className="hidden sm:block bg-gradient-to-r from-blue-50 to-white border border-blue-200 rounded-lg shadow-sm p-6">
                <div className="flex items-start mb-3">
                  <div className="bg-blue-600 rounded-full p-2 mr-3">
                    <CheckCircle className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Ready to Move Forward?</h3>
                    <p className="text-sm text-gray-700 mb-4">
                      Schedule your pre-installation inspection where we'll check for ventilation issues, rotted wood, and other concerns. This helps avoid surprise charges - if no issues are found, your current quote is your final price.
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleScheduleInspection}
                  className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 transition-colors flex items-center justify-center"
                >
                  <Calendar className="w-5 h-5 mr-2" />
                  Schedule Pre-Install Inspection
                </button>
                <p className="text-xs text-gray-500 mt-3 text-center">
                  Booking your pre-installation inspection is not a commitment to this quote. If any additional findings come up during the inspection, we'll update the quote and send you the final version for review and approval.
                </p>
              </div>

              {/* Quote Actions - Made sticky too */}
              <QuoteActions 
                quote={quote} 
                packageData={packageData}
                selectedProducts={selectedProducts}
              />
            </div>

            {/* Mobile-only sections - appear after main content on mobile */}
            {/* Warranty Information - After pricing on mobile only */}
            <div className="lg:hidden w-full">
              {packageData && (
                <WarrantyInformation 
                  materialWarrantyYears={packageData.warranty}
                  materialWarrantySummary={packageData.material_warranty_summary}
                  materialWarrantyFull={packageData.material_warranty_full}
                  materialWarrantyDocumentUrl={packageData.material_warranty_document_url}
                  workmanshipWarrantyYears={packageData.workmanship_warranty_years}
                  workmanshipWarrantySummary={packageData.workmanship_warranty_summary}
                  workmanshipWarrantyFull={packageData.workmanship_warranty_full}
                />
              )}
            </div>

            {/* Ready to Move Forward - Mobile Only, Second to Last */}
            <div className="lg:hidden w-full bg-gradient-to-r from-blue-50 to-white border border-blue-200 rounded-lg shadow-sm p-6">
              <div className="flex items-start mb-3">
                <div className="bg-blue-600 rounded-full p-2 mr-3">
                  <CheckCircle className="w-5 h-5 text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Ready to Move Forward?</h3>
                  <p className="text-sm text-gray-700 mb-4">
                    Schedule your pre-installation inspection where we'll check for ventilation issues, rotted wood, and other concerns. This helps avoid surprise charges - if no issues are found, your current quote is your final price.
                  </p>
                </div>
              </div>
              <p className="text-xs text-gray-500 text-center mb-4">
                Booking your pre-installation inspection is not a commitment to this quote. If any additional findings come up during the inspection, we'll update the quote and send you the final version for review and approval.
              </p>
            </div>

            {/* Still Have Questions - Mobile Only, Last */}
            <div className="lg:hidden w-full">
              <QuoteActions 
                quote={quote} 
                packageData={packageData}
                selectedProducts={selectedProducts}
              />
            </div>
          </div>
        </div>

        {/* Fixed Bottom Button - Mobile Only */}
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg sm:hidden z-50">
          <button
            onClick={handleScheduleInspection}
            className="w-full bg-blue-600 text-white py-4 font-semibold text-base hover:bg-blue-700 transition-colors"
          >
            Schedule Pre-Install Inspection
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

        {/* Measurement Info Modal */}
        {showMeasurementInfo && (
          <MeasurementInfoModal 
            measurementType={showMeasurementInfo}
            onClose={() => setShowMeasurementInfo(null)}
          />
        )}

        {/* Admin Response Modal */}
        {showAdminResponse && quote && (
          <AdminResponseModal
            customerData={quote}
            onClose={() => setShowAdminResponse(false)}
          />
        )}

        {/* Garage Inclusion Modal */}
        <GarageInclusionModal
          isOpen={showGarageModal}
          onClose={() => setShowGarageModal(false)}
          onConfirm={handleGarageChoice}
        />
        
        {/* Skylight Replacement Modal */}
        <SkylightReplacementModal
          isOpen={showSkylightModal}
          onClose={() => setShowSkylightModal(false)}
          onConfirm={handleSkylightChoice}
        />

        {/* Schedule Inspection Modal */}
        {showScheduleModal && (
          <ScheduleModal 
            quote={quote}
            onClose={() => setShowScheduleModal(false)}
          />
        )}
      </div>
    </>
  );
}