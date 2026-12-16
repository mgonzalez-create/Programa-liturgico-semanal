import { AlertCircle, Eye, EyeOff, Lock, Palette, UserCheck } from 'lucide-react';
import { FormEvent, useState } from 'react';

interface LoginScreenProps {
  onVerifyPassword: (password: string, rememberDevice: boolean) => boolean;
  onLoginAsGuest?: () => void;
}

export function LoginScreen({ onVerifyPassword, onLoginAsGuest }: LoginScreenProps) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberDevice, setRememberDevice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const ok = onVerifyPassword(password, rememberDevice);
    if (!ok) {
      setError('Contraseña incorrecta. Verifica e intenta de nuevo.');
    } else {
      setError(null);
      setPassword('');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col justify-between px-6 py-8">
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <span className="font-serif text-xl font-bold tracking-tight text-slate-900">
          Weekly Liturgical Ordo
        </span>
        <span className="text-xs text-slate-500">Connecticut · NA Apostolate Houses</span>
      </header>

      <main className="flex-1 flex items-center justify-center py-10">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-lg p-7 sm:p-8 space-y-6 shadow-xs">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-800">
              <Lock className="w-3.5 h-3.5" />
              <span>Acceso de Sacristía · Modo Editor</span>
            </div>
            <h1 className="font-serif text-2xl font-bold text-slate-900 text-balance">
              Iniciar sesión como Editor
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Ingresa la contraseña de sacristía para editar horarios, grupos, reglas y datos compartidos del Ordo.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="sacristy-password"
                className="block text-xs font-medium text-slate-700"
              >
                Contraseña de Editor
              </label>
              <div className="relative">
                <input
                  id="sacristy-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  autoFocus
                  autoComplete="current-password"
                  placeholder="Ingresa la contraseña"
                  className={`w-full pl-3.5 pr-11 py-2.5 text-sm bg-white border rounded-md focus:outline-none transition-colors ${
                    error
                      ? 'border-red-500 focus:border-red-600 text-slate-900'
                      : 'border-slate-200 focus:border-indigo-700 text-slate-900'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-slate-700 rounded transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberDevice}
                onChange={(e) => setRememberDevice(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-700 focus:ring-indigo-600"
              />
              <span className="leading-relaxed">
                Recordar acceso de Editor en este navegador (entrar libremente hasta cerrar sesión).
              </span>
            </label>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 px-3 py-2.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md"
              >
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-indigo-700 rounded-md hover:bg-indigo-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 inline-flex items-center justify-center gap-2"
            >
              <UserCheck className="w-4 h-4" />
              Entrar como Editor
            </button>
          </form>

          {onLoginAsGuest && (
            <div className="pt-4 border-t border-slate-200 space-y-2.5">
              <button
                type="button"
                onClick={onLoginAsGuest}
                className="w-full py-2.5 px-4 text-sm font-semibold text-slate-800 bg-slate-100 border border-slate-300 rounded-md hover:bg-slate-200/80 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2 inline-flex items-center justify-center gap-2"
              >
                <Palette className="w-4 h-4 text-indigo-700" />
                Ingresar como invitado
              </button>
              <p className="text-[11px] text-slate-500 leading-relaxed text-center">
                Sin contraseña: podrás consultar todo el Ordo en modo lectura y crear o modificar únicamente <strong>tus propios diseños</strong>.
              </p>
            </div>
          )}
        </div>
      </main>

      <footer className="max-w-5xl w-full mx-auto text-center">
        <p className="font-serif italic text-xs text-slate-500">
          Through the Kingdom of Christ to the Glory of God!
        </p>
      </footer>
    </div>
  );
}
