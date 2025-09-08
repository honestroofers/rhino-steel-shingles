// app/quote-builder/[token]/page.tsx
'use client'

import { useState, useEffect, use } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CustomerData, Package, Priority, Color } from './types';

// Import the new universal header
import UniversalHeader from '@/app/components/UniversalHeader';

// Modal imports
import GarageInclusionModal from './components/modals/GarageInclusionModal';
import SkylightReplacementModal from './components/modals/SkylightReplacementModal';
import ReportIssueModal from './components/modals/ReportIssueModal';
import AdminResponseModal from './components/modals/AdminResponseModal';
import MeasurementInfoModal from './components/modals/MeasurementInfoModal';

// Step component imports
import PrioritySelectionStep from './components/steps/PrioritySelectionStep';
import PackageSelectionStep from './components/steps/PackageSelectionStep';
import ColorSelectionStep from './components/steps/ColorSelectionStep';
import ReviewQuoteStep from './components/steps/ReviewQuoteStep';

// Shared component imports
import StatusBanners from './components/shared/StatusBanners';
import MeasurementDisplay from './components/measurements/MeasurementDisplay';
import NavigationButtons from './components/shared/NavigationButtons';

// Utility imports
import { calculateTotal } from './components/utils/calculations';

export default function QuoteBuilder({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // Get initial step from URL parameter
  const initialStep = parseInt(searchParams.get('step') || '1');
  
  // Core state
  const [currentStep, setCurrentStep] = useState(initialStep);
  const [loading, setLoading] = useState(true);
  const [customerData, setCustomerData] = useState<CustomerData | null>(null);
  
  // Selection state
  const [selectedPriority, setSelectedPriority] = useState<Priority | null>(null);
  const [selectedPackage, setSelectedPackage] = useState<Package | null>(null);
  const [selectedColor, setSelectedColor] = useState<Color | null>(null);
  
  // Modal state
  const [showGarageModal, setShowGarageModal] = useState(false);
  const [showSkylightModal, setShowSkylightModal] = useState(false);
  const [showReportIssue, setShowReportIssue] = useState(false);
  const [showAdminResponse, setShowAdminResponse] = useState(false);
  const [showInfoPopup, setShowInfoPopup] = useState<string | null>(null);
  
  // UI state
  const [dismissedResolution, setDismissedResolution] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem(`dismissedResolution_${token}`) === 'true';
    }
    return false;
  });
  
  // Package state
  const [allPackages, setAllPackages] = useState<Package[]>([]);
  const [packagesLoading, setPackagesLoading] = useState(true);

  // Fetch customer data
  useEffect(() => {
    if (token) {
      fetchCustomerData();
    }
  }, [token]);

  // Update step when URL parameter changes
  useEffect(() => {
    const stepFromUrl = parseInt(searchParams.get('step') || '1');
    if (stepFromUrl !== currentStep && stepFromUrl >= 1 && stepFromUrl <= 4) {
      setCurrentStep(stepFromUrl);
      
      // If jumping to step 2 and no priority selected, set to view all
      if (stepFromUrl === 2 && !selectedPriority) {
        setSelectedPriority({ id: 'view-all', title: 'View All Packages', icon: null, description: '', color: '' });
      }
    }
  }, [searchParams, selectedPriority]);

  // Fetch packages
  useEffect(() => {
    fetchPackages();
  }, []);

  const fetchCustomerData = async () => {
    try {
      const response = await fetch(`/api/status/${token}`);
      if (response.ok) {
        const data = await response.json();
        setCustomerData(data);
        
        let showingGarageModal = false;
        
        // Check for garage
        if (data.garage_measurements && data.include_garage === null) {
          const hasGarageMeasurements = Object.values(data.garage_measurements).some(value => 
            value && value !== '' && value !== '0' && value !== 0
          );
          
          if (hasGarageMeasurements) {
            setShowGarageModal(true);
            showingGarageModal = true;
          }
        }
        
        // Check for skylights (only if garage modal isn't showing)
        if (!showingGarageModal && data.measurements && data.replace_skylights === null) {
          const skylightCount = parseInt(data.measurements.skylights) || 0;
          const garageSkylight = data.garage_measurements ? parseInt(data.garage_measurements.skylights) || 0 : 0;
          
          if (skylightCount > 0 || garageSkylight > 0) {
            setShowSkylightModal(true);
          }
        }
      }
    } catch (error) {
      console.error('Error fetching customer data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPackages = async () => {
    try {
      const response = await fetch('/api/packages');
      if (response.ok) {
        const packages = await response.json();
        // Sort packages by price (least expensive first)
        const sortedPackages = packages.sort((a: Package, b: Package) => a.price - b.price);
        setAllPackages(sortedPackages);
      }
    } catch (error) {
      console.error('Error fetching packages:', error);
    } finally {
      setPackagesLoading(false);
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
        setCustomerData(prev => prev ? { ...prev, include_garage: includeGarage } : null);
        
        // Check if we need to show skylight modal after garage modal
        if (customerData?.measurements && customerData.replace_skylights === null) {
          const skylightCount = parseInt(customerData.measurements.skylights) || 0;
          const garageSkylight = customerData.garage_measurements ? parseInt(customerData.garage_measurements.skylights) || 0 : 0;
          
          if (skylightCount > 0 || garageSkylight > 0) {
            setTimeout(() => setShowSkylightModal(true), 300);
          }
        }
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
        setCustomerData(prev => prev ? { ...prev, replace_skylights: replaceSkylights } : null);
      } else {
        alert('Failed to save your choice. Please try again.');
      }
    } catch (error) {
      console.error('Error saving skylight choice:', error);
      alert('An error occurred. Please try again.');
    }
  };

  const handleDismissResolution = () => {
    setDismissedResolution(true);
    if (typeof window !== 'undefined') {
      localStorage.setItem(`dismissedResolution_${token}`, 'true');
    }
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1: return selectedPriority !== null;
      case 2: return selectedPackage !== null;
      case 3: return selectedColor !== null;
      default: return true;
    }
  };

  const nextStep = () => {
    if (canProceed() && currentStep < 4) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  if (loading || packagesLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-md p-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-center text-gray-600">Loading quote builder...</p>
        </div>
      </div>
    );
  }

  if (!customerData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-md p-8 text-center">
          <h2 className="text-xl font-bold text-gray-900 mb-2">Quote Not Found</h2>
          <p className="text-gray-600">Unable to load your quote information.</p>
        </div>
      </div>
    );
  }

  const total = calculateTotal(selectedPackage, customerData);

  // Map internal steps to universal header steps
  const getHeaderStep = (): 'quote-method' | 'package-selection' | 'color-selection' | 'quote-review' => {
    // Debug log
    console.log('Quote builder currentStep:', currentStep);
    
    // Priority selection is part of the "Get Started" phase
    if (currentStep === 1) return 'quote-method';
    // Package selection is step 2
    if (currentStep === 2) return 'package-selection';
    // Color selection would be after package overview
    if (currentStep === 3) return 'color-selection';
    // Review quote
    if (currentStep === 4) return 'quote-review';
    
    return 'quote-method';
  };

  const headerStep = getHeaderStep();
  console.log('Header step being passed:', headerStep);

  // Handle step navigation from header
  const handleHeaderStepClick = (stepNumber: number) => {
    setCurrentStep(stepNumber);
    // If clicking "view all packages", set the priority to view all
    if (stepNumber === 2 && !selectedPriority) {
      setSelectedPriority({ id: 'view-all', title: 'View All Packages', icon: null, description: '', color: '' });
    }
  };

  return (
    <>
      {/* Universal Header */}
      <UniversalHeader 
        currentStep={headerStep}
        customerName={`${customerData.first_name} ${customerData.last_name}`}
        customerAddress={`${customerData.street}, ${customerData.city}, ${customerData.state} ${customerData.zip}`}
        token={token}
        onStepClick={handleHeaderStepClick}
      />
      
      <div className="min-h-screen bg-gray-50 p-4">
        {/* Modals */}
        <GarageInclusionModal
          isOpen={showGarageModal}
          onClose={() => setShowGarageModal(false)}
          onConfirm={handleGarageChoice}
        />
        
        <SkylightReplacementModal
          isOpen={showSkylightModal}
          onClose={() => setShowSkylightModal(false)}
          onConfirm={handleSkylightChoice}
        />
        
        <ReportIssueModal
          isOpen={showReportIssue}
          onClose={() => setShowReportIssue(false)}
          token={token}
          customerData={customerData}
          onIssueReported={fetchCustomerData}
        />
        
        {showAdminResponse && (
          <AdminResponseModal
            customerData={customerData}
            onClose={() => setShowAdminResponse(false)}
          />
        )}
        
        {showInfoPopup && (
          <MeasurementInfoModal
            measurementType={showInfoPopup}
            onClose={() => setShowInfoPopup(null)}
          />
        )}
        
        <div className="max-w-6xl mx-auto">
          {/* Status Banners */}
         

          {/* Measurements Display - Only on step 1 */}
          {currentStep === 1 && (
  <MeasurementDisplay
    customerData={customerData}
    dismissedResolution={dismissedResolution}
    onDismissResolution={handleDismissResolution}
    onShowAdminResponse={() => setShowAdminResponse(true)}
    onReportIssue={() => setShowReportIssue(true)}
    onShowInfo={setShowInfoPopup}
    onChangeGarage={() => setShowGarageModal(true)}
    onChangeSkylight={() => setShowSkylightModal(true)}
  />
)}

          {/* Main Content */}
          <div className="bg-white rounded-lg shadow-md p-4 sm:p-8 mb-6">
            {currentStep === 1 && (
              <PrioritySelectionStep
                selectedPriority={selectedPriority}
                onSelectPriority={(priority) => {
                  setSelectedPriority(priority);
                  // Auto-advance after a short delay
                  setTimeout(() => {
                    setCurrentStep(2);
                  }, 300);
                }}
                onViewAll={() => {
                  setSelectedPriority({ id: 'view-all', title: 'View All Packages', icon: null, description: '', color: '' });
                  // Auto-advance for View All as well
                  setTimeout(() => {
                    setCurrentStep(2);
                  }, 300);
                }}
              />
            )}
            
            {currentStep === 2 && (
              <PackageSelectionStep
                selectedPriority={selectedPriority || { id: 'view-all', title: 'View All Packages', icon: null, description: '', color: '' }}
                selectedPackage={selectedPackage}
                onSelectPackage={(pkg) => {
                  setSelectedPackage(pkg);
                  // Navigate to package overview with return step parameter
                  router.push(`/package-overview/${token}/${pkg.id}?from=quote-builder&step=2`);
                }}
                allPackages={allPackages}
                token={token}
              />
            )}
            
            {currentStep === 3 && selectedPackage && (
              <ColorSelectionStep
                selectedPackage={selectedPackage}
                selectedColor={selectedColor}
                onSelectColor={setSelectedColor}
              />
            )}
            
            {currentStep === 4 && selectedPriority && selectedPackage && selectedColor && (
              <ReviewQuoteStep
                customerData={customerData}
                selectedPriority={selectedPriority}
                selectedPackage={selectedPackage}
                selectedColor={selectedColor}
                total={total}
              />
            )}
          </div>

          {/* Navigation - Only show back button on step 1, full navigation on other steps */}
          {currentStep === 1 ? (
            <div className="flex justify-center">
              <button 
                onClick={prevStep}
                disabled={currentStep === 1}
                className="px-6 py-3 text-gray-600 hover:text-gray-800 font-medium flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
              >
                ← Back
              </button>
            </div>
          ) : currentStep < 4 ? (
            <NavigationButtons
              currentStep={currentStep}
              canProceed={canProceed()}
              onNext={nextStep}
              onPrev={prevStep}
            />
          ) : null}

          {/* Change Quote Method */}
          <div className="text-center">
            <button 
              onClick={() => router.push(`/quote-method/${token}`)}
              className="text-gray-500 hover:text-gray-700 text-sm font-medium underline decoration-dotted transition-colors"
            >
              Change Quote Method
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

