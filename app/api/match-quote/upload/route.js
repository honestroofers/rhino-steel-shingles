import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

export async function POST(request) {
  try {
    const formData = await request.formData()
    const file = formData.get('file')
    const token = formData.get('token')

    if (!file || !token) {
      return NextResponse.json(
        { error: 'File and token are required' },
        { status: 400 }
      )
    }

    // Create a unique filename
    const timestamp = Date.now()
    const fileExt = file.name.split('.').pop()
    const fileName = `competitor-quotes/${token}/${timestamp}.${fileExt}`

    // Convert file to buffer
    const buffer = await file.arrayBuffer()
    const fileBuffer = Buffer.from(buffer)

    // Upload to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('quote-uploads')
      .upload(fileName, fileBuffer, {
        contentType: file.type,
        upsert: true
      })

    if (uploadError) {
      console.error('Upload error:', uploadError)
      return NextResponse.json(
        { error: 'Failed to upload file' },
        { status: 500 }
      )
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('quote-uploads')
      .getPublicUrl(fileName)

    return NextResponse.json({
      fileUrl: publicUrl,
      fileName: fileName
    })

  } catch (error) {
    console.error('Error in upload:', error)
    return NextResponse.json(
      { error: 'Failed to process upload' },
      { status: 500 }
    )
  }
}