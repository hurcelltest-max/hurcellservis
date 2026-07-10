export type Status =
  | 'Kayıt Alındı'
  | 'İnceleniyor'
  | 'Ekran Değişimi Yapılıyor'
  | 'Parça Bekleniyor'
  | 'Onarımda'
  | 'Yapıldı'
  | 'Teslim Alınabilir'
  | 'Teslim Edildi'
  | 'İptal'

export type PaymentStatus = 'Ödenmedi' | 'Ödeme Bekliyor' | 'Ödendi'
export type ApprovalStatus = 'Onay Bekliyor' | 'Onaylandı' | 'Reddedildi'

export type StatusHistoryItem = {
  status: string
  note: string
  date: string
}

export type Service = {
  id: string
  customerName: string
  phone: string
  email: string
  productType: string
  brand: string
  model: string
  serial: string
  issue: string
  condition: string
  accessories: string
  salePrice: number
  laborPrice: number
  partPrice: number
  discount: number
  partCost: number
  laborCost: number
  status: Status
  paymentStatus: PaymentStatus
  approvalStatus: ApprovalStatus
  notes: string
  photos: string[]
  createdAt: string
  
  // New fields
  statusHistory: StatusHistoryItem[]
  technicianNotes: string
  repairAction: string
  completedByTechnicianAt: string
  
  assignedTechnicianId: string
  assignedTechnicianName: string
  assignedTechnicianPhone: string

  // Warranty fields
  warrantyStartDate: string
  warrantyEndDate: string
  warrantyMonths: number
  warrantyTerms: string
  isWarrantyReturn: boolean
  warrantyParentServiceId: string
  originalIssue: string
}

export const statuses: Status[] = [
  'Kayıt Alındı',
  'İnceleniyor',
  'Ekran Değişimi Yapılıyor',
  'Parça Bekleniyor',
  'Onarımda',
  'Yapıldı',
  'Teslim Alınabilir',
  'Teslim Edildi',
  'İptal',
]

export const paymentStatuses: PaymentStatus[] = ['Ödenmedi', 'Ödeme Bekliyor', 'Ödendi']
export const approvalStatuses: ApprovalStatus[] = ['Onay Bekliyor', 'Onaylandı', 'Reddedildi']

export const deviceModels: Record<string, string[]> = {
  Apple: ['iPhone 11', 'iPhone 12', 'iPhone 13', 'iPhone 14', 'iPhone 15', 'iPhone 16', 'iPad', 'MacBook Air', 'MacBook Pro'],
  Samsung: ['Galaxy A15', 'Galaxy A25', 'Galaxy A35', 'Galaxy A55', 'Galaxy S22', 'Galaxy S23', 'Galaxy S24'],
  Xiaomi: ['Redmi Note 11', 'Redmi Note 12', 'Redmi Note 13', 'Poco X3', 'Poco X5'],
  Huawei: ['P30', 'P40', 'Mate 20', 'Mate 40', 'Nova 9'],
  Oppo: ['A16', 'A54', 'A74', 'Reno 6', 'Reno 8'],
  Lenovo: ['IdeaPad', 'ThinkPad', 'Yoga', 'Legion'],
  HP: ['Pavilion', 'ProBook', 'EliteBook', 'Victus', 'LaserJet', 'DeskJet'],
  Asus: ['VivoBook', 'ZenBook', 'ROG', 'TUF'],
  Epson: ['EcoTank', 'WorkForce', 'L Series'],
  Canon: ['Pixma', 'i-SENSYS', 'Maxify'],
  Brother: ['DCP', 'MFC', 'HL Series'],
  Diğer: ['Diğer'],
}

export const brands = Object.keys(deviceModels)

export type Technician = {
  id: string
  name: string
  contactName: string
  phone: string
  whatsapp: string
  email: string
  specialty: string
  address: string
  isActive: boolean
}

export const defaultTechnicians: Technician[] = [
  { id: "t1", name: "Varsayılan Teknik Servis", contactName: "", phone: "905xxxxxxxxx", whatsapp: "905xxxxxxxxx", email: "", specialty: "Genel Servis", address: "", isActive: true },
  { id: "t2", name: "Ekran Değişim Servisi", contactName: "", phone: "905xxxxxxxxx", whatsapp: "905xxxxxxxxx", email: "", specialty: "Ekran / Cam", address: "", isActive: true },
  { id: "t3", name: "Bilgisayar Servisi", contactName: "", phone: "905xxxxxxxxx", whatsapp: "905xxxxxxxxx", email: "", specialty: "Laptop / PC", address: "", isActive: true },
  { id: "t4", name: "Yazıcı Servisi", contactName: "", phone: "905xxxxxxxxx", whatsapp: "905xxxxxxxxx", email: "", specialty: "Yazıcı", address: "", isActive: true }
]

export const emptyForm: Omit<Service, 'id' | 'createdAt' | 'statusHistory'> = {
  customerName: '',
  phone: '',
  email: '',
  productType: 'Telefon',
  brand: 'Apple',
  model: 'iPhone 11',
  serial: '',
  issue: '',
  condition: '',
  accessories: '',
  salePrice: 0,
  laborPrice: 0,
  partPrice: 0,
  discount: 0,
  partCost: 0,
  laborCost: 0,
  status: 'Kayıt Alındı',
  paymentStatus: 'Ödenmedi',
  approvalStatus: 'Onay Bekliyor',
  notes: '',
  photos: [],
  technicianNotes: '',
  repairAction: '',
  completedByTechnicianAt: '',
  assignedTechnicianId: '',
  assignedTechnicianName: '',
  assignedTechnicianPhone: '',
  warrantyStartDate: '',
  warrantyEndDate: '',
  warrantyMonths: 6,
  warrantyTerms: 'Garanti yalnızca yapılan işlem ve aynı arıza için geçerlidir. Kullanıcı hatası, sıvı teması, darbe, kırık, farklı arıza ve yetkisiz müdahale garanti kapsamı dışındadır.',
  isWarrantyReturn: false,
  warrantyParentServiceId: '',
  originalIssue: ''
}

