// app/api/admin/upload-roof-report/route.js
import { createClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'
import { isAdminAuthenticated, unauthorizedResponse } from '../auth.js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

export async function POST(request) {
  // Check authentication first
  if (!isAdminAuthenticated(request)) {
    return unauthorizedResponse()
  }

  try {
    const formData = await request.formData()
    const file = formData.get('file')
    const token = formData.get('token')
    const customerName = formData.get('customer_name')

    // DEBUG LOGGING
    console.log('=== API DEBUG INFO ===')
    console.log('Received token:', token)
    console.log('Received customer_name:', customerName)
    console.log('File received:', !!file)
    console.log('File name:', file?.name)
    console.log('File size:', file?.size)
    console.log('======================')

    // Validation
    if (!file || !token) {
      console.log('❌ Missing file or token validation failed')
      return NextResponse.json(
        { error: 'File and token are required' }, 
        { status: 400 }
      )
    }

    if (!customerName) {
      console.log('❌ Missing customer name validation failed')
      return NextResponse.json(
        { error: 'Customer name is required' }, 
        { status: 400 }
      )
    }

    if (file.type !== 'application/pdf') {
      console.log('❌ File type validation failed:', file.type)
      return NextResponse.json(
        { error: 'Only PDF files are allowed' }, 
        { status: 400 }
      )
    }

    if (file.size > 10 * 1024 * 1024) { // 10MB limit
      console.log('❌ File size validation failed:', file.size)
      return NextResponse.json(
        { error: 'File size must be less than 10MB' }, 
        { status: 400 }
      )
    }

    console.log('✅ All validations passed')

    // Verify the quote exists before uploading
    console.log('🔍 Checking if quote exists for token:', token)
    const { data: quoteData, error: quoteError } = await supabase
      .from('quotes')
      .select('id, token')
      .eq('token', token)
      .single()

    console.log('📊 Quote query result:')
    console.log('  - quoteData:', quoteData)
    console.log('  - quoteError:', quoteError)

    if (quoteError || !quoteData) {
      console.log('❌ Quote not found!')
      console.log('  - Error details:', quoteError)
      console.log('  - Data returned:', quoteData)
      return NextResponse.json(
        { error: 'Quote not found' }, 
        { status: 404 }
      )
    }

    console.log('✅ Quote found with ID:', quoteData.id)

    // Create a unique filename with sanitized customer name
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
    const sanitizedCustomerName = customerName.replace(/[^a-zA-Z0-9-_]/g, '_')
    const fileName = `roof-reports/${token}/${sanitizedCustomerName}_${timestamp}.pdf`

    console.log('📁 Generated filename:', fileName)

    // Convert file to buffer for upload
    const fileBuffer = await file.arrayBuffer()
    const buffer = new Uint8Array(fileBuffer)

    console.log('📤 Uploading to Supabase Storage...')

    // Upload to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('roof-reports')
      .upload(fileName, buffer, {
        cacheControl: '3600',
        upsert: false,
        contentType: 'application/pdf'
      })

    if (uploadError) {
      console.error('❌ Storage upload error:', uploadError)
      return NextResponse.json(
        { error: `Failed to upload file to storage: ${uploadError.message}` }, 
        { status: 500 }
      )
    }

    console.log('✅ File uploaded to storage:', uploadData.path)

    // Get the public URL
    const { data: urlData } = supabase.storage
      .from('roof-reports')
      .getPublicUrl(fileName)

    const publicUrl = urlData.publicUrl
    console.log('🔗 Generated public URL:', publicUrl)

    // Update the quote record with the report URL
    console.log('💾 Updating database with report URL...')
    const { data, error } = await supabase
      .from('quotes')
      .update({
        roof_report_url: publicUrl,
        roof_report_uploaded_at: new Date().toISOString(),
        roof_report_filename: fileName
      })
      .eq('token', token)
      .select()

    if (error) {
      console.error('❌ Database update error:', error)
      
      // Cleanup: delete the uploaded file if database update fails
      console.log('🧹 Cleaning up uploaded file...')
      await supabase.storage
        .from('roof-reports')
        .remove([fileName])
        
      return NextResponse.json(
        { error: `Failed to update database: ${error.message}` }, 
        { status: 500 }
      )
    }

    console.log('✅ Database updated successfully')
    console.log(`🎉 Roof report uploaded successfully for token: ${token}`)
    
    return NextResponse.json({ 
      success: true, 
      message: 'Roof report uploaded successfully',
      url: publicUrl,
      filename: fileName
    })

  } catch (error) {
    console.error('💥 API error:', error)
    return NextResponse.json(
      { error: `Internal server error: ${error.message}` }, 
      { status: 500 }
    )
  }
}

// Optional: Add GET method to retrieve existing reports
export async function GET(request) {
  // Check authentication first
  if (!isAdminAuthenticated(request)) {
    return unauthorizedResponse()
  }

  try {
    const { searchParams } = new URL(request.url)
    const token = searchParams.get('token')

    console.log('📥 GET request for token:', token)

    if (!token) {
      return NextResponse.json(
        { error: 'Token is required' }, 
        { status: 400 }
      )
    }

    const { data, error } = await supabase
      .from('quotes')
      .select('roof_report_url, roof_report_uploaded_at, roof_report_filename')
      .eq('token', token)
      .single()

    console.log('📊 GET query result:', { data, error })

    if (error || !data) {
      return NextResponse.json(
        { error: 'Quote not found' }, 
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      data: {
        url: data.roof_report_url,
        uploaded_at: data.roof_report_uploaded_at,
        filename: data.roof_report_filename,
        has_report: !!data.roof_report_url
      }
    })

  } catch (error) {
    console.error('💥 GET API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' }, 
      { status: 500 }
    )
  }
}

// Optional: Add DELETE method to remove reports
export async function DELETE(request) {
  // Check authentication first
  if (!isAdminAuthenticated(request)) {
    return unauthorizedResponse()
  }

  try {
    const { searchParams } = new URL(request.url)
    const token = searchParams.get('token')

    console.log('🗑️ DELETE request for token:', token)

    if (!token) {
      return NextResponse.json(
        { error: 'Token is required' }, 
        { status: 400 }
      )
    }

    // Get the current report info
    const { data: quoteData, error: quoteError } = await supabase
      .from('quotes')
      .select('roof_report_filename')
      .eq('token', token)
      .single()

    if (quoteError || !quoteData || !quoteData.roof_report_filename) {
      console.log('❌ No report found to delete')
      return NextResponse.json(
        { error: 'No report found to delete' }, 
        { status: 404 }
      )
    }

    console.log('🗑️ Deleting file:', quoteData.roof_report_filename)

    // Delete from storage
    const { error: storageError } = await supabase.storage
      .from('roof-reports')
      .remove([quoteData.roof_report_filename])

    if (storageError) {
      console.error('❌ Storage deletion error:', storageError)
    } else {
      console.log('✅ File deleted from storage')
    }

    // Update database to remove report references
    const { error: updateError } = await supabase
      .from('quotes')
      .update({
        roof_report_url: null,
        roof_report_uploaded_at: null,
        roof_report_filename: null
      })
      .eq('token', token)

    if (updateError) {
      console.error('❌ Database update error:', updateError)
      return NextResponse.json(
        { error: 'Failed to update database' }, 
        { status: 500 }
      )
    }

    console.log('✅ Database updated - report references removed')

    return NextResponse.json({
      success: true,
      message: 'Roof report deleted successfully'
    })

  } catch (error) {
    console.error('💥 DELETE API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' }, 
      { status: 500 }
    )
  }
}