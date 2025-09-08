// app/api/admin/update-measurements/route.js
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export async function POST(request) {
  const { token, measurements } = await request.json();
  
  try {
    // 1. Update measurements in quotes table
    const { error: updateError } = await supabase
      .from('quotes')
      .update({ 
        measurements,
        measurements_ready: true,
        updated_at: new Date().toISOString()
      })
      .eq('token', token);
    
    if (updateError) throw updateError;
    
    // 2. Delete old calculations to ensure fresh data
    await supabase
      .from('quote_calculations')
      .delete()
      .eq('quote_token', token);
    
    // 3. Trigger background recalculation
    // Don't await this - let it run in background
    fetch(`${process.env.NEXT_PUBLIC_URL}/api/precalculate-all-packages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token })
    }).then(response => {
      if (!response.ok) {
        console.error('Background recalculation failed');
      }
    }).catch(error => {
      console.error('Background recalculation error:', error);
    });
    
    return Response.json({ 
      success: true,
      message: 'Measurements saved. Prices updating in background.'
    });
    
  } catch (error) {
    console.error('Update measurements error:', error);
    return Response.json({ 
      success: false, 
      error: error.message 
    }, { status: 500 });
  }
}

// Alternative: If you want to wait for recalculation to complete
export async function POST_WITH_WAIT(request) {
  const { token, measurements } = await request.json();
  const supabase = createRouteHandlerClient({ cookies });
  
  try {
    // 1. Update measurements
    const { error: updateError } = await supabase
      .from('quotes')
      .update({ 
        measurements,
        measurements_ready: true,
        updated_at: new Date().toISOString()
      })
      .eq('token', token);
    
    if (updateError) throw updateError;
    
    // 2. Delete old calculations (clean slate)
    await supabase
      .from('quote_calculations')
      .delete()
      .eq('quote_token', token);
    
    // 3. Wait for recalculation to complete
    const recalcResponse = await fetch(`${process.env.NEXT_PUBLIC_URL}/api/precalculate-all-packages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token })
    });
    
    const recalcResult = await recalcResponse.json();
    
    if (!recalcResult.success) {
      throw new Error('Recalculation failed');
    }
    
    return Response.json({ 
      success: true,
      message: 'Measurements saved and prices updated.',
      calculated: recalcResult.calculated
    });
    
  } catch (error) {
    console.error('Update measurements error:', error);
    return Response.json({ 
      success: false, 
      error: error.message 
    }, { status: 500 });
  }
}