// app/api/scheduling/availability/route.js
import { NextResponse } from 'next/server';
import { addDays, format, parseISO, addMinutes, setHours, setMinutes, isAfter, getDay } from 'date-fns';
import { toZonedTime, fromZonedTime, formatInTimeZone } from 'date-fns-tz';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Timezone constant - all user-facing times should be in this timezone
const USER_TIMEZONE = 'America/Detroit'; // Eastern Time

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const dateFrom = searchParams.get('dateFrom') || format(new Date(), 'yyyy-MM-dd');
    const dateTo = searchParams.get('dateTo') || format(addDays(new Date(), 14), 'yyyy-MM-dd');
    const appointmentType = searchParams.get('type') || 'inspection'; // 'inspection' or 'consultation'
    
    console.log('Generating availability for:', appointmentType, 'from:', dateFrom, 'to:', dateTo);
    
    // Same schedule for both appointment types
    const config = {
      schedule: {
        1: { start: '09:00', end: '19:00' }, // Monday 9am-7pm
        2: { start: '09:00', end: '19:00' }, // Tuesday 9am-7pm
        3: { start: '09:00', end: '19:00' }, // Wednesday 9am-7pm
        4: { start: '09:00', end: '19:00' }, // Thursday 9am-7pm
        5: { start: '09:00', end: '19:00' }, // Friday 9am-7pm
        6: { start: '09:00', end: '13:00' }, // Saturday 9am-1pm
        0: null  // Sunday - closed
      },
      duration: 60, // 60 minutes for both types
      slotInterval: 60, // Show slots every hour
      minimumNotice: appointmentType === 'consultation' ? 240 : 240, // 4 hours notice for both
      bufferTime: 15 // 15 minutes between all appointments
    };
    
    const { schedule, duration, slotInterval, minimumNotice, bufferTime } = config;
    
    // Current time calculations
    const now = new Date(); // This is in UTC
    const nowInDetroit = toZonedTime(now, USER_TIMEZONE);
    const minimumBookingTime = addMinutes(nowInDetroit, minimumNotice);
    
    console.log('Current time UTC:', now.toISOString());
    console.log('Current time Detroit:', formatInTimeZone(now, USER_TIMEZONE, 'yyyy-MM-dd HH:mm:ss zzz'));
    console.log('Minimum booking time Detroit:', format(minimumBookingTime, 'yyyy-MM-dd HH:mm:ss'));
    
    // Fetch ALL bookings from both tables to avoid any conflicts
    const busySlots = [];
    
    try {
      // Fetch inspection bookings
      const { data: inspectionBookings, error: inspectionError } = await supabase
        .from('inspection_bookings')
        .select('scheduled_for, scheduled_end, status, cal_booking_uid')
        .in('status', ['scheduled', 'pending', 'confirmed'])
        .gte('scheduled_for', dateFrom)
        .lte('scheduled_for', dateTo);

      if (!inspectionError && inspectionBookings) {
        inspectionBookings.forEach(booking => {
          // Supabase stores in UTC
          const startUTC = new Date(booking.scheduled_for);
          const endUTC = new Date(booking.scheduled_end);
          
          busySlots.push({
            startUTC: startUTC,
            endUTC: endUTC,
            startDetroit: toZonedTime(startUTC, USER_TIMEZONE),
            endDetroit: toZonedTime(endUTC, USER_TIMEZONE),
            status: booking.status,
            source: 'inspection',
            calUid: booking.cal_booking_uid,
            type: 'inspection'
          });
        });
        console.log(`Found ${inspectionBookings.length} inspection bookings`);
      }
      
      // Fetch consultation bookings
      const { data: consultationBookings, error: consultationError } = await supabase
        .from('consultation_bookings')
        .select('scheduled_for, scheduled_end, status, cal_booking_uid')
        .in('status', ['scheduled', 'pending', 'confirmed'])
        .gte('scheduled_for', dateFrom)
        .lte('scheduled_for', dateTo);

      if (!consultationError && consultationBookings) {
        consultationBookings.forEach(booking => {
          // Supabase stores in UTC
          const startUTC = new Date(booking.scheduled_for);
          const endUTC = new Date(booking.scheduled_end);
          
          busySlots.push({
            startUTC: startUTC,
            endUTC: endUTC,
            startDetroit: toZonedTime(startUTC, USER_TIMEZONE),
            endDetroit: toZonedTime(endUTC, USER_TIMEZONE),
            status: booking.status,
            source: 'consultation',
            calUid: booking.cal_booking_uid,
            type: 'consultation'
          });
        });
        console.log(`Found ${consultationBookings.length} consultation bookings`);
      }
    } catch (error) {
      console.error('Error fetching bookings from Supabase:', error);
      return NextResponse.json(
        { error: 'Failed to fetch availability', details: error.message },
        { status: 500 }
      );
    }
    
    console.log(`\nTotal busy slots found: ${busySlots.length}`);
    
    // Sort busy slots by start time
    busySlots.sort((a, b) => a.startUTC.getTime() - b.startUTC.getTime());
    
    // Log all busy slots for debugging
    if (busySlots.length > 0) {
      console.log('\nAll busy slots (in Detroit time):');
      busySlots.forEach((slot, index) => {
        console.log(`${index + 1}. ${format(slot.startDetroit, 'yyyy-MM-dd HH:mm')} - ${format(slot.endDetroit, 'HH:mm')} | ${slot.source} | ${slot.type}`);
      });
    }
    
    // DEBUG ENDPOINT
    if (searchParams.get('debug') === 'true') {
      const debugDate = searchParams.get('debugDate');
      
      const debugSlots = debugDate 
        ? busySlots.filter(slot => format(slot.startDetroit, 'yyyy-MM-dd') === debugDate)
        : busySlots;
      
      return NextResponse.json({
        debug: true,
        date: debugDate || 'all dates',
        currentTimeUTC: now.toISOString(),
        currentTimeDetroit: formatInTimeZone(now, USER_TIMEZONE, 'yyyy-MM-dd HH:mm:ss zzz'),
        minimumBookingTime: format(minimumBookingTime, 'yyyy-MM-dd HH:mm:ss'),
        totalBusySlots: debugSlots.length,
        busySlots: debugSlots.map(slot => ({
          startUTC: slot.startUTC.toISOString(),
          endUTC: slot.endUTC.toISOString(),
          startDetroit: format(slot.startDetroit, 'yyyy-MM-dd HH:mm'),
          endDetroit: format(slot.endDetroit, 'yyyy-MM-dd HH:mm'),
          duration: (slot.endUTC - slot.startUTC) / (1000 * 60), // minutes
          source: slot.source,
          type: slot.type,
          calUid: slot.calUid,
          status: slot.status,
          // Show what slots this blocks with buffer (in Detroit time)
          blocksFromDetroit: format(addMinutes(slot.startDetroit, -bufferTime), 'HH:mm'),
          blocksUntilDetroit: format(addMinutes(slot.endDetroit, bufferTime), 'HH:mm')
        })),
        config: {
          appointmentType,
          bufferTime,
          duration,
          minimumNotice,
          schedule: schedule
        }
      });
    }
    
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
        
        // Work in Detroit timezone for slot generation
        let slotStartDetroit = setMinutes(setHours(currentDate, startHour), startMinute);
        const dayEndDetroit = setMinutes(setHours(currentDate, endHour), endMinute);
        
        while (addMinutes(slotStartDetroit, duration) <= dayEndDetroit) {
          const slotEndDetroit = addMinutes(slotStartDetroit, duration);
          
          // Check if slot is in the future and respects minimum booking notice
          if (isAfter(slotStartDetroit, minimumBookingTime)) {
            // Convert slot times to UTC for comparison with busy slots
            const slotStartUTC = fromZonedTime(slotStartDetroit, USER_TIMEZONE);
            const slotEndUTC = fromZonedTime(slotEndDetroit, USER_TIMEZONE);
            
            // Check if this slot conflicts with any busy time (including buffer)
            let hasConflict = false;
            
            for (const busy of busySlots) {
              // Add buffer time to busy slots (work in UTC for accurate comparison)
              const busyStartWithBuffer = addMinutes(busy.startUTC, -bufferTime);
              const busyEndWithBuffer = addMinutes(busy.endUTC, bufferTime);
              
              // Check if the potential slot overlaps with the buffered busy time
              if (slotStartUTC < busyEndWithBuffer && slotEndUTC > busyStartWithBuffer) {
                hasConflict = true;
                console.log(`Slot ${format(slotStartDetroit, 'HH:mm')} on ${dateKey} conflicts with ${busy.type} booking`);
                break;
              }
            }
            
            if (!hasConflict) {
              daySlots.push({
                time: format(slotStartDetroit, 'h:mm a'), // Display in 12-hour format
                datetime: slotStartUTC.toISOString(), // Store as UTC ISO string
                datetimeDetroit: format(slotStartDetroit, "yyyy-MM-dd'T'HH:mm:ss"), // Detroit time for reference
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
    
    // Final summary
    const totalAvailable = Object.values(availableSlots).reduce((sum, slots) => sum + slots.length, 0);
    console.log(`\nFinal summary: ${totalAvailable} total available slots across ${Object.keys(availableSlots).length} days`);
    
    return NextResponse.json({
      availableSlots,
      appointmentType,
      timezone: USER_TIMEZONE,
      eventType: {
        duration,
        bufferTime,
        minimumNotice
      },
      summary: {
        totalBusySlots: busySlots.length,
        totalAvailableSlots: totalAvailable,
        datesWithAvailability: Object.keys(availableSlots).length,
        currentTimeDetroit: formatInTimeZone(now, USER_TIMEZONE, 'yyyy-MM-dd h:mm a zzz')
      }
    });
    
  } catch (error) {
    console.error('Error generating availability:', error);
    return NextResponse.json(
      { error: 'Failed to generate availability', details: error.message },
      { status: 500 }
    );
  }
}