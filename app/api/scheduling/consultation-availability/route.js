// app/api/scheduling/consultation-availability/route.js
import { NextResponse } from 'next/server';
import { addDays, format, parseISO, addMinutes, setHours, setMinutes, isAfter, getDay } from 'date-fns';
import { toZonedTime, fromZonedTime, formatInTimeZone } from 'date-fns-tz';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Timezone constant
const USER_TIMEZONE = 'America/Detroit';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const dateFrom = searchParams.get('dateFrom') || format(new Date(), 'yyyy-MM-dd');
    const dateTo = searchParams.get('dateTo') || format(addDays(new Date(), 14), 'yyyy-MM-dd');
    
    console.log('Generating consultation availability from:', dateFrom, 'to:', dateTo);
    
    // Same schedule as inspections (9am-7pm Eastern)
    const schedule = {
      1: { start: '09:00', end: '19:00' }, // Monday 9am-7pm
      2: { start: '09:00', end: '19:00' }, // Tuesday 9am-7pm
      3: { start: '09:00', end: '19:00' }, // Wednesday 9am-7pm
      4: { start: '09:00', end: '19:00' }, // Thursday 9am-7pm
      5: { start: '09:00', end: '19:00' }, // Friday 9am-7pm
      6: { start: '09:00', end: '13:00' }, // Saturday 9am-1pm
      0: null  // Sunday - closed
    };
    
    // Configuration
    const duration = 60; // 60 minutes for consultations (changed from 45)
    const slotInterval = 60; // Show slots every hour
    const minimumNotice = 240; // 4 hours minimum notice (same as inspections)
    const bufferTime = 15; // 15 minutes buffer
    
    // Current time calculations
    const now = new Date();
    const nowInDetroit = toZonedTime(now, USER_TIMEZONE);
    const minimumBookingTime = addMinutes(nowInDetroit, minimumNotice);
    
    console.log('Current time UTC:', now.toISOString());
    console.log('Current time Detroit:', formatInTimeZone(now, USER_TIMEZONE, 'yyyy-MM-dd HH:mm:ss zzz'));
    
    // Get existing bookings from BOTH tables (cross-check)
    const busySlots = [];
    
    try {
      // Get consultation bookings
      const { data: consultationBookings, error: consError } = await supabase
        .from('consultation_bookings')
        .select('scheduled_for, scheduled_end, status, cal_booking_uid')
        .in('status', ['scheduled', 'pending', 'confirmed'])
        .gte('scheduled_for', dateFrom)
        .lte('scheduled_for', dateTo);

      if (!consError && consultationBookings) {
        consultationBookings.forEach(booking => {
          const startUTC = new Date(booking.scheduled_for);
          const endUTC = new Date(booking.scheduled_end);
          
          busySlots.push({
            startUTC: startUTC,
            endUTC: endUTC,
            startDetroit: toZonedTime(startUTC, USER_TIMEZONE),
            endDetroit: toZonedTime(endUTC, USER_TIMEZONE),
            status: booking.status,
            type: 'consultation'
          });
        });
        console.log(`Found ${consultationBookings.length} consultation bookings`);
      }
      
      // IMPORTANT: Also check inspection bookings to prevent double-booking
      const { data: inspectionBookings, error: inspError } = await supabase
        .from('inspection_bookings')
        .select('scheduled_for, scheduled_end, status, cal_booking_uid')
        .in('status', ['scheduled', 'pending', 'confirmed'])
        .gte('scheduled_for', dateFrom)
        .lte('scheduled_for', dateTo);

      if (!inspError && inspectionBookings) {
        inspectionBookings.forEach(booking => {
          const startUTC = new Date(booking.scheduled_for);
          const endUTC = new Date(booking.scheduled_end);
          
          busySlots.push({
            startUTC: startUTC,
            endUTC: endUTC,
            startDetroit: toZonedTime(startUTC, USER_TIMEZONE),
            endDetroit: toZonedTime(endUTC, USER_TIMEZONE),
            status: booking.status,
            type: 'inspection'
          });
        });
        console.log(`Found ${inspectionBookings.length} inspection bookings to avoid conflicts`);
      }
    } catch (error) {
      console.error('Error fetching bookings:', error);
    }
    
    console.log(`Total busy slots: ${busySlots.length}`);
    
    // Generate available slots
    const availableSlots = {};
    
    let currentDate = parseISO(dateFrom);
    const endDate = parseISO(dateTo);
    
    while (currentDate <= endDate) {
      const dayOfWeek = getDay(currentDate);
      const dateKey = format(currentDate, 'yyyy-MM-dd');
      const daySchedule = schedule[dayOfWeek];
      
      if (daySchedule) {
        const daySlots = [];
        const [startHour, startMinute] = daySchedule.start.split(':').map(Number);
        const [endHour, endMinute] = daySchedule.end.split(':').map(Number);
        
        // Work in Detroit timezone
        let slotStartDetroit = setMinutes(setHours(currentDate, startHour), startMinute);
        const dayEndDetroit = setMinutes(setHours(currentDate, endHour), endMinute);
        
        while (addMinutes(slotStartDetroit, duration) <= dayEndDetroit) {
          const slotEndDetroit = addMinutes(slotStartDetroit, duration);
          
          // Check if slot is in the future and respects minimum booking notice
          if (isAfter(slotStartDetroit, minimumBookingTime)) {
            // Convert to UTC for comparison
            const slotStartUTC = fromZonedTime(slotStartDetroit, USER_TIMEZONE);
            const slotEndUTC = fromZonedTime(slotEndDetroit, USER_TIMEZONE);
            
            // Check if this slot conflicts with any busy time (including buffer)
            let hasConflict = false;
            
            for (const busy of busySlots) {
              // Add buffer time
              const busyStartWithBuffer = addMinutes(busy.startUTC, -bufferTime);
              const busyEndWithBuffer = addMinutes(busy.endUTC, bufferTime);
              
              // Check overlap
              if (slotStartUTC < busyEndWithBuffer && slotEndUTC > busyStartWithBuffer) {
                hasConflict = true;
                console.log(`Slot ${format(slotStartDetroit, 'HH:mm')} on ${dateKey} conflicts with ${busy.type}`);
                break;
              }
            }
            
            if (!hasConflict) {
              daySlots.push({
                time: format(slotStartDetroit, 'h:mm a'),
                datetime: slotStartUTC.toISOString(),
                datetimeDetroit: format(slotStartDetroit, "yyyy-MM-dd'T'HH:mm:ss"),
                available: true
              });
            }
          }
          
          slotStartDetroit = addMinutes(slotStartDetroit, slotInterval);
        }
        
        if (daySlots.length > 0) {
          availableSlots[dateKey] = daySlots;
        }
      }
      
      currentDate = addDays(currentDate, 1);
    }
    
    const totalAvailable = Object.values(availableSlots).reduce((sum, slots) => sum + slots.length, 0);
    
    return NextResponse.json({
      availableSlots,
      eventType: {
        duration: duration,
        bufferTime: bufferTime,
        type: 'video-consultation'
      },
      schedule: {
        note: 'Same hours as inspections (9am-7pm Eastern)',
        minimumNotice: `${minimumNotice / 60} hours`
      },
      summary: {
        totalBusySlots: busySlots.length,
        inspectionConflicts: busySlots.filter(s => s.type === 'inspection').length,
        consultationBookings: busySlots.filter(s => s.type === 'consultation').length,
        totalAvailableSlots: totalAvailable,
        currentTimeDetroit: formatInTimeZone(now, USER_TIMEZONE, 'yyyy-MM-dd h:mm a zzz')
      }
    });
    
  } catch (error) {
    console.error('Error generating consultation availability:', error);
    return NextResponse.json(
      { error: 'Failed to generate availability', details: error.message },
      { status: 500 }
    );
  }
}