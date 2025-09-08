import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function PUT(request: Request) {
  try {
    const { conversationId, status } = await request.json();

    if (!conversationId || !status) {
      return NextResponse.json(
        { error: 'Conversation ID and status required' },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from('sms_conversations')
      .update({ 
        status: status,
        updated_at: new Date().toISOString()
      })
      .eq('id', conversationId)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    console.error('Archive error:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}