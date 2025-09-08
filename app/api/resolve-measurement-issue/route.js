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
    const { token, admin_response } = body

    // Validate required fields
    if (!token) {
      return Response.json(
        { error: 'Token is required' }, 
        { status: 400 }
      )
    }

    if (!admin_response || !admin_response.trim()) {
      return Response.json(
        { error: 'Admin response is required' }, 
        { status: 400 }
      )
    }

    // Update the quote record to mark the issue as resolved
    const { data, error } = await supabase
      .from('quotes')
      .update({
        has_measurement_issue: false,
        measurement_issue_resolved_at: new Date().toISOString(),
        measurement_issue_admin_response: admin_response.trim()
        // Keep the original description and reported_at for reference
      })
      .eq('token', token)
      .select('first_name, phone, token')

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
      const message = `Hi ${customerData.first_name}, we've resolved your Honest roof measurement discrepancy. You can proceed with your quote here: ${process.env.NEXT_PUBLIC_APP_URL}/quote-builder/${customerData.token}`
      
      await client.messages.create({
        body: message,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: customerData.phone
      })
      
      console.log(`SMS sent successfully to ${customerData.first_name} (${customerData.phone}) for resolved measurement issue`)
    } catch (smsError) {
      console.error('SMS sending failed:', smsError)
      // Don't fail the whole request if SMS fails - issue is still resolved
    }

    console.log(`Measurement issue resolved for token: ${token}`)

    return Response.json({ 
      success: true, 
      message: 'Measurement issue resolved successfully and SMS sent' 
    })

  } catch (error) {
    console.error('API error:', error)
    return Response.json(
      { error: 'Internal server error' }, 
      { status: 500 }
    )
  }
}
