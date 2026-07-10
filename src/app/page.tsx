'use client'

import { useEffect, useMemo, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import {
  Service, Status, PaymentStatus, ApprovalStatus,
  statuses, paymentStatuses, approvalStatuses,
  brands, deviceModels, emptyForm, normalizeService,
  customerTotal, internalCost, netProfit, cleanPhone,
  defaultTechnicians, Technician, addMonthsToDateString, getWarrantyStatus
} from '../lib/service'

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
  const [services, setServices] = useState<Service[]>([])
  const [techniciansList, setTechniciansList] = useState<Technician[]>([])
  const [form, setForm] = useState(emptyForm)
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Service | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)

  useEffect(() => {
    const saved = localStorage.getItem('hurcell-services')
    if (saved) setServices(JSON.parse(saved).map(normalizeService))

    const savedTechs = localStorage.getItem('hurcell-technicians')
    if (savedTechs) {
      setTechniciansList(JSON.parse(savedTechs))
    } else {
      setTechniciansList(defaultTechnicians)
    }
  }, [])

  useEffect(() => {
    localStorage.setItem('hurcell-services', JSON.stringify(services))
  }, [services])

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

  const filtered = services.filter(s =>
    `${s.id} ${s.customerName} ${s.phone} ${s.brand} ${s.model} ${s.serial} ${s.issue} ${s.status}`
      .toLowerCase()
      .includes(search.toLowerCase())
  )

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

  function saveService() {
    if (!form.customerName || !form.phone || !form.issue) {
      alert('Müşteri adı, telefon ve arıza açıklaması zorunlu.')
      return
    }

    const now = new Date().toLocaleString('tr-TR')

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

      setServices(services.map(s => s.id === editingId ? updated : s))
      setSelected(updated)
      setEditingId(null)
      setForm(emptyForm)
      return
    }

    const year = new Date().getFullYear()
    const nextNo = String(services.length + 1).padStart(4, '0')
    const newId = `HRC-${year}-${nextNo}`
    
    const newService: Service = {
      ...normalizeService({ ...form }),
      id: newId,
      createdAt: now,
      statusHistory: [{ status: form.status, note: 'Servis kaydı oluşturuldu', date: now }],
      ...ensureWarrantyDates(form as Service, form.status)
    }

    setServices([newService, ...services])
    setSelected(newService)
    setForm(emptyForm)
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
    if (!confirm(`${s.id} numaralı servis kaydı silinsin mi?`)) return
    setServices(services.filter(item => item.id !== s.id))
    if (selected?.id === s.id) setSelected(null)
  }

  function updateSelected<K extends keyof Service>(key: K, value: Service[K]) {
    if (!selected) return
    
    let history = selected.statusHistory
    if (key === 'status' && selected.status !== value) {
      history = [...history, { status: String(value), note: 'Yönetici durumu güncelledi', date: new Date().toLocaleString('tr-TR') }]
    }

    const warrantyUpdates = key === 'status' ? ensureWarrantyDates(selected, value as Status) : {}
    const updated = { ...selected, [key]: value, statusHistory: history, ...warrantyUpdates }
    setSelected(updated)
    setServices(services.map(s => s.id === selected.id ? updated : s))
  }

  function makeReadyForPickup(s: Service) {
    if (!selected) return
    const now = new Date().toLocaleString('tr-TR')
    const history = [...s.statusHistory, { status: 'Teslim Alınabilir', note: 'Yönetici cihazı teslimata hazır işaretledi', date: now }]
    const updated: Service = { ...s, status: 'Teslim Alınabilir', statusHistory: history, ...ensureWarrantyDates(s, 'Teslim Alınabilir') }
    setSelected(updated)
    setServices(services.map(item => item.id === s.id ? updated : item))
  }

  function handlePhotos(files: FileList | null) {
    if (!files) return
    Array.from(files).forEach(file => {
      const reader = new FileReader()
      reader.onload = () => {
        setForm(prev => ({ ...prev, photos: [...prev.photos, String(reader.result)] }))
      }
      reader.readAsDataURL(file)
    })
  }

  function removePhoto(index: number) {
    setForm({ ...form, photos: form.photos.filter((_, i) => i !== index) })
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
      msg = `Merhaba ${s.customerName}, ${s.id} numaralı cihazınızın işlemi tamamlandı. Cihazınızı HürCELL'den teslim alabilirsiniz. Ödenecek tutar: ${customerTotal(s)} TL.\n\nYapılan işlem için servis garantiniz ${s.warrantyStartDate || '-'} tarihinde başlamış olup aynı arıza için ${s.warrantyEndDate || '-'} tarihine kadar geçerlidir.\n\nSorgulama: https://hurcell.tr/sorgula?servis=${s.id}`
    } else {
      msg += ` Teklif: ${s.approvalStatus}. Ödeme: ${s.paymentStatus}. Tutar: ${customerTotal(s)} TL. Sorgulama: https://hurcell.tr/sorgula?servis=${s.id}`
    }
    return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`
  }
  
  function mailLink(s: Service) {
    const subject = `HürCELL Servis Bilgilendirme - ${s.id}`
    let body = `Merhaba ${s.customerName},\n\nServis No: ${s.id}\nCihaz: ${s.brand} ${s.model}\nArıza: ${s.issue}\nDurum: ${s.status}\n`
    if (s.status === 'Teslim Alınabilir') {
      body = `Merhaba ${s.customerName},\n\n${s.id} numaralı cihazınızın işlemi tamamlandı. Cihazınızı HürCELL'den teslim alabilirsiniz.\n\nÖdenecek Toplam: ${customerTotal(s)} TL\n\nYapılan işlem için servis garantiniz ${s.warrantyStartDate || '-'} tarihinde başlamış olup aynı arıza için ${s.warrantyEndDate || '-'} tarihine kadar geçerlidir.\n\nSorgulama:\nhttps://hurcell.tr/sorgula?servis=${s.id}\n\nHürCELL Teknik Servis`
    } else {
      body += `Teklif Onayı: ${s.approvalStatus}\nÖdeme Durumu: ${s.paymentStatus}\nÖdenecek Toplam: ${customerTotal(s)} TL\n\nSorgulama:\nhttps://hurcell.tr/sorgula?servis=${s.id}\n\nHürCELL Teknik Servis`
    }
    return `mailto:${s.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  }

  function technicianWhatsappLink(s: Service) {
    const phone = cleanPhone(s.assignedTechnicianPhone).replace(/^0/, '90')
    let msg = `Merhaba ${s.assignedTechnicianName}, HürCELL'den size yeni cihaz yönlendirildi.
