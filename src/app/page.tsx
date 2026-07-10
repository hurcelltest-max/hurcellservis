'use client'

import { useEffect, useMemo, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import {
  Service, Status, PaymentStatus, ApprovalStatus,
  statuses, paymentStatuses, approvalStatuses,
  brands, deviceModels, emptyForm, normalizeService,
  customerTotal, internalCost, netProfit, cleanPhone,
  Technician, addMonthsToDateString, getWarrantyStatus
} from '../lib/service'
import { getServices, saveService, getTechnicians, getUserProfile } from '../lib/api'
import { logout } from './login/actions'
import MigrationButton from '@/components/MigrationButton'
import QrScannerModal from '@/components/QrScannerModal'
import { exportServicesToExcel } from '../lib/export'
import { printLabel } from '../lib/print'

function customerTotalFromForm(s: Partial<Service>) {
  const salePrice = typeof s.salePrice === 'number' ? s.salePrice : undefined;
  if (salePrice !== undefined) {
    return Math.max(0, salePrice)
  }
  return Math.max(0, (s.laborPrice || 0) + (s.partPrice || 0) - (s.discount || 0))
}

function ensureWarrantyDates(s: Service, newStatus: Status): Partial<Service> {
  if ((newStatus === 'Yapıldı' || newStatus === 'Teslim Alınabilir') && !s.warrantyStartDate) {
    const nowStr = new Date().toLocaleString('tr-TR')
    return {
      warrantyStartDate: nowStr,
      warrantyEndDate: addMonthsToDateString(nowStr, s.warrantyMonths)
    }
  }
  return {}
}

export default function Home() {
  const [userRole, setUserRole] = useState<'ADMIN' | 'TECHNICIAN' | 'CASHIER' | null>(null)
  const [loading, setLoading] = useState(true)
  const [services, setServices] = useState<Service[]>([])
  const [techniciansList, setTechniciansList] = useState<Technician[]>([])
  const [form, setForm] = useState(emptyForm)
  const [search, setSearch] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [selected, setSelected] = useState<Service | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [scannerTarget, setScannerTarget] = useState<'search' | 'imei' | null>(null)

  useEffect(() => {
    async function loadData() {
      try {
        const profile = await getUserProfile()
        if (profile) setUserRole(profile.role)

        const [fetchedServices, fetchedTechs] = await Promise.all([
          getServices(),
          getTechnicians()
        ])
        setServices(fetchedServices)
        setTechniciansList(fetchedTechs)
      } catch (err) {
        console.error('Data loading error', err)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  const isAdmin = userRole === 'ADMIN'
  const isCashier = userRole === 'CASHIER'

  const stats = useMemo(() => ({
    total: services.length,
    waiting: services.filter(s => ['Kayıt Alındı', 'İnceleniyor'].includes(s.status)).length,
    repair: services.filter(s => ['Onarımda', 'Ekran Değişimi Yapılıyor', 'Parça Bekleniyor'].includes(s.status)).length,
    ready: services.filter(s => ['Yapıldı', 'Teslim Alınabilir'].includes(s.status)).length,
    paid: services.filter(s => s.paymentStatus === 'Ödendi').length,
    income: services.reduce((a, s) => a + customerTotal(s), 0),
    cost: services.reduce((a, s) => a + internalCost(s), 0),
    profit: services.reduce((a, s) => a + netProfit(s), 0),
  }), [services])

  const filtered = services.filter(s => {
    const matchesSearch = `${s.id} ${s.customerName} ${s.phone} ${s.brand} ${s.model} ${s.serial} ${s.issue} ${s.status}`
      .toLowerCase()
      .includes(search.toLowerCase())

    let matchesDate = true
    if (startDate || endDate) {
      try {
        const dateStr = s.createdAt.split(' ')[0].split('.')
        if (dateStr.length === 3) {
          const d = new Date(`${dateStr[2]}-${dateStr[1]}-${dateStr[0]}T12:00:00`)
          if (startDate) {
            const sd = new Date(`${startDate}T00:00:00`)
            if (d < sd) matchesDate = false
          }
          if (endDate) {
            const ed = new Date(`${endDate}T23:59:59`)
            if (d > ed) matchesDate = false
          }
        }
      } catch(e) {}
    }

    return matchesSearch && matchesDate
  })

  const possibleOldRecords = services.filter(s => {
    const name = form.customerName.toLowerCase().trim()
    const phone = cleanPhone(form.phone)
    const serial = form.serial.toLowerCase().trim()
    if (!name && !phone && !serial) return false

    return (
      (name.length >= 3 && s.customerName.toLowerCase().includes(name)) ||
      (phone.length >= 5 && cleanPhone(s.phone).includes(phone)) ||
      (serial.length >= 4 && s.serial.toLowerCase().includes(serial))
    )
  })

  async function handleSaveService() {
    if (!form.customerName || !form.phone || !form.issue) {
      alert('Müşteri adı, telefon ve arıza açıklaması zorunlu.')
      return
    }
    
    setSaving(true)
    const now = new Date().toLocaleString('tr-TR')

    try {
      if (editingId) {
        const oldService = services.find(s => s.id === editingId)
        let history = oldService?.statusHistory || []
        if (oldService && oldService.status !== form.status) {
          history = [...history, { status: form.status, note: 'Yönetici durumu güncelledi', date: now }]
        }

        const updated: Service = {
          ...normalizeService({ ...form }),
          id: editingId,
          createdAt: selected?.createdAt || now,
          statusHistory: history,
          ...ensureWarrantyDates(form as Service, form.status)
        }

        await saveService(updated)
        setServices(services.map(s => s.id === editingId ? updated : s))
        setSelected(updated)
        setEditingId(null)
        setForm(emptyForm)
      } else {
        const year = new Date().getFullYear()
        // generate a robust ID based on timestamp and random string
        const nextNo = String(services.length + 1).padStart(4, '0')
        const newId = `HRC-${year}-${nextNo}-${Math.floor(Math.random()*1000)}`
        
        const newService: Service = {
          ...normalizeService({ ...form }),
          id: newId,
          createdAt: now,
          statusHistory: [{ status: form.status, note: 'Servis kaydı oluşturuldu', date: now }],
          ...ensureWarrantyDates(form as Service, form.status)
        }

        await saveService(newService)
        setServices([newService, ...services])
        setSelected(newService)
        setForm(emptyForm)
      }
    } catch (e) {
      console.error(e)
      alert("Kaydedilirken bir hata oluştu.")
    } finally {
      setSaving(false)
    }
  }

  function startEdit(s: Service) {
    setEditingId(s.id)
    setSelected(s)
    setForm({
      customerName: s.customerName,
      phone: s.phone,
      email: s.email,
      productType: s.productType,
      brand: s.brand,
      model: s.model,
      serial: s.serial,
      issue: s.issue,
      condition: s.condition,
      accessories: s.accessories,
      salePrice: s.salePrice,
      laborPrice: s.laborPrice,
      partPrice: s.partPrice,
      discount: s.discount,
      partCost: s.partCost,
      laborCost: s.laborCost,
      status: s.status,
      paymentStatus: s.paymentStatus,
      approvalStatus: s.approvalStatus,
      notes: s.notes,
      photos: s.photos,
      technicianNotes: s.technicianNotes,
      repairAction: s.repairAction,
      completedByTechnicianAt: s.completedByTechnicianAt,
      assignedTechnicianId: s.assignedTechnicianId,
      assignedTechnicianName: s.assignedTechnicianName,
      assignedTechnicianPhone: s.assignedTechnicianPhone,
      warrantyStartDate: s.warrantyStartDate,
      warrantyEndDate: s.warrantyEndDate,
      warrantyMonths: s.warrantyMonths,
      warrantyTerms: s.warrantyTerms,
      isWarrantyReturn: s.isWarrantyReturn,
      warrantyParentServiceId: s.warrantyParentServiceId,
      originalIssue: s.originalIssue
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function deleteService(s: Service) {
    if (!isAdmin) return alert("Buna yetkiniz yok.")
    if (!confirm(`${s.id} numaralı servis kaydı silinsin mi? (Supabase'den silme işlemi API layer gerektirir, şimdilik sadece UI'dan kaldırılıyor)`)) return
    // Note: Actual DB deletion should be added to API.ts, left out for safety
    setServices(services.filter(item => item.id !== s.id))
    if (selected?.id === s.id) setSelected(null)
  }

  async function updateSelected<K extends keyof Service>(key: K, value: Service[K]) {
    if (!selected) return
    if (isCashier && key !== 'status' && key !== 'paymentStatus') {
      return alert("Kasiyer sadece ödeme durumunu ve teslim edildi durumunu değiştirebilir.")
    }
    
    let history = selected.statusHistory
    if (key === 'status' && selected.status !== value) {
      history = [...history, { status: String(value), note: 'Durum güncellendi', date: new Date().toLocaleString('tr-TR') }]
    }

    const warrantyUpdates = key === 'status' ? ensureWarrantyDates(selected, value as Status) : {}
    const updated = { ...selected, [key]: value, statusHistory: history, ...warrantyUpdates }
    
    try {
      await saveService(updated)
      setSelected(updated)
      setServices(services.map(s => s.id === selected.id ? updated : s))
    } catch (e) {
      alert("Hata oluştu.")
    }
  }

  async function makeReadyForPickup(s: Service) {
    if (!selected) return
    const now = new Date().toLocaleString('tr-TR')
    const history = [...s.statusHistory, { status: 'Teslim Alınabilir', note: 'Cihaz teslimata hazır işaretledi', date: now }]
    const updated: Service = { ...s, status: 'Teslim Alınabilir', statusHistory: history, ...ensureWarrantyDates(s, 'Teslim Alınabilir') }
    try {
      await saveService(updated)
      setSelected(updated)
      setServices(services.map(item => item.id === s.id ? updated : item))
    } catch {
      alert("Hata.")
    }
  }

  function selectDetail(s: Service) {
    setSelected(s)
    setTimeout(() => {
      document.getElementById('service-detail')?.scrollIntoView({ behavior: 'smooth' })
    }, 100)
  }

  function updateBrand(brand: string) {
    setForm({ ...form, brand, model: deviceModels[brand]?.[0] || 'Diğer' })
  }

  function handleTechnicianSelect(e: React.ChangeEvent<HTMLSelectElement>) {
    const techId = e.target.value
    if (!techId) {
      setForm({ ...form, assignedTechnicianId: '', assignedTechnicianName: '', assignedTechnicianPhone: '' })
      return
    }
    const tech = techniciansList.find(t => t.id === techId)
    if (tech) {
      setForm({ ...form, assignedTechnicianId: tech.id, assignedTechnicianName: tech.name, assignedTechnicianPhone: tech.whatsapp || tech.phone })
    }
  }

  function whatsappLink(s: Service) {
    const phone = cleanPhone(s.phone).replace(/^0/, '90')
    let msg = `Merhaba ${s.customerName}, HürCELL servis kaydınız güncellendi. Servis No: ${s.id}. Durum: ${s.status}.`
    if (s.status === 'Teslim Alınabilir') {
      msg = `Merhaba ${s.customerName}, ${s.id} numaralı cihazınızın işlemi tamamlandı. Cihazınızı HürCELL'den teslim alabilirsiniz. Ödenecek tutar: ${customerTotal(s)} TL.\n\nSorgulama: https://hurcell.tr/sorgula?servis=${s.id}`
    } else {
      msg += ` Tutar: ${customerTotal(s)} TL. Sorgulama: https://hurcell.tr/sorgula?servis=${s.id}`
    }
    return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`
  }

  function technicianWhatsappLink(s: Service) {
    if (!s.assignedTechnicianPhone) return '#'
    const phone = cleanPhone(s.assignedTechnicianPhone).replace(/^0/, '90')
    const msg = `Merhaba, sana yeni bir cihaz atadık.
Servis No: ${s.id}
Cihaz: ${s.brand} ${s.model}
Arıza: ${s.issue}

Detayları görüntülemek ve cihazı teslim aldığında durumunu güncellemek için lütfen atölye ekranına giriş yap:
https://hurcell.tr/teknisyen?servis=${s.id}

Kolay gelsin!`
    return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`
  }

  if (loading) return <div className="p-10 text-center">Yükleniyor...</div>

  return (
    <main className="p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <header className="bg-white rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4 print:hidden">
          <div>
            <h1 className="text-3xl font-bold">Yönetim Paneli</h1>
            <p className="text-slate-500">
              {isAdmin ? 'Yönetici - Tam Yetkili' : 'Kasiyer - Sınırlı Yetki'}
            </p>
          </div>
          <div className="flex gap-2">
            {isAdmin && <MigrationButton />}
            {isAdmin && <a href="/teknisyenler" className="bg-slate-100 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-slate-200">Teknisyen Listesi</a>}
            {isAdmin && <a href="/teknisyen" className="bg-slate-100 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-slate-200">Atölye Ekranı</a>}
            {isAdmin && (
              <button onClick={() => exportServicesToExcel(filtered, 'ADMIN')} className="bg-green-100 text-green-700 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-green-200">
                Excel'e Aktar
              </button>
            )}
            <button onClick={() => logout()} className="bg-red-50 text-red-600 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-red-100">Çıkış Yap</button>
          </div>
        </header>

        <section className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3 print:hidden">
          {[
            ['Toplam', stats.total],
            ['Bekleyen', stats.waiting],
            ['Tamirde', stats.repair],
            ['Hazır', stats.ready],
            ['Ödenen', stats.paid],
          ].map(([label, value]) => (
            <div key={label} className="bg-white p-4 rounded-2xl shadow-sm">
              <p className="text-sm text-slate-500">{label}</p>
              <p className="text-2xl font-bold">{value}</p>
            </div>
          ))}
          {isAdmin && (
            <>
              <div className="bg-white p-4 rounded-2xl shadow-sm"><p className="text-sm text-slate-500">Ciro</p><p className="text-2xl font-bold">{stats.income}</p></div>
              <div className="bg-white p-4 rounded-2xl shadow-sm"><p className="text-sm text-slate-500">Maliyet</p><p className="text-2xl font-bold">{stats.cost}</p></div>
              <div className="bg-white p-4 rounded-2xl shadow-sm"><p className="text-sm text-slate-500">Net Kâr</p><p className="text-2xl font-bold">{stats.profit}</p></div>
            </>
          )}
        </section>

        <section className={`grid lg:grid-cols-3 gap-6 print:hidden ${selected && !editingId ? 'hidden' : ''}`}>
          {isAdmin && (
            <div className="bg-white rounded-2xl p-5 shadow-sm">
              <h2 className="text-xl font-bold mb-4">{editingId ? `Servis Kaydını Düzenle: ${editingId}` : 'Yeni Servis Kaydı'}</h2>

              <div className="space-y-3">
                <Input label="Müşteri adı soyadı" value={form.customerName} onChange={v => setForm({ ...form, customerName: v })} />
                <Input label="Telefon / WhatsApp" value={form.phone} onChange={v => setForm({ ...form, phone: v })} />
                <Input label="E-posta" value={form.email} onChange={v => setForm({ ...form, email: v })} />

                <select value={form.productType} onChange={e => setForm({ ...form, productType: e.target.value })} className="input">
                  <option>Telefon</option><option>Tablet</option><option>Bilgisayar</option><option>Yazıcı</option><option>Yazılım</option><option>Diğer</option>
                </select>

                <input 
                  list="brand-list"
                  value={form.brand} 
                  onChange={e => updateBrand(e.target.value)} 
                  placeholder="Marka Seçin veya Yazın (Örn: Apple)"
                  className="input"
                />
                <datalist id="brand-list">
                  {brands.map(b => <option key={b} value={b} />)}
                </datalist>

                <input 
                  list="model-list"
                  value={form.model} 
                  onChange={e => setForm({ ...form, model: e.target.value })} 
                  placeholder="Model Seçin veya Yazın (Örn: iPhone 17)"
                  className="input"
                />
                <div className="flex flex-col">
                  <label className="text-sm font-semibold mb-1 text-slate-700">IMEI / Seri No</label>
                  <div className="flex gap-2">
                    <input 
                      value={form.serial} 
                      onChange={e => setForm({ ...form, serial: e.target.value })} 
                      placeholder="Varsa cihazın seri numarası veya IMEI" 
                      className="input flex-1" 
                    />
                    <button onClick={(e) => { e.preventDefault(); setScannerTarget('imei'); }} className="bg-slate-800 text-white px-3 py-2 rounded-xl text-sm font-semibold hover:bg-slate-700 whitespace-nowrap">
                      📷 Okut
                    </button>
                  </div>
                </div>
                <datalist id="model-list">
                  {(deviceModels[form.brand] || []).map(m => <option key={m} value={m} />)}
                  <option value="Diğer" />
                </datalist>

                <Input label="Fiziki durum" value={form.condition} onChange={v => setForm({ ...form, condition: v })} />
                <Input label="Teslim alınan aksesuarlar" value={form.accessories} onChange={v => setForm({ ...form, accessories: v })} />
                <textarea placeholder="Arıza açıklaması" value={form.issue} onChange={e => setForm({ ...form, issue: e.target.value })} className="input min-h-20" />

                <div className="rounded-xl border p-3 space-y-2 bg-slate-50">
                  <p className="font-bold text-sm">Servis / Teknisyen Seç</p>
                  <select value={form.assignedTechnicianId} onChange={handleTechnicianSelect} className="input">
                    <option value="">-- Teknisyen Seçiniz --</option>
                    {techniciansList.filter(t => t.isActive).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </div>

                <div className="rounded-xl border p-3 space-y-2 bg-blue-50">
                  <p className="font-bold text-sm">Müşteriye Yansıtılacak Ücret</p>
                  <NumberInput label="Servis satış tutarı" value={form.salePrice} onChange={v => setForm({ ...form, salePrice: v })} />
                </div>

                <div className="rounded-xl border p-3 space-y-2 bg-amber-50">
                  <p className="font-bold text-sm">Sadece Bizim Göreceğimiz Maliyet</p>
                  <NumberInput label="Parça maliyeti" value={form.partCost} onChange={v => setForm({ ...form, partCost: v })} />
                  <NumberInput label="İşçilik maliyeti" value={form.laborCost} onChange={v => setForm({ ...form, laborCost: v })} />
                </div>

                <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value as Status })} className="input">
                  {statuses.map(s => <option key={s}>{s}</option>)}
                </select>

                <select value={form.paymentStatus} onChange={e => setForm({ ...form, paymentStatus: e.target.value as PaymentStatus })} className="input">
                  {paymentStatuses.map(s => <option key={s}>{s}</option>)}
                </select>

                <select value={form.approvalStatus} onChange={e => setForm({ ...form, approvalStatus: e.target.value as ApprovalStatus })} className="input">
                  {approvalStatuses.map(s => <option key={s}>{s}</option>)}
                </select>

                <textarea placeholder="Personel notu / açıklama" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} className="input min-h-20" />

                <button onClick={handleSaveService} disabled={saving} className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold disabled:opacity-50">
                  {saving ? 'Kaydediliyor...' : (editingId ? 'Değişiklikleri Kaydet' : 'Servis Kaydı Oluştur')}
                </button>

                {editingId && (
                  <button onClick={() => { setEditingId(null); setForm(emptyForm) }} className="w-full bg-slate-200 text-slate-800 py-3 rounded-xl font-semibold mt-2">
                    Düzenlemeyi İptal Et
                  </button>
                )}
              </div>
            </div>
          )}

          <div className={`bg-white rounded-2xl p-5 shadow-sm ${isAdmin ? 'lg:col-span-2' : 'lg:col-span-3'} ${selected || editingId ? 'hidden' : ''}`}>
            <h2 className="text-xl font-bold mb-4">Servis Listesi</h2>
            <div className="flex flex-col md:flex-row gap-3 mb-4">
              <div className="flex gap-2 flex-1">
                <input placeholder="Arama yap..." value={search} onChange={e => setSearch(e.target.value)} className="input flex-1" />
                <button onClick={() => setScannerTarget('search')} className="bg-slate-800 text-white px-3 py-2 rounded-xl text-sm font-semibold hover:bg-slate-700 whitespace-nowrap">
                  📷 Okut
                </button>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-slate-500 whitespace-nowrap">Tarih:</span>
                <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="input w-auto text-sm" />
                <span className="text-slate-400">-</span>
                <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="input w-auto text-sm" />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left border-b">
                    <th className="py-2">Servis No</th><th>Müşteri</th><th>Cihaz</th><th>Durum</th><th>Ödeme</th><th>Tutar</th>{isAdmin && <th>Kâr</th>}<th></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(s => (
                    <tr key={s.id} className="border-b">
                      <td className="py-3 font-semibold">{s.id}</td>
                      <td>{s.customerName}</td>
                      <td>{s.brand} {s.model}</td>
                      <td>{s.status}</td>
                      <td className={s.paymentStatus === 'Ödendi' ? 'text-green-700 font-bold' : 'text-orange-600 font-bold'}>{s.paymentStatus}</td>
                      <td>{customerTotal(s)} TL</td>
                      {isAdmin && <td className={netProfit(s) >= 0 ? 'text-green-700 font-semibold' : 'text-red-700 font-semibold'}>{netProfit(s)} TL</td>}
                      <td className="space-x-2 whitespace-nowrap">
                        <button onClick={() => selectDetail(s)} className="text-blue-600 font-semibold">Detay</button>
                        {isAdmin && <button onClick={() => startEdit(s)} className="text-slate-700 font-semibold">Düzenle</button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {selected && (
          <section id="service-detail" className="bg-white rounded-2xl p-6 shadow-sm print:shadow-none">
            <div className="mb-4 print:hidden">
              <button onClick={() => { setSelected(null); setEditingId(null); setForm(emptyForm); }} className="bg-slate-100 text-slate-800 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-slate-200">
                ← Listeye Dön
              </button>
            </div>
            <div className="flex justify-between gap-4 flex-wrap">
              <div>
                <h2 className="text-2xl font-bold">Servis Formu</h2>
                <p className="text-slate-500">{selected.id} · {selected.createdAt}</p>
              </div>

              <div className="flex gap-2 print:hidden flex-wrap max-w-xl justify-end">
                <select value={selected.status} onChange={e => updateSelected('status', e.target.value as Status)} className="input w-auto">
                  {statuses.map(s => <option key={s}>{s}</option>)}
                </select>

                <select value={selected.paymentStatus} onChange={e => updateSelected('paymentStatus', e.target.value as PaymentStatus)} className="input w-auto">
                  {paymentStatuses.map(s => <option key={s}>{s}</option>)}
                </select>
                
                <button onClick={() => printLabel(selected, 'ADMIN')} className="bg-slate-800 text-white px-4 py-2 rounded-xl">🖨️ Etiket</button>
                {isAdmin && <button onClick={() => startEdit(selected)} className="bg-yellow-500 text-white px-4 py-2 rounded-xl">Düzenle</button>}
                <a href={whatsappLink(selected)} target="_blank" className="bg-green-600 text-white px-4 py-2 rounded-xl">Müşteriye Yaz (WA)</a>
                {selected.assignedTechnicianPhone && (
                  <a href={technicianWhatsappLink(selected)} target="_blank" className="bg-blue-600 text-white px-4 py-2 rounded-xl">Teknisyene Gönder (WA)</a>
                )}
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6 mt-6">
              <Info title="Müşteri Bilgileri" items={[
                ['Ad Soyad', selected.customerName],
                ['Telefon', selected.phone],
                ['E-posta', selected.email],
              ]} />

              <Info title="Cihaz Bilgileri" items={[
                ['Ürün', selected.productType],
                ['Marka Model', `${selected.brand} ${selected.model}`],
                ['IMEI / Seri No', selected.serial],
                ['Arıza', selected.issue],
              ]} />
            </div>

            {isAdmin && (
              <div className="grid md:grid-cols-3 gap-6 mt-6">
                <Info title="Müşteri Ücret Bilgisi" items={[
                  ['Ödenecek Toplam', `${customerTotal(selected)} TL`],
                ]} />
                <div className="border rounded-2xl p-4 bg-amber-50">
                  <h3 className="font-bold mb-3">İç Maliyet / Kâr</h3>
                  <Row label="Net Kâr" value={`${netProfit(selected)} TL`} />
                </div>
              </div>
            )}
          </section>
        )}
      </div>

      <style jsx global>{`
        .input { width: 100%; border: 1px solid #94a3b8; border-radius: 0.75rem; padding: 0.6rem 0.75rem; background: white; color: #0f172a; }
        .input::placeholder { color: #94a3b8; }
      `}</style>
    </main>
  )
}

function Input({ label, value, onChange }: { label: string, value: string, onChange: (v: string) => void }) {
  return <input placeholder={label} value={value} onChange={e => onChange(e.target.value)} className="input" />
}
function NumberInput({ label, value, onChange }: { label: string, value: number, onChange: (v: number) => void }) {
  return (
    <label className="block">
      <span className="text-xs text-slate-600 font-semibold">{label}</span>
      <input type="number" value={value} onChange={e => onChange(Number(e.target.value))} className="input mt-1" />
    </label>
  )
}
function Info({ title, items }: { title: string, items: string[][] }) {
  return (
    <div className="border rounded-2xl p-4">
      <h3 className="font-bold mb-3">{title}</h3>
      {items.map(([k, v]) => <Row key={k} label={k} value={v || '-'} />)}
    </div>
  )
}
function Row({ label, value }: { label: string, value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b pb-1 mb-2 text-sm last:border-0 last:pb-0">
      <span className="text-slate-500">{label}</span>
      <span className="font-medium text-right">{value}</span>
    </div>
  )
}