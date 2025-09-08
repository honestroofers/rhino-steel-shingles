// app/admin/customer/[token]/page.tsx
'use client'
import React, { useState, useEffect, use } from 'react'
import { ArrowLeft, CheckSquare, FileText, Briefcase, Ruler, History, Calendar, MessageSquare, Save } from 'lucide-react'
import { Customer, Measurements } from './types'
import CustomerHeader from './components/CustomerHeader'
import IssueAlert from './components/IssueAlert'
import TodoList from './components/TodoList'
import IssueHistory from './components/IssueHistory'
import MeasurementForm from './components/measurements/MeasurementForm'
import ResolveModal from './components/modals/ResolveModal'

type TabType = 'todo' | 'notes' | 'job-summary' | 'measurements' | 'history' | 'appointments' | 'communications'

export default function CustomerProfile({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params)
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [loading, setLoading] = useState(true)
  const [showResolveModal, setShowResolveModal] = useState(false)
  const [activeTab, setActiveTab] = useState<TabType>('todo')
  const [measurementSubTab, setMeasurementSubTab] = useState<'roof' | 'garage'>('roof')
  const [jobSummary, setJobSummary] = useState('')
  const [savingJobSummary, setSavingJobSummary] = useState(false)
  const [notes, setNotes] = useState('')
  const [savingNotes, setSavingNotes] = useState(false)
  
  // Default measurements with all fields initialized
  const defaultMeasurements: Measurements = {
    total_square: '',
    roof_area_3_to_7: '',
    roof_area_8_to_9: '',
    roof_area_10_plus: '',
    waste_factor: '',
    eaves: '',
    rakes: '',
    ridges: '',
    hips: '',
    valleys: '',
    step: '',
    wall: '',
    chimneys: '',
    pipe_boots: '',
    new_box_vents: '',
    box_vents_to_eliminate: '',
    skylights: '',
    notes: '',
    attic_baffles: '',
    fascia_boards: '',
    kitchen_vents: '',
    bathroom_vents: '',
    plywood_sheets: '',
    planks_1x6: '',
    edge_vent: ''
  }
  
  // Measurements states
  const [roofMeasurements, setRoofMeasurements] = useState<Measurements>(defaultMeasurements)
  const [garageMeasurements, setGarageMeasurements] = useState<Measurements>(defaultMeasurements)

  const [savingRoof, setSavingRoof] = useState(false)
  const [savingGarage, setSavingGarage] = useState(false)

  useEffect(() => {
    if (token) {
      fetchCustomerData()
    }
  }, [token])

  const fetchCustomerData = async () => {
    try {
      const response = await fetch(`/api/status/${token}`)
      if (response.ok) {
        const data = await response.json()
        setCustomer(data)
        
        // Set job summary if it exists
        if (data.job_summary) {
          setJobSummary(data.job_summary)
        }
        
        if (data.measurements) {
          setRoofMeasurements({
            ...defaultMeasurements,
            ...data.measurements
          })
        }
        if (data.garage_measurements) {
          setGarageMeasurements({
            ...defaultMeasurements,
            ...data.garage_measurements
          })
        }
      }
    } catch (error) {
      console.error('Error fetching customer data:', error)
    } finally {
      setLoading(false)
    }
  }

  const markAsReady = async () => {
    try {
      const response = await fetch('/api/mark-ready', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token })
      })
      
      if (response.ok) {
        alert(`${customer?.first_name}'s quote marked as ready and SMS sent!`)
        fetchCustomerData()
      } else {
        alert('Failed to mark quote as ready')
      }
    } catch (error) {
      console.error('Error marking as ready:', error)
      alert('Error occurred')
    }
  }

  const saveJobSummary = async () => {
    setSavingJobSummary(true)
    try {
      const response = await fetch('/api/admin/save-job-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, job_summary: jobSummary })
      })
      
      if (response.ok) {
        alert('Job summary saved successfully!')
        fetchCustomerData()
      } else {
        alert('Failed to save job summary')
      }
    } catch (error) {
      console.error('Error saving job summary:', error)
      alert('Error occurred while saving')
    } finally {
      setSavingJobSummary(false)
    }
  }

  const saveRoofMeasurements = async () => {
    setSavingRoof(true)
    try {
      const response = await fetch('/api/admin/save-measurements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, measurements: roofMeasurements })
      })
      
      if (response.ok) {
        alert('Roof measurements saved successfully!')
        fetchCustomerData()
      } else {
        alert('Failed to save roof measurements')
      }
    } catch (error) {
      console.error('Error saving measurements:', error)
      alert('Error occurred while saving')
    } finally {
      setSavingRoof(false)
    }
  }

  const saveGarageMeasurements = async () => {
    setSavingGarage(true)
    try {
      const response = await fetch('/api/admin/save-garage-measurements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, garage_measurements: garageMeasurements })
      })
      
      if (response.ok) {
        alert('Garage measurements saved successfully!')
        fetchCustomerData()
      } else {
        alert('Failed to save garage measurements')
      }
    } catch (error) {
      console.error('Error saving garage measurements:', error)
      alert('Error occurred while saving')
    } finally {
      setSavingGarage(false)
    }
  }

  const resolveIssue = async (adminResponse: string) => {
    try {
      const response = await fetch('/api/resolve-measurement-issue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, admin_response: adminResponse })
      })
      
      if (response.ok) {
        alert('Measurement issue resolved with response!')
        setShowResolveModal(false)
        fetchCustomerData()
      } else {
        throw new Error('Failed to resolve issue')
      }
    } catch (error) {
      console.error('Error resolving issue:', error)
      throw error
    }
  }

  const tabs = [
    { id: 'todo' as TabType, label: 'To-Do', icon: CheckSquare },
    { id: 'notes' as TabType, label: 'Notes', icon: FileText },
    { id: 'job-summary' as TabType, label: 'Job Summary', icon: Briefcase },
    { id: 'measurements' as TabType, label: 'Measurements', icon: Ruler },
    { id: 'history' as TabType, label: 'History', icon: History },
    { id: 'appointments' as TabType, label: 'Appointments', icon: Calendar },
    { id: 'communications' as TabType, label: 'Communications', icon: MessageSquare }
  ]

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-md p-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-center text-gray-600">Loading customer profile...</p>
        </div>
      </div>
    )
  }

  if (!customer) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-md p-8 text-center">
          <div className="text-xl font-bold text-gray-900 mb-2">Customer Not Found</div>
          <p className="text-gray-600">The customer profile could not be loaded.</p>
        </div>
      </div>
    )
  }

  const renderTabContent = () => {
    switch (activeTab) {
      case 'todo':
        return <TodoList token={token} />

      case 'notes':
        return (
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Project Notes</h3>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add notes about this customer or project..."
              rows={8}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <div className="mt-4 flex justify-end">
              <button 
                onClick={() => alert('Notes feature coming soon!')}
                disabled={savingNotes}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                {savingNotes ? 'Saving...' : 'Save Notes'}
              </button>
            </div>
          </div>
        )

      case 'job-summary':
        return (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Job Summary</h3>
              <span className="text-sm text-gray-500">
                {jobSummary ? `Last saved: ${new Date().toLocaleDateString()}` : 'Not saved yet'}
              </span>
            </div>
            <textarea
              value={jobSummary}
              onChange={(e) => setJobSummary(e.target.value)}
              placeholder="Enter a comprehensive job summary here. Include details about the roof condition, materials needed, special considerations, access issues, and any other relevant information for the installation crew..."
              rows={20}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
            />
            <div className="mt-4 flex justify-between items-center">
              <span className="text-sm text-gray-500">
                {jobSummary.length} characters
              </span>
              <button 
                onClick={saveJobSummary}
                disabled={savingJobSummary}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                {savingJobSummary ? 'Saving...' : 'Save Job Summary'}
              </button>
            </div>
          </div>
        )

      case 'measurements':
        return (
          <div>
            <div className="border-b border-gray-200 -mx-6 px-6 -mt-6 mb-6">
              <nav className="-mb-px flex space-x-8">
                <button 
                  onClick={() => setMeasurementSubTab('roof')}
                  className={`py-2 px-1 text-sm font-medium border-b-2 ${
                    measurementSubTab === 'roof' 
                      ? 'border-blue-500 text-blue-600' 
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  Roof Measurements
                </button>
                <button 
                  onClick={() => setMeasurementSubTab('garage')}
                  className={`py-2 px-1 text-sm font-medium border-b-2 ${
                    measurementSubTab === 'garage' 
                      ? 'border-blue-500 text-blue-600' 
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  Garage Measurements
                </button>
              </nav>
            </div>
            
            {measurementSubTab === 'roof' ? (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <p className="text-gray-600">
                    Enter or update roof measurements for this customer
                  </p>
                  <button
                    onClick={saveRoofMeasurements}
                    disabled={savingRoof}
                    className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    {savingRoof ? 'Saving...' : 'Save Roof Measurements'}
                  </button>
                </div>
                
                <MeasurementForm
                  measurements={roofMeasurements}
                  onMeasurementsChange={setRoofMeasurements}
                  type="roof"
                />
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <p className="text-gray-600">
                    Enter or update garage measurements for this customer
                  </p>
                  <button
                    onClick={saveGarageMeasurements}
                    disabled={savingGarage}
                    className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                  >
                    <Save className="w-4 h-4 mr-2" />
                    {savingGarage ? 'Saving...' : 'Save Garage Measurements'}
                  </button>
                </div>
                
                <MeasurementForm
                  measurements={garageMeasurements}
                  onMeasurementsChange={setGarageMeasurements}
                  type="garage"
                />
              </div>
            )}
          </div>
        )

      case 'history':
        return (
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Project History</h3>
            <div className="space-y-4">
              <div className="flex items-center space-x-3 text-sm text-gray-600">
                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                <span>Quote submitted - {new Date(customer.created_at).toLocaleDateString()}</span>
              </div>
              {customer.measurements_ready && (
                <div className="flex items-center space-x-3 text-sm text-gray-600">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span>Measurements completed</span>
                </div>
              )}
              {customer.roof_report_url && (
                <div className="flex items-center space-x-3 text-sm text-gray-600">
                  <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                  <span>Report uploaded</span>
                </div>
              )}
            </div>
          </div>
        )

      case 'appointments':
        return (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Appointments</h3>
              <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                Schedule Appointment
              </button>
            </div>
            <div className="text-gray-500 text-center py-8">
              No appointments scheduled yet
            </div>
          </div>
        )

      case 'communications':
        return (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Communication History</h3>
              <div className="flex space-x-2">
                <button className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm">
                  Send SMS
                </button>
                <button className="px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm">
                  Log Call
                </button>
              </div>
            </div>
            <div className="text-gray-500 text-center py-8">
              No communications logged yet
            </div>
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-6xl mx-auto">
        <button 
          onClick={() => window.history.back()}
          className="flex items-center text-blue-600 hover:text-blue-700 mb-4"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Back to Dashboard
        </button>

        <CustomerHeader 
          customer={customer}
          onMarkReady={markAsReady}
          onRefresh={fetchCustomerData}
        />

        {customer.has_measurement_issue && (
          <IssueAlert 
            customer={customer}
            onResolve={() => setShowResolveModal(true)}
          />
        )}

        <div className="bg-white rounded-t-lg shadow-md">
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8 px-6 overflow-x-auto">
              {tabs.map((tab) => {
                const Icon = tab.icon
                const isActive = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors whitespace-nowrap ${
                      isActive
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </button>
                )
              })}
            </nav>
          </div>
        </div>

        <div className="bg-white rounded-b-lg shadow-md p-6">
          {renderTabContent()}
        </div>

        {!customer.has_measurement_issue && customer.measurement_issue_admin_response && (
          <div className="mt-6">
            <IssueHistory customer={customer} />
          </div>
        )}

        <ResolveModal 
          isOpen={showResolveModal}
          customer={customer}
          onClose={() => setShowResolveModal(false)}
          onResolve={resolveIssue}
        />
      </div>
    </div>
  )
}