// app/admin/customer/[token]/components/modals/ResolveModal.tsx
'use client'
import React, { useState } from 'react'
import { X } from 'lucide-react'
import { ResolveModalProps } from '../../types'

export default function ResolveModal({ isOpen, customer, onClose, onResolve }: ResolveModalProps) {
  const [resolveResponse, setResolveResponse] = useState('')
  const [resolvingIssue, setResolvingIssue] = useState(false)

  if (!isOpen || !customer) return null

  const handleResolve = async () => {
    if (!resolveResponse.trim()) return
    
    setResolvingIssue(true)
    try {
      await onResolve(resolveResponse)
      setResolveResponse('')
    } catch (error) {
      alert('❌ Failed to resolve issue')
    } finally {
      setResolvingIssue(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-900">Resolve Measurement Issue</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="mb-4">
          <div className="text-sm text-gray-600 mb-2">
            <strong>Customer:</strong> {customer.first_name} {customer.last_name}
          </div>
          <div className="text-sm text-gray-600 mb-3">
            <strong>Customer reported:</strong> "{customer.measurement_issue_description}"
          </div>
        </div>
        
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Your response to the customer:
          </label>
          <textarea
            value={resolveResponse}
            onChange={(e) => setResolveResponse(e.target.value)}
            placeholder="Explain what was corrected or clarified about the measurements..."
            className="w-full h-32 p-3 border border-gray-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            required
            autoFocus
          />
          <p className="text-xs text-gray-500 mt-1">
            This response will be visible to the customer in their quote builder.
          </p>
        </div>
        
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleResolve}
            disabled={resolvingIssue || !resolveResponse.trim()}
            className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            {resolvingIssue ? 'Resolving...' : 'Resolve Issue'}
          </button>
        </div>
      </div>
    </div>
  )
}
