'use client'
import { useState, useEffect, use } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Upload, Camera, FileText, Image, Loader2, AlertCircle, CheckCircle } from 'lucide-react'
import UniversalHeader from '@/app/components/UniversalHeader'

// Import measurement display and modals
import MeasurementDisplay from '@/app/quote-builder/[token]/components/measurements/MeasurementDisplay'
import GarageInclusionModal from '@/app/quote-builder/[token]/components/modals/GarageInclusionModal'
import SkylightReplacementModal from '@/app/quote-builder/[token]/components/modals/SkylightReplacementModal'
import ReportIssueModal from '@/app/quote-builder/[token]/components/modals/ReportIssueModal'
import AdminResponseModal from '@/app/quote-builder/[token]/components/modals/AdminResponseModal'
import MeasurementInfoModal from '@/app/quote-builder/[token]/components/modals/MeasurementInfoModal'

export default function UploadQuotePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params)
  const router = useRouter()
  const [customerData, setCustomerData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [files, setFiles] = useState([])
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [matchedPackages, setMatchedPackages] = useState([])
  const [extractedProducts, setExtractedProducts] = useState([])
  const [noMatchesFound, setNoMatchesFound] = useState(false)
  const [showResults, setShowResults] = useState(false)
  
  // Add state for material costs (for pricing API)
  const [materialCosts, setMaterialCosts] = useState({})
  const [isCalculating, setIsCalculating] = useState(false)

  // Modal states
  const [showGarageModal, setShowGarageModal] = useState(false)
  const [showSkylightModal, setShowSkylightModal] = useState(false)
  const [showReportIssue, setShowReportIssue] = useState(false)
  const [showAdminResponse, setShowAdminResponse] = useState(false)
  const [showInfoPopup, setShowInfoPopup] = useState(null)
  
  // UI state
  const [dismissedResolution, setDismissedResolution] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem(`dismissedResolution_${token}`) === 'true'
    }
    return false
  })

  useEffect(() => {
    fetchCustomerData()
  }, [token])

  // Add effect to fetch package calculations when matched packages are shown
  useEffect(() => {
    if (showResults && matchedPackages.length > 0) {
      fetchAllCalculations()
    }
  }, [showResults, matchedPackages, token])

  const fetchCustomerData = async () => {
    try {
      const response = await fetch(`/api/status/${token}`)
      if (response.ok) {
        const data = await response.json()
        setCustomerData(data)
        
        // Don't show modals on initial page load for upload quote
        if (!showResults) return
        
        let showingGarageModal = false
        
        // Check for garage
        if (data.garage_measurements && data.include_garage === null) {
          const hasGarageMeasurements = Object.values(data.garage_measurements).some(value => 
            value && value !== '' && value !== '0' && value !== 0
          )
          
          if (hasGarageMeasurements) {
            setShowGarageModal(true)
            showingGarageModal = true
          }
        }
        
        // Check for skylights (only if garage modal isn't showing)
        if (!showingGarageModal && data.measurements && data.replace_skylights === null) {
          const skylightCount = parseInt(data.measurements.skylights) || 0
          const garageSkylight = data.garage_measurements ? parseInt(data.garage_measurements.skylights) || 0 : 0
          
          if (skylightCount > 0 || garageSkylight > 0) {
            setShowSkylightModal(true)
          }
        }
      }
    } catch (error) {
      console.error('Error fetching customer data:', error)
    } finally {
      setLoading(false)
    }
  }

  // Add the fetchAllCalculations function (matching PackageSelectionStep)
  const fetchAllCalculations = async () => {
    try {
      console.log('🚀 STARTING: Fetching cached calculations from Supabase...')
      setIsCalculating(true)
      
      const response = await fetch('/api/get-package-calculations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token })
      })

      if (!response.ok) throw new Error('Failed to fetch calculations')

      const data = await response.json()
      console.log('📦 CACHE API RESPONSE:', data)
      
      if (data.needsCalculation) {
        console.log('No cached calculations found, triggering calculation...')
        
        const precalcResponse = await fetch('/api/precalculate-all-packages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token })
        })
        
        if (precalcResponse.ok) {
          const retryResponse = await fetch('/api/get-package-calculations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token })
          })
          
          if (retryResponse.ok) {
            const retryData = await retryResponse.json()
            processCalculations(retryData.calculations)
          }
        }
      } else {
        processCalculations(data.calculations)
      }
      
    } catch (error) {
      console.error('Error fetching calculations:', error)
      setFallbackCosts()
    } finally {
      setIsCalculating(false)
    }
  }

  const processCalculations = (calculations) => {
    console.log('📊 PROCESSING CACHED DATA FROM SUPABASE:', calculations)
    const newCosts = {}
    
    for (const pkg of matchedPackages) {
      const calc = calculations[pkg.id]
      
      if (calc) {
        newCosts[pkg.id] = {
          packageId: pkg.id,
          materialCost: Math.round(calc.material_cost),
          totalCost: Math.round(calc.total_cost),
          loading: false,
          managementFee: calc.management_fee,
          colorCount: calc.color_count || 0,
          salesTax: calc.material_tax ? {
            state: 'MI',
            rate: calc.material_tax / (calc.material_cost - calc.material_tax),
            amount: calc.material_tax
          } : undefined
        }
      } else {
        newCosts[pkg.id] = {
          packageId: pkg.id,
          materialCost: Math.round(pkg.price * 0.5),
          totalCost: pkg.price,
          loading: false,
          error: 'Using estimated cost',
          managementFee: 2500,
          colorCount: 0
        }
      }
    }
    
    setMaterialCosts(newCosts)
  }

  const setFallbackCosts = () => {
    const fallbackCosts = {}
    
    matchedPackages.forEach(pkg => {
      fallbackCosts[pkg.id] = {
        packageId: pkg.id,
        materialCost: Math.round(pkg.price * 0.5),
        totalCost: pkg.price,
        loading: false,
        error: 'Using estimated cost',
        managementFee: 2500,
        colorCount: 0
      }
    })
    
    setMaterialCosts(fallbackCosts)
  }

  // Add helper function for package characteristics
  const getPackageCharacteristics = (pkg) => {
    const features = pkg.features ? pkg.features.join(' ').toLowerCase() : ''
    
    return {
      warrantyLength: pkg.warranty || 'Standard',
      algaeResistance: pkg.algae_protection || 'Standard', 
      windRating: pkg.wind_rating || 'Standard',
      hailRating: pkg.hail_rating || 'Class 2',
      estLifespan: pkg.est_lifespan || '25-30 Years'
    }
  }

  const handleFileSelect = (e) => {
    const selectedFiles = e.target.files
    if (selectedFiles) {
      const newFiles = Array.from(selectedFiles)
      const validFiles = []
      
      for (const file of newFiles) {
        if (file.size > 20 * 1024 * 1024) {
          setError('Each file must be less than 20MB')
          continue
        }
        validFiles.push(file)
      }
      
      if (files.length + validFiles.length > 3) {
        setError('You can upload a maximum of 3 files')
        return
      }
      
      setFiles([...files, ...validFiles])
      setError('')
      setMatchedPackages([])
      setExtractedProducts([])
      setNoMatchesFound(false)
      setShowResults(false)
    }
  }

  const removeFile = (index) => {
    setFiles(files.filter((_, i) => i !== index))
  }

  const handleUpload = async () => {
    if (files.length === 0) return
    
    setUploading(true)
    setError('')
    setNoMatchesFound(false)

    try {
      const uploadedUrls = []
      
      // Upload all files
      for (const file of files) {
        const formData = new FormData()
        formData.append('file', file)
        formData.append('token', token)

        const uploadResponse = await fetch('/api/match-quote/upload', {
          method: 'POST',
          body: formData,
        })

        if (!uploadResponse.ok) {
          const data = await uploadResponse.json()
          throw new Error(data.error || 'Failed to upload file')
        }

        const { fileUrl } = await uploadResponse.json()
        uploadedUrls.push(fileUrl)
      }

      // Analyze with OpenAI
      setUploading(false)
      setAnalyzing(true)

      const analyzeResponse = await fetch('/api/match-quote/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          fileUrls: uploadedUrls,
          token
        }),
      })

      if (!analyzeResponse.ok) {
        const data = await analyzeResponse.json()
        throw new Error(data.error || 'Failed to analyze quote')
      }

      const { extractedProducts, matchedPackages } = await analyzeResponse.json()
      
      setExtractedProducts(extractedProducts || [])
      
      // Sort matched packages by price (cheapest first) before setting state
      const sortedPackages = (matchedPackages || []).sort((a, b) => {
        const priceA = a.price || 999999  // Default to high value if price is null
        const priceB = b.price || 999999
        return priceA - priceB  // Ascending order (cheapest first)
      })
      
      console.log('Sorted packages:', sortedPackages.map(p => `${p.brand} ${p.line} - $${p.price}`))
      
      setMatchedPackages(sortedPackages)
      
      if (!sortedPackages || sortedPackages.length === 0) {
        setNoMatchesFound(true)
      } else {
        setShowResults(true)
        // Re-fetch customer data to trigger modal checks
        fetchCustomerData()
      }
      
    } catch (error) {
      console.error('Error:', error)
      setError(error.message || 'Failed to process quote. Please try again.')
    } finally {
      setUploading(false)
      setAnalyzing(false)
    }
  }

  const handleGarageChoice = async (includeGarage) => {
    try {
      const response = await fetch('/api/update-garage-inclusion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, include_garage: includeGarage }),
      })

      if (response.ok) {
        setCustomerData(prev => prev ? { ...prev, include_garage: includeGarage } : null)
        
        // Check if we need to show skylight modal after garage modal
        if (customerData?.measurements && customerData.replace_skylights === null) {
          const skylightCount = parseInt(customerData.measurements.skylights) || 0
          const garageSkylight = customerData.garage_measurements ? parseInt(customerData.garage_measurements.skylights) || 0 : 0
          
          if (skylightCount > 0 || garageSkylight > 0) {
            setTimeout(() => setShowSkylightModal(true), 300)
          }
        }
      } else {
        alert('Failed to save your choice. Please try again.')
      }
    } catch (error) {
      console.error('Error saving garage choice:', error)
      alert('An error occurred. Please try again.')
    }
  }

  const handleSkylightChoice = async (replaceSkylights) => {
    try {
      const response = await fetch('/api/update-skylight-replacement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, replace_skylights: replaceSkylights }),
      })

      if (response.ok) {
        setCustomerData(prev => prev ? { ...prev, replace_skylights: replaceSkylights } : null)
      } else {
        alert('Failed to save your choice. Please try again.')
      }
    } catch (error) {
      console.error('Error saving skylight choice:', error)
      alert('An error occurred. Please try again.')
    }
  }

  const handleDismissResolution = () => {
    setDismissedResolution(true)
    if (typeof window !== 'undefined') {
      localStorage.setItem(`dismissedResolution_${token}`, 'true')
    }
  }

  const handleSelectPackage = async (pkg) => {
    try {
      const response = await fetch('/api/update-package-selection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          selected_package_id: pkg.id,
        }),
      })

      if (response.ok) {
        router.push(`/package-overview/${token}/${pkg.id}`)
      }
    } catch (error) {
      console.error('Error saving package selection:', error)
    }
  }

  const handleStartOver = () => {
    setFiles([])
    setMatchedPackages([])
    setExtractedProducts([])
    setNoMatchesFound(false)
    setShowResults(false)
    setError('')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-md p-8">
          <Loader2 className="animate-spin h-12 w-12 text-blue-600 mx-auto mb-4" />
          <p className="text-center text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  // If showing results, display with Universal Header and Package Selection UI
  if (showResults && matchedPackages.length > 0) {
    return (
      <>
        <UniversalHeader 
          currentStep="package-selection"
          customerName={`${customerData.first_name} ${customerData.last_name}`}
          customerAddress={`${customerData.street}, ${customerData.city}, ${customerData.state} ${customerData.zip}`}
          token={token}
        />
        
        {/* Modals */}
        <GarageInclusionModal
          isOpen={showGarageModal}
          onClose={() => setShowGarageModal(false)}
          onConfirm={handleGarageChoice}
        />
        
        <SkylightReplacementModal
          isOpen={showSkylightModal}
          onClose={() => setShowSkylightModal(false)}
          onConfirm={handleSkylightChoice}
        />
        
        <ReportIssueModal
          isOpen={showReportIssue}
          onClose={() => setShowReportIssue(false)}
          token={token}
          customerData={customerData}
          onIssueReported={fetchCustomerData}
        />
        
        {showAdminResponse && (
          <AdminResponseModal
            customerData={customerData}
            onClose={() => setShowAdminResponse(false)}
          />
        )}
        
        {showInfoPopup && (
          <MeasurementInfoModal
            measurementType={showInfoPopup}
            onClose={() => setShowInfoPopup(null)}
          />
        )}
        
        <div className="min-h-screen bg-gray-50 p-4">
          <div className="max-w-6xl mx-auto">
            {/* Measurements Display */}
            <MeasurementDisplay
              customerData={customerData}
              dismissedResolution={dismissedResolution}
              onDismissResolution={handleDismissResolution}
              onShowAdminResponse={() => setShowAdminResponse(true)}
              onReportIssue={() => setShowReportIssue(true)}
              onShowInfo={setShowInfoPopup}
              onChangeGarage={() => setShowGarageModal(true)}
              onChangeSkylight={() => setShowSkylightModal(true)}
            />
            
            {/* Updated Matched Packages Section with consistent styling */}
            <div className="bg-white rounded-lg shadow-md p-8 mb-6">
              <div className="mb-6 text-center">
                <h2 className="text-2xl font-bold text-gray-900 mb-2">
                  We found {matchedPackages.length} matching {matchedPackages.length === 1 ? 'package' : 'packages'}
                </h2>
                <p className="text-gray-600">
                  Select a package below to continue with your quote
                </p>
                {isCalculating && (
                  <p className="text-sm text-blue-600 mt-2">
                    Loading package prices...
                  </p>
                )}
              </div>

              {/* Package Grid - Now matching PackageSelectionStep exactly */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {matchedPackages.map((pkg) => {
                  const characteristics = getPackageCharacteristics(pkg)
                  const costData = materialCosts[pkg.id]
                  const displayPrice = costData?.totalCost || pkg.price
                  
                  return (
                    <div
                      key={pkg.id}
                      onClick={() => router.push(`/package-overview/${token}/${pkg.id}?from=quote-upload`)}
                      className="p-6 rounded-xl border-2 cursor-pointer transition-all border-gray-200 hover:border-gray-300 hover:shadow-lg"
                    >
                      <div className="mb-4">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <h3 className="text-xl font-bold text-gray-900">{pkg.brand}</h3>
                            <p className="text-lg text-gray-600">{pkg.line}</p>
                          </div>
                          <div className="text-right">
                            <div className="text-2xl font-bold text-blue-600">
                              {isCalculating ? (
                                <span className="text-sm text-gray-500">Loading...</span>
                              ) : (
                                <>${displayPrice?.toLocaleString() || 'Contact'}</>
                              )}
                            </div>
                            <div className="text-xs text-gray-500">
                              {costData?.error ? costData.error : 'complete system'}
                            </div>
                          </div>
                        </div>
                        
                        {/* Primary Package Image - Top aligned */}
                        <div className="mb-4 rounded-lg overflow-hidden bg-gray-100">
                          {pkg.images && pkg.images.length > 0 ? (
                            <img
                              src={pkg.images[0]}
                              alt={`${pkg.brand} ${pkg.line}`}
                              className="w-full h-48 object-cover object-top"
                            />
                          ) : (
                            <div className="w-full h-48 flex items-center justify-center text-gray-400">
                              <Image className="w-16 h-16" />
                            </div>
                          )}
                        </div>
                        
                        {/* Package Characteristics - Matching PackageSelectionStep */}
                        <div className="bg-gray-50 rounded-lg p-3 mb-4">
                          <div className="text-sm font-semibold text-gray-700 mb-2">Key Specifications:</div>
                          <div className="space-y-1.5">
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-600">Warranty:</span>
                              <span className="font-medium text-gray-900">{characteristics.warrantyLength}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-600">Algae Resistance:</span>
                              <span className={`font-medium ${
                                characteristics.algaeResistance === 'Premium' ? 'text-green-700' :
                                characteristics.algaeResistance === 'Yes' ? 'text-green-600' : 'text-gray-700'
                              }`}>{characteristics.algaeResistance}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-600">Wind Rating:</span>
                              <span className="font-medium text-gray-900">{characteristics.windRating}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-600">Hail Rating:</span>
                              <span className={`font-medium ${
                                characteristics.hailRating === 'Class 4' ? 'text-blue-700' :
                                characteristics.hailRating === 'Class 3' ? 'text-blue-600' : 'text-gray-700'
                              }`}>{characteristics.hailRating}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-600">Est. Life Span:</span>
                              <span className="font-medium text-gray-900">{characteristics.estLifespan}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-gray-600">Colors Available:</span>
                              <span className="font-medium text-gray-900">
                                {costData?.colorCount ? costData.colorCount : 'Multiple'}
                              </span>
                            </div>
                          </div>
                        </div>
                        
                        <div>
                          <div className="text-sm font-semibold text-gray-700 mb-1">Standout Features:</div>
                          <ul className="text-sm text-gray-600 space-y-1">
                            {pkg.features?.slice(0, 3).map((feature, index) => (
                              <li key={index} className="flex items-start">
                                <CheckCircle className="w-3.5 h-3.5 text-green-500 mr-1.5 mt-0.5 flex-shrink-0" />
                                <span>{feature}</span>
                              </li>
                            ))}
                            {pkg.features?.length > 3 && (
                              <li className="text-gray-500 text-xs">
                                +{pkg.features.length - 3} more features
                              </li>
                            )}
                          </ul>
                        </div>
                      </div>
                      
                      {/* Action Button - Single View Package button matching PackageSelectionStep */}
                      <div className="flex justify-center">
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            router.push(`/package-overview/${token}/${pkg.id}?from=quote-upload`)
                          }}
                          className="w-full px-4 py-2 border border-blue-600 text-blue-600 rounded-lg text-sm font-medium hover:bg-blue-50 transition-colors"
                        >
                          View Package
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="mt-8 text-center border-t pt-6">
                <p className="text-gray-600 mb-4">Want to see more options?</p>
                <div className="flex gap-4 justify-center">
                  <button
                    onClick={() => router.push(`/quote-builder/${token}`)}
                    className="text-blue-600 hover:text-blue-700 font-medium"
                  >
                    Browse All Packages →
                  </button>
                  <span className="text-gray-400">|</span>
                  <button
                    onClick={handleStartOver}
                    className="text-gray-600 hover:text-gray-800 font-medium"
                  >
                    Upload Different Quote
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </>
    )
  }

  // Original upload interface
  return (
    <>
      <UniversalHeader 
        currentStep="quote-method"
        customerName={customerData ? `${customerData.first_name} ${customerData.last_name}` : ''}
        customerAddress={customerData ? `${customerData.street}, ${customerData.city}, ${customerData.state} ${customerData.zip}` : ''}
        token={token}
      />
      
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-4xl mx-auto">
          {/* Main Content */}
          <div className="bg-white rounded-lg shadow-md p-8">
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-gray-900 mb-4">
                Upload Your Existing Quotes
              </h2>
              <p className="text-lg text-gray-600">
                Take photos of any roofing quotes you've received (up to 3 files)
              </p>
            </div>

            {/* Upload Area */}
            <div className="mb-8">
              <input
                id="file-upload"
                type="file"
                className="hidden"
                accept="image/*"
                onChange={handleFileSelect}
                disabled={uploading || analyzing || files.length >= 3}
                multiple
              />
              
              <div 
                onClick={() => {
                  if (!uploading && !analyzing && files.length < 3) {
                    document.getElementById('file-upload')?.click()
                  }
                }}
                className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all
                  ${files.length > 0 ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-gray-400 bg-gray-50'}`}
              >
                {files.length > 0 ? (
                  <div className="space-y-3">
                    <div className="flex justify-center gap-3 flex-wrap">
                      {files.map((file, index) => (
                        <div key={index} className="bg-white rounded-lg p-3 border border-blue-200">
                          <div className="flex items-center gap-2">
                            <Image className="h-8 w-8 text-blue-600" />
                            <div className="text-left">
                              <p className="text-sm font-medium text-gray-900 max-w-[150px] truncate">
                                {file.name}
                              </p>
                              <p className="text-xs text-gray-500">
                                {(file.size / 1024 / 1024).toFixed(1)} MB
                              </p>
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                removeFile(index)
                              }}
                              className="text-red-500 hover:text-red-700 ml-2 text-xl"
                            >
                              ×
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                    {files.length < 3 && (
                      <button 
                        type="button"
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          document.getElementById('file-upload')?.click()
                        }}
                        className="text-blue-600 hover:text-blue-700 font-medium"
                      >
                        + Add More Files ({3 - files.length} remaining)
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex justify-center space-x-4">
                      <Camera className="h-12 w-12 text-gray-400" />
                      <Upload className="h-12 w-12 text-gray-400" />
                    </div>
                    <div>
                      <p className="text-xl font-medium text-gray-700">
                        Click to upload or take photos
                      </p>
                      <p className="text-gray-500 mt-1">
                        JPG, PNG up to 20MB each (max 3 files)
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {error && (
              <div className="mt-4 p-4 bg-red-50 rounded-lg flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            {files.length > 0 && !uploading && !analyzing && (
              <button
                onClick={handleUpload}
                className="mt-6 w-full bg-blue-600 text-white py-4 px-6 rounded-lg font-semibold
                  hover:bg-blue-700 transition-colors text-lg"
              >
                Analyze {files.length} {files.length === 1 ? 'Quote' : 'Files'}
              </button>
            )}

            {(uploading || analyzing) && (
              <div className="mt-6 text-center">
                <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-3" />
                <p className="text-lg font-medium text-gray-700">
                  {uploading ? 'Uploading your quote...' : 'Analyzing with AI...'}
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  This usually takes 10-20 seconds
                </p>
              </div>
            )}

            {/* No Matches Message */}
            {noMatchesFound && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 mb-6 mt-6">
                <div className="flex items-start gap-3">
                  <AlertCircle className="h-6 w-6 text-yellow-600 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold text-yellow-900 mb-2">
                      No Exact Matches Found
                    </h3>
                    <p className="text-yellow-800 mb-4">
                      We couldn't find exact matches for the products in this quote, but we have comparable options.
                    </p>
                    <button
                      onClick={() => router.push(`/quote-builder/${token}`)}
                      className="bg-yellow-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-yellow-700 transition-colors"
                    >
                      Browse All Packages
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Instructions */}
            <div className="bg-blue-50 rounded-lg p-6 mt-8">
              <h3 className="font-semibold text-blue-900 mb-3">Tips for best results:</h3>
              <ul className="space-y-2 text-sm text-blue-800">
                <li className="flex items-start">
                  <CheckCircle className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0" />
                  <span>Make sure the shingle brand and model are visible in the quote</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0" />
                  <span>If taking a photo, ensure text is clear and readable</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}