'use client'
import React, { useState } from 'react'
import { ChevronRight, ChevronLeft, Phone, Mail, MapPin, User, Clock, Check } from 'lucide-react'

export default function HomePage() {
  const [currentStep, setCurrentStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [addressSuggestions, setAddressSuggestions] = useState([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [placesService, setPlacesService] = useState(null)
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    street: '',
    city: '',
    state: '',
    zip: '',
    urgency: '',
    currentIssues: '',
    smsOptIn: false
  })

  const totalSteps = 4

  // Initialize Google Places service
  React.useEffect(() => {
    if (typeof window !== 'undefined' && window.google) {
      const service = new window.google.maps.places.AutocompleteService()
      setPlacesService(service)
    }
  }, [])

  const handleInputChange = (field: string, value: string) => {
    // Auto-format phone number
    if (field === 'phone') {
      const cleaned = value.replace(/\D/g, '')
      let formatted = cleaned
      
      if (cleaned.length >= 6) {
        formatted = `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6, 10)}`
      } else if (cleaned.length >= 3) {
        formatted = `(${cleaned.slice(0, 3)}) ${cleaned.slice(3)}`
      }
      
      setFormData(prev => ({
        ...prev,
        [field]: formatted
      }))
    } else if (field === 'street') {
      // Handle address autocomplete with Google Places
      setFormData(prev => ({
        ...prev,
        [field]: value
      }))
      
      if (value.length > 2 && placesService) {
        placesService.getPlacePredictions(
          {
            input: value,
            types: ['address'],
            componentRestrictions: { country: 'us' }
          },
          (predictions, status) => {
            if (status === window.google.maps.places.PlacesServiceStatus.OK && predictions) {
              setAddressSuggestions(predictions.map(p => ({
                description: p.description,
                placeId: p.place_id
              })))
              setShowSuggestions(true)
            } else {
              setShowSuggestions(false)
            }
          }
        )
      } else {
        setShowSuggestions(false)
      }
    } else {
      setFormData(prev => ({
        ...prev,
        [field]: value
      }))
    }
  }

  const selectAddress = (suggestion) => {
    if (!window.google) return
    
    const service = new window.google.maps.places.PlacesService(document.createElement('div'))
    
    service.getDetails(
      {
        placeId: suggestion.placeId,
        fields: ['address_components', 'formatted_address']
      },
      (place, status) => {
        if (status === window.google.maps.places.PlacesServiceStatus.OK && place) {
          const components = place.address_components
          
          let streetNumber = ''
          let streetName = ''
          let city = ''
          let state = ''
          let zip = ''
          
          components.forEach(component => {
            const types = component.types
            if (types.includes('street_number')) {
              streetNumber = component.long_name
            }
            if (types.includes('route')) {
              streetName = component.long_name
            }
            if (types.includes('locality')) {
              city = component.long_name
            }
            if (types.includes('administrative_area_level_1')) {
              state = component.short_name
            }
            if (types.includes('postal_code')) {
              zip = component.long_name
            }
          })
          
          setFormData(prev => ({
            ...prev,
            street: `${streetNumber} ${streetName}`.trim(),
            city: city,
            state: state,
            zip: zip
          }))
        }
      }
    )
    
    setShowSuggestions(false)
  }

  const validateStep = (step: number) => {
    switch (step) {
      case 1:
        return formData.firstName && formData.lastName && formData.phone && formData.email
      case 2:
        return formData.street && formData.city && formData.state && formData.zip
      case 3:
        return true // Optional fields
      case 4:
        return formData.smsOptIn // Must agree to SMS opt-in
      default:
        return true
    }
  }

  const nextStep = () => {
    if (validateStep(currentStep) && currentStep < totalSteps) {
      setCurrentStep(currentStep + 1)
    }
  }

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1)
    }
  }

  async function handleSubmit() {
    setLoading(true)
    
    const data = {
      first_name: formData.firstName,
      last_name: formData.lastName,
      email: formData.email,
      phone: formData.phone,
      street: formData.street,
      city: formData.city,
      state: formData.state,
      zip: formData.zip,
      urgency: formData.urgency,
      current_issues: formData.currentIssues,
    }
    
    console.log('Submitting:', data)
    
    try {
      const res = await fetch('/api/create-quote', {
        method: 'POST',
        body: JSON.stringify(data),
        headers: { 'Content-Type': 'application/json' },
      })

      if (res.ok) {
        const result = await res.json()
        // Redirect to status page with the token
        window.location.href = `/status/${result.token}`
      }
      
      setLoading(false)
    } catch (error) {
      console.error('Submission error:', error)
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-xl p-8 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Submitting Your Quote Request</h2>
          <p className="text-gray-600">Please wait while we process your information...</p>
        </div>
      </div>
    )
  }

  const renderProgressBar = () => (
    <div className="mb-8">
      <div className="flex items-center justify-center mb-4 px-4">
        {[1, 2, 3, 4].map((step) => (
          <div key={step} className="flex items-center">
            <div
              className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-semibold text-xs sm:text-sm ${
                step < currentStep
                  ? 'bg-green-500 text-white'
                  : step === currentStep
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-600'
              }`}
            >
              {step < currentStep ? <Check className="w-3 h-3 sm:w-5 sm:h-5" /> : step}
            </div>
            {step < 4 && (
              <div
                className={`w-8 sm:w-16 h-1 mx-1 sm:mx-2 ${
                  step < currentStep ? 'bg-green-500' : 'bg-gray-200'
                }`}
              />
            )}
          </div>
        ))}
      </div>
      <div className="text-center text-sm text-gray-600">
        Step {currentStep} of {totalSteps}
      </div>
    </div>
  )

  const renderStep1 = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <User className="inline w-4 h-4 mr-2" />
            First Name
          </label>
          <input
            type="text"
            required
            value={formData.firstName}
            onChange={(e) => handleInputChange('firstName', e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
            placeholder="John"
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <User className="inline w-4 h-4 mr-2" />
            Last Name
          </label>
          <input
            type="text"
            required
            value={formData.lastName}
            onChange={(e) => handleInputChange('lastName', e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
            placeholder="Smith"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          <Mail className="inline w-4 h-4 mr-2" />
          Email Address
        </label>
        <input
          type="email"
          required
          value={formData.email}
          onChange={(e) => handleInputChange('email', e.target.value)}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
          placeholder="john@example.com"
        />
      </div>
      
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          <Phone className="inline w-4 h-4 mr-2" />
          Phone Number
        </label>
        <input
          type="tel"
          required
          value={formData.phone}
          onChange={(e) => handleInputChange('phone', e.target.value)}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
          placeholder="(555) 123-4567"
        />
      </div>
    </div>
  )

  const renderStep2 = () => (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Where is your property located?</h2>
        <p className="text-gray-600">We'll use this address to analyze your roof using satellite imagery</p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          <MapPin className="inline w-4 h-4 mr-2" />
          Property Address
        </label>
        <div className="relative">
          <input
            type="text"
            required
            value={formData.street}
            onChange={(e) => handleInputChange('street', e.target.value)}
            onFocus={() => formData.street.length > 2 && setShowSuggestions(true)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
            placeholder="123 Main Street"
          />
          {showSuggestions && addressSuggestions.length > 0 && (
            <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
              {addressSuggestions.map((suggestion, index) => (
                <div
                  key={index}
                  onClick={() => selectAddress(suggestion)}
                  className="px-4 py-3 hover:bg-blue-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                >
                  <div className="flex items-center">
                    <MapPin className="w-4 h-4 text-gray-400 mr-2" />
                    <span className="text-gray-900">{suggestion.description}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">City</label>
          <input
            type="text"
            required
            value={formData.city}
            onChange={(e) => handleInputChange('city', e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
            placeholder="City"
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">State</label>
          <select
            required
            value={formData.state}
            onChange={(e) => handleInputChange('state', e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
          >
            <option value="">Select State</option>
            <option value="CA">California</option>
            <option value="TX">Texas</option>
            <option value="FL">Florida</option>
            <option value="NY">New York</option>
            <option value="PA">Pennsylvania</option>
            <option value="IL">Illinois</option>
            <option value="OH">Ohio</option>
            <option value="GA">Georgia</option>
            <option value="NC">North Carolina</option>
            <option value="MI">Michigan</option>
          </select>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">ZIP Code</label>
          <input
            type="text"
            required
            value={formData.zip}
            onChange={(e) => handleInputChange('zip', e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
            placeholder="12345"
          />
        </div>
      </div>
    </div>
  )

  const renderStep3 = () => (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Tell us about your roofing project</h2>
        <p className="text-gray-600">This helps us prepare a more accurate quote for you</p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          <Clock className="inline w-4 h-4 mr-2" />
          Timeline
        </label>
        <select
          value={formData.urgency}
          onChange={(e) => handleInputChange('urgency', e.target.value)}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
        >
          <option value="">When do you need this done? (Optional)</option>
          <option value="emergency">Emergency - ASAP</option>
          <option value="1-2weeks">1-2 weeks</option>
          <option value="1month">Within 1 month</option>
          <option value="2-3months">2-3 months</option>
          <option value="planning">Just planning ahead</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Current Issues (Optional)</label>
        <textarea
          value={formData.currentIssues}
          onChange={(e) => handleInputChange('currentIssues', e.target.value)}
          rows={4}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
          placeholder="Describe any leaks, damage, or concerns you have about your current roof..."
        />
      </div>
    </div>
  )

  const renderStep4 = () => (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Review and Submit</h2>
        <p className="text-gray-600">Please review your information before submitting</p>
      </div>

      <div className="bg-gray-50 rounded-lg p-6 space-y-4">
        <div>
          <h3 className="font-semibold text-gray-900 mb-2">Contact Information</h3>
          <p className="text-gray-600">{formData.firstName} {formData.lastName}</p>
          <p className="text-gray-600">{formData.email}</p>
          <p className="text-gray-600">{formData.phone}</p>
        </div>
        
        <div>
          <h3 className="font-semibold text-gray-900 mb-2">Property Address</h3>
          <p className="text-gray-600">
            {formData.street}<br />
            {formData.city}, {formData.state} {formData.zip}
          </p>
        </div>
        
        {(formData.urgency || formData.currentIssues) && (
          <div>
            <h3 className="font-semibold text-gray-900 mb-2">Project Details</h3>
            {formData.urgency && <p className="text-gray-600">Timeline: {formData.urgency}</p>}
            {formData.currentIssues && <p className="text-gray-600">Issues: {formData.currentIssues}</p>}
          </div>
        )}
      </div>

      {/* SMS Opt-in Checkbox - Above buttons */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-6">
        <div className="flex items-start">
          <input
            type="checkbox"
            id="smsOptIn"
            checked={formData.smsOptIn}
            onChange={(e) => setFormData(prev => ({ ...prev, smsOptIn: e.target.checked }))}
            className="mt-1 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
          />
          <label htmlFor="smsOptIn" className="ml-2 text-sm font-medium text-gray-900">
            I agree to receive my quote link via text message
          </label>
        </div>
        
        <p className="text-xs text-gray-600 mt-2 ml-6">
          We'll only text you about this quote. No marketing messages. To accept these terms & conditions, please check the checkbox above.
        </p>
      </div>
    </div>
  )

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 1:
        return renderStep1()
      case 2:
        return renderStep2()
      case 3:
        return renderStep3()
      case 4:
        return renderStep4()
      default:
        return renderStep1()
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          {currentStep === 1 && (
            <div className="text-center mb-8">
              <img 
                src="/logo.webp" 
                alt="Honest Roofers Logo" 
                className="h-20 mx-auto mb-6"
                onError={(e) => {
                  console.log('Logo failed to load');
                  e.currentTarget.style.display = 'none';
                }}
                onLoad={() => console.log('Logo loaded successfully')}
              />
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Start Your Roof Quote</h1>
              <p className="text-gray-600">
                After filling out this form you'll receive a text with a link to finish building your roofing quote within 60-120 minutes as we prepare your accurate roof dimensions using aerial imagery.
              </p>
            </div>
          )}
          
          {currentStep > 1 && (
            <div className="text-center mb-8">
              <img 
                src="/logo.webp" 
                alt="Honest Roofers Logo" 
                className="h-20 mx-auto mb-6"
                onError={(e) => {
                  console.log('Logo failed to load');
                  e.currentTarget.style.display = 'none';
                }}
                onLoad={() => console.log('Logo loaded successfully')}
              />
            </div>
          )}
          
          {renderProgressBar()}
          
          <div className="min-h-[300px]">
            {renderCurrentStep()}
          </div>

          <div className="flex justify-between mt-8">
            <button
              onClick={prevStep}
              disabled={currentStep === 1}
              className={`flex items-center px-6 py-3 rounded-lg font-semibold transition-colors ${
                currentStep === 1
                  ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  : 'bg-gray-600 text-white hover:bg-gray-700'
              }`}
            >
              <ChevronLeft className="w-5 h-5 mr-2" />
              Back
            </button>

            {currentStep < totalSteps ? (
              <button
                onClick={nextStep}
                disabled={!validateStep(currentStep)}
                className={`flex items-center px-6 py-3 rounded-lg font-semibold transition-colors ${
                  validateStep(currentStep)
                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                    : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                }`}
              >
                Next
                <ChevronRight className="w-5 h-5 ml-2" />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={loading || !formData.smsOptIn}
                className="flex items-center px-6 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                    Submitting...
                  </>
                ) : (
                  <>
                    Start My Quote
                    <ChevronRight className="w-5 h-5 ml-2" />
                  </>
                )}
              </button>
            )}
          </div>

          {/* Terms text - Below buttons, only on step 4 */}
          {currentStep === 4 && (
            <div className="mt-6 p-4 bg-gray-50 rounded-lg">
              <p className="text-xs text-gray-600 leading-relaxed">
                By opting in, you agree to receive <strong>project-related</strong> text messages from <strong>Honest Roofers</strong>. You may receive up to <strong>10-20 messages per project</strong> (typically 2-4 per week during active projects). As part of our service, we'll text you a secure link to your personal dashboard — where you can build your roof quote, schedule inspections, and track your project progress. Message and data rates may apply based on your mobile plan. Reply <strong>HELP</strong> for assistance or <strong>STOP</strong> to unsubscribe at any time. See our{' '}
                <a href="https://honestroofers.com/terms-conditions" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-800 underline">
                  Terms of Service
                </a>{' '}
                and{' '}
                <a href="https://honestroofers.com/privacy-policy" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-800 underline">
                  Privacy Policy
                </a>.
              </p>
            </div>
          )}

          <div className="mt-6 text-center">
            <p className="text-sm text-gray-500">
              🔒 Your information is secure and will never be shared
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}// Force rebuild Wed Aug  6 22:36:41 EDT 2025