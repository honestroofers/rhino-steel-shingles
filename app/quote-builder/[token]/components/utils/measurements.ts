// app/quote-builder/[token]/components/utils/measurements.ts

import { CustomerData, Measurements } from '../../types';

// Helper function to check if measurements exist and have values
export const hasMeasurements = (customerData: CustomerData | null): boolean => {
  if (!customerData?.measurements) return false;
  
  const measurements = customerData.measurements;
  // Check if any measurement field has a value (not empty string and not '0')
  return Object.values(measurements).some(value => 
    value && value !== '' && value !== '0'
  );
};

// Helper function to get measurement value or return null if not set
export const getMeasurementValue = (
  customerData: CustomerData | null,
  field: keyof Measurements
): string | null => {
  if (!customerData?.measurements || !customerData.measurements[field]) return null;
  const value = customerData.measurements[field];
  if (value === '' || value === '0') return null;
  return value;
};

// Helper function to get combined measurement value (roof + garage if included)
export const getCombinedMeasurementValue = (
  customerData: CustomerData | null,
  field: keyof Measurements
): string | null => {
  let roofValue = 0;
  let garageValue = 0;
  
  // Get roof measurement
  if (customerData?.measurements && customerData.measurements[field]) {
    const val = customerData.measurements[field];
    if (val && val !== '' && val !== '0') {
      roofValue = parseFloat(val) || 0;
    }
  }
  
  // Add garage measurement if garage is included
  if (customerData?.include_garage && customerData?.garage_measurements && customerData.garage_measurements[field]) {
    const val = customerData.garage_measurements[field];
    if (val && val !== '' && val !== '0') {
      garageValue = parseFloat(val) || 0;
    }
  }
  
  const total = roofValue + garageValue;
  return total > 0 ? total.toString() : null;
};

// Measurement info for tooltips
export const measurementInfo = {
  squares: {
    title: "Squares",
    description: "A 'square' is a roofing measurement equal to 100 square feet. This is the standard unit used in the roofing industry to measure roof area and calculate material quantities."
  },
  eaves: {
    title: "Eaves",
    description: "The eaves are the horizontal edges of the roof that overhang the walls. This measurement determines how much drip edge and gutter material is needed."
  },
  rakes: {
    title: "Rakes",
    description: "Rakes are the sloped edges of the roof along the gable ends. This measurement helps calculate the amount of rake trim and edge protection needed."
  },
  ridges: {
    title: "Ridges",
    description: "The ridge is the horizontal peak where two roof slopes meet. This measurement determines how much ridge cap material is needed to seal the top of your roof."
  },
  chimneys: {
    title: "Chimneys",
    description: "Each chimney requires special flashing and sealing materials where it penetrates the roof. This count helps determine additional waterproofing materials needed."
  },
  pipe_boots: {
    title: "Pipe Boots",
    description: "Pipe boots are rubber or metal seals that go around plumbing vents, exhaust pipes, and other roof penetrations to prevent water infiltration."
  },
  valleys: {
    title: "Valleys",
    description: "Valleys are the internal angles where two roof slopes meet. These areas require special flashing and underlayment for proper water drainage."
  },
  hips: {
    title: "Hips",
    description: "Hips are the external angles where two roof slopes meet. These require special hip shingles or metal caps for proper coverage and appearance."
  },
  skylights: {
    title: "Skylights",
    description: "Each skylight requires specialized flashing and installation techniques. This count helps determine additional labor and materials needed."
  }
};
