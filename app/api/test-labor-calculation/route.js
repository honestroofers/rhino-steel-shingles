import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get('token');
  const packageId = searchParams.get('packageId');
  
  try {
    // Call your labor calculation endpoint
    const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/calculate-labor-cost`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, packageId })
    });
    
    const data = await response.json();
    
    return Response.json({
      success: true,
      laborData: data,
      totalLaborCost: data.total_labor_cost
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}