// app/dashboard/[token]/quote/page.tsx

'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import UniversalHeader from '@/app/components/UniversalHeader';
import { Calendar, FileText, Shield, CheckCircle } from 'lucide-react';
import { QUOTE_STATUSES, getQuoteStatus } from '@/lib/constants';

// Import components from quote-review
import MeasurementDisplay from '../../../quote-builder/[token]/components/measurements/MeasurementDisplay';
import MeasurementInfoModal from '../../../quote-builder/[token]/components/modals/MeasurementInfoModal';
import AdminResponseModal from '../../../quote-builder/[token]/components/modals/AdminResponseModal';
import GarageInclusionModal from '../../../quote-builder/[token]/components/modals/GarageInclusionModal';
import SkylightReplacementModal from '../../../quote-builder/[token]/components/modals/SkylightReplacementModal';
import { WhatsIncluded } from '../../../quote-review/[token]/components/WhatsIncluded';
import { JobSummary } from '../../../quote-review/[token]/components/JobSummary';
import { PackageSummary } from '../../../quote-review/[token]/components/PackageSummary';
import { ProductSelections } from '../../../quote-review/[token]/components/ProductSelections';
import { ServicesSummary } from '../../../quote-review/[token]/components/ServicesSummary';
import { PricingSummary } from '../../../quote-review/[token]/components/PricingSummary';
import { QuoteActions } from '../../../quote-review/[token]/components/QuoteActions';
import { WarrantyInformation } from '../../../quote-review/[token]/components/WarrantyInformation';
import { calculateTotalSquares } from '../../../quote-review/[token]/utils/calculations';
import { ContractApprovalModal } from './components/ContractApprovalModal';

// Import types
import { Quote, PackageWithRelations, Product } from '../../../quote-review/[token]/types';

