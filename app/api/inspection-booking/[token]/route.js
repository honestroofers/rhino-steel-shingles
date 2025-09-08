// app/api/inspection-booking/[token]/route.js
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);
export async function GET(request, { params }) {
  try {
    const { token } = await params;

    // First get the quote to ensure it exists and belongs to this token
    const { data: quote, error: quoteError } = await supabase
      .from('quotes')
      .select('*')
      .eq('token', token)
      .single();

    if (quoteError || !quote) {
      return NextResponse.json(
        { error: 'Quote not found' },
        { status: 404 }
      );
    }

    // Get the inspection booking if it exists
    let inspectionBooking = null;
    if (quote.inspection_booking_id) {
      const { data: booking, error: bookingError } = await supabase
        .from('inspection_bookings')
        .select('*')
        .eq('quote_token', token)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (!bookingError && booking) {
        inspectionBooking = booking;
      }
    }

    // Return combined data
    return NextResponse.json({
      quote: {
        token: quote.token,
        first_name: quote.first_name,
        last_name: quote.last_name,
        email: quote.email,
        phone: quote.phone,
        street: quote.street,
        city: quote.city,
        state: quote.state,
        zip: quote.zip,
        inspection_scheduled_at: quote.inspection_scheduled_at,
        inspection_status: quote.inspection_status,
        inspection_booking_id: quote.inspection_booking_id,
        measurements_ready: quote.measurements_ready,
        selected_package_id: quote.selected_package_id
      },
      inspectionBooking: inspectionBooking
    });

  } catch (error) {
    console.error('Error fetching inspection booking:', error);
    return NextResponse.json(
      { error: 'Failed to fetch inspection booking' },
      { status: 500 }
    );
  }
}