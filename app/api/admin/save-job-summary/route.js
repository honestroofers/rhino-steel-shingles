import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

export async function POST(request) {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  )
  
  try {
    const { token, job_summary } = await request.json()

    if (!token) {
      return NextResponse.json(
        { error: 'Missing token' },
        { status: 400 }
      )
    }

    const { data, error } = await supabase
      .from('quotes')
      .update({ job_summary })
      .eq('token', token)
      .single()

    if (error) {
      console.error('Error saving job summary:', error)
      return NextResponse.json(
        { error: 'Failed to save job summary' },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json(
      { error: 'Failed to save job summary' },
      { status: 500 }
    )
  }
}