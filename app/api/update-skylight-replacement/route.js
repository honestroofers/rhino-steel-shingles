import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export async function POST(request) {
  try {
    const { token, replace_skylights } = await request.json();

    if (!token) {
      return Response.json(
        { error: 'Token is required' },
        { status: 400 }
      );
    }

    // Update the quote with the user's skylight replacement choice
    const { data, error } = await supabase
      .from('quotes')
      .update({ 
        replace_skylights,
        skylight_choice_made_at: new Date().toISOString()
      })
      .eq('token', token);

    if (error) {
      console.error('Error updating skylight replacement choice:', error);
      return Response.json(
        { error: 'Failed to update skylight replacement preference' },
        { status: 500 }
      );
    }

    return Response.json({ 
      success: true, 
      replace_skylights,
      message: `Skylight replacement ${replace_skylights ? 'included' : 'excluded'} from quote` 
    });

  } catch (error) {
    console.error('Error in update-skylight-replacement:', error);
    return Response.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
