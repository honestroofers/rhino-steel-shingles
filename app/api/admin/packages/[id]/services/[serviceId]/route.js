// app/api/admin/packages/[id]/services/[serviceId]/route.js
import { createClient } from '@supabase/supabase-js'
import { isAdminAuthenticated, unauthorizedResponse } from '../../../../auth.js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

// DELETE - Remove a service from a package
export async function DELETE(request, { params }) {
  // Check authentication first
  if (!isAdminAuthenticated(request)) {
    return unauthorizedResponse()
  }

  try {
    const { id, serviceId } = await params
    
    // Validate package ID
    if (!id || isNaN(parseInt(id))) {
      return Response.json({ error: 'Invalid package ID' }, { status: 400 })
    }
    
    // Validate service ID
    if (!serviceId || isNaN(parseInt(serviceId))) {
      return Response.json({ error: 'Invalid service ID' }, { status: 400 })
    }
    
    const packageId = parseInt(id)
    const serviceIdInt = parseInt(serviceId)
    
    // Check if the package-service relationship exists
    const { data: existingRelation, error: checkError } = await supabase
      .from('package_services')
      .select(`
        id,
        services (
          id,
          service_name,
          category
        )
      `)
      .eq('package_id', packageId)
      .eq('service_id', serviceIdInt)
      .single()
    
    if (checkError) {
      if (checkError.code === 'PGRST116') {
        return Response.json(
          { error: 'Service is not assigned to this package' }, 
          { status: 404 }
        )
      }
      console.error('Error checking package-service relation:', checkError)
      return Response.json({ error: 'Failed to check service assignment' }, { status: 500 })
    }
    
    // Delete the package-service relationship
    const { error: deleteError } = await supabase
      .from('package_services')
      .delete()
      .eq('package_id', packageId)
      .eq('service_id', serviceIdInt)
    
    if (deleteError) {
      console.error('Error removing service from package:', deleteError)
      return Response.json({ error: 'Failed to remove service from package' }, { status: 500 })
    }
    
    return Response.json({ 
      message: 'Service removed from package successfully',
      removed_service: existingRelation.services
    })
  } catch (error) {
    console.error('Unexpected error:', error)
    return Response.json({ error: 'Internal server error' }, { status: 500 })
  }
}