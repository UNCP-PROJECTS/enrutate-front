# enrutate-front

Frontend del sistema de **monitoreo de flota y despacho de unidades de transporte masivo en Huancayo** (CASO-04). Es una aplicación de página única que consume la API del backend y muestra el día de operación en vivo.

Repositorio remoto: https://github.com/UNCP-PROJECTS/enrutate-front.git
Responsable del frontend: Arlette Suárez Román. Backend en el repositorio `enrutate-back`.

## Tecnologías

- React 19 y TypeScript 7
- Vite 8, con reenvío de `/api` a `http://127.0.0.1:8000`
- Tailwind CSS 4 (`@tailwindcss/vite`), con los tokens de color y tipografía en `src/app.css`
- lucide-react para los iconos
- Navegación por dirección (`#despacho`, `#paraderos`, `#programacion`, `#alertas`, `#flota`, `#conductores`, `#trazabilidad`) y consulta del tablero cada 5 segundos

## Estructura

| Carpeta | Contenido |
|---|---|
| `src/pantallas/` | Una pantalla por sección: Despacho, Paraderos, Programación, Alertas, Flota, Conductores y Trazabilidad |
| `src/componentes/` | Componentes del negocio: modales de flota y conductores, ventana de representación, visor de trazabilidad, buscador con recomendaciones, ficha de datos, tarjetas emergentes |
| `src/ui/` | Piezas genéricas: botón, campo, icono y etiqueta de estado |
| `src/dominio/` | Tipos, reglas de presentación, campos compartidos de alta y cambio (`campos.ts`) y formato de horas |
| `src/api/` | Cliente HTTP hacia la API del backend |

## Puesta en marcha

Primero debe estar corriendo el backend (ver el README de `enrutate-back`). Luego, desde la carpeta del repositorio:

```powershell
npm install
npm run dev
```

La aplicación queda en `http://localhost:5173`.

## Comprobaciones

```powershell
npm run typecheck
npm run build
```

`typecheck` revisa los tipos sin generar archivos. `build` ejecuta la misma revisión y luego compila la aplicación en `dist/`.

## Estado y pendientes

- No hay pruebas automatizadas de la interfaz; las pantallas se revisaron manualmente en el navegador.
- El mapa de puntos de control (RF-18) no está implementado.
- El contraste de texto (RNF-04) está por medir.
