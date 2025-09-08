import { createClient } from '@supabase/supabase-js'
import twilio from 'twilio'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
)

export async function POST(request) {
  try {
    const body = await request.json()
    const { token, description, customer_name, reported_at } = body

    if (!token || !description) {
      return Response.json(
        { error: 'Token and description are required' }, 
        { status: 400 }
      )
    }

    // Update the database with the measurement issue
    const { data, error } = await supabase
      .from('quotes')
      .update({
        has_measurement_issue: true,
        measurement_issue_description: description,
        measurement_issue_reported_at: reported_at || new Date().toISOString()
      })
      .eq('token', token)
      .select('first_name, phone')

    if (error) {
      console.error('Supabase error:', error)
      return Response.json(
        { error: 'Database error occurred' }, 
        { status: 500 }
      )
    }

    if (data.length === 0) {
      return Response.json(
        { error: 'Quote not found' }, 
        { status: 404 }
      )
    }

    const customerData = data[0]

    // Send SMS notification to customer
    try {
      const message = `Thank you for reporting a dispute with your Honest Roofing measurements. We're looking into this and will get back to you once resolved.`
      
      await client.messages.create({
        body: message,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: customerData.phone
      })
      
      console.log(`SMS sent successfully to ${customerData.first_name} (${customerData.phone}) for measurement issue report`)
    } catch (smsError) {
      console.error('SMS sending failed:', smsError)
      // Don't fail the whole request if SMS fails - customer report is still recorded
    }

    console.log(`Measurement issue reported for ${customer_name} (${token}): ${description}`)

    return Response.json({ 
      success: true, 
      message: 'Measurement issue reported successfully and SMS sent' 
    })

  } catch (error) {
    console.error('API error:', error)
    return Response.json(
      { error: 'Internal server error' }, 
      { status: 500 }
    )
  }
}
