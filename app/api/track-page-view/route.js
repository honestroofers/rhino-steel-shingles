// app/api/track-page-view/route.js
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export async function POST(request) {
  try {
    const body = await request.json();
    const { token, page_type } = body;

    if (!token) {
      return Response.json({ error: 'Token is required' }, { status: 400 });
    }

    // Update the last_opened_at timestamp for this quote
    const { data, error } = await supabase
      .from('quotes')
      .update({ 
        last_opened_at: new Date().toISOString(),
        // Optionally track what type of page was viewed
        last_viewed_page: page_type || null
      })
      .eq('token', token);

    if (error) {
      console.error('Error updating last_opened_at:', error);
      return Response.json({ error: 'Failed to track page view' }, { status: 500 });
    }

    // Optionally, you could also create a detailed page_views log table
    // to track every single page view with timestamps
    /*
    const { error: logError } = await supabase
      .from('page_views')
      .insert({
        quote_token: token,
        page_type: page_type,
        viewed_at: new Date().toISOString(),
        // Could also track IP, user agent, etc.
      });
    */

    return Response.json({ success: true });
  } catch (error) {
    console.error('Error in track-page-view:', error);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }
}