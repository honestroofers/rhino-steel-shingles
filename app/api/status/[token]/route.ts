import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'

export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
 const { token } = await params

  if (!token) {
    return NextResponse.json({ error: 'Token is required' }, { status: 400 })
  }

  try {
    const { data, error } = await supabase
      .from('quotes')
      .select(`
        *,
        has_measurement_issue,
        measurement_issue_description,
        measurement_issue_reported_at,
        measurement_issue_admin_response,
        measurement_issue_resolved_at
      `)
      .eq('token', token)
      .single()

    if (error || !data) {
      return NextResponse.json({ error: 'Quote not found' }, { status: 404 })
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error('Error fetching quote:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
