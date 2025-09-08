// app/quote-method/[token]/page.tsx
'use client'
import React, { useState, useEffect, use } from 'react'
import { Calculator, Video, Clock, CheckCircle } from 'lucide-react'
import { ConsultationModal } from './components/ConsultationModal'

export default function QuoteMethodPage({ params }) {
  const { token } = use(params)
  const [customerData, setCustomerData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showConsultationModal, setShowConsultationModal] = useState(false)

  // Fetch customer data
  useEffect(() => {
    const fetchCustomerData = async () => {
      try {
        const response = await fetch(`/api/status/${token}`)
        if (response.ok) {
          const data = await response.json()
          setCustomerData(data)
        }
      } catch (error) {
        console.error('Error fetching customer data:', error)
      } finally {
        setLoading(false)
      }
    }

    if (token) {
      fetchCustomerData()
    }
  }, [token])

  // Track that customer opened the link
  useEffect(() => {
    const trackLinkOpen = async () => {
      try {
        await fetch('/api/track-link-open', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token })
        })
      } catch (error) {
        console.error('Failed to track link open:', error)
      }
    }

    if (token) {
      trackLinkOpen()
    }
  }, [token])

  const handleMethodSelection = (method) => {
    if (method === 'self-build') {
      window.location.href = `/quote-builder/${token}`
    } else if (method === 'match-quote') {
      window.location.href = `/upload-quote/${token}`
    } else if (method === 'consultation') {
      // Open modal instead of navigating
      setShowConsultationModal(true)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-center mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  if (!customerData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-pink-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-8 text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Quote Not Found</h1>
          <p className="text-gray-600">This quote link may be invalid or expired.</p>
        </div>
      </div>
    )
  }

  // Format quote data for the modal
  const quoteData = {
    token: customerData.token || token,
    first_name: customerData.first_name,
    last_name: customerData.last_name,
    email: customerData.email,
    phone: customerData.phone,
    street: customerData.street,
    city: customerData.city,
    state: customerData.state,
    zip: customerData.zip
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="text-center mb-8">
            <img 
              src="/logo.webp" 
              alt="Honest Roofers Logo" 
              className="h-20 mx-auto mb-6"
              onError={(e) => {
                console.log('Logo failed to load');
                e.currentTarget.style.display = 'none';
              }}
            />
            
            <h1 className="text-3xl font-bold text-gray-900 mb-4">Your Roof Analysis is Complete!</h1>
            
            <p className="text-lg text-gray-600 mb-8">
              Hi {customerData.first_name}! We've prepared accurate measurements for <span className="font-semibold text-gray-800">{customerData.street}</span>.<br />
              Choose how you'd like to proceed:
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            {/* Build Quote Myself Option */}
            <div 
              onClick={() => handleMethodSelection('self-build')}
              className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl p-6 cursor-pointer hover:shadow-lg transition-all duration-300 border-2 border-transparent hover:border-blue-300"
            >
              <div className="text-center">
                <div className="bg-blue-600 rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-4">
                  <Calculator className="w-6 h-6 text-white" />
                </div>
                
                <h3 className="text-xl font-bold text-gray-900 mb-3">Browse My 16 Quotes</h3>
                
                <div className="bg-white rounded-lg p-3 mb-4">
                  <div className="flex items-center justify-center mb-1">
                    <Clock className="w-4 h-4 text-green-600 mr-2" />
                    <span className="text-lg font-semibold text-green-600">10-20 minutes</span>
                  </div>
                  <p className="text-sm text-gray-600">Quick and easy</p>
                </div>
                
                <div className="text-left space-y-2 mb-4">
                  <div className="flex items-start">
                    <CheckCircle className="w-4 h-4 text-green-500 mr-2 mt-0.5" />
                    <span className="text-gray-700 text-sm">Select based on your priorities</span>
                  </div>
                  <div className="flex items-start">
                    <CheckCircle className="w-4 h-4 text-green-500 mr-2 mt-0.5" />
                    <span className="text-gray-700 text-sm">Get instant pricing</span>
                  </div>
                  <div className="flex items-start">
                    <CheckCircle className="w-4 h-4 text-green-500 mr-2 mt-0.5" />
                    <span className="text-gray-700 text-sm">Book installation immediately</span>
                  </div>
                </div>
                
                <button className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-semibold hover:bg-blue-700 transition-colors">
                  Browse My 16 Quotes
                </button>
              </div>
            </div>

            {/* Match Existing Quote Option */}
            <div 
              onClick={() => handleMethodSelection('match-quote')}
              className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-2xl p-6 cursor-pointer hover:shadow-lg transition-all duration-300 border-2 border-transparent hover:border-purple-300"
            >
              <div className="text-center">
                <div className="bg-purple-600 rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="w-6 h-6 text-white" />
                </div>
                
                <h3 className="text-xl font-bold text-gray-900 mb-3">Match Existing Quote</h3>
                
                <div className="bg-white rounded-lg p-3 mb-4">
                  <div className="flex items-center justify-center mb-1">
                    <Clock className="w-4 h-4 text-green-600 mr-2" />
                    <span className="text-lg font-semibold text-green-600">5-15 minutes</span>
                  </div>
                  <p className="text-sm text-gray-600">Upload & compare</p>
                </div>
                
                <div className="text-left space-y-2 mb-4">
                  <div className="flex items-start">
                    <CheckCircle className="w-4 h-4 text-green-500 mr-2 mt-0.5" />
                    <span className="text-gray-700 text-sm">Upload one or more quotes you've received</span>
                  </div>
                  <div className="flex items-start">
                    <CheckCircle className="w-4 h-4 text-green-500 mr-2 mt-0.5" />
                    <span className="text-gray-700 text-sm">AI matches materials automatically</span>
                  </div>
                  <div className="flex items-start">
                    <CheckCircle className="w-4 h-4 text-green-500 mr-2 mt-0.5" />
                    <span className="text-gray-700 text-sm">Get our pricing for same materials</span>
                  </div>
                </div>
                
                <button className="w-full bg-purple-600 text-white py-3 px-4 rounded-lg font-semibold hover:bg-purple-700 transition-colors">
                  Match Existing Quote
                </button>
              </div>
            </div>

            {/* Consultation Option */}
            <div 
              onClick={() => handleMethodSelection('consultation')}
              className="bg-gradient-to-br from-green-50 to-green-100 rounded-2xl p-6 cursor-pointer hover:shadow-lg transition-all duration-300 border-2 border-transparent hover:border-green-300"
            >
              <div className="text-center">
                <div className="bg-green-600 rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-4">
                  <Video className="w-6 h-6 text-white" />
                </div>
                
                <h3 className="text-xl font-bold text-gray-900 mb-3">Build With Roofing Specialist</h3>
                
                <div className="bg-white rounded-lg p-3 mb-4">
                  <div className="flex items-center justify-center mb-1">
                    <Clock className="w-4 h-4 text-green-600 mr-2" />
                    <span className="text-lg font-semibold text-green-600">30-60 minutes</span>
                  </div>
                  <p className="text-sm text-gray-600">Personalized guidance</p>
                </div>
                
                <div className="text-left space-y-2 mb-4">
                  <div className="flex items-start">
                    <CheckCircle className="w-4 h-4 text-green-500 mr-2 mt-0.5" />
                    <span className="text-gray-700 text-sm">One-on-one expert consultation</span>
                  </div>
                  <div className="flex items-start">
                    <CheckCircle className="w-4 h-4 text-green-500 mr-2 mt-0.5" />
                    <span className="text-gray-700 text-sm">Get professional recommendations</span>
                  </div>
                  <div className="flex items-start">
                    <CheckCircle className="w-4 h-4 text-green-500 mr-2 mt-0.5" />
                    <span className="text-gray-700 text-sm">Ask questions in real-time</span>
                  </div>
                </div>
                
                <button className="w-full bg-green-600 text-white py-3 px-4 rounded-lg font-semibold hover:bg-green-700 transition-colors">
                  Build With Specialist
                </button>
              </div>
            </div>
          </div>

          <div className="bg-gray-50 rounded-lg p-6 text-center">
            <h4 className="font-semibold text-gray-900 mb-2">Your Roof Details:</h4>
            <div className="text-sm text-gray-600 space-y-1">
              <p><strong>Address:</strong> {customerData.street}, {customerData.city}, {customerData.state} {customerData.zip}</p>
              <p><strong>Analysis:</strong> Complete with precise measurements</p>
              {customerData.roof_type && <p><strong>Current Roof:</strong> {customerData.roof_type}</p>}
              <p><strong>Status:</strong> Ready for quote building</p>
            </div>
          </div>
        </div>
      </div>

      {/* Consultation Modal */}
      {showConsultationModal && (
        <ConsultationModal
          isOpen={showConsultationModal}
          onClose={() => setShowConsultationModal(false)}
          quote={quoteData}
        />
      )}
    </div>
  )
}