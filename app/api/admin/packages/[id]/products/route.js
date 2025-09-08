import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { isAdminAuthenticated, unauthorizedResponse } from '../../../auth.js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

// GET - Get all products for a specific package
export async function GET(request, { params }) {
  // Check authentication first
  if (!isAdminAuthenticated(request)) {
    return unauthorizedResponse()
  }

  try {
    const packageId = (await params).id
    
    const { data, error } = await supabase
      .from('package_products')
      .select(`
        *,
        products:product_id (
          id,
          name,
          category,
          sku,
          unit_of_measure,
          price_per_unit,
          brand,
          description,
          active
        )
      `)
      .eq('package_id', packageId)
    
    if (error) throw error
    
    return NextResponse.json(data)
  } catch (error) {
    console.error('Error fetching package products:', error)
    return NextResponse.json({ error: 'Failed to fetch package products' }, { status: 500 })
  }
}

// POST - Add product to package
export async function POST(request, { params }) {
  // Check authentication first
  if (!isAdminAuthenticated(request)) {
    return unauthorizedResponse()
  }

  try {
    const packageId = (await params).id
    const { product_id, quantity } = await request.json()
    
    const { data, error } = await supabase
      .from('package_products')
      .insert({
        package_id: packageId,
        product_id: product_id,
        quantity: quantity || 1
      })
      .select()
      .single()
    
    if (error) throw error
    
    return NextResponse.json(data, { status: 201 })
  } catch (error) {
    console.error('Error adding product to package:', error)
    return NextResponse.json({ error: 'Failed to add product to package' }, { status: 500 })
  }
}