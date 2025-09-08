import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import twilio from 'twilio';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const twilioClient = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

export async function POST(request: Request) {
  try {
    const { to, message, conversationId, customerName, quoteId, mediaUrls } = await request.json();
    
    // Format phone number (ensure it has country code)
    const formattedTo = to.startsWith('+') ? to : `+1${to.replace(/\D/g, '')}`;
    const fromPhone = process.env.TWILIO_PHONE_NUMBER!;
    
    // Look up customer name if not provided
    let finalCustomerName = customerName;
    if (!finalCustomerName) {
      // Try to get customer info for this phone number
      const cleanPhone = formattedTo.replace('+1', '').replace(/\D/g, '');
      const formattedPhone = cleanPhone.length === 10 
        ? `(${cleanPhone.slice(0, 3)}) ${cleanPhone.slice(3, 6)}-${cleanPhone.slice(6)}`
        : to;
      
      const { data: customer } = await supabase
        .from('customers')
        .select('first_name, last_name')
        .or(`phone.eq.${formattedTo},phone.eq.${formattedPhone},phone.eq.${cleanPhone}`)
        .maybeSingle();
      
      if (customer) {
        finalCustomerName = `${customer.first_name || ''} ${customer.last_name || ''}`.trim();
      }
    }
    
    // Prepare message options
    const messageOptions: any = {
      body: message || (mediaUrls?.length > 0 ? ' ' : ''), // Twilio requires body even for MMS
      from: fromPhone,
      to: formattedTo,
    };
    
    // Add media URLs if provided
    if (mediaUrls && mediaUrls.length > 0) {
      messageOptions.mediaUrl = mediaUrls;
    }
    
    // Send SMS/MMS via Twilio
    const twilioMessage = await twilioClient.messages.create(messageOptions);
    
    // Get or create conversation
    let conversation = conversationId ? 
      (await supabase
        .from('sms_conversations')
        .select()
        .eq('id', conversationId)
        .single()).data :
      null;
    
    if (!conversation) {
      // Check if conversation exists for this phone number
      const existingConv = await supabase
        .from('sms_conversations')
        .select()
        .eq('phone_number', formattedTo)
        .single();
      
      if (existingConv.data) {
        conversation = existingConv.data;
        
        // Update customer name if we found it
        if (finalCustomerName && !existingConv.data.customer_name) {
          await supabase
            .from('sms_conversations')
            .update({ customer_name: finalCustomerName })
            .eq('id', existingConv.data.id);
        }
      } else {
        // Create new conversation with customer name
        const newConv = await supabase
          .from('sms_conversations')
          .insert({
            phone_number: formattedTo,
            customer_name: finalCustomerName || null,
            quote_id: quoteId || null,
            last_message_at: new Date().toISOString(),
            status: 'active'
          })
          .select()
          .single();
        
        conversation = newConv.data;
      }
    }
    
    // Update last message time for existing conversations
    if (conversation && conversationId) {
      await supabase
        .from('sms_conversations')
        .update({ 
          last_message_at: new Date().toISOString(),
          status: 'active'
        })
        .eq('id', conversation.id);
    }
    
    // Store message in database with media info
    const { data: savedMessage, error: messageError } = await supabase
      .from('sms_messages')
      .insert({
        conversation_id: conversation.id,
        direction: 'outbound',
        from_phone: fromPhone,
        to_phone: formattedTo,
        message_body: message || (mediaUrls?.length > 0 ? `[${mediaUrls.length} media file${mediaUrls.length > 1 ? 's' : ''}]` : ''),
        status: twilioMessage.status,
        twilio_sid: twilioMessage.sid,
        media_urls: mediaUrls || [],
        media_count: mediaUrls?.length || 0,
      })
      .select()
      .single();
    
    if (messageError) throw messageError;
    
    return NextResponse.json({ 
      success: true, 
      message: savedMessage,
      conversationId: conversation.id 
    });
  } catch (error: any) {
    console.error('Error sending SMS/MMS:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to send message' },
      { status: 500 }
    );
  }
}