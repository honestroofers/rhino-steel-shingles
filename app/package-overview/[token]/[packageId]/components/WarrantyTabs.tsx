// app/package-overview/[token]/[packageId]/components/WarrantyTabs.tsx
import { useState } from 'react';
import { Package } from '../types';

interface WarrantyTabsProps {
  packageData: Package;
}

export function WarrantyTabs({ packageData }: WarrantyTabsProps) {
  const [activeTab, setActiveTab] = useState<'description' | 'material' | 'workmanship'>('description');
  const [expandedDescription, setExpandedDescription] = useState(false);

  // Function to create description preview with markdown formatting preserved
  const getDescriptionPreview = (description: string) => {
    // First, clean up line breaks and list formatting for preview
    const cleanedText = description
      .replace(/^- /gm, '') // Remove list markers
      .replace(/\n/g, ' ') // Convert line breaks to spaces
      .trim();
    
    // Find the first sentence
    const firstSentenceMatch = cleanedText.match(/^[^.!?]+[.!?]/);
    
    let previewText;
    if (firstSentenceMatch) {
      previewText = firstSentenceMatch[0];
    } else {
      previewText = cleanedText.substring(0, 100) + '...';
    }
    
    // Apply markdown formatting to the preview text
    return previewText
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>');
  };

  // Function to render markdown as HTML with proper paragraph spacing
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
    <div className="bg-white rounded-lg shadow-md overflow-hidden mb-8 print:shadow-none print:border print:border-gray-300">
      {/* Tabs - hide on print */}
      <div className="border-b no-print">
        <div className="flex">
          <button
            onClick={() => setActiveTab('description')}
            className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === 'description'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Description
          </button>
          <button
            onClick={() => setActiveTab('material')}
            className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === 'material'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Material Warranty
          </button>
          <button
            onClick={() => setActiveTab('workmanship')}
            className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === 'workmanship'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Workmanship Warranty
          </button>
        </div>
      </div>

      <div className="p-6 print:p-4">
        <div className="print:space-y-8">
          {/* Description Tab */}
          <div className={activeTab === 'description' ? 'block' : 'hidden print:block'}>
            <h3 className="font-semibold text-gray-900 mb-3 hidden print:block">Description</h3>
            <div className="relative">
              {!expandedDescription && packageData.description.length > 150 ? (
                <>
                  <div 
                    className="text-gray-700 leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: getDescriptionPreview(packageData.description) }}
                  />
                  <button
                    onClick={() => setExpandedDescription(true)}
                    className="mt-3 text-blue-600 hover:text-blue-700 font-medium text-base transition-colors no-print"
                  >
                    Read More
                  </button>
                </>
              ) : (
                <>
                  <div 
                    className="text-gray-700 leading-relaxed prose prose-sm max-w-none"
                    dangerouslySetInnerHTML={{ __html: renderMarkdown(packageData.description) }}
                  />
                  {expandedDescription && packageData.description.length > 150 && (
                    <button
                      onClick={() => setExpandedDescription(false)}
                      className="mt-3 text-blue-600 hover:text-blue-700 font-medium text-base transition-colors no-print"
                    >
                      Read Less
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Material Warranty Tab */}
          <div className={activeTab === 'material' ? 'block' : 'hidden print:block'}>
            <div className="space-y-6">
              <h3 className="font-semibold text-gray-900 mb-3 hidden print:block">Material Warranty</h3>
              {packageData.material_warranty_summary && (
                <div>
                  <h4 className="font-semibold text-gray-900 mb-3">Material Warranty Coverage</h4>
                  <div className="bg-gray-50 rounded-lg p-4 print:bg-transparent print:p-0">
                    <div 
                      className="text-gray-700 leading-relaxed prose prose-sm max-w-none"
                      dangerouslySetInnerHTML={{ __html: renderMarkdown(packageData.material_warranty_summary) }}
                    />
                  </div>
                </div>
              )}

              {/* Show PDF link if available, otherwise show full text */}
              {packageData.material_warranty_document_url ? (
                <div>
                  <h4 className="font-semibold text-gray-900 mb-3">Full Warranty Terms</h4>
                  <div className="bg-gray-50 rounded-lg p-4 print:bg-transparent print:p-0 space-y-4">
                    <div className="flex items-start space-x-3">
                      <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center flex-shrink-0">
                        <svg className="w-4 h-4 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 text-sm">Manufacturer's Warranty Document</p>
                        <p className="text-xs text-gray-600 mt-1">Complete warranty terms and conditions</p>
                      </div>
                    </div>
                    <a
                      href={packageData.material_warranty_document_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block w-full bg-blue-600 text-white text-center py-3 px-4 rounded-lg font-medium hover:bg-blue-700 transition-colors no-print"
                    >
                      <span className="flex items-center justify-center">
                        View Warranty Document
                        <svg className="ml-2 w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                        </svg>
                      </span>
                    </a>
                  </div>
                </div>
              ) : packageData.material_warranty_full ? (
                <div>
                  <h4 className="font-semibold text-gray-900 mb-3">Full Warranty Terms</h4>
                  <div className="bg-gray-50 rounded-lg p-4 print:bg-transparent print:p-0">
                    <div 
                      className="text-gray-700 leading-relaxed prose prose-sm max-w-none"
                      dangerouslySetInnerHTML={{ __html: renderMarkdown(packageData.material_warranty_full) }}
                    />
                  </div>
                </div>
              ) : null}

              {!packageData.material_warranty_summary && !packageData.material_warranty_document_url && !packageData.material_warranty_full && (
                <div className="text-center py-8 print:hidden">
                  <p className="text-gray-500">Material warranty information has not been added yet.</p>
                </div>
              )}
            </div>
          </div>

          {/* Workmanship Warranty Tab */}
          <div className={activeTab === 'workmanship' ? 'block' : 'hidden print:block'}>
            <div className="space-y-6">
              <h3 className="font-semibold text-gray-900 mb-3 hidden print:block">Workmanship Warranty</h3>
              {packageData.workmanship_warranty_summary && (
                <div>
                  <h4 className="font-semibold text-gray-900 mb-3">Workmanship Warranty Coverage</h4>
                  <div className="bg-gray-50 rounded-lg p-4 print:bg-transparent print:p-0">
                    <div 
                      className="text-gray-700 leading-relaxed prose prose-sm max-w-none"
                      dangerouslySetInnerHTML={{ __html: renderMarkdown(packageData.workmanship_warranty_summary) }}
                    />
                  </div>
                </div>
              )}

              {packageData.workmanship_warranty_full && (
                <div>
                  <h4 className="font-semibold text-gray-900 mb-3">Full Warranty Terms</h4>
                  <div className="bg-gray-50 rounded-lg p-4 print:bg-transparent print:p-0">
                    <div 
                      className="text-gray-700 leading-relaxed prose prose-sm max-w-none"
                      dangerouslySetInnerHTML={{ __html: renderMarkdown(packageData.workmanship_warranty_full) }}
                    />
                  </div>
                </div>
              )}

              {!packageData.workmanship_warranty_summary && !packageData.workmanship_warranty_full && (
                <div className="text-center py-8 print:hidden">
                  <p className="text-gray-500">Workmanship warranty information has not been added yet.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}