// app/quote-builder/[token]/components/utils/calculations.ts

import { CustomerData, Package } from '../../types';

export const calculateTotal = (
  selectedPackage: Package | null,
  customerData: CustomerData | null
): number => {
  if (!selectedPackage || !customerData?.measurements) return 0;
  
  const basePrice = selectedPackage.price;
  const measurements = customerData.measurements;
  let totalSquare = parseFloat(measurements.total_square || '0') || 0;
  
  // Add garage square footage if included
  if (customerData?.include_garage && customerData?.garage_measurements) {
    const garageSquare = parseFloat(customerData.garage_measurements.total_square || '0') || 0;
    totalSquare += garageSquare;
  }
  
  // If no measurements yet, return base price
  if (totalSquare === 0) return basePrice;
  
  return Math.round(basePrice * (totalSquare / 24)); // Assumes base price is for 24 squares
};
