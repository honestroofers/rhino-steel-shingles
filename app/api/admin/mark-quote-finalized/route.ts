// app/api/admin/mark-quote-finalized/route.ts
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import twilio from 'twilio';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

export async function POST(request: Request) {
  try {
    const { quoteId, token } = await request.json();
    
    if (!quoteId && !token) {
      return NextResponse.json(
        { error: 'Quote ID or token is required' },
        { status: 400 }
      );
    }
    
    // Get the quote
    const query = supabase.from('quotes').select('*');
    if (quoteId) {
      query.eq('id', quoteId);
    } else {
      query.eq('token', token);
    }
    
    const { data: quote, error: fetchError } = await query.single();
    
    if (fetchError || !quote) {
      return NextResponse.json(
        { error: 'Quote not found' },
        { status: 404 }
      );
    }
    
    // Check if inspection was completed first
    if (!quote.inspection_completed_at) {
      return NextResponse.json(
        { error: 'Cannot finalize quote before inspection is completed' },
        { status: 400 }
      );
    }
    
    // Check if already finalized
    if (quote.quote_finalized_at) {
      return NextResponse.json(
        { error: 'Quote already finalized' },
        { status: 400 }
      );
    }
    
    // Update the quote
    const updateData: any = {
      quote_finalized_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    
    console.log('Attempting to finalize quote ID:', quote.id);
    
    const { data: updatedQuote, error: updateError } = await supabase
      .from('quotes')
      .update(updateData)
      .eq('id', quote.id)
      .select();
    
    if (updateError) {
      console.error('Error updating quote:', updateError);
      return NextResponse.json(
        { 
          error: 'Failed to finalize quote',
          details: updateError.message 
        },
        { status: 500 }
      );
    }
    
    // Send notification to customer with link to review final quote
    if (quote.phone) {
      try {
        const customerMessage = `Hi ${quote.first_name}! Great news - your final roof replacement quote is ready! ` +
                               `We've incorporated all findings from your inspection. ` +
                               `Review your finalized quote here: https://quote.honestroofers.com/dashboard/${quote.token}/quote ` +
                               `Ready to move forward? You can approve directly from the link. Questions? Reply here or call us.`;
        
        await client.messages.create({
          body: customerMessage,
          from: process.env.TWILIO_PHONE_NUMBER!,
          to: quote.phone
        });
        
        // Save message to database
        const { data: conversation } = await supabase
          .from('sms_conversations')
          .select('id')
          .eq('phone_number', quote.phone)
          .single();
        
        if (conversation) {
          await supabase
            .from('sms_messages')
            .insert({
              conversation_id: conversation.id,
              direction: 'outbound',
              from_phone: process.env.TWILIO_PHONE_NUMBER!,
              to_phone: quote.phone,
              message_body: customerMessage,
              status: 'sent',
              created_at: new Date().toISOString()
            });
        }
      } catch (smsError) {
        console.error('Error sending SMS:', smsError);
      }
    }
    
    // Send admin notification
    try {
      const adminPhone = process.env.ADMIN_PHONE_NUMBER || '+12482300077';
      const currentTime = new Date().toLocaleString('en-US', { timeZone: 'America/Detroit' });
      
      const adminMessage = `📋 QUOTE FINALIZED\n\n` +
                          `Customer: ${quote.first_name} ${quote.last_name}\n` +
                          `Address: ${quote.street}\n` +
                          `Phone: ${quote.phone}\n` +
                          `Time: ${currentTime}\n\n` +
                          `Customer has been notified and can now approve the quote.`;
      
      await client.messages.create({
        body: adminMessage,
        from: process.env.TWILIO_PHONE_NUMBER!,
        to: adminPhone
      });
    } catch (adminSmsError) {
      console.error('Error sending admin SMS:', adminSmsError);
    }
    
    return NextResponse.json({
      success: true,
      message: 'Quote finalized and customer notified',
      status: 'Quote Finalized'
    });
    
  } catch (error) {
    console.error('Error finalizing quote:', error);
    return NextResponse.json(
      { error: 'Failed to finalize quote' },
      { status: 500 }
    );
  }
}