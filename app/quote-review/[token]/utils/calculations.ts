// app/quote-review/[token]/utils/calculations.ts

import { Quote } from '../types';

export function calculateTotalSquares(quote: Quote): number {
  let totalSquares = 0;
  
  // Add main roof squares
  if (quote.measurements?.total_square) {
    totalSquares += parseFloat(quote.measurements.total_square) || 0;
  }
  
  // Add garage squares if included
  if (quote.include_garage && quote.garage_measurements?.total_square) {
    totalSquares += parseFloat(quote.garage_measurements.total_square) || 0;
  }
  
  return totalSquares;
}

export function calculateLinearFootage(quote: Quote): {
  eaves: number;
  rakes: number;
  ridges: number;
  valleys: number;
  hips: number;
} {
  const measurements = quote.measurements || {};
  const garageMeasurements = quote.garage_measurements || {};
  
  let totals = {
    eaves: parseFloat(measurements.eaves) || 0,
    rakes: parseFloat(measurements.rakes) || 0,
    ridges: parseFloat(measurements.ridges) || 0,
    valleys: parseFloat(measurements.valleys) || 0,
    hips: parseFloat(measurements.hips) || 0,
  };
  
  // Add garage measurements if included
  if (quote.include_garage) {
    totals.eaves += parseFloat(garageMeasurements.eaves) || 0;
    totals.rakes += parseFloat(garageMeasurements.rakes) || 0;
    totals.ridges += parseFloat(garageMeasurements.ridges) || 0;
    totals.valleys += parseFloat(garageMeasurements.valleys) || 0;
    totals.hips += parseFloat(garageMeasurements.hips) || 0;
  }
  
  return totals;
}

export function calculateAccessoryCount(quote: Quote): {
  chimneys: number;
  pipeboots: number;
  skylights: number;
  boxvents: number;
} {
  const measurements = quote.measurements || {};
  const garageMeasurements = quote.garage_measurements || {};
  
  let totals = {
    chimneys: parseInt(measurements.chimneys) || 0,
    pipeboots: parseInt(measurements.pipe_boots) || 0,
    skylights: parseInt(measurements.skylights) || 0,
    boxvents: parseInt(measurements.box_vents) || 0,
  };
  
  // Add garage accessories if included
  if (quote.include_garage) {
    totals.chimneys += parseInt(garageMeasurements.chimneys) || 0;
    totals.pipeboots += parseInt(garageMeasurements.pipe_boots) || 0;
    totals.skylights += parseInt(garageMeasurements.skylights) || 0;
    totals.boxvents += parseInt(garageMeasurements.box_vents) || 0;
  }
  
  return totals;
}

export function formatPhoneNumber(phone: string): string {
  // Remove all non-numeric characters
  const cleaned = phone.replace(/\D/g, '');
  
  // Format as (XXX) XXX-XXXX
  if (cleaned.length === 10) {
    return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
  }
  
  // Format as +X (XXX) XXX-XXXX for 11 digits
  if (cleaned.length === 11) {
    return `+${cleaned[0]} (${cleaned.slice(1, 4)}) ${cleaned.slice(4, 7)}-${cleaned.slice(7)}`;
  }
  
  // Return original if not standard length
  return phone;
}

export function calculateEstimatedTimeline(totalSquares: number): string {
  // Rough estimation based on square footage
  const days = Math.ceil(totalSquares / 15); // Assume 15 squares per day
  
  if (days <= 1) return '1 day';
  if (days <= 3) return '2-3 days';
  if (days <= 5) return '3-5 days';
  if (days <= 7) return '5-7 days';
  return '7-10 days';
}