export function normalizeService(s: Partial<Service>): Service {
  const currentStatus = (s.status as Status) || 'Kayıt Alındı'
  const currentCreatedAt = s.createdAt || new Date().toLocaleString('tr-TR')
  
  const history = Array.isArray(s.statusHistory) && s.statusHistory.length > 0
    ? s.statusHistory
    : [{ status: currentStatus, note: "Sistem güncelledi (eski kayıt aktarımı)", date: currentCreatedAt }]

  return {
    id: s.id || 'HRC-2026-0000',
    customerName: s.customerName || '',
    phone: s.phone || '',
    email: s.email || '',
    productType: s.productType || 'Telefon',
    brand: s.brand || 'Apple',
    model: s.model || 'iPhone 11',
    serial: s.serial || '',
    issue: s.issue || '',
    condition: s.condition || '',
    accessories: s.accessories || '',
    salePrice: Number(s.salePrice || 0),
    laborPrice: Number(s.laborPrice || 0),
    partPrice: Number(s.partPrice || 0),
    discount: Number(s.discount || 0),
    partCost: Number(s.partCost || 0),
    laborCost: Number(s.laborCost || 0),
    status: currentStatus,
    paymentStatus: (s.paymentStatus as PaymentStatus) || 'Ödenmedi',
    approvalStatus: (s.approvalStatus as ApprovalStatus) || 'Onay Bekliyor',
    notes: s.notes || '',
    photos: Array.isArray(s.photos) ? s.photos : [],
    createdAt: currentCreatedAt,
    statusHistory: history,
    technicianNotes: s.technicianNotes || '',
    repairAction: s.repairAction || '',
    completedByTechnicianAt: s.completedByTechnicianAt || '',
    assignedTechnicianId: s.assignedTechnicianId || '',
    assignedTechnicianName: s.assignedTechnicianName || '',
    assignedTechnicianPhone: s.assignedTechnicianPhone || '',
    warrantyStartDate: s.warrantyStartDate || '',
    warrantyEndDate: s.warrantyEndDate || '',
    warrantyMonths: typeof s.warrantyMonths === 'number' ? s.warrantyMonths : 6,
    warrantyTerms: s.warrantyTerms || 'Garanti yalnızca yapılan işlem ve aynı arıza için geçerlidir. Kullanıcı hatası, sıvı teması, darbe, kırık, farklı arıza ve yetkisiz müdahale garanti kapsamı dışındadır.',
    isWarrantyReturn: !!s.isWarrantyReturn,
    warrantyParentServiceId: s.warrantyParentServiceId || '',
    originalIssue: s.originalIssue || ''
  }
}

export function customerTotal(s: Pick<Service, 'salePrice' | 'laborPrice' | 'partPrice' | 'discount'>) {
  const salePrice = typeof s.salePrice === 'number' ? s.salePrice : undefined;
  if (salePrice !== undefined) {
    return Math.max(0, salePrice)
  }
  return Math.max(0, (s.laborPrice || 0) + (s.partPrice || 0) - (s.discount || 0))
}

export function internalCost(s: Pick<Service, 'partCost' | 'laborCost'>) {
  return (s.partCost || 0) + (s.laborCost || 0)
}

export function netProfit(s: Service) {
  return customerTotal(s) - internalCost(s)
}

export function cleanPhone(phone: string) {
  return phone.replace(/\D/g, '')
}

export function addMonthsToDateString(dateStr: string, months: number): string {
  if (!dateStr) return ''
  try {
    const [datePart, timePart] = dateStr.split(' ')
    const [day, month, year] = datePart.split('.')
    const d = new Date(Number(year), Number(month) - 1, Number(day))
    d.setMonth(d.getMonth() + months)
    
    const newDay = String(d.getDate()).padStart(2, '0')
    const newMonth = String(d.getMonth() + 1).padStart(2, '0')
    const newYear = d.getFullYear()
    
    return `${newDay}.${newMonth}.${newYear} ${timePart || '00:00:00'}`
  } catch (e) {
    return ''
  }
}

export function getWarrantyStatus(startDate: string, endDate: string): 'Devam Ediyor' | 'Süresi Doldu' | 'Henüz Başlamadı' {
  if (!startDate || !endDate) return 'Henüz Başlamadı'
  
  try {
    const parseDate = (dStr: string) => {
      const [datePart] = dStr.split(' ')
      const [day, month, year] = datePart.split('.')
      return new Date(Number(year), Number(month) - 1, Number(day)).getTime()
    }
    
    const start = parseDate(startDate)
    const end = parseDate(endDate)
    const now = new Date().getTime()
    
    if (now < start) return 'Henüz Başlamadı'
    if (now > end) return 'Süresi Doldu'
    return 'Devam Ediyor'
  } catch (e) {
    return 'Henüz Başlamadı'
  }
}
