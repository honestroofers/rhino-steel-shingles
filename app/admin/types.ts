// app/admin/types.ts
export interface Quote {
  id: string;
  created_at: string;
  token: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  roof_type: string;
  urgency: string;
  current_issues: string;
  measurements_ready: boolean;
  measurements?: any;
  has_measurement_issue: boolean;
  measurement_issue_description?: string;
  measurement_issue_reported_at?: string;
  measurement_issue_resolved_at?: string;
  measurement_issue_admin_response?: string;
  roof_report_url?: string;
  roof_report_uploaded_at?: string;
  roof_report_filename?: string;
  
  // New tracking fields
  inspection_scheduled_at?: string;
  quote_sent_at?: string;
  last_opened_at?: string;
  last_contact_at?: string;
  last_contact_type?: string; // 'note' | 'sms' | 'call' | 'email'
}

export interface Package {
  id: string;
  brand: string;
  line: string;
  price: number;
  warranty: string;
  description: string;
  features: string[];
  categories: string[];
  active: boolean;
  wind_rating: string;
  hail_rating: string;
  algae_protection: string;
  est_lifespan: string;
  created_at: string;
  updated_at: string;
  // New warranty fields
  material_warranty_summary?: string;
  material_warranty_full?: string;
  material_warranty_document_url?: string;
  workmanship_warranty_years?: string;
  workmanship_warranty_summary?: string;
  workmanship_warranty_full?: string;
  images?: string[];
}

export interface Product {
  id: string;
  name: string;
  category: string;
  sku: string;
  unit_of_measure: string;
  price_per_unit: number;
  brand: string;
  description: string;
  video_url?: string;
  image_url?: string;  // Added this field
  active: boolean;
  parent_product_id?: string | null;  // Add this
  color_name?: string;                // Add this
  is_parent?: boolean;   
  created_at: string;
  updated_at: string;
  why_needed?: string;
  coverage_per_unit?: number;
}

export interface Service {
  id: string;
  service_name: string;
  description: string;
  price_per_unit: number;
  unit_of_measure: string;
  category: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PackageProduct {
  id: string;
  package_id: string;
  product_id: string;
  products: Product;
}

export interface PackageService {
  id: string;
  package_id: string;
  service_id: string;
  services: Service;
}