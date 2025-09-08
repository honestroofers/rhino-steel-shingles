// app/api/scheduling/reschedule-consultation/route.js
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import axios from 'axios';
import { format, parseISO, addMinutes } from 'date-fns';
import { fromZonedTime, formatInTimeZone } from 'date-fns-tz';
import { notifyAdminAppointmentRescheduled } from '@/app/utils/admin-notifications';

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
    const { token, bookingId, calBookingUid, newDate, newTime, consultationNotes } = body;

    console.log('Consultation reschedule request:', { token, bookingId, calBookingUid, newDate, newTime });

    // Parse the date and time correctly in Detroit timezone
    const [timeStr, period] = newTime.split(' ');
    const [hours, minutes] = timeStr.split(':').map(Number);
    
    const bookingDateDetroit = parseISO(newDate);
    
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
      input: { newDate, newTime },
      detroitTime: format(bookingDateDetroit, 'yyyy-MM-dd HH:mm:ss'),
      startUTC: startDateUTC.toISOString(),
      calStartTime: calStartTime,
      detroitFormatted: formatInTimeZone(startDateUTC, USER_TIMEZONE, 'yyyy-MM-dd h:mm a zzz')
    });

    // Get quote details
    const { data: quote, error: quoteError } = await supabase
      .from('quotes')
      .select('*')
      .eq('token', token)
      .single();

    if (quoteError || !quote) {
      console.error('Quote not found:', quoteError);
      return NextResponse.json(
        { error: 'Quote not found' },
        { status: 404 }
      );
    }

    // Get the old appointment time for admin notification
    let oldFormattedDate = '';
    let oldFormattedTime = '';
    try {
      const { data: oldBooking } = await supabase
        .from('consultation_bookings')
        .select('scheduled_for')
        .eq('id', bookingId)
        .single();
      
      if (oldBooking?.scheduled_for) {
        oldFormattedDate = formatInTimeZone(new Date(oldBooking.scheduled_for), USER_TIMEZONE, 'MMM d');
        oldFormattedTime = formatInTimeZone(new Date(oldBooking.scheduled_for), USER_TIMEZONE, 'h:mm a');
      }
    } catch (error) {
      console.error('Error fetching old booking time:', error);
    }

    // Check for conflicts before rescheduling
    const conflictCheck = await checkForConflicts(startDateUTC, endDateUTC, bookingId);
    
    if (conflictCheck.hasConflict) {
      return NextResponse.json(
        { 
          error: 'This time slot is no longer available. Please select another time.',
          conflicts: conflictCheck.conflicts 
        },
        { status: 409 }
      );
    }

    // Use Cal.com's reschedule endpoint
    let updatedCalBooking;
    
    if (calBookingUid) {
      console.log('Attempting to reschedule Cal.com consultation:', calBookingUid);
      
      try {
        // Use the proper reschedule endpoint
        const rescheduleData = {
          start: calStartTime, // Using the UTC ISO string
          reschedulingReason: "User requested reschedule",
          rescheduledBy: quote.email // Using the customer's email
        };

        console.log('Rescheduling consultation with data:', JSON.stringify(rescheduleData, null, 2));

        const rescheduleResponse = await axios.post(
          `https://api.cal.com/v2/bookings/${calBookingUid}/reschedule`,
          rescheduleData,
          {
            headers: {
              'Authorization': `Bearer ${process.env.CAL_API_KEY}`,
              'Content-Type': 'application/json',
              'cal-api-version': '2024-08-13'
            }
          }
        );

        updatedCalBooking = rescheduleResponse.data.data;
        console.log('Successfully rescheduled Cal.com consultation:', updatedCalBooking);

      } catch (rescheduleError) {
        console.error('Cal.com consultation reschedule error:');
        console.error('Status:', rescheduleError.response?.status);
        console.error('Response:', JSON.stringify(rescheduleError.response?.data, null, 2));
        
        // If reschedule fails, we should NOT create a duplicate
        return NextResponse.json(
          { 
            error: 'Failed to reschedule consultation. Please try again or contact support.',
            details: rescheduleError.response?.data || rescheduleError.message
          },
          { status: 400 }
        );
      }
    } else {
      // No existing Cal.com booking, create a new one
      console.log('No existing Cal.com consultation booking, creating new one');
      
      const bookingData = {
        username: process.env.CAL_CONSULTATION_USERNAME || process.env.CAL_USERNAME,
        eventTypeSlug: process.env.CAL_CONSULTATION_EVENT_TYPE_SLUG || 'consultation',
        start: calStartTime, // Using the UTC ISO string
        attendee: {
          name: `${quote.first_name} ${quote.last_name}`,
          email: quote.email,
          phoneNumber: quote.phone,
          timeZone: USER_TIMEZONE
        },
        location: "Video Call",
        metadata: {
          quoteToken: token,
          consultationType: "roofing-consultation",
          previousBookingId: bookingId || "",
          consultationNotes: consultationNotes || ""
        }
      };

      try {
        const createResponse = await axios.post(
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

        updatedCalBooking = createResponse.data.data;
        console.log('New Cal.com consultation created:', updatedCalBooking);
      } catch (createError) {
        console.error('Failed to create new consultation:', createError.response?.data || createError.message);
        
        return NextResponse.json(
          { 
            error: 'Failed to create new consultation. Please try again.',
            details: createError.response?.data || createError.message
          },
          { status: 400 }
        );
      }
    }

    // Update the consultation booking record in Supabase
    try {
      const { error: updateError } = await supabase
        .from('consultation_bookings')
        .update({
          cal_booking_uid: updatedCalBooking.uid,
          cal_booking_id: updatedCalBooking.id?.toString() || updatedCalBooking.uid,
          scheduled_for: startDateUTC.toISOString(),
          scheduled_end: endDateUTC.toISOString(),
          status: 'scheduled',
          consultation_notes: consultationNotes || null,
          meeting_url: updatedCalBooking.meetingUrl || null,
          updated_at: new Date().toISOString()
        })
        .eq('id', bookingId);

      if (updateError) {
        console.error('Error updating consultation booking:', updateError);
        throw updateError;
      }

      // Update the quote if needed
      const { error: quoteUpdateError } = await supabase
        .from('quotes')
        .update({
          consultation_scheduled_at: startDateUTC.toISOString(),
          consultation_status: 'scheduled'
        })
        .eq('token', token);

      if (quoteUpdateError) {
        console.error('Error updating quote:', quoteUpdateError);
      }
    } catch (dbError) {
      console.error('Database update error:', dbError);
      // Continue - Cal.com booking was successful
    }

    // Format dates for both SMS and admin notification
    const formattedDate = formatInTimeZone(startDateUTC, USER_TIMEZONE, 'EEEE, MMMM d');
    const formattedTime = formatInTimeZone(startDateUTC, USER_TIMEZONE, 'h:mm a');

    // Find or create SMS conversation
    let conversation_id;
    try {
      // Ensure phone number is in E.164 format
      let formattedPhone = quote.phone;
      if (!formattedPhone.startsWith('+')) {
        // Assume US number if no country code
        formattedPhone = '+1' + formattedPhone.replace(/\D/g, '');
      }
      
      // Check if conversation exists
      const { data: existingConv } = await supabase
        .from('sms_conversations')
        .select('id')
        .eq('phone_number', quote.phone)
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
        const { data: newConv } = await supabase
          .from('sms_conversations')
          .insert({
            phone_number: quote.phone,
            customer_name: `${quote.first_name} ${quote.last_name}`,
            quote_id: quote.id,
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

    // Send SMS notification to customer and save to database
    try {
      // Ensure phone number is in E.164 format
      let formattedPhone = quote.phone;
      if (!formattedPhone.startsWith('+')) {
        // Assume US number if no country code
        formattedPhone = '+1' + formattedPhone.replace(/\D/g, '');
      }
      
      const meetingUrl = updatedCalBooking.meetingUrl || 'Check your email for the meeting link';
      
      const messageBody = `Honest Roofing: Your video consultation has been rescheduled to ${formattedDate} at ${formattedTime}.\n\n` +
                         `Meeting link: ${meetingUrl}\n\n` +
                         `We'll send you a reminder 15 minutes before. Questions? Reply to this text or call us.`;
      
      const twilioMessage = await client.messages.create({
        body: messageBody,
        from: twilioPhone,
        to: formattedPhone
      });

      console.log('SMS notification sent for consultation reschedule');
      
      // Save the SMS to the database
      if (conversation_id) {
        await supabase
          .from('sms_messages')
          .insert({
            conversation_id: conversation_id,
            direction: 'outbound',
            from_phone: twilioPhone,
            to_phone: quote.phone,
            message_body: messageBody,
            status: twilioMessage.status,
            twilio_sid: twilioMessage.sid,
            created_at: new Date().toISOString()
          });
        
        console.log('Consultation reschedule SMS saved to database');
      }
      
    } catch (smsError) {
      console.error('Error sending SMS:', smsError);
      // Don't fail the whole request if SMS fails
    }

    // Notify admin of reschedule
    try {
      await notifyAdminAppointmentRescheduled({
        appointmentType: 'consultation',
        customerName: `${quote.first_name} ${quote.last_name}`,
        oldDate: oldFormattedDate,
        oldTime: oldFormattedTime,
        newDate: formatInTimeZone(startDateUTC, USER_TIMEZONE, 'MMM d'),
        newTime: formattedTime,
        token
      });
      console.log('Admin notified of consultation reschedule');
    } catch (adminError) {
      console.error('Error notifying admin:', adminError);
      // Don't fail the request if admin notification fails
    }

    return NextResponse.json({
      success: true,
      booking: {
        id: updatedCalBooking.uid,
        cal_booking_uid: updatedCalBooking.uid,
        startTime: startDateUTC.toISOString(),
        endTime: endDateUTC.toISOString(),
        formattedDate: formatInTimeZone(startDateUTC, USER_TIMEZONE, 'EEEE, MMMM d, yyyy'),
        formattedTime: formatInTimeZone(startDateUTC, USER_TIMEZONE, 'h:mm a'),
        formattedEndTime: formatInTimeZone(endDateUTC, USER_TIMEZONE, 'h:mm a'),
        timezone: USER_TIMEZONE,
        meetingUrl: updatedCalBooking.meetingUrl
      }
    });

  } catch (error) {
    console.error('Error rescheduling consultation:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to reschedule consultation' },
      { status: 500 }
    );
  }
}

// Helper function to check for conflicts (excluding current booking)
async function checkForConflicts(startUTC, endUTC, currentBookingId) {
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
  
  // Check consultation bookings (excluding current)
  let consultationQuery = supabase
    .from('consultation_bookings')
    .select('id, scheduled_for, scheduled_end')
    .in('status', ['scheduled', 'pending', 'confirmed'])
    .gte('scheduled_end', startWithBuffer.toISOString())
    .lte('scheduled_for', endWithBuffer.toISOString());
  
  // Exclude current booking if rescheduling
  if (currentBookingId) {
    consultationQuery = consultationQuery.neq('id', currentBookingId);
  }
  
  const { data: consultationConflicts } = await consultationQuery;
  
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