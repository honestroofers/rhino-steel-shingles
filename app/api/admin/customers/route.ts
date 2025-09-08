// /api/admin/customers/route.ts
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  try {
    const supabase = createRouteHandlerClient({ cookies })
    
    // Fetch all customers with their quote counts
    const { data: customers, error } = await supabase
      .from('customers')
      .select('*')
      .order('created_at', { ascending: false })
    
    if (error) {
      console.error('Error fetching customers:', error)
      return NextResponse.json({ error: 'Failed to fetch customers' }, { status: 500 })
    }
    
    return NextResponse.json(customers)
  } catch (error) {
    console.error('Error in customers API:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(request: Request) {
  try {
    const supabase = createRouteHandlerClient({ cookies })
    const body = await request.json()
    const { id, ...updateData } = body
    
    if (!id) {
      return NextResponse.json({ error: 'Customer ID required' }, { status: 400 })
    }
    
    // Update customer
    const { data, error } = await supabase
      .from('customers')
      .update({
        ...updateData,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single()
    
    if (error) {
      console.error('Error updating customer:', error)
      return NextResponse.json({ error: 'Failed to update customer' }, { status: 500 })
    }
    
    return NextResponse.json(data)
  } catch (error) {
    console.error('Error in update customer API:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// API endpoint to get customer by ID with all their quotes
export async function POST(request: Request) {
  try {
    const supabase = createRouteHandlerClient({ cookies })
    const { customerId } = await request.json()
    
    if (!customerId) {
      return NextResponse.json({ error: 'Customer ID required' }, { status: 400 })
    }
    
    // Fetch customer with their quotes
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('*')
      .eq('id', customerId)
      .single()
    
    if (customerError) {
      console.error('Error fetching customer:', customerError)
      return NextResponse.json({ error: 'Customer not found' }, { status: 404 })
    }
    
    // Fetch all quotes for this customer
    const { data: quotes, error: quotesError } = await supabase
      .from('quotes')
      .select('*')
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false })
    
    if (quotesError) {
      console.error('Error fetching quotes:', quotesError)
    }
    
    return NextResponse.json({
      ...customer,
      quotes: quotes || []
    })
  } catch (error) {
    console.error('Error in customer detail API:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}