import * as XLSX from 'xlsx'
import { Service, customerTotal, internalCost, netProfit } from './service'

export function exportServicesToExcel(services: Service[], role: 'ADMIN' | 'TECHNICIAN' | 'CASHIER') {
  let data: any[] = []

  if (role === 'ADMIN' || role === 'CASHIER') {
    data = services.map(s => ({
      'Servis No': s.id,
      'Kayıt Tarihi': s.createdAt,
      'Müşteri Adı': s.customerName,
      'Telefon': s.phone,
      'E-posta': s.email,
      'Marka / Model': `${s.brand} ${s.model}`,
      'Seri/IMEI': s.serial,
      'Arıza': s.issue,
      'Durum': s.status,
      'Ödeme Durumu': s.paymentStatus,
      'Satış (TL)': customerTotal(s),
      ...(role === 'ADMIN' ? {
        'Maliyet (TL)': internalCost(s),
        'Net Kâr (TL)': netProfit(s),
      } : {}),
      'Atanan Teknisyen': s.assignedTechnicianName || '-',
      'Personel Notu': s.notes || '-',
      'Teknisyen Notu': s.technicianNotes || '-'
    }))
  } else if (role === 'TECHNICIAN') {
    data = services.map(s => ({
      'Servis No': s.id,
      'Kayıt Tarihi': s.createdAt,
      'Marka / Model': `${s.brand} ${s.model}`,
      'Seri/IMEI': s.serial,
      'Arıza': s.issue,
      'Fiziki Durum': s.condition,
      'Aksesuarlar': s.accessories,
      'Durum': s.status,
      'Teknisyen Notu': s.technicianNotes || '-'
    }))
  }

  const ws = XLSX.utils.json_to_sheet(data)
  
  // Set column widths
  const colWidths = Object.keys(data[0] || {}).map(key => ({ wch: Math.max(key.length, 15) }))
  ws['!cols'] = colWidths

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, "Servisler")
  
  const dateStr = new Date().toISOString().split('T')[0]
  XLSX.writeFile(wb, `HurCELL_Servisler_${dateStr}.xlsx`)
}
