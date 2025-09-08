// app/api/get-package-calculations/route.js
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export async function POST(request) {
  const { token } = await request.json();
  
  try {
    // Fetch all calculations for this quote
    const { data: calculations, error: calcError } = await supabase
      .from('quote_calculations')
      .select('*')
      .eq('quote_token', token);
    
    if (calcError) throw calcError;
    
    // Fetch the quote measurements to get total_square
    const { data: quote, error: quoteError } = await supabase
      .from('quotes')
      .select('measurements')
      .eq('token', token)
      .single();
    
    if (quoteError) {
      console.error('Error fetching quote measurements:', quoteError);
    }
    
    // Extract total_square from measurements JSON
    const totalSquares = quote?.measurements?.total_square || 0;
    
    console.log('Total squares from quotes table:', totalSquares);
    
    // If no calculations exist, return empty object with flag
    if (!calculations || calculations.length === 0) {
      return Response.json({ 
        success: true,
        calculations: {},
        totalSquares: totalSquares, // Include total squares
        needsCalculation: true
      });
    }
    
    // Convert to a map for easy lookup by package_id
    const calculationMap = {};
    calculations.forEach(calc => {
      calculationMap[calc.package_id] = {
        material_cost: parseFloat(calc.material_cost) || 0,
        material_tax: parseFloat(calc.material_tax) || 0,
        labor_cost: parseFloat(calc.labor_cost) || 0,
        management_fee: parseFloat(calc.management_fee) || 0,
        dumpster: parseFloat(calc.dumpster) || 695,
        permit: parseFloat(calc.permit) || 350,
        delivery: parseFloat(calc.delivery) || 100,
        total_cost: parseFloat(calc.total_cost) || 0,
        color_count: calc.color_count || 0,
        updated_at: calc.updated_at
      };
    });
    
    return Response.json({ 
      success: true,
      calculations: calculationMap,
      totalSquares: totalSquares, // Include at top level
      needsCalculation: false
    });
    
  } catch (error) {
    console.error('Get calculations error:', error);
    
    // On error, return empty but indicate fallback needed
    return Response.json({ 
      success: false,
      calculations: {},
      totalSquares: 0,
      needsCalculation: true,
      error: error.message
    });
  }
}

// Optional: Get single package calculation
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get('token');
  const packageId = searchParams.get('packageId');
  
  if (!token || !packageId) {
    return Response.json({ 
      success: false, 
      error: 'Missing token or packageId' 
    }, { status: 400 });
  }
  
  try {
    const { data: calculation, error: calcError } = await supabase
      .from('quote_calculations')
      .select('*')
      .eq('quote_token', token)
      .eq('package_id', packageId)
      .single();
    
    if (calcError) throw calcError;
    
    // Also fetch the total_square from quotes table
    const { data: quote, error: quoteError } = await supabase
      .from('quotes')
      .select('measurements')
      .eq('token', token)
      .single();
    
    if (quoteError) {
      console.error('Error fetching quote measurements:', quoteError);
    }
    
    const totalSquares = quote?.measurements?.total_square || 0;
    
    return Response.json({ 
      success: true,
      calculation: calculation || null,
      totalSquares: totalSquares
    });
    
  } catch (error) {
    console.error('Get single calculation error:', error);
    return Response.json({ 
      success: false,
      calculation: null,
      totalSquares: 0,
      error: error.message
    });
  }
}