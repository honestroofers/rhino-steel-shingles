import { NextResponse } from 'next/server';
import axios from 'axios';

export async function GET() {
  try {
    // Test 1: Get all event types
    const eventTypesResponse = await axios.get(
      'https://api.cal.com/v2/event-types',
      {
        headers: {
          'Authorization': `Bearer ${process.env.CAL_API_KEY}`,
        }
      }
    );

    return NextResponse.json({
      username: process.env.CAL_USERNAME,
      eventTypeSlug: process.env.CAL_EVENT_TYPE_SLUG,
      eventTypes: eventTypesResponse.data
    });
  } catch (error) {
    return NextResponse.json({
      error: error.message,
      details: error.response?.data
    });
  }
}