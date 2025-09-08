import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { isAdminAuthenticated, unauthorizedResponse } from '../../../../auth.js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

// DELETE - Remove product from package
export async function DELETE(request, { params }) {
  // Check authentication first
  if (!isAdminAuthenticated(request)) {
    return unauthorizedResponse()
  }

  try {
    const { id: packageId, product_id: productId } = await params
    
    const { error } = await supabase
      .from('package_products')
      .delete()
      .eq('package_id', packageId)
      .eq('product_id', productId)
    
    if (error) throw error
    
    return NextResponse.json({ message: 'Product removed from package successfully' })
  } catch (error) {
    console.error('Error removing product from package:', error)
    return NextResponse.json({ error: 'Failed to remove product from package' }, { status: 500 })
  }
}

// PUT - Update quantity of product in package
export async function PUT(request, { params }) {
  // Check authentication first
  if (!isAdminAuthenticated(request)) {
    return unauthorizedResponse()
  }

  try {
    const { id: packageId, product_id: productId } = await params
    const { quantity } = await request.json()
    
    const { data, error } = await supabase
      .from('package_products')
      .update({ quantity })
      .eq('package_id', packageId)
      .eq('product_id', productId)
      .select()
      .single()
    
    if (error) throw error
    
    return NextResponse.json(data)
  } catch (error) {
    console.error('Error updating product quantity:', error)
    return NextResponse.json({ error: 'Failed to update product quantity' }, { status: 500 })
  }
}