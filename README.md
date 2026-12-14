# Pedidos y Entregas (App 2)

Aplicación web para negocios locales pequeños (panaderías, taquerías, cocinas) que hoy anotan sus pedidos en papel o en Excel. Registra pedidos, les cambia el estado (Pendiente → Preparando → En camino → Entregado, o Cancelado) y controla las entregas del día con su cobro.

## Stack

React 19 + Vite 7 + TypeScript 5.8 (estricto) + Tailwind CSS 4 + Firebase 13.4 (Auth + Firestore). Sin router.

Dos modos, misma interfaz de repositorio asíncrona (`src/data/repositorio.ts`):

- **Con Firebase configurado** (las 6 variables `VITE_FIREBASE_*`): entrada con cuenta de Google; sin sesión no se abre la app. Los pedidos viven en Firestore en `negocios/{negocioId}/pedidos/{pedidoId}`, con negocioId = UID del usuario; las reglas (`firestore.rules`) solo dejan leer/escribir el propio negocio. Un negocio nuevo arranca con los 4 pedidos semilla (fechas relativas hoy/ayer).
- **Sin Firebase** (modo local, aviso ámbar en pantalla): los pedidos viven en `localStorage` bajo la clave `app2:pedidos:v1`, con la misma semilla la primera vez. Sirve para probar antes de conectar.

En el código solo van los **nombres** de las variables (ver `.env.example`); los valores se ponen en Vercel (Preview y Production), nunca en el repo.

## Cómo correr el proyecto

```bash
npm install
npm run dev
```

Abrir la URL que muestra la terminal (por defecto `http://localhost:5173`). Sin `.env.local` corre en modo local.

## Gates

```bash
npm run typecheck   # tsc -b
npm run lint        # eslint .
npm run test        # vitest run
npm run build       # tsc -b && vite build
```

Cobertura: `npx vitest run --coverage`.

## Estructura

- `src/domain/pedidos.ts` — lógica pura: crearPedido, cambiarEstado, calcularTotal, validarPedido, semilla y resumen de entregas.
- `src/data/repositorio.ts` — interfaz asíncrona común; `repositorioLocal.ts` (localStorage, con respaldo si lo guardado está corrupto) y `repositorioFirestore.ts` (Firestore) detrás de ella.
- `src/data/firebase.ts` — configuración por variables de entorno; `src/auth/` — sesión con Google.
- `src/components/` — Pedidos, Entregas del día, detalle, formulario, puerta de login y navegación inferior.
- `firestore.rules` + `firebase.json` — reglas de aislamiento por negocio.
