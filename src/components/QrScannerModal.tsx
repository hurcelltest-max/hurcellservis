'use client'

import { useEffect, useState } from 'react'
import { Html5Qrcode } from 'html5-qrcode'

interface Props {
  onScan: (decodedText: string) => void
  onClose: () => void
}

export default function QrScannerModal({ onScan, onClose }: Props) {
  const [error, setError] = useState<string | null>(null)
  
  useEffect(() => {
    let scanner: Html5Qrcode | null = null;
    
    // Slight delay to ensure DOM is ready for the scanner
    const timer = setTimeout(() => {
      scanner = new Html5Qrcode("qr-reader");
      
      scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decodedText) => {
          if (scanner && scanner.isScanning) {
            scanner.stop().then(() => {
              onScan(decodedText)
            }).catch(console.error)
          }
        },
        (err) => {
          // Ignore frequent scanning errors
        }
      ).catch((err) => {
        setError("Kameraya erişilemedi. Lütfen cihaz ayarlarından tarayıcınıza (Chrome/Safari) kamera izni verdiğinizden emin olun.")
        console.error(err)
      })
    }, 100)

    return () => {
      clearTimeout(timer)
      if (scanner && scanner.isScanning) {
        scanner.stop().catch(console.error)
      }
    }
  }, [onScan])

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex flex-col items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden relative shadow-2xl">
        <div className="p-4 bg-slate-100 flex justify-between items-center border-b">
          <h3 className="font-bold text-lg">Kamera ile Okut</h3>
          <button onClick={onClose} className="bg-red-100 text-red-600 px-4 py-1.5 rounded-lg font-bold hover:bg-red-200">
            Kapat
          </button>
        </div>
        
        <div className="p-4">
          {error ? (
            <div className="bg-red-50 text-red-600 p-4 rounded-xl text-center font-medium">
              {error}
            </div>
          ) : (
            <div id="qr-reader" className="w-full rounded-xl overflow-hidden bg-black" style={{ minHeight: '300px' }}></div>
          )}
          
          <p className="text-center text-sm text-slate-500 mt-4">
            Kamerayı etiketteki karekoda veya kutudaki barkoda yaklaştırın. Sistem otomatik olarak tanıyacaktır.
          </p>
        </div>
      </div>
    </div>
  )
}
