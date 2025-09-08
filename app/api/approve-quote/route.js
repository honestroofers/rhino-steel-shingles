// app/api/approve-quote/route.js
import { createClient } from '@supabase/supabase-js';
import twilio from 'twilio';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Initialize Twilio client
const twilioClient = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

export async function POST(request) {
  try {
    const { token, signature_data } = await request.json();
    
    if (!token || !signature_data) {
      return Response.json({ 
        success: false, 
        error: 'Missing token or signature data' 
      }, { status: 400 });
    }

    // First, verify the quote exists and get its current status
    const { data: quote, error: quoteError } = await supabase
      .from('quotes')
      .select('id, first_name, last_name, phone, quote_approved_at')
      .eq('token', token)
      .single();

    if (quoteError || !quote) {
      return Response.json({ 
        success: false, 
        error: 'Quote not found' 
      }, { status: 404 });
    }

    // Check if quote is already approved
    if (quote.quote_approved_at) {
      return Response.json({ 
        success: false, 
        error: 'Quote has already been approved' 
      }, { status: 400 });
    }

    // Update the quote with approval timestamp and signature data
    const { error: updateError } = await supabase
      .from('quotes')
      .update({ 
        quote_approved_at: new Date().toISOString(),
        signature_data: signature_data
      })
      .eq('token', token);

    if (updateError) {
      console.error('Error updating quote approval:', updateError);
      return Response.json({ 
        success: false, 
        error: 'Failed to approve quote' 
      }, { status: 500 });
    }

    // Send SMS notifications
    try {
      // Customer notification
      if (quote.phone) {
        await twilioClient.messages.create({
          body: `Hi ${quote.first_name}, thank you for signing your roofing contract! Our team will contact you within 24 hours to schedule your roof replacement. - Honest Roofers`,
          from: process.env.TWILIO_PHONE_NUMBER,
          to: quote.phone
        });
        console.log(`Customer SMS sent to ${quote.phone}`);
      }

      // Admin notification
      if (process.env.ADMIN_PHONE_NUMBER) {
        await twilioClient.messages.create({
          body: `🏠 CONTRACT SIGNED: ${quote.first_name} ${quote.last_name} has approved their quote (Token: ${token}). Customer contact: ${quote.phone || 'No phone'}`,
          from: process.env.TWILIO_PHONE_NUMBER,
          to: process.env.ADMIN_PHONE_NUMBER
        });
        console.log(`Admin SMS sent to ${process.env.ADMIN_PHONE_NUMBER}`);
      }

    } catch (smsError) {
      console.error('Error sending SMS notifications:', smsError);
      // Don't fail the request if SMS fails - quote approval is more important
    }

    console.log(`Quote ${token} approved by ${signature_data.customerName} at ${signature_data.timestamp}`);

    return Response.json({ 
      success: true,
      message: 'Quote approved successfully',
      quote_id: quote.id,
      approved_at: new Date().toISOString()
    });

  } catch (error) {
    console.error('Approve quote error:', error);
    return Response.json({ 
      success: false, 
      error: 'Internal server error' 
    }, { status: 500 });
  }
}