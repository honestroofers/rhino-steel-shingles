// app/api/consultation-booking/[token]/route.js
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export async function GET(request, { params }) {
  try {
    const { token } = await params;

    // Fetch the quote first
    const { data: quote, error: quoteError } = await supabase
      .from('quotes')
      .select('*')
      .eq('token', token)
      .single();

    if (quoteError || !quote) {
      return NextResponse.json({ error: 'Quote not found' }, { status: 404 });
    }

    // Fetch the consultation booking
    const { data: consultationBooking, error: bookingError } = await supabase
      .from('consultation_bookings')
      .select('*')
      .eq('quote_token', token)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    // Return the data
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
        zip: quote.zip
      },
      consultationBooking: consultationBooking
    });

  } catch (error) {
    console.error('Error fetching consultation booking:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}