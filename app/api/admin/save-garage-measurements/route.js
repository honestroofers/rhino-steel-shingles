import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { isAdminAuthenticated, unauthorizedResponse } from '../auth.js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

export async function POST(request) {
  // Check authentication first
  if (!isAdminAuthenticated(request)) {
    return unauthorizedResponse()
  }

  try {
    // Get the data from the request
    const { token, garage_measurements } = await request.json()
    
    // Make sure we have what we need
    if (!token) {
      return NextResponse.json(
        { error: 'Token is required' },
        { status: 400 }
      )
    }
    
    // Save to database
    const { data, error } = await supabase
      .from('quotes')
      .update({ 
        garage_measurements: garage_measurements 
      })
      .eq('token', token)
      .select()
      .single()
    
    // Check if it worked
    if (error) {
      console.error('Error saving garage measurements:', error)
      return NextResponse.json(
        { error: 'Failed to save garage measurements' },
        { status: 500 }
      )
    }
    
    // Trigger background recalculation of all package prices
    console.log(`Triggering precalculation for token: ${token} (garage update)`)
    
    // Don't await - let it run in background
    fetch(`${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/api/precalculate-all-packages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token })
    }).then(response => {
      if (!response.ok) {
        console.error('Background precalculation failed for token:', token)
      } else {
        console.log('Background precalculation triggered successfully for token:', token)
      }
    }).catch(error => {
      console.error('Background precalculation error:', error)
    })
    
    // Success!
    return NextResponse.json({ 
      success: true, 
      data,
      message: 'Garage measurements saved, prices updating in background' 
    })
    
  } catch (error) {
    console.error('Error in save-garage-measurements:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}