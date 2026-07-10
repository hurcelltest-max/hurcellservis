import { createClient } from '@/utils/supabase/client'
import { Service, Technician } from './service'

const supabase = createClient()

export async function getUserProfile() {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single()
  return data
}

export async function getServices(): Promise<Service[]> {
  const { data, error } = await supabase.from('services').select('*').order('created_at', { ascending: false })
  if (error) {
    console.error('Error fetching services:', error)
    return []
  }
  
  // Transform db records to Service objects
  return data.map(transformServiceFromDb)
}

export async function getServiceById(id: string): Promise<Service | null> {
  const { data, error } = await supabase.from('services').select('*').eq('id', id).single()
  if (error || !data) return null
  return transformServiceFromDb(data)
}

export async function saveService(service: Service) {
  const dbRecord = transformServiceToDb(service)
  const { error } = await supabase.from('services').upsert(dbRecord)
  if (error) throw error
}

export async function getTechnicians(): Promise<Technician[]> {
  const { data, error } = await supabase.from('technicians').select('*').order('name')
  if (error) return []
  return data.map(transformTechnicianFromDb)
}

export async function saveTechnician(tech: Technician) {
  const dbRecord = transformTechnicianToDb(tech)
  const { error } = await supabase.from('technicians').upsert(dbRecord)
  if (error) throw error
}

// History & Photos
export async function getStatusHistory(serviceId: string) {
  const { data } = await supabase.from('status_history').select('*').eq('service_id', serviceId).order('created_at', { ascending: true })
  return data?.map(d => ({ status: d.status, note: d.note, date: new Date(d.created_at).toLocaleString('tr-TR') })) || []
}

export async function addStatusHistory(serviceId: string, status: string, note: string) {
  await supabase.from('status_history').insert({ service_id: serviceId, status, note })
}

export async function getServicePhotos(serviceId: string) {
  const { data } = await supabase.from('service_photos').select('photo_url').eq('service_id', serviceId)
  return data?.map(d => d.photo_url) || []
}

export async function uploadPhoto(serviceId: string, file: File): Promise<string> {
  const fileExt = file.name.split('.').pop()
  const fileName = `${serviceId}/${Math.random()}.${fileExt}`
  const { error: uploadError } = await supabase.storage.from('service_photos').upload(fileName, file)
  if (uploadError) throw uploadError
  
  const { data } = supabase.storage.from('service_photos').getPublicUrl(fileName)
  await supabase.from('service_photos').insert({ service_id: serviceId, photo_url: data.publicUrl })
  return data.publicUrl
}

// Helpers
function transformServiceFromDb(row: any): Service {
  return {
    id: row.id,
    customerName: row.customer_name || '',
    phone: row.customer_phone || '',
    email: row.customer_email || '',
    productType: row.device_type || 'Telefon',
    brand: row.device_brand || 'Apple',
    model: row.device_model || '',
    serial: row.device_serial || '',
    issue: row.issue_description || '',
    condition: row.physical_condition || '',
    accessories: row.accessories || '',
    technicianNotes: row.technician_note || '',
    repairAction: row.action_taken || '',
    salePrice: Number(row.repair_cost || 0),
    laborPrice: Number(row.labor_cost || 0),
    partPrice: Number(row.parts_cost || 0),
    discount: Number(row.discount || 0),
    partCost: Number(row.parts_cost || 0), // mapping approximation based on existing model
    laborCost: Number(row.labor_cost || 0),
    status: row.status as any,
    paymentStatus: row.payment_status as any,
    approvalStatus: 'Onaylandı', // Not in new schema, default
    notes: row.notes || '',
    photos: [], // fetched separately if needed or mapped
    statusHistory: [], // fetched separately if needed
    assignedTechnicianId: row.assigned_technician_id || '',
    assignedTechnicianName: '', 
    assignedTechnicianPhone: '',
    warrantyStartDate: row.warranty_start_date ? new Date(row.warranty_start_date).toLocaleString('tr-TR') : '',
    warrantyEndDate: row.warranty_end_date ? new Date(row.warranty_end_date).toLocaleString('tr-TR') : '',
    warrantyMonths: row.warranty_months || 6,
    warrantyTerms: row.warranty_terms || '',
    isWarrantyReturn: false,
    warrantyParentServiceId: '',
    originalIssue: '',
    completedByTechnicianAt: row.completed_by_technician_at ? new Date(row.completed_by_technician_at).toLocaleString('tr-TR') : '',
    createdAt: new Date(row.created_at).toLocaleString('tr-TR'),
  }
}

function transformServiceToDb(s: Service) {
  // Try to parse TR date strings back to timestamp or use null if invalid
  const parseDate = (d: string) => {
    if (!d) return null
    try {
      const [datePart] = d.split(' ')
      const [day, month, year] = datePart.split('.')
      if (!year) return null
      return new Date(`${year}-${month}-${day}`).toISOString()
    } catch { return null }
  }

  return {
    id: s.id,
    customer_name: s.customerName,
    customer_phone: s.phone,
    customer_email: s.email,
    device_type: s.productType,
    device_brand: s.brand,
    device_model: s.model,
    device_serial: s.serial,
    issue_description: s.issue,
    physical_condition: s.condition,
    accessories: s.accessories,
    technician_note: s.technicianNotes,
    action_taken: s.repairAction,
    repair_cost: s.salePrice,
    parts_cost: s.partCost || s.partPrice,
    payment_status: s.paymentStatus,
    status: s.status,
    assigned_technician_id: s.assignedTechnicianId || null,
    warranty_start_date: parseDate(s.warrantyStartDate),
    warranty_end_date: parseDate(s.warrantyEndDate),
    warranty_months: s.warrantyMonths,
    warranty_terms: s.warrantyTerms,
    completed_by_technician_at: parseDate(s.completedByTechnicianAt),
    updated_at: new Date().toISOString()
  }
}

function transformTechnicianFromDb(row: any): Technician {
  return {
    id: row.id,
    name: row.name || '',
    contactName: row.authorized_person || '',
    phone: row.phone || '',
    whatsapp: row.whatsapp || '',
    email: row.email || '',
    specialty: row.specialty || '',
    address: row.address || '',
    isActive: row.is_active
  }
}

function transformTechnicianToDb(t: Technician) {
  return {
    id: t.id,
    name: t.name,
    authorized_person: t.contactName,
    phone: t.phone,
    whatsapp: t.whatsapp,
    email: t.email,
    specialty: t.specialty,
    address: t.address,
    is_active: t.isActive
  }
}
