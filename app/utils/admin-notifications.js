// utils/admin-notifications.js
// Centralized admin notification service

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const twilioPhone = process.env.TWILIO_PHONE_NUMBER;
const client = require('twilio')(accountSid, authToken);

// Add your phone number as an environment variable
const ADMIN_PHONE = process.env.ADMIN_PHONE_NUMBER || '+12485551234'; // Replace with your number

/**
 * Send admin notification for new quote request
 */
export async function notifyAdminQuoteRequest(quoteData) {
  try {
    const message = `🏠 NEW QUOTE REQUEST!\n\n` +
                    `Customer: ${quoteData.firstName} ${quoteData.lastName}\n` +
                    `Phone: ${quoteData.phone}\n` +
                    `Email: ${quoteData.email}\n` +
                    `Address: ${quoteData.street}\n` +
                    `${quoteData.city}, ${quoteData.state} ${quoteData.zip}\n` +
                    `Urgency: ${quoteData.urgency || 'Not specified'}\n` +
                    `${quoteData.currentIssues ? `Issues: ${quoteData.currentIssues}\n` : ''}` +
                    `Token: ${quoteData.token}\n` +
                    `Time: ${new Date().toLocaleString('en-US', { timeZone: 'America/Detroit' })}`;

    await client.messages.create({
      body: message,
      from: twilioPhone,
      to: ADMIN_PHONE
    });

    console.log('Admin notified of new quote request');
  } catch (error) {
    console.error('Error sending admin notification:', error);
    // Don't throw - we don't want admin notifications to break the quote submission
  }
}

/**
 * Send admin notification for new inspection booking
 */
export async function notifyAdminInspectionBooked(bookingData) {
  try {
    const message = `📍 NEW INSPECTION BOOKED!\n\n` +
                    `Customer: ${bookingData.customerName}\n` +
                    `Phone: ${bookingData.customerPhone}\n` +
                    `Date: ${bookingData.formattedDate}\n` +
                    `Time: ${bookingData.formattedTime}\n` +
                    `Address: ${bookingData.address}\n` +
                    `Token: ${bookingData.token}\n` +
                    `${bookingData.specialInstructions ? `Notes: ${bookingData.specialInstructions}` : ''}`;

    await client.messages.create({
      body: message,
      from: twilioPhone,
      to: ADMIN_PHONE
    });

    console.log('Admin notified of inspection booking');
  } catch (error) {
    console.error('Error sending admin notification:', error);
    // Don't throw - we don't want admin notifications to break the booking
  }
}

/**
 * Send admin notification for new consultation booking
 */
export async function notifyAdminConsultationBooked(bookingData) {
  try {
    const message = `🎥 NEW CONSULTATION BOOKED!\n\n` +
                    `Customer: ${bookingData.customerName}\n` +
                    `Phone: ${bookingData.customerPhone}\n` +
                    `Email: ${bookingData.customerEmail}\n` +
                    `Date: ${bookingData.formattedDate}\n` +
                    `Time: ${bookingData.formattedTime}\n` +
                    `Token: ${bookingData.token}\n` +
                    `${bookingData.topics ? `Topics: ${bookingData.topics}` : ''}`;

    await client.messages.create({
      body: message,
      from: twilioPhone,
      to: ADMIN_PHONE
    });

    console.log('Admin notified of consultation booking');
  } catch (error) {
    console.error('Error sending admin notification:', error);
  }
}

/**
 * Send admin notification for rescheduled appointment
 */
export async function notifyAdminAppointmentRescheduled(data) {
  try {
    const message = `📅 APPOINTMENT RESCHEDULED!\n\n` +
                    `Type: ${data.appointmentType}\n` +
                    `Customer: ${data.customerName}\n` +
                    `Old: ${data.oldDate} at ${data.oldTime}\n` +
                    `New: ${data.newDate} at ${data.newTime}\n` +
                    `Token: ${data.token}`;

    await client.messages.create({
      body: message,
      from: twilioPhone,
      to: ADMIN_PHONE
    });

    console.log('Admin notified of reschedule');
  } catch (error) {
    console.error('Error sending admin notification:', error);
  }
}

/**
 * Send admin notification for cancelled appointment
 */
export async function notifyAdminAppointmentCancelled(data) {
  try {
    const message = `❌ APPOINTMENT CANCELLED!\n\n` +
                    `Type: ${data.appointmentType}\n` +
                    `Customer: ${data.customerName}\n` +
                    `Date: ${data.date} at ${data.time}\n` +
                    `Reason: ${data.reason || 'No reason provided'}\n` +
                    `Token: ${data.token}`;

    await client.messages.create({
      body: message,
      from: twilioPhone,
      to: ADMIN_PHONE
    });

    console.log('Admin notified of cancellation');
  } catch (error) {
    console.error('Error sending admin notification:', error);
  }
}

/**
 * Send admin daily summary
 */
export async function sendDailySummary(data) {
  try {
    const message = `📊 DAILY SUMMARY\n\n` +
                    `Today's Inspections: ${data.inspectionsToday}\n` +
                    `Today's Consultations: ${data.consultationsToday}\n` +
                    `Tomorrow's Inspections: ${data.inspectionsTomorrow}\n` +
                    `Tomorrow's Consultations: ${data.consultationsTomorrow}\n` +
                    `Total Pending Quotes: ${data.pendingQuotes}`;

    await client.messages.create({
      body: message,
      from: twilioPhone,
      to: ADMIN_PHONE
    });

    console.log('Daily summary sent to admin');
  } catch (error) {
    console.error('Error sending daily summary:', error);
  }
}

// Export all functions
export default {
  notifyAdminQuoteRequest,
  notifyAdminInspectionBooked,
  notifyAdminConsultationBooked,
  notifyAdminAppointmentRescheduled,
  notifyAdminAppointmentCancelled,
  sendDailySummary
};