Servis No: ${s.id}
Cihaz: ${s.brand} ${s.model}
IMEI/Seri No: ${s.serial || '-'}
Fiziki Durum: ${s.condition || '-'}
Aksesuarlar: ${s.accessories || '-'}
Arıza Şikayeti: ${s.issue}
Durum: ${s.status}

Cihazı bu linkten yönetebilirsiniz:
https://hurcell.tr/teknisyen?servis=${s.id}`

    if (s.isWarrantyReturn) {
      msg = `⚠️ DİKKAT: GARANTİ İADESİ ⚠️
Merhaba ${s.assignedTechnicianName}, HürCELL'den size GARANTİ KAPSAMINDA onarılması için bir cihaz yönlendirildi.
Bu cihaz daha önce tarafınızca onarılmış olup, garanti süresi dolmadan AYNI ŞİKAYET ile geri gelmiştir. Eski Servis No: ${s.warrantyParentServiceId}.

Servis No: ${s.id}
Cihaz: ${s.brand} ${s.model}
IMEI/Seri No: ${s.serial || '-'}
Fiziki Durum: ${s.condition || '-'}
Aksesuarlar: ${s.accessories || '-'}
Arıza Şikayeti: ${s.issue}

Lütfen hatalı işlemi kontrol ediniz.
Cihaz Linki: https://hurcell.tr/teknisyen?servis=${s.id}`
    }

    return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`
  }

  return (
    <main className="p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <header className="bg-white rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4 print:hidden">
          <div>
            <h1 className="text-3xl font-bold">Yönetici Paneli</h1>
            <p className="text-slate-500">Servis kayıt ve yönetim ekranı</p>
          </div>
        </header>

        <section className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3 print:hidden">
          {[
            ['Toplam', stats.total],
            ['Bekleyen', stats.waiting],
            ['Tamirde', stats.repair],
            ['Hazır', stats.ready],
            ['Ödenen', stats.paid],
            ['Ciro', `${stats.income} TL`],
            ['Maliyet', `${stats.cost} TL`],
            ['Net Kâr', `${stats.profit} TL`],
          ].map(([label, value]) => (
            <div key={label} className="bg-white p-4 rounded-2xl shadow-sm">
              <p className="text-sm text-slate-500">{label}</p>
              <p className="text-2xl font-bold">{value}</p>
            </div>
          ))}
        </section>

        <section className={`grid lg:grid-cols-3 gap-6 print:hidden ${selected && !editingId ? 'hidden' : ''}`}>
          <div className="bg-white rounded-2xl p-5 shadow-sm">
            <h2 className="text-xl font-bold mb-4">{editingId ? `Servis Kaydını Düzenle: ${editingId}` : 'Yeni Servis Kaydı'}</h2>

            <div className="space-y-3">
              <Input label="Müşteri adı soyadı" value={form.customerName} onChange={v => setForm({ ...form, customerName: v })} />
              <Input label="Telefon / WhatsApp" value={form.phone} onChange={v => setForm({ ...form, phone: v })} />
              <Input label="E-posta" value={form.email} onChange={v => setForm({ ...form, email: v })} />

              <select value={form.productType} onChange={e => setForm({ ...form, productType: e.target.value })} className="input">
                <option>Telefon</option><option>Tablet</option><option>Bilgisayar</option><option>Yazıcı</option><option>Yazılım</option><option>Diğer</option>
              </select>

              <select value={form.brand} onChange={e => updateBrand(e.target.value)} className="input">
                {brands.map(b => <option key={b}>{b}</option>)}
              </select>

              <select value={form.model} onChange={e => setForm({ ...form, model: e.target.value })} className="input">
                {(deviceModels[form.brand] || []).map(m => <option key={m}>{m}</option>)}
              </select>

              <Input label="IMEI / Seri No" value={form.serial} onChange={v => setForm({ ...form, serial: v })} />

              {possibleOldRecords.length > 0 && !editingId && (
                <div className="border border-amber-300 bg-amber-50 rounded-xl p-3 text-sm">
                  <p className="font-bold text-amber-800 mb-2">Bu müşteri/cihaz daha önce gelmiş olabilir:</p>
                  {possibleOldRecords.slice(0, 3).map(s => (
                    <div key={s.id} className="bg-white rounded-lg p-2 border mb-2">
                      <b>{s.id} - {s.customerName}</b>
                      <p>{s.brand} {s.model} · {s.issue}</p>
                      <button
                        onClick={() => setForm({
                          ...form,
                          customerName: s.customerName,
                          phone: s.phone,
                          email: s.email,
                          productType: s.productType,
                          brand: s.brand,
                          model: s.model,
                          serial: s.serial,
                          condition: s.condition,
                          accessories: s.accessories,
                        })}
                        className="text-blue-600 font-semibold text-xs"
                      >
                        Bilgileri Forma Aktar
                      </button>
                      
                      {getWarrantyStatus(s.warrantyStartDate, s.warrantyEndDate) === 'Devam Ediyor' && 
                       (s.status === 'Teslim Edildi' || s.status === 'Teslim Alınabilir') && (
                        <button
                          onClick={() => setForm({
                            ...emptyForm,
                            customerName: s.customerName,
                            phone: s.phone,
                            email: s.email,
                            productType: s.productType,
                            brand: s.brand,
                            model: s.model,
                            serial: s.serial,
                            assignedTechnicianId: s.assignedTechnicianId,
                            assignedTechnicianName: s.assignedTechnicianName,
                            assignedTechnicianPhone: s.assignedTechnicianPhone,
                            isWarrantyReturn: true,
                            warrantyParentServiceId: s.id,
                            originalIssue: s.issue,
                            issue: `Garanti İadesi - Eski Arıza: ${s.issue}`,
                          })}
                          className="mt-2 block w-full bg-red-100 text-red-800 font-bold py-1 px-2 rounded hover:bg-red-200 transition text-xs text-center"
                        >
                          Garanti Kapsamında Yeniden Aç
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <Input label="Fiziki durum" value={form.condition} onChange={v => setForm({ ...form, condition: v })} />
              <Input label="Teslim alınan aksesuarlar" value={form.accessories} onChange={v => setForm({ ...form, accessories: v })} />
              <textarea placeholder="Arıza açıklaması" value={form.issue} onChange={e => setForm({ ...form, issue: e.target.value })} className="input min-h-20" />

              <div className="rounded-xl border p-3 space-y-2 bg-slate-50">
                <p className="font-bold text-sm">Servis / Teknisyen Seç</p>
                <select value={form.assignedTechnicianId} onChange={handleTechnicianSelect} className="input">
                  <option value="">-- Teknisyen Seçiniz --</option>
                  {techniciansList.filter(t => t.isActive).map(t => <option key={t.id} value={t.id}>{t.name} {t.specialty ? `(${t.specialty})` : ''}</option>)}
                </select>
              </div>

              <div className="rounded-xl border p-3 space-y-2 bg-blue-50">
                <p className="font-bold text-sm">Müşteriye Yansıtılacak Ücret</p>
                <NumberInput label="Servis satış tutarı" value={form.salePrice} onChange={v => setForm({ ...form, salePrice: v })} />
                <p className="font-bold">Müşteri Toplamı: {customerTotalFromForm(form)} TL</p>
              </div>

              <div className="rounded-xl border p-3 space-y-2 bg-amber-50">
                <p className="font-bold text-sm">Sadece Bizim Göreceğimiz Maliyet</p>
                <NumberInput label="Parça maliyeti" value={form.partCost} onChange={v => setForm({ ...form, partCost: v })} />
                <NumberInput label="İşçilik maliyeti" value={form.laborCost} onChange={v => setForm({ ...form, laborCost: v })} />
                <p className="font-bold">Tahmini Net Kâr: {customerTotalFromForm(form) - form.partCost - form.laborCost} TL</p>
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

              <textarea placeholder="Personel notu / yapılan işlem / teklif açıklaması" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} className="input min-h-20" />

              <div className="border rounded-xl p-3">
                <p className="font-bold text-sm mb-2">Cihaz Fotoğrafları</p>
                <input type="file" accept="image/*" multiple onChange={e => handlePhotos(e.target.files)} />
                <div className="grid grid-cols-3 gap-2 mt-3">
                  {form.photos.map((p, i) => (
                    <div key={i} className="relative">
                      <img src={p} alt="Cihaz fotoğrafı" className="h-24 w-full object-cover rounded-lg border" />
                      <button onClick={() => removePhoto(i)} className="absolute top-1 right-1 bg-red-600 text-white rounded px-2 text-xs">Sil</button>
                    </div>
                  ))}
                </div>
              </div>

              <button onClick={saveService} className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold">
                {editingId ? 'Değişiklikleri Kaydet' : 'Servis Kaydı Oluştur'}
              </button>

              {editingId && (
                <button onClick={() => { setEditingId(null); setForm(emptyForm) }} className="w-full bg-slate-200 text-slate-800 py-3 rounded-xl font-semibold">
                  Düzenlemeyi İptal Et
                </button>
              )}
            </div>
          </div>

          <div className={`bg-white rounded-2xl p-5 shadow-sm lg:col-span-2 ${selected || editingId ? 'hidden' : ''}`}>
            <h2 className="text-xl font-bold mb-4">Servis Listesi</h2>
            <input placeholder="Servis no, müşteri, telefon, IMEI, marka, model veya arıza ara..." value={search} onChange={e => setSearch(e.target.value)} className="input mb-4" />

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left border-b">
                    <th className="py-2">Servis No</th><th>Müşteri</th><th>Cihaz</th><th>Durum</th><th>Teknisyen</th><th>Ödeme</th><th>Tutar</th><th>Kâr</th><th></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(s => (
                    <tr key={s.id} className="border-b">
                      <td className="py-3 font-semibold">{s.id}</td>
                      <td>{s.customerName}<br /><span className="text-slate-400">{s.phone}</span></td>
                      <td>{s.brand} {s.model}<br /><span className="text-slate-400">{s.serial || s.productType}</span></td>
                      <td>
                        {s.status}
                        {s.status === 'Yapıldı' && (
                          <span className="block text-xs bg-green-100 text-green-800 px-1 py-0.5 rounded mt-1">Hazır Aşamasında</span>
                        )}
                      </td>
                      <td>{s.assignedTechnicianName || '-'}</td>
                      <td className={s.paymentStatus === 'Ödendi' ? 'text-green-700 font-bold' : 'text-orange-600 font-bold'}>{s.paymentStatus}</td>
                      <td>{customerTotal(s)} TL</td>
                      <td className={netProfit(s) >= 0 ? 'text-green-700 font-semibold' : 'text-red-700 font-semibold'}>{netProfit(s)} TL</td>
                      <td className="space-x-2 whitespace-nowrap">
                        <button onClick={() => selectDetail(s)} className="text-blue-600 font-semibold">Detay</button>
                        <button onClick={() => startEdit(s)} className="text-slate-700 font-semibold">Düzenle</button>
                        <button onClick={() => deleteService(s)} className="text-red-600 font-semibold">Sil</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filtered.length === 0 && <p className="text-center text-slate-400 py-8">Henüz servis kaydı yok.</p>}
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
                <p className="text-slate-500 text-sm mb-2">Sorgu linki: https://hurcell.tr/sorgula?servis={selected.id}</p>
                {selected.isWarrantyReturn && (
                  <span className="inline-block bg-red-600 text-white font-bold px-3 py-1 rounded-full text-sm shadow-sm animate-pulse">
                    ⚠️ GARANTİ KAPSAMINDA İADE (Eski Kayıt: {selected.warrantyParentServiceId})
                  </span>
                )}
              </div>

              <div>
                <QRCodeSVG value={`https://hurcell.tr/sorgula?servis=${selected.id}`} size={120} className="border p-2 rounded-lg" />
              </div>

              <div className="flex gap-2 print:hidden flex-wrap max-w-xl justify-end">
                {selected.status === 'Yapıldı' && (
                  <button onClick={() => makeReadyForPickup(selected)} className="bg-emerald-600 text-white px-4 py-2 rounded-xl font-bold w-full mb-2 shadow-md">
                    Cihazı Teslim Alınabilir Yap
                  </button>
                )}

                <select value={selected.status} onChange={e => updateSelected('status', e.target.value as Status)} className="input w-auto">
                  {statuses.map(s => <option key={s}>{s}</option>)}
                </select>

                <select value={selected.approvalStatus} onChange={e => updateSelected('approvalStatus', e.target.value as ApprovalStatus)} className="input w-auto">
                  {approvalStatuses.map(s => <option key={s}>{s}</option>)}
                </select>

                <select value={selected.paymentStatus} onChange={e => updateSelected('paymentStatus', e.target.value as PaymentStatus)} className="input w-auto">
                  {paymentStatuses.map(s => <option key={s}>{s}</option>)}
                </select>

                <button onClick={() => startEdit(selected)} className="bg-yellow-500 text-white px-4 py-2 rounded-xl">Düzenle</button>
                <a href={whatsappLink(selected)} target="_blank" className="bg-green-600 text-white px-4 py-2 rounded-xl">WhatsApp</a>
                <a href={mailLink(selected)} className="bg-blue-600 text-white px-4 py-2 rounded-xl">E-posta</a>
                <button onClick={() => window.print()} className="bg-slate-900 text-white px-4 py-2 rounded-xl">Yazdır</button>
                
                {selected.assignedTechnicianPhone && (
                  <a href={technicianWhatsappLink(selected)} target="_blank" className="bg-indigo-600 text-white px-4 py-2 rounded-xl w-full text-center mt-2">
                    Teknisyene WhatsApp Gönder
                  </a>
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
                ['Fiziki Durum', selected.condition],
                ['Aksesuarlar', selected.accessories],
              ]} />
            </div>

            <div className="grid md:grid-cols-3 gap-6 mt-6">
              <Info title="Servis Detayı" items={[
                ['Arıza', selected.issue],
                ['Durum', selected.status],
                ['Teklif Onayı', selected.approvalStatus],
                ['Ödeme', selected.paymentStatus],
                ['Notlar', selected.notes],
                ['Atanan Teknisyen', selected.assignedTechnicianName || 'Atanmadı'],
                ['Teknisyen İletişim', selected.assignedTechnicianPhone || '-'],
              ]} />

              <Info title="Müşteri Ücret Bilgisi" items={[
                ['Servis Tutarı', `${selected.salePrice || 0} TL`],
                ['İşçilik', `${selected.laborPrice || 0} TL`],
                ['Parça', `${selected.partPrice || 0} TL`],
                ['İndirim', selected.discount > 0 ? `-${selected.discount} TL` : '0 TL'],
                ['Ödenecek Toplam', `${customerTotal(selected)} TL`],
              ]} />

              <div className="border rounded-2xl p-4 bg-amber-50 print:hidden flex flex-col h-full">
                <h3 className="font-bold mb-3">İç Maliyet / Kâr</h3>
                <Row label="Parça Maliyeti" value={`${selected.partCost || 0} TL`} />
                <Row label="İşçilik Maliyeti" value={`${selected.laborCost || 0} TL`} />
                <Row label="Toplam Maliyet" value={`${internalCost(selected)} TL`} />
                <Row label="Net Kâr" value={`${netProfit(selected)} TL`} />
                <p className="text-xs text-slate-500 mt-auto pt-3">Bu alan müşteriye verilen çıktıda görünmez.</p>
              </div>
            </div>

            {selected.warrantyStartDate && (
              <div className="mt-6 border rounded-2xl p-4 bg-green-50 print:hidden">
                <h3 className="font-bold mb-3 text-green-900">Garanti Bilgileri</h3>
                <Row label="Garanti Başlangıç" value={selected.warrantyStartDate} />
                <Row label="Garanti Bitiş" value={selected.warrantyEndDate} />
                <Row label="Garanti Durumu" value={getWarrantyStatus(selected.warrantyStartDate, selected.warrantyEndDate)} />
                <Row label="Garanti Süresi" value={`${selected.warrantyMonths} Ay`} />
              </div>
            )}
            
            {(selected.technicianNotes || selected.repairAction) && (
              <div className="mt-6 border rounded-2xl p-4 bg-indigo-50">
                <h3 className="font-bold mb-3 text-indigo-900">Teknisyen İşlem Notları</h3>
                {selected.repairAction && <Row label="Yapılan İşlem" value={selected.repairAction} />}
                {selected.technicianNotes && <Row label="Teknisyen Notu" value={selected.technicianNotes} />}
                {selected.completedByTechnicianAt && <Row label="Tamamlanma Zamanı" value={selected.completedByTechnicianAt} />}
              </div>
            )}

            <div className="mt-6 border rounded-2xl p-4">
              <h3 className="font-bold mb-3">Durum Geçmişi</h3>
              <div className="space-y-2">
                {selected.statusHistory.map((h, i) => (
                  <div key={i} className="flex justify-between items-center border-b pb-2 text-sm last:border-0 last:pb-0">
                    <div>
                      <span className="font-bold text-slate-800 mr-2">{h.status}</span>
                      <span className="text-slate-500">{h.note}</span>
                    </div>
                    <span className="text-xs text-slate-400 whitespace-nowrap ml-4">{h.date}</span>
                  </div>
                ))}
              </div>
            </div>

            {selected.photos.length > 0 && (
              <div className="mt-6 border rounded-2xl p-4">
                <h3 className="font-bold mb-3">Cihaz Fotoğrafları</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {selected.photos.map((p, i) => (
                    <img key={i} src={p} alt="Cihaz fotoğrafı" className="w-full h-40 object-cover rounded-xl border" />
                  ))}
                </div>
              </div>
            )}

            <div className="print:hidden">
              <CustomerHistory services={services} selected={selected} />
            </div>

            <div className="mt-8 border-t pt-4 text-xs text-slate-500 hidden print:block text-justify leading-relaxed">
              Bu cihazın yapılan işlemle ilgili servis garantisi, onarımın tamamlandığı tarih olan <b>{selected.warrantyStartDate || '[___/___/___]'}</b> itibarıyla başlar ve aynı arıza için <b>{selected.warrantyEndDate || '[___/___/___]'}</b> tarihine kadar geçerlidir. {selected.warrantyTerms} Cihaz teslim alınırken fiziki durumu kontrol edilmiştir. Veri kaybından firma sorumlu değildir.
            </div>

            <div className="mt-4 border-t pt-4 text-xs text-slate-500 print:hidden">
              Cihaz teslim alınırken fiziki durumu kontrol edilmiştir. Veri kaybından firma sorumlu değildir.
            </div>
            
            <div className="grid grid-cols-2 gap-8 mt-8 text-center text-xs text-slate-500">
              <div className="border-t pt-2">Teslim Eden İmza</div>
              <div className="border-t pt-2">Teslim Alan İmza</div>
            </div>
          </section>
        )}
      </div>

      <style jsx global>{`
        .input {
          width: 100%;
          border: 1px solid #94a3b8;
          border-radius: 0.75rem;
          padding: 0.6rem 0.75rem;
          background: white;
        }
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

function CustomerHistory({ services, selected }: { services: Service[], selected: Service }) {
  const history = services.filter(s =>
    s.id !== selected.id &&
    (
      cleanPhone(s.phone) === cleanPhone(selected.phone) ||
      (!!s.serial && s.serial.toLowerCase() === selected.serial.toLowerCase()) ||
      s.customerName.toLowerCase() === selected.customerName.toLowerCase()
    )
  )

  return (
    <div className="mt-6 border rounded-2xl p-4">
      <h3 className="font-bold mb-3">Müşteri / Cihaz Geçmişi</h3>
      {history.length === 0 ? (
        <p className="text-sm text-slate-500">Bu müşteri veya cihaza ait önceki servis kaydı bulunamadı.</p>
      ) : (
        history.map(s => (
          <div key={s.id} className="text-sm border-b pb-2 mb-2">
            <b>{s.id} · {s.createdAt} · {s.status}</b>
            <p>{s.brand} {s.model} · {s.issue}</p>
            <p>Toplam: {customerTotal(s)} TL · Kâr: {netProfit(s)} TL</p>
          </div>
        ))
      )}
    </div>
  )
}