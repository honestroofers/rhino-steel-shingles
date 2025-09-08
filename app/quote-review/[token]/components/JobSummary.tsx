'use client';

import { useState } from 'react';

interface JobSummaryProps {
  summary: string;
  previewLength?: number; // Number of characters to show in preview
}

export function JobSummary({ summary, previewLength = 250 }: JobSummaryProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  // If summary is shorter than preview length, don't show read more
  const needsReadMore = summary.length > previewLength;
  
  // Get preview text - try to break at sentence end near the limit
  const getPreviewText = () => {
    if (!needsReadMore) return summary;
    
    const truncated = summary.substring(0, previewLength);
    const lastSentenceEnd = Math.max(
      truncated.lastIndexOf('.'),
      truncated.lastIndexOf('!'),
      truncated.lastIndexOf('?')
    );
    
    if (lastSentenceEnd > previewLength * 2.7) {
  return summary.substring(0, lastSentenceEnd + 1) + (summary.length > lastSentenceEnd + 1 ? '...' : '');
}
    
    // Otherwise, find the last space to avoid cutting words
    const lastSpace = truncated.lastIndexOf(' ');
    return summary.substring(0, lastSpace > 0 ? lastSpace : previewLength) + '...';
  };

  const previewText = getPreviewText();

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
      <h3 className="text-lg sm:text-xl font-semibold text-gray-900 mb-3 sm:mb-4">
        Job Summary
      </h3>
      
      <div className="text-gray-700 leading-relaxed">
        <div className={`transition-all duration-300 ${isExpanded ? 'space-y-4' : ''}`}>
          {isExpanded ? (
            <div className="whitespace-pre-line">
              {summary}
            </div>
          ) : (
            <div>
              {previewText}
            </div>
          )}
        </div>
        
        {needsReadMore && (
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="inline-flex items-center gap-1 mt-3 text-blue-600 hover:text-blue-700 font-medium text-sm transition-colors"
          >
{isExpanded ? "Read Less ↑" : "Read More ↓"}
          </button>
        )}
      </div>
    </div>
  );
}