// app/api/admin/save-measurements/route.ts
import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'
import { isAdminAuthenticated, unauthorizedResponse } from '../auth.js'

export async function POST(req: Request) {
  // Check authentication first
  if (!isAdminAuthenticated(req)) {
    return unauthorizedResponse()
  }

  const body = await req.json()
  const { token, measurements } = body
  
  if (!token || !measurements) {
    return NextResponse.json({ error: 'Token and measurements are required' }, { status: 400 })
  }

  try {
    const { data, error } = await supabase
      .from('quotes')
      .update({ 
        measurements
        // REMOVED: measurements_ready: true
        // This should only be set when explicitly clicking "Measurements Ready" button
        // which also triggers the SMS notification
      })
      .eq('token', token)
      .select()
      .single()

    if (error || !data) {
      return NextResponse.json({ error: 'Quote not found' }, { status: 404 })
    }

    // Trigger background recalculation of all package prices
    console.log(`Triggering precalculation for token: ${token}`)
    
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

    return NextResponse.json({ 
      status: 'success', 
      message: 'Measurements saved successfully, prices updating in background' 
    })
  } catch (error) {
    console.error('Error saving measurements:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}