// app/dashboard/[token]/warranty/page.tsx

'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import UniversalHeader from '@/app/components/UniversalHeader';
import { Calendar, FileText, Shield, Download, CheckCircle, Info, AlertCircle, ExternalLink, X } from 'lucide-react';
import { format, parseISO } from 'date-fns';

interface Quote {
  token: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  selected_package_id?: string;
  inspection_scheduled_at?: string;
  inspection_status?: string;
}

interface Package {
  id: string;
  brand: string;
  line: string;
  warranty: string;
  workmanship_warranty_years: string;
  material_warranty_summary?: string;
  material_warranty_full?: string;
  material_warranty_document_url?: string;
  workmanship_warranty_summary?: string;
  workmanship_warranty_full?: string;
}

export default function WarrantyPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [packageData, setPackageData] = useState<Package | null>(null);
  const [showWorkmanshipModal, setShowWorkmanshipModal] = useState(false);

  useEffect(() => {
    fetchData();
  }, [token]);

  const fetchData = async () => {
    try {
      // Fetch quote details
      const quoteResponse = await fetch(`/api/status/${token}`);
      if (!quoteResponse.ok) throw new Error('Failed to fetch quote');
      
      const quoteData = await quoteResponse.json();
      setQuote(quoteData);
      
      // If package is selected, fetch package details
      if (quoteData.selected_package_id) {
        const packageResponse = await fetch(
          `/api/packages/${quoteData.selected_package_id}/products`
        );
        if (packageResponse.ok) {
          const packageData = await packageResponse.json();
          setPackageData(packageData);
        }
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Function to render markdown as HTML
  const renderMarkdown = (text: string) => {
    // First, split by double line breaks to create paragraphs
    const paragraphs = text.split(/\n\s*\n/);
    
    return paragraphs
      .map(paragraph => {
        // Check if this paragraph contains list items
        if (paragraph.includes('- ')) {
          // Handle lists separately - don't add <br/> tags within lists
          let processed = paragraph
            .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.+?)\*/g, '<em>$1</em>')
            .replace(/^- (.+)$/gm, '<li>$1</li>')
            .trim();
          
          // Wrap list items in ul tags
          processed = processed.replace(/(<li>.*<\/li>)/s, '<ul class="list-disc pl-5 mb-4">$1</ul>');
          return processed;
        } else {
          // Handle regular paragraphs
          let processed = paragraph
            .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.+?)\*/g, '<em>$1</em>')
            .replace(/\n/g, '<br/>') // Single line breaks become <br/> within paragraphs
            .trim();
          
          // Wrap non-empty paragraphs in <p> tags
          if (processed) {
            return `<p class="mb-4">${processed}</p>`;
          }
        }
        
        return '';
      })
      .filter(p => p) // Remove empty paragraphs
      .join('');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!quote) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600">Quote not found</p>
          <button onClick={() => router.push('/')} className="mt-4 text-blue-600 hover:underline">
            Return to Home
          </button>
        </div>
      </div>
    );
  }

  const navigationItems = [
    { href: `/dashboard/${token}/appointments`, label: 'Appointments', icon: Calendar, active: false },
    { href: `/dashboard/${token}/quote`, label: 'Quote', icon: FileText, active: false },
    { href: `/dashboard/${token}/warranty`, label: 'Warranty', icon: Shield, active: true },
  ];

  // Check if installation has been completed (placeholder logic)
  const isInstallationComplete = quote.inspection_status === 'completed';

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
      <div className="min-h-screen bg-gray-50 py-4 sm:py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4 sm:mb-8">Your Warranty Coverage</h1>

          {!packageData ? (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 sm:p-6 text-center">
              <AlertCircle className="w-10 sm:w-12 h-10 sm:h-12 text-amber-600 mx-auto mb-3" />
              <p className="text-amber-900 font-medium text-sm sm:text-base">No Warranty Information Available Yet</p>
              <p className="text-amber-700 text-xs sm:text-sm mt-1">Warranty details will be available once you've selected a roofing package.</p>
              <button
                onClick={() => router.push(`/dashboard/${token}/quote`)}
                className="mt-4 px-3 sm:px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition-colors text-xs sm:text-sm font-medium"
              >
                View Your Quote
              </button>
            </div>
          ) : (
            <div className="grid gap-4 sm:gap-6 md:grid-cols-2">
              {/* Workmanship Warranty - Mobile Optimized */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                <div className="p-4 sm:p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center">
                      <div className="w-10 sm:w-12 h-10 sm:h-12 bg-blue-100 rounded-full flex items-center justify-center mr-3 sm:mr-4">
                        <Shield className="w-5 sm:w-6 h-5 sm:h-6 text-blue-600" />
                      </div>
                      <div>
                        <h3 className="text-base sm:text-lg font-semibold text-gray-900">Workmanship Warranty</h3>
                        <p className="text-xs sm:text-sm text-gray-600">by Honest Roofers</p>
                      </div>
                    </div>
                    <span className="inline-flex items-center px-2 sm:px-3 py-0.5 sm:py-1 rounded-full text-xs sm:text-sm font-medium bg-blue-100 text-blue-800">
                      {packageData.workmanship_warranty_years || '10 Years'}
                    </span>
                  </div>

                  <div className="space-y-3 sm:space-y-4">
                    {packageData.workmanship_warranty_summary ? (
                      <div className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                        {packageData.workmanship_warranty_summary}
                      </div>
                    ) : (
                      <div className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                        <p>Your workmanship warranty covers:</p>
                        <ul className="mt-2 space-y-1 ml-4">
                          <li>• Installation defects</li>
                          <li>• Leaks due to improper installation</li>
                          <li>• Flashing and ventilation work</li>
                          <li>• All labor performed by our crew</li>
                        </ul>
                      </div>
                    )}

                    {packageData.workmanship_warranty_full && (
                      <div>
                        <button
                          onClick={() => setShowWorkmanshipModal(true)}
                          className="text-xs sm:text-sm text-blue-600 hover:text-blue-700 font-medium"
                        >
                          View Full Terms
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 sm:mt-6 pt-4 sm:pt-6 border-t">
                    <div className="flex items-center text-xs sm:text-sm text-gray-600">
                      <CheckCircle className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-green-500 mr-2" />
                      <span>Transferable to new homeowner</span>
                    </div>
                    <div className="flex items-center text-xs sm:text-sm text-gray-600 mt-2">
                      <CheckCircle className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-green-500 mr-2" />
                      <span>No deductible for covered repairs</span>
                    </div>
                  </div>
                </div>

                {/* Registration Status */}
                <div className="bg-gray-50 px-4 sm:px-6 py-3 sm:py-4 border-t">
                  <div className="flex items-center justify-between">
                    <span className="text-xs sm:text-sm text-gray-600">Registration Status</span>
                    {isInstallationComplete ? (
                      <span className="text-xs sm:text-sm text-green-600 font-medium">Active</span>
                    ) : (
                      <span className="text-xs sm:text-sm text-amber-600 font-medium">Pending Installation</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Material Warranty - Mobile Optimized */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                <div className="p-4 sm:p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center">
                      <div className="w-10 sm:w-12 h-10 sm:h-12 bg-green-100 rounded-full flex items-center justify-center mr-3 sm:mr-4">
                        <Shield className="w-5 sm:w-6 h-5 sm:h-6 text-green-600" />
                      </div>
                      <div>
                        <h3 className="text-base sm:text-lg font-semibold text-gray-900">Material Warranty</h3>
                        <p className="text-xs sm:text-sm text-gray-600">by {packageData.brand}</p>
                      </div>
                    </div>
                    <span className="inline-flex items-center px-2 sm:px-3 py-0.5 sm:py-1 rounded-full text-xs sm:text-sm font-medium bg-green-100 text-green-800">
                      {packageData.warranty}
                    </span>
                  </div>

                  <div className="space-y-3 sm:space-y-4">
                    {packageData.material_warranty_summary ? (
                      <div className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                        {packageData.material_warranty_summary}
                      </div>
                    ) : (
                      <div className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                        <p>Your material warranty covers:</p>
                        <ul className="mt-2 space-y-1 ml-4">
                          <li>• Manufacturing defects</li>
                          <li>• Premature deterioration</li>
                          <li>• Wind damage (up to specified rating)</li>
                          <li>• Algae resistance</li>
                        </ul>
                      </div>
                    )}

                    {packageData.material_warranty_document_url ? (
                      <div>
                        <a
                          href={packageData.material_warranty_document_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center text-xs sm:text-sm text-blue-600 hover:text-blue-700 font-medium"
                        >
                          View Warranty Document
                          <ExternalLink className="w-3 sm:w-4 h-3 sm:h-4 ml-1" />
                        </a>
                      </div>
                    ) : packageData.material_warranty_full ? (
                      <div>
                        <span className="text-xs sm:text-sm text-gray-400 italic">
                          Full warranty terms available after installation
                        </span>
                      </div>
                    ) : null}
                  </div>

                  <div className="mt-4 sm:mt-6 pt-4 sm:pt-6 border-t">
                    <div className="flex items-center text-xs sm:text-sm text-gray-600">
                      <Info className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-gray-400 mr-2" />
                      <span>Must register within 60 days of installation</span>
                    </div>
                  </div>
                </div>

                {/* Registration Status */}
                <div className="bg-gray-50 px-4 sm:px-6 py-3 sm:py-4 border-t">
                  <div className="flex items-center justify-between">
                    <span className="text-xs sm:text-sm text-gray-600">Registration Status</span>
                    {isInstallationComplete ? (
                      <button className="text-xs sm:text-sm text-blue-600 hover:text-blue-700 font-medium">
                        Register Now
                      </button>
                    ) : (
                      <span className="text-xs sm:text-sm text-amber-600 font-medium">Pending Installation</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Important Information - Mobile Optimized */}
          {packageData && (
            <div className="mt-6 sm:mt-8 bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
              <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-3 sm:mb-4">Important Information</h3>
              <div className="space-y-3 sm:space-y-4 text-xs sm:text-sm text-gray-600">
                <div>
                  <p className="font-medium text-gray-900 mb-1">Warranty Activation</p>
                  <p>Your warranties will become active upon completion of your roof installation. The material warranty requires registration within 60 days of installation.</p>
                </div>
                <div>
                  <p className="font-medium text-gray-900 mb-1">Warranty Claims</p>
                  <p>For workmanship issues, contact Honest Roofers directly at 586-300-2525. For material defects, we'll help coordinate with {packageData.brand}.</p>
                </div>
                <div>
                  <p className="font-medium text-gray-900 mb-1">Transferability</p>
                  <p>Both warranties can be transferred to a new homeowner. Contact us for the transfer process and any associated fees.</p>
                </div>
              </div>


            </div>
          )}

          {/* Contact Section - Mobile Optimized */}
          <div className="mt-6 sm:mt-8 bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-3 sm:mb-4">Warranty Support</h3>
            <div className="grid gap-3 sm:gap-4 md:grid-cols-2">
              <a href="tel:586-300-2525" className="flex items-center p-3 sm:p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                <div className="w-8 sm:w-10 h-8 sm:h-10 bg-blue-100 rounded-full flex items-center justify-center mr-3 sm:mr-4">
                  <svg className="w-4 sm:w-5 h-4 sm:h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                </div>
                <div>
                  <p className="font-medium text-gray-900 text-sm sm:text-base">Call Us</p>
                  <p className="text-xs sm:text-sm text-gray-600">586-300-2525</p>
                </div>
              </a>
              <a href="mailto:office@honestroofers.com" className="flex items-center p-3 sm:p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                <div className="w-8 sm:w-10 h-8 sm:h-10 bg-blue-100 rounded-full flex items-center justify-center mr-3 sm:mr-4">
                  <svg className="w-4 sm:w-5 h-4 sm:h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
                <div>
                  <p className="font-medium text-gray-900 text-sm sm:text-base">Email Warranty Team</p>
                  <p className="text-xs sm:text-sm text-gray-600">office@honestroofers.com</p>
                </div>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Workmanship Warranty Modal */}
      {showWorkmanshipModal && packageData?.workmanship_warranty_full && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-3xl w-full max-h-[90vh] sm:max-h-[80vh] overflow-hidden flex flex-col">
            <div className="p-4 sm:p-6 border-b flex items-center justify-between">
              <h3 className="text-base sm:text-lg font-semibold text-gray-900">Workmanship Warranty - Full Terms</h3>
              <button
                onClick={() => setShowWorkmanshipModal(false)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="p-4 sm:p-6 overflow-y-auto flex-1">
              <div 
                className="prose prose-sm max-w-none text-xs sm:text-sm"
                dangerouslySetInnerHTML={{ __html: renderMarkdown(packageData.workmanship_warranty_full) }}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}