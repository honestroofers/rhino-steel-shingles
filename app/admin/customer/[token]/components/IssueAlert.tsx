// app/admin/customer/[token]/components/IssueAlert.tsx
'use client'
import React from 'react'
import { AlertTriangle, CheckCircle } from 'lucide-react'
import { IssueAlertProps } from '../types'

export default function IssueAlert({ customer, onResolve }: IssueAlertProps) {
  const formatTime = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString() + ' at ' + date.toLocaleTimeString()
  }

  return (
    <div className="mb-6">
      <div className="bg-red-50 border border-red-200 rounded-lg p-6">
        <div className="flex items-start justify-between">
          <div className="flex items-start">
            <AlertTriangle className="w-6 h-6 text-red-500 mr-3 mt-0.5" />
            <div>
              <h3 className="text-lg font-bold text-red-900 mb-2">
                Customer Reported Measurement Issue
              </h3>
              <div className="text-sm text-red-700 mb-2">
                <strong>Reported:</strong> {formatTime(customer.measurement_issue_reported_at!)}
              </div>
              <div className="bg-white p-4 rounded-lg border border-red-200">
                <div className="text-sm font-medium text-gray-700 mb-2">Customer's Report:</div>
                <div className="text-gray-900 leading-relaxed">
                  "{customer.measurement_issue_description}"
                </div>
              </div>
            </div>
          </div>
          <button
            onClick={onResolve}
            className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors ml-4"
          >
            <CheckCircle className="w-4 h-4 mr-2" />
            Resolve with Response
          </button>
        </div>
      </div>
    </div>
  )
}
