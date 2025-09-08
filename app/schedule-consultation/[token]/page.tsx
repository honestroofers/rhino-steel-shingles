// app/schedule-consultation/[token]/page.tsx
'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import UniversalHeader from '@/app/components/UniversalHeader';
import { Check, Video, Clock, Calendar, ArrowRight, AlertCircle, ChevronLeft, ChevronRight, MapPin, Phone, User, CheckCircle } from 'lucide-react';
import { format, addDays, startOfWeek, addMonths, isSameDay, isAfter, isBefore, parseISO, startOfMonth, endOfMonth, eachDayOfInterval } from 'date-fns';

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
}

interface TimeSlot {
  time: string;
  datetime: string;
  available: boolean;
}

export default function ScheduleConsultationPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const router = useRouter();
  
  const [quote, setQuote] = useState<Quote | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1); // Start of current month
  });
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [availableSlots, setAvailableSlots] = useState<Record<string, TimeSlot[]>>({});
  const [loadingSlots, setLoadingSlots] = useState(true); // Start with true
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [booking, setBooking] = useState(false);
  const [bookingComplete, setBookingComplete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [bookingDetails, setBookingDetails] = useState<any>(null);
  const [redirectCountdown, setRedirectCountdown] = useState(3);

  useEffect(() => {
    fetchQuoteData();
  }, [token]);

  useEffect(() => {
    console.log('Current month changed, fetching availability for:', format(currentMonth, 'MMMM yyyy'));
    fetchAvailability();
  }, [currentMonth]);

  // Debug current state
  useEffect(() => {
    console.log('Available slots updated:', availableSlots);
    console.log('Number of dates with slots:', Object.keys(availableSlots).length);
    if (Object.keys(availableSlots).length > 0) {
      console.log('First available date:', Object.keys(availableSlots)[0]);
      console.log('Slots for that date:', availableSlots[Object.keys(availableSlots)[0]]);
    }
    // Force a re-render when slots are updated
    if (Object.keys(availableSlots).length > 0) {
      setLoadingSlots(false);
    }
  }, [availableSlots]);

  // Handle countdown timer for redirect
  useEffect(() => {
    if (bookingComplete && redirectCountdown > 0) {
      const timer = setTimeout(() => {
        setRedirectCountdown(redirectCountdown - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (bookingComplete && redirectCountdown === 0) {
      router.push(`/dashboard/${token}/appointments`);
    }
  }, [bookingComplete, redirectCountdown, token, router]);

  const fetchQuoteData = async () => {
    try {
      const response = await fetch(`/api/status/${token}`);
      
      if (!response.ok) throw new Error('Failed to fetch quote');
      const data = await response.json();
      
      setQuote({
        token: data.token,
        first_name: data.firstName || data.first_name,
        last_name: data.lastName || data.last_name,
        email: data.email,
        phone: data.phone,
        street: data.street,
        city: data.city,
        state: data.state,
        zip: data.zip
      });
      
      // Fetch availability after quote is loaded
      fetchAvailability();
    } catch (error) {
      console.error('Error fetching quote:', error);
      setError('Unable to load your information. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailability = async () => {
    console.log('Fetching availability for month:', format(currentMonth, 'MMMM yyyy'));
    setLoadingSlots(true);
    try {
      // Get the visible date range (includes days from prev/next month)
      const firstDay = startOfMonth(currentMonth);
      const lastDay = endOfMonth(currentMonth);
      const calendarStart = startOfWeek(firstDay); // First visible date
      const calendarEnd = addDays(startOfWeek(lastDay), 6); // Last visible date
      
      const dateFrom = format(calendarStart, 'yyyy-MM-dd');
      const dateTo = format(calendarEnd, 'yyyy-MM-dd');
      
      console.log('Fetching from:', dateFrom, 'to:', dateTo);
      console.log('This includes dates from', format(calendarStart, 'MMM'), 'to', format(calendarEnd, 'MMM'));
      
      const response = await fetch(
        `/api/scheduling/availability?dateFrom=${dateFrom}&dateTo=${dateTo}&type=consultation`
      );
      
      if (response.ok) {
        const data = await response.json();
        console.log('Received availability data:', data);
        setAvailableSlots(data.availableSlots || {});
      } else {
        console.error('Failed to fetch availability:', response.status);
      }
    } catch (error) {
      console.error('Error fetching availability:', error);
    } finally {
      setLoadingSlots(false);
    }
  };

  const handleMonthChange = (direction: 'prev' | 'next') => {
    const newMonth = direction === 'prev' 
      ? addMonths(currentMonth, -1)
      : addMonths(currentMonth, 1);
    setCurrentMonth(newMonth);
  };

  const getDaysInMonth = () => {
    const firstDay = startOfMonth(currentMonth);
    const lastDay = endOfMonth(currentMonth);
    const startDate = startOfWeek(firstDay);
    const endDate = addDays(startOfWeek(lastDay), 6);
    
    return eachDayOfInterval({ start: startDate, end: endDate });
  };

  const handleDateSelect = (date: Date) => {
    setSelectedDate(date);
    setSelectedTime(null);
  };

  const handleTimeSelect = (time: string) => {
    setSelectedTime(time);
    setShowConfirmation(true);
  };

  const handleConfirmBooking = async () => {
    if (!selectedDate || !selectedTime || !quote) return;

    setConfirmLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/scheduling/book-consultation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          date: format(selectedDate, 'yyyy-MM-dd'),
          time: selectedTime,
          customerName: `${quote.first_name} ${quote.last_name}`,
          customerEmail: quote.email,
          customerPhone: quote.phone,
          address: `${quote.street}, ${quote.city}, ${quote.state} ${quote.zip}`,
          topics: 'General roofing consultation',
          specialRequests: specialInstructions,
          consultationType: 'video-call'
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to schedule consultation');
      }

      const data = await response.json();
      setBookingDetails({
        ...data.booking,
        selectedDate,
        selectedTime,
        confirmationNumber: data.booking?.confirmationNumber || data.booking?.id
      });
      setBookingComplete(true);
      setShowConfirmation(false);
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setConfirmLoading(false);
    }
  };

  const today = new Date();
  const minDate = addDays(today, 1);
  
  console.log('Today is:', format(today, 'yyyy-MM-dd HH:mm'));
  console.log('Current month state:', format(currentMonth, 'yyyy-MM-dd'));
  console.log('Min booking date:', format(minDate, 'yyyy-MM-dd'));

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 py-16">
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!quote) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 py-16">
          <div className="text-center">
            <p className="text-red-600">Unable to load quote information.</p>
          </div>
        </div>
      </div>
    );
  }

  const customerAddress = `${quote.street}, ${quote.city}, ${quote.state} ${quote.zip}`;

  // Confirmation Screen
  if (showConfirmation && selectedDate && selectedTime) {
    return (
      <div className="min-h-screen bg-gray-50">
        <UniversalHeader
          currentStep="quote-method"
          customerName={`${quote.first_name} ${quote.last_name}`}
          customerAddress={customerAddress}
          logoUrl="/logo.webp"
          token={token}
        />
        
        <div className="max-w-3xl mx-auto px-4 py-8">
          <div className="bg-white rounded-lg overflow-hidden shadow-xl">
            {/* Header */}
            <div className="px-6 py-4 border-b">
              <h2 className="text-xl font-semibold text-gray-900">
                Confirm Your Video Consultation
              </h2>
            </div>

            {/* Two Column Content */}
            <div className="flex flex-col md:flex-row">
              {/* Left Column - Appointment Details */}
              <div className="flex-1 p-6 md:border-r">
                <h3 className="font-semibold text-gray-900 mb-4">Consultation Details</h3>
                
                <div className="space-y-4">
                  <div className="flex items-start">
                    <Calendar className="w-5 h-5 text-gray-400 mr-3 mt-0.5" />
                    <div>
                      <p className="font-medium text-gray-900">
                        {format(selectedDate, 'EEEE, MMMM d, yyyy')}
                      </p>
                      <p className="text-sm text-gray-600">{selectedTime}</p>
                    </div>
                  </div>

                  <div className="flex items-start">
                    <Video className="w-5 h-5 text-gray-400 mr-3 mt-0.5" />
                    <div>
                      <p className="font-medium text-gray-900">Video Call</p>
                      <p className="text-sm text-gray-600">Link will be sent via SMS</p>
                    </div>
                  </div>

                  <div className="flex items-start">
                    <Clock className="w-5 h-5 text-gray-400 mr-3 mt-0.5" />
                    <div>
                      <p className="font-medium text-gray-900">Duration</p>
                      <p className="text-sm text-gray-600">60 minutes</p>
                    </div>
                  </div>

                  <div className="flex items-start">
                    <Phone className="w-5 h-5 text-gray-400 mr-3 mt-0.5" />
                    <div>
                      <p className="font-medium text-gray-900">Contact</p>
                      <p className="text-sm text-gray-600">{quote.phone}</p>
                    </div>
                  </div>
                </div>

                {/* Special Instructions */}
                <div className="mt-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Special Instructions (Optional)
                  </label>
                  <textarea
                    value={specialInstructions}
                    onChange={(e) => setSpecialInstructions(e.target.value)}
                    placeholder="Specific questions, concerns, or topics you'd like to discuss..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                    rows={3}
                  />
                </div>
              </div>

              {/* Right Column - What to Expect */}
              <div className="flex-1 p-6">
                <h3 className="font-semibold text-gray-900 mb-4">What to Expect</h3>
                <p className="text-sm text-gray-600 mb-4">
                  During your video consultation, our roofing specialist will:
                </p>
                <ul className="space-y-3 text-sm text-gray-600 mb-6">
                  <li className="flex items-start">
                    <span className="text-blue-600 mr-2 mt-0.5">•</span>
                    <span>Review your property measurements and requirements</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-blue-600 mr-2 mt-0.5">•</span>
                    <span>Discuss roofing materials and package options</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-blue-600 mr-2 mt-0.5">•</span>
                    <span>Answer all your questions about the project</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-blue-600 mr-2 mt-0.5">•</span>
                    <span>Help you select the best solution for your home</span>
                  </li>
                  <li className="flex items-start">
                    <span className="text-blue-600 mr-2 mt-0.5">•</span>
                    <span>Provide pricing and timeline information</span>
                  </li>
                </ul>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-800">
                  <p className="font-medium mb-1">Screen Sharing Available</p>
                  <p>Your roofing specialist will share their screen to walk you through your personalized quote, explaining each component and cost in detail.</p>
                </div>
              </div>
            </div>

            {/* Footer with Buttons */}
            <div className="px-6 py-4 border-t bg-gray-50">
              {error && (
                <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-4 flex items-start">
                  <AlertCircle className="w-5 h-5 text-red-600 mr-2 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-red-800">{error}</p>
                </div>
              )}
              
              <div className="flex gap-3">
                <button
                  onClick={() => setShowConfirmation(false)}
                  className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium bg-white"
                >
                  Back
                </button>
                <button
                  onClick={handleConfirmBooking}
                  disabled={confirmLoading}
                  className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                >
                  {confirmLoading ? 'Scheduling...' : 'Confirm Consultation'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Success Screen
  if (bookingComplete && bookingDetails) {
    return (
      <div className="min-h-screen bg-gray-50">
        <UniversalHeader
          currentStep="quote-method"
          customerName={`${quote.first_name} ${quote.last_name}`}
          customerAddress={customerAddress}
          logoUrl="/logo.webp"
          token={token}
        />
        
        <div className="max-w-md mx-auto px-4 py-16">
          <div className="bg-white rounded-lg p-8">
            {/* Success Icon */}
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-12 h-12 text-green-600" />
            </div>
            
            {/* Success Message */}
            <h3 className="text-2xl font-bold text-gray-900 text-center mb-2">
              Consultation Scheduled!
            </h3>
            
            <p className="text-gray-600 text-center mb-8">
              We've sent the meeting link to {quote.phone}
            </p>
            
            {/* Appointment Details Card */}
            <div className="bg-gray-50 rounded-lg p-6 mb-6">
              <h4 className="font-semibold text-gray-900 mb-4 flex items-center">
                <Video className="w-5 h-5 mr-2 text-gray-600" />
                Your Video Consultation
              </h4>
              <div className="space-y-3 text-sm">
                <div className="flex items-start">
                  <div className="text-gray-400 mr-3">Date:</div>
                  <div>
                    <p className="font-medium text-gray-900">
                      {format(bookingDetails.selectedDate, 'EEEE, MMMM d, yyyy')}
                    </p>
                    <p className="text-gray-600">{bookingDetails.selectedTime}</p>
                  </div>
                </div>
                {bookingDetails.confirmationNumber && (
                  <div className="flex items-start">
                    <div className="text-gray-400 mr-3">Confirmation:</div>
                    <p className="text-gray-900 font-mono text-xs">
                      {bookingDetails.confirmationNumber}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* What's Next */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <h4 className="font-semibold text-blue-900 mb-2">What's Next?</h4>
              <ol className="text-sm text-blue-800 space-y-1 list-decimal list-inside">
                <li>Save the meeting link from your SMS</li>
                <li>We'll send a reminder 1 hour before</li>
                <li>Join the video call at your scheduled time</li>
                <li>Have your questions ready!</li>
              </ol>
            </div>

            {/* Redirect Message with Countdown */}
            <div className="text-center">
              <p className="text-sm text-gray-600 mb-4">
                Redirecting to your dashboard in <span className="font-bold text-blue-600">{redirectCountdown}</span> seconds...
              </p>
              
              {/* Progress bar for countdown */}
              <div className="w-full bg-gray-200 rounded-full h-1.5 mb-6">
                <div 
                  className="bg-blue-600 h-1.5 rounded-full transition-all duration-1000"
                  style={{ width: `${((3 - redirectCountdown) / 3) * 100}%` }}
                />
              </div>

              {/* Manual Navigation Button */}
              <button
                onClick={() => router.push(`/dashboard/${token}/appointments`)}
                className="text-sm text-blue-600 hover:text-blue-700 font-medium"
              >
                Go to dashboard now →
              </button>
            </div>

            {/* Contact Info */}
            <div className="mt-6 pt-6 border-t text-center text-sm text-gray-500">
              Questions? Call us at{' '}
              <a href="tel:248-717-0192" className="text-blue-600 hover:text-blue-700 font-medium">
                248-717-0192
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Main Calendar View
  return (
    <div className="min-h-screen bg-gray-50">
      <UniversalHeader
        currentStep="quote-method"
        customerName={`${quote.first_name} ${quote.last_name}`}
        customerAddress={customerAddress}
        logoUrl="/logo.webp"
        token={token}
      />

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="bg-white rounded-lg overflow-hidden shadow-xl">
          {/* Header */}
          <div className="px-6 py-4 border-b">
            <h2 className="text-xl font-semibold text-gray-900">
              Schedule Video Consultation
            </h2>
          </div>

          {/* Three Column Layout */}
          <div className="flex h-[calc(75vh-73px)]">
            {/* Left Column - Event Info */}
            <div className="w-72 border-r bg-gray-50 p-5 overflow-y-auto">
              <div className="mb-6">
                <div className="flex items-center mb-4">
                  <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mr-3">
                    <Video className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">Honest Roofers</h3>
                    <p className="text-sm text-gray-600">Video Consultation</p>
                  </div>
                </div>

                <div className="space-y-3 text-sm">
                  <div className="flex items-center text-gray-600">
                    <Clock className="w-4 h-4 mr-3 text-gray-400" />
                    <span>60 minutes</span>
                  </div>
                  <div className="flex items-start text-gray-600">
                    <Video className="w-4 h-4 mr-3 text-gray-400 mt-0.5" />
                    <span>Video call with screen sharing</span>
                  </div>
                  <div className="flex items-center text-gray-600">
                    <Phone className="w-4 h-4 mr-3 text-gray-400" />
                    <span>{quote.phone}</span>
                  </div>
                </div>
              </div>

              <div className="border-t pt-6">
                <h4 className="font-medium text-gray-900 mb-3">Description</h4>
                <p className="text-sm text-gray-600 leading-relaxed">
                  Meet with our roofing specialist to discuss your project in detail:
                </p>
                <ul className="mt-3 space-y-2 text-sm text-gray-600">
                  <li className="flex items-start">
                    <span className="text-blue-600 mr-2">•</span>
                    Review measurements & requirements
                  </li>
                  <li className="flex items-start">
                    <span className="text-blue-600 mr-2">•</span>
                    Explore material options
                  </li>
                  <li className="flex items-start">
                    <span className="text-blue-600 mr-2">•</span>
                    Discuss warranties & pricing
                  </li>
                  <li className="flex items-start">
                    <span className="text-blue-600 mr-2">•</span>
                    Answer all your questions
                  </li>
                </ul>
                <p className="text-sm text-gray-600 mt-4 leading-relaxed">
                  You'll receive the video meeting link via SMS. We'll help you choose the perfect roofing solution for your home.
                </p>
              </div>
            </div>

            {/* Center Column - Calendar */}
            <div className="flex-1 p-6 overflow-y-auto">
              {/* Month Navigation */}
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-gray-900">
                  {format(currentMonth, 'MMMM yyyy')}
                </h3>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleMonthChange('prev')}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                    disabled={isBefore(addMonths(currentMonth, -1), today)}
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => handleMonthChange('next')}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Calendar Grid */}
              <div>
                {/* Day Headers */}
                <div className="grid grid-cols-7 gap-1 mb-2">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                    <div key={day} className="text-center text-xs font-medium text-gray-500 py-2">
                      {day}
                    </div>
                  ))}
                </div>

                {/* Days */}
                <div className="grid grid-cols-7 gap-1">
                  {getDaysInMonth().map((date, index) => {
                    const isCurrentMonth = date.getMonth() === currentMonth.getMonth();
                    const isVisibleMonth = true; // All visible dates are selectable
                    const isToday = isSameDay(date, today);
                    const isPast = isBefore(date, today); // Changed from minDate to today
                    const isSelected = selectedDate && isSameDay(date, selectedDate);
                    const dateKey = format(date, 'yyyy-MM-dd');
                    const hasAvailability = availableSlots[dateKey] && availableSlots[dateKey].length > 0;
                    
                    // Debug specific dates
                    if (dateKey === '2025-07-31' || dateKey === '2025-07-30' || dateKey === '2025-08-01') {
                      console.log(`Date ${dateKey}: isCurrentMonth=${isCurrentMonth}, isPast=${isPast}, hasAvailability=${hasAvailability}, slots=${availableSlots[dateKey]?.length || 0}, availableSlots[dateKey]=`, availableSlots[dateKey]);
                    }

                    return (
                      <button
                        key={index}
                        onClick={() => !isPast && hasAvailability && handleDateSelect(date)}
                        disabled={isPast || !hasAvailability}
                        className={`
                          aspect-square p-2 text-sm rounded-lg transition-all relative
                          ${!isCurrentMonth ? 'text-gray-500' : ''}
                          ${isToday ? 'font-semibold' : ''}
                          ${isSelected ? 'bg-blue-600 text-white hover:bg-blue-700' : ''}
                          ${!isSelected && hasAvailability && !isPast ? 'hover:bg-gray-100' : ''}
                          ${isPast || !hasAvailability ? 'text-gray-300 cursor-not-allowed' : ''}
                          ${hasAvailability && !isPast && !isSelected ? 'text-gray-900' : ''}
                        `}
                      >
                        <span>{format(date, 'd')}</span>
                        {hasAvailability && !isPast && (
                          <div className="absolute bottom-1 left-1/2 transform -translate-x-1/2">
                            <div className="w-1 h-1 bg-green-500 rounded-full"></div>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Error Message */}
              {error && (
                <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4 flex items-start">
                  <AlertCircle className="w-5 h-5 text-red-600 mr-2 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-red-800">{error}</p>
                </div>
              )}
            </div>

            {/* Right Column - Time Slots */}
            <div className="w-72 border-l bg-gray-50 p-5 overflow-y-auto">
              {selectedDate ? (
                <>
                  <h3 className="font-semibold text-gray-900 mb-4">
                    {format(selectedDate, 'EEEE, MMMM d')}
                  </h3>
                  
                  {loadingSlots ? (
                    <div className="text-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                    </div>
                  ) : (
                    <>
                      {availableSlots[format(selectedDate, 'yyyy-MM-dd')]?.length > 0 ? (
                        <div className="space-y-2">
                          {availableSlots[format(selectedDate, 'yyyy-MM-dd')].map((slot) => (
                            <button
                              key={slot.time}
                              onClick={() => handleTimeSelect(slot.time)}
                              className={`
                                w-full py-3 px-4 text-sm rounded-lg transition-all font-medium
                                ${selectedTime === slot.time 
                                  ? 'bg-blue-600 text-white' 
                                  : 'bg-white hover:bg-gray-100 text-gray-700 border border-gray-200'
                                }
                              `}
                            >
                              {slot.time}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <p className="text-center text-gray-500 py-8">
                          No available times for this date
                        </p>
                      )}
                    </>
                  )}
                </>
              ) : (
                <div className="text-center text-gray-500 py-8">
                  <Calendar className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p>Select a date to view available times</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}