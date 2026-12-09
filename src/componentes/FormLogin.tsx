import { useState, type FormEvent } from 'react';
import { Boton } from '../ui/Boton';
import { Campo } from '../ui/Campo';

/** Organismo: inicio de sesión. No preselecciona ningún usuario ni clave. */
export function FormLogin({
  onEntrar,
  error,
}: {
  onEntrar: (usuario: string, clave: string) => Promise<void>;
  error: string | null;
}) {
  const [usuario, setUsuario] = useState('');
  const [clave, setClave] = useState('');
  const [enviando, setEnviando] = useState(false);

  const enviar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    setEnviando(true);
    try {
      await onEntrar(usuario, clave);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={enviar} className="w-full max-w-sm space-y-5 rounded-2xl bg-white p-7 ring-1 ring-linea">
      <div className="space-y-1">
        <p className="text-sm text-niebla">Monitoreo de flota · demostración</p>
        <h1 className="text-xl font-semibold text-balance">Iniciar sesión</h1>
      </div>
      <Campo
        id="usuario"
        etiqueta="Usuario"
        autoComplete="username"
        value={usuario}
        onChange={(e) => setUsuario(e.target.value)}
        required
      />
      <Campo
        id="clave"
        etiqueta="Contraseña"
        type="password"
        autoComplete="current-password"
        value={clave}
        onChange={(e) => setClave(e.target.value)}
        required
      />
      {error && (
        <p role="alert" className="rounded-md bg-critica/10 px-3 py-2 text-sm text-critica">
          {error}
        </p>
      )}
      <Boton type="submit" className="w-full" disabled={enviando}>
        {enviando ? 'Entrando…' : 'Entrar'}
      </Boton>
    </form>
  );
}
