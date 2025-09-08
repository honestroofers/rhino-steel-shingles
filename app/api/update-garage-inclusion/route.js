import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export async function POST(request) {
  console.log('Garage inclusion API called');
  
  try {
    const body = await request.json();
    console.log('Request body:', body);
    
    const { token, include_garage } = body;

    if (!token) {
      console.log('No token provided');
      return Response.json(
        { error: 'Token is required' },
        { status: 400 }
      );
    }

    console.log('Updating quote:', token, 'include_garage:', include_garage);

    // Update the quote with the user's garage inclusion choice
    const { data, error } = await supabase
      .from('quotes')
      .update({ 
        include_garage,
        garage_choice_made_at: new Date().toISOString()
      })
      .eq('token', token)
      .select();

    if (error) {
      console.error('Supabase error:', error);
      return Response.json(
        { error: 'Failed to update garage inclusion preference', details: error.message },
        { status: 500 }
      );
    }

    console.log('Update successful:', data);

    return Response.json({ 
      success: true, 
      include_garage,
      data,
      message: `Garage ${include_garage ? 'included' : 'excluded'} from quote` 
    });

  } catch (error) {
    console.error('Error in update-garage-inclusion:', error);
    return Response.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}
