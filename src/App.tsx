import { useCallback, useEffect, useState, type ReactNode } from 'react';
import * as api from './api/cliente';
import { AppShell } from './componentes/AppShell';
import { FormLogin } from './componentes/FormLogin';
import { VISTAS } from './dominio/reglas';
import type { Yo } from './dominio/tipos';
import { AlertasPage } from './pantallas/AlertasPage';
import { ConductoresPage } from './pantallas/ConductoresPage';
import { DespachoPage } from './pantallas/DespachoPage';
import { FlotaPage } from './pantallas/FlotaPage';
import { ParaderosPage } from './pantallas/ParaderosPage';
import { ProgramacionPage } from './pantallas/ProgramacionPage';
import { TrazabilidadPage } from './pantallas/TrazabilidadPage';

/** Sección actual según el #hash. Sin sesión, la sección por defecto es el inicio de sesión. */
function useRuta(): string {
  const [ruta, setRuta] = useState(() => location.hash.slice(1) || 'login');
  useEffect(() => {
    const cambio = () => setRuta(location.hash.slice(1) || 'login');
    window.addEventListener('hashchange', cambio);
    return () => window.removeEventListener('hashchange', cambio);
  }, []);
  return ruta;
}

export function App() {
  const ruta = useRuta();
  const [yo, setYo] = useState<Yo | null>(null);
  const [rutaId, setRutaId] = useState<number | null>(null);
  const [activas, setActivas] = useState(0);
  const [cargando, setCargando] = useState(api.haySesion());
  const [error, setError] = useState<string | null>(null);

  const cargarSesion = useCallback(async () => {
    try {
      const [usuario, lista] = await Promise.all([api.yo(), api.rutas()]);
      setYo(usuario);
      setRutaId(lista[0]?.id ?? null);
      setError(null);
    } catch (e) {
      api.cerrarSesion();
      setYo(null);
      setError(api.mensajeDe(e));
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    if (api.haySesion()) void cargarSesion();
    else setCargando(false);
  }, [cargarSesion]);

  useEffect(() => {
    if (!yo) return;
    const contar = () =>
      api
        .alertas()
        .then((a) => setActivas(a.filter((x) => x.estado === 'activa').length))
        .catch(() => undefined);
    void contar();
    const id = window.setInterval(() => void contar(), 5000);
    return () => window.clearInterval(id);
  }, [yo]);

  const entrar = async (usuario: string, clave: string) => {
    try {
      await api.iniciarSesion(usuario, clave);
      setCargando(true);
      await cargarSesion();
      location.hash = 'despacho';
    } catch (e) {
      setError(api.mensajeDe(e));
    }
  };

  const salir = () => {
    api.cerrarSesion();
    setYo(null);
    location.hash = 'login';
  };

  if (cargando) return <p className="p-6 text-sm text-niebla">Cargando…</p>;

  if (!yo) {
    return (
      <div className="grid min-h-full place-items-center p-6">
        <FormLogin onEntrar={entrar} error={error} />
      </div>
    );
  }

  const permitidas = VISTAS.filter((v) => v.roles.some((r) => yo.roles.includes(r)));
  const vista = permitidas.find((v) => v.id === ruta) ?? permitidas[0];
  if (!vista) return <p className="p-6 text-sm">Tu usuario no tiene secciones asignadas.</p>;
  if (rutaId === null) {
    return <p className="p-6 text-sm">No hay rutas cargadas. Ejecuta el comando cargar_demo en el backend.</p>;
  }

  const esAdministrador = yo.roles.includes('Administrador');
  const esFiscalizador = yo.roles.includes('Fiscalizador');

  const paginas: Record<string, ReactNode> = {
    despacho: <DespachoPage rutaId={rutaId} usuario={yo.usuario} />,
    paraderos: <ParaderosPage rutaId={rutaId} usuario={yo.usuario} />,
    programacion: (
      <ProgramacionPage
        rutaId={rutaId}
        esAdministrador={esAdministrador}
        puedeGenerar={esAdministrador || yo.roles.includes('Despachador')}
      />
    ),
    trazabilidad: <TrazabilidadPage />,
    alertas: <AlertasPage />,
    flota: <FlotaPage esAdministrador={esAdministrador} puedeBloquear={esAdministrador || esFiscalizador} />,
    conductores: <ConductoresPage esAdministrador={esAdministrador} puedeSancionar={esAdministrador || esFiscalizador} />,
  };

  return (
    <AppShell yo={yo} vista={vista.id} titulo={vista.texto} alertasActivas={activas} onSalir={salir}>
      {paginas[vista.id]}
    </AppShell>
  );
}
