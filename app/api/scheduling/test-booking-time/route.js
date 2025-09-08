// app/api/scheduling/test-booking-time/route.js
import { NextResponse } from 'next/server';
import { parseISO, format } from 'date-fns';
import { toZonedTime, fromZonedTime, formatInTimeZone } from 'date-fns-tz';

const USER_TIMEZONE = 'America/Detroit';

export async function POST(request) {
  try {
    const body = await request.json();
    const { date, time } = body; // e.g., "2025-08-20", "10:00 AM"
    
    console.log('Testing time conversion for:', { date, time });
    
    // Parse the date and time exactly as your booking route does
    const [timeStr, period] = time.split(' ');
    const [hours, minutes] = timeStr.split(':').map(Number);
    
    // Create a date object for the selected date in Detroit timezone
    const bookingDateDetroit = parseISO(date);
    
    // Set the hours correctly (convert 12-hour to 24-hour)
    let hour24 = hours;
    if (period === 'PM' && hours !== 12) {
      hour24 = hours + 12;
    } else if (period === 'AM' && hours === 12) {
      hour24 = 0;
    }
    
    bookingDateDetroit.setHours(hour24, minutes, 0, 0);
    
    // Convert Detroit time to UTC - this is what gets stored in Supabase and sent to Cal.com
    const startDateUTC = fromZonedTime(bookingDateDetroit, USER_TIMEZONE);
    
    // What Cal.com receives
    const calcomPayload = startDateUTC.toISOString();
    
    // Convert back from UTC to Detroit to verify
    const backToDetroit = toZonedTime(startDateUTC, USER_TIMEZONE);
    
    const result = {
      input: {
        date,
        time,
        interpretation: `User selected ${time} on ${date} in Detroit/Eastern time`
      },
      processing: {
        step1_parsedAsDetroit: format(bookingDateDetroit, 'yyyy-MM-dd HH:mm:ss'),
        step2_convertedToUTC: startDateUTC.toISOString(),
        step3_whatCalcomReceives: calcomPayload,
        step4_whatSupabaseStores: startDateUTC.toISOString()
      },
      verification: {
        backToDetroitTime: formatInTimeZone(startDateUTC, USER_TIMEZONE, 'yyyy-MM-dd h:mm a zzz'),
        isCorrect: format(bookingDateDetroit, 'yyyy-MM-dd HH:mm') === format(backToDetroit, 'yyyy-MM-dd HH:mm')
      },
      display: {
        userSees: formatInTimeZone(startDateUTC, USER_TIMEZONE, 'EEEE, MMMM d, yyyy h:mm a'),
        timezone: USER_TIMEZONE
      },
      debug: {
        detroitOffset: bookingDateDetroit.getTimezoneOffset(),
        isDST: bookingDateDetroit.getTimezoneOffset() === 240 ? 'Yes (EDT)' : 'No (EST)',
        currentServerTime: new Date().toISOString()
      }
    };
    
    return NextResponse.json(result);
    
  } catch (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

export async function GET(request) {
  // Test endpoint to show current time in both timezones
  const now = new Date();
  const nowDetroit = toZonedTime(now, USER_TIMEZONE);
  
  return NextResponse.json({
    currentTime: {
      utc: now.toISOString(),
      detroit: formatInTimeZone(now, USER_TIMEZONE, 'yyyy-MM-dd h:mm:ss a zzz'),
      detroitDate: formatInTimeZone(now, USER_TIMEZONE, 'EEEE, MMMM d, yyyy'),
      detroitTime: formatInTimeZone(now, USER_TIMEZONE, 'h:mm a'),
      isDST: nowDetroit.getTimezoneOffset() === 240 ? 'Yes (EDT)' : 'No (EST)'
    },
    info: 'POST to this endpoint with {date: "2025-08-20", time: "10:00 AM"} to test time conversion'
  });
}