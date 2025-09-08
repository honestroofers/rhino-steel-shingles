// app/api/admin/services/route.js
import { createClient } from '@supabase/supabase-js'
import { isAdminAuthenticated, unauthorizedResponse } from '../auth.js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

// GET - Fetch all services
export async function GET(request) {
  // Check authentication first
  if (!isAdminAuthenticated(request)) {
    return unauthorizedResponse()
  }

  try {
    const { data: services, error } = await supabase
      .from('services')
      .select('*')
      .order('category', { ascending: true })
      .order('service_name', { ascending: true })
    
    if (error) {
      console.error('Error fetching services:', error)
      return Response.json({ error: 'Failed to fetch services' }, { status: 500 })
    }
    
    return Response.json(services)
  } catch (error) {
    console.error('Unexpected error:', error)
    return Response.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST - Create new service
export async function POST(request) {
  // Check authentication first
  if (!isAdminAuthenticated(request)) {
    return unauthorizedResponse()
  }

  try {
    const body = await request.json()
    
    // Validate required fields
    const { serviceName, category, pricePerUnit, unitOfMeasure } = body
    
    if (!serviceName || !category || !pricePerUnit || !unitOfMeasure) {
      return Response.json(
        { error: 'Missing required fields: serviceName, category, pricePerUnit, unitOfMeasure' }, 
        { status: 400 }
      )
    }
    
    // Validate category
    const validCategories = ['Labor', 'Equipment', 'Misc']
    if (!validCategories.includes(category)) {
      return Response.json(
        { error: 'Invalid category. Must be Labor, Equipment, or Misc' }, 
        { status: 400 }
      )
    }
    
    // Validate price
    if (isNaN(pricePerUnit) || pricePerUnit < 0) {
      return Response.json(
        { error: 'Price per unit must be a valid positive number' }, 
        { status: 400 }
      )
    }
    
    // Prepare service data for database
    const serviceData = {
      service_name: serviceName,
      category: category,
      price_per_unit: parseFloat(pricePerUnit),
      unit_of_measure: unitOfMeasure,
      description: body.description || null,
      active: body.active !== undefined ? body.active : true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
    
    const { data: service, error } = await supabase
      .from('services')
      .insert(serviceData)
      .select()
      .single()
    
    if (error) {
      console.error('Error creating service:', error)
      return Response.json({ error: 'Failed to create service' }, { status: 500 })
    }
    
    return Response.json(service, { status: 201 })
  } catch (error) {
    console.error('Unexpected error:', error)
    return Response.json({ error: 'Internal server error' }, { status: 500 })
  }
}