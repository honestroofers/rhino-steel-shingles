// app/api/scheduling/book-consultation/route.js
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import axios from 'axios';
import { format, parseISO, addMinutes } from 'date-fns';
import { fromZonedTime, formatInTimeZone } from 'date-fns-tz';
import { notifyAdminConsultationBooked } from '@/app/utils/admin-notifications';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const twilioPhone = process.env.TWILIO_PHONE_NUMBER;
const client = require('twilio')(accountSid, authToken);

// Timezone constant
const USER_TIMEZONE = 'America/Detroit';

export async function POST(request) {
  try {
    const body = await request.json();
    const { 
      token, 
      date, 
      time, 
      customerName,
      customerEmail,
      customerPhone,
      address,
      topics,
      specialRequests,
      consultationType
    } = body;

    console.log('Consultation booking request:', { token, date, time, customerName });

    // Parse the date and time correctly
    const [timeStr, period] = time.split(' ');
    const [hours, minutes] = timeStr.split(':').map(Number);
    
    const bookingDateDetroit = parseISO(date);
    
    // Set the hours correctly (convert 12-hour to 24-hour)
    let hour24 = hours;
    if (period === 'PM' && hours !== 12) {
      hour24 = hours + 12;
    } else if (period === 'AM' && hours === 12) {
      hour24 = 0;
    }
    
    bookingDateDetroit.setHours(hour24, minutes, 0, 0);
    
    // Convert Detroit time to UTC for storage and Cal.com
    const startDateUTC = fromZonedTime(bookingDateDetroit, USER_TIMEZONE);
    const endDateUTC = addMinutes(startDateUTC, 60); // 60 minutes for consultations
    
    // Cal.com expects UTC time in ISO format
    const calStartTime = startDateUTC.toISOString();

    console.log('Time conversion:', {
      input: { date, time },
      detroitTime: format(bookingDateDetroit, 'yyyy-MM-dd HH:mm:ss'),
      startUTC: startDateUTC.toISOString(),
      endUTC: endDateUTC.toISOString(),
      calStartTime: calStartTime,
      detroitFormatted: formatInTimeZone(startDateUTC, USER_TIMEZONE, 'yyyy-MM-dd h:mm a zzz')
    });

    // Check for conflicts before booking
    const conflictCheck = await checkForConflicts(startDateUTC, endDateUTC);
    
    if (conflictCheck.hasConflict) {
      return NextResponse.json(
        { 
          error: 'This time slot is no longer available. Please select another time.',
          conflicts: conflictCheck.conflicts 
        },
        { status: 409 }
      );
    }

    // Create booking with Cal.com API v2
    let calBooking;
    let meetingUrl = '';
    
    try {
      // Use username + slug approach like inspection booking
      const bookingData = {
        username: process.env.CAL_USERNAME,
        eventTypeSlug: process.env.CAL_CONSULTATION_EVENT_TYPE_SLUG || 'consultation',
        start: calStartTime, // Using the UTC ISO string
        attendee: {
          name: customerName,
          email: customerEmail,
          phoneNumber: customerPhone,
          timeZone: USER_TIMEZONE // Tell Cal.com the user's timezone for display
        },
        // For video calls, don't specify location - Cal.com will handle it
        metadata: {
          quoteToken: token,
          consultationType: "video-specialist",
          topics: topics || "General roofing consultation",
          specialRequests: specialRequests || "",
          bookingSource: "roof-quote-app"
        }
      };

      console.log('Sending to Cal.com:', JSON.stringify(bookingData, null, 2));

      const calResponse = await axios.post(
        'https://api.cal.com/v2/bookings',
        bookingData,
        {
          headers: {
            'Authorization': `Bearer ${process.env.CAL_API_KEY}`,
            'Content-Type': 'application/json',
            'cal-api-version': '2024-08-13'
          }
        }
      );

      calBooking = calResponse.data.data;
      console.log('Cal.com consultation booking created:', calBooking);
      
      // Extract meeting URL from the response
      meetingUrl = calBooking.meetingUrl || 
                  calBooking.metadata?.videoCallUrl || 
                  calBooking.location ||
                  `https://cal.com/${process.env.CAL_USERNAME}/${calBooking.uid}`;
      
    } catch (calError) {
      console.error('Cal.com API error status:', calError.response?.status);
      console.error('Cal.com API error:', calError.response?.data);
      
      const errorMessage = calError.response?.data?.error?.message || 
                          calError.response?.data?.message || 
                          'Failed to create booking in calendar system';
      
      throw new Error(errorMessage);
    }

    // Save to consultation_bookings table
    try {
      const { data: consultationBooking, error: bookingError } = await supabase
        .from('consultation_bookings')
        .insert({
          quote_token: token,
          cal_booking_id: calBooking.id?.toString() || calBooking.uid,
          cal_booking_uid: calBooking.uid,
          meeting_url: meetingUrl,
          scheduled_for: startDateUTC.toISOString(),
          scheduled_end: endDateUTC.toISOString(),
          status: 'scheduled',
          consultation_notes: specialRequests ? `Topics: ${topics}\nRequests: ${specialRequests}` : topics,
          created_at: new Date().toISOString()
        })
        .select()
        .single();

      if (bookingError) {
        console.error('Error creating consultation booking:', bookingError);
        // Critical error - try to cancel Cal.com booking
        throw new Error(`Database error: ${bookingError.message}`);
      }

      // Update the quote
      const { error: updateError } = await supabase
        .from('quotes')
        .update({
          consultation_scheduled_at: startDateUTC.toISOString(),
          consultation_status: 'scheduled'
        })
        .eq('token', token);

      if (updateError) {
        console.error('Error updating quote:', updateError);
        // Non-critical, continue
      }
    } catch (dbError) {
      console.error('Database error:', dbError);
      
      // CRITICAL: Cancel Cal.com booking if database save fails
      try {
        console.log('Database save failed, cancelling Cal.com booking:', calBooking.uid);
        await axios.patch(
          `https://api.cal.com/v2/bookings/${calBooking.uid}/cancel`,
          { 
            cancellationReason: "System error - could not save booking" 
          },
          {
            headers: {
              'Authorization': `Bearer ${process.env.CAL_API_KEY}`,
              'Content-Type': 'application/json',
              'cal-api-version': '2024-08-13'
            }
          }
        );
        console.log('Successfully cancelled orphaned Cal.com booking');
      } catch (cancelError) {
        console.error('Failed to cancel orphaned Cal.com booking:', cancelError);
      }
      
      return NextResponse.json(
        { 
          error: 'Failed to save booking. The appointment was not scheduled. Please try again.',
          details: dbError.message 
        },
        { status: 500 }
      );
    }

    // Format dates for both SMS and admin notification
    const formattedDate = formatInTimeZone(startDateUTC, USER_TIMEZONE, 'EEEE, MMMM d');
    const formattedTime = formatInTimeZone(startDateUTC, USER_TIMEZONE, 'h:mm a');

    // Find or create SMS conversation
    let conversation_id;
    try {
      // Check if conversation exists
      const { data: existingConv } = await supabase
        .from('sms_conversations')
        .select('id')
        .eq('phone_number', customerPhone)
        .maybeSingle();
      
      if (existingConv) {
        conversation_id = existingConv.id;
        // Update last message time
        await supabase
          .from('sms_conversations')
          .update({
            last_message_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          })
          .eq('id', conversation_id);
      } else {
        // Create new conversation
        // Get quote ID first
        const { data: quote } = await supabase
          .from('quotes')
          .select('id')
          .eq('token', token)
          .single();
        
        const { data: newConv } = await supabase
          .from('sms_conversations')
          .insert({
            phone_number: customerPhone,
            customer_name: customerName,
            quote_id: quote?.id,
            status: 'active',
            last_message_at: new Date().toISOString()
          })
          .select('id')
          .single();
        
        if (newConv) {
          conversation_id = newConv.id;
        }
      }
    } catch (convError) {
      console.error('Error managing conversation:', convError);
    }

    // Send SMS to customer with meeting link and save to database
    try {
      const messageBody = `Honest Roofing: Your video consultation is confirmed for ${formattedDate} at ${formattedTime}.\n\n` +
                         `Meeting link: ${meetingUrl || 'Check your email for the meeting link'}\n\n` +
                         `We'll discuss your roofing project in depth and answer all your questions. ` +
                         `Questions? Reply to this text or call us.`;

      const twilioMessage = await client.messages.create({
        body: messageBody,
        from: twilioPhone,
        to: customerPhone
      });

      console.log('SMS confirmation sent:', twilioMessage.sid);
      
      // Save the SMS to the database
      if (conversation_id) {
        await supabase
          .from('sms_messages')
          .insert({
            conversation_id: conversation_id,
            direction: 'outbound',
            from_phone: twilioPhone,
            to_phone: customerPhone,
            message_body: messageBody,
            status: twilioMessage.status,
            twilio_sid: twilioMessage.sid,
            created_at: new Date().toISOString()
          });
        
        console.log('Consultation confirmation SMS saved to database');
      }
      
    } catch (smsError) {
      console.error('Error sending SMS:', smsError);
      // Don't fail the request for SMS errors
    }

    // Notify admin of consultation booking
    try {
      await notifyAdminConsultationBooked({
        customerName,
        customerPhone,
        customerEmail,
        formattedDate,
        formattedTime,
        token,
        topics: topics || 'General roofing consultation'
      });
      console.log('Admin notified of consultation booking');
    } catch (adminError) {
      console.error('Error notifying admin:', adminError);
      // Don't fail the request if admin notification fails
    }

    // Return response with properly formatted times
    return NextResponse.json({
      success: true,
      booking: {
        id: calBooking.uid,
        cal_booking_uid: calBooking.uid,
        meetingUrl: meetingUrl,
        startTime: startDateUTC.toISOString(),
        endTime: endDateUTC.toISOString(),
        formattedDate: formatInTimeZone(startDateUTC, USER_TIMEZONE, 'EEEE, MMMM d, yyyy'),
        formattedTime: formatInTimeZone(startDateUTC, USER_TIMEZONE, 'h:mm a'),
        formattedEndTime: formatInTimeZone(endDateUTC, USER_TIMEZONE, 'h:mm a'),
        timezone: USER_TIMEZONE,
        confirmationNumber: calBooking.uid
      }
    });

  } catch (error) {
    console.error('Error creating consultation booking:', error);
    
    return NextResponse.json(
      { 
        error: error.message || 'Failed to schedule consultation. Please try again.',
        details: error.response?.data || error.toString()
      },
      { status: 400 }
    );
  }
}

