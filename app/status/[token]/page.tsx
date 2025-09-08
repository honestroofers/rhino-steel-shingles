'use client'
import React, { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Head from 'next/head'
import Script from 'next/script'

export default function StatusPage() {
  const params = useParams()
  const token = params.token
  const [timeRemaining, setTimeRemaining] = useState(120 * 60) // 120 minutes in seconds
  const [customerData, setCustomerData] = useState(null)
  const [loading, setLoading] = useState(true)

  // Fetch customer data and calculate elapsed time
  useEffect(() => {
    const fetchCustomerData = async () => {
      try {
        const response = await fetch(`/api/status/${token}`)
        if (response.ok) {
          const data = await response.json()
          
          // Check if measurements are ready - redirect to quote method selection
          if (data.measurements_ready) {
            window.location.href = `/quote-method/${token}`
            return
          }
          
          setCustomerData(data)
          
          // Calculate time remaining based on submission time
          const submissionTime = new Date(data.created_at)
          const currentTime = new Date()
          const elapsedMinutes = Math.floor((currentTime - submissionTime) / (1000 * 60))
          const remainingMinutes = Math.max(0, 120 - elapsedMinutes)
          
          setTimeRemaining(remainingMinutes * 60) // Convert to seconds
          
          // Track Facebook Pixel Lead event when customer data loads successfully
          if (typeof window !== 'undefined' && (window as any).fbq) {
            (window as any).fbq('track', 'Lead', {
              value: 0.00,
              currency: 'USD',
              content_name: 'Roof Quote Request',
              content_category: 'Quote',
              content_type: 'product',
              customer_info: {
                first_name: data.first_name,
                last_name: data.last_name,
                city: data.city,
                state: data.state,
                zip: data.zip
              }
            });
          }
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

  // Countdown timer
  useEffect(() => {
    if (timeRemaining > 0) {
      const timer = setInterval(() => {
        setTimeRemaining(prev => prev - 1)
      }, 1000)
      
      return () => clearInterval(timer)
    }
  }, [timeRemaining])

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`
  }

  if (loading) {
    return (
      <>
        <Head>
          <title>Roof Measurement Status</title>
          <meta name="description" content="Your roof measurements are being prepared. Check back soon for your detailed quote." />
          <meta property="og:title" content="Roof Measurement Status" />
          <meta property="og:description" content="Your roof measurements are being prepared. Check back soon for your detailed quote." />
          <meta property="og:image" content="/preview-images/measurementstatus.jpg" />
          <meta property="og:type" content="website" />
          <meta name="twitter:card" content="summary" />
          <meta name="twitter:title" content="Roof Measurement Status" />
          <meta name="twitter:description" content="Your roof measurements are being prepared. Check back soon for your detailed quote." />
          <meta name="twitter:image" content="/preview-images/measurementstatus.jpg" />
        </Head>
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
          <div className="bg-white rounded-2xl shadow-xl p-8">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-center mt-4 text-gray-600">Loading your status...</p>
          </div>
        </div>
      </>
    )
  }

  if (!customerData) {
    return (
      <>
        <Head>
          <title>Quote Not Found</title>
          <meta name="description" content="This quote link may be invalid or expired." />
        </Head>
        <div className="min-h-screen bg-gradient-to-br from-red-50 to-pink-100 flex items-center justify-center">
          <div className="bg-white rounded-2xl shadow-xl p-8 text-center">
            <h1 className="text-2xl font-bold text-red-600 mb-4">Quote Not Found</h1>
            <p className="text-gray-600">This quote link may be invalid or expired.</p>
          </div>
        </div>
      </>
    )
  }

  // Dynamic meta tags based on customer data
  const metaTitle = `${customerData.first_name}'s Roof Measurement Status`
  const metaDescription = `Hi ${customerData.first_name}! Your roof measurements for ${customerData.street} are being prepared. Check back soon for your detailed quote.`

  return (
    <>
      <Head>
        <title>{metaTitle}</title>
        <meta name="description" content={metaDescription} />
        <meta property="og:title" content={metaTitle} />
        <meta property="og:description" content={metaDescription} />
        <meta property="og:image" content="/preview-images/measurementstatus.jpg" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary" />
        <meta name="twitter:title" content={metaTitle} />
        <meta name="twitter:description" content={metaDescription} />
        <meta name="twitter:image" content="/preview-images/measurementstatus.jpg" />
      </Head>
      
      {/* Wistia Scripts */}
      <Script src="https://fast.wistia.com/player.js" strategy="afterInteractive" />
      <Script src="https://fast.wistia.com/embed/e1pz7wbr4b.js" strategy="afterInteractive" type="module" />
      
      <style jsx global>{`
        wistia-player[media-id='e1pz7wbr4b']:not(:defined) { 
          background: center / contain no-repeat url('https://fast.wistia.com/embed/medias/e1pz7wbr4b/swatch'); 
          display: block; 
          filter: blur(5px); 
          padding-top: 56.25%; 
        }
      `}</style>
      
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
        <div className="max-w-2xl mx-auto">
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
              <h1 className="text-4xl font-bold text-gray-900 mb-2">
                We're Preparing Your Roof Measurements
              </h1>
              <p className="text-lg text-gray-600 mb-8">
                Hi {customerData.first_name}! Our team is analyzing your roof using advanced aerial technology.
              </p>
            </div>

            <div className="text-center mb-8">
              <div className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl p-8 mb-8">
                <div className="text-6xl font-bold text-white mb-2">
                  {formatTime(timeRemaining)}
                </div>
                <div className="text-blue-100 text-lg font-semibold">
                  {timeRemaining > 60 ? 'minutes remaining' : 'seconds remaining'}
                </div>
              </div>
            </div>

            {/* Video Section - NEW */}
            <div className="mb-8">
              <div className="bg-gray-50 rounded-lg p-6">
                <h3 className="font-semibold text-gray-900 mb-3 text-lg text-center">
                  While you wait, learn about our process
                </h3>
                <div className="rounded-lg overflow-hidden shadow-lg">
                  <wistia-player media-id="e1pz7wbr4b" aspect="1.7777777777777777"></wistia-player>
                </div>
              </div>
            </div>

            <div className="bg-blue-50 rounded-lg p-6 mb-8">
              <h3 className="font-semibold text-blue-900 mb-3 text-lg">What's happening now?</h3>
              <div className="text-blue-800 space-y-2">
                <p>• Analyzing your roof at {customerData.street}, {customerData.city}</p>
                <p>• Calculating precise measurements using satellite imagery</p>
                <p>• Preparing accurate material estimates</p>
              </div>
            </div>

            <div className="text-center space-y-4">
              <div className="bg-green-50 rounded-lg p-6">
                <h3 className="font-semibold text-green-900 mb-2 text-lg">We'll text you when it's ready</h3>
                <p className="text-green-800">
                  You'll receive another message at <strong>{customerData.phone}</strong> when your detailed quote is ready to complete.
                </p>
              </div>
              
              <p className="text-xl font-semibold text-gray-700">Check back soon!</p>
            </div>

            <div className="mt-8 p-4 bg-gray-50 rounded-lg">
              <h4 className="font-semibold text-gray-900 mb-2">Your Project Details:</h4>
              <div className="text-sm text-gray-600 space-y-1">
                <p><strong>Address:</strong> {customerData.street}, {customerData.city}, {customerData.state} {customerData.zip}</p>
                <p><strong>Contact:</strong> {customerData.email}</p>
                {customerData.roof_type && <p><strong>Current Roof:</strong> {customerData.roof_type}</p>}
                {customerData.urgency && <p><strong>Timeline:</strong> {customerData.urgency}</p>}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}