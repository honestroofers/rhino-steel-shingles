// app/quote-review/[token]/components/WarrantyInformation.tsx

import { Shield, FileText, ChevronRight, ExternalLink } from 'lucide-react';
import { useState } from 'react';

interface WarrantyInformationProps {
  materialWarrantyYears?: string;
  materialWarrantySummary?: string;
  materialWarrantyFull?: string;
  materialWarrantyDocumentUrl?: string;
  workmanshipWarrantyYears?: string;
  workmanshipWarrantySummary?: string;
  workmanshipWarrantyFull?: string;
}

export function WarrantyInformation({ 
  materialWarrantyYears = '50 Years',
  materialWarrantySummary,
  materialWarrantyFull,
  materialWarrantyDocumentUrl,
  workmanshipWarrantyYears = '10 Years',
  workmanshipWarrantySummary,
  workmanshipWarrantyFull
}: WarrantyInformationProps) {
  const [showWorkmanshipWarranty, setShowWorkmanshipWarranty] = useState(false);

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

  return (
    <>
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
        <h2 className="text-lg sm:text-xl font-semibold text-gray-900 mb-4 flex items-center">
          <Shield className="w-5 h-5 mr-2" />
          Warranty Information
        </h2>

        <div className="space-y-3 sm:space-y-4">
          {/* Material Warranty */}
          <div className="border border-gray-200 rounded-lg p-3 sm:p-4">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between">
              <div className="flex-1 mb-2 sm:mb-0">
                <h3 className="font-semibold text-gray-900 flex items-center text-sm sm:text-base">
                  <FileText className="w-4 h-4 mr-2 text-blue-600" />
                  Material Warranty
                </h3>
                <p className="text-xs sm:text-sm text-gray-600 mt-1">
                  {materialWarrantySummary || `${materialWarrantyYears} manufacturer's warranty covering defects in roofing materials, including premature deterioration and manufacturing flaws.`}
                </p>
              </div>
              {materialWarrantyDocumentUrl ? (
                <a
                  href={materialWarrantyDocumentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sm:ml-4 flex items-center text-xs sm:text-sm text-blue-600 hover:text-blue-700 font-medium transition-colors whitespace-nowrap"
                >
                  View Warranty Doc
                  <ExternalLink className="w-4 h-4 ml-1" />
                </a>
              ) : (
                <span className="sm:ml-4 text-xs sm:text-sm text-gray-400 italic">
                  Document not available
                </span>
              )}
            </div>
          </div>

          {/* Workmanship Warranty */}
          <div className="border border-gray-200 rounded-lg p-3 sm:p-4">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between">
              <div className="flex-1 mb-2 sm:mb-0">
                <h3 className="font-semibold text-gray-900 flex items-center text-sm sm:text-base">
                  <FileText className="w-4 h-4 mr-2 text-blue-600" />
                  Workmanship Warranty
                </h3>
                <p className="text-xs sm:text-sm text-gray-600 mt-1">
                  {workmanshipWarrantySummary || `${workmanshipWarrantyYears} warranty by Honest Roofers covering installation quality, ensuring proper workmanship and addressing any installation-related issues.`}
                </p>
              </div>
              <button
                onClick={() => setShowWorkmanshipWarranty(true)}
                className="sm:ml-4 flex items-center text-xs sm:text-sm text-blue-600 hover:text-blue-700 font-medium transition-colors whitespace-nowrap"
              >
                Read Full Warranty
                <ChevronRight className="w-4 h-4 ml-1" />
              </button>
            </div>
          </div>
        </div>

        {/* Important Note */}
        <div className="mt-4 p-3 bg-blue-50 rounded-lg">
          <p className="text-xs text-blue-800">
            <span className="font-semibold">Note:</span> Warranties must be registered within 60 days of installation. Full warranty terms and conditions apply.
          </p>
        </div>
      </div>

      {/* Workmanship Warranty Modal - Mobile optimized with markdown support */}
      {showWorkmanshipWarranty && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-3xl w-full max-h-[90vh] sm:max-h-[80vh] overflow-hidden flex flex-col">
            <div className="p-4 sm:p-6 border-b flex items-center justify-between">
              <h3 className="text-base sm:text-lg font-semibold text-gray-900">Workmanship Warranty - Full Terms</h3>
              <button
                onClick={() => setShowWorkmanshipWarranty(false)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-4 sm:p-6 overflow-y-auto flex-1">
              {workmanshipWarrantyFull ? (
                <div 
                  className="prose prose-sm max-w-none text-xs sm:text-sm"
                  dangerouslySetInnerHTML={{ __html: renderMarkdown(workmanshipWarrantyFull) }}
                />
              ) : (
                <div className="prose prose-sm max-w-none text-xs sm:text-sm">
                <h4 className="text-sm sm:text-base font-semibold mb-3">HONEST ROOFERS WORKMANSHIP WARRANTY</h4>
                
                <p className="mb-4">
                  Honest Roofers guarantees our installation workmanship for a period of {workmanshipWarrantyYears} from 
                  the date of completion, ensuring your complete satisfaction with our craftsmanship.
                </p>

                <h5 className="font-semibold mt-4 mb-2">What Is Covered:</h5>
                <ul className="list-disc pl-5 space-y-1 mb-4">
                  <li>Leaks caused by improper installation techniques</li>
                  <li>Incorrectly installed flashing, vents, or roof penetrations</li>
                  <li>Improperly sealed areas that allow water infiltration</li>
                  <li>Installation errors that cause premature shingle failure</li>
                  <li>All labor costs for warranty repairs</li>
                </ul>

                <h5 className="font-semibold mt-4 mb-2">Our Commitment:</h5>
                <ul className="list-disc pl-5 space-y-1 mb-4">
                  <li>24-48 hour response time for warranty calls</li>
                  <li>Free inspection of reported issues</li>
                  <li>No-cost repairs for covered installation problems</li>
                  <li>Professional, licensed, and insured repair crews</li>
                </ul>

                <h5 className="font-semibold mt-4 mb-2">What Is NOT Covered:</h5>
                <ul className="list-disc pl-5 space-y-1 mb-4">
                  <li>Damage from acts of God or extreme weather</li>
                  <li>Issues arising from lack of maintenance</li>
                  <li>Modifications or repairs by other contractors</li>
                  <li>Damage from homeowner activities on the roof</li>
                  <li>Normal settling of the structure</li>
                </ul>

                <h5 className="font-semibold mt-4 mb-2">How to Request Service:</h5>
                <p className="mb-4">
                  Contact Honest Roofers immediately upon discovering any issues. Call our warranty department at 
                  1-800-HONEST-1 or submit a warranty claim through our website. Include photos and a description 
                  of the issue. We will schedule an inspection within 48 hours.
                </p>

                <h5 className="font-semibold mt-4 mb-2">Transferability:</h5>
                <p className="mb-4">
                  This warranty is transferable to one subsequent owner within the first 5 years, providing 
                  added value to your home. A $100 transfer fee applies.
                </p>

                <p className="text-xs sm:text-sm text-gray-600 italic">
                  This warranty is in addition to, not in place of, the manufacturer's material warranty. 
                  Full terms and conditions will be provided with your installation contract.
                </p>
              </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}