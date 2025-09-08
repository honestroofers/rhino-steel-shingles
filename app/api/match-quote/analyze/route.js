import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import OpenAI from 'openai'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export async function POST(request) {
  try {
    const body = await request.json()
    console.log('Analyze request body:', body)
    
    const { fileUrls, fileUrl, token } = body
    
    // Support both single and multiple files
    const urls = fileUrls || (fileUrl ? [fileUrl] : [])

    if (!urls.length || !token) {
      return NextResponse.json(
        { error: 'File URLs and token are required' },
        { status: 400 }
      )
    }

    // Check if OpenAI API key is configured
    if (!process.env.OPENAI_API_KEY) {
      console.error('OpenAI API key not configured')
      return NextResponse.json(
        { error: 'OpenAI API key not configured' },
        { status: 500 }
      )
    }

    // For now, only process images
    const imageUrls = urls.filter(url => !url.toLowerCase().endsWith('.pdf'))
    
    if (imageUrls.length === 0) {
      return NextResponse.json({
        extractedProducts: ['Please upload images (JPG, PNG) instead of PDFs'],
        matchedPackages: []
      })
    }

    // Create content for OpenAI
    const messageContent = [
      {
        type: "text",
        text: `Analyze these roofing quote images and extract SPECIFIC shingle product names/models AND brand names.
        
        First, look for SPECIFIC product model names like:
        - GAF: Timberline HDZ, Timberline Ultra HDZ, Royal Sovereign
        - Tamko: Heritage, Titan XT, StormFighter FLEX
        - CertainTeed: Landmark, Landmark Pro, Northgate
        - Owens Corning: Duration, Duration Flex, Oakridge, TruDefinition Duration
        - Atlas: Pinnacle Pristine, StormMaster, Legend
        - IKO: Cambridge, Dynasty, Nordic
        
        Also extract any BRAND NAMES mentioned:
        - GAF, Tamko, CertainTeed, Owens Corning, Atlas, IKO
        
        DO NOT extract generic descriptions like:
        - "impact resistant shingles"
        - "architectural shingles"
        - "30 year shingles"
        - "high wind shingles"
        
        Return ONLY a valid JSON object (no markdown, no code blocks, no extra text).
        Use this exact format:
        {
          "products": [
            {
              "brand": "brand name if identified",
              "line": "SPECIFIC product model/line name",
              "searchTerm": "key product name for searching"
            }
          ],
          "brandsOnly": ["list of brand names found without specific products"],
          "extractedText": ["list of SPECIFIC product names and brands found"]
        }
        
        Examples:
        - If you see "Owens Corning Duration", return in products: brand: "Owens Corning", line: "Duration", searchTerm: "Duration"
        - If you see just "GAF shingles" without a specific product, return in brandsOnly: ["GAF"]
        - If you see "Landmark Pro", return in products: brand: "CertainTeed", line: "Landmark Pro", searchTerm: "Landmark"
        
        Only extract specific product model names and brand names, not generic descriptions.`
      }
    ]

    // Add images
    for (const url of imageUrls) {
      messageContent.push({
        type: "image_url",
        image_url: { url }
      })
    }

    console.log('Calling OpenAI with', imageUrls.length, 'images')

    // Call OpenAI with response_format to force JSON
    let response
    try {
      response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: "You are a roofing quote analyzer. Always respond with valid JSON only, no markdown formatting, no code blocks, just pure JSON."
          },
          {
            role: "user",
            content: messageContent
          }
        ],
        response_format: { type: "json_object" }, // Force JSON response
        max_tokens: 500,
        temperature: 0.1 // Lower temperature for consistency
      })
    } catch (openaiError) {
      console.error('OpenAI API error:', openaiError)
      
      // Retry without response_format if it fails
      if (openaiError.message && openaiError.message.includes('response_format')) {
        console.log('Retrying without response_format...')
        response = await openai.chat.completions.create({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content: "Return only valid JSON, no markdown."
            },
            {
              role: "user",
              content: messageContent
            }
          ],
          max_tokens: 500,
          temperature: 0.1
        })
      } else {
        throw openaiError
      }
    }

    const aiResponse = response.choices[0].message.content
    console.log('Raw OpenAI response:', aiResponse)

    // Parse the response with robust error handling
    let extractedData = { products: [], brandsOnly: [], extractedText: [] }
    
    try {
      // Clean the response
      let cleanedResponse = aiResponse.trim()
      
      // Remove any markdown formatting
      cleanedResponse = cleanedResponse
        .replace(/```json\s*/gi, '')
        .replace(/```\s*/g, '')
        .trim()
      
      // Extract JSON object if wrapped in other text
      const jsonMatch = cleanedResponse.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        cleanedResponse = jsonMatch[0]
      }
      
      console.log('Cleaned response:', cleanedResponse)
      extractedData = JSON.parse(cleanedResponse)
      console.log('Successfully parsed JSON response:', extractedData)
      
    } catch (parseError) {
      console.error('Failed to parse JSON:', parseError.message)
      console.log('Attempting fallback text parsing...')
      
      // Fallback: Extract products and brands from text using patterns
      const products = []
      const brandsOnly = []
      const extractedText = []
      
      // Brand patterns
      const brandPatterns = [
        { regex: /\bGAF\b/gi, brand: 'GAF' },
        { regex: /\bTamko\b/gi, brand: 'Tamko' },
        { regex: /\bCertainTeed\b/gi, brand: 'CertainTeed' },
        { regex: /\bOwens[\s\-]*Corning\b/gi, brand: 'Owens Corning' },
        { regex: /\bAtlas\b/gi, brand: 'Atlas' },
        { regex: /\bIKO\b/gi, brand: 'IKO' }
      ]
      
      // Check for brands
      for (const pattern of brandPatterns) {
        if (pattern.regex.test(aiResponse)) {
          brandsOnly.push(pattern.brand)
          extractedText.push(pattern.brand)
        }
      }
      
      // Common product keywords to search for
      const productKeywords = [
        'Heritage', 'Titan', 'StormFighter',
        'Cambridge', 'Dynasty', 'Nordic',
        'Pinnacle', 'StormMaster',
        'Landmark', 
        'Timberline', 'HDZ', 'Ultra',
        'Duration', 'Oakridge', 'TruDefinition'
      ]
      
      // Search for keywords in the response
      for (const keyword of productKeywords) {
        const regex = new RegExp(`\\b${keyword}\\b`, 'gi')
        if (regex.test(aiResponse)) {
          products.push({
            brand: '',
            line: keyword,
            searchTerm: keyword
          })
          extractedText.push(keyword)
        }
      }
      
      extractedData = { products, brandsOnly, extractedText }
    }

    // Validate the extracted data structure
    if (!extractedData.products) {
      extractedData.products = []
    }
    if (!extractedData.brandsOnly) {
      extractedData.brandsOnly = []
    }
    if (!extractedData.extractedText) {
      extractedData.extractedText = []
    }

    console.log('Final extracted data:', extractedData)

    // Query database for matching packages - NOW WITH FUZZY MATCHING
    const matchedPackages = []
    const processedPackageIds = new Set() // Track packages we've already added
    
    if (extractedData.products && extractedData.products.length > 0) {
      for (const product of extractedData.products) {
        console.log('Searching for product:', product)
        
        // Determine search terms
        const searchTerm = product.searchTerm || product.line || ''
        const brandHint = product.brand || ''
        
        if (!searchTerm) continue
        
        // Create variations of search terms for better matching
        const searchVariations = [
          searchTerm,
          searchTerm.toLowerCase(),
          searchTerm.replace(/[\s\-]/g, ''), // Remove spaces and hyphens
        ]
        
        // Strategy 1: If we have a brand, search within that brand first
        if (brandHint) {
          const { data: brandMatches, error: brandError } = await supabase
            .from('packages')
            .select('*')
            .ilike('brand', `%${brandHint}%`)
            .eq('active', true)
          
          if (brandMatches && brandMatches.length > 0) {
            // Filter for products that match our search term
            const relevantMatches = brandMatches.filter(pkg => {
              const pkgLine = pkg.line.toLowerCase()
              const pkgBrand = pkg.brand.toLowerCase()
              
              // Check if any search variation matches
              return searchVariations.some(term => {
                const termLower = term.toLowerCase()
                return (
                  pkgLine.includes(termLower) ||
                  termLower.includes(pkgLine) ||
                  pkgLine.replace(/[\s\-]/g, '').includes(termLower.replace(/[\s\-]/g, ''))
                )
              })
            })
            
            for (const pkg of relevantMatches) {
              if (!processedPackageIds.has(pkg.id)) {
                processedPackageIds.add(pkg.id)
                matchedPackages.push(pkg)
                console.log(`Found brand match: ${pkg.brand} ${pkg.line}`)
              }
            }
          }
        }
        
        // Strategy 2: Search across all packages for line matches (fuzzy)
        // This catches cases where brand wasn't identified or for finding similar products
        const { data: lineMatches, error: lineError } = await supabase
          .from('packages')
          .select('*')
          .eq('active', true)
        
        if (lineMatches && lineMatches.length > 0) {
          // Score each package based on match quality
          const scoredMatches = []
          
          for (const pkg of lineMatches) {
            if (processedPackageIds.has(pkg.id)) continue // Skip if already added
            
            const pkgLine = pkg.line.toLowerCase()
            const pkgBrand = pkg.brand.toLowerCase()
            let score = 0
            
            // Check each search variation
            for (const term of searchVariations) {
              const termLower = term.toLowerCase()
              
              // Exact match in line = highest score
              if (pkgLine === termLower) {
                score = 100
                break
              }
              
              // Line contains search term
              if (pkgLine.includes(termLower)) {
                score = Math.max(score, 80)
              }
              
              // Search term contains line (e.g., "Duration Storm" contains "Duration")
              if (termLower.includes(pkgLine)) {
                score = Math.max(score, 70)
              }
              
              // Check individual words
              const searchWords = termLower.split(/[\s\-]+/).filter(w => w.length > 2)
              const lineWords = pkgLine.split(/[\s\-]+/).filter(w => w.length > 2)
              
              // Count matching words
              const matchingWords = searchWords.filter(word => 
                lineWords.some(lineWord => 
                  lineWord.includes(word) || word.includes(lineWord)
                )
              )
              
              if (matchingWords.length > 0) {
                score = Math.max(score, 50 * (matchingWords.length / searchWords.length))
              }
              
              // Special cases for common variations
              // Duration should match Duration Flex, TruDefinition Duration
              if (termLower === 'duration' && pkgLine.includes('duration')) {
                score = Math.max(score, 90)
              }
              
              // Landmark should match both Landmark and Landmark Pro
              if (termLower === 'landmark' && pkgLine.includes('landmark')) {
                score = Math.max(score, 90)
              }
              
              // Timberline should match Timberline HDZ and Timberline Ultra-HDZ
              if (termLower === 'timberline' && pkgLine.includes('timberline')) {
                score = Math.max(score, 90)
              }
              
              // HDZ should match both Timberline HDZ variants
              if (termLower === 'hdz' && pkgLine.includes('hdz')) {
                score = Math.max(score, 85)
              }
              
              // Titan should match Titan XT
              if (termLower === 'titan' && pkgLine.includes('titan')) {
                score = Math.max(score, 90)
              }
              
              // StormFighter should match StormFighter FLEX
              if (termLower === 'stormfighter' && pkgLine.includes('stormfighter')) {
                score = Math.max(score, 90)
              }
            }
            
            // Add to scored matches if score is high enough
            if (score >= 50) {
              scoredMatches.push({ package: pkg, score })
            }
          }
          
          // Sort by score and add top matches
          scoredMatches.sort((a, b) => b.score - a.score)
          
          // Add matches based on score threshold - ONLY high confidence matches
          for (const match of scoredMatches) {
            if (!processedPackageIds.has(match.package.id) && match.score >= 70) { // Increased threshold
              processedPackageIds.add(match.package.id)
              matchedPackages.push(match.package)
              console.log(`Found fuzzy match (score: ${match.score}): ${match.package.brand} ${match.package.line}`)
              
              // Limit to top 3 matches per search term for focused results
              if (scoredMatches.filter(m => processedPackageIds.has(m.package.id)).length >= 3) {
                break
              }
            }
          }
        }
      }
    }

    // If no specific products were found but we have brand names, get all packages for those brands
    if (matchedPackages.length === 0 && extractedData.brandsOnly && extractedData.brandsOnly.length > 0) {
      console.log('No specific products found, searching by brand names:', extractedData.brandsOnly)
      
      for (const brandName of extractedData.brandsOnly) {
        const { data: brandPackages, error: brandError } = await supabase
          .from('packages')
          .select('*')
          .ilike('brand', brandName)
          .eq('active', true)
          .order('price', { ascending: true })
        
        if (brandPackages && brandPackages.length > 0) {
          console.log(`Found ${brandPackages.length} packages for brand: ${brandName}`)
          
          // Add all packages from this brand
          for (const pkg of brandPackages) {
            if (!processedPackageIds.has(pkg.id)) {
              processedPackageIds.add(pkg.id)
              matchedPackages.push(pkg)
            }
          }
        }
      }
      
      // Update extracted text to indicate brand-level matching
      if (matchedPackages.length > 0) {
        extractedData.extractedText = [
          ...extractedData.extractedText,
          `Showing all ${extractedData.brandsOnly.join(', ')} products`
        ]
      }
    }

    // If still no matches and we have extracted text, try general search (existing code)
    if (matchedPackages.length === 0 && extractedData.extractedText && extractedData.extractedText.length > 0) {
      console.log('No matches found, trying general text search...')
      
      // Get all active packages
      const { data: allPackages } = await supabase
        .from('packages')
        .select('*')
        .eq('active', true)
      
      if (allPackages) {
        // Check if any extracted text matches package names
        for (const text of extractedData.extractedText) {
          const textLower = text.toLowerCase()
          
          const matches = allPackages.filter(pkg => {
            const pkgLine = pkg.line.toLowerCase()
            const pkgBrand = pkg.brand.toLowerCase()
            
            return (
              pkgLine.includes(textLower) ||
              textLower.includes(pkgLine) ||
              pkgBrand.includes(textLower) ||
              textLower.includes(pkgBrand)
            )
          })
          
          for (const pkg of matches) {
            if (!processedPackageIds.has(pkg.id)) {
              processedPackageIds.add(pkg.id)
              matchedPackages.push(pkg)
            }
          }
        }
      }
    }

    // Sort matched packages by price (ascending) for better display
    matchedPackages.sort((a, b) => (a.price || 0) - (b.price || 0))

    console.log('Final results:', {
      extractedProducts: extractedData.extractedText || [],
      matchedPackages: matchedPackages.length,
      packages: matchedPackages.map(p => `${p.brand} ${p.line}`)
    })

    return NextResponse.json({
      extractedProducts: extractedData.extractedText || [],
      matchedPackages: matchedPackages
    })

  } catch (error) {
    console.error('Error in analyze route:', error)
    return NextResponse.json(
      { 
        error: error.message || 'Failed to analyze quote',
        extractedProducts: [],
        matchedPackages: []
      },
      { status: 500 }
    )
  }
}