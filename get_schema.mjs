import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  'https://nindjcyoudxvijzbltpn.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5pbmRqY3lvdWR4dmlqemJsdHBuIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MTc0MjYyOCwiZXhwIjoyMDY3MzE4NjI4fQ.1yVjOW6TTGpAh_Tk0h4Ihb8XLEq3-7cv_s8Hp-evznQ'
)

async function getTableSchema() {
  console.log('=== GETTING DATABASE SCHEMA ===\n')
  
  try {
    const { data: quotes, error: quotesError } = await supabase
      .from('quotes')
      .select('*')
      .limit(1)
    
    if (quotesError) {
      console.log('Quotes Error:', quotesError.message)
    } else if (quotes && quotes.length > 0) {
      console.log('📋 QUOTES TABLE:')
      console.log('Columns:', Object.keys(quotes[0]).join(', '))
    } else {
      console.log('📋 QUOTES TABLE: exists but has no data')
    }
    
    const { data: packages, error: packagesError } = await supabase
      .from('packages')
      .select('*')
      .limit(1)
    
    if (packagesError) {
      console.log('Packages Error:', packagesError.message)
    } else if (packages && packages.length > 0) {
      console.log('📦 PACKAGES TABLE:')
      console.log('Columns:', Object.keys(packages[0]).join(', '))
    } else {
      console.log('📦 PACKAGES TABLE: exists but has no data')
    }
    
    const { data: products, error: productsError } = await supabase
      .from('products')
      .select('*')
      .limit(1)
    
    if (productsError) {
      console.log('Products Error:', productsError.message)
    } else if (products && products.length > 0) {
      console.log('🔧 PRODUCTS TABLE:')
      console.log('Columns:', Object.keys(products[0]).join(', '))
    } else {
      console.log('🔧 PRODUCTS TABLE: exists but has no data')
    }
    
  } catch (error) {
    console.error('Script error:', error)
  }
}

getTableSchema()
