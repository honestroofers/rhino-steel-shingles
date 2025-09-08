// app/api/admin/products/[id]/route.js
import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { isAdminAuthenticated, unauthorizedResponse } from '../../auth.js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

// GET - Get single product
export async function GET(request, { params }) {
  // Check authentication first
  if (!isAdminAuthenticated(request)) {
    return unauthorizedResponse()
  }

  try {
    const { id } = await params
    
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('id', id)
      .single()
    
    if (error) throw error
    
    return NextResponse.json(data)
  } catch (error) {
    console.error('Error fetching product:', error)
    return NextResponse.json({ error: 'Failed to fetch product' }, { status: 500 })
  }
}

// PUT - Update product
export async function PUT(request, { params }) {
  // Check authentication first
  if (!isAdminAuthenticated(request)) {
    return unauthorizedResponse()
  }

  let productData, variants // Declare at function scope for error handling
  
  try {
    const { id } = await params
    const data = await request.json()
    const variantsData = data.variants
    variants = variantsData // Assign for error handling
    delete data.variants
    productData = data // Assign for error handling
    
    // Update the main product
    const { data: updatedProduct, error } = await supabase
      .from('products')
      .update({
        name: productData.name,
        category: productData.category,
        sku: productData.sku,
        unit_of_measure: productData.unitOfMeasure || productData.unit_of_measure,
        price_per_unit: productData.pricePerUnit || productData.price_per_unit,
        brand: productData.brand,
        description: productData.description,
        video_url: productData.video_url,
        image_url: productData.image_url,
        active: productData.active,
        is_parent: productData.is_parent || false,
        why_needed: productData.why_needed,
        coverage_per_unit: productData.coverage_per_unit,  // ADD THIS LINE
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single()
    
    if (error) throw error
    
    if (!updatedProduct) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 })
    }
    
    // Handle variants if this is a parent product
    if (productData.is_parent && variants !== undefined) {
      // Get existing variants
      const { data: existingVariants } = await supabase
        .from('products')
        .select('id')
        .eq('parent_product_id', id)
      
      const existingIds = existingVariants?.map(v => v.id) || []
      const newVariantIds = variants
        .filter(v => v.id && !String(v.id).startsWith('temp-'))
        .map(v => v.id)
      
      // Delete removed variants
      const toDelete = existingIds.filter(variantId => !newVariantIds.includes(variantId))
      if (toDelete.length > 0) {
        await supabase
          .from('products')
          .delete()
          .in('id', toDelete)
      }
      
      // Update existing and create new variants
      for (const variant of variants) {
        if (variant.id && !String(variant.id).startsWith('temp-')) {
          // Update existing variant
          await supabase
            .from('products')
            .update({
              name: `${productData.name} - ${variant.color_name}`,
              sku: variant.sku,
              color_name: variant.color_name,
              image_url: variant.image_url,
              is_popular: variant.is_popular || false,
              // Inherit other properties from parent
              category: productData.category,
              unit_of_measure: productData.unitOfMeasure || productData.unit_of_measure,
              price_per_unit: productData.pricePerUnit || productData.price_per_unit,
              brand: productData.brand,
              description: productData.description,
              video_url: productData.video_url,
              active: productData.active,
              why_needed: productData.why_needed,
              coverage_per_unit: productData.coverage_per_unit,  // ADD THIS LINE
              updated_at: new Date().toISOString()
            })
            .eq('id', variant.id)
        } else {
          // Create new variant
          await supabase
            .from('products')
            .insert({
              parent_product_id: id,
              name: `${productData.name} - ${variant.color_name}`,
              category: productData.category,
              sku: variant.sku,
              unit_of_measure: productData.unitOfMeasure || productData.unit_of_measure,
              price_per_unit: productData.pricePerUnit || productData.price_per_unit,
              brand: productData.brand,
              description: productData.description,
              video_url: productData.video_url,
              image_url: variant.image_url,
              color_name: variant.color_name,
              is_popular: variant.is_popular || false,
              active: productData.active,
              is_parent: false,
              why_needed: productData.why_needed,
              coverage_per_unit: productData.coverage_per_unit  // ADD THIS LINE
            })
        }
      }
    }
    
    return NextResponse.json(updatedProduct)
  } catch (error) {
    console.error('Error updating product:', error)
    console.error('Error details:', error.message)
    if (productData) console.error('Product data:', productData)
    if (variants) console.error('Variants:', variants)
    return NextResponse.json({ 
      error: 'Failed to update product',
      details: error.message,
      code: error.code
    }, { status: 500 })
  }
}

// DELETE - Delete product
export async function DELETE(request, { params }) {
  // Check authentication first
  if (!isAdminAuthenticated(request)) {
    return unauthorizedResponse()
  }

  try {
    const { id } = await params
    
    // Note: Variants will be cascade deleted due to foreign key constraint
    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', id)
    
    if (error) throw error
    
    return NextResponse.json({ success: true, message: 'Product deleted successfully' })
  } catch (error) {
    console.error('Error deleting product:', error)
    return NextResponse.json({ error: 'Failed to delete product' }, { status: 500 })
  }
}