import { NextResponse } from 'next/server';
import axios from 'axios';

export async function GET() {
  try {
    // Get event types first
    const eventTypeResponse = await axios.get(
      `https://api.cal.com/v2/event-types?username=${process.env.CAL_USERNAME}`,
      {
        headers: {
          'Authorization': `Bearer ${process.env.CAL_API_KEY}`,
        }
      }
    );

    const eventType = eventTypeResponse.data.data?.eventTypeGroups?.[0]?.eventTypes?.find(
      et => et.slug === process.env.CAL_EVENT_TYPE_SLUG
    );

    // Get available slots for tomorrow
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 2);
    const dateStr = tomorrow.toISOString().split('T')[0];

    return NextResponse.json({
      eventTypeFound: !!eventType,
      eventTypeId: eventType?.id,
      eventTypeSlug: eventType?.slug,
      requiresConfirmation: eventType?.requiresConfirmation,
      isPublic: !eventType?.hidden,
      testDate: dateStr,
      username: process.env.CAL_USERNAME
    });
  } catch (error) {
    return NextResponse.json({
      error: error.message,
      details: error.response?.data
    });
  }
}