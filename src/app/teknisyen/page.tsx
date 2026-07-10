'use client'

import { useEffect, useState } from 'react'
import {
  Service, Status, addMonthsToDateString
} from '../../lib/service'
import { getServices, saveService, getUserProfile } from '../../lib/api'
import { logout } from '../login/actions'
import { exportServicesToExcel } from '../../lib/export'
import { printLabel } from '../../lib/print'
import QrScannerModal from '@/components/QrScannerModal'

export default function TechnicianPage() {
  const [loading, setLoading] = useState(true)
  const [userRole, setUserRole] = useState<'ADMIN' | 'TECHNICIAN' | 'CASHIER' | null>(null)
  const [services, setServices] = useState<Service[]>([])
  const [search, setSearch] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [selected, setSelected] = useState<Service | null>(null)
  const [scannerTarget, setScannerTarget] = useState<'search' | null>(null)

  // Form state for technician inputs
  const [repairAction, setRepairAction] = useState('')
  const [technicianNotes, setTechnicianNotes] = useState('')
  const [currentStatus, setCurrentStatus] = useState<Status>('İnceleniyor')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    async function loadData() {
      try {
        const profile = await getUserProfile()
        if (profile) setUserRole(profile.role)

        const fetchedServices = await getServices()
        setServices(fetchedServices)
        
        const params = new URLSearchParams(window.location.search)
        const servisNo = params.get('servis')
        if (servisNo) {
          setSearch(servisNo)
          const found = fetchedServices.find(s => s.id.toLowerCase() === servisNo.toLowerCase())
          if (found) {
            setSelected(found)
            setRepairAction(found.repairAction || '')
            setTechnicianNotes(found.technicianNotes || '')
            setCurrentStatus(found.status)
            setTimeout(() => {
              document.getElementById('service-detail')?.scrollIntoView({ behavior: 'smooth' })
            }, 100)
          }
        }
      } catch (e) {
        console.error(e)
      } finally {
        setLoading(false)
      }
    }
    loadData()
  }, [])

  const activeStatuses = ['Kayıt Alındı', 'İnceleniyor', 'Parça Bekleniyor', 'Ekran Değişimi Yapılıyor', 'Onarımda']

  const filtered = services.filter(s => {
    const matchesSearch = `${s.id} ${s.serial} ${s.issue}`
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

    if (!matchesDate) return false
    if (search.length > 5) return matchesSearch
    return activeStatuses.includes(s.status) && matchesSearch
  })

  function selectDetail(s: Service) {
    setSelected(s)
    setRepairAction(s.repairAction || '')
    setTechnicianNotes(s.technicianNotes || '')
    setCurrentStatus(s.status)
    setTimeout(() => {
      document.getElementById('service-detail')?.scrollIntoView({ behavior: 'smooth' })
    }, 100)
  }

  async function saveTechnicianUpdates(isFinished: boolean = false) {
    if (!selected) return
    setSaving(true)

    const now = new Date().toLocaleString('tr-TR')
    const finalStatus = isFinished ? 'Yapıldı' : currentStatus

    let history = selected.statusHistory || []
    
    if (selected.status !== finalStatus) {
      history = [...history, { status: finalStatus, note: 'Teknisyen durumu güncelledi', date: now }]
    }

    let warrantyUpdates = {}
    if (isFinished && !selected.warrantyStartDate) {
      warrantyUpdates = {
        warrantyStartDate: now,
        warrantyEndDate: addMonthsToDateString(now, selected.warrantyMonths || 6)
      }
    }

    const updated: Service = {
      ...selected,
      status: finalStatus,
      repairAction,
      technicianNotes,
      statusHistory: history,
      completedByTechnicianAt: isFinished ? now : selected.completedByTechnicianAt,
      ...warrantyUpdates
    }

    try {
      await saveService(updated)
      setSelected(updated)
      setServices(services.map(s => s.id === updated.id ? updated : s))
      
      if (isFinished) {
        alert('Onarım başarıyla tamamlandı. Yöneticiye "Hazır Aşamasında" olarak bildirildi.')
      } else {
        alert('Değişiklikler kaydedildi.')
      }
    } catch (e) {
      alert("Hata oluştu.")
    } finally {
      setSaving(false)
    }
  }

  const techStatuses: Status[] = ['İnceleniyor', 'Parça Bekleniyor', 'Ekran Değişimi Yapılıyor', 'Onarımda', 'Yapıldı']

  if (loading) return <div className="p-10 text-center">Yükleniyor...</div>

  return (
    <main className="p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <header className="bg-white rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:justify-between md:items-center">
          <div>
            <h1 className="text-3xl font-bold">Teknisyen Ekranı</h1>
            <p className="text-slate-500">Sadece onarım işlemlerine ve teknik detaylara odaklanın.</p>
          </div>
          <div className="flex gap-2 mt-4 md:mt-0">
            {(userRole === 'ADMIN' || userRole === 'CASHIER') && (
              <a href="/" className="bg-blue-100 text-blue-700 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-blue-200 text-center flex items-center justify-center">
                Yönetim Paneline Dön
              </a>
            )}
            <button onClick={() => exportServicesToExcel(filtered, 'TECHNICIAN')} className="bg-green-100 text-green-700 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-green-200">
              Excel'e Aktar
            </button>
            <button onClick={() => logout()} className="bg-red-50 text-red-600 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-red-100">Çıkış Yap</button>
          </div>
        </header>

        <section className="bg-white rounded-2xl p-5 shadow-sm">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4 gap-4">
            <h2 className="text-xl font-bold">Bekleyen ve Aktif Onarımlar</h2>
            <div className="flex flex-col md:flex-row w-full md:w-auto gap-3">
              <div className="flex gap-2 w-full md:w-64">
                <input 
                  placeholder="Servis no, IMEI veya arıza ara..." 
                  value={search} 
                  onChange={e => setSearch(e.target.value)} 
                  className="w-full border border-slate-300 rounded-xl px-4 py-2 text-sm" 
                />
                <button onClick={() => setScannerTarget('search')} className="bg-slate-800 text-white px-3 py-2 rounded-xl text-sm font-semibold hover:bg-slate-700 whitespace-nowrap">
                  📷 Okut
                </button>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-slate-500 whitespace-nowrap">Tarih:</span>
                <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-auto border border-slate-300 rounded-xl px-3 py-2 text-sm" />
                <span className="text-slate-400">-</span>
                <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-auto border border-slate-300 rounded-xl px-3 py-2 text-sm" />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left border-b bg-slate-50">
                  <th className="py-3 px-2 rounded-tl-xl">Servis No</th>
                  <th>Cihaz</th>
                  <th>Arıza</th>
                  <th>Durum</th>
                  <th>Atanan Servis</th>
                  <th className="rounded-tr-xl">İşlem</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(s => (
                  <tr key={s.id} className="border-b hover:bg-slate-50 transition cursor-pointer" onClick={() => selectDetail(s)}>
                    <td className="py-3 px-2 font-semibold">{s.id}</td>
                    <td>{s.brand} {s.model}<br /><span className="text-slate-400 text-xs">{s.serial}</span></td>
                    <td className="max-w-xs truncate">{s.issue}</td>
                    <td>
                      <span className={`px-2 py-1 rounded text-xs font-bold ${
                        s.status === 'Yapıldı' ? 'bg-green-100 text-green-800' : 
                        s.status === 'Onarımda' ? 'bg-blue-100 text-blue-800' : 
                        'bg-amber-100 text-amber-800'
                      }`}>
                        {s.status}
                      </span>
                    </td>
                    <td className="text-slate-600 font-medium">{s.assignedTechnicianName || '-'}</td>
                    <td>
                      <button onClick={(e) => { e.stopPropagation(); selectDetail(s); }} className="text-blue-600 font-semibold px-3 py-1 bg-blue-50 rounded-lg hover:bg-blue-100">İncele</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 && <p className="text-center text-slate-400 py-8">Gösterilecek aktif onarım kaydı bulunamadı.</p>}
          </div>
        </section>

        {selected && (
          <section id="service-detail" className="bg-white rounded-2xl p-6 shadow-sm border-t-4 border-t-blue-600">
            {selected.isWarrantyReturn && (
              <div className="mb-6 bg-red-600 text-white p-4 rounded-xl font-bold shadow-sm animate-pulse text-center text-lg">
                ⚠️ DİKKAT: GARANTİ İADESİ — Önceki servis no: {selected.warrantyParentServiceId}. Bu kayıt aynı arıza kapsamında kontrol edilmelidir.
              </div>
            )}
            <div className="flex justify-between items-start mb-6 border-b pb-4">
              <div>
                <h2 className="text-2xl font-bold">{selected.id}</h2>
                {selected.assignedTechnicianName && (
                  <p className="mt-1 inline-block bg-indigo-100 text-indigo-800 px-2 py-1 rounded text-xs font-bold">
                    Atanan: {selected.assignedTechnicianName}
                  </p>
                )}
              </div>
              <div className="text-right flex flex-col items-end gap-2">
                  <div>
                    <span className="block text-sm text-slate-500">Kayıt Tarihi</span>
                    <span className="font-semibold">{selected.createdAt}</span>
                  </div>
                  <button onClick={() => printLabel(selected, 'TECHNICIAN')} className="bg-slate-800 text-white px-3 py-1.5 rounded-lg text-sm font-semibold flex items-center gap-2">
                    🖨️ Etiket Bas
                  </button>
                </div>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              <div className="space-y-6">
                <div className="bg-slate-50 p-4 rounded-xl border">
                  <h3 className="font-bold text-slate-800 mb-3 border-b pb-2">Cihaz Bilgileri</h3>
                  <div className="grid grid-cols-2 gap-y-3 text-sm">
                    <span className="text-slate-500">Marka Model:</span> <span className="font-semibold">{selected.brand} {selected.model}</span>
                    <span className="text-slate-500">Ürün Tipi:</span> <span className="font-semibold">{selected.productType}</span>
                    <span className="text-slate-500">IMEI / Seri No:</span> <span className="font-semibold">{selected.serial || '-'}</span>
                    <span className="text-slate-500">Fiziki Durum:</span> <span className="font-semibold">{selected.condition || '-'}</span>
                    <span className="text-slate-500">Aksesuarlar:</span> <span className="font-semibold">{selected.accessories || '-'}</span>
                  </div>
                </div>

                <div className="bg-red-50 p-4 rounded-xl border border-red-100">
                  <h3 className="font-bold text-red-800 mb-2">Müşteri Arıza Şikayeti</h3>
                  <p className="text-slate-800 whitespace-pre-wrap">{selected.issue}</p>
                </div>

                {selected.photos && selected.photos.length > 0 && (
                  <div>
                    <h3 className="font-bold mb-3">Cihaz Fotoğrafları</h3>
                    <div className="grid grid-cols-2 gap-2">
                      {selected.photos.map((p, i) => (
                        <img key={i} src={p} alt="Cihaz" className="w-full h-32 object-cover rounded-xl border" />
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-4 bg-blue-50 p-5 rounded-2xl border border-blue-100">
                <h3 className="font-bold text-xl text-blue-900 border-b border-blue-200 pb-2">Teknisyen İşlem Alanı</h3>
                
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Cihazın Durumu</label>
                  <select 
                    value={currentStatus} 
                    onChange={e => setCurrentStatus(e.target.value as Status)} 
                    className="w-full border-blue-300 border rounded-xl px-4 py-3 bg-white focus:ring-blue-500"
                  >
                    {techStatuses.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Yapılan İşlem (Faturada Görünebilir)</label>
                  <textarea 
                    value={repairAction}
                    onChange={e => setRepairAction(e.target.value)}
                    placeholder="Örn: Orijinal ekran değişimi yapıldı."
                    className="w-full border border-blue-300 rounded-xl px-4 py-3 bg-white min-h-[100px]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Teknisyen Notu (Sadece Yönetici Görür)</label>
                  <textarea 
                    value={technicianNotes}
                    onChange={e => setTechnicianNotes(e.target.value)}
                    placeholder="Örn: Batarya %80 seviyesinde."
                    className="w-full border border-blue-300 rounded-xl px-4 py-3 bg-white min-h-[100px]"
                  />
                </div>

                <div className="pt-4 flex flex-col sm:flex-row gap-3">
                  <button 
                    onClick={() => saveTechnicianUpdates(false)}
                    disabled={saving}
                    className="flex-1 bg-white border-2 border-blue-600 text-blue-700 py-3 rounded-xl font-bold hover:bg-blue-50 transition disabled:opacity-50"
                  >
                    Notları Kaydet
                  </button>
                  <button 
                    onClick={() => saveTechnicianUpdates(true)}
                    disabled={saving}
                    className="flex-1 bg-green-600 text-white py-3 rounded-xl font-bold shadow-lg hover:bg-green-700 transition disabled:opacity-50"
                  >
                    ✅ Onarım Bitti
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        {scannerTarget && (
          <QrScannerModal 
            onClose={() => setScannerTarget(null)}
            onScan={(text) => {
              setSearch(text)
              setScannerTarget(null)
            }}
          />
        )}
      </div>
    </main>
  )
}
