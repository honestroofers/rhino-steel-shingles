// app/api/admin/products/route.js
import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { isAdminAuthenticated, unauthorizedResponse } from '../auth.js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

// GET - List all products (only parent products, not variants)
export async function GET(request) {
  // Check authentication first
  if (!isAdminAuthenticated(request)) {
    return unauthorizedResponse()
  }

  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .is('parent_product_id', null)  // Only get parent products
      .order('category')
      .order('name')
    
    if (error) throw error
    
    return NextResponse.json(data)
  } catch (error) {
    console.error('Error fetching products:', error)
    return NextResponse.json({ error: 'Failed to fetch products' }, { status: 500 })
  }
}

// POST - Create new product
export async function POST(request) {
  // Check authentication first
  if (!isAdminAuthenticated(request)) {
    return unauthorizedResponse()
  }

  try {
    const data = await request.json()
    const { variants, ...productData } = data
    
    // Insert the main product
    const { data: newProduct, error } = await supabase
      .from('products')
      .insert({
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
        coverage_per_unit: productData.coverage_per_unit  // ADD THIS LINE
      })
      .select()
      .single()
    
    if (error) throw error
    
    // If there are variants and this is a parent product, create them
    if (variants && variants.length > 0 && productData.is_parent) {
      const variantProducts = variants.map(variant => ({
        parent_product_id: newProduct.id,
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
        coverage_per_unit: productData.coverage_per_unit  // ADD THIS LINE (variants inherit parent's coverage)
      }))
      
      const { error: variantsError } = await supabase
        .from('products')
        .insert(variantProducts)
        
      if (variantsError) {
        console.error('Error creating variants:', variantsError)
        // Note: Main product was created successfully, so we continue
      }
    }
    
    return NextResponse.json(newProduct, { status: 201 })
  } catch (error) {
    console.error('Error creating product:', error)
    return NextResponse.json({ error: 'Failed to create product' }, { status: 500 })
  }
}