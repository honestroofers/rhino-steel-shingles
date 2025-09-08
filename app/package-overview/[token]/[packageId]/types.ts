// app/package-overview/[token]/[packageId]/types.ts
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
  images?: string[];
  created_at: string;
  updated_at: string;
  material_warranty_summary?: string;
  material_warranty_full?: string;
  material_warranty_document_url?: string;
  workmanship_warranty_years?: string;
  workmanship_warranty_summary?: string;
  workmanship_warranty_full?: string;
}

export interface PackageProduct {
  product_id: string;
  product_name: string;
  category: string;
  sku?: string;
  unit_of_measure: string;
  price_per_unit?: number;
  brand?: string;
  description?: string;
  video_url?: string;
  image_url?: string;
  why_needed?: string;
}

export interface PackageService {
  service_id: string;
  service_name: string;
  category: string;
  price_per_unit?: number;
  unit_of_measure: string;
}

export interface Quote {
  first_name: string;
  last_name: string;
  street: string;
  city: string;
  state: string;
  zip: string;
}

export interface CostBreakdown {
  material: number;
  labor: number;
  dumpster: number;
  permit: number;
  rooftopDelivery: number;
  projectFee: number;
  total: number;
}