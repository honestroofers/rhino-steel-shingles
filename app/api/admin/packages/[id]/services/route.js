// app/api/admin/packages/[id]/services/route.js
import { createClient } from '@supabase/supabase-js'
import { isAdminAuthenticated, unauthorizedResponse } from '../../../auth.js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

// GET - Fetch all services for a specific package
export async function GET(request, { params }) {
  // Check authentication first
  if (!isAdminAuthenticated(request)) {
    return unauthorizedResponse()
  }

  try {
    const { id } = await params

    // Validate package ID
    if (!id || isNaN(parseInt(id))) {
      return Response.json({ error: 'Invalid package ID' }, { status: 400 })
    }

    // Fetch package services with service details
    const { data: packageServices, error } = await supabase
      .from('package_services')
      .select(`
        id,
        service_id,
        created_at,
        services (
          id,
          service_name,
          category,
          price_per_unit,
          unit_of_measure,
          description,
          active
        )
      `)
      .eq('package_id', parseInt(id))
      .order('created_at', { ascending: true })

    if (error) {
      console.error('Error fetching package services:', error)
      return Response.json({ error: 'Failed to fetch package services' }, { status: 500 })
    }

    return Response.json(packageServices || [])
  } catch (error) {
    console.error('Unexpected error:', error)
    return Response.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST - Add a service to a package
export async function POST(request, { params }) {
  // Check authentication first
  if (!isAdminAuthenticated(request)) {
    return unauthorizedResponse()
  }

  try {
    const { id } = await params
    const body = await request.json()

    // Validate package ID
    if (!id || isNaN(parseInt(id))) {
      return Response.json({ error: 'Invalid package ID' }, { status: 400 })
    }

    // Validate service ID
    const { service_id } = body
    if (!service_id || isNaN(parseInt(service_id))) {
      return Response.json({ error: 'Invalid service ID' }, { status: 400 })
    }

    const packageId = parseInt(id)
    const serviceId = parseInt(service_id)

    // Check if package exists
    const { data: packageExists, error: packageError } = await supabase
      .from('packages')
      .select('id')
      .eq('id', packageId)
      .single()

    if (packageError) {
      if (packageError.code === 'PGRST116') {
        return Response.json({ error: 'Package not found' }, { status: 404 })
      }
      console.error('Error checking package:', packageError)
      return Response.json({ error: 'Failed to verify package' }, { status: 500 })
    }

    // Check if service exists
    const { data: serviceExists, error: serviceError } = await supabase
      .from('services')
      .select('id')
      .eq('id', serviceId)
      .single()

    if (serviceError) {
      if (serviceError.code === 'PGRST116') {
        return Response.json({ error: 'Service not found' }, { status: 404 })
      }
      console.error('Error checking service:', serviceError)
      return Response.json({ error: 'Failed to verify service' }, { status: 500 })
    }

    // Check if service is already assigned to this package
    const { data: existingRelation, error: relationError } = await supabase
      .from('package_services')
      .select('id')
      .eq('package_id', packageId)
      .eq('service_id', serviceId)
      .maybeSingle()

    if (relationError) {
      console.error('Error checking existing relation:', relationError)
      return Response.json({ error: 'Failed to check existing relation' }, { status: 500 })
    }

    if (existingRelation) {
      return Response.json(
        { error: 'Service is already assigned to this package' }, 
        { status: 409 }
      )
    }

    // Create the package-service relationship
    const { data: packageService, error: insertError } = await supabase
      .from('package_services')
      .insert({
        package_id: packageId,
        service_id: serviceId,
        created_at: new Date().toISOString()
      })
      .select(`
        id,
        service_id,
        created_at,
        services (
          id,
          service_name,
          category,
          price_per_unit,
          unit_of_measure,
          description,
          active
        )
      `)
      .single()

    if (insertError) {
      console.error('Error creating package-service relation:', insertError)
      return Response.json({ error: 'Failed to add service to package' }, { status: 500 })
    }

    return Response.json(packageService, { status: 201 })
  } catch (error) {
    console.error('Unexpected error:', error)
    return Response.json({ error: 'Internal server error' }, { status: 500 })
  }
}