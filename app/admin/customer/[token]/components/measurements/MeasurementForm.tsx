// app/admin/customer/[token]/components/measurements/MeasurementForm.tsx
'use client'
import React from 'react'
import { Measurements, MeasurementType } from '../../types'

interface MeasurementFormProps {
  measurements: Measurements
  onMeasurementsChange: (measurements: Measurements) => void
  type: MeasurementType
}

export default function MeasurementForm({ measurements, onMeasurementsChange, type }: MeasurementFormProps) {
  const handleChange = (field: keyof Measurements, value: string) => {
    onMeasurementsChange({
      ...measurements,
      [field]: value
    })
  }

  const structure = type === 'roof' ? 'roof' : 'garage'

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Total Square *
          </label>
          <input
            type="number"
            value={measurements.total_square}
            onChange={(e) => handleChange('total_square', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Enter total square"
          />
          <p className="text-xs text-gray-500 mt-1">How many total square needs to be installed?</p>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Roof Area 3/12 to 7/12
          </label>
          <input
            type="number"
            value={measurements.roof_area_3_to_7}
            onChange={(e) => handleChange('roof_area_3_to_7', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Enter area"
          />
          <p className="text-xs text-gray-500 mt-1">Area of all pitches 3/12 to 7/12</p>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Roof Area 8/12 to 9/12
          </label>
          <input
            type="number"
            value={measurements.roof_area_8_to_9}
            onChange={(e) => handleChange('roof_area_8_to_9', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Enter area"
          />
          <p className="text-xs text-gray-500 mt-1">Area of all pitches 8/12 to 9/12</p>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Roof Area 10/12+
          </label>
          <input
            type="number"
            value={measurements.roof_area_10_plus}
            onChange={(e) => handleChange('roof_area_10_plus', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Enter area"
          />
          <p className="text-xs text-gray-500 mt-1">Area of all pitches over 10/12</p>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Waste Factor (%)
          </label>
          <input
            type="number"
            value={measurements.waste_factor}
            onChange={(e) => handleChange('waste_factor', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="e.g., 12"
          />
          <p className="text-xs text-gray-500 mt-1">What waste percentage will be used? (e.g., 12% = 12)</p>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Extra Layer?
          </label>
          <select
            value={measurements.extra_layer || 'no'}
            onChange={(e) => handleChange('extra_layer', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="no">No</option>
            <option value="yes">Yes</option>
          </select>
          <p className="text-xs text-gray-500 mt-1">Is an extra layer of shingles needed?</p>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Eaves (linear ft)
          </label>
          <input
            type="number"
            value={measurements.eaves}
            onChange={(e) => handleChange('eaves', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Enter linear feet"
          />
          <p className="text-xs text-gray-500 mt-1">How many linear feet of eaves does the {structure} have?</p>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Rakes (linear ft)
          </label>
          <input
            type="number"
            value={measurements.rakes}
            onChange={(e) => handleChange('rakes', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Enter linear feet"
          />
          <p className="text-xs text-gray-500 mt-1">How many linear feet of rakes does the {structure} have?</p>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Ridges (linear ft)
          </label>
          <input
            type="number"
            value={measurements.ridges}
            onChange={(e) => handleChange('ridges', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Enter linear feet"
          />
          <p className="text-xs text-gray-500 mt-1">How many linear feet of ridge does the {structure} have?</p>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Hips (linear ft)
          </label>
          <input
            type="number"
            value={measurements.hips}
            onChange={(e) => handleChange('hips', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Enter linear feet"
          />
          <p className="text-xs text-gray-500 mt-1">How many linear feet of hips does the {structure} have?</p>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Valleys (linear ft)
          </label>
          <input
            type="number"
            value={measurements.valleys}
            onChange={(e) => handleChange('valleys', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Enter linear feet"
          />
          <p className="text-xs text-gray-500 mt-1">How many linear feet of valley does the {structure} have?</p>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Step (linear ft)
          </label>
          <input
            type="number"
            value={measurements.step}
            onChange={(e) => handleChange('step', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Enter linear feet"
          />
          <p className="text-xs text-gray-500 mt-1">How many linear feet of sloped roof connect to a side wall?</p>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Wall (linear ft)
          </label>
          <input
            type="number"
            value={measurements.wall}
            onChange={(e) => handleChange('wall', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Enter linear feet"
          />
          <p className="text-xs text-gray-500 mt-1">Linear feet of wall along roof requiring continuous flashing</p>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Chimneys
          </label>
          <input
            type="number"
            value={measurements.chimneys}
            onChange={(e) => handleChange('chimneys', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Enter count"
          />
          <p className="text-xs text-gray-500 mt-1">Number of masonry chimneys that need flashing</p>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Chimney Saddles
          </label>
          <input
            type="number"
            value={measurements.chimney_saddles}
            onChange={(e) => handleChange('chimney_saddles', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Enter count"
          />
          <p className="text-xs text-gray-500 mt-1">Number of chimney saddles/crickets needed</p>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Pipe Boots
          </label>
          <input
            type="number"
            value={measurements.pipe_boots}
            onChange={(e) => handleChange('pipe_boots', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Enter count"
          />
          <p className="text-xs text-gray-500 mt-1">How many pipe boots are needed?</p>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            New Box Vents
          </label>
          <input
            type="number"
            value={measurements.new_box_vents}
            onChange={(e) => handleChange('new_box_vents', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Enter count"
          />
          <p className="text-xs text-gray-500 mt-1">Number of attic box vents we need to install</p>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Box Vents to Eliminate
          </label>
          <input
            type="number"
            value={measurements.box_vents_to_eliminate}
            onChange={(e) => handleChange('box_vents_to_eliminate', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Enter count"
          />
          <p className="text-xs text-gray-500 mt-1">Number of attic box vents we need to eliminate</p>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Bathroom Vents
          </label>
          <input
            type="number"
            value={measurements.bathroom_vents}
            onChange={(e) => handleChange('bathroom_vents', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Enter count"
          />
          <p className="text-xs text-gray-500 mt-1">Number of bathroom exhaust vents that need attention</p>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Kitchen Vents
          </label>
          <input
            type="number"
            value={measurements.kitchen_vents}
            onChange={(e) => handleChange('kitchen_vents', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Enter count"
          />
          <p className="text-xs text-gray-500 mt-1">Number of kitchen exhaust vents that need attention</p>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Edge Vent?
          </label>
          <select
            value={measurements.edge_vent || 'no'}
            onChange={(e) => handleChange('edge_vent', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="no">No</option>
            <option value="yes">Yes</option>
          </select>
          <p className="text-xs text-gray-500 mt-1">Is edge vent installation needed?</p>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Attic Baffles
          </label>
          <input
            type="number"
            value={measurements.attic_baffles}
            onChange={(e) => handleChange('attic_baffles', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Enter count"
          />
          <p className="text-xs text-gray-500 mt-1">Number of attic baffles needed for ventilation</p>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Skylights
          </label>
          <input
            type="number"
            value={measurements.skylights}
            onChange={(e) => handleChange('skylights', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Enter count"
          />
          <p className="text-xs text-gray-500 mt-1">Number of skylights we need to replace</p>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Plywood Sheets
          </label>
          <input
            type="number"
            value={measurements.plywood_sheets}
            onChange={(e) => handleChange('plywood_sheets', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Enter count"
          />
          <p className="text-xs text-gray-500 mt-1">Number of plywood sheets needed for decking replacement</p>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            1x6 Planks
          </label>
          <input
            type="number"
            value={measurements.planks_1x6}
            onChange={(e) => handleChange('planks_1x6', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Enter count"
          />
          <p className="text-xs text-gray-500 mt-1">Number of 1x6 planks needed for decking replacement</p>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Fascia Boards
          </label>
          <input
            type="number"
            value={measurements.fascia_boards}
            onChange={(e) => handleChange('fascia_boards', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Enter count"
          />
          <p className="text-xs text-gray-500 mt-1">Number of fascia boards needed for replacement</p>
        </div>
      </div>
      
      <div className="mt-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Notes
        </label>
        <textarea
          value={measurements.notes}
          onChange={(e) => handleChange('notes', e.target.value)}
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          placeholder={`Additional notes about the ${structure} condition, access, or special requirements...`}
        />
      </div>
    </>
  )
}