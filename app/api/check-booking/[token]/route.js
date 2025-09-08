// app/api/check-booking/[token]/route.js
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { format, parseISO } from 'date-fns';
import { formatInTimeZone, toZonedTime } from 'date-fns-tz';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export async function GET(request, { params }) {
  const { token } = await params;
  
  try {
    // Get the booking
    const { data: booking, error } = await supabase
      .from('inspection_bookings')
      .select('*')
      .eq('quote_token', token)
      .single();

    if (error || !booking) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
    }

    // Parse the stored time
    const storedTime = booking.scheduled_for;
    const storedDate = new Date(storedTime);
    
    // Convert to Detroit timezone
    const detroitTime = toZonedTime(storedDate, 'America/Detroit');
    
    const diagnostics = {
      raw: {
        scheduled_for: booking.scheduled_for,
        scheduled_end: booking.scheduled_end,
        created_at: booking.created_at
      },
      parsed: {
        jsDate: storedDate.toString(),
        isoString: storedDate.toISOString(),
        timestamp: storedDate.getTime()
      },
      formatted: {
        utc: {
          date: format(storedDate, 'yyyy-MM-dd'),
          time: format(storedDate, 'HH:mm:ss'),
          full: format(storedDate, 'yyyy-MM-dd HH:mm:ss zzz')
        },
        detroit: {
          date: formatInTimeZone(storedDate, 'America/Detroit', 'yyyy-MM-dd'),
          time12: formatInTimeZone(storedDate, 'America/Detroit', 'h:mm a'),
          time24: formatInTimeZone(storedDate, 'America/Detroit', 'HH:mm'),
          full: formatInTimeZone(storedDate, 'America/Detroit', 'yyyy-MM-dd h:mm a zzz'),
          dayOfWeek: formatInTimeZone(storedDate, 'America/Detroit', 'EEEE')
        }
      },
      debug: {
        userTimezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        serverTime: new Date().toISOString(),
        detroitOffset: detroitTime.getTimezoneOffset()
      }
    };

    return NextResponse.json(diagnostics);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}