// Helper function to check for conflicts
async function checkForConflicts(startUTC, endUTC) {
  const conflicts = [];
  const bufferTime = 15; // minutes
  
  // Check both tables for conflicts
  const startWithBuffer = addMinutes(startUTC, -bufferTime);
  const endWithBuffer = addMinutes(endUTC, bufferTime);
  
  // Check inspection bookings
  const { data: inspectionConflicts } = await supabase
    .from('inspection_bookings')
    .select('scheduled_for, scheduled_end, customer_name')
    .in('status', ['scheduled', 'pending', 'confirmed'])
    .gte('scheduled_end', startWithBuffer.toISOString())
    .lte('scheduled_for', endWithBuffer.toISOString());
  
  if (inspectionConflicts && inspectionConflicts.length > 0) {
    conflicts.push(...inspectionConflicts.map(c => ({
      ...c,
      type: 'inspection'
    })));
  }
  
  // Check consultation bookings
  const { data: consultationConflicts } = await supabase
    .from('consultation_bookings')
    .select('scheduled_for, scheduled_end')
    .in('status', ['scheduled', 'pending', 'confirmed'])
    .gte('scheduled_end', startWithBuffer.toISOString())
    .lte('scheduled_for', endWithBuffer.toISOString());
  
  if (consultationConflicts && consultationConflicts.length > 0) {
    conflicts.push(...consultationConflicts.map(c => ({
      ...c,
      type: 'consultation'
    })));
  }
  
  return {
    hasConflict: conflicts.length > 0,
    conflicts: conflicts
  };
}