import { login } from './actions'

export default async function LoginPage(props: { searchParams: Promise<{ message: string }> }) {
  const searchParams = await props.searchParams
  const message = searchParams?.message

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl overflow-hidden">
        <div className="bg-slate-900 p-6 text-center">
          <h1 className="text-3xl font-bold text-white tracking-tight">HürCELL</h1>
          <p className="text-slate-400 mt-2 text-sm">Teknik Servis Yönetim Sistemi</p>
        </div>
        
        <div className="p-8">
          <h2 className="text-2xl font-bold text-slate-800 mb-6 text-center">Giriş Yap</h2>
          
          <form className="space-y-5" action={login}>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1" htmlFor="email">
                E-posta Adresi
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                placeholder="ornek@hurcell.com"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-slate-900"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1" htmlFor="password">
                Şifre
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                placeholder="••••••••"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors text-slate-900"
              />
            </div>

            {message && (
              <div className="p-4 bg-red-50 border border-red-200 text-red-600 text-sm rounded-xl text-center">
                {message}
              </div>
            )}

            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-xl transition-all active:scale-[0.98] shadow-lg shadow-blue-600/20 mt-4"
            >
              Giriş Yap
            </button>
          </form>
          
          <div className="mt-6 text-center">
            <a href="/sorgula" className="text-sm text-blue-600 hover:text-blue-800 font-medium transition-colors">
              &larr; Müşteri Cihaz Sorgulama Ekranına Dön
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
