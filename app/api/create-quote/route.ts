// /api/create-quote/route.ts
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { nanoid } from 'nanoid'
import twilio from 'twilio'

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
)

// Admin notification function
async function notifyAdminQuoteRequest(quoteData: any) {
  const adminPhone = process.env.ADMIN_PHONE_NUMBER || '+12482300077' // Replace with your number
  
  try {
    const message = `🏠 NEW QUOTE REQUEST!\n\n` +
                    `Customer: ${quoteData.firstName} ${quoteData.lastName}\n` +
                    `Phone: ${quoteData.phone}\n` +
                    `Email: ${quoteData.email}\n` +
                    `Address: ${quoteData.street}\n` +
                    `${quoteData.city}, ${quoteData.state} ${quoteData.zip}\n` +
                    `Urgency: ${quoteData.urgency || 'Not specified'}\n` +
                    `${quoteData.currentIssues ? `Issues: ${quoteData.currentIssues}\n` : ''}` +
                    `Token: ${quoteData.token}\n` +
                    `Time: ${new Date().toLocaleString('en-US', { timeZone: 'America/Detroit' })}`
    
    await client.messages.create({
      body: message,
      from: process.env.TWILIO_PHONE_NUMBER!,
      to: adminPhone
    })
    
    console.log('Admin notified of new quote request')
  } catch (error) {
    console.error('Error sending admin notification:', error)
    // Don't throw - we don't want admin notifications to break the quote submission
  }
}

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies()
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore })
    const body = await request.json()
    
    console.log('Received quote request:', body)
    
    // Generate token using nanoid like the original
    const token = nanoid()
    
    // Step 1: Check if customer exists or create new one
    let customer_id;
    
    // First, try to find existing customer by phone number
    const { data: existingCustomer } = await supabase
      .from('customers')
      .select('id')
      .eq('phone', body.phone)
      .maybeSingle()
    
    if (existingCustomer) {
      // Customer exists, update their info
      customer_id = existingCustomer.id
      
      await supabase
        .from('customers')
        .update({
          first_name: body.first_name,
          last_name: body.last_name,
          email: body.email,
          sms_opt_in: true, // They're submitting a form, so they're opted in
          last_activity: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', customer_id)
      
      console.log('Updated existing customer:', customer_id)
      
    } else {
      // Create new customer
      const { data: newCustomer, error: createCustomerError } = await supabase
        .from('customers')
        .insert({
          first_name: body.first_name,
          last_name: body.last_name,
          email: body.email,
          phone: body.phone,
          sms_opt_in: true
        })
        .select('id')
        .maybeSingle()
      
      if (createCustomerError) {
        // If duplicate phone, find the existing customer
        if (createCustomerError.code === '23505') {
          const { data: existingByPhone } = await supabase
            .from('customers')
            .select('id')
            .eq('phone', body.phone)
            .maybeSingle()
          
          if (existingByPhone) {
            customer_id = existingByPhone.id
          }
        } else {
          console.error('Error creating customer:', createCustomerError)
        }
      } else if (newCustomer) {
        customer_id = newCustomer.id
        console.log('Created new customer:', customer_id)
      }
    }
    
    // Step 2: Create the quote
    const { data: quote, error: quoteError } = await supabase
      .from('quotes')
      .insert({
        customer_id: customer_id,
        token: token,
        first_name: body.first_name,
        last_name: body.last_name,
        email: body.email,
        phone: body.phone,
        street: body.street,
        city: body.city,
        state: body.state,
        zip: body.zip,
        roof_type: body.roof_type || 'asphalt_shingle',
        urgency: body.urgency,
        current_issues: body.current_issues,
        created_at: new Date().toISOString()
      })
      .select()
      .single()
    
    if (quoteError) {
      console.error('Error creating quote:', quoteError)
      return NextResponse.json({ status: 'error', message: quoteError.message }, { status: 500 })
    }
    
    console.log('Created quote:', quote.id)
    
    // Step 3: Create or update SMS conversation record
    let conversation_id;
    if (body.phone) {
      // Check if conversation exists
      const { data: existingConv } = await supabase
        .from('sms_conversations')
        .select('id')
        .eq('phone_number', body.phone)
        .maybeSingle()
      
      if (existingConv) {
        conversation_id = existingConv.id
        // Update existing conversation
        await supabase
          .from('sms_conversations')
          .update({
            quote_id: quote.id,
            customer_name: `${body.first_name} ${body.last_name}`,
            status: 'active',
            last_message_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          })
          .eq('id', conversation_id)
      } else {
        // Create new conversation
        const { data: newConv } = await supabase
          .from('sms_conversations')
          .insert({
            phone_number: body.phone,
            customer_name: `${body.first_name} ${body.last_name}`,
            quote_id: quote.id,
            status: 'active',
            last_message_at: new Date().toISOString()
          })
          .select('id')
          .single()
        
        if (newConv) {
          conversation_id = newConv.id
        }
      }
    }
    
    // Step 4: Send SMS to customer and save to database
    try {
      const message = `Hi ${body.first_name}, thanks for starting your Honest Roofing quote. We're preparing your roof report with detailed measurements. This usually takes 60–120 minutes. We'll text you when it's ready. You'll be able to browse your 16 quotes, beat an existing quote or schedule a video consultation. Check your status here: ${process.env.NEXT_PUBLIC_APP_URL}/status/${token}`
      
      const twilioMessage = await client.messages.create({
        body: message,
        from: process.env.TWILIO_PHONE_NUMBER!,
        to: body.phone
      })
      
      console.log('SMS sent successfully to customer')
      
      // Save the automated message to the database
      if (conversation_id) {
        await supabase
          .from('sms_messages')
          .insert({
            conversation_id: conversation_id,
            direction: 'outbound',
            from_phone: process.env.TWILIO_PHONE_NUMBER!,
            to_phone: body.phone,
            message_body: message,
            status: twilioMessage.status,
            twilio_sid: twilioMessage.sid,
            created_at: new Date().toISOString()
          })
        
        console.log('Automated message saved to database')
      }
      
    } catch (smsError) {
      console.error('SMS sending failed:', smsError)
      // Don't fail the whole request if SMS fails
    }
    
    // Step 5: Send admin notification
    try {
      await notifyAdminQuoteRequest({
        firstName: body.first_name,
        lastName: body.last_name,
        phone: body.phone,
        email: body.email,
        street: body.street,
        city: body.city,
        state: body.state,
        zip: body.zip,
        urgency: body.urgency,
        currentIssues: body.current_issues,
        token: token
      })
    } catch (adminError) {
      console.error('Error sending admin notification:', adminError)
      // Don't fail the request if admin notification fails
    }
    
    // Return success with token
    return NextResponse.json({ status: 'ok', token })
    
  } catch (error) {
    console.error('Error in create-quote API:', error)
    return NextResponse.json({ status: 'error', message: 'Failed to create quote' }, { status: 500 })
  }
}