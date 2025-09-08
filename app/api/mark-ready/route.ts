import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'
import twilio from 'twilio'

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
)

export async function POST(req: Request) {
  const body = await req.json()
  const { token } = body
  
  if (!token) {
    return NextResponse.json({ error: 'Token is required' }, { status: 400 })
  }

  try {
    // Update the quote to mark measurements as ready and track when quote was sent
    const { data: updateResult, error: updateError } = await supabase
      .from('quotes')
      .update({ 
        measurements_ready: true,
        quote_sent_at: new Date().toISOString() // Track when quote SMS was sent
      })
      .eq('token', token)
      .select()
      .single()

    if (updateError || !updateResult) {
      return NextResponse.json({ error: 'Quote not found' }, { status: 404 })
    }

    // Find or create conversation for this phone number
    let conversation_id;
    
    // Check if conversation exists
    const { data: existingConv } = await supabase
      .from('sms_conversations')
      .select('id')
      .eq('phone_number', updateResult.phone)
      .maybeSingle()
    
    if (existingConv) {
      conversation_id = existingConv.id
      // Update last message time
      await supabase
        .from('sms_conversations')
        .update({
          last_message_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', conversation_id)
    } else {
      // Create conversation if it doesn't exist
      const { data: newConv } = await supabase
        .from('sms_conversations')
        .insert({
          phone_number: updateResult.phone,
          customer_name: `${updateResult.first_name} ${updateResult.last_name}`,
          quote_id: updateResult.id,
          status: 'active',
          last_message_at: new Date().toISOString()
        })
        .select('id')
        .single()
      
      if (newConv) {
        conversation_id = newConv.id
      }
    }

    // Send SMS notification and save to database
    try {
      const message = `Great news ${updateResult.first_name}! Your roof measurements are ready. You can now browse your 16 quotes, beat an existing quote or schedule a video consultation: ${process.env.NEXT_PUBLIC_APP_URL}/quote-method/${token}`
      
      const twilioMessage = await client.messages.create({
        body: message,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: updateResult.phone
      })
      
      console.log('SMS sent successfully for measurements ready')
      
      // Save the automated message to the database
      if (conversation_id) {
        await supabase
          .from('sms_messages')
          .insert({
            conversation_id: conversation_id,
            direction: 'outbound',
            from_phone: process.env.TWILIO_PHONE_NUMBER!,
            to_phone: updateResult.phone,
            message_body: message,
            status: twilioMessage.status,
            twilio_sid: twilioMessage.sid,
            created_at: new Date().toISOString()
          })
        
        console.log('Automated "measurements ready" message saved to database')
      }
      
      // Also update last_contact_at for the "Last Update" column
      await supabase
        .from('quotes')
        .update({ 
          last_contact_at: new Date().toISOString(),
          last_contact_type: 'sms'
        })
        .eq('token', token)
      
    } catch (smsError) {
      console.error('SMS sending failed:', smsError)
      // Don't fail the whole request if SMS fails
    }

    return NextResponse.json({ 
      status: 'success', 
      message: 'Quote marked as ready and SMS sent',
      customer: updateResult.first_name
    })
  } catch (error) {
    console.error('Error marking quote as ready:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}