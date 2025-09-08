// app/admin/customer/[token]/components/measurements/MeasurementSection.tsx
'use client'
import React from 'react'
import { Save } from 'lucide-react'
import { MeasurementSectionProps } from '../../types'
import CollapsibleSection from '../shared/CollapsibleSection'
import MeasurementForm from './MeasurementForm'

export default function MeasurementSection({
  customer,
  type,
  measurements,
  onMeasurementsChange,
  onSave,
  saving,
  defaultOpen = false
}: MeasurementSectionProps) {
  const title = type === 'roof' ? 'Roof Measurements' : 'Garage Measurements'
  const buttonText = type === 'roof' ? 'Save Roof Measurements' : 'Save Garage Measurements'

  return (
    <CollapsibleSection title={title} defaultOpen={defaultOpen} className="mb-6">
      <div className="pt-4">
        <div className="flex items-center justify-between mb-6">
          <p className="text-gray-600">
            Enter or update {type} measurements for this customer
          </p>
          <button
            onClick={onSave}
            disabled={saving}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            <Save className="w-4 h-4 mr-2" />
            {saving ? 'Saving...' : buttonText}
          </button>
        </div>
        
        <MeasurementForm
          measurements={measurements}
          onMeasurementsChange={onMeasurementsChange}
          type={type}
        />
      </div>
    </CollapsibleSection>
  )
}
