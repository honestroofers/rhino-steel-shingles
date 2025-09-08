// app/quote-builder/[token]/components/measurements/MeasurementDisplay.tsx

import React from 'react';
import { Clock, CheckCircle, ChevronRight, X, Home, Sun } from 'lucide-react';
import { CustomerData } from '../../types';
import MeasurementPill from './MeasurementPill';
import { hasMeasurements, getCombinedMeasurementValue } from '../utils/measurements';

interface MeasurementDisplayProps {
  customerData: CustomerData;
  dismissedResolution: boolean;
  onDismissResolution: () => void;
  onShowAdminResponse: () => void;
  onReportIssue: () => void;
  onShowInfo: (type: string) => void;
  onChangeGarage?: () => void;
  onChangeSkylight?: () => void;
}

export default function MeasurementDisplay({
  customerData,
  dismissedResolution,
  onDismissResolution,
  onShowAdminResponse,
  onReportIssue,
  onShowInfo,
  onChangeGarage,
  onChangeSkylight
}: MeasurementDisplayProps) {
  
  const hasGarageMeasurements = customerData?.garage_measurements && 
    Object.keys(customerData.garage_measurements).length > 0 &&
    Object.values(customerData.garage_measurements).some(value => 
      value && value !== '' && value !== '0'
    );

  const hasSkylights = (
    (customerData?.measurements?.skylights && parseInt(customerData.measurements.skylights) > 0) || 
    (customerData?.garage_measurements?.skylights && parseInt(customerData.garage_measurements.skylights) > 0)
  );
  
  if (!hasMeasurements(customerData)) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
        <div className="flex items-start">
          <Clock className="w-5 h-5 text-yellow-600 mr-3 mt-0.5" />
          <div>
            <h4 className="text-sm font-bold text-yellow-800 mb-1">
              Measurements Pending
            </h4>
            <p className="text-sm text-yellow-700">
              We're still processing your roof measurements. You can explore quote options now, and we'll update pricing once measurements are complete.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-4 mb-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-0">
        <h3 className="text-base font-bold text-gray-900 text-center sm:text-left">Your Roof Measurements</h3>
        <div className="flex flex-col sm:flex-row items-center sm:items-center gap-2 sm:gap-3">
          {customerData.roof_report_url ? (
            <a 
              href={customerData.roof_report_url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-blue-600 hover:text-blue-700 text-sm font-medium flex items-center gap-1 transition-colors"
            >
              View Full Report
              <ChevronRight className="w-3 h-3" />
            </a>
          ) : (
            <span className="text-gray-400 text-sm font-medium flex items-center gap-1">
              View Full Report
              <ChevronRight className="w-3 h-3" />
            </span>
          )}
          {customerData.measurement_issue_admin_response && dismissedResolution && (
            <button 
              onClick={onShowAdminResponse}
              className="text-green-600 hover:text-green-700 text-sm font-medium flex items-center gap-1 transition-colors"
            >
              ✓ View Resolution Details
              <ChevronRight className="w-3 h-3" />
            </button>
          )}
          <div className="text-xs text-gray-500">
            ✓ Aerial technology measurements
          </div>
        </div>
      </div>

      {/* Pending Issue Alert */}
      {customerData.has_measurement_issue && !customerData.measurement_issue_admin_response && (
        <div className="mt-4 mb-2">
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <div className="flex items-start">
              <Clock className="w-5 h-5 text-yellow-600 mr-3 mt-0.5" />
              <div>
                <h4 className="text-sm font-bold text-yellow-800 mb-1">
                  Measurement Review in Progress
                </h4>
                <p className="text-sm text-yellow-700 mb-2">
                  We received your measurement concern and our team is reviewing it. We'll update you shortly with our findings.
                </p>
                <div className="text-xs text-yellow-600">
                  <strong>Your report:</strong> "{customerData.measurement_issue_description}"
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Resolved Issue Alert */}
      {customerData.measurement_issue_admin_response && !dismissedResolution && (
        <div className="mt-4 mb-2">
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-start justify-between">
              <div className="flex items-start flex-1">
                <CheckCircle className="w-5 h-5 text-green-600 mr-3 mt-0.5" />
                <div className="flex-1">
                  <h4 className="text-sm font-bold text-green-800 mb-1">
                    Measurement Issue Resolved
                  </h4>
                  <p className="text-sm text-green-700 mb-2">
                    Our team has reviewed your measurement concern and provided an update.
                  </p>
                  <div className="text-xs text-green-600 mb-2">
                    <strong>Your original report:</strong> "{customerData.measurement_issue_description}"
                  </div>
                  <div className="bg-white p-3 rounded border border-green-200">
                    <div className="text-xs font-medium text-green-800 mb-1">Our Response:</div>
                    <div className="text-sm text-green-900">{customerData.measurement_issue_admin_response}</div>
                  </div>
                  <button 
                    onClick={onShowAdminResponse}
                    className="text-green-600 hover:text-green-700 text-xs font-medium underline mt-2 transition-colors"
                  >
                    View Full Details
                  </button>
                </div>
              </div>
              <div className="flex items-start gap-2 ml-4 flex-shrink-0">
                <button
                  onClick={onDismissResolution}
                  className="text-green-400 hover:text-green-600 transition-colors p-1"
                  title="Dismiss this message"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-3">
        {getCombinedMeasurementValue(customerData, 'total_square') && (
          <MeasurementPill 
            label="Square" 
            value={getCombinedMeasurementValue(customerData, 'total_square')!} 
            measurementType="squares"
            onShowInfo={onShowInfo}
          />
        )}
        {getCombinedMeasurementValue(customerData, 'eaves') && (
          <MeasurementPill 
            label="ft Eave" 
            value={getCombinedMeasurementValue(customerData, 'eaves')!} 
            measurementType="eaves"
            onShowInfo={onShowInfo}
          />
        )}
        {getCombinedMeasurementValue(customerData, 'rakes') && (
          <MeasurementPill 
            label="ft Rake" 
            value={getCombinedMeasurementValue(customerData, 'rakes')!} 
            measurementType="rakes"
            onShowInfo={onShowInfo}
          />
        )}
        {getCombinedMeasurementValue(customerData, 'ridges') && (
          <MeasurementPill 
            label="ft Ridge" 
            value={getCombinedMeasurementValue(customerData, 'ridges')!} 
            measurementType="ridges"
            onShowInfo={onShowInfo}
          />
        )}
        {getCombinedMeasurementValue(customerData, 'chimneys') && (
          <MeasurementPill 
            label="Chimney"
            value={getCombinedMeasurementValue(customerData, 'chimneys')!} 
            measurementType="chimneys"
            onShowInfo={onShowInfo}
          />
        )}
        {getCombinedMeasurementValue(customerData, 'pipe_boots') && (
          <MeasurementPill 
            label={`Pipe Boot${parseInt(getCombinedMeasurementValue(customerData, 'pipe_boots')!) > 1 ? 's' : ''}`}
            value={getCombinedMeasurementValue(customerData, 'pipe_boots')!} 
            measurementType="pipe_boots"
            onShowInfo={onShowInfo}
          />
        )}
        {getCombinedMeasurementValue(customerData, 'valleys') && (
          <MeasurementPill 
            label="ft Valley" 
            value={getCombinedMeasurementValue(customerData, 'valleys')!} 
            measurementType="valleys"
            onShowInfo={onShowInfo}
          />
        )}
        {getCombinedMeasurementValue(customerData, 'hips') && (
          <MeasurementPill 
            label="ft Hip" 
            value={getCombinedMeasurementValue(customerData, 'hips')!} 
            measurementType="hips"
            onShowInfo={onShowInfo}
          />
        )}
        {getCombinedMeasurementValue(customerData, 'skylights') && (
          <MeasurementPill 
            label={`Skylight${parseInt(getCombinedMeasurementValue(customerData, 'skylights')!) > 1 ? 's' : ''}`}
            value={getCombinedMeasurementValue(customerData, 'skylights')!} 
            measurementType="skylights"
            isHighlighted={parseInt(getCombinedMeasurementValue(customerData, 'skylights')!) >= 1}
            onShowInfo={onShowInfo}
          />
        )}
      </div>

      {/* Status indicators row */}
      <div className="mt-4 pt-3 border-t border-gray-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {/* Garage Status */}
          {hasGarageMeasurements && customerData.include_garage !== null && (
            <div className="flex items-center gap-2 text-xs">
              <Home className="w-4 h-4 text-blue-600" />
              <span className="text-gray-600">
                Additional structures: 
                <span className="font-medium ml-1">
                  {customerData.include_garage ? 'Included' : 'Not included'}
                </span>
              </span>
              {onChangeGarage && (
                <button 
                  onClick={onChangeGarage}
                  className="text-blue-600 hover:text-blue-700 font-medium underline"
                >
                  Change
                </button>
              )}
            </div>
          )}

          {/* Skylight Status */}
{hasSkylights && customerData.replace_skylights !== null && (
  <div className="flex items-center gap-2 text-xs">
    <Sun className="w-4 h-4 text-amber-600" />
    <span className="text-gray-600">
      Skylights: 
      <span className="font-medium ml-1">
        {customerData.replace_skylights ? 'Replace' : 'Keep existing'}
      </span>
    </span>
    {onChangeSkylight && (
      <button 
        onClick={onChangeSkylight}
        className="text-amber-600 hover:text-amber-700 font-medium underline"
      >
        Change
      </button>
    )}
  </div>
)}
        </div>

        {/* Report issue link */}
        <div>
          {!customerData.has_measurement_issue && !customerData.measurement_issue_admin_response && (
            <button 
              onClick={onReportIssue}
              className="text-gray-400 hover:text-gray-600 text-xs underline decoration-dotted transition-colors"
            >
              Something not right?
            </button>
          )}
        </div>
      </div>
    </div>
  );
}