export const QUOTE_STATUSES = {
  AWAITING_MEASUREMENTS: 'Awaiting Measurements',
  QUOTES_SENT: 'Quotes Sent',
  QUOTES_OPENED: 'Quotes Opened',
  PACKAGE_SELECTED: 'Package Selected',
  INSPECTION_SCHEDULED: 'Inspection Scheduled',
  INSPECTION_COMPLETED: 'Inspection Completed',
  QUOTE_FINALIZED: 'Quote Finalized',
  QUOTE_APPROVED: 'Quote Approved',
  REPLACEMENT_SCHEDULED: 'Replacement Scheduled'
} as const;

export type QuoteStatus = typeof QUOTE_STATUSES[keyof typeof QUOTE_STATUSES];

// Helper function to get status based on quote data
export function getQuoteStatus(quote: any): QuoteStatus {
  if (!quote.measurements_ready) {
    return QUOTE_STATUSES.AWAITING_MEASUREMENTS;
  }
  if (quote.measurements_ready && !quote.quote_opened_at) {
    return QUOTE_STATUSES.QUOTES_SENT;
  }
  if (quote.quote_opened_at && !quote.selected_package_id) {
    return QUOTE_STATUSES.QUOTES_OPENED;
  }
  if (quote.selected_package_id && !quote.inspection_scheduled_at) {
    return QUOTE_STATUSES.PACKAGE_SELECTED;
  }
  if (quote.inspection_scheduled_at && !quote.inspection_completed_at) {
    return QUOTE_STATUSES.INSPECTION_SCHEDULED;
  }
  if (quote.inspection_completed_at && !quote.quote_finalized_at) {
    return QUOTE_STATUSES.INSPECTION_COMPLETED;
  }
  if (quote.quote_finalized_at && !quote.quote_approved_at) {
    return QUOTE_STATUSES.QUOTE_FINALIZED;
  }
  if (quote.quote_approved_at && !quote.installation_scheduled_at) {
    return QUOTE_STATUSES.QUOTE_APPROVED;
  }
  return QUOTE_STATUSES.REPLACEMENT_SCHEDULED;
}