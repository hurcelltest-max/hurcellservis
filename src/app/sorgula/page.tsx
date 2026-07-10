'use client'

import { useEffect, useState } from 'react'
import { Service, customerTotal, getWarrantyStatus } from '../../lib/service'
import { searchService } from './actions'
import QrScannerModal from '@/components/QrScannerModal'

export default function SorgulaPage() {
  const [query, setQuery] = useState('')
  const [result, setResult] = useState<Service | null>(null)
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [showScanner, setShowScanner] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const servisNo = params.get('servis')
    if (servisNo) {
      setQuery(servisNo)
      handleSearch(servisNo)
    }
  }, [])

  async function handleSearch(q: string = query) {
    if (!q.trim()) return
    setLoading(true)
    setSearched(true)
    try {
      const data = await searchService(q)
      setResult(data)
    } catch (e) {
      console.error(e)
      setResult(null)
    } finally {
      setLoading(false)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter') handleSearch()
  }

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
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Örn: HRC-2026-0001, 05xx veya IMEI"
              className="w-full border rounded-xl px-4 py-3 text-lg focus:outline-none focus:ring-2 focus:ring-blue-500 flex-1"
            />
            <div className="flex gap-2">
              <button onClick={() => setShowScanner(true)} className="bg-slate-800 text-white px-4 py-3 rounded-xl font-bold hover:bg-slate-700 transition flex-shrink-0">
                📷 Okut
              </button>
              <button 
                onClick={() => handleSearch()}
                disabled={loading}
                className="bg-blue-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-blue-700 transition disabled:opacity-50 flex-1 sm:flex-initial"
              >
                Sorgula
              </button>
            </div>
          </div>
        </section>

        {loading && <div className="text-center p-6">Aranıyor...</div>}

        {searched && !loading && !result && (
          <div className="bg-white rounded-2xl p-6 shadow-sm text-center text-slate-500">
            Bu bilgilere ait servis kaydı bulunamadı.
          </div>
        )}

        {result && !loading && (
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

            {result.paymentStatus !== 'Ödendi' && (
              <div className="space-y-3">
                <button
                  onClick={() => {
                    alert('Sanal POS entegrasyonu yapıldıktan sonra online ödeme alabileceksiniz.')
                  }}
                  className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700 transition"
                >
                  Kredi Kartı ile Ödeme Yap
                </button>
              </div>
            )}

            <a
              href={`https://wa.me/905322269362?text=${encodeURIComponent(`Merhaba HürCELL, ${result.id} numaralı servis kaydım hakkında bilgi almak istiyorum.`)}`}
              target="_blank"
              className="block text-center bg-green-600 text-white py-3 rounded-xl font-semibold hover:bg-green-700 transition mt-4"
            >
              WhatsApp ile İletişime Geç
            </a>
          </section>
        )}

        {showScanner && (
          <QrScannerModal 
            onClose={() => setShowScanner(false)}
            onScan={(text) => {
              setQuery(text)
              setShowScanner(false)
              handleSearch(text)
            }}
          />
        )}
      </div>
    </main>
  )
}

function Info({ label, value }: { label: string, value: string }) {
  return (
    <div className="border-b pb-2 mb-2 last:border-0 last:mb-0 flex justify-between">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="font-semibold text-right">{value || '-'}</span>
    </div>
  )
}