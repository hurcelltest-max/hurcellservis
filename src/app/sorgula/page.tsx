'use client'

import { useEffect, useMemo, useState } from 'react'
import { Service, normalizeService, cleanPhone, customerTotal, getWarrantyStatus } from '../../lib/service'

export default function SorgulaPage() {
  const [services, setServices] = useState<Service[]>([])
  const [query, setQuery] = useState('')

  useEffect(() => {
    const saved = localStorage.getItem('hurcell-services')
    if (saved) {
      setServices(JSON.parse(saved).map(normalizeService))
    }

    const params = new URLSearchParams(window.location.search)
    const servisNo = params.get('servis')
    if (servisNo) setQuery(servisNo)
  }, [])

  function updateService(id: string, data: Partial<Service>) {
    const now = new Date().toLocaleString('tr-TR')
    const updatedServices = services.map(s => {
      if (s.id === id) {
        const updated = { ...s, ...data }
        
        // Eğer data'da status değişimi yoksa geçmişe eklemeyelim ama 
        // approvalStatus veya paymentStatus gibi onaylar değişirse ekleyebiliriz (tercihe bağlı).
        // Şu an sadece approval/payment değişiyor, ana status değişmiyor o yüzden history'ye eklemeyebiliriz.
        
        return updated
      }
      return s
    })
    
    setServices(updatedServices)
    localStorage.setItem('hurcell-services', JSON.stringify(updatedServices))
  }

  const result = useMemo(() => {
    if (!query.trim()) return null
    const q = query.toLowerCase().trim()
    const qPhone = cleanPhone(query)

    return services.find(s =>
      s.id.toLowerCase() === q ||
      (qPhone.length > 5 && cleanPhone(s.phone).includes(qPhone)) ||
      (s.serial && s.serial.toLowerCase().includes(q))
    ) || null
  }, [query, services])

  return (
    <main className="p-4 md:p-8">
      <div className="max-w-2xl mx-auto space-y-6">
        <header className="bg-white rounded-2xl p-6 shadow-sm text-center">
          <h1 className="text-3xl font-bold">HürCELL Servis Sorgulama</h1>
          <p className="text-slate-500 mt-2">
            Servis numarası, telefon numarası veya IMEI / seri no ile cihaz durumunuzu sorgulayın.
          </p>
        </header>

        <section className="bg-white rounded-2xl p-6 shadow-sm">
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Örn: HRC-2026-0001, 05xx xxx xx xx veya IMEI"
            className="w-full border rounded-xl px-4 py-3 text-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </section>

        {query && !result && (
          <div className="bg-white rounded-2xl p-6 shadow-sm text-center text-slate-500">
            Bu bilgilere ait servis kaydı bulunamadı.
          </div>
        )}

        {result && (
          <section className="bg-white rounded-2xl p-6 shadow-sm space-y-6">
            <div>
              <p className="text-sm text-slate-500">Servis No</p>
              <h2 className="text-2xl font-bold">{result.id}</h2>
            </div>

            {result.status === 'Teslim Alınabilir' ? (
              <div className="p-6 rounded-2xl bg-emerald-100 border-2 border-emerald-500 text-center animate-pulse">
                <h3 className="text-3xl font-bold text-emerald-800 mb-2">Cihazınız teslim alınmaya hazır! 🎉</h3>
                <p className="text-emerald-700">İşlemler tamamlandı, cihazınızı HürCELL mağazamızdan teslim alabilirsiniz.</p>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-blue-50 border border-blue-100">
                <p className="text-sm text-blue-700">Güncel Durum</p>
                <p className="text-2xl font-bold text-blue-700">{result.status}</p>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4">
              <Info label="Cihaz" value={`${result.brand} ${result.model}`} />
              <Info label="Ürün Tipi" value={result.productType} />
              <Info label="Arıza Açıklaması" value={result.issue} />
              <Info label="Servis Notu" value={result.notes || 'Henüz ek bir not girilmedi.'} />
              <Info label="Teklif Onayı" value={result.approvalStatus || 'Onay Bekliyor'} />
              <Info label="Ödeme Durumu" value={result.paymentStatus || 'Ödenmedi'} />
            </div>

            <div className="border rounded-xl p-4 bg-slate-50">
              <h3 className="font-bold mb-3">Ücret Bilgisi</h3>
              <Info label="Servis Tutarı" value={`${result.salePrice || 0} TL`} />
              <Info label="İşçilik" value={`${result.laborPrice || 0} TL`} />
              <Info label="Parça" value={`${result.partPrice || 0} TL`} />
              {Number(result.discount || 0) > 0 && <Info label="İndirim" value={`-${result.discount} TL`} />}
              <div className="mt-2 pt-2 border-t font-bold text-lg flex justify-between">
                <span>Ödenecek Toplam</span>
                <span>{customerTotal(result)} TL</span>
              </div>
            </div>

            {result.warrantyStartDate && (
              <div className="border rounded-xl p-4 bg-green-50 border-green-100">
                <h3 className="font-bold mb-3 text-green-900">Garanti Durumu</h3>
                <div className="grid sm:grid-cols-2 gap-4">
                  <Info label="Durum" value={getWarrantyStatus(result.warrantyStartDate, result.warrantyEndDate)} />
                  <Info label="Süre" value={`${result.warrantyMonths} Ay`} />
                  <Info label="Başlangıç" value={result.warrantyStartDate} />
                  <Info label="Bitiş" value={result.warrantyEndDate} />
                </div>
                <div className="mt-4 pt-3 border-t border-green-200">
                  <p className="text-xs text-green-800 text-justify">
                    {result.warrantyTerms}
                  </p>
                </div>
              </div>
            )}

            <div className="border rounded-xl p-4">
              <h3 className="font-bold mb-4">Servis Durum Geçmişi</h3>
              <div className="space-y-4">
                {result.statusHistory.map((h, i) => (
                  <div key={i} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className="w-3 h-3 bg-blue-500 rounded-full mt-1.5"></div>
                      {i !== result.statusHistory.length - 1 && <div className="w-0.5 h-full bg-blue-200 mt-1"></div>}
                    </div>
                    <div className="pb-4">
                      <p className="font-bold text-slate-800">{h.status}</p>
                      <p className="text-sm text-slate-500">{h.date}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              {result.approvalStatus !== 'Onaylandı' && result.approvalStatus !== 'Reddedildi' && (
                <div className="flex gap-2">
                  <button
                    onClick={() => updateService(result.id, { approvalStatus: 'Onaylandı' })}
                    className="flex-1 bg-green-600 text-white py-3 rounded-xl font-semibold hover:bg-green-700 transition"
                  >
                    Teklifi Onaylıyorum
                  </button>
                  <button
                    onClick={() => updateService(result.id, { approvalStatus: 'Reddedildi' })}
                    className="flex-1 bg-red-600 text-white py-3 rounded-xl font-semibold hover:bg-red-700 transition"
                  >
                    Teklifi Reddediyorum
                  </button>
                </div>
              )}

              {result.paymentStatus !== 'Ödendi' && (
                <button
                  onClick={() => {
                    alert('Demo ödeme alındı olarak işaretlendi. Gerçek ödeme için sanal pos entegrasyonu yapılacak.')
                    updateService(result.id, { paymentStatus: 'Ödendi' })
                  }}
                  className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700 transition"
                >
                  Ödeme Yap (Demo)
                </button>
              )}
            </div>

            {result.photos && result.photos.length > 0 && (
              <div className="border rounded-xl p-4">
                <h3 className="font-bold mb-3">Cihaz Fotoğrafları</h3>
                <div className="grid grid-cols-2 gap-3">
                  {result.photos.map((p, i) => (
                    <img key={i} src={p} alt="Cihaz" className="w-full h-36 object-cover rounded-xl border" />
                  ))}
                </div>
              </div>
            )}

            <a
              href={`https://wa.me/9053222269362?text=${encodeURIComponent(`Merhaba HürCELL, ${result.id} numaralı servis kaydım hakkında bilgi almak istiyorum.`)}`}
              target="_blank"
              className="block text-center bg-green-600 text-white py-3 rounded-xl font-semibold hover:bg-green-700 transition mt-4"
            >
              WhatsApp ile İletişime Geç
            </a>
          </section>
        )}
      </div>
    </main>
  )
}

function Info({ label, value }: { label: string, value: string }) {
  return (
    <div className="border-b pb-2 mb-2 last:border-0 last:mb-0">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="font-semibold">{value || '-'}</p>
    </div>
  )
}