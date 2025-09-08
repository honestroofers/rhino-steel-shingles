// app/dashboard/[token]/quote/components/ContractApprovalModal.tsx

import { useState, useRef, useEffect } from 'react';
import { X, FileText, CheckCircle, AlertTriangle } from 'lucide-react';

interface ContractApprovalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApprove: (signatureData: { customerName: string; signature: string; timestamp: string; ipAddress?: string }) => void;
  customerName: string;
  totalAmount: number;
  quote: any; // Add quote data to access customer address
}

export function ContractApprovalModal({ 
  isOpen, 
  onClose, 
  onApprove, 
  customerName, 
  totalAmount,
  quote
}: ContractApprovalModalProps) {
  const [hasScrolledToBottom, setHasScrolledToBottom] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const termsRef = useRef<HTMLDivElement>(null);

  // Reset state when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setHasScrolledToBottom(false);
      setIsSubmitting(false);
    }
  }, [isOpen]);

  // Check if user has scrolled to bottom of terms
  const handleScroll = () => {
    if (termsRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = termsRef.current;
      const isAtBottom = scrollTop + clientHeight >= scrollHeight - 10; // 10px buffer
      setHasScrolledToBottom(isAtBottom);
    }
  };

  const handleApprove = async () => {
    console.log('handleApprove called');
    console.log('Has scrolled to bottom:', hasScrolledToBottom);
    
    console.log('Setting isSubmitting to true');
    setIsSubmitting(true);

    try {
      console.log('Getting IP address...');
      const ipAddress = await getUserIP();
      
      // Prepare signature data
      const signatureData = {
        customerName: customerName,
        signature: customerName, // Use customer name as signature
        timestamp: new Date().toISOString(),
        ipAddress: ipAddress
      };

      console.log('Calling onApprove with:', signatureData);
      await onApprove(signatureData);
    } catch (error) {
      console.error('Error approving contract:', error);
      alert('An error occurred while processing your approval. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Optional: Get user IP address for legal documentation
  const getUserIP = async (): Promise<string> => {
    try {
      const response = await fetch('https://api.ipify.org?format=json');
      const data = await response.json();
      return data.ip;
    } catch {
      return 'Unknown';
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center">
            <FileText className="w-6 h-6 text-blue-600 mr-3" />
            <div>
              <h2 className="text-xl font-bold text-gray-900">Roofing Contract</h2>
              <p className="text-sm text-gray-600">Please review all terms before signing</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Contract Terms - Scrollable */}
        <div 
          ref={termsRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto p-6 text-sm leading-relaxed"
        >
          <div className="space-y-6">
            {/* Contract Header */}
            <div className="text-center border-b pb-4">
              <p className="text-gray-600">
                Between Honest Roofers, LLC ("Contractor") and {customerName} ("Customer")
              </p>
              <p className="text-lg font-semibold text-green-600 mt-2">
                Total Contract Amount: ${totalAmount.toLocaleString()}
              </p>
            </div>

            {/* Official Contract Terms */}
            <section>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">1. SCOPE OF WORK</h3>
              <p className="text-gray-700 mb-4">
                Contractor agrees to provide and install a complete roofing system as detailed in the digital quote provided to Customer, including all materials, specifications, and line items listed therein. The digital quote is incorporated by reference into this contract and shall govern the scope of work.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">2. MATERIALS AND WORKMANSHIP</h3>
              <p className="text-gray-700 mb-2">
                All materials will be new and as specified in the digital quote.
              </p>
              <p className="text-gray-700 mb-2">
                Contractor warrants workmanship for a period of five (5) years from the completion date.
              </p>
              <p className="text-gray-700 mb-2">
                Full warranty details can be found on your dashboard under the Warranty page, accessible{' '}
                <a href={`http://quote.honestroofers.com/dashboard/${quote?.token}/warranty`} 
                   target="_blank" 
                   rel="noopener noreferrer"
                   className="text-blue-600 hover:text-blue-800 underline">
                  here
                </a>.
              </p>
              <p className="text-gray-700 mb-4">
                Manufacturer warranties apply to materials and will be transferred to Customer.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">3. PAYMENT TERMS</h3>
              <p className="text-gray-700 mb-2">
                Contract amount: ${totalAmount.toLocaleString()}
              </p>
              <ul className="list-disc list-inside text-gray-700 space-y-1 ml-4 mb-4">
                <li>No payment required until work is 100% completed according to scope outlined in the final quote</li>
                <li>Full payment due at the time of project completion</li>
                <li>Financing options available with approved credit</li>
              </ul>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">4. PROJECT TIMELINE</h3>
              <ul className="list-disc list-inside text-gray-700 space-y-1 ml-4 mb-4">
                <li>Work will commence within 30 days of contract signing, weather permitting</li>
                <li>Estimated completion: 1–2 days</li>
                <li>Customer will be notified 24–48 hours prior to start date</li>
              </ul>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">5. PERMITS & INSPECTIONS</h3>
              <p className="text-gray-700 mb-4">
                Contractor will secure all required building permits and arrange for inspections. Permit fees are included in the contract price.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">6. CHANGE ORDERS</h3>
              <p className="text-gray-700 mb-4">
                Any changes to the scope must be agreed upon in writing before work proceeds. Additional costs for hidden damage (e.g., rotted decking, structural repairs) will be documented and approved by Customer before proceeding.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">7. WEATHER CONDITIONS</h3>
              <p className="text-gray-700 mb-4">
                Work may be delayed due to rain, snow, ice, or unsafe conditions. Contractor will resume as soon as safely possible.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">8. LIABILITY & INSURANCE</h3>
              <p className="text-gray-700 mb-2">
                Contractor maintains liability insurance and workers' compensation coverage. Certificates available upon request.
              </p>
              <p className="text-gray-700 mb-4">
                Contractor is not responsible for incidental property damage (e.g., landscaping, utilities, sprinkler systems, or minor yard ruts) that may occur in the normal course of roofing work.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">9. DRIVEWAY HOLD HARMLESS (MATERIAL DELIVERIES)</h3>
              <p className="text-gray-700 mb-2">
                Customer acknowledges that roofing materials will be delivered by ABC Supply Co. or another third-party supplier, whose trucks and equipment may access the driveway or property. Heavy vehicles may cause cracking, spalling, oil stains, depressions, or other damage to asphalt, concrete, pavers, or adjacent areas.
              </p>
              <p className="text-gray-700 mb-2">
                Customer agrees to hold harmless and release Honest Roofers, LLC from any claims, liability, or costs related to such damage, as deliveries are performed by third-party suppliers outside the control of Contractor.
              </p>
              <p className="text-gray-700 mb-4">
                If Customer prefers to avoid potential driveway damage, they may request an alternate delivery location (such as the street or yard area), understanding that additional costs or limitations may apply.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">10. CANCELLATION</h3>
              <ul className="list-disc list-inside text-gray-700 space-y-1 ml-4 mb-4">
                <li>Customer may cancel within 72 hours of signing without penalty</li>
                <li>After 72 hours, Customer is responsible for the cost of materials ordered and any work performed</li>
              </ul>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">11. DISPUTE RESOLUTION</h3>
              <p className="text-gray-700 mb-2">
                Contractor reserves the right to attempt to resolve any complaints, claims, or alleged damages directly with Customer before mediation, arbitration, or legal action is pursued.
              </p>
              <p className="text-gray-700 mb-4">
                If a resolution cannot be reached directly, both parties agree that disputes will first be submitted to mediation, and if unresolved, to binding arbitration in the state of Michigan. Any legal action must be filed within one year of project completion.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-gray-900 mb-3">12. GENERAL EXCLUSIONS</h3>
              <p className="text-gray-700 mb-2">This contract does not cover:</p>
              <ul className="list-disc list-inside text-gray-700 space-y-1 ml-4 mb-4">
                <li>Damage caused by storms, high winds, hail, falling objects, fire, flooding, or other acts of nature</li>
                <li>Pre-existing leaks, mold, rot, or structural issues not visible during inspection</li>
                <li>Interior water damage unless directly caused by Contractor negligence</li>
                <li>Damage caused by improper maintenance, alterations, or repairs performed by others after installation</li>
                <li>Normal wear and tear or manufacturer defects (covered by manufacturer warranties only)</li>
              </ul>
            </section>

            {/* Signature Section */}
            <div className="border-t pt-6 mt-8">
              <p className="text-sm text-gray-600 mb-4">
                By signing below, both parties agree to be bound by the terms of this contract.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <p className="font-semibold text-gray-900 mb-2">CONTRACTOR:</p>
                  <p className="text-gray-700 font-medium">Honest Roofers, LLC</p>
                  <p className="text-gray-600 text-sm">41800 Hayes Rd, Suite 606</p>
                  <p className="text-gray-600 text-sm">Clinton Twp, MI 48038</p>
                  <p className="text-gray-600 text-sm mt-1">Licensed & Insured</p>
                </div>
                <div>
                  <p className="font-semibold text-gray-900 mb-2">CUSTOMER:</p>
                  <p className="text-gray-700 font-medium">{customerName}</p>
                  {quote && (
                    <>
                      <p className="text-gray-600 text-sm">{quote.street}</p>
                      <p className="text-gray-600 text-sm">{quote.city}, {quote.state} {quote.zip}</p>
                    </>
                  )}
                  <p className="text-gray-600 text-sm mt-1">Date: {new Date().toLocaleDateString()}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Action Section */}
        <div className="border-t border-gray-200 p-6 bg-gray-50">
          {/* Sign Button */}
          <div className="mb-4">
            <button
              onClick={handleApprove}
              disabled={isSubmitting}
              className="w-full px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center font-medium"
            >
              {isSubmitting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Processing...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Sign & Approve Contract
                </>
              )}
            </button>
          </div>

          {/* Legal Notice */}
          <p className="text-xs text-gray-500 text-center">
            <strong>By clicking Sign & Approve Contract, I confirm that I have read, understood, and agree to be legally bound by all terms of this contract.</strong>
          </p>
        </div>
      </div>
    </div>
  );
}