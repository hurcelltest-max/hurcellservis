'use client'

import { useEffect, useState } from 'react'
import { Technician, defaultTechnicians } from '../../lib/service'

export default function TeknisyenlerPage() {
  const [technicians, setTechnicians] = useState<Technician[]>([])
  
  const emptyForm: Omit<Technician, 'id'> = {
    name: '',
    contactName: '',
    phone: '',
    whatsapp: '',
    email: '',
    specialty: '',
    address: '',
    isActive: true
  }
  
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)

  useEffect(() => {
    const saved = localStorage.getItem('hurcell-technicians')
    if (saved) {
      setTechnicians(JSON.parse(saved))
    } else {
      setTechnicians(defaultTechnicians)
      localStorage.setItem('hurcell-technicians', JSON.stringify(defaultTechnicians))
    }
  }, [])

  function saveToLocal(data: Technician[]) {
    setTechnicians(data)
    localStorage.setItem('hurcell-technicians', JSON.stringify(data))
  }

  function saveTechnician() {
    if (!form.name || !form.phone) {
      alert('Firma/Servis adı ve telefon zorunludur.')
      return
    }

    if (editingId) {
      const updated = technicians.map(t => t.id === editingId ? { ...form, id: editingId } : t)
      saveToLocal(updated)
      setEditingId(null)
      setForm(emptyForm)
      return
    }

    const newId = `t-${Date.now()}`
    const newTechnician: Technician = { ...form, id: newId }
    saveToLocal([...technicians, newTechnician])
    setForm(emptyForm)
  }

  function startEdit(t: Technician) {
    setEditingId(t.id)
    setForm({
      name: t.name,
      contactName: t.contactName,
      phone: t.phone,
      whatsapp: t.whatsapp,
      email: t.email,
      specialty: t.specialty,
      address: t.address,
      isActive: t.isActive
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function toggleActive(t: Technician) {
    const updated = technicians.map(item => item.id === t.id ? { ...item, isActive: !item.isActive } : item)
    saveToLocal(updated)
  }

  return (
    <main className="p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <header className="bg-white rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Dış Servisler / Teknisyenler</h1>
            <p className="text-slate-500">Birlikte çalıştığınız teknik servisleri ve teknisyenleri yönetin</p>
          </div>
        </header>

        <section className="grid lg:grid-cols-3 gap-6">
          {/* Form Alanı */}
          <div className="bg-white rounded-2xl p-5 shadow-sm h-fit">
            <h2 className="text-xl font-bold mb-4">{editingId ? 'Teknisyen Düzenle' : 'Yeni Teknisyen Ekle'}</h2>

            <div className="space-y-3">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Firma / Servis Adı *</label>
                <input 
                  value={form.name} 
                  onChange={e => setForm({...form, name: e.target.value})} 
                  placeholder="Örn: Ekran Değişim Servisi" 
                  className="w-full border rounded-xl px-3 py-2" 
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Yetkili Ad Soyad</label>
                <input 
                  value={form.contactName} 
                  onChange={e => setForm({...form, contactName: e.target.value})} 
                  placeholder="Örn: Ahmet Yılmaz" 
                  className="w-full border rounded-xl px-3 py-2" 
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Telefon *</label>
                  <input 
                    value={form.phone} 
                    onChange={e => setForm({...form, phone: e.target.value})} 
                    placeholder="05xxxxxxxxx" 
                    className="w-full border rounded-xl px-3 py-2" 
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">WhatsApp</label>
                  <input 
                    value={form.whatsapp} 
                    onChange={e => setForm({...form, whatsapp: e.target.value})} 
                    placeholder="05xxxxxxxxx" 
                    className="w-full border rounded-xl px-3 py-2" 
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">E-posta</label>
                <input 
                  value={form.email} 
                  onChange={e => setForm({...form, email: e.target.value})} 
                  placeholder="ornek@servis.com" 
                  className="w-full border rounded-xl px-3 py-2" 
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Uzmanlık Alanı</label>
                <input 
                  value={form.specialty} 
                  onChange={e => setForm({...form, specialty: e.target.value})} 
                  placeholder="Örn: Anakart Onarımı, Ekran Değişimi" 
                  className="w-full border rounded-xl px-3 py-2" 
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Adres</label>
                <textarea 
                  value={form.address} 
                  onChange={e => setForm({...form, address: e.target.value})} 
                  placeholder="Açık adres bilgisi" 
                  className="w-full border rounded-xl px-3 py-2 min-h-[80px]" 
                />
              </div>

              <div className="flex items-center gap-2 pt-2 pb-4">
                <input 
                  type="checkbox" 
                  id="isActive" 
                  checked={form.isActive} 
                  onChange={e => setForm({...form, isActive: e.target.checked})} 
                  className="w-4 h-4 text-blue-600 rounded"
                />
                <label htmlFor="isActive" className="text-sm font-bold text-slate-700 cursor-pointer">Aktif olarak çalışılıyor</label>
              </div>

              <button onClick={saveTechnician} className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700 transition">
                {editingId ? 'Değişiklikleri Kaydet' : 'Yeni Ekle'}
              </button>

              {editingId && (
                <button onClick={() => { setEditingId(null); setForm(emptyForm) }} className="w-full bg-slate-200 text-slate-800 py-3 rounded-xl font-semibold hover:bg-slate-300 transition">
                  İptal Et
                </button>
              )}
            </div>
          </div>

          {/* Liste Alanı */}
          <div className="bg-white rounded-2xl p-5 shadow-sm lg:col-span-2">
            <h2 className="text-xl font-bold mb-4">Kayıtlı Servisler</h2>
            
            <div className="grid gap-4 sm:grid-cols-2">
              {technicians.map(t => (
                <div key={t.id} className={`border rounded-xl p-4 transition ${t.isActive ? 'border-slate-200' : 'border-red-200 bg-red-50 opacity-75'}`}>
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-bold text-lg text-slate-800">{t.name}</h3>
                    <span className={`text-xs font-bold px-2 py-1 rounded ${t.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                      {t.isActive ? 'Aktif' : 'Pasif'}
                    </span>
                  </div>
                  
                  <div className="text-sm space-y-1 text-slate-600 mb-4">
                    {t.contactName && <p><span className="font-semibold">Yetkili:</span> {t.contactName}</p>}
                    <p><span className="font-semibold">Telefon:</span> {t.phone}</p>
                    {t.specialty && <p><span className="font-semibold">Uzmanlık:</span> {t.specialty}</p>}
                  </div>

                  <div className="flex gap-2 border-t pt-3">
                    <button onClick={() => startEdit(t)} className="flex-1 text-blue-600 font-semibold bg-blue-50 py-1.5 rounded-lg hover:bg-blue-100 transition">
                      Düzenle
                    </button>
                    <button onClick={() => toggleActive(t)} className={`flex-1 font-semibold py-1.5 rounded-lg transition ${t.isActive ? 'text-red-600 bg-red-50 hover:bg-red-100' : 'text-green-600 bg-green-50 hover:bg-green-100'}`}>
                      {t.isActive ? 'Pasif Yap' : 'Aktif Yap'}
                    </button>
                  </div>
                </div>
              ))}
              {technicians.length === 0 && <p className="text-slate-400">Henüz teknisyen eklenmedi.</p>}
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}
