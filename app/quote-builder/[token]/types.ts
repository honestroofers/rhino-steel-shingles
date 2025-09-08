// app/quote-builder/[token]/types.ts

export interface CustomerData {
  id: string;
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
  current_issues?: string;
  measurements?: Measurements;
  garage_measurements?: Measurements;
  measurements_ready: boolean;
  has_measurement_issue: boolean;
  measurement_issue_description?: string;
  measurement_issue_admin_response?: string;
  measurement_issue_resolved_at?: string;
  roof_report_url?: string;
  include_garage?: boolean | null;
  garage_choice_made_at?: string;
  replace_skylights?: boolean | null;
  skylight_choice_made_at?: string;
}

export interface Measurements {
  total_square?: string;
  eaves?: string;
  rakes?: string;
  ridges?: string;
  chimneys?: string;
  pipe_boots?: string;
  valleys?: string;
  hips?: string;
  skylights?: string;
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
  wind_rating?: string;
  hail_rating?: string;
  algae_protection?: string;
  est_lifespan?: string;
  created_at: string;
  updated_at: string;
}

export interface Priority {
  id: string;
  title: string;
  icon: any; // LucideIcon type
  description: string;
  color: string;
}

export interface Color {
  name: string;
  hex: string;
}

export interface MeasurementInfo {
  title: string;
  description: string;
}
