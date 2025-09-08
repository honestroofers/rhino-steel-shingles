// app/quote-review/[token]/types.ts

export interface Quote {
  id: string;
  token: string;
  created_at: string;
  
  // Customer Information
  email: string;
  first_name: string;
  last_name: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  
  // Quote Details
  roof_type: string;
  urgency: string;
  current_issues?: string;
  
  // Measurements
  measurements_ready: boolean;
  measurements?: any;
  garage_measurements?: any;
  
  // User Choices
  include_garage?: boolean;
  garage_choice_made_at?: string;
  replace_skylights?: boolean;
  skylight_choice_made_at?: string;
  selected_package_id?: string;
  color_selections?: Record<string, string>;
  
  // Issues
  has_measurement_issue: boolean;
  measurement_issue_description?: string;
  measurement_issue_reported_at?: string;
  measurement_issue_resolved_at?: string;
  measurement_issue_admin_response?: string;
  
  // Reports
  roof_report_url?: string;
  roof_report_uploaded_at?: string;
  roof_report_filename?: string;
}

export interface Package {
  id: string;
  brand: string;
  line: string;
  price: number;
  warranty: string;
  description?: string;
  features?: string[];
  categories?: string[];
  active: boolean;
  wind_rating?: string;
  hail_rating?: string;
  algae_protection?: string;
  est_lifespan?: string;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  name: string;
  category?: string;
  sku?: string;
  unit_of_measure: string;
  price_per_unit: number;
  brand?: string;
  description?: string;
  video_url?: string;
  image_url?: string;
  parent_product_id?: string;
  color_name?: string;
  is_parent: boolean;
  is_popular: boolean;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Service {
  id: string;
  service_name: string;
  description?: string;
  price_per_unit: number;
  unit_of_measure: string;
  category?: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PackageWithRelations extends Package {
  products: Product[];
  services: Service[];
 material_warranty_summary?: string;
  material_warranty_full?: string;
  workmanship_warranty_years?: string;
  workmanship_warranty_summary?: string;
  workmanship_warranty_full?: string;
}