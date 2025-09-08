// app/quote-review/[token]/components/MeasurementSummary.tsx

import { useState } from 'react';
import { Ruler, Home, Square, ChevronDown, ChevronUp, Layers } from 'lucide-react';
import { Quote } from '../types';

interface MeasurementSummaryProps {
  quote: Quote;
  totalSquares: number;
}

export function MeasurementSummary({ quote, totalSquares }: MeasurementSummaryProps) {
  const { measurements, garage_measurements, include_garage, replace_skylights } = quote;
  const [showDetails, setShowDetails] = useState(false);
  const [detailView, setDetailView] = useState<'combined' | 'house' | 'garage'>('combined');

  // Helper function to safely parse numbers
  const parseNum = (value: any): number => {
    const parsed = parseFloat(value);
    return isNaN(parsed) ? 0 : parsed;
  };

  // Calculate combined measurements if garage is included
  const getCombinedMeasurement = (mainValue: any, garageValue: any): number => {
    const main = parseNum(mainValue);
    const garage = include_garage ? parseNum(garageValue) : 0;
    return main + garage;
  };

  // Calculate totals
  const mainSquares = parseNum(measurements?.total_square);
  const garageSquares = include_garage ? parseNum(garage_measurements?.total_square) : 0;

  // Combined measurements
  const totals = {
    eaves: getCombinedMeasurement(measurements?.eaves, garage_measurements?.eaves),
    rakes: getCombinedMeasurement(measurements?.rakes, garage_measurements?.rakes),
    ridges: getCombinedMeasurement(measurements?.ridges, garage_measurements?.ridges),
    hips: getCombinedMeasurement(measurements?.hips, garage_measurements?.hips),
    valleys: getCombinedMeasurement(measurements?.valleys, garage_measurements?.valleys),
    chimneys: getCombinedMeasurement(measurements?.chimneys, garage_measurements?.chimneys),
    pipeboots: getCombinedMeasurement(measurements?.pipe_boots, garage_measurements?.pipe_boots),
    skylights: getCombinedMeasurement(measurements?.skylights, garage_measurements?.skylights),
  };

  // Get measurements based on selected view
  const getViewMeasurements = () => {
    switch (detailView) {
      case 'house':
        return {
          square: parseNum(measurements?.total_square),
          eaves: parseNum(measurements?.eaves),
          rakes: parseNum(measurements?.rakes),
          ridges: parseNum(measurements?.ridges),
          hips: parseNum(measurements?.hips),
          valleys: parseNum(measurements?.valleys),
          chimneys: parseNum(measurements?.chimneys),
          pipeboots: parseNum(measurements?.pipe_boots),
          skylights: parseNum(measurements?.skylights),
        };
      case 'garage':
        return {
          square: parseNum(garage_measurements?.total_square),
          eaves: parseNum(garage_measurements?.eaves),
          rakes: parseNum(garage_measurements?.rakes),
          ridges: parseNum(garage_measurements?.ridges),
          hips: parseNum(garage_measurements?.hips),
          valleys: parseNum(garage_measurements?.valleys),
          chimneys: parseNum(garage_measurements?.chimneys),
          pipeboots: parseNum(garage_measurements?.pipe_boots),
          skylights: parseNum(garage_measurements?.skylights),
        };
      default:
        return totals;
    }
  };

  const viewMeasurements = getViewMeasurements();

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
        <Ruler className="w-5 h-5 mr-2" />
        Measurement Summary
      </h2>

      {/* Main Summary - Clean and Simple */}
      <div className="bg-blue-50 rounded-lg p-6 mb-4">
        <div className="text-center">
          <div className="text-4xl font-bold text-blue-600 mb-2">{totalSquares.toFixed(1)} squares</div>
          <div className="text-sm text-gray-600 mb-3">{(totalSquares * 100).toFixed(0)} sq ft total coverage</div>
          
          {/* Breakdown */}
          <div className="flex items-center justify-center space-x-6 text-sm">
            <div className="flex items-center">
              <Home className="w-4 h-4 mr-1 text-gray-500" />
              <span className="text-gray-600">House:</span>
              <span className="font-semibold ml-1">{mainSquares} sq</span>
            </div>
            {include_garage && (
              <div className="flex items-center">
                <span className="text-gray-600">Garage:</span>
                <span className="font-semibold ml-1">{garageSquares} sq</span>
              </div>
            )}
            {measurements?.pitch && (
              <div className="flex items-center">
                <span className="text-gray-600">Pitch:</span>
                <span className="font-semibold ml-1">{measurements.pitch}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* User Choices */}
      {(garage_measurements || totals.skylights > 0) && (
        <div className="flex items-center justify-center space-x-6 mb-4 text-sm">
          {garage_measurements && (
            <div className="flex items-center">
              <span className="text-gray-600">Include Garage:</span>
              <span className={`ml-2 font-medium ${include_garage ? 'text-green-600' : 'text-gray-500'}`}>
                {include_garage ? '✓ Yes' : 'No'}
              </span>
            </div>
          )}
          {totals.skylights > 0 && (
            <div className="flex items-center">
              <span className="text-gray-600">Replace Skylights:</span>
              <span className={`ml-2 font-medium ${replace_skylights ? 'text-green-600' : 'text-gray-500'}`}>
                {replace_skylights ? '✓ Yes' : 'No'}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Toggle for Details */}
      <button
        onClick={() => setShowDetails(!showDetails)}
        className="w-full flex items-center justify-between py-3 px-4 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors"
      >
        <span className="text-sm font-medium text-gray-700">
          {showDetails ? 'Hide' : 'View'} Detailed Measurements
        </span>
        {showDetails ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>

      {/* Detailed View */}
      {showDetails && (
        <div className="mt-4 space-y-4">
          {/* View Toggle */}
          {include_garage && (
            <div className="flex space-x-2 p-1 bg-gray-100 rounded-lg">
              <button
                onClick={() => setDetailView('combined')}
                className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-colors ${
                  detailView === 'combined'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Layers className="w-4 h-4 inline mr-1" />
                Combined
              </button>
              <button
                onClick={() => setDetailView('house')}
                className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-colors ${
                  detailView === 'house'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Home className="w-4 h-4 inline mr-1" />
                House Only
              </button>
              <button
                onClick={() => setDetailView('garage')}
                className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-colors ${
                  detailView === 'garage'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Garage Only
              </button>
            </div>
          )}

          {/* Measurements Table */}
          <div className="border rounded-lg overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Measurement
                  </th>
                  <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Value
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {detailView !== 'combined' && (
                  <tr className="bg-gray-50">
                    <td className="px-4 py-2 text-sm font-medium text-gray-900">Total Square</td>
                    <td className="px-4 py-2 text-sm text-right font-semibold">
                      {viewMeasurements.square} squares
                    </td>
                  </tr>
                )}
                <tr>
                  <td className="px-4 py-2 text-sm text-gray-600">Eaves</td>
                  <td className="px-4 py-2 text-sm text-right">{viewMeasurements.eaves} ft</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-sm text-gray-600">Rakes</td>
                  <td className="px-4 py-2 text-sm text-right">{viewMeasurements.rakes} ft</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-sm text-gray-600">Ridges</td>
                  <td className="px-4 py-2 text-sm text-right">{viewMeasurements.ridges} ft</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-sm text-gray-600">Hips</td>
                  <td className="px-4 py-2 text-sm text-right">{viewMeasurements.hips} ft</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-sm text-gray-600">Valleys</td>
                  <td className="px-4 py-2 text-sm text-right">{viewMeasurements.valleys} ft</td>
                </tr>
                <tr className="bg-gray-50">
                  <td className="px-4 py-2 text-sm font-medium text-gray-900">Accessories</td>
                  <td className="px-4 py-2 text-sm text-right"></td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-sm text-gray-600">Chimneys</td>
                  <td className="px-4 py-2 text-sm text-right">{viewMeasurements.chimneys}</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-sm text-gray-600">Pipe Boots</td>
                  <td className="px-4 py-2 text-sm text-right">{viewMeasurements.pipeboots}</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 text-sm text-gray-600">Skylights</td>
                  <td className="px-4 py-2 text-sm text-right">
                    {viewMeasurements.skylights}
                    {replace_skylights && viewMeasurements.skylights > 0 && (
                      <span className="text-xs text-green-600 ml-2">(Replacing)</span>
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}