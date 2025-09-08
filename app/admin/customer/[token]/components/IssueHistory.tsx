// app/admin/customer/[token]/components/IssueHistory.tsx
'use client'
import React from 'react'
import { CheckCircle } from 'lucide-react'
import { Customer } from '../types'

interface IssueHistoryProps {
  customer: Customer
}

export default function IssueHistory({ customer }: IssueHistoryProps) {
  const formatTime = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString() + ' at ' + date.toLocaleTimeString()
  }

  return (
    <div className="mt-6">
      <div className="bg-green-50 border border-green-200 rounded-lg p-6">
        <div className="flex items-start">
          <CheckCircle className="w-6 h-6 text-green-600 mr-3 mt-0.5" />
          <div className="flex-1">
            <h3 className="text-lg font-bold text-green-900 mb-2">
              Measurement Issue Resolved
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div className="text-sm text-green-700">
                <strong>Reported:</strong> {formatTime(customer.measurement_issue_reported_at!)}
              </div>
              <div className="text-sm text-green-700">
                <strong>Resolved:</strong> {formatTime(customer.measurement_issue_resolved_at!)}
              </div>
            </div>
            
            <div className="space-y-4">
              <div className="bg-white p-4 rounded-lg border border-green-200">
                <div className="text-sm font-medium text-gray-700 mb-2">Original Customer Report:</div>
                <div className="text-gray-900 leading-relaxed">
                  "{customer.measurement_issue_description}"
                </div>
              </div>
              
              <div className="bg-white p-4 rounded-lg border border-green-200">
                <div className="text-sm font-medium text-gray-700 mb-2">Admin Response:</div>
                <div className="text-gray-900 leading-relaxed">
                  {customer.measurement_issue_admin_response}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
