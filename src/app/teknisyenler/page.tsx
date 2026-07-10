'use client'

import { useEffect, useState } from 'react'
import { Technician } from '../../lib/service'
import { getTechnicians, saveTechnician } from '../../lib/api'

export default function TeknisyenlerPage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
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
    async function load() {
      try {
        const data = await getTechnicians()
        setTechnicians(data)
      } catch (e) {
        console.error(e)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  async function handleSave() {
    if (!form.name || !form.phone) {
      alert('Firma/Servis adı ve telefon zorunludur.')
      return
    }

    setSaving(true)
    try {
      if (editingId) {
        const updatedTech = { ...form, id: editingId }
        await saveTechnician(updatedTech)
        setTechnicians(technicians.map(t => t.id === editingId ? updatedTech : t))
        setEditingId(null)
        setForm(emptyForm)
      } else {
        const newId = `t-${Date.now()}-${Math.floor(Math.random()*1000)}`
        const newTechnician: Technician = { ...form, id: newId }
        await saveTechnician(newTechnician)
        setTechnicians([...technicians, newTechnician])
        setForm(emptyForm)
      }
    } catch (e) {
      alert('Hata oluştu.')
    } finally {
      setSaving(false)
    }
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

  async function toggleActive(t: Technician) {
    const updated = { ...t, isActive: !t.isActive }
    try {
      await saveTechnician(updated)
      setTechnicians(technicians.map(item => item.id === t.id ? updated : item))
    } catch (e) {
      alert('Hata oluştu')
    }
  }

  if (loading) return <div className="p-10 text-center">Yükleniyor...</div>

  return (
    <main className="p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <header className="bg-white rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Dış Servisler / Teknisyenler</h1>
            <p className="text-slate-500">Birlikte çalıştığınız teknik servisleri ve teknisyenleri yönetin</p>
          </div>
          <a href="/" className="bg-slate-100 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-slate-200 text-center md:text-left">
            Yönetim Paneline Dön
          </a>
        </header>

        <section className="grid lg:grid-cols-3 gap-6">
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

              <button 
                onClick={handleSave} 
                disabled={saving}
                className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700 transition disabled:opacity-50"
              >
                {saving ? 'Kaydediliyor...' : (editingId ? 'Değişiklikleri Kaydet' : 'Yeni Ekle')}
              </button>

              {editingId && (
                <button onClick={() => { setEditingId(null); setForm(emptyForm) }} className="w-full bg-slate-200 text-slate-800 py-3 rounded-xl font-semibold hover:bg-slate-300 transition">
                  İptal Et
                </button>
              )}
            </div>
          </div>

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
