// app/quote-builder/[token]/components/modals/ReportIssueModal.tsx

import React, { useState } from 'react';
import { X } from 'lucide-react';
import { CustomerData } from '../../types';

interface ReportIssueModalProps {
  isOpen: boolean;
  onClose: () => void;
  token: string;
  customerData: CustomerData;
  onIssueReported: () => void;
}

export default function ReportIssueModal({ 
  isOpen, 
  onClose, 
  token, 
  customerData,
  onIssueReported
}: ReportIssueModalProps) {
  const [issueDescription, setIssueDescription] = useState('');
  const [submittingIssue, setSubmittingIssue] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingIssue(true);
    
    try {
      const response = await fetch('/api/report-measurement-issue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          description: issueDescription,
          customer_name: `${customerData.first_name} ${customerData.last_name}`,
          reported_at: new Date().toISOString()
        })
      });
      
      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.error || 'Failed to submit report');
      }
      
      // Reset and close
      setIssueDescription('');
      onClose();
      
      // Show success message
      alert('Thank you! We\'ve received your report and will review the measurements.');
      
      // Refresh customer data
      onIssueReported();
      
    } catch (error: any) {
      console.error('Error submitting issue:', error);
      alert(`Sorry, there was an error submitting your report: ${error.message}. Please try again.`);
    } finally {
      setSubmittingIssue(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-900">Report Measurement Issue</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <p className="text-gray-600 text-sm mb-4">
          Let us know what looks incorrect about your roof measurements. We'll review and update them if needed.
        </p>
        
        <form onSubmit={handleSubmit}>
          <textarea
            value={issueDescription}
            onChange={(e) => setIssueDescription(e.target.value)}
            placeholder="Describe what looks wrong with the measurements..."
            className="w-full h-32 p-3 border border-gray-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
            autoFocus
          />
          
          <div className="flex gap-3 mt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingIssue || !issueDescription.trim()}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
            >
              {submittingIssue ? 'Submitting...' : 'Submit Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
