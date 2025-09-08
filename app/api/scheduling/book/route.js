// app/api/scheduling/book/route.js
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import axios from 'axios';
import { format, parseISO, addMinutes } from 'date-fns';
import { toZonedTime, fromZonedTime, formatInTimeZone } from 'date-fns-tz';
import { notifyAdminInspectionBooked } from '@/app/utils/admin-notifications';

// Initialize Supabase client
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Twilio setup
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
      specialInstructions,
      address,
      appointmentType = 'inspection' // 'inspection' or 'consultation'
    } = body;

    console.log('Booking request:', { 
      token, 
      date, 
      time, 
      customerName,
      appointmentType 
    });

    // Appointment configuration - both are 60 minutes
    const appointmentConfig = {
      inspection: {
        duration: 60,
        tableName: 'inspection_bookings',
        eventTypeSlug: process.env.CAL_EVENT_TYPE_SLUG,
        smsTemplate: 'pre-installation inspection'
      },
      consultation: {
        duration: 60, // Changed to 60 minutes to match inspection
        tableName: 'consultation_bookings',
        eventTypeSlug: process.env.CAL_CONSULTATION_EVENT_TYPE_SLUG || 'consultation',
        smsTemplate: 'video consultation'
      }
    };

    const config = appointmentConfig[appointmentType] || appointmentConfig.inspection;

    // Parse the date and time in Detroit timezone
    const [timeStr, period] = time.split(' ');
    const [hours, minutes] = timeStr.split(':').map(Number);
    
    // Create a date object for the selected date in Detroit timezone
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
    const endDateUTC = addMinutes(startDateUTC, config.duration);
    
    // IMPORTANT: Cal.com expects UTC time in ISO format
    const calStartTime = startDateUTC.toISOString(); // This ensures UTC format with 'Z' suffix
    
    console.log('Time conversion:', {
      input: { date, time },
      detroitTime: format(bookingDateDetroit, 'yyyy-MM-dd HH:mm:ss'),
      startUTC: startDateUTC.toISOString(),
      endUTC: endDateUTC.toISOString(),
      calStartTime: calStartTime,
      detroitFormatted: formatInTimeZone(startDateUTC, USER_TIMEZONE, 'yyyy-MM-dd h:mm a zzz')
    });

    // Check for conflicts before booking
    const conflictCheck = await checkForConflicts(
      startDateUTC, 
      endDateUTC, 
      appointmentType
    );
    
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
    try {
      // Build booking data - Cal.com expects UTC time
      const bookingData = {
        username: process.env.CAL_USERNAME,
        eventTypeSlug: config.eventTypeSlug,
        start: calStartTime, // Using the UTC ISO string
        attendee: {
          name: customerName,
          email: customerEmail,
          phoneNumber: customerPhone,
          timeZone: USER_TIMEZONE // Tell Cal.com the user's timezone for display purposes
        },
        location: appointmentType === 'consultation' ? 'Video Call' : address,
        metadata: {
          quoteToken: token,
          appointmentType: appointmentType,
          propertyAddress: address,
          bookingSource: "roof-quote-app",
          notes: specialInstructions || `${appointmentType} for roofing project`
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
      console.log('Cal.com booking created:', calBooking);
      
    } catch (calError) {
      console.error('Cal.com API error:', calError.response?.data);
      
      const errorMessage = calError.response?.data?.error?.message || 
                          calError.response?.data?.message || 
                          calError.message ||
                          'Failed to create booking in calendar system';
      
      throw new Error(errorMessage);
    }

    // Save to database - MUST succeed
    let bookingRecord;
    try {
      const bookingData = {
        quote_token: token,
        cal_booking_id: calBooking.id?.toString() || calBooking.uid,
        cal_booking_uid: calBooking.uid,
        scheduled_for: startDateUTC.toISOString(),
        scheduled_end: endDateUTC.toISOString(),
        status: 'scheduled',
        special_instructions: specialInstructions || null,
        location: address,
        customer_name: customerName,
        customer_email: customerEmail,
        customer_phone: customerPhone,
        created_at: new Date().toISOString()
      };

      // Add meeting URL for consultations
      if (appointmentType === 'consultation') {
        bookingData.meeting_url = calBooking.meetingUrl || calBooking.location || '';
        bookingData.consultation_notes = specialInstructions || null;
      }

      console.log(`Saving to ${config.tableName}:`, bookingData);

      const { data: savedBooking, error: bookingError } = await supabase
        .from(config.tableName)
        .insert(bookingData)
        .select()
        .single();

      if (bookingError) {
        console.error(`Error creating ${appointmentType} booking:`, bookingError);
        // Critical error - cancel Cal.com booking
        throw new Error(`Database error: ${bookingError.message}`);
      }

      bookingRecord = savedBooking;
      console.log('Successfully saved to database:', bookingRecord);

      // Update the quote
      const updateData = {};
      if (appointmentType === 'inspection') {
        updateData.inspection_scheduled_at = startDateUTC.toISOString();
        updateData.inspection_status = 'scheduled';
        updateData.inspection_booking_id = calBooking.uid;
      } else {
        updateData.consultation_scheduled_at = startDateUTC.toISOString();
        updateData.consultation_status = 'scheduled';
      }

      const { error: updateError } = await supabase
        .from('quotes')
        .update(updateData)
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

    // Send SMS confirmation to customer and save to database
    try {
      let messageBody;
      if (appointmentType === 'consultation') {
        const meetingUrl = calBooking.meetingUrl || calBooking.location || 'Check your email for the meeting link';
        messageBody = `Honest Roofing: Your video consultation is confirmed for ${formattedDate} at ${formattedTime}.\n\n` +
                     `Meeting link: ${meetingUrl}\n\n` +
                     `We'll discuss your roofing project and answer all your questions. ` +
                     `Questions? Reply to this text or call us.`;
      } else {
        messageBody = `Honest Roofing: Your ${config.smsTemplate} is confirmed for ${formattedDate} at ${formattedTime}. ` +
                     `We'll inspect your roof at ${address.split(',')[0]}. ` +
                     `Our inspector will call or text when on the way. ` +
                     `Questions? Reply to this text or call us.`;
      }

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
        
        console.log('Appointment confirmation SMS saved to database');
      }
      
    } catch (smsError) {
      console.error('Error sending SMS:', smsError);
      // Don't fail the request for SMS errors
    }

    // Notify admin - only for inspections (consultations are handled in book-consultation route)
    if (appointmentType === 'inspection') {
      try {
        await notifyAdminInspectionBooked({
          customerName,
          customerPhone,
          formattedDate,
          formattedTime,
          address,
          token,
          specialInstructions
        });
      } catch (adminError) {
        console.error('Error notifying admin:', adminError);
        // Don't fail the request if admin notification fails
      }
    }

    // Return response with properly formatted times
    return NextResponse.json({
      success: true,
      booking: {
        id: bookingRecord.id,
        cal_booking_uid: calBooking.uid,
        calId: calBooking.id,
        startTime: startDateUTC.toISOString(),
        endTime: endDateUTC.toISOString(),
        // Format times for display in Detroit timezone
        formattedDate: formatInTimeZone(startDateUTC, USER_TIMEZONE, 'EEEE, MMMM d, yyyy'),
        formattedTime: formatInTimeZone(startDateUTC, USER_TIMEZONE, 'h:mm a'),
        formattedEndTime: formatInTimeZone(endDateUTC, USER_TIMEZONE, 'h:mm a'),
        timezone: USER_TIMEZONE,
        confirmationNumber: calBooking.uid,
        appointmentType: appointmentType,
        attendee: {
          name: customerName,
          email: customerEmail,
          phone: customerPhone
        },
        location: appointmentType === 'consultation' ? 
          (calBooking.meetingUrl || 'Video Call') : address,
        meetingUrl: appointmentType === 'consultation' ? calBooking.meetingUrl : null
      }
    });

  } catch (error) {
    console.error('Error creating booking:', error);
    
    return NextResponse.json(
      { 
        error: error.message || 'Failed to schedule appointment. Please try again.',
        details: error.response?.data || error.toString()
      },
      { status: 400 }
    );
  }
}

// Helper function to check for conflicts
async function checkForConflicts(startUTC, endUTC, appointmentType) {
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