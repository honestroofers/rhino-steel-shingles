import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { isAdminAuthenticated, unauthorizedResponse } from '../auth.js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

// GET - List all packages
export async function GET(request) {
  // Check authentication first
  if (!isAdminAuthenticated(request)) {
    return unauthorizedResponse()
  }
  
  try {
    const { data, error } = await supabase
      .from('packages')
      .select('*')
      .order('created_at', { ascending: false })
    
    if (error) throw error
    
    return NextResponse.json(data)
  } catch (error) {
    console.error('Error fetching packages:', error)
    return NextResponse.json({ error: 'Failed to fetch packages' }, { status: 500 })
  }
}

// POST - Create new package
export async function POST(request) {
  // Check authentication first
  if (!isAdminAuthenticated(request)) {
    return unauthorizedResponse()
  }
  
  try {
    const data = await request.json()
    
    const { data: newPackage, error } = await supabase
      .from('packages')
      .insert({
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
        images: data.images || [],
        // Add warranty fields
        material_warranty_summary: data.material_warranty_summary,
        material_warranty_full: data.material_warranty_full,
        material_warranty_document_url: data.material_warranty_document_url,
        workmanship_warranty_years: data.workmanship_warranty_years,
        workmanship_warranty_summary: data.workmanship_warranty_summary,
        workmanship_warranty_full: data.workmanship_warranty_full
      })
      .select()
      .single()
    
    if (error) throw error
    
    return NextResponse.json(newPackage, { status: 201 })
  } catch (error) {
    console.error('Error creating package:', error)
    return NextResponse.json({ error: 'Failed to create package' }, { status: 500 })
  }
}