// app/api/admin/products/[id]/variants/route.js
import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { isAdminAuthenticated, unauthorizedResponse } from '../../../auth.js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

// GET - List all variants for a product
export async function GET(request, { params }) {
  // Check authentication first
  if (!isAdminAuthenticated(request)) {
    return unauthorizedResponse()
  }

  try {
    const { id } = await params
    
    // Fetch all variants for this parent product
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('parent_product_id', id)
      .order('color_name')
    
    if (error) throw error
    
    return NextResponse.json(data || [])
  } catch (error) {
    console.error('Error fetching variants:', error)
    return NextResponse.json({ error: 'Failed to fetch variants' }, { status: 500 })
  }
}