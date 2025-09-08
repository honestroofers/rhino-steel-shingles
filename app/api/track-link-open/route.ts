import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import twilio from 'twilio'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
)

export async function POST(request: Request) {
  try {
    const { token } = await request.json()
    
    // Get quote details
    const { data: quote } = await supabase
      .from('quotes')
      .select('*')
      .eq('token', token)
      .single()
    
    if (!quote) {
      return NextResponse.json({ error: 'Quote not found' }, { status: 404 })
    }
    
    // Update quote_opened_at to progress status from "Quotes Sent" to "Quotes Opened"
    // Only update if it hasn't been set before (to preserve first open time)
    const updateData: any = {
      last_opened_at: new Date().toISOString() // Always update last opened
    }
    
    // Only set quote_opened_at if it hasn't been set before
    if (!quote.quote_opened_at) {
      updateData.quote_opened_at = new Date().toISOString()
    }
    
    const { error: updateError } = await supabase
      .from('quotes')
      .update(updateData)
      .eq('token', token)
    
    if (updateError) {
      console.error('Error updating quote status:', updateError)
      // Continue with notification even if update fails
    }
    
    // Send SMS to admin
    const adminPhone = process.env.ADMIN_PHONE_NUMBER || '+12482300077'
    const currentTime = new Date().toLocaleString('en-US', { timeZone: 'America/Detroit' })
    
    const isFirstOpen = !quote.quote_opened_at
    const message = `📗 ${quote.first_name} ${quote.last_name} ${isFirstOpen ? 'opened' : 're-opened'} their quote link!\n` +
                    `Phone: ${quote.phone}\n` +
                    `Address: ${quote.street}\n` +
                    `Time: ${currentTime}\n` +
                    `${isFirstOpen ? '✨ First time opening!' : '🔄 Returning visitor'}`
    
    await client.messages.create({
      body: message,
      from: process.env.TWILIO_PHONE_NUMBER!,
      to: adminPhone
    })
    
    console.log('Admin notified of link open:', quote.first_name, quote.last_name, isFirstOpen ? '(first time)' : '(returning)')
    
    return NextResponse.json({ 
      success: true,
      firstOpen: isFirstOpen 
    })
    
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json({ error: 'Failed' }, { status: 500 })
  }
}