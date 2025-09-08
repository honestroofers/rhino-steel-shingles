import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { isAdminAuthenticated, unauthorizedResponse } from '../../auth.js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

// PUT - Update package
export async function PUT(request, { params }) {
  // Check authentication first
  if (!isAdminAuthenticated(request)) {
    return unauthorizedResponse()
  }

  try {
    const { id } = await params
    const data = await request.json()
    
    const { data: updatedPackage, error } = await supabase
      .from('packages')
      .update({
        brand: data.brand,
        line: data.line,
        price: data.price,
        warranty: data.warranty,
        description: data.description,
        features: data.features,
        categories: data.categories,
        active: data.active,
        wind_rating: data.wind_rating,
        hail_rating: data.hail_rating,
        algae_protection: data.algae_protection,
        est_lifespan: data.est_lifespan,
        updated_at: new Date().toISOString(),
        images: data.images || [],
        // Add warranty fields
        material_warranty_summary: data.material_warranty_summary,
        material_warranty_full: data.material_warranty_full,
        material_warranty_document_url: data.material_warranty_document_url,
        workmanship_warranty_years: data.workmanship_warranty_years,
        workmanship_warranty_summary: data.workmanship_warranty_summary,
        workmanship_warranty_full: data.workmanship_warranty_full
      })
      .eq('id', id)
      .select()
      .single()
    
    if (error) throw error
    
    if (!updatedPackage) {
      return NextResponse.json({ error: 'Package not found' }, { status: 404 })
    }
    
    return NextResponse.json(updatedPackage)
  } catch (error) {
    console.error('Error updating package:', error)
    return NextResponse.json({ error: 'Failed to update package' }, { status: 500 })
  }
}

// DELETE - Delete package
export async function DELETE(request, { params }) {
  // Check authentication first
  if (!isAdminAuthenticated(request)) {
    return unauthorizedResponse()
  }

  try {
    const { id } = await params
    
    const { error } = await supabase
      .from('packages')
      .delete()
      .eq('id', id)
    
    if (error) throw error
    
    return NextResponse.json({ success: true, message: 'Package deleted successfully' })
  } catch (error) {
    console.error('Error deleting package:', error)
    return NextResponse.json({ error: 'Failed to delete package' }, { status: 500 })
  }
}