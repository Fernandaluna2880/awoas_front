import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, KeyRound, Loader2, ShieldCheck } from 'lucide-react';
import Alert from '../components/Alert';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../utils/format';

export default function Verificar2FA() {
  const { twoFactorChallenge, requiresTwoFactor, verifyTwoFactor, cancelTwoFactor } =
    useAuth();
  const navigate = useNavigate();

  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!requiresTwoFactor) {
    return <Navigate to="/login" replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const session = await verifyTwoFactor(code.trim());
      navigate(
        session?.usuario?.rol === 'ROLE_ADMIN' ? '/admin' : '/destinos',
        { replace: true }
      );
    } catch (requestError) {
      setError(
        getApiErrorMessage(
          requestError,
          'No fue posible verificar el codigo. Intenta de nuevo.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = () => {
    cancelTwoFactor();
    navigate('/login', { replace: true });
  };

  return (
    <div className="container-page flex justify-center py-12 sm:py-20">
      <div className="w-full max-w-md rounded-3xl border border-slate-100 bg-white p-8 shadow-card">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
          <ShieldCheck className="h-7 w-7" />
        </span>

        <h1 className="mt-5 text-2xl font-extrabold text-slate-900">
          Verificacion de dos factores
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500">
          Ingresa el codigo de 6 digitos de tu app autenticadora. Tambien puedes
          usar un codigo de recuperacion si no tienes tu dispositivo a mano.
        </p>

        <div className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-600">
          Cuenta:{' '}
          <span className="font-semibold text-slate-800">
            {twoFactorChallenge?.usuario?.correo}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && <Alert type="error">{error}</Alert>}

          <div>
            <label htmlFor="code" className="label">
              Codigo 2FA
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
                className="input pl-10 text-center text-lg font-bold tracking-[0.3em]"
                placeholder="000000"
                maxLength={64}
                value={code}
                onChange={(event) => setCode(event.target.value)}
                required
              />
            </div>
          </div>

          <button type="submit" className="btn-primary w-full" disabled={submitting}>
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowRight className="h-4 w-4" />
            )}
            Verificar y continuar
          </button>
        </form>

        <button
          type="button"
          onClick={handleCancel}
          className="btn-ghost mt-4 w-full"
          disabled={submitting}
        >
          Cancelar y volver al login
        </button>
      </div>
    </div>
  );
}
