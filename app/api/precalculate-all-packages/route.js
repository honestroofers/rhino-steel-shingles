// app/api/precalculate-all-packages/route.js
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export async function POST(request) {
  const { token } = await request.json();
  
  try {
    // First, get the measurements for this quote to get total_squares
    const { data: quoteData, error: quoteError } = await supabase
      .from('quotes')
      .select('measurements')
      .eq('token', token)
      .single();
    
    if (quoteError) throw quoteError;
    
    // Extract total_squares from measurements
    const totalSquares = quoteData?.measurements?.total_squares || 0;
    
    if (!totalSquares) {
      console.warn('No total_squares found for quote:', token);
    }
    
    // Get all active packages
    const { data: packages, error: packagesError } = await supabase
      .from('packages')
      .select('id')
      .eq('active', true);
    
    if (packagesError) throw packagesError;
    
    // Fetch only the specific services we need
    const { data: dumpsterData, error: dumpsterError } = await supabase
      .from('services')
      .select('price_per_unit')
      .eq('service_name', 'Dump Trailer Rental (20 yard)')
      .single();
    
    const { data: permitData, error: permitError } = await supabase
      .from('services')
      .select('price_per_unit')
      .eq('service_name', 'Permit')
      .single();
    
    const { data: deliveryData, error: deliveryError } = await supabase
      .from('services')
      .select('price_per_unit')
      .eq('service_name', 'Rooftop Material Delivery')
      .single();
    
    // Log what we got from the database
    console.log('Raw service data from DB:', {
      dumpster: dumpsterData,
      permit: permitData,
      delivery: deliveryData,
      errors: { dumpsterError, permitError, deliveryError }
    });
    
    // Get the actual prices or use defaults as fallback
    const dumpsterPrice = Math.round(dumpsterData?.price_per_unit || 500);
    const permitPrice = Math.round(permitData?.price_per_unit || 175);
    const deliveryPrice = Math.round(deliveryData?.price_per_unit || 100);
    
    console.log('Final service prices:', { 
      dumpster: dumpsterPrice, 
      permit: permitPrice, 
      delivery: deliveryPrice 
    });
    
    // Calculate all packages in parallel
    const calculations = await Promise.all(packages.map(async (pkg) => {
      try {
        // Calculate material cost
        const materialResponse = await fetch(`${process.env.NEXT_PUBLIC_SITE_URL}/api/calculate-material-cost`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token, packageId: pkg.id })
        });
        const materialData = await materialResponse.json();
        
        // Calculate labor cost
        const laborResponse = await fetch(`${process.env.NEXT_PUBLIC_SITE_URL}/api/calculate-labor-cost`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token, packageId: pkg.id })
        });
        const laborData = await laborResponse.json();
        
        // Fetch color count for this package
        let colorCount = 0;
        try {
          // Get package products to find the shingle
          const packageProductsRes = await fetch(`${process.env.NEXT_PUBLIC_SITE_URL}/api/packages/${pkg.id}/products`);
          if (packageProductsRes.ok) {
            const packageData = await packageProductsRes.json();
            if (packageData.products) {
              // Find shingle product
              const shingleProduct = packageData.products.find((p) => 
                p.category?.toLowerCase() === 'shingle'
              );
              
              if (shingleProduct && shingleProduct.id) {
                // Fetch variants for the shingle
                const variantsRes = await fetch(`${process.env.NEXT_PUBLIC_SITE_URL}/api/admin/products/${shingleProduct.id}/variants`);
                if (variantsRes.ok) {
                  const variants = await variantsRes.json();
                  colorCount = variants.length || 0;
                }
              }
            }
          }
        } catch (error) {
          console.error(`Error fetching color count for package ${pkg.id}:`, error);
        }
        
        // Extract values from your API responses (matching frontend logic)
        const materialCost = Math.round(parseFloat(materialData.total_material_cost) || 0);
        const materialTax = Math.round(parseFloat(materialData.sales_tax?.amount) || 0);
        const materialWithTax = materialCost + materialTax; // Material includes tax like frontend
        const laborCost = Math.round(parseFloat(laborData.total_labor_cost) || 0);
        const managementFee = Math.round(parseFloat(laborData.management_fee?.total_cost) || 2500);
        
        const totalCost = materialWithTax + laborCost + managementFee + dumpsterPrice + permitPrice + deliveryPrice;
        
        // Calculate price per square foot
        let pricePerSqFt = 0;
        if (totalSquares > 0) {
          pricePerSqFt = totalCost / (totalSquares * 100); // totalSquares * 100 = total sq ft
        }
        
        return {
          quote_token: token,
          package_id: pkg.id,
          material_cost: materialWithTax,  // Store material WITH tax
          material_tax: materialTax,       // Keep tax separate for reference
          labor_cost: laborCost,
          management_fee: managementFee,
          dumpster: dumpsterPrice,
          permit: permitPrice,
          delivery: deliveryPrice,
          total_cost: totalCost,
          price_per_sq_ft: parseFloat(pricePerSqFt.toFixed(2)), // Store price per sq ft
          color_count: colorCount,  // Store the color count
          updated_at: new Date().toISOString()
        };
      } catch (error) {
        console.error(`Error calculating package ${pkg.id}:`, error);
        return null;
      }
    }));
    
    // Filter out any failed calculations
    const validCalculations = calculations.filter(calc => calc !== null);
    
    if (validCalculations.length === 0) {
      throw new Error('No calculations succeeded');
    }
    
    // Upsert all calculations (this will replace existing ones)
    const { error: upsertError } = await supabase
      .from('quote_calculations')
      .upsert(validCalculations, {
        onConflict: 'quote_token,package_id',
        ignoreDuplicates: false
      });
    
    if (upsertError) throw upsertError;
    
    return Response.json({ 
      success: true, 
      calculated: validCalculations.length,
      total: packages.length 
    });
    
  } catch (error) {
    console.error('Precalculation error:', error);
    return Response.json({ 
      success: false, 
      error: error.message 
    }, { status: 500 });
  }
}