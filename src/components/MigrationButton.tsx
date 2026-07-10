'use client'

import { useState } from 'react'
import { saveService } from '@/lib/api'
import { normalizeService } from '@/lib/service'

export default function MigrationButton() {
  const [loading, setLoading] = useState(false)

  async function handleMigrate() {
    if (!confirm('Dikkat: Bu işlem tarayıcınızın hafızasındaki (localStorage) tüm servis kayıtlarını Supabase veritabanına aktaracaktır. Devam etmek istiyor musunuz?')) {
      return
    }

    setLoading(true)
    try {
      const saved = localStorage.getItem('hurcell-services')
      if (!saved) {
        alert('Yerel hafızada aktarılacak kayıt bulunamadı.')
        setLoading(false)
        return
      }

      const localServices = JSON.parse(saved).map(normalizeService)
      
      let count = 0
      for (const service of localServices) {
        try {
          await saveService(service)
          count++
        } catch (err) {
          console.error(`Error saving service ${service.id}:`, err)
        }
      }

      alert(`Başarılı! ${count} adet kayıt Supabase'e aktarıldı. (Sayfayı yenileyin)`)
    } catch (e) {
      alert('Aktarım sırasında hata oluştu.')
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  return (
    <button 
      onClick={handleMigrate}
      disabled={loading}
      className="bg-indigo-100 text-indigo-700 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-indigo-200 transition-colors disabled:opacity-50"
    >
      {loading ? 'Aktarılıyor...' : 'Yerel Verileri Buluta Aktar'}
    </button>
  )
}
