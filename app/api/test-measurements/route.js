import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get('token');
  
  try {
    const { data: quote, error } = await supabase
      .from('quotes')
      .select('measurements, garage_measurements, include_garage')
      .eq('token', token)
      .single();
      
    if (error) throw error;
    
    // Show ALL fields in measurements
    console.log('Raw measurements:', JSON.stringify(quote.measurements, null, 2));
    
    return Response.json({
      measurements: quote.measurements,
      garage_measurements: quote.garage_measurements,
      include_garage: quote.include_garage,
      all_measurement_fields: Object.keys(quote.measurements || {})
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}