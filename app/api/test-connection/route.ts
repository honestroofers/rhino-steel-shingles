import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'

export async function GET() {
  const { data, error } = await supabase.from('quotes').select('*').limit(1)

  if (error) {
    return NextResponse.json({ status: 'error', error })
  }

  return NextResponse.json({ status: 'ok', data })
}

