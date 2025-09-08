// app/admin/customer/[token]/types.ts
export interface Customer {
  id: string
  created_at: string
  token: string
  email: string
  first_name: string
  last_name: string
  phone: string
  street: string
  city: string
  state: string
  zip: string
  roof_type: string
  urgency: string
  current_issues: string
  measurements_ready: boolean
  measurements: Measurements | null
  garage_measurements: Measurements | null
  has_measurement_issue: boolean
  measurement_issue_description: string | null
  measurement_issue_reported_at: string | null
  measurement_issue_resolved_at: string | null
  measurement_issue_admin_response: string | null
  roof_report_url: string | null
  roof_report_uploaded_at: string | null
  roof_report_filename: string | null
  job_summary?: string
}

export interface Measurements {
  total_square: string
  roof_area_3_to_7: string
  roof_area_8_to_9: string
  roof_area_10_plus: string
  waste_factor: string
  extra_layer: string
  eaves: string
  rakes: string
  ridges: string
  hips: string
  valleys: string
  step: string
  wall: string
  chimneys: string
  chimney_saddles: string
  pipe_boots: string
  new_box_vents: string
  box_vents_to_eliminate: string
  bathroom_vents: string
  kitchen_vents: string
  edge_vent: string
  attic_baffles: string
  skylights: string
  plywood_sheets: string
  planks_1x6: string
  fascia_boards: string
  notes: string
}

export type MeasurementType = 'roof' | 'garage'

export interface MeasurementSectionProps {
  customer: Customer
  type: MeasurementType
  measurements: Measurements
  onMeasurementsChange: (measurements: Measurements) => void
  onSave: () => Promise<void>
  saving: boolean
  defaultOpen?: boolean
}

export interface ReportManagementProps {
  customer: Customer
  onReportUploaded: () => void
  onReportDeleted: () => void
}

export interface CustomerHeaderProps {
  customer: Customer
  onMarkReady: () => void
  onRefresh: () => void
}

export interface IssueAlertProps {
  customer: Customer
  onResolve: () => void
}

export interface ResolveModalProps {
  isOpen: boolean
  customer: Customer
  onClose: () => void
  onResolve: (response: string) => Promise<void>
}