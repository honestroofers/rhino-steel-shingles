// app/admin/customer/[token]/components/CustomerHeader.tsx
'use client'
import React, { useState } from 'react'
import { 
  Phone, Mail, MapPin, Home, Clock, CheckCircle, Copy, 
  AlertTriangle, DollarSign, MessageSquare, Trash2, Eye, Edit, AlertCircle,
  ClipboardList, Send, CalendarCheck, Package, FileText, Calendar
} from 'lucide-react'
import { CustomerHeaderProps } from '../types'
import { QUOTE_STATUSES, getQuoteStatus } from '@/lib/constants'

export default function CustomerHeader({ customer, onMarkReady, onRefresh }: CustomerHeaderProps) {
  const [copiedToken, setCopiedToken] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploadingReport, setUploadingReport] = useState(false)

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric' 
    })
  }

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      hour: 'numeric',
      minute: '2-digit'
    })
  }

  const copyTokenToClipboard = () => {
    navigator.clipboard.writeText(customer.token)
    setCopiedToken(true)
    setTimeout(() => setCopiedToken(false), 2000)
  }

  const getRoofValue = () => {
    const baseValues = {
      'asphalt shingles': 15000,
      'metal': 25000,
      'tile': 30000,
      'slate': 45000,
      'wood': 20000
    }
    return baseValues[customer.roof_type?.toLowerCase()] || 18000
  }

  const getGutterValue = () => {
    return 3500
  }

  const getTotalValue = () => {
    return getRoofValue() + getGutterValue()
  }

  // Get the current status using the standardized function
  const currentStatus = getQuoteStatus(customer)
  
  // Get display properties for the status
  const getStatusDisplay = () => {
    switch(currentStatus) {
      case QUOTE_STATUSES.AWAITING_MEASUREMENTS:
        return { 
          label: 'Awaiting Measurements', 
          color: 'bg-yellow-100 text-yellow-800 border-yellow-200', 
          icon: ClipboardList 
        }
      case QUOTE_STATUSES.QUOTES_SENT:
        return { 
          label: 'Quotes Sent', 
          color: 'bg-green-100 text-green-800 border-green-200', 
          icon: Send 
        }
      case QUOTE_STATUSES.QUOTES_OPENED:
        return { 
          label: 'Quotes Opened', 
          color: 'bg-blue-100 text-blue-800 border-blue-200', 
          icon: Eye 
        }
      case QUOTE_STATUSES.PACKAGE_SELECTED:
        return { 
          label: 'Package Selected', 
          color: 'bg-purple-100 text-purple-800 border-purple-200', 
          icon: Package 
        }
      case QUOTE_STATUSES.INSPECTION_SCHEDULED:
        return { 
          label: 'Inspection Scheduled', 
          color: 'bg-indigo-100 text-indigo-800 border-indigo-200', 
          icon: CalendarCheck 
        }
      case QUOTE_STATUSES.INSPECTION_COMPLETED:
        return { 
          label: 'Inspection Completed', 
          color: 'bg-teal-100 text-teal-800 border-teal-200', 
          icon: CheckCircle 
        }
      case QUOTE_STATUSES.QUOTE_FINALIZED:
        return { 
          label: 'Quote Finalized', 
          color: 'bg-emerald-100 text-emerald-800 border-emerald-200', 
          icon: FileText 
        }
      case QUOTE_STATUSES.QUOTE_APPROVED:
        return { 
          label: 'Quote Approved', 
          color: 'bg-green-100 text-green-800 border-green-200', 
          icon: CheckCircle 
        }
      case QUOTE_STATUSES.REPLACEMENT_SCHEDULED:
        return { 
          label: 'Replacement Scheduled', 
          color: 'bg-blue-100 text-blue-800 border-blue-200', 
          icon: Calendar 
        }
      default:
        return { 
          label: 'Unknown Status', 
          color: 'bg-gray-100 text-gray-800 border-gray-200', 
          icon: Clock 
        }
    }
  }

  const statusDisplay = getStatusDisplay()
  const StatusIcon = statusDisplay.icon

  const lastOpenedDate = customer.last_opened_at || new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString()
  const lastUpdateDate = customer.updated_at || customer.created_at

  const uploadRoofReport = async () => {
    if (!selectedFile) {
      alert('Please select a PDF file first')
      return
    }

    if (selectedFile.type !== 'application/pdf') {
      alert('Please select a PDF file')
      return
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      alert('File size must be less than 10MB')
      return
    }

    setUploadingReport(true)
    
    try {
      const formData = new FormData()
      formData.append('file', selectedFile)
      formData.append('token', customer.token)
      formData.append('customer_name', `${customer.first_name}_${customer.last_name}`)

      const response = await fetch('/api/admin/upload-roof-report', {
        method: 'POST',
        body: formData
      })
      
      const result = await response.json()
      
      if (response.ok && result.success) {
        alert('Roof report uploaded successfully!')
        setSelectedFile(null)
        const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement
        if (fileInput) fileInput.value = ''
        onRefresh()
      } else {
        alert(`Failed to upload report: ${result.error || 'Unknown error'}`)
      }
    } catch (error) {
      console.error('Error uploading report:', error)
      alert('Error occurred while uploading')
    } finally {
      setUploadingReport(false)
    }
  }

  const deleteRoofReport = async () => {
    if (!customer.roof_report_url) {
      alert('No report to delete')
      return
    }

    if (!confirm('Are you sure you want to delete the current roof report? This action cannot be undone.')) {
      return
    }

    try {
      const response = await fetch(`/api/admin/upload-roof-report?token=${customer.token}`, {
        method: 'DELETE'
      })
      
      const result = await response.json()
      
      if (response.ok && result.success) {
        alert('Roof report deleted successfully!')
        onRefresh()
      } else {
        alert(`Failed to delete report: ${result.error || 'Unknown error'}`)
      }
    } catch (error) {
      console.error('Error deleting report:', error)
      alert('Error occurred while deleting')
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    
    if (!file) {
      setSelectedFile(null)
      return
    }

    if (file.type !== 'application/pdf') {
      alert('Please select a PDF file')
      e.target.value = ''
      setSelectedFile(null)
      return
    }
    
    if (file.size > 10 * 1024 * 1024) {
      alert('File size must be less than 10MB')
      e.target.value = ''
      setSelectedFile(null)
      return
    }
    
    setSelectedFile(file)
  }

  return (
    <div className="bg-white rounded-lg shadow-md border border-gray-200 mb-6">
      {/* Customer Name & Status Bar */}
      <div className="px-6 py-4 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center text-white font-semibold">
              {customer.first_name.charAt(0)}{customer.last_name.charAt(0)}
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">
                {customer.first_name} {customer.last_name}
              </h1>
              <div className="flex items-center space-x-3 mt-1">
                <div className="flex items-center space-x-2">
                  <code className="text-xs font-mono bg-gray-100 px-2 py-1 rounded border">
                    {customer.token}
                  </code>
                  <button
                    onClick={copyTokenToClipboard}
                    className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
                    title="Copy token"
                  >
                    {copiedToken ? (
                      <CheckCircle className="w-3 h-3 text-green-600" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </button>
                </div>
                {customer.has_measurement_issue && (
                  <AlertTriangle className="w-4 h-4 text-red-500" title="Customer reported measurement issue" />
                )}
                {/* Status Badge using standardized statuses */}
                <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-sm font-medium border ${statusDisplay.color}`}>
                  <StatusIcon className="w-4 h-4 mr-1.5" />
                  {statusDisplay.label}
                </span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center space-x-2">
            <button
              className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
              title="Call customer"
            >
              <Phone className="w-5 h-5" />
            </button>
            <button
              className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"
              title="Send message"
            >
              <MessageSquare className="w-5 h-5" />
            </button>
            <button
              className="p-2 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
              title="Edit customer"
            >
              <Edit className="w-5 h-5" />
            </button>
            <button
              className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              title="Delete customer"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Information Grid */}
      <div className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          
          {/* Contact Information */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">Contact</h3>
            <div className="space-y-2">
              <div className="flex items-center space-x-2 text-sm">
                <Phone className="w-4 h-4 text-gray-400" />
                <a href={`tel:${customer.phone}`} className="text-gray-900 hover:text-blue-600">
                  {customer.phone}
                </a>
              </div>
              <div className="flex items-center space-x-2 text-sm">
                <Mail className="w-4 h-4 text-gray-400" />
                <a href={`mailto:${customer.email}`} className="text-gray-900 hover:text-blue-600 truncate">
                  {customer.email}
                </a>
              </div>
              <div className="flex items-start space-x-2 text-sm">
                <MapPin className="w-4 h-4 text-gray-400 mt-0.5" />
                <div className="text-gray-900">
                  <div>{customer.street}</div>
                  <div>{customer.city}, {customer.state} {customer.zip}</div>
                </div>
              </div>
              <div className="flex items-center space-x-2 text-sm">
                <Home className="w-4 h-4 text-gray-400" />
                <span className="text-gray-900 capitalize">
                  {customer.roof_type || 'Not specified'}
                </span>
              </div>
            </div>
          </div>

          {/* Project Value */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">Project Value</h3>
            <div className="space-y-3">
              <div>
                <div className="text-xs text-gray-500 mb-1">Total Value</div>
                <div className="flex items-center space-x-1">
                  <DollarSign className="w-4 h-4 text-green-600" />
                  <span className="text-lg font-semibold text-green-700">
                    {getTotalValue().toLocaleString()}
                  </span>
                </div>
              </div>
              <div className="space-y-2">
                <div>
                  <div className="text-xs text-gray-500 mb-1">Roof Value</div>
                  <div className="text-sm font-medium text-gray-900">
                    ${getRoofValue().toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-500 mb-1">Gutter Value</div>
                  <div className="text-sm font-medium text-gray-900">
                    ${getGutterValue().toLocaleString()}
                  </div>
                </div>
              </div>
              {customer.urgency && (
                <div>
                  <div className="text-xs text-gray-500 mb-1">Timeline</div>
                  <div className="text-sm text-gray-900">{customer.urgency}</div>
                </div>
              )}
            </div>
          </div>

          {/* Timeline */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">Timeline</h3>
            <div className="space-y-3">
              <div>
                <div className="text-xs text-gray-500 mb-1">Created</div>
                <div className="text-sm text-gray-900">{formatDate(customer.created_at)}</div>
              </div>
              <div>
                <div className="text-xs text-gray-500 mb-1">Last Opened</div>
                <div className="text-sm text-gray-900 flex items-center space-x-1">
                  <Eye className="w-3 h-3 text-gray-400" />
                  <span>{formatDateTime(lastOpenedDate)}</span>
                </div>
              </div>
              <div>
                <div className="text-xs text-gray-500 mb-1">Last Update</div>
                <div className="text-sm text-gray-900">{formatDateTime(lastUpdateDate)}</div>
              </div>
              {/* Show status-specific dates */}
              {customer.inspection_scheduled_at && (
                <div>
                  <div className="text-xs text-gray-500 mb-1">Inspection</div>
                  <div className="text-sm text-gray-900">{formatDateTime(customer.inspection_scheduled_at)}</div>
                </div>
              )}
            </div>
          </div>

          {/* Measurements & Actions */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">Measurements</h3>
            <div className="space-y-3">
              {/* Only show Mark Ready button if status is Awaiting Measurements */}
              {currentStatus === QUOTE_STATUSES.AWAITING_MEASUREMENTS && !customer.measurements_ready && (
                <button
                  onClick={onMarkReady}
                  className="w-full flex items-center justify-center px-3 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Mark Ready & Send Quote
                </button>
              )}
              
              {/* Report Status */}
              <div className="space-y-2">
                <div className="text-xs text-gray-500 mb-1">Report Status</div>
                {customer.roof_report_url ? (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                    <div className="flex items-center space-x-2 mb-2">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                      <div>
                        <div className="text-sm font-medium text-green-800">Available</div>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <a 
                        href={customer.roof_report_url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="block text-center text-blue-600 hover:text-blue-700 text-xs font-medium px-3 py-1 border border-blue-300 rounded hover:bg-blue-50 transition-colors"
                      >
                        View Report
                      </a>
                      <button
                        onClick={deleteRoofReport}
                        className="block w-full text-center text-red-600 hover:text-red-700 text-xs font-medium px-3 py-1 border border-red-300 rounded hover:bg-red-50 transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                    <div className="flex items-center space-x-2">
                      <AlertCircle className="w-4 h-4 text-gray-400" />
                      <div className="text-sm text-gray-600">No report</div>
                    </div>
                  </div>
                )}
              </div>

              {/* Upload Section */}
              {!customer.roof_report_url && (
                <div>
                  <div className="text-xs text-gray-500 mb-1">Upload Report</div>
                  {selectedFile ? (
                    <div className="space-y-2">
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-2">
                        <div className="text-xs font-medium text-blue-900 truncate">{selectedFile.name}</div>
                        <div className="text-xs text-blue-600">
                          {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                        </div>
                      </div>
                      <div className="flex space-x-1">
                        <button
                          onClick={uploadRoofReport}
                          disabled={uploadingReport}
                          className="flex-1 bg-green-600 text-white px-3 py-1 rounded text-xs font-medium hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
                        >
                          {uploadingReport ? (
                            <>
                              <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-1"></div>
                              Uploading...
                            </>
                          ) : (
                            'Upload'
                          )}
                        </button>
                        <button
                          onClick={() => {
                            setSelectedFile(null)
                            const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement
                            if (fileInput) fileInput.value = ''
                          }}
                          disabled={uploadingReport}
                          className="px-3 py-1 text-xs text-gray-500 hover:text-gray-700 disabled:opacity-50"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label className="cursor-pointer block">
                      <input
                        type="file"
                        accept=".pdf"
                        onChange={handleFileSelect}
                        className="hidden"
                      />
                      <div className="w-full text-center bg-white border border-gray-300 rounded-lg px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors">
                        Choose PDF
                      </div>
                    </label>
                  )}
                </div>
              )}
            </div>
          </div>

        </div>

        {/* Current Issues */}
        {customer.current_issues && (
          <div className="mt-6 pt-4 border-t border-gray-100">
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-start space-x-3">
                <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5" />
                <div>
                  <div className="text-sm font-medium text-yellow-800 mb-1">Current Issues</div>
                  <div className="text-sm text-yellow-700">{customer.current_issues}</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}