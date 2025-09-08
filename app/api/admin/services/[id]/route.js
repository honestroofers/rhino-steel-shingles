// app/api/admin/services/[id]/route.js
import { createClient } from '@supabase/supabase-js'
import { isAdminAuthenticated, unauthorizedResponse } from '../../auth.js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

// GET - Fetch single service by ID
export async function GET(request, { params }) {
  // Check authentication first
  if (!isAdminAuthenticated(request)) {
    return unauthorizedResponse()
  }

  try {
    const { id } = await params

    // Validate ID
    if (!id || isNaN(parseInt(id))) {
      return Response.json({ error: 'Invalid service ID' }, { status: 400 })
    }

    const { data: service, error } = await supabase
      .from('services')
      .select('*')
      .eq('id', parseInt(id))
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return Response.json({ error: 'Service not found' }, { status: 404 })
      }
      console.error('Error fetching service:', error)
      return Response.json({ error: 'Failed to fetch service' }, { status: 500 })
    }

    return Response.json(service)
  } catch (error) {
    console.error('Unexpected error:', error)
    return Response.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// PUT - Update service by ID
export async function PUT(request, { params }) {
  // Check authentication first
  if (!isAdminAuthenticated(request)) {
    return unauthorizedResponse()
  }

  try {
    const { id } = await params
    const body = await request.json()

    // Validate ID
    if (!id || isNaN(parseInt(id))) {
      return Response.json({ error: 'Invalid service ID' }, { status: 400 })
    }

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

    // Prepare update data
    const updateData = {
      service_name: serviceName,
      category: category,
      price_per_unit: parseFloat(pricePerUnit),
      unit_of_measure: unitOfMeasure,
      description: body.description || null,
      active: body.active !== undefined ? body.active : true,
      updated_at: new Date().toISOString()
    }

    const { data: service, error } = await supabase
      .from('services')
      .update(updateData)
      .eq('id', parseInt(id))
      .select()
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return Response.json({ error: 'Service not found' }, { status: 404 })
      }
      console.error('Error updating service:', error)
      return Response.json({ error: 'Failed to update service' }, { status: 500 })
    }

    return Response.json(service)
  } catch (error) {
    console.error('Unexpected error:', error)
    return Response.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// DELETE - Delete service by ID
export async function DELETE(request, { params }) {
  // Check authentication first
  if (!isAdminAuthenticated(request)) {
    return unauthorizedResponse()
  }

  try {
    const { id } = await params

    // Validate ID
    if (!id || isNaN(parseInt(id))) {
      return Response.json({ error: 'Invalid service ID' }, { status: 400 })
    }

    // Check if service is used in any packages
    const { data: packageServices, error: checkError } = await supabase
      .from('package_services')
      .select('id')
      .eq('service_id', parseInt(id))
      .limit(1)

    if (checkError) {
      console.error('Error checking service usage:', checkError)
      return Response.json({ error: 'Failed to check service usage' }, { status: 500 })
    }

    // If service is used in packages, prevent deletion
    if (packageServices && packageServices.length > 0) {
      return Response.json(
        { 
          error: 'Cannot delete service that is currently assigned to packages. Remove it from packages first.' 
        }, 
        { status: 409 }
      )
    }

    // Delete the service
    const { data: deletedService, error } = await supabase
      .from('services')
      .delete()
      .eq('id', parseInt(id))
      .select()
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return Response.json({ error: 'Service not found' }, { status: 404 })
      }
      console.error('Error deleting service:', error)
      return Response.json({ error: 'Failed to delete service' }, { status: 500 })
    }

    return Response.json({ 
      message: 'Service deleted successfully', 
      service: deletedService 
    })
  } catch (error) {
    console.error('Unexpected error:', error)
    return Response.json({ error: 'Internal server error' }, { status: 500 })
  }
}