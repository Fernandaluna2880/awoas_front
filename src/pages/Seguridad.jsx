import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  KeyRound,
  Loader2,
  QrCode,
  ShieldCheck,
  ShieldOff,
} from 'lucide-react';
import Alert from '../components/Alert';
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../utils/format';

export default function Seguridad() {
  const {
    usuario,
    setupTwoFactor,
    enableTwoFactor,
    disableTwoFactor,
  } = useAuth();

  const enabled = Boolean(usuario?.twoFactorEnabled);

  const [setup, setSetup] = useState(null);
  const [codes, setCodes] = useState(null);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  const runAction = async (action) => {
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      await action();
    } catch (requestError) {
      setError(
        getApiErrorMessage(requestError, 'No fue posible completar la operacion.')
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSetup = () =>
    runAction(async () => {
      const data = await setupTwoFactor();
      setCodes(null);
      setSetup(data);
      setCode('');
    });

  const handleEnable = (event) =>
    runAction(async () => {
      const data = await enableTwoFactor(code.trim());
      setCodes(data.codes);
      setSetup(null);
      setCode('');
      setSuccess('2FA activado correctamente. Guarda tus codigos de recuperacion.');
    });

  const handleDisable = (event) =>
    runAction(async () => {
      await disableTwoFactor(password);
      setPassword('');
      setCodes(null);
      setSetup(null);
      setSuccess('La autenticacion de dos factores fue desactivada.');
    });

  const handleCopy = async () => {
    if (!codes?.length) return;
    try {
      await navigator.clipboard.writeText(codes.join('\n'));
      setCopied(true);
    } catch {
      setError('No se pudo copiar al portapapeles. Copia los codigos manualmente.');
    }
  };

  return (
    <div className="container-page max-w-3xl py-10 sm:py-14">
      <div className="rounded-3xl border border-slate-100 bg-white p-8 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Seguridad de la cuenta
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Configura la autenticacion de dos factores con una app TOTP.
            </p>
          </div>

          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${
              enabled
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-amber-50 text-amber-700'
            }`}
          >
            {enabled ? '2FA ACTIVO' : '2FA DESACTIVADO'}
          </span>
        </div>

        <div className="mt-6 space-y-4">
          {error && <Alert type="error">{error}</Alert>}
          {success && <Alert type="success">{success}</Alert>}
        </div>

        {enabled ? (
          <section className="mt-8 border-t border-slate-100 pt-8">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-bold text-slate-900">Tu cuenta esta protegida</h2>
                <p className="text-sm text-slate-500">
                  Necesitaras el codigo de tu app cada vez que inicies sesion.
                </p>
              </div>
            </div>

            <form onSubmit={handleDisable} className="mt-6 max-w-md space-y-4">
              <div>
                <label htmlFor="password-disable" className="label">
                  Contrasena para desactivar 2FA
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="password-disable"
                    type="password"
                    className="input pl-10"
                    autoComplete="current-password"
                    placeholder="Tu contrasena"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                  />
                </div>
              </div>
              <button type="submit" className="btn-secondary" disabled={busy}>
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ShieldOff className="h-4 w-4" />
                )}
                Desactivar 2FA
              </button>
            </form>
          </section>
        ) : (
          <section className="mt-8 border-t border-slate-100 pt-8">
            {!setup && !codes && (
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="max-w-lg">
                  <h2 className="font-bold text-slate-900">
                    Activa la verificacion en dos pasos
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-slate-500">
                    Usa Google Authenticator, Authy o cualquier app compatible
                    con TOTP. Ademas recibiras codigos de recuperacion de un solo
                    uso por si pierdes el dispositivo.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSetup}
                  className="btn-primary"
                  disabled={busy}
                >
                  {busy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <QrCode className="h-4 w-4" />
                  )}
                  Configurar 2FA
                </button>
              </div>
            )}

            {setup && (
              <div className="grid gap-6 sm:grid-cols-[auto_1fr]">
                <div className="rounded-2xl border border-slate-200 bg-white p-3">
                  <img
                    src={setup.qrCodeDataUri}
                    alt="QR de configuracion 2FA"
                    className="h-44 w-44"
                  />
                </div>

                <div>
                  <h2 className="font-bold text-slate-900">1. Escanea el QR</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Si no puedes escanearlo, copia este secreto en tu app:
                  </p>
                  <code className="mt-2 block break-all rounded-xl bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700">
                    {setup.secret}
                  </code>

                  <form onSubmit={handleEnable} className="mt-5 max-w-xs space-y-3">
                    <label htmlFor="code-enable" className="label">
                      2. Codigo de 6 digitos
                    </label>
                    <input
                      id="code-enable"
                      className="input text-center text-lg font-bold tracking-[0.3em]"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      placeholder="000000"
                      value={code}
                      onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))}
                      required
                    />
                    <button type="submit" className="btn-primary w-full" disabled={busy}>
                      {busy ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <ShieldCheck className="h-4 w-4" />
                      )}
                      Activar 2FA
                    </button>
                  </form>
                </div>
              </div>
            )}

            {codes && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
                <div className="flex items-center gap-2 text-amber-800">
                  <AlertTriangle className="h-5 w-5" />
                  <h2 className="font-bold">Guarda tus codigos de recuperacion</h2>
                </div>
                <p className="mt-1 text-sm text-amber-800/80">
                  Se muestran una sola vez. Cada codigo sirve para entrar una
                  unica vez si pierdes tu app autenticadora.
                </p>
                <div className="mt-4 grid gap-1 rounded-xl bg-white p-4 font-mono text-sm text-slate-800 sm:grid-cols-2">
                  {codes.map((recoveryCode) => (
                    <span key={recoveryCode}>{recoveryCode}</span>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="btn-secondary mt-4"
                >
                  {copied ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                  {copied ? 'Copiados' : 'Copiar codigos'}
                </button>
              </div>
            )}
          </section>
        )}
      </div>

      <p className="sr-only">Usuario: {usuario?.correo}</p>
    </div>
  );
}
