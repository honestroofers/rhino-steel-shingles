import { createClient } from '@supabase/supabase-js';
import { NextRequest } from 'next/server';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get('token');

  if (!token) {
    return Response.json({ error: 'Token is required' }, { status: 400 });
  }

  try {
    const { data, error } = await supabase
      .from('todos')
      .select('*')
      .eq('token', token)
      .order('created_at', { ascending: false });

    if (error) throw error;

    return Response.json(data);
  } catch (error) {
    console.error('Error fetching todos:', error);
    return Response.json({ error: 'Failed to fetch todos' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { token, task } = await request.json();

    if (!token || !task) {
      return Response.json({ error: 'Token and task are required' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('todos')
      .insert({ token, task })
      .select()
      .single();

    if (error) throw error;

    return Response.json(data);
  } catch (error) {
    console.error('Error creating todo:', error);
    return Response.json({ error: 'Failed to create todo' }, { status: 500 });
  }
}