// app/api/packages/[id]/products/route.js
import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export async function GET(request, { params }) {
  try {
    const { id } = await params;
    
    // Fetch package details
    const { data: packageData, error: packageError } = await supabase
      .from('packages')
      .select('*')
      .eq('id', id)
      .single();
      
    if (packageError) {
      throw packageError;
    }
    
    if (!packageData) {
      return NextResponse.json(
        { error: 'Package not found' },
        { status: 404 }
      );
    }
    
    // Fetch products associated with this package
    const { data: packageProductsData, error: productsError } = await supabase
      .from('package_products')
      .select(`
        id,
        package_id,
        product_id,
        products (
          id,
          name,
          category,
          sku,
          unit_of_measure,
          price_per_unit,
          brand,
          description,
          video_url,
          image_url,
          is_parent,
          parent_product_id,
          color_name,
          is_popular,
          active,
          why_needed
        )
      `)
      .eq('package_id', id);
      
    if (productsError) {
      throw productsError;
    }
    
    // Fetch services associated with this package
    const { data: packageServicesData, error: servicesError } = await supabase
      .from('package_services')
      .select(`
        id,
        package_id,
        service_id,
        services (
          id,
          service_name,
          description,
          price_per_unit,
          unit_of_measure,
          category,
          active
        )
      `)
      .eq('package_id', id);
      
    if (servicesError) {
      throw servicesError;
    }
    
    // Extract the products from the nested structure
    const products = packageProductsData
      .map(item => item.products)
      .filter(Boolean);
    
    // Extract the services from the nested structure
    const services = packageServicesData
      .map(item => item.services)
      .filter(Boolean);
    
    // Combine package data with products and services
    const result = {
      ...packageData,
      products,
      services
    };
    
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error fetching package details:', error);
    return NextResponse.json(
      { error: 'Failed to fetch package details' },
      { status: 500 }
    );
  }
}