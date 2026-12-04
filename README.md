# Misión Juvenil

Aplicación web para el seguimiento de los jóvenes de Misión Juvenil (IPUC): registro de personas, visitas y estado de cada una. Pensada para usarse desde el celular.

## Tecnologías

Vue 3 + Vite · Vue Router · Pinia · Supabase (base de datos y acceso) · `@lucide/vue` (iconos) · Source Sans 3 (tipografía)

## Puesta en marcha

```bash
npm install
```

Crea `.env.local` en la raíz con los datos de tu proyecto de Supabase (usa `.env.example` como guía):

```text
VITE_SUPABASE_URL=https://TU-PROYECTO.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxxxxxx
```

Usa solo la llave **publishable**, nunca la `secret`. `.env.local` no se sube a Git.

```bash
npm run dev      # desarrollo en http://localhost:5173
npm run build    # versión de producción
```

## Estructura

```text
public/              Iconos, favicon y foto del login
src/
  components/        NavBar, StatCard, BautizadosBanner
  views/             Inicio, LoginView, PerfilView
  services/          supabase.js, sesion.js, personas.js
  router/index.js    Rutas
```

## Base de datos

Supabase con tres tablas (`perfiles`, `personas`, `visitas`) protegidas con Row Level Security: solo accede quien inició sesión y tiene una fila en `perfiles`. El registro público está desactivado; los usuarios se crean a mano en **Authentication → Users**.

## Estado

| Sección | Estado |
|---|---|
| Navegación, Inicio, Login, Perfil, Cerrar sesión | Hecho |
| Login con Google | Pendiente |
| Protección de rutas | Pendiente |
| Simpa, Plan, Visitas, Enseñar, Stats | Pendiente |

