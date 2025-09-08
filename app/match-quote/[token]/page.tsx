'use client'
import React, { useState, useEffect, use } from 'react'
import { ArrowLeft, Camera, Upload, Settings, Clock, CheckCircle } from 'lucide-react'

export default function MatchMethodPage({ params }) {
  const { token } = use(params)
  const [customerData, setCustomerData] = useState(null)
  const [loading, setLoading] = useState(true)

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
        setCustomerData(data)
      }
    } catch (error) {
      console.error('Error fetching customer data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleMethodSelection = (method) => {
    if (method === 'upload') {
      window.location.href = `/upload-quote/${token}`
    } else if (method === 'manual') {
      window.location.href = `/manual-rebuild/${token}`
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-md p-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-center text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  if (!customerData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-md p-8 text-center">
          <h2 className="text-xl font-bold text-gray-900 mb-2">Quote Not Found</h2>
          <p className="text-gray-600">Unable to load your quote information.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <button 
                onClick={() => window.history.back()}
                className="flex items-center text-blue-600 hover:text-blue-700 mr-6"
              >
                <ArrowLeft className="w-5 h-5 mr-2" />
                Back
              </button>
              
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Match Existing Quote - {customerData.first_name} {customerData.last_name}
                </h1>
                <p className="text-gray-600">How would you like to provide your existing quote details?</p>
              </div>
            </div>
            
            <div className="text-right">
              <img 
                src="/logo.webp" 
                alt="Honest Roofers Logo" 
                className="h-12"
                onError={(e) => {
                  console.log('Logo failed to load');
                  e.currentTarget.style.display = 'none';
                }}
              />
            </div>
          </div>
        </div>

        {/* Method Selection */}
        <div className="bg-white rounded-lg shadow-md p-8">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              How do you want to share your existing quote?
            </h2>
            <p className="text-lg text-gray-600">
              We'll match their materials and show you our pricing for the same products
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Upload Option */}
            <div 
              onClick={() => handleMethodSelection('upload')}
              className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl p-8 cursor-pointer hover:shadow-lg transition-all duration-300 border-2 border-transparent hover:border-blue-300"
            >
              <div className="text-center">
                <div className="bg-blue-600 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-6">
                  <Camera className="w-8 h-8 text-white" />
                </div>
                
                <h3 className="text-2xl font-bold text-gray-900 mb-4">Upload Quote Photos</h3>
                
                <div className="bg-white rounded-lg p-4 mb-6">
                  <div className="flex items-center justify-center mb-2">
                    <Clock className="w-5 h-5 text-green-600 mr-2" />
                    <span className="text-lg font-semibold text-green-600">5-10 minutes</span>
                  </div>
                  <p className="text-sm text-gray-600">AI extracts materials automatically</p>
                </div>
                
                <div className="text-left space-y-3 mb-6">
                  <div className="flex items-start">
                    <CheckCircle className="w-5 h-5 text-green-500 mr-3 mt-0.5" />
                    <span className="text-gray-700">Take photos of your quote pages</span>
                  </div>
                  <div className="flex items-start">
                    <CheckCircle className="w-5 h-5 text-green-500 mr-3 mt-0.5" />
                    <span className="text-gray-700">Upload up to 3 images (JPG, PNG)</span>
                  </div>
                  <div className="flex items-start">
                    <CheckCircle className="w-5 h-5 text-green-500 mr-3 mt-0.5" />
                    <span className="text-gray-700">AI automatically finds product names</span>
                  </div>
                  <div className="flex items-start">
                    <CheckCircle className="w-5 h-5 text-green-500 mr-3 mt-0.5" />
                    <span className="text-gray-700">Get instant pricing comparison</span>
                  </div>
                </div>
                
                <button className="w-full bg-blue-600 text-white py-4 px-6 rounded-lg font-semibold hover:bg-blue-700 transition-colors flex items-center justify-center">
                  <Camera className="w-5 h-5 mr-2" />
                  Upload Quote Photos
                </button>
              </div>
            </div>

            {/* Manual Option */}
            <div 
              onClick={() => handleMethodSelection('manual')}
              className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-2xl p-8 cursor-pointer hover:shadow-lg transition-all duration-300 border-2 border-transparent hover:border-purple-300"
            >
              <div className="text-center">
                <div className="bg-purple-600 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-6">
                  <Settings className="w-8 h-8 text-white" />
                </div>
                
                <h3 className="text-2xl font-bold text-gray-900 mb-4">Manual Selection</h3>
                
                <div className="bg-white rounded-lg p-4 mb-6">
                  <div className="flex items-center justify-center mb-2">
                    <Clock className="w-5 h-5 text-green-600 mr-2" />
                    <span className="text-lg font-semibold text-green-600">10-15 minutes</span>
                  </div>
                  <p className="text-sm text-gray-600">Build step by step</p>
                </div>
                
                <div className="text-left space-y-3 mb-6">
                  <div className="flex items-start">
                    <CheckCircle className="w-5 h-5 text-green-500 mr-3 mt-0.5" />
                    <span className="text-gray-700">Select the brand they quoted</span>
                  </div>
                  <div className="flex items-start">
                    <CheckCircle className="w-5 h-5 text-green-500 mr-3 mt-0.5" />
                    <span className="text-gray-700">Choose the specific product line</span>
                  </div>
                  <div className="flex items-start">
                    <CheckCircle className="w-5 h-5 text-green-500 mr-3 mt-0.5" />
                    <span className="text-gray-700">Add any additional components</span>
                  </div>
                  <div className="flex items-start">
                    <CheckCircle className="w-5 h-5 text-green-500 mr-3 mt-0.5" />
                    <span className="text-gray-700">Get our pricing for exact match</span>
                  </div>
                </div>
                
                <button className="w-full bg-purple-600 text-white py-4 px-6 rounded-lg font-semibold hover:bg-purple-700 transition-colors flex items-center justify-center">
                  <Settings className="w-5 h-5 mr-2" />
                  Build Manually
                </button>
              </div>
            </div>
          </div>

          {/* Additional Info */}
          <div className="mt-8 bg-gray-50 rounded-lg p-6">
            <h4 className="font-semibold text-gray-900 mb-2">Either way, you'll get:</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
              <div className="flex items-center">
                <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                <span>Exact material matching</span>
              </div>
              <div className="flex items-center">
                <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                <span>Honest pricing comparison</span>
              </div>
              <div className="flex items-center">
                <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                <span>Option to upgrade materials</span>
              </div>
            </div>
          </div>

          {/* Property Info */}
          <div className="mt-6 p-4 bg-blue-50 rounded-lg">
            <h4 className="font-semibold text-blue-900 mb-2">Your Property:</h4>
            <p className="text-blue-800">
              {customerData.street}, {customerData.city}, {customerData.state} {customerData.zip}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}