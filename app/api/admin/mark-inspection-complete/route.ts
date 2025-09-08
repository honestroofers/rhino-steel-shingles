// app/api/admin/mark-inspection-complete/route.ts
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
    
    // Check if inspection was scheduled
    if (!quote.inspection_scheduled_at) {
      return NextResponse.json(
        { error: 'Cannot complete inspection that was not scheduled' },
        { status: 400 }
      );
    }
    
    // Check if already completed
    if (quote.inspection_completed_at) {
      return NextResponse.json(
        { error: 'Inspection already marked as completed' },
        { status: 400 }
      );
    }
    
    // Update the quote - try with fewer fields first
    const updateData: any = {
      inspection_completed_at: new Date().toISOString()
    };
    
    // Only add these fields if they exist in the database
    if (quote.hasOwnProperty('inspection_status')) {
      updateData.inspection_status = 'completed';
    }
    if (quote.hasOwnProperty('updated_at')) {
      updateData.updated_at = new Date().toISOString();
    }
    
    console.log('Attempting to update quote ID:', quote.id);
    console.log('Update data:', updateData);
    
    const { data: updatedQuote, error: updateError } = await supabase
      .from('quotes')
      .update(updateData)
      .eq('id', quote.id)
      .select();
    
    if (updateError) {
      console.error('Detailed error updating quote:', {
        error: updateError,
        message: updateError.message,
        details: updateError.details,
        hint: updateError.hint,
        code: updateError.code
      });
      return NextResponse.json(
        { 
          error: 'Failed to update inspection status',
          details: updateError.message,
          hint: updateError.hint 
        },
        { status: 500 }
      );
    }
    
    console.log('Successfully updated quote:', updatedQuote);
    
    // Send notification to customer
    if (quote.phone) {
      try {
        const customerMessage = `Hi ${quote.first_name}! Your roof inspection has been completed. Our team is now preparing your final quote with all the details from today's inspection. You'll receive it shortly. Questions? Reply to this message or call us.`;
        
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
        // Don't fail the request
      }
    }
    
    // Send admin notification
    try {
      const adminPhone = process.env.ADMIN_PHONE_NUMBER || '+12482300077';
      const currentTime = new Date().toLocaleString('en-US', { timeZone: 'America/Detroit' });
      
      const adminMessage = `✅ INSPECTION COMPLETED\n\n` +
                          `Customer: ${quote.first_name} ${quote.last_name}\n` +
                          `Address: ${quote.street}\n` +
                          `Phone: ${quote.phone}\n` +
                          `Time: ${currentTime}\n\n` +
                          `Status updated to: Inspection Completed`;
      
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
      message: 'Inspection marked as completed',
      status: 'Inspection Completed'
    });
    
  } catch (error) {
    console.error('Error marking inspection complete:', error);
    return NextResponse.json(
      { error: 'Failed to mark inspection as completed' },
      { status: 500 }
    );
  }
}