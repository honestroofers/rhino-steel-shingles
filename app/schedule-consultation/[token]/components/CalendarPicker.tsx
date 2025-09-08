// app/schedule-consultation/[token]/components/CalendarPicker.tsx

import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Clock, Calendar, AlertCircle } from 'lucide-react';
import { format, addDays, startOfWeek, addMonths, isSameDay, isAfter, isBefore, parseISO, startOfMonth, endOfMonth, eachDayOfInterval } from 'date-fns';

interface CalendarPickerProps {
  onSelectDateTime: (date: Date, time: string) => void;
  loading?: boolean;
  consultationType?: 'video' | 'inspection';
}

interface TimeSlot {
  time: string;
  datetime: string;
  available: boolean;
}

export function CalendarPicker({ onSelectDateTime, loading = false, consultationType = 'inspection' }: CalendarPickerProps) {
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
      
      // Use different endpoint for consultations
      const endpoint = consultationType === 'video' 
        ? `/api/scheduling/consultation-availability`
        : `/api/scheduling/availability`;
        
      const response = await fetch(`${endpoint}?dateFrom=${dateFrom}&dateTo=${dateTo}`);
      if (!response.ok) {
        throw new Error('Failed to fetch availability');
      }
      
      const data = await response.json();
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
      const [hours, minutes] = slot.time.split(':').map(Number);
      const dateTime = new Date(selectedDate);
      dateTime.setHours(hours, minutes, 0, 0);
      onSelectDateTime(dateTime, slot.time);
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
      const hour = parseInt(slot.time.split(':')[0]);
      return hour < 12;
    });
    const afternoon = slots.filter(slot => {
      const hour = parseInt(slot.time.split(':')[0]);
      return hour >= 12;
    });
    return { morning, afternoon };
  };

  return (
    <div className="space-y-6">
      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start">
          <AlertCircle className="w-5 h-5 text-red-600 mr-2 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-800">{error}</p>
        </div>
      )}

      {/* Calendar */}
      <div className="bg-white rounded-lg border border-gray-200">
        {/* Month Navigation */}
        <div className="flex items-center justify-between p-4 border-b">
          <button
            onClick={() => setCurrentMonth(addMonths(currentMonth, -1))}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            disabled={isBefore(addMonths(currentMonth, -1), today)}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          
          <h3 className="text-lg font-semibold">
            {format(currentMonth, 'MMMM yyyy')}
          </h3>
          
          <button
            onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Calendar Grid */}
        <div className="p-4">
          {/* Day Headers */}
          <div className="grid grid-cols-7 gap-1 mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
              <div key={day} className="text-center text-xs font-medium text-gray-500 py-2">
                {day}
              </div>
            ))}
          </div>

          {/* Days */}
          {loadingAvailability ? (
            <div className="grid grid-cols-7 gap-1">
              {[...Array(35)].map((_, i) => (
                <div key={i} className="aspect-square p-2 animate-pulse">
                  <div className="w-full h-full bg-gray-200 rounded-lg"></div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-1">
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
                      aspect-square p-2 text-sm rounded-lg transition-all relative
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
                      <div className="absolute bottom-1 left-1/2 transform -translate-x-1/2">
                        <div className="w-1 h-1 bg-green-500 rounded-full"></div>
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
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h4 className="font-medium text-gray-900 mb-4 flex items-center">
            <Clock className="w-4 h-4 mr-2" />
            Available Times for {format(selectedDate, 'MMMM d, yyyy')}
          </h4>
          
          {loadingAvailability ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="text-sm text-gray-600 mt-2">Loading available times...</p>
            </div>
          ) : (
            <>
              {getTimeSlotsForDate(selectedDate).length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-gray-500">No available times for this date.</p>
                  <p className="text-sm text-gray-400 mt-1">Please select another date.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {(() => {
                    const { morning, afternoon } = groupTimeSlots(getTimeSlotsForDate(selectedDate));
                    return (
                      <>
                        {morning.length > 0 && (
                          <div>
                            <h5 className="text-sm font-medium text-gray-700 mb-3">Morning</h5>
                            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                              {morning.map((slot) => (
                                <button
                                  key={slot.time}
                                  onClick={() => handleTimeSelect(slot)}
                                  className={`
                                    py-2 px-3 text-sm rounded-lg transition-all font-medium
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
                            <h5 className="text-sm font-medium text-gray-700 mb-3">Afternoon</h5>
                            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                              {afternoon.map((slot) => (
                                <button
                                  key={slot.time}
                                  onClick={() => handleTimeSelect(slot)}
                                  className={`
                                    py-2 px-3 text-sm rounded-lg transition-all font-medium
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

      {/* Quick Actions */}
      {!selectedDate && !loadingAvailability && Object.keys(availableSlots).length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <p className="text-sm text-blue-800 font-medium mb-2">Quick Select</p>
          <button
            onClick={() => {
              // Find the first available date
              const firstAvailableDate = Object.keys(availableSlots)
                .sort()
                .find(dateKey => {
                  const date = parseISO(dateKey);
                  return isAfter(date, minDate) && availableSlots[dateKey].length > 0;
                });
              
              if (firstAvailableDate) {
                handleDateSelect(parseISO(firstAvailableDate));
              }
            }}
            className="text-sm text-blue-600 hover:text-blue-700 font-medium"
          >
            → Jump to next available date
          </button>
        </div>
      )}
    </div>
  );
}