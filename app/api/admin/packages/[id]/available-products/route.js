import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { isAdminAuthenticated, unauthorizedResponse } from '../../../auth.js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

// GET - Get products not already in this package
export async function GET(request, { params }) {
  // Check authentication first
  if (!isAdminAuthenticated(request)) {
    return unauthorizedResponse()
  }

  try {
    const packageId = (await params).id
    
    // First get products already in this package
    const { data: assignedProducts } = await supabase
      .from('package_products')
      .select('product_id')
      .eq('package_id', packageId)
    
    const assignedProductIds = assignedProducts?.map(p => p.product_id) || []
    
    // Then get all products NOT in that list
    let query = supabase
      .from('products')
      .select('*')
      .eq('active', true)
      .order('category')
      .order('name')
    
    if (assignedProductIds.length > 0) {
      query = query.not('id', 'in', `(${assignedProductIds.join(',')})`)
    }
    
    const { data, error } = await query
    
    if (error) throw error
    
    return NextResponse.json(data)
  } catch (error) {
    console.error('Error fetching available products:', error)
    return NextResponse.json({ error: 'Failed to fetch available products' }, { status: 500 })
  }
}