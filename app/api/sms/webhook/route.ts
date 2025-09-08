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
    const formData = await request.formData();
    const from = formData.get('From') as string;
    const to = formData.get('To') as string;
    const body = formData.get('Body') as string;
    const messageSid = formData.get('MessageSid') as string;
    
    // CHECK IF THIS IS FROM ADMIN PHONE
    if (from === process.env.ADMIN_PHONE_NUMBER) {
      // This is an admin reply - parse and forward to customer
      const replyMatch = body.match(/^(\d{10})\s+(.+)/);
      
      if (replyMatch) {
        const targetPhone = '+1' + replyMatch[1];
        const messageToSend = replyMatch[2];
        
        try {
          // Send to customer
          const sentMessage = await twilioClient.messages.create({
            body: messageToSend,
            from: process.env.TWILIO_PHONE_NUMBER!,
            to: targetPhone
          });
          
          // Store in database
          let { data: conversation } = await supabase
            .from('sms_conversations')
            .select()
            .eq('phone_number', targetPhone)
            .single();
          
          if (!conversation) {
            const { data: newConv } = await supabase
              .from('sms_conversations')
              .insert({
                phone_number: targetPhone,
                status: 'active',
              })
              .select()
              .single();
            
            conversation = newConv;
          }
          
          await supabase
            .from('sms_messages')
            .insert({
              conversation_id: conversation.id,
              direction: 'outbound',
              from_phone: process.env.TWILIO_PHONE_NUMBER!,
              to_phone: targetPhone,
              message_body: messageToSend,
              status: sentMessage.status,
              twilio_sid: sentMessage.sid,
            });
          
          // Send confirmation to admin
          await twilioClient.messages.create({
            body: `✓ Sent to ${targetPhone}\n"${messageToSend.substring(0, 100)}${messageToSend.length > 100 ? '...' : ''}"`,
            from: process.env.TWILIO_PHONE_NUMBER!,
            to: process.env.ADMIN_PHONE_NUMBER!
          });
        } catch (error) {
          console.error('Failed to send admin reply:', error);
          await twilioClient.messages.create({
            body: 'Failed to send. Check dashboard.',
            from: process.env.TWILIO_PHONE_NUMBER!,
            to: process.env.ADMIN_PHONE_NUMBER!
          });
        }
      } else {
        // Invalid format
        await twilioClient.messages.create({
          body: 'Invalid format. Use: 5551234567 your message',
          from: process.env.TWILIO_PHONE_NUMBER!,
          to: process.env.ADMIN_PHONE_NUMBER!
        });
      }
      
      return new NextResponse(
        '<?xml version="1.0" encoding="UTF-8"?><Response></Response>',
        { status: 200, headers: { 'Content-Type': 'text/xml' } }
      );
    }
    
    // REGULAR CUSTOMER MESSAGE HANDLING (rest of your existing code)
    // MMS handling
    const numMedia = parseInt(formData.get('NumMedia') as string || '0');
    const mediaUrls: string[] = [];
    const mediaTypes: string[] = [];
    
    // ... (rest of your existing webhook code stays the same)
    
    // Collect all media URLs and types
    for (let i = 0; i < numMedia; i++) {
      const mediaUrl = formData.get(`MediaUrl${i}`) as string;
      const mediaType = formData.get(`MediaContentType${i}`) as string;
      if (mediaUrl) {
        mediaUrls.push(mediaUrl);
        mediaTypes.push(mediaType || 'image/jpeg');
      }
    }

    // Get or create conversation
    let { data: conversation } = await supabase
      .from('sms_conversations')
      .select()
      .eq('phone_number', from)
      .single();

    if (!conversation) {
      // Create new conversation (always active)
      const { data: newConv } = await supabase
        .from('sms_conversations')
        .insert({
          phone_number: from,
          status: 'active',
        })
        .select()
        .single();
      
      conversation = newConv;
    } else if (conversation.status === 'archived') {
      // Automatically unarchive when new message received
      const { data: updatedConv } = await supabase
        .from('sms_conversations')
        .update({
          status: 'active',
          updated_at: new Date().toISOString()
        })
        .eq('id', conversation.id)
        .select()
        .single();
      
      conversation = updatedConv;
    }

    // Store inbound message with media
    await supabase
      .from('sms_messages')
      .insert({
        conversation_id: conversation.id,
        direction: 'inbound',
        from_phone: from,
        to_phone: to,
        message_body: body || (numMedia > 0 ? `[${numMedia} media file${numMedia > 1 ? 's' : ''}]` : ''),
        status: 'received',
        twilio_sid: messageSid,
        media_urls: mediaUrls,
        media_types: mediaTypes,
        media_count: numMedia,
      });

    // Forward notification to admin phone
    if (process.env.ADMIN_PHONE_NUMBER) {
      try {
        // Format the phone number for easy copying (just digits)
        const simplePhone = from.replace(/\D/g, '').slice(-10);
        
        // Format the notification message
        let notificationMessage = `SMS from: ${from}\n`;
        
        if (body) {
          notificationMessage += `\n"${body}"\n`;
        }
        
        if (numMedia > 0) {
          notificationMessage += `[${numMedia} image${numMedia > 1 ? 's' : ''}]\n`;
        }
        
        notificationMessage += `\n━━━━━━━━━━\n`;
        notificationMessage += `To reply: ${simplePhone} your message\n`;

        // Send notification to admin
        await twilioClient.messages.create({
          body: notificationMessage,
          from: process.env.TWILIO_PHONE_NUMBER!,
          to: process.env.ADMIN_PHONE_NUMBER
        });
        
        console.log('Admin notification sent successfully');
      } catch (notifError) {
        console.error('Failed to send admin notification:', notifError);
      }
    }

    // Return TwiML response (empty response acknowledges receipt)
    return new NextResponse(
      '<?xml version="1.0" encoding="UTF-8"?><Response></Response>',
      {
        status: 200,
        headers: { 'Content-Type': 'text/xml' },
      }
    );
  } catch (error) {
    console.error('Webhook error:', error);
    return new NextResponse(
      '<?xml version="1.0" encoding="UTF-8"?><Response></Response>',
      { status: 200, headers: { 'Content-Type': 'text/xml' } }
    );
  }
}