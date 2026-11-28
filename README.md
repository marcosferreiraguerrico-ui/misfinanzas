# Mis Finanzas — Sistema de control de finanzas personales

Aplicación web para registrar tu dinero, ingresos, gastos y transferencias, con panel de control, gráficos e informes.
Funciona en computadora y celular, guarda todo en una base de datos real (Supabase) y cada usuario ve solo sus datos.

- **Moneda:** pesos argentinos (`$ 150.000,00`)
- **Fechas:** DD/MM/AAAA, zona horaria `America/Argentina/Buenos_Aires`
- **Tecnologías:** Next.js 15 · React 19 · TypeScript · Tailwind CSS · Supabase · Recharts · Lucide React · Vercel

---

## Índice

1. [Qué incluye](#1-qué-incluye)
2. [Crear el proyecto en Supabase (la base de datos)](#2-crear-el-proyecto-en-supabase)
3. [Crear las tablas y la seguridad](#3-crear-las-tablas-y-la-seguridad)
4. [Configurar el inicio de sesión](#4-configurar-el-inicio-de-sesión)
5. [Conseguir las claves](#5-conseguir-las-claves)
6. [Subir el proyecto a GitHub](#6-subir-el-proyecto-a-github)
7. [Publicar en Vercel](#7-publicar-en-vercel)
8. [Último paso: avisarle a Supabase cuál es tu dirección web](#8-último-paso-avisarle-a-supabase-tu-dirección-web)
9. [Cómo hacer cambios (se publican solos)](#9-cómo-hacer-cambios)
10. [Probar en tu computadora (opcional)](#10-probar-en-tu-computadora-opcional)
11. [Estructura del proyecto](#11-estructura-del-proyecto)
12. [Cómo funciona por dentro](#12-cómo-funciona-por-dentro)
13. [Problemas frecuentes](#13-problemas-frecuentes)

---

## 1. Qué incluye

| Sección | Qué hace |
|---|---|
| **Panel principal** | Dinero total, ingresos, gastos y balance del período; gráfico de ingresos y gastos; evolución del dinero; gastos por categoría; últimos movimientos; saldo de cada medio de pago. Períodos: Hoy, Esta semana, Este mes, Últimos 3 meses, Este año, Personalizado. |
| **Mi dinero** | Una tarjeta por medio de pago (Efectivo, Mercado Pago, Cuenta bancaria) con su saldo. Permite cargar y corregir los saldos iniciales. |
| **Registrar ingreso** | Importe, fecha, concepto, tipo de ingreso y dónde lo recibiste. Se suma al saldo automáticamente. |
| **Registrar gasto** | Importe, fecha, descripción, categoría (con íconos) y medio de pago. Se descuenta automáticamente. |
| **Transferencias** | Mover dinero entre tus cuentas. **No** cuenta como ingreso ni como gasto. |
| **Movimientos** | Historial completo con búsqueda, filtros (fecha, categoría, medio, tipo), edición y eliminación con confirmación. |
| **Informes** | Ingresos, gastos, ahorro, mayores gastos, categorías, comparación mensual y evolución del saldo. Navegación por meses y años anteriores. |
| **Categorías** | Crear, editar y eliminar categorías propias (con ícono y color). |

Además: botón **+** para cargar un gasto desde cualquier pantalla, protección contra guardados duplicados, sincronización en tiempo real entre dispositivos, inicio de sesión con correo y contraseña, y recuperación de contraseña.

---

## 2. Crear el proyecto en Supabase

Supabase es el servicio gratuito donde se guardan tus datos.

1. Entrá a **https://supabase.com** y tocá **Start your project**. Registrate (podés usar tu cuenta de GitHub).
2. Tocá **New project**.
3. Completá:
   - **Name:** `finanzas-personales`
   - **Database Password:** tocá *Generate a password* y **guardala** en un lugar seguro (no la vas a necesitar para la app, pero conviene tenerla).
   - **Region:** elegí **South America (São Paulo)** (la más cercana a Argentina).
4. Tocá **Create new project** y esperá 1–2 minutos hasta que termine de prepararse.

## 3. Crear las tablas y la seguridad

1. En el menú de la izquierda de Supabase, entrá a **SQL Editor**.
2. Tocá **New query** (o el botón **+**).
3. Abrí el archivo **`supabase/schema.sql`** de este proyecto, copiá **todo** su contenido y pegalo en el editor.
4. Tocá **Run** (abajo a la derecha). Tiene que aparecer *"Success. No rows returned"*.

Listo: eso creó las tablas, los cálculos de saldos, las **políticas de seguridad RLS** (cada usuario solo puede ver y modificar sus propios datos), las categorías iniciales y la sincronización en tiempo real.
Si alguna vez lo ejecutás de nuevo, no se rompe ni se borra nada.

## 4. Configurar el inicio de sesión

1. En Supabase andá a **Authentication → Sign In / Providers** y verificá que **Email** esté habilitado (viene así por defecto).
2. **Confirmación de correo** (opción *Confirm email*):
   - **Activada** (recomendado): al registrarte te llega un mail para confirmar la cuenta.
   - **Desactivada**: entrás directo al registrarte. Es más simple si la app es solo para vos.
3. Opcional pero recomendado si la app es solo para vos: una vez que creaste tu cuenta, en **Authentication → Sign In / Providers** desactivá **Allow new users to sign up**, así nadie más puede registrarse.

> Nota: el servicio de correo gratuito de Supabase envía pocos mails por hora. Para uso personal alcanza.

## 5. Conseguir las claves

1. En Supabase, tocá **Project Settings** (ícono de engranaje) → **API** (o **Data API** / **API Keys**, según la versión).
2. Copiá estos dos valores:
   - **Project URL** → algo como `https://abcdefghijk.supabase.co`
   - **anon public** key (puede aparecer como *anon* o *publishable*) → un texto largo
3. Estas son las dos variables que usa la app:

| Variable | Valor |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | el **Project URL** |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | la clave **anon public** |

> ⚠️ **Nunca** uses ni compartas la clave **service_role** (o *secret*). La clave *anon* es segura para usar en la app porque la seguridad la dan las políticas RLS.

## 6. Subir el proyecto a GitHub

> Si el repositorio ya está creado en GitHub con este código, salteá este paso.

**Opción fácil (sin programas):**

1. Entrá a **https://github.com** e iniciá sesión (o creá una cuenta).
2. Arriba a la derecha tocá **+ → New repository**.
3. **Repository name:** `finanzas-personales`. Elegí **Private**. **No** marques "Add a README". Tocá **Create repository**.
4. En la página que aparece, tocá el enlace **uploading an existing file**.
5. Descomprimí el ZIP del proyecto en tu computadora, abrí la carpeta `finanzas-personales`, seleccioná **todo su contenido** (las carpetas `src`, `public`, `supabase` y todos los archivos) y arrastralo a la página de GitHub.
   - No subas la carpeta `node_modules` ni archivos `.env.local` si los tuvieras.
6. Abajo tocá **Commit changes**.

**Opción con GitHub Desktop:** instalá https://desktop.github.com, elegí *File → Add local repository*, seleccioná la carpeta, y luego *Publish repository*.

## 7. Publicar en Vercel

1. Entrá a **https://vercel.com** y tocá **Sign Up** → **Continue with GitHub** (así quedan conectados).
2. Tocá **Add New… → Project**.
3. En la lista de repositorios buscá **finanzas-personales** y tocá **Import**.
   (Si no aparece, tocá *Adjust GitHub App Permissions* y dale acceso a ese repositorio.)
4. **Framework Preset:** Next.js (se detecta solo). No cambies nada más.
5. Desplegá la sección **Environment Variables** y agregá las dos variables del paso 5:
   - Key `NEXT_PUBLIC_SUPABASE_URL` → Value: tu Project URL
   - Key `NEXT_PUBLIC_SUPABASE_ANON_KEY` → Value: tu clave anon
6. Tocá **Deploy** y esperá 1–2 minutos.
7. Vercel te muestra la dirección de tu app, por ejemplo `https://finanzas-personales-tunombre.vercel.app`. **Copiala.**

> Si te olvidaste de cargar las variables, la app muestra una pantalla "Falta conectar la base de datos". Cargalas en
> **Project → Settings → Environment Variables** y luego en **Deployments** tocá los tres puntitos del último → **Redeploy**.

## 8. Último paso: avisarle a Supabase tu dirección web

Esto hace que los mails de confirmación y de recuperación de contraseña lleven a tu app.

1. En Supabase: **Authentication → URL Configuration**.
2. **Site URL:** pegá la dirección de Vercel (ej. `https://finanzas-personales-tunombre.vercel.app`).
3. En **Redirect URLs** tocá **Add URL** y agregá:
   - `https://finanzas-personales-tunombre.vercel.app/**`
   - `http://localhost:3000/**` (solo si vas a probar en tu computadora)
4. Guardá.

**¡Listo!** Entrá a tu dirección de Vercel, tocá **Registrate**, creá tu cuenta y cargá tus saldos iniciales.
En el celular, abrí la misma dirección y usá *"Agregar a pantalla de inicio"* para tenerla como una app.

## 9. Cómo hacer cambios

Vercel queda conectado a GitHub: **cada vez que se sube un cambio al repositorio (rama `main`), Vercel publica la nueva versión automáticamente** en 1–2 minutos. No hay que hacer nada más.
Podés ver el estado de cada publicación en Vercel → tu proyecto → **Deployments**.

## 10. Probar en tu computadora (opcional)

Necesitás tener instalado **Node.js 18.18 o superior** (https://nodejs.org, versión LTS).

```bash
npm install
```

Copiá `.env.example` como `.env.local` y completá tus dos claves. Después:

```bash
npm run dev
```

Abrí http://localhost:3000. Otros comandos: `npm run build` (compilar para producción), `npm run typecheck` (revisar tipos).

## 11. Estructura del proyecto

```
finanzas-personales/
├── supabase/
│   └── schema.sql                 ← Tablas, saldos, políticas RLS, datos iniciales, tiempo real
├── public/icon.svg                ← Ícono de la app
├── src/
│   ├── middleware.ts              ← Protege las páginas: sin sesión → /login
│   ├── app/
│   │   ├── layout.tsx             ← Estructura general, fuente, avisos
│   │   ├── globals.css
│   │   ├── (auth)/login | registro | recuperar   ← Pantallas de acceso
│   │   ├── auth/callback/route.ts ← Recibe los enlaces de los mails
│   │   ├── auth/nueva-clave       ← Cambiar contraseña
│   │   ├── configurar             ← Aviso si faltan las claves
│   │   └── (app)/                 ← Pantallas de la app (requieren sesión)
│   │       ├── layout.tsx         ← Carga de datos + menú + bienvenida
│   │       ├── page.tsx           ← Panel principal
│   │       ├── mi-dinero, ingresos, gastos, transferencias,
│   │       └── movimientos, informes, categorias
│   ├── components/
│   │   ├── providers/FinanceProvider.tsx  ← Conexión con Supabase, tiempo real, operaciones
│   │   ├── providers/ToastProvider.tsx    ← Mensajes de confirmación y error
│   │   ├── transactions/          ← Formulario de movimientos, filas, edición/eliminación, categorías
│   │   ├── charts/                ← Gráficos (Recharts)
│   │   ├── dashboard/             ← Tarjetas del panel
│   │   ├── layout/                ← Menú lateral, menú del celular, botón +
│   │   ├── auth/                  ← Diseño de login y pantalla de bienvenida
│   │   └── ui/                    ← Botones, campos, ventanas, etc.
│   └── lib/
│       ├── supabase/client.ts | server.ts ← Clientes de Supabase
│       ├── calc.ts                ← Todos los cálculos (saldos, resúmenes, gráficos)
│       ├── format.ts              ← Formato $ 150.000,00 y DD/MM/AAAA
│       ├── dates.ts | periods.ts  ← Fechas en hora argentina y períodos
│       ├── icons.tsx | types.ts | errors.ts
├── .env.example                   ← Plantilla de variables
├── next.config.mjs, tailwind.config.ts, tsconfig.json, postcss.config.mjs, package.json
```

## 12. Cómo funciona por dentro

**Tablas** (todas con RLS activado):

- `profiles` — si el usuario ya cargó sus saldos iniciales.
- `accounts` — los 3 medios de pago de cada usuario con su `initial_balance`.
- `categories` — categorías de gasto e ingreso (nombre, ícono, color). Se crean 11 de gasto y 5 de ingreso al registrarse.
- `transactions` — cada movimiento: `type` (`income` / `expense` / `transfer`), `amount`, `date`, `description`, `category_id`, `account_id`, `to_account_id` (solo transferencias) y `client_request_id` (anti-duplicados).
- Vista `account_balances` — saldo de cada cuenta calculado por la base de datos.

**Cálculo de saldos** (nunca se guardan "a mano", siempre se calculan, por eso editar o borrar un movimiento recalcula todo correctamente):

```
saldo de una cuenta = saldo inicial + ingresos − gastos − transferencias enviadas + transferencias recibidas
dinero total        = suma de saldos iniciales + todos los ingresos − todos los gastos   (las transferencias no cambian el total)
```

Los importes se suman en centavos enteros para evitar errores de redondeo.

**Seguridad:** cada política RLS exige `user_id = auth.uid()`, y al cargar un movimiento además se verifica que la cuenta y la categoría sean del mismo usuario. Un usuario no puede leer, modificar ni borrar datos de otro, y los visitantes sin sesión no tienen acceso.

**Duplicados:** cada formulario genera un identificador único; si se envía dos veces (doble clic, mala conexión), la base de datos rechaza el segundo y la app lo trata como ya guardado. Además el botón se bloquea mientras guarda.

**Tiempo real:** si cargás un gasto en el celular, la computadora se actualiza sola (Supabase Realtime). También se recarga al volver a la pestaña.

## 13. Problemas frecuentes

| Problema | Solución |
|---|---|
| "Falta conectar la base de datos" | Faltan las variables en Vercel (paso 7) — cargalas y hacé **Redeploy**. |
| "La base de datos no está configurada" | No se ejecutó `supabase/schema.sql` (paso 3). |
| No me llega el mail de confirmación | Revisá spam. O desactivá *Confirm email* en Supabase (paso 4). |
| El enlace del mail abre `localhost` | Configurá **Site URL** y **Redirect URLs** (paso 8). |
| "El correo o la contraseña son incorrectos" | Revisá los datos o usá "Olvidé mi contraseña". |
| No se actualiza al instante en otro dispositivo | Recargá la página; verificá que el paso 3 haya terminado con *Success*. |
