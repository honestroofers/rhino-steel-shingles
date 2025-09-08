// app/dashboard/[token]/appointments/page.tsx

'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import UniversalHeader from '@/app/components/UniversalHeader';
import { RescheduleModal } from './components/RescheduleModal';
import { AddToCalendarDropdown } from './components/AddToCalendarDropdown';
import { Calendar, Clock, MapPin, User, CheckCircle, AlertCircle, FileText, Shield, Video } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { formatInTimeZone } from 'date-fns-tz';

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
  inspection_scheduled_at?: string;
  inspection_status?: string;
  inspection_booking_id?: string;
  measurements_ready: boolean;
  selected_package_id?: string;
}

interface InspectionBooking {
  id: string;
  scheduled_for: string;
  scheduled_end: string;
  status: string;
  special_instructions?: string;
  inspector_name?: string;
  cal_booking_uid?: string;
}

interface ConsultationBooking {
  id: string;
  scheduled_for: string;
  scheduled_end: string;
  status: string;
  consultation_notes?: string;
  meeting_url?: string;
  cal_booking_uid?: string;
}

// Helper function to safely parse and format dates from UTC to Detroit timezone
const formatDateInDetroit = (dateString: string, formatString: string) => {
  try {
    // The database stores times without timezone indicators, but they are in UTC
    // We need to append 'Z' to tell JavaScript to treat them as UTC
    const utcDateStr = dateString.includes('Z') ? dateString : dateString + 'Z';
    
    // Parse the date and format in Detroit timezone
    return formatInTimeZone(parseISO(utcDateStr), 'America/Detroit', formatString);
  } catch (error) {
    console.error('Error formatting date:', error, 'Date string:', dateString);
    return 'Invalid date';
  }
};

// Helper function to get a proper Date object for calendar events
const getDateForCalendar = (dateString: string): Date => {
  // The database stores times without timezone indicators, but they are in UTC
  // We need to append 'Z' to tell JavaScript to treat them as UTC
  const utcDateStr = dateString.includes('Z') ? dateString : dateString + 'Z';
  return parseISO(utcDateStr);
};

