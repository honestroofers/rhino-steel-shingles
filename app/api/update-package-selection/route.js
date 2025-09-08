// app/api/update-package-selection/route.js
// Simplified version - just tracks package interest, doesn't finalize selection
export async function POST(request) {
  try {
    const { token, selected_package_id } = await request.json();
    
    if (!token || !selected_package_id) {
      return NextResponse.json(
        { error: 'Token and package ID are required' },
        { status: 400 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Just track the package they're interested in (temporary selection)
    const { data, error } = await supabase
      .from('quotes')
      .update({ 
        interested_package_id: selected_package_id,  // Different field
        package_viewed_at: new Date().toISOString()
      })
      .eq('token', token)
      .select();

    if (error) {
      console.error('Error updating package interest:', error);
      return NextResponse.json(
        { error: 'Failed to update package interest' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}