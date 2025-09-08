import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import twilio from 'twilio'

const twilioClient = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
)

export async function POST(request) {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  )
  
  try {
    const body = await request.json()
    console.log('=== SAVE COLOR SELECTIONS API ===');
    console.log('Received body:', body);
    
    const { token, packageId, colorSelections, packageName, packagePrice } = body;

    if (!token || !packageId) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    console.log('Token:', token);
    console.log('Package ID:', packageId);
    console.log('Color Selections:', colorSelections);

    // First get the current quote to check if this is first selection
    const { data: quote } = await supabase
      .from('quotes')
      .select('*')
      .eq('token', token)
      .single()

    if (!quote) {
      return NextResponse.json(
        { error: 'Quote not found' },
        { status: 404 }
      )
    }

    const isFirstSelection = !quote.selected_package_id;

    // Prepare update data
    const updateData = {
      selected_package_id: packageId,
      color_selections: colorSelections
    }

    // Only set package_selected_at on first selection to preserve the timestamp
    if (isFirstSelection) {
      updateData.package_selected_at = new Date().toISOString()
    }

    // Save color selections and package to the quote
    const { data, error } = await supabase
      .from('quotes')
      .update(updateData)
      .eq('token', token)
      .single()

    if (error) {
      console.error('Supabase error:', error)
      return NextResponse.json(
        { error: 'Failed to save selections', details: error.message },
        { status: 500 }
      )
    }

    console.log('Successfully saved to database:', data);

    // Send SMS notification to admin
    try {
      const adminPhone = process.env.ADMIN_PHONE_NUMBER || '+12482300077'
      const currentTime = new Date().toLocaleString('en-US', { timeZone: 'America/Detroit' })
      
      // Format color selections for display
      const colorDetails = colorSelections ? 
        Object.entries(colorSelections)
          .map(([product, variant]) => `${product}: ${variant}`)
          .join(', ') : 
        'No colors selected'
      
      const message = `📦 PACKAGE & COLORS SELECTED!\n\n` +
                      `Customer: ${quote.first_name} ${quote.last_name}\n` +
                      `Package: ${packageName || `ID: ${packageId}`}\n` +
                      `${packagePrice ? `Price: $${packagePrice}\n` : ''}` +
                      `Colors: ${colorDetails}\n` +
                      `Phone: ${quote.phone}\n` +
                      `Time: ${currentTime}\n` +
                      `${isFirstSelection ? '✨ Ready for inspection!' : '🔄 Updated selection'}`
      
      await twilioClient.messages.create({
        body: message,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: adminPhone
      })
      
      console.log('Admin notified of package and color selection')
    } catch (smsError) {
      console.error('Error sending admin SMS:', smsError)
      // Don't fail the request if SMS fails
    }

    // Send confirmation to customer (only on first selection)
    if (quote.phone && isFirstSelection) {
      try {
        const customerMessage = `Hi ${quote.first_name}! Congrats on selecting your roofing package! The next step is to schedule a pre-installation inspection so we can inspect your attic, ventilation, decking and skylights if you have any. If you haven't done so already, you can schedule it here: https://quote.honestroofers.com/quote-review/${token}`
        
        await twilioClient.messages.create({
          body: customerMessage,
          from: process.env.TWILIO_PHONE_NUMBER,
          to: quote.phone
        })
        
        console.log('Customer notified of package selection')
        
        // Save the customer message to database
        const { data: conversation } = await supabase
          .from('sms_conversations')
          .select('id')
          .eq('phone_number', quote.phone)
          .single()
        
        if (conversation) {
          await supabase
            .from('sms_messages')
            .insert({
              conversation_id: conversation.id,
              direction: 'outbound',
              from_phone: process.env.TWILIO_PHONE_NUMBER,
              to_phone: quote.phone,
              message_body: customerMessage,
              status: 'sent',
              created_at: new Date().toISOString()
            })
        }
      } catch (customerSmsError) {
        console.error('Error sending customer SMS:', customerSmsError)
        // Don't fail the request if SMS fails
      }
    }

    return NextResponse.json({ 
      success: true,
      message: 'Selections saved successfully',
      data: data,
      firstSelection: isFirstSelection
    })

  } catch (error) {
    console.error('Error in save-color-selections:', error)
    return NextResponse.json(
      { error: 'Failed to save selections', details: error.message },
      { status: 500 }
    )
  }
}