export default function AppointmentsPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [inspectionBooking, setInspectionBooking] = useState<InspectionBooking | null>(null);
  const [consultationBooking, setConsultationBooking] = useState<ConsultationBooking | null>(null);
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [showConsultationRescheduleModal, setShowConsultationRescheduleModal] = useState(false);

  useEffect(() => {
    fetchData();
  }, [token]);

  const fetchData = async () => {
    try {
      // Fetch quote and inspection booking data
      const response = await fetch(`/api/inspection-booking/${token}`);
      if (!response.ok) throw new Error('Failed to fetch data');
      
      const data = await response.json();
      setQuote(data.quote);
      
      if (data.inspectionBooking) {
        setInspectionBooking(data.inspectionBooking);
      }

      // Fetch consultation booking data
      try {
        const consultationResponse = await fetch(`/api/consultation-booking/${token}`);
        if (consultationResponse.ok) {
          const consultationData = await consultationResponse.json();
          if (consultationData.consultationBooking) {
            setConsultationBooking(consultationData.consultationBooking);
          }
        }
      } catch (error) {
        console.error('Error fetching consultation:', error);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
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
    { href: `/dashboard/${token}/appointments`, label: 'Appointments', icon: Calendar, active: true },
    { href: `/dashboard/${token}/quote`, label: 'Quote', icon: FileText, active: false },
    { href: `/dashboard/${token}/warranty`, label: 'Warranty', icon: Shield, active: false },
  ];

  // Determine grid columns based on whether consultation exists
  const gridCols = consultationBooking ? 'lg:grid-cols-3' : 'lg:grid-cols-2';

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
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4 sm:mb-8">Your Appointments</h1>

          <div className={`grid gap-4 sm:gap-6 md:grid-cols-2 ${gridCols}`}>
            {/* Video Consultation - Only show if booked */}
            {consultationBooking && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                <div className="p-4 sm:p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center">
                      <div className="w-10 sm:w-12 h-10 sm:h-12 bg-purple-100 rounded-full flex items-center justify-center mr-3 sm:mr-4">
                        <Video className="w-5 sm:w-6 h-5 sm:h-6 text-purple-600" />
                      </div>
                      <div>
                        <h3 className="text-base sm:text-lg font-semibold text-gray-900">Video Consultation</h3>
                        <p className="text-xs sm:text-sm text-gray-600">Discuss your roofing project</p>
                      </div>
                    </div>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                      consultationBooking.status === 'scheduled' ? 'bg-green-100 text-green-800' :
                      consultationBooking.status === 'completed' ? 'bg-blue-100 text-blue-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {consultationBooking.status === 'scheduled' ? 'Scheduled' :
                       consultationBooking.status === 'completed' ? 'Completed' : 
                       'Pending'}
                    </span>
                  </div>

                  <div className="space-y-2 sm:space-y-3">
                    <div className="flex items-center text-xs sm:text-sm">
                      <Calendar className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-gray-400 mr-2 sm:mr-3" />
                      <span className="text-gray-900 font-medium">
                        {formatDateInDetroit(consultationBooking.scheduled_for, 'EEEE, MMMM d, yyyy')}
                      </span>
                    </div>
                    <div className="flex items-center text-xs sm:text-sm">
                      <Clock className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-gray-400 mr-2 sm:mr-3" />
                      <span className="text-gray-600">
                        {formatDateInDetroit(consultationBooking.scheduled_for, 'h:mm a')} (45-60 minutes)
                      </span>
                    </div>
                    <div className="flex items-center text-xs sm:text-sm">
                      <Video className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-gray-400 mr-2 sm:mr-3" />
                      <span className="text-gray-600">
                        Video call - link sent via SMS
                      </span>
                    </div>

                    {consultationBooking.consultation_notes && (
                      <div className="mt-3 p-2 sm:p-3 bg-gray-50 rounded-lg">
                        <p className="text-xs font-medium text-gray-700 mb-1">Notes:</p>
                        <p className="text-xs text-gray-600">{consultationBooking.consultation_notes}</p>
                      </div>
                    )}

                    <div className="pt-3 sm:pt-4 flex flex-col sm:flex-row gap-2 sm:gap-3">
                      <button 
                        onClick={() => setShowConsultationRescheduleModal(true)}
                        className="flex-1 px-3 sm:px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-xs sm:text-sm font-medium"
                      >
                        Reschedule
                      </button>
                      <AddToCalendarDropdown
                        eventTitle="Video Consultation - Honest Roofers"
                        eventDescription={`Video consultation to discuss your roofing project.

What to expect:
- Your specialist will share their screen
- Review measurements and requirements
- Discuss material options and pricing
- Answer all your questions
- Build your custom quote together

Meeting link sent via SMS.

Contact: 248-717-0192`}
                        eventLocation="Video Call"
                        startTime={getDateForCalendar(consultationBooking.scheduled_for)}
                        endTime={getDateForCalendar(consultationBooking.scheduled_end)}
                      />
                    </div>
                  </div>
                </div>

                {/* What to Expect */}
                <div className="bg-gray-50 px-4 sm:px-6 py-3 sm:py-4 border-t">
                  <h4 className="text-xs sm:text-sm font-medium text-gray-900 mb-2">What to Expect</h4>
                  <ul className="text-xs text-gray-600 space-y-1">
                    <li>• Join via the link sent to your phone</li>
                    <li>• Your specialist will share their screen</li>
                    <li>• Review your custom quote in detail</li>
                    <li>• Get all your questions answered</li>
                  </ul>
                </div>
              </div>
            )}

            {/* Pre-Installation Inspection - Mobile Optimized */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <div className="p-4 sm:p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center">
                    <div className="w-10 sm:w-12 h-10 sm:h-12 bg-blue-100 rounded-full flex items-center justify-center mr-3 sm:mr-4">
                      <User className="w-5 sm:w-6 h-5 sm:h-6 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="text-base sm:text-lg font-semibold text-gray-900">Pre-Installation Inspection</h3>
                      <p className="text-xs sm:text-sm text-gray-600">Roof assessment & measurements</p>
                    </div>
                  </div>
                  {inspectionBooking && (
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                      inspectionBooking.status === 'scheduled' ? 'bg-green-100 text-green-800' :
                      inspectionBooking.status === 'completed' ? 'bg-blue-100 text-blue-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {inspectionBooking.status === 'scheduled' ? 'Scheduled' :
                       inspectionBooking.status === 'completed' ? 'Completed' : 
                       'Pending'}
                    </span>
                  )}
                </div>

                {inspectionBooking ? (
                  <div className="space-y-2 sm:space-y-3">
                    <div className="flex items-center text-xs sm:text-sm">
                      <Calendar className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-gray-400 mr-2 sm:mr-3" />
                      <span className="text-gray-900 font-medium">
                        {formatDateInDetroit(inspectionBooking.scheduled_for, 'EEEE, MMMM d, yyyy')}
                      </span>
                    </div>
                    <div className="flex items-center text-xs sm:text-sm">
                      <Clock className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-gray-400 mr-2 sm:mr-3" />
                      <span className="text-gray-600">
                        {formatDateInDetroit(inspectionBooking.scheduled_for, 'h:mm a')} (60 minutes)
                      </span>
                    </div>
                    <div className="flex items-center text-xs sm:text-sm">
                      <MapPin className="w-3.5 sm:w-4 h-3.5 sm:h-4 text-gray-400 mr-2 sm:mr-3" />
                      <span className="text-gray-600">
                        {quote.street}, {quote.city}, {quote.state}
                      </span>
                    </div>

                    {inspectionBooking.special_instructions && (
                      <div className="mt-3 p-2 sm:p-3 bg-gray-50 rounded-lg">
                        <p className="text-xs font-medium text-gray-700 mb-1">Special Instructions:</p>
                        <p className="text-xs text-gray-600">{inspectionBooking.special_instructions}</p>
                      </div>
                    )}

                    <div className="pt-3 sm:pt-4 flex flex-col sm:flex-row gap-2 sm:gap-3">
                      <button 
                        onClick={() => setShowRescheduleModal(true)}
                        className="flex-1 px-3 sm:px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-xs sm:text-sm font-medium"
                      >
                        Reschedule
                      </button>
                      <AddToCalendarDropdown
                        eventTitle="Pre-Installation Roof Inspection - Honest Roofers"
                        eventDescription={`Pre-installation inspection for your roof replacement project.

What to expect:
- Project manager will call before arrival
- Inspection takes approximately 60 minutes
- We'll check for any issues that could affect your quote
- You'll receive an updated quote if changes are needed

${inspectionBooking.special_instructions ? `Special Instructions: ${inspectionBooking.special_instructions}` : ''}

Contact: 248-717-0192`}
                        eventLocation={`${quote.street}, ${quote.city}, ${quote.state} ${quote.zip}`}
                        startTime={getDateForCalendar(inspectionBooking.scheduled_for)}
                        endTime={getDateForCalendar(inspectionBooking.scheduled_end)}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-6 sm:py-8">
                    <Calendar className="w-10 sm:w-12 h-10 sm:h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-sm sm:text-base text-gray-500 mb-4">No inspection scheduled yet</p>
                    <button 
                      onClick={() => router.push(`/quote-review/${token}`)}
                      className="px-3 sm:px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-xs sm:text-sm font-medium"
                    >
                      Schedule Inspection
                    </button>
                  </div>
                )}
              </div>

              {/* What to Expect - Mobile Optimized */}
              <div className="bg-gray-50 px-4 sm:px-6 py-3 sm:py-4 border-t">
                <h4 className="text-xs sm:text-sm font-medium text-gray-900 mb-2">What to Expect</h4>
                <ul className="text-xs text-gray-600 space-y-1">
                  <li>• Project manager will call before arrival</li>
                  <li>• Inspection takes approximately 60 minutes</li>
                  <li>• We'll check for any issues that could affect your quote</li>
                  <li>• You'll receive an updated quote if changes are needed</li>
                </ul>
              </div>
            </div>

            {/* Roof Replacement Appointment - Mobile Optimized */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden opacity-60">
              <div className="p-4 sm:p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center">
                    <div className="w-10 sm:w-12 h-10 sm:h-12 bg-gray-100 rounded-full flex items-center justify-center mr-3 sm:mr-4">
                      <CheckCircle className="w-5 sm:w-6 h-5 sm:h-6 text-gray-400" />
                    </div>
                    <div>
                      <h3 className="text-base sm:text-lg font-semibold text-gray-900">Roof Replacement</h3>
                      <p className="text-xs sm:text-sm text-gray-600">Full roof installation</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                    Pending
                  </span>
                </div>

                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 sm:p-4">
                  <div className="flex">
                    <AlertCircle className="w-4 sm:w-5 h-4 sm:h-5 text-yellow-600 mr-2 flex-shrink-0" />
                    <div>
                      <p className="text-xs sm:text-sm text-yellow-800 font-medium">Inspection Required First</p>
                      <p className="text-xs sm:text-sm text-yellow-700 mt-1">
                        We'll schedule your roof replacement after completing the pre-installation inspection.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 text-center">
                  <button 
                    disabled
                    className="px-3 sm:px-4 py-2 bg-gray-100 text-gray-400 rounded-lg cursor-not-allowed text-xs sm:text-sm font-medium"
                  >
                    Available After Inspection
                  </button>
                </div>
              </div>

              {/* Timeline - Mobile Optimized */}
              <div className="bg-gray-50 px-4 sm:px-6 py-3 sm:py-4 border-t">
                <h4 className="text-xs sm:text-sm font-medium text-gray-900 mb-2">Typical Timeline</h4>
                <ul className="text-xs text-gray-600 space-y-1">
                  <li>• Schedule within 1-2 weeks of inspection</li>
                  <li>• Installation completed in 1 day</li>
                  <li>• Weather permitting</li>
                  <li>• Full crew with on-site project manager</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Contact Section - Mobile Optimized */}
          <div className="mt-6 sm:mt-8 bg-white rounded-lg shadow-sm border border-gray-200 p-4 sm:p-6">
            <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-3 sm:mb-4">Need Help?</h3>
            <div className="grid gap-3 sm:gap-4 md:grid-cols-2">
              <a href="tel:586-300-2525" className="flex items-center p-3 sm:p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                <div className="w-8 sm:w-10 h-8 sm:h-10 bg-blue-100 rounded-full flex items-center justify-center mr-3 sm:mr-4">
                  <svg className="w-4 sm:w-5 h-4 sm:h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm sm:text-base font-medium text-gray-900">Call Us</p>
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
                  <p className="text-sm sm:text-base font-medium text-gray-900">Email Us</p>
                  <p className="text-xs sm:text-sm text-gray-600">office@honestroofers.com</p>
                </div>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Reschedule Modal for Inspections */}
      {showRescheduleModal && inspectionBooking && quote && (
        <RescheduleModal
          isOpen={showRescheduleModal}
          onClose={() => setShowRescheduleModal(false)}
          token={token}
          currentBooking={{
            id: inspectionBooking.id,
            scheduled_for: inspectionBooking.scheduled_for,
            cal_booking_uid: inspectionBooking.cal_booking_uid,
            special_instructions: inspectionBooking.special_instructions
          }}
          customerInfo={{
            first_name: quote.first_name,
            last_name: quote.last_name,
            email: quote.email,
            phone: quote.phone,
            street: quote.street,
            city: quote.city,
            state: quote.state,
            zip: quote.zip
          }}
          onSuccess={() => {
            setShowRescheduleModal(false);
            fetchData(); // Refresh the page data
          }}
          appointmentType="inspection"
        />
      )}

      {/* Reschedule Modal for Consultations */}
      {showConsultationRescheduleModal && consultationBooking && quote && (
        <RescheduleModal
          isOpen={showConsultationRescheduleModal}
          onClose={() => setShowConsultationRescheduleModal(false)}
          token={token}
          currentBooking={{
            id: consultationBooking.id,
            scheduled_for: consultationBooking.scheduled_for,
            cal_booking_uid: consultationBooking.cal_booking_uid,
            special_instructions: consultationBooking.consultation_notes
          }}
          customerInfo={{
            first_name: quote.first_name,
            last_name: quote.last_name,
            email: quote.email,
            phone: quote.phone,
            street: quote.street,
            city: quote.city,
            state: quote.state,
            zip: quote.zip
          }}
          onSuccess={() => {
            setShowConsultationRescheduleModal(false);
            fetchData(); // Refresh the page data
          }}
          appointmentType="consultation"
        />
      )}
    </>
  );
}