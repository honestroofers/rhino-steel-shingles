import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') || 'active';

    // First get conversations
    const { data: conversations, error } = await supabase
      .from('sms_conversations')
      .select('*')
      .eq('status', status)
      .order('last_message_at', { ascending: false, nullsFirst: false });

    if (error) {
      console.error('Supabase error:', error);
      throw error;
    }

    // If we have conversations, enrich them with customer data
    if (conversations && conversations.length > 0) {
      // Get unique phone numbers from conversations
      const phoneNumbers = [...new Set(conversations.map(c => c.phone_number))];
      
      // Fetch customer data for these phone numbers
      const { data: customers, error: customerError } = await supabase
        .from('customers')
        .select('phone, first_name, last_name')
        .in('phone', phoneNumbers);

      if (!customerError && customers) {
        // Create a map of phone -> customer name
        const customerMap = new Map();
        customers.forEach(customer => {
          const fullName = `${customer.first_name || ''} ${customer.last_name || ''}`.trim();
          customerMap.set(customer.phone, fullName);
        });

        // Enrich conversations with customer names
        const enrichedConversations = conversations.map(conv => ({
          ...conv,
          customer_name: customerMap.get(conv.phone_number) || conv.customer_name || null
        }));

        return NextResponse.json(enrichedConversations);
      }
    }

    return NextResponse.json(conversations || []);
  } catch (error: any) {
    console.error('API Error:', error);
    return NextResponse.json(
      { error: error.message || 'Unknown error' },
      { status: 500 }
    );
  }
}