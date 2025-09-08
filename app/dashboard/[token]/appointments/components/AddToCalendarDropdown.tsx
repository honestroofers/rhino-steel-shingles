// app/dashboard/[token]/appointments/components/AddToCalendarDropdown.tsx

'use client';

import { useState, useRef, useEffect } from 'react';
import { Calendar, ChevronDown } from 'lucide-react';
import { downloadICS, generateGoogleCalendarUrl } from '@/app/utils/calendar';

interface AddToCalendarDropdownProps {
  eventTitle: string;
  eventDescription: string;
  eventLocation: string;
  startTime: Date;
  endTime: Date;
}

export function AddToCalendarDropdown({
  eventTitle,
  eventDescription,
  eventLocation,
  startTime,
  endTime
}: AddToCalendarDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const calendarEvent = {
    title: eventTitle,
    description: eventDescription,
    location: eventLocation,
    startTime,
    endTime
  };

  const handleAppleCalendar = () => {
    downloadICS(calendarEvent, 'honest-roofers-inspection.ics');
    setIsOpen(false);
  };

  const handleGoogleCalendar = () => {
    window.open(generateGoogleCalendarUrl(calendarEvent), '_blank');
    setIsOpen(false);
  };

  const handleOutlookCalendar = () => {
    downloadICS(calendarEvent, 'honest-roofers-inspection.ics');
    setIsOpen(false);
  };

  const handleYahooCalendar = () => {
    const params = new URLSearchParams({
      v: '60',
      title: eventTitle,
      st: startTime.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''),
      et: endTime.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''),
      desc: eventDescription,
      in_loc: eventLocation
    });

    window.open(`https://calendar.yahoo.com/?${params.toString()}`, '_blank');
    setIsOpen(false);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex-1 px-3 sm:px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 sm:gap-2"
      >
        <Calendar className="w-3.5 sm:w-4 h-3.5 sm:h-4" />
        <span className="hidden sm:inline">Add to Calendar</span>
        <span className="sm:hidden">Add to Cal</span>
        <ChevronDown className={`w-3.5 sm:w-4 h-3.5 sm:h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute bottom-full sm:bottom-auto sm:top-full left-0 right-0 mb-1 sm:mb-0 sm:mt-1 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-10">
          <button
            onClick={handleAppleCalendar}
            className="w-full px-3 sm:px-4 py-2 text-left text-xs sm:text-sm text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2 sm:gap-3"
          >
            <span className="w-4 sm:w-5 h-4 sm:h-5 flex items-center justify-center text-sm sm:text-base">🍎</span>
            Apple Calendar
          </button>
          <button
            onClick={handleGoogleCalendar}
            className="w-full px-3 sm:px-4 py-2 text-left text-xs sm:text-sm text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2 sm:gap-3"
          >
            <svg className="w-4 sm:w-5 h-4 sm:h-5" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Google Calendar
          </button>
          <button
            onClick={handleOutlookCalendar}
            className="w-full px-3 sm:px-4 py-2 text-left text-xs sm:text-sm text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2 sm:gap-3"
          >
            <svg className="w-4 sm:w-5 h-4 sm:h-5" viewBox="0 0 24 24">
              <path fill="#0078D4" d="M24 7.5v9l-8 3.5V24l8-3.5v-13zM16 4.5V0L8 3.5V20l8 3.5v-19zm0 7.5l-8 3.5v-9L16 3v9z"/>
              <path fill="#0078D4" d="M0 7.5v9l8 3.5v-4L0 12.5v-5z"/>
            </svg>
            Outlook
          </button>
          <button
            onClick={handleYahooCalendar}
            className="w-full px-3 sm:px-4 py-2 text-left text-xs sm:text-sm text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2 sm:gap-3"
          >
            <span className="w-4 sm:w-5 h-4 sm:h-5 flex items-center justify-center text-purple-600 font-bold text-xs sm:text-base">Y!</span>
            Yahoo Calendar
          </button>
        </div>
      )}
    </div>
  );
}