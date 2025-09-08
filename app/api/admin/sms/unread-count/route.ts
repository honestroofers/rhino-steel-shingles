import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET() {
  try {
    // Get total unread count across all conversations
    const { data: conversations, error } = await supabase
      .from('sms_conversations')
      .select('unread_count')
      .gt('unread_count', 0); // Only get conversations with unread messages

    if (error) {
      console.error('Error fetching unread count:', error);
      throw error;
    }

    // Sum up all unread counts
    const totalUnread = conversations?.reduce((sum, conv) => sum + (conv.unread_count || 0), 0) || 0;

    return NextResponse.json({ count: totalUnread });
  } catch (error: any) {
    console.error('API Error:', error);
    return NextResponse.json(
      { count: 0, error: error.message },
      { status: 500 }
    );
  }
}