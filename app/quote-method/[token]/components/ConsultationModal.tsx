// app/quote-method/[token]/components/ConsultationModal.tsx

import { useState, useEffect } from 'react';
import { X, Calendar, Clock, Video, Phone, AlertCircle, ChevronLeft, ChevronRight, User, CheckCircle } from 'lucide-react';
import { format, addDays, startOfWeek, addMonths, isSameDay, isBefore, startOfMonth, endOfMonth, eachDayOfInterval } from 'date-fns';

interface ConsultationModalProps {
  isOpen: boolean;
  onClose: () => void;
  quote: {
    token: string;
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
    street: string;
    city: string;
    state: string;
    zip: string;
  };
}

interface TimeSlot {
  time: string;
  datetime: string;
  available: boolean;
}

export function ConsultationModal({ isOpen, onClose, quote }: ConsultationModalProps) {
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [availableSlots, setAvailableSlots] = useState<Record<string, TimeSlot[]>>({});
  const [loadingSlots, setLoadingSlots] = useState(true);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [bookingDetails, setBookingDetails] = useState<any>(null);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [redirectCountdown, setRedirectCountdown] = useState(3);
  const [mobileView, setMobileView] = useState<'calendar' | 'times'>('calendar');

  // Fetch availability when modal opens or month changes
  useEffect(() => {
    if (isOpen) {
      fetchAvailability();
    }
  }, [currentMonth, isOpen]);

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
    setLoadingSlots(true);
    try {
      const firstDay = startOfMonth(currentMonth);
      const lastDay = endOfMonth(currentMonth);
      const calendarStart = startOfWeek(firstDay);
      const calendarEnd = addDays(startOfWeek(lastDay), 6);
      
      const dateFrom = format(calendarStart, 'yyyy-MM-dd');
      const dateTo = format(calendarEnd, 'yyyy-MM-dd');
      
      // Use the consultation-availability endpoint
      const response = await fetch(
        `/api/scheduling/consultation-availability?dateFrom=${dateFrom}&dateTo=${dateTo}`
      );
      
      if (response.ok) {
        const data = await response.json();
        setAvailableSlots(data.availableSlots || {});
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
      // Use the book-consultation endpoint
      const response = await fetch('/api/scheduling/book-consultation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: quote.token,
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
        confirmationNumber: data.booking?.cal_booking_uid || data.booking?.id,
        meetingUrl: data.booking?.meetingUrl
      });
      setShowSuccess(true);
      setShowConfirmation(false);
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setConfirmLoading(false);
    }
  };

  if (!isOpen) return null;

  const today = new Date();

  // Confirmation Screen - Compact
  if (showConfirmation && selectedDate && selectedTime) {
    return (
      <div className="fixed inset-0 bg-black/50 z-[999999] flex items-center justify-center p-4">
        <div className="bg-white rounded-lg w-full max-w-2xl max-h-[85vh] overflow-auto shadow-2xl">
          <div className="px-4 py-3 border-b flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">
              Confirm Video Consultation
            </h2>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-1">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-4">
            <div className="bg-gray-50 rounded-lg p-4 mb-4">
              <div className="space-y-2">
                <div className="flex items-center">
                  <Calendar className="w-4 h-4 text-gray-400 mr-2 flex-shrink-0" />
                  <span className="font-medium text-gray-900 text-sm">
                    {format(selectedDate, 'EEE, MMM d, yyyy')} at {selectedTime}
                  </span>
                </div>
                <div className="flex items-center">
                  <Video className="w-4 h-4 text-gray-400 mr-2 flex-shrink-0" />
                  <span className="text-gray-600 text-sm">60-minute video call</span>
                </div>
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                What would you like to discuss? (Optional)
              </label>
              <textarea
                value={specialInstructions}
                onChange={(e) => setSpecialInstructions(e.target.value)}
                placeholder="Specific questions about materials, warranties, timeline..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                rows={2}
              />
            </div>

            <div className="mb-4">
              <p className="text-sm font-medium text-gray-700 mb-2">During your consultation:</p>
              <ul className="space-y-1 text-sm text-gray-600">
                <li className="flex items-start">
                  <span className="text-blue-600 mr-2">•</span>
                  Review your property measurements
                </li>
                <li className="flex items-start">
                  <span className="text-blue-600 mr-2">•</span>
                  Explore material and package options
                </li>
                <li className="flex items-start">
                  <span className="text-blue-600 mr-2">•</span>
                  Get personalized recommendations
                </li>
              </ul>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800 mb-4">
              <p className="font-medium">Screen sharing enabled - we'll walk you through everything!</p>
            </div>

            {error && (
              <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-3 flex items-start">
                <AlertCircle className="w-4 h-4 text-red-600 mr-2 mt-0.5" />
                <p className="text-sm text-red-800">{error}</p>
              </div>
            )}
          </div>

          <div className="px-4 py-3 border-t bg-gray-50 sticky bottom-0">
            <div className="flex gap-3">
              <button
                onClick={() => setShowConfirmation(false)}
                className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium bg-white text-sm"
              >
                Back
              </button>
              <button
                onClick={handleConfirmBooking}
                disabled={confirmLoading}
                className="flex-1 px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 font-medium text-sm"
              >
                {confirmLoading ? 'Scheduling...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Success Screen - Compact
  if (showSuccess && bookingDetails) {
    return (
      <div className="fixed inset-0 bg-black/50 z-[999999] flex items-center justify-center p-4">
        <div className="bg-white rounded-lg p-6 sm:p-8 max-w-md w-full">
          <div className="w-16 sm:w-20 h-16 sm:h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 sm:w-10 h-8 sm:h-10 text-green-600" />
          </div>
          
          <h3 className="text-xl sm:text-2xl font-bold text-gray-900 text-center mb-2">
            Video Consultation Scheduled!
          </h3>
          
          <p className="text-sm sm:text-base text-gray-600 text-center mb-6">
            Meeting link sent to {quote.phone}
          </p>
          
          <div className="bg-gray-50 rounded-lg p-4 mb-4">
            <div className="space-y-2 text-sm">
              <div className="flex items-start">
                <Calendar className="w-4 h-4 text-gray-400 mr-3 mt-0.5" />
                <div>
                  <p className="font-medium text-gray-900">{format(bookingDetails.selectedDate, 'EEE, MMM d, yyyy')}</p>
                  <p className="text-gray-600">{bookingDetails.selectedTime}</p>
                </div>
              </div>
              <div className="flex items-start">
                <Video className="w-4 h-4 text-gray-400 mr-3 mt-0.5" />
                <p className="text-gray-600">Video call link in SMS</p>
              </div>
            </div>
          </div>

          <div className="text-center">
            <p className="text-sm text-gray-600 mb-2">
              Redirecting in <span className="font-bold text-blue-600">{redirectCountdown}</span>...
            </p>
            <div className="w-48 mx-auto bg-gray-200 rounded-full h-1 mb-3">
              <div 
                className="bg-blue-600 h-1 rounded-full transition-all duration-1000"
                style={{ width: `${((3 - redirectCountdown) / 3) * 100}%` }}
              />
            </div>
            <button
              onClick={() => window.location.href = `/dashboard/${quote.token}/appointments`}
              className="text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              Go to dashboard now →
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Main Calendar Modal
  return (
    <div className="fixed inset-0 bg-black/50 z-[999999] flex items-center justify-center p-4">
      <div className="bg-white rounded-lg w-full max-w-5xl max-h-[85vh] sm:max-h-[75vh] overflow-hidden shadow-2xl">
        <div className="px-4 sm:px-6 py-3 sm:py-4 border-b flex items-center justify-between">
          <h2 className="text-lg sm:text-xl font-semibold text-gray-900">
            Schedule Video Consultation
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-1">
            <X className="w-5 sm:w-6 h-5 sm:h-6" />
          </button>
        </div>

        {/* Mobile Tab Navigation */}
        <div className="md:hidden border-b bg-gray-50">
          <div className="flex">
            <button
              onClick={() => setMobileView('calendar')}
              className={`flex-1 py-3 text-sm font-medium ${
                mobileView === 'calendar' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-600'
              }`}
            >
              Select Date
            </button>
            <button
              onClick={() => setMobileView('times')}
              disabled={!selectedDate}
              className={`flex-1 py-3 text-sm font-medium ${
                mobileView === 'times' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-600'
              } ${!selectedDate ? 'opacity-50' : ''}`}
            >
              Select Time
            </button>
          </div>
        </div>

        <div className="flex flex-col md:flex-row max-h-[calc(85vh-8rem)] overflow-y-auto">
          {/* Left Column - Hidden on mobile */}
          <div className="hidden md:block w-72 border-r bg-gray-50 p-5 overflow-y-auto">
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
              </div>
            </div>

            <div className="border-t pt-6">
              <h4 className="font-medium text-gray-900 mb-3">What We'll Cover</h4>
              <ul className="space-y-2 text-sm text-gray-600">
                <li className="flex items-start">
                  <span className="text-blue-600 mr-2">•</span>
                  Your roof measurements & analysis
                </li>
                <li className="flex items-start">
                  <span className="text-blue-600 mr-2">•</span>
                  Material options & recommendations
                </li>
                <li className="flex items-start">
                  <span className="text-blue-600 mr-2">•</span>
                  Warranties & pricing details
                </li>
                <li className="flex items-start">
                  <span className="text-blue-600 mr-2">•</span>
                  Timeline & installation process
                </li>
              </ul>
            </div>
          </div>

          {/* Center Column - Calendar */}
          <div className={`flex-1 p-4 sm:p-6 overflow-y-auto ${mobileView === 'times' ? 'hidden md:block' : ''}`}>
            {/* Mobile Info */}
            <div className="md:hidden mb-4 p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center mb-2">
                <Video className="w-4 h-4 text-gray-400 mr-2" />
                <span className="text-sm text-gray-600">60-minute video consultation</span>
              </div>
              <div className="text-sm text-gray-600">Screen sharing enabled</div>
            </div>

            {/* Month Navigation */}
            <div className="flex items-center justify-between mb-4 sm:mb-6">
              <h3 className="text-base sm:text-lg font-semibold text-gray-900">
                {format(currentMonth, 'MMMM yyyy')}
              </h3>
              <div className="flex gap-2">
                <button
                  onClick={() => handleMonthChange('prev')}
                  className="p-1.5 sm:p-2 hover:bg-gray-100 rounded-lg"
                  disabled={isBefore(startOfMonth(addMonths(currentMonth, -1)), startOfMonth(today))}
                >
                  <ChevronLeft className="w-4 sm:w-5 h-4 sm:h-5" />
                </button>
                <button
                  onClick={() => handleMonthChange('next')}
                  className="p-1.5 sm:p-2 hover:bg-gray-100 rounded-lg"
                >
                  <ChevronRight className="w-4 sm:w-5 h-4 sm:h-5" />
                </button>
              </div>
            </div>

            {/* Calendar Grid */}
            <div>
              <div className="grid grid-cols-7 gap-1 mb-2">
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => (
                  <div key={index} className="text-center text-xs font-medium text-gray-500 py-1 sm:py-2">
                    <span className="sm:hidden">{day}</span>
                    <span className="hidden sm:inline">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][index]}</span>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-0.5 sm:gap-1">
                {getDaysInMonth().map((date, index) => {
                  const isCurrentMonth = date.getMonth() === currentMonth.getMonth();
                  const isToday = isSameDay(date, today);
                  const isPast = isBefore(date, today);
                  const isSelected = selectedDate && isSameDay(date, selectedDate);
                  const dateKey = format(date, 'yyyy-MM-dd');
                  const hasAvailability = availableSlots[dateKey] && availableSlots[dateKey].length > 0;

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
          </div>

          {/* Right Column - Time Slots */}
          <div className={`md:w-72 w-full md:border-l bg-gray-50 p-4 sm:p-5 overflow-y-auto ${mobileView === 'calendar' ? 'hidden md:block' : ''}`}>
            {selectedDate ? (
              <>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-gray-900 text-sm sm:text-base">
                    {format(selectedDate, 'EEEE, MMM d')}
                  </h3>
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
                  <div className="grid grid-cols-2 md:grid-cols-1 gap-2">
                    {availableSlots[format(selectedDate, 'yyyy-MM-dd')]?.map((slot) => (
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