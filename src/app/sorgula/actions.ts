'use server'

import { createClient } from '@supabase/supabase-js'
import { Service } from '@/lib/service'
import { normalizeService } from '@/lib/service'

// Use Service Role Key to bypass RLS since this is a public endpoint
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function searchService(query: string): Promise<Service | null> {
  const q = query.trim()
  if (!q) return null

  // Clean phone number for searching
  const qPhone = q.replace(/\D/g, '')

  // Build the OR query
  let orQuery = `id.eq."${q}",device_serial.ilike."%${q}%"`
  if (qPhone.length > 5) {
    orQuery += `,customer_phone.ilike."%${qPhone}%"`
  }

  const { data, error } = await supabaseAdmin
    .from('services')
    .select('*, status_history(*), service_photos(photo_url)')
    .or(orQuery)
    .limit(1)
    .single()

  if (error || !data) return null

  // Re-map to Service model
  // Note: Here we are mapping from DB directly instead of using api.ts because we used supabaseAdmin
  const parseDate = (dStr: string) => dStr ? new Date(dStr).toLocaleString('tr-TR') : ''

  const mappedData = {
    id: data.id,
    customerName: data.customer_name || '',
    phone: data.customer_phone || '',
    email: data.customer_email || '',
    productType: data.device_type || 'Telefon',
    brand: data.device_brand || 'Apple',
    model: data.device_model || '',
    serial: data.device_serial || '',
    issue: data.issue_description || '',
    condition: data.physical_condition || '',
    accessories: data.accessories || '',
    technicianNotes: data.technician_note || '',
    repairAction: data.action_taken || '',
    salePrice: Number(data.repair_cost || 0),
    laborPrice: Number(data.labor_cost || 0),
    partPrice: Number(data.parts_cost || 0),
    discount: Number(data.discount || 0),
    status: data.status as any,
    paymentStatus: data.payment_status as any,
    approvalStatus: 'Onaylandı' as 'Onaylandı',
    notes: data.notes || '',
    createdAt: parseDate(data.created_at),
    warrantyStartDate: parseDate(data.warranty_start_date),
    warrantyEndDate: parseDate(data.warranty_end_date),
    warrantyMonths: data.warranty_months || 6,
    warrantyTerms: data.warranty_terms || '',
    statusHistory: (data.status_history || []).map((h: any) => ({
      status: h.status,
      note: h.note,
      date: parseDate(h.created_at)
    })).sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime()),
    photos: (data.service_photos || []).map((p: any) => p.photo_url)
  }

  return normalizeService(mappedData)
}

export async function approveQuote(id: string, approved: boolean) {
  // Demo action
  return true
}

export async function payService(id: string) {
  // Demo action
  return true
}