export default function DashboardQuotePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const router = useRouter();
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
  const [showContractModal, setShowContractModal] = useState(false);
  const [storedTotal, setStoredTotal] = useState(0);

  useEffect(() => {
    if (token) {
      fetchQuoteData();
    }
  }, [token]);

  // Add useEffect to fetch stored total
  useEffect(() => {
    const fetchStoredTotal = async () => {
      if (!token || !packageData?.id) return;
      
      try {
        const response = await fetch('/api/get-package-calculations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token })
        });

        if (response.ok) {
          const data = await response.json();
          const packageCalc = data.calculations[packageData.id];
          if (packageCalc?.total_cost) {
            setStoredTotal(parseFloat(packageCalc.total_cost));
          }
        }
      } catch (error) {
        console.error('Error fetching stored total:', error);
      }
    };

    fetchStoredTotal();
  }, [token, packageData?.id]);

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
                    allProductsWithVariants.push(...variants);
                  }
                } catch (error) {
                  console.error(`Error fetching variants for product ${parentId}:`, error);
                }
              }
              
              setAllProducts(allProductsWithVariants);
              
              // Map color selections to actual products
              const selectedProductsList: Product[] = [];
              for (const [productId, variantId] of Object.entries(quoteData.color_selections)) {
                const product = allProductsWithVariants.find((p: Product) => p.id === variantId);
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

  // Updated to show contract modal instead of simple confirm
  const handleApproveQuote = () => {
    setShowContractModal(true);
  };

  // Handle the actual approval after contract is signed
  const handleContractApproval = async (signatureData: {
    customerName: string;
    signature: string;
    timestamp: string;
    ipAddress?: string;
  }) => {
    try {
      const response = await fetch('/api/approve-quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          token,
          signature_data: signatureData
        }),
      });

      if (response.ok) {
        setShowContractModal(false);
        alert('Thank you for approving your quote! We will contact you shortly to schedule the installation.');
        await fetchQuoteData();
      } else {
        alert('Failed to approve quote. Please try again or contact us for assistance.');
      }
    } catch (error) {
      console.error('Error approving quote:', error);
      alert('An error occurred. Please try again.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error || !quote) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600">{error || 'Quote not found'}</p>
          <button onClick={() => router.push('/')} className="mt-4 text-blue-600 hover:underline">
            Return to Home
          </button>
        </div>
      </div>
    );
  }

  const totalSquares = calculateTotalSquares(quote);
  const quoteStatus = getQuoteStatus(quote);
  const isFinalQuote = quoteStatus === QUOTE_STATUSES.QUOTE_FINALIZED;
  const isQuoteApproved = quoteStatus === QUOTE_STATUSES.QUOTE_APPROVED;

  const navigationItems = [
    { href: `/dashboard/${token}/appointments`, label: 'Appointments', icon: Calendar, active: false },
    { href: `/dashboard/${token}/quote`, label: 'Quote', icon: FileText, active: true },
    { href: `/dashboard/${token}/warranty`, label: 'Warranty', icon: Shield, active: false },
  ];

  return (
    <>
      {/* Universal Header without progress bar */}
      <UniversalHeader 
        customerName={`${quote.first_name} ${quote.last_name}`}
        customerAddress={`${quote.street}, ${quote.city}, ${quote.state} ${quote.zip}`}
        token={token}
        hideProgress={true}
      />

      {/* Navigation Bar - Mobile Optimized */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex justify-center space-x-6 sm:space-x-12 overflow-x-auto">
            {navigationItems.map((item) => {
              const Icon = item.icon;
              return item.active ? (
                <div
                  key={item.href}
                  className="border-b-2 border-blue-600 text-blue-600 inline-flex items-center px-1 pt-3 pb-2 sm:pt-4 sm:pb-3 text-xs sm:text-sm font-medium whitespace-nowrap"
                >
                  <Icon className="w-3.5 sm:w-4 h-3.5 sm:h-4 mr-1.5 sm:mr-2" />
                  {item.label}
                </div>
              ) : (
                <Link
                  key={item.href}
                  href={item.href}
                  className="border-b-2 border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 inline-flex items-center px-1 pt-3 pb-2 sm:pt-4 sm:pb-3 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
                >
                  <Icon className="w-3.5 sm:w-4 h-3.5 sm:h-4 mr-1.5 sm:mr-2" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Main Content - Mobile Optimized */}
      <div className={`min-h-screen bg-gray-50 py-4 sm:py-8 ${isFinalQuote && !isQuoteApproved ? 'pb-20 lg:pb-8' : ''}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Title and Status Banner */}
          <div className="mb-4 sm:mb-8">
            {isFinalQuote && !isQuoteApproved && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
                <div className="flex items-start">
                  <CheckCircle className="w-5 h-5 text-green-600 mr-3 flex-shrink-0 mt-0.5" />
                  <div>
                    <h2 className="text-lg font-semibold text-green-900">Your Final Quote is Ready!</h2>
                    <p className="text-sm text-green-700 mt-1">
                      We've completed your inspection and incorporated all findings into this final quote. 
                      This quote includes all necessary materials, labor, and warranties for your roof replacement.
                    </p>
                  </div>
                </div>
              </div>
            )}
            
            {isQuoteApproved && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                <div className="flex items-start">
                  <CheckCircle className="w-5 h-5 text-blue-600 mr-3 flex-shrink-0 mt-0.5" />
                  <div>
                    <h2 className="text-lg font-semibold text-blue-900">Final Quote Signed & Approved</h2>
                    <p className="text-sm text-blue-700 mt-1">
                      Thank you for approving your quote! Our team will contact you shortly to schedule your roof replacement.
                    </p>
                  </div>
                </div>
              </div>
            )}
            
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
              {isFinalQuote ? 'Final Quote Details' : 'Your Quote Details'}
            </h1>
          </div>

          {/* Measurement Display */}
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
              {/* Pricing Summary - FIRST (same as quote review) */}
              {packageData && (
                <PricingSummary 
                  package={packageData} 
                  totalSquares={totalSquares}
                  quote={quote}
                  hideInspectionSection={true}
                  onTotalCalculated={setStoredTotal}
                />
              )}

              {/* What's Included */}
              <WhatsIncluded quote={quote} />

              {/* Job Summary */}
              <JobSummary 
                summary={quote?.job_summary || "This is a preliminary job summary. Your roofing project will include a complete tear-off of existing materials down to the decking, installation of premium roofing materials, securing all necessary permits, and complete cleanup with disposal of all debris. Our experienced team ensures proper ventilation, weatherproofing, and quality control throughout the project, with all work performed to manufacturer specifications and local building codes. We will update this job summary after our pre-installation inspection with specific details tailored to your home's unique needs and project requirements."}
                previewLength={150}
              />

              {/* Package Summary */}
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

              {/* Services Summary */}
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

            {/* Right Column - Desktop Only */}
            <div className="hidden lg:block lg:sticky lg:top-6 lg:h-fit space-y-4 sm:space-y-6">
              {/* Actions Card - Desktop Only - Enhanced Design */}
              <div className="bg-gradient-to-r from-green-50 to-white border border-green-200 rounded-lg shadow-sm p-6">
                <div className="flex items-start mb-3">
                  <div className="bg-green-600 rounded-full p-2 mr-3">
                    {isQuoteApproved ? (
                      <Calendar className="w-5 h-5 text-white" />
                    ) : isFinalQuote ? (
                      <CheckCircle className="w-5 h-5 text-white" />
                    ) : (
                      <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    )}
                  </div>
                  <div className="flex-1">
                    {isQuoteApproved ? (
                      <>
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">Up Next: Scheduling</h3>
                        <p className="text-sm text-gray-700 mb-4">
                          Someone from our team will contact you within 24 hours to schedule your roof replacement.
                        </p>
                      </>
                    ) : isFinalQuote ? (
                      <>
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">Ready to Move Forward?</h3>
                        <p className="text-sm text-gray-700 mb-4">
                          If all materials and scope of work look good on this quote review, proceed to review contract terms and approve your quote.
                        </p>
                      </>
                    ) : (
                      <>
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">Want to Make Changes?</h3>
                        <p className="text-sm text-gray-700 mb-4">
                          If you'd like to change your material or package selection, click the edit selections button below.
                        </p>
                      </>
                    )}
                  </div>
                </div>
                <div className="space-y-2 sm:space-y-3">
                  {isFinalQuote && !isQuoteApproved && (
                    <button
                      onClick={handleApproveQuote}
                      className="w-full bg-green-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-green-700 transition-colors flex items-center justify-center"
                    >
                      <CheckCircle className="w-5 h-5 mr-2" />
                      Review Terms & Approve
                    </button>
                  )}
                  {isQuoteApproved && (
                    <div className="text-center py-3 px-4 bg-green-50 text-green-700 rounded-lg font-medium flex items-center justify-center">
                      <CheckCircle className="w-5 h-5 mr-2" />
                      Contract Signed ✓
                    </div>
                  )}
                  {!isFinalQuote && !isQuoteApproved && (
                    <button
                      onClick={() => router.push(`/quote-builder/${token}?step=1`)}
                      className="w-full px-3 sm:px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-xs sm:text-sm font-medium"
                    >
                      Edit Selections
                    </button>
                  )}
                </div>
              </div>

              {/* Quote Actions - Still have questions? component - Desktop Only */}
              <QuoteActions 
                quote={quote} 
                packageData={packageData}
                selectedProducts={selectedProducts}
              />
            </div>

            {/* Mobile-only sections - appear after main content on mobile */}
            {/* Warranty Information - Mobile Only */}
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

            {/* Ready to Move Forward - Mobile Only, Second to Last (no button) */}
            {isFinalQuote && !isQuoteApproved && (
              <div className="lg:hidden w-full bg-gradient-to-r from-green-50 to-white border border-green-200 rounded-lg shadow-sm p-6">
                <div className="flex items-start mb-3">
                  <div className="bg-green-600 rounded-full p-2 mr-3">
                    <CheckCircle className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Ready to Move Forward?</h3>
                    <p className="text-sm text-gray-700">
                      If all materials and scope of work look good on this quote review, proceed to review contract terms and approve your quote.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Quote Actions - Mobile Only, Last */}
            <div className="lg:hidden w-full">
              <QuoteActions 
                quote={quote} 
                packageData={packageData}
                selectedProducts={selectedProducts}
              />
            </div>
          </div>
        </div>

        {/* Fixed Bottom Button - Mobile Only - Approve Quote */}
        {isFinalQuote && !isQuoteApproved && (
          <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg lg:hidden z-50">
            <button
              onClick={handleApproveQuote}
              className="w-full bg-green-600 text-white py-4 font-semibold text-base hover:bg-green-700 transition-colors"
            >
              Review Terms & Approve
            </button>
          </div>
        )}

        {/* Push Intercom chat button up on mobile when approve button is showing */}
        <style jsx global>{`
          @media (max-width: 1023px) {
            #intercom-container,
            .intercom-lightweight-app,
            .intercom-launcher,
            .intercom-messenger-frame,
            iframe#intercom-frame {
              bottom: ${isFinalQuote && !isQuoteApproved ? '72px' : '20px'} !important;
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

        {/* Contract Approval Modal - Now uses storedTotal */}
        {showContractModal && (
          <ContractApprovalModal
            isOpen={showContractModal}
            onClose={() => setShowContractModal(false)}
            onApprove={handleContractApproval}
            customerName={`${quote.first_name} ${quote.last_name}`}
            totalAmount={storedTotal || 0}
            quote={quote}
          />
        )}
      </div>
    </>
  );
}