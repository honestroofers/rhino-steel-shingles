// app/quote-review/[token]/components/modals/ScheduleModal.tsx

import { useState, useEffect } from 'react';
import { X, Calendar, Clock, MapPin, Phone, AlertCircle, ChevronLeft, ChevronRight, User, CheckCircle } from 'lucide-react';
import { Quote } from '../../types';
import { format, addDays, startOfWeek, addMonths, isSameDay, isAfter, isBefore, parseISO, startOfMonth, endOfMonth, eachDayOfInterval, getDay, setHours, setMinutes, addMinutes } from 'date-fns';

// Declare Intercom type for TypeScript
declare global {
  interface Window {
    Intercom: any;
  }
}

interface ScheduleModalProps {
  quote: Quote;
  onClose: () => void;
}

interface TimeSlot {
  time: string;
  datetime: string;
  available: boolean;
}

export function ScheduleModal({ quote, onClose }: ScheduleModalProps) {
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1); // Start of current month
  });
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [availableSlots, setAvailableSlots] = useState<Record<string, TimeSlot[]>>({});
  const [loadingSlots, setLoadingSlots] = useState(true); // Start with true
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [bookingDetails, setBookingDetails] = useState<any>(null);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [redirectCountdown, setRedirectCountdown] = useState(3);
  const [mobileView, setMobileView] = useState<'calendar' | 'times'>('calendar');

  // Hide Intercom when modal is open
  useEffect(() => {
    // Hide Intercom when component mounts
    if (window.Intercom) {
      window.Intercom('hide');
    }
    
    // Don't automatically show Intercom when component unmounts
    // Let the user manually open it if they want
    return () => {
      // Removed the automatic show on cleanup to prevent unwanted popup
    };
  }, []); // Empty dependency array - runs once on mount/unmount

  // Fetch availability when component mounts or month changes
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
    if (showSuccess && redirectCountdown > 0) {
      const timer = setTimeout(() => {
        setRedirectCountdown(redirectCountdown - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (showSuccess && redirectCountdown === 0) {
      window.location.href = `/dashboard/${quote.token}/appointments`;
    }
  }, [showSuccess, redirectCountdown, quote.token]);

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
        `/api/scheduling/availability?dateFrom=${dateFrom}&dateTo=${dateTo}`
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
    // On mobile, switch to time view after selecting date
    if (window.innerWidth < 768) {
      setMobileView('times');
    }
  };

  const handleTimeSelect = (time: string) => {
    setSelectedTime(time);
    setShowConfirmation(true);
  };

  const handleConfirmBooking = async () => {
    if (!selectedDate || !selectedTime) return;

    setConfirmLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/scheduling/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: quote.token,
          date: format(selectedDate, 'yyyy-MM-dd'),
          time: selectedTime,
          customerName: `${quote.first_name} ${quote.last_name}`,
          customerEmail: quote.email,
          customerPhone: quote.phone,
          specialInstructions,
          address: `${quote.street}, ${quote.city}, ${quote.state} ${quote.zip}`
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to schedule inspection');
      }

      const data = await response.json();
      setBookingDetails({
        ...data.booking,
        selectedDate,
        selectedTime,
        confirmationNumber: data.booking?.cal_booking_uid || data.booking?.id
      });
      setShowSuccess(true);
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

  // Confirmation Screen - Mobile Optimized & Compact
  if (showConfirmation && selectedDate && selectedTime) {
    return (
      <div 
        className="fixed inset-0 bg-black/50 z-[999999] flex items-center justify-center p-4" 
        style={{ 
          position: 'fixed',
          top: '0',
          left: '0',
          right: '0',
          bottom: '0',
          margin: '0',
          marginTop: '0 !important'
        }}
      >
        <div className="bg-white rounded-lg w-full max-w-2xl max-h-[85vh] overflow-auto shadow-2xl">
          {/* Header */}
          <div className="px-4 py-3 border-b flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">
              Confirm Appointment
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors p-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content - Single column, compact */}
          <div className="p-4">
            {/* Appointment Details - Compact Card */}
            <div className="bg-gray-50 rounded-lg p-4 mb-4">
              <div className="space-y-2">
                <div className="flex items-center">
                  <Calendar className="w-4 h-4 text-gray-400 mr-2 flex-shrink-0" />
                  <div className="flex-1">
                    <span className="font-medium text-gray-900 text-sm">
                      {format(selectedDate, 'EEE, MMM d, yyyy')}
                    </span>
                    <span className="text-gray-600 text-sm"> at {selectedTime}</span>
                  </div>
                </div>

                <div className="flex items-center">
                  <MapPin className="w-4 h-4 text-gray-400 mr-2 flex-shrink-0" />
                  <span className="text-gray-600 text-sm">
                    {quote.street}, {quote.city}
                  </span>
                </div>

                <div className="flex items-center">
                  <Clock className="w-4 h-4 text-gray-400 mr-2 flex-shrink-0" />
                  <span className="text-gray-600 text-sm">60 minutes</span>
                </div>
              </div>
            </div>

            {/* Special Instructions - Compact */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Special Instructions (Optional)
              </label>
              <textarea
                value={specialInstructions}
                onChange={(e) => setSpecialInstructions(e.target.value)}
                placeholder="Gate codes, parking instructions..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                rows={2}
              />
            </div>

            {/* What to Expect */}
            <div className="mb-4">
              <p className="text-sm font-medium text-gray-700 mb-2">What to expect:</p>
              <ul className="space-y-1 text-sm text-gray-600">
                <li className="flex items-start">
                  <span className="text-blue-600 mr-2">•</span>
                  <span>Inspector will check for ventilation issues</span>
                </li>
                <li className="flex items-start">
                  <span className="text-blue-600 mr-2">•</span>
                  <span>Identify any rotted wood or structural concerns</span>
                </li>
                <li className="flex items-start">
                  <span className="text-blue-600 mr-2">•</span>
                  <span>Measure skylights if replacement needed</span>
                </li>
              </ul>
            </div>

            {/* Info Box - Compact */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800 mb-4">
              <p className="font-medium">No surprise charges - if no issues found, your quote stays the same!</p>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-3 flex items-start">
                <AlertCircle className="w-4 h-4 text-red-600 mr-2 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-red-800">{error}</p>
              </div>
            )}
          </div>

          {/* Footer with Buttons - Sticky */}
          <div className="px-4 py-3 border-t bg-gray-50 sticky bottom-0">
            <div className="flex gap-3">
              <button
                onClick={() => setShowConfirmation(false)}
                className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium bg-white text-sm"
              >
                Back
              </button>
              <button
                onClick={handleConfirmBooking}
                disabled={confirmLoading}
                className="flex-1 px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium text-sm"
              >
                {confirmLoading ? 'Scheduling...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

// ============================================
// Updated Confirmation Screen for RescheduleModal.tsx
// Replace the confirmation screen section with this:

  // Confirmation Screen - Mobile Optimized & Compact
  if (showConfirmation && selectedDate && selectedTime) {
    return (
      <ModalWrapper>
        <div className="fixed inset-0 bg-black/50 z-[999999] flex items-center justify-center p-4">
          <div className="bg-white rounded-lg w-full max-w-2xl max-h-[85vh] overflow-auto shadow-2xl">
            {/* Header */}
            <div className="px-4 py-3 border-b flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">
                Confirm Reschedule
              </h2>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600 transition-colors p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content - Single column, compact */}
            <div className="p-4">
              {/* Current appointment - Very compact */}
              <div className="mb-3 p-2.5 bg-amber-50 rounded-lg border border-amber-200">
                <p className="text-sm">
                  <span className="font-medium text-amber-900">Current:</span>{' '}
                  <span className="text-amber-800">
                    {formatDateInDetroit(currentBooking.scheduled_for, 'EEE, MMM d')} at{' '}
                    {formatDateInDetroit(currentBooking.scheduled_for, 'h:mm a')}
                  </span>
                </p>
              </div>

              {/* New appointment - Compact card */}
              <div className="bg-gray-50 rounded-lg p-4 mb-4">
                <p className="font-medium text-gray-900 text-sm mb-2">New Appointment</p>
                <div className="space-y-2">
                  <div className="flex items-center">
                    <Calendar className="w-4 h-4 text-gray-400 mr-2 flex-shrink-0" />
                    <div className="flex-1">
                      <span className="font-medium text-gray-900 text-sm">
                        {format(selectedDate, 'EEE, MMM d, yyyy')}
                      </span>
                      <span className="text-gray-600 text-sm"> at {selectedTime}</span>
                    </div>
                  </div>

                  <div className="flex items-center">
                    <MapPin className="w-4 h-4 text-gray-400 mr-2 flex-shrink-0" />
                    <span className="text-gray-600 text-sm">
                      {customerInfo.street}, {customerInfo.city}
                    </span>
                  </div>

                  <div className="flex items-center">
                    <Clock className="w-4 h-4 text-gray-400 mr-2 flex-shrink-0" />
                    <span className="text-gray-600 text-sm">60 minutes</span>
                  </div>
                </div>
              </div>

              {/* Special Instructions - Compact */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Special Instructions (Optional)
                </label>
                <textarea
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  placeholder="Gate codes, parking instructions..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
                  rows={2}
                />
              </div>

              {/* Info Box - Compact */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800 mb-4">
                <p className="font-medium">Same inspection scope - only the date is changing!</p>
              </div>

              {/* Error Message */}
              {error && (
                <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-3 flex items-start">
                  <AlertCircle className="w-4 h-4 text-red-600 mr-2 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-red-800">{error}</p>
                </div>
              )}
            </div>

            {/* Footer with Buttons - Sticky */}
            <div className="px-4 py-3 border-t bg-gray-50 sticky bottom-0">
              <div className="flex gap-3">
                <button
                  onClick={() => setShowConfirmation(false)}
                  className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium bg-white text-sm"
                >
                  Back
                </button>
                <button
                  onClick={handleConfirmReschedule}
                  disabled={confirmLoading}
                  className="flex-1 px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium text-sm"
                >
                  {confirmLoading ? 'Rescheduling...' : 'Confirm'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </ModalWrapper>
    );
  }

  // Main Modal - Mobile Optimized with Tabs
  return (
    <div className="fixed inset-0 bg-black/50 z-[999999] flex items-center justify-center p-4" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      <div className="bg-white rounded-lg w-full max-w-5xl max-h-[85vh] sm:max-h-[75vh] overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3 sm:py-4 border-b flex items-center justify-between">
          <h2 className="text-lg sm:text-xl font-semibold text-gray-900">
            Schedule Pre-Installation Inspection
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors p-1"
          >
            <X className="w-5 sm:w-6 h-5 sm:h-6" />
          </button>
        </div>

        {/* Mobile Tab Navigation */}
        <div className="md:hidden border-b bg-gray-50">
          <div className="flex">
            <button
              onClick={() => setMobileView('calendar')}
              className={`flex-1 py-3 text-sm font-medium ${
                mobileView === 'calendar'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-600'
              }`}
            >
              Select Date
            </button>
            <button
              onClick={() => setMobileView('times')}
              disabled={!selectedDate}
              className={`flex-1 py-3 text-sm font-medium ${
                mobileView === 'times'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-600'
              } ${!selectedDate ? 'opacity-50' : ''}`}
            >
              Select Time
            </button>
          </div>
        </div>

        {/* Desktop Three Column Layout / Mobile Single View */}
        <div className="flex flex-col md:flex-row max-h-[calc(85vh-8rem)] overflow-y-auto">
          {/* Left Column - Event Info (Hidden on mobile) */}
          <div className="hidden md:block w-72 border-r bg-gray-50 p-5 overflow-y-auto">
            <div className="mb-6">
              <div className="flex items-center mb-4">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mr-3">
                  <User className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Honest Roofers</h3>
                  <p className="text-sm text-gray-600">Pre-Installation Inspection</p>
                </div>
              </div>

              <div className="space-y-3 text-sm">
                <div className="flex items-center text-gray-600">
                  <Clock className="w-4 h-4 mr-3 text-gray-400" />
                  <span>60 minutes</span>
                </div>
                <div className="flex items-start text-gray-600">
                  <MapPin className="w-4 h-4 mr-3 text-gray-400 mt-0.5" />
                  <span>{quote.street}, {quote.city}, {quote.state}</span>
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
                Our project manager will conduct a pre-installation inspection to check for:
              </p>
              <ul className="mt-3 space-y-2 text-sm text-gray-600">
                <li className="flex items-start">
                  <span className="text-blue-600 mr-2">•</span>
                  Ventilation issues
                </li>
                <li className="flex items-start">
                  <span className="text-blue-600 mr-2">•</span>
                  Rotted wood or structural concerns
                </li>
                <li className="flex items-start">
                  <span className="text-blue-600 mr-2">•</span>
                  Unvented bathroom fans
                </li>
                <li className="flex items-start">
                  <span className="text-blue-600 mr-2">•</span>
                  Exact skylight measurements
                </li>
              </ul>
              <p className="text-sm text-gray-600 mt-4 leading-relaxed">
                This helps us avoid any surprise charges during installation. If no issues are found, your current quote remains your final price!
              </p>
            </div>
          </div>

          {/* Center Column - Calendar (Full width on mobile when calendar view) */}
          <div className={`flex-1 p-4 sm:p-6 overflow-y-auto ${mobileView === 'times' ? 'hidden md:block' : ''}`}>
            {/* Mobile Event Info Summary */}
            <div className="md:hidden mb-4 p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center mb-2">
                <Clock className="w-4 h-4 text-gray-400 mr-2" />
                <span className="text-sm text-gray-600">60 minute inspection</span>
              </div>
              <div className="flex items-start">
                <MapPin className="w-4 h-4 text-gray-400 mr-2 mt-0.5" />
                <span className="text-sm text-gray-600">{quote.street}, {quote.city}</span>
              </div>
            </div>

            {/* Month Navigation */}
            <div className="flex items-center justify-between mb-4 sm:mb-6">
              <h3 className="text-base sm:text-lg font-semibold text-gray-900">
                {format(currentMonth, 'MMMM yyyy')}
              </h3>
              <div className="flex gap-2">
                <button
                  onClick={() => handleMonthChange('prev')}
                  className="p-1.5 sm:p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  disabled={isBefore(startOfMonth(addMonths(currentMonth, -1)), startOfMonth(today))}
                >
                  <ChevronLeft className="w-4 sm:w-5 h-4 sm:h-5" />
                </button>
                <button
                  onClick={() => handleMonthChange('next')}
                  className="p-1.5 sm:p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <ChevronRight className="w-4 sm:w-5 h-4 sm:h-5" />
                </button>
              </div>
            </div>

            {/* Calendar Grid */}
            <div>
              {/* Day Headers */}
              <div className="grid grid-cols-7 gap-1 mb-2">
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => (
                  <div key={index} className="text-center text-xs font-medium text-gray-500 py-1 sm:py-2">
                    <span className="sm:hidden">{day}</span>
                    <span className="hidden sm:inline">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][index]}</span>
                  </div>
                ))}
              </div>

              {/* Days */}
              <div className="grid grid-cols-7 gap-0.5 sm:gap-1">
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
                      disabled={isPast || !hasAvailability || loadingSlots}
                      className={`
                        aspect-square p-1 sm:p-2 text-xs sm:text-sm rounded-md sm:rounded-lg transition-all relative
                        ${!isCurrentMonth ? 'text-gray-300' : ''}
                        ${isToday ? 'font-semibold' : ''}
                        ${isSelected ? 'bg-blue-600 text-white hover:bg-blue-700' : ''}
                        ${!isSelected && hasAvailability && !isPast ? 'hover:bg-gray-100' : ''}
                        ${isPast || !hasAvailability ? 'text-gray-300 cursor-not-allowed' : ''}
                        ${hasAvailability && !isPast && !isSelected ? 'text-gray-900' : ''}
                      `}
                    >
                      <span>{format(date, 'd')}</span>
                      {hasAvailability && !isPast && (
                        <div className="absolute bottom-0.5 sm:bottom-1 left-1/2 transform -translate-x-1/2">
                          <div className="w-0.5 sm:w-1 h-0.5 sm:h-1 bg-green-500 rounded-full"></div>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-3 sm:p-4 flex items-start">
                <AlertCircle className="w-4 sm:w-5 h-4 sm:h-5 text-red-600 mr-2 flex-shrink-0 mt-0.5" />
                <p className="text-xs sm:text-sm text-red-800">{error}</p>
              </div>
            )}
          </div>

          {/* Right Column - Time Slots (Full width on mobile when times view) */}
          <div className={`md:w-72 w-full md:border-l bg-gray-50 p-4 sm:p-5 overflow-y-auto ${mobileView === 'calendar' ? 'hidden md:block' : ''}`}>
            {selectedDate ? (
              <>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-gray-900 text-sm sm:text-base">
                    {format(selectedDate, 'EEEE, MMM d')}
                  </h3>
                  {/* Back to calendar button on mobile */}
                  <button
                    onClick={() => setMobileView('calendar')}
                    className="md:hidden text-sm text-blue-600 hover:text-blue-700"
                  >
                    Change date
                  </button>
                </div>
                
                {loadingSlots ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-6 sm:h-8 w-6 sm:w-8 border-b-2 border-blue-600 mx-auto"></div>
                  </div>
                ) : (
                  <>
                    {availableSlots[format(selectedDate, 'yyyy-MM-dd')]?.length > 0 ? (
                      <div className="grid grid-cols-2 md:grid-cols-1 gap-2">
                        {availableSlots[format(selectedDate, 'yyyy-MM-dd')].map((slot) => (
                          <button
                            key={slot.time}
                            onClick={() => handleTimeSelect(slot.time)}
                            className={`
                              py-2.5 sm:py-3 px-3 sm:px-4 text-xs sm:text-sm rounded-lg transition-all font-medium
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
                      <p className="text-center text-gray-500 py-8 text-sm">
                        No available times for this date
                      </p>
                    )}
                  </>
                )}
              </>
            ) : (
              <div className="text-center text-gray-500 py-8">
                <Calendar className="w-10 sm:w-12 h-10 sm:h-12 mx-auto mb-3 text-gray-300" />
                <p className="text-sm">Select a date to view available times</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}