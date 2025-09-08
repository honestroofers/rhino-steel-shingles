// app/api/admin/packages/[id]/available-services/route.js
import { createClient } from '@supabase/supabase-js'
import { isAdminAuthenticated, unauthorizedResponse } from '../../../auth.js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

// GET - Fetch services that can be added to a package (not already assigned)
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
    
    const packageId = parseInt(id)
    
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
    
    // Get all service IDs already assigned to this package
    const { data: assignedServices, error: assignedError } = await supabase
      .from('package_services')
      .select('service_id')
      .eq('package_id', packageId)
    
    if (assignedError) {
      console.error('Error fetching assigned services:', assignedError)
      return Response.json({ error: 'Failed to fetch assigned services' }, { status: 500 })
    }
    
    // Extract the service IDs into an array
    const assignedServiceIds = assignedServices.map(ps => ps.service_id)
    
    // Build query for available services
    let query = supabase
      .from('services')
      .select('*')
      .eq('active', true)
      .order('category', { ascending: true })
      .order('service_name', { ascending: true })
    
    // If there are assigned services, exclude them
    if (assignedServiceIds.length > 0) {
      query = query.not('id', 'in', `(${assignedServiceIds.join(',')})`)
    }
    
    const { data: availableServices, error } = await query
    
    if (error) {
      console.error('Error fetching available services:', error)
      return Response.json({ error: 'Failed to fetch available services' }, { status: 500 })
    }
    
    return Response.json(availableServices || [])
  } catch (error) {
    console.error('Unexpected error:', error)
    return Response.json({ error: 'Internal server error' }, { status: 500 })
  }
}