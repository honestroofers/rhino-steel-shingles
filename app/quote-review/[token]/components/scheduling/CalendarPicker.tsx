import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Clock, Calendar, AlertCircle } from 'lucide-react';
import { format, addDays, startOfWeek, addMonths, isSameDay, isAfter, isBefore, parseISO, startOfMonth, endOfMonth, eachDayOfInterval } from 'date-fns';

interface CalendarPickerProps {
  onSelectDateTime: (date: Date, time: string) => void;
  loading?: boolean;
}

interface TimeSlot {
  time: string;
  datetime: string; // This is UTC ISO string from backend
  available: boolean;
}

export function CalendarPicker({ onSelectDateTime, loading = false }: CalendarPickerProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [availableSlots, setAvailableSlots] = useState<Record<string, TimeSlot[]>>({});
  const [loadingAvailability, setLoadingAvailability] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch availability when component mounts or month changes
  useEffect(() => {
    fetchAvailability();
  }, [currentMonth]);

  const fetchAvailability = async () => {
    setLoadingAvailability(true);
    setError(null);
    try {
      const firstDay = startOfMonth(currentMonth);
      const lastDay = endOfMonth(currentMonth);
      const dateFrom = format(firstDay, 'yyyy-MM-dd');
      const dateTo = format(lastDay, 'yyyy-MM-dd');
      
      const response = await fetch(`/api/scheduling/availability?dateFrom=${dateFrom}&dateTo=${dateTo}`);
      if (!response.ok) {
        throw new Error('Failed to fetch availability');
      }
      
      const data = await response.json();
      console.log('Received availability data:', data);
      setAvailableSlots(data.availableSlots || {});
    } catch (error) {
      console.error('Error fetching availability:', error);
      setError('Unable to load available times. Please try again.');
    } finally {
      setLoadingAvailability(false);
    }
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
    setSelectedTime(null); // Reset time selection when date changes
  };

  const handleTimeSelect = (slot: TimeSlot) => {
    setSelectedTime(slot.time);
    if (selectedDate) {
      // IMPORTANT: Use the UTC datetime from the slot, not local time manipulation
      // The backend has already calculated the correct UTC time
      const utcDateTime = parseISO(slot.datetime);
      
      console.log('Selected slot:', {
        displayTime: slot.time,
        utcTime: slot.datetime,
        parsedUTC: utcDateTime.toISOString(),
        localDisplay: format(utcDateTime, 'yyyy-MM-dd HH:mm:ss')
      });
      
      // Pass the UTC date and the display time
      onSelectDateTime(utcDateTime, slot.time);
    }
  };

  const getTimeSlotsForDate = (date: Date): TimeSlot[] => {
    const dateKey = format(date, 'yyyy-MM-dd');
    return availableSlots[dateKey] || [];
  };

  const isDateAvailable = (date: Date): boolean => {
    const dateKey = format(date, 'yyyy-MM-dd');
    const slots = availableSlots[dateKey];
    return slots && slots.length > 0;
  };

  const today = new Date();
  const minDate = addDays(today, 1); // Minimum 24 hours notice

  // Group time slots by morning/afternoon
  const groupTimeSlots = (slots: TimeSlot[]) => {
    const morning = slots.filter(slot => {
      const match = slot.time.match(/(\d+):(\d+)\s*(AM|PM)/i);
      if (match) {
        const hour = parseInt(match[1]);
        const period = match[3].toUpperCase();
        return period === 'AM' || (period === 'PM' && hour === 12);
      }
      return false;
    });
    
    const afternoon = slots.filter(slot => {
      const match = slot.time.match(/(\d+):(\d+)\s*(AM|PM)/i);
      if (match) {
        const hour = parseInt(match[1]);
        const period = match[3].toUpperCase();
        return period === 'PM' && hour !== 12;
      }
      return false;
    });
    
    return { morning, afternoon };
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 sm:p-4 flex items-start">
          <AlertCircle className="w-4 sm:w-5 h-4 sm:h-5 text-red-600 mr-2 flex-shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm text-red-800">{error}</p>
        </div>
      )}

      {/* Calendar */}
      <div className="bg-white rounded-lg border border-gray-200">
        {/* Month Navigation */}
        <div className="flex items-center justify-between p-3 sm:p-4 border-b">
          <button
            onClick={() => setCurrentMonth(addMonths(currentMonth, -1))}
            className="p-1.5 sm:p-2 hover:bg-gray-100 rounded-lg transition-colors"
            disabled={isBefore(addMonths(currentMonth, -1), today)}
          >
            <ChevronLeft className="w-4 sm:w-5 h-4 sm:h-5" />
          </button>
          
          <h3 className="text-base sm:text-lg font-semibold">
            {format(currentMonth, 'MMMM yyyy')}
          </h3>
          
          <button
            onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
            className="p-1.5 sm:p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ChevronRight className="w-4 sm:w-5 h-4 sm:h-5" />
          </button>
        </div>

        {/* Calendar Grid */}
        <div className="p-2 sm:p-4">
          {/* Day Headers */}
          <div className="grid grid-cols-7 gap-0.5 sm:gap-1 mb-1 sm:mb-2">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => (
              <div key={day} className="text-center text-xs font-medium text-gray-500 py-1 sm:py-2">
                <span className="sm:hidden">{day}</span>
                <span className="hidden sm:inline">{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][index]}</span>
              </div>
            ))}
          </div>

          {/* Days */}
          {loadingAvailability ? (
            <div className="grid grid-cols-7 gap-0.5 sm:gap-1">
              {[...Array(35)].map((_, i) => (
                <div key={i} className="aspect-square p-0.5 sm:p-2 animate-pulse">
                  <div className="w-full h-full bg-gray-200 rounded"></div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-0.5 sm:gap-1">
              {getDaysInMonth().map((date, index) => {
                const isCurrentMonth = date.getMonth() === currentMonth.getMonth();
                const isToday = isSameDay(date, today);
                const isPast = isBefore(date, minDate);
                const isSelected = selectedDate && isSameDay(date, selectedDate);
                const hasAvailability = isDateAvailable(date);

                return (
                  <button
                    key={index}
                    onClick={() => !isPast && hasAvailability && handleDateSelect(date)}
                    disabled={isPast || !hasAvailability}
                    className={`
                      aspect-square p-0.5 sm:p-2 text-xs sm:text-sm rounded-md sm:rounded-lg transition-all relative flex items-center justify-center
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
          )}
        </div>
      </div>

      {/* Time Slots */}
      {selectedDate && (
        <div className="bg-white rounded-lg border border-gray-200 p-4 sm:p-6">
          <h4 className="font-medium text-gray-900 mb-3 sm:mb-4 flex items-center text-sm sm:text-base">
            <Clock className="w-4 h-4 mr-2" />
            <span className="hidden sm:inline">Available Times for {format(selectedDate, 'MMMM d, yyyy')}</span>
            <span className="sm:hidden">{format(selectedDate, 'MMM d, yyyy')}</span>
          </h4>
          
          {loadingAvailability ? (
            <div className="text-center py-6 sm:py-8">
              <div className="animate-spin rounded-full h-6 sm:h-8 w-6 sm:w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="text-xs sm:text-sm text-gray-600 mt-2">Loading available times...</p>
            </div>
          ) : (
            <>
              {getTimeSlotsForDate(selectedDate).length === 0 ? (
                <div className="text-center py-6 sm:py-8">
                  <p className="text-sm sm:text-base text-gray-500">No available times for this date.</p>
                  <p className="text-xs sm:text-sm text-gray-400 mt-1">Please select another date.</p>
                </div>
              ) : (
                <div className="space-y-4 sm:space-y-6">
                  {(() => {
                    const { morning, afternoon } = groupTimeSlots(getTimeSlotsForDate(selectedDate));
                    return (
                      <>
                        {morning.length > 0 && (
                          <div>
                            <h5 className="text-xs sm:text-sm font-medium text-gray-700 mb-2 sm:mb-3">Morning</h5>
                            <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 sm:gap-2">
                              {morning.map((slot) => (
                                <button
                                  key={slot.time}
                                  onClick={() => handleTimeSelect(slot)}
                                  className={`
                                    py-2 px-2 sm:px-3 text-xs sm:text-sm rounded-md sm:rounded-lg transition-all font-medium
                                    ${selectedTime === slot.time 
                                      ? 'bg-blue-600 text-white' 
                                      : 'bg-gray-50 hover:bg-gray-100 text-gray-700 border border-gray-200'
                                    }
                                  `}
                                >
                                  {slot.time}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                        
                        {afternoon.length > 0 && (
                          <div>
                            <h5 className="text-xs sm:text-sm font-medium text-gray-700 mb-2 sm:mb-3">Afternoon</h5>
                            <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 sm:gap-2">
                              {afternoon.map((slot) => (
                                <button
                                  key={slot.time}
                                  onClick={() => handleTimeSelect(slot)}
                                  className={`
                                    py-2 px-2 sm:px-3 text-xs sm:text-sm rounded-md sm:rounded-lg transition-all font-medium
                                    ${selectedTime === slot.time 
                                      ? 'bg-blue-600 text-white' 
                                      : 'bg-gray-50 hover:bg-gray-100 text-gray-700 border border-gray-200'
                                    }
                                  `}
                                >
                                  {slot.time}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    );
                  })()}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Current Time Debug Info (only in development) */}
      {process.env.NODE_ENV === 'development' && selectedTime && (
        <div className="bg-gray-100 rounded-lg p-3 text-xs font-mono">
          <p>Debug Info:</p>
          <p>Selected Date: {selectedDate ? format(selectedDate, 'yyyy-MM-dd') : 'none'}</p>
          <p>Selected Time: {selectedTime}</p>
          <p>Timezone: America/Detroit (Eastern)</p>
        </div>
      )}
    </div>
  );
}