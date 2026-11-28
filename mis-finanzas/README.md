# Mis Finanzas — Sistema de control de finanzas personales

Aplicación web para registrar tu dinero, ingresos, gastos y transferencias, con panel de control, informes y gráficos. Los datos se guardan en Supabase (base de datos real en la nube), así que los ves igual desde la computadora y el celular.

**Tecnologías:** Next.js 15 · React 19 · TypeScript · Tailwind CSS 4 · Supabase · Recharts · Lucide · Vercel.

---

## Qué incluye

- **Panel:** dinero total, ingresos, gastos y balance del período; gráfico de ingresos y gastos; evolución del dinero disponible; gastos por categoría; últimos movimientos; saldo de cada medio. Períodos: hoy, esta semana, este mes, últimos 3 meses, este año y personalizado.
- **Mi dinero:** una tarjeta por medio (Efectivo, Mercado Pago, Cuenta bancaria) con su saldo, y la carga del saldo inicial.
- **Gastos / Ingresos:** formularios rápidos con categorías con íconos. Se suman o descuentan solos del medio elegido.
- **Transferencias:** mueven dinero entre tus medios sin contar como ingreso ni como gasto.
- **Movimientos:** historial completo con búsqueda, filtros (fecha, categoría, medio, tipo), edición y eliminación con confirmación.
- **Informes:** ingresos, gastos y ahorro por mes o por año, mayores gastos, ranking de categorías, comparación mensual, evolución del saldo y tabla resumen. Podés ver meses anteriores.
- **Categorías:** crear, editar y eliminar las tuyas, con ícono y color.
- **Cuentas de usuario:** registro, inicio de sesión y recuperación de contraseña con correo.
- **Seguridad:** políticas RLS en Supabase: nadie puede ver los datos de otro usuario.
- **Tiempo real:** si cargás un gasto desde el celular, la computadora se actualiza sola.
- **Protección contra duplicados:** un doble clic no crea dos movimientos.
- Formato argentino: `$ 150.000,00`, fechas `DD/MM/AAAA`, zona horaria `America/Argentina/Buenos_Aires`.

### Cómo se calculan los saldos

El sistema **no guarda** el saldo actual. Lo calcula siempre así:

```
saldo de un medio = saldo inicial + ingresos − gastos − transferencias que salen + transferencias que entran
```

Por eso, si editás o borrás un movimiento, todos los saldos, gráficos e informes quedan bien de forma automática. Los cálculos se hacen en centavos para evitar errores de redondeo.

---

## Guía paso a paso (sin saber programar)

Vas a necesitar tres cuentas gratuitas: **Supabase** (la base de datos), **GitHub** (donde se guarda el código) y **Vercel** (donde se publica la app). Podés crear GitHub primero y después entrar a Supabase y Vercel con "Continue with GitHub".

### Paso 1 — Crear el proyecto en Supabase

1. Entrá a <https://supabase.com> y tocá **Start your project**. Iniciá sesión (podés usar tu cuenta de GitHub).
2. Tocá **New project**.
3. Completá:
   - **Name:** `mis-finanzas` (o el que quieras).
   - **Database Password:** inventá una contraseña segura y **guardala** (no la vas a necesitar para la app, pero es tu acceso a la base).
   - **Region:** elegí **South America (São Paulo)**, que es la más cercana a Argentina.
4. Tocá **Create new project** y esperá 1 o 2 minutos a que termine.

### Paso 2 — Crear las tablas (ejecutar el SQL)

1. En el menú izquierdo de Supabase, entrá a **SQL Editor**.
2. Tocá **New query** (o el botón **+**).
3. Abrí el archivo `supabase/schema.sql` de este proyecto con el Bloc de notas (o cualquier editor de texto), **copiá todo** el contenido y pegalo en el editor de Supabase.
4. Tocá **Run** (abajo a la derecha). Tiene que decir **Success. No rows returned**.
5. Para verificar: entrá a **Table Editor** y deberías ver las tablas `accounts`, `categories` y `transactions`.

Esto crea las tablas, las reglas de seguridad (RLS), las categorías iniciales y activa la actualización en tiempo real. Si alguna vez lo volvés a ejecutar, no se borra nada.

### Paso 3 — Configurar el inicio de sesión por correo

1. En Supabase, entrá a **Authentication → Sign In / Providers** (en algunas versiones: **Authentication → Providers**) y verificá que **Email** esté activado. Viene activado por defecto.
2. **Confirmación de correo:** por defecto Supabase pide confirmar el correo al registrarse (te llega un mail con un enlace). Recomendado dejarlo así.
   - Si preferís no confirmar (por ejemplo, para probar rápido), desactivá **Confirm email** en esa misma pantalla.
3. Las direcciones de redirección las vas a configurar en el **Paso 8**, cuando ya tengas la dirección de Vercel.

> Nota: el servicio de correo incluido en Supabase tiene un límite bajo de envíos por hora. Para uso personal alcanza de sobra.

### Paso 4 — Conseguir las claves

1. En Supabase, entrá a **Project Settings** (ícono de engranaje) → **API** (en algunas versiones: **Data API** y **API Keys**).
2. Copiá estos dos datos:
   - **Project URL** → algo como `https://abcdefghijk.supabase.co`
   - **anon public** key (también llamada *publishable key*) → un texto largo.
3. **No uses** la clave `service_role` / *secret*. Esa es privada y no debe ir en la app.

Esas dos claves van en las variables:

| Variable | Valor |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon public key |

Las vas a pegar en Vercel en el Paso 7. (La anon key es pública por diseño: la seguridad la dan las reglas RLS del Paso 2.)

### Paso 5 — Subir los archivos a GitHub

1. Descomprimí el ZIP en una carpeta de tu computadora (por ejemplo `Documentos/mis-finanzas`).
2. Entrá a <https://github.com>, iniciá sesión y tocá **+ → New repository** (arriba a la derecha).
3. Ponele un nombre, por ejemplo `mis-finanzas`. Elegí **Private** (recomendado). **No** marques "Add a README". Tocá **Create repository**.
4. En la página que aparece, tocá el enlace **uploading an existing file**.
5. Abrí la carpeta descomprimida, **seleccioná todo su contenido** (las carpetas `src`, `supabase` y todos los archivos sueltos como `package.json`) y arrastralo a la página de GitHub.
   - Importante: arrastrá **el contenido** de la carpeta, no la carpeta en sí. `package.json` tiene que quedar en la raíz del repositorio.
   - Los archivos que empiezan con punto (`.gitignore`, `.env.example`) pueden estar ocultos. En Windows: Explorador → **Vista → Mostrar → Elementos ocultos**. En Mac: en la carpeta, apretá `Cmd + Shift + .`. Si no se suben, no pasa nada grave: la app funciona igual.
6. Abajo, tocá **Commit changes** y esperá a que termine.

### Paso 6 — Conectar GitHub con Vercel

1. Entrá a <https://vercel.com> y tocá **Sign Up** → **Continue with GitHub**. Elegí el plan **Hobby** (gratis).
2. Tocá **Add New… → Project**.
3. En la lista de repositorios, buscá `mis-finanzas` y tocá **Import**. (Si no aparece, tocá **Adjust GitHub App Permissions** y dale acceso a ese repositorio.)
4. Vercel detecta solo que es un proyecto **Next.js**. No cambies nada de *Build Settings*.

### Paso 7 — Cargar las claves en Vercel y publicar

1. Antes de tocar Deploy, abrí la sección **Environment Variables**.
2. Agregá las dos variables (nombre exacto a la izquierda, valor a la derecha):
   - `NEXT_PUBLIC_SUPABASE_URL` → tu Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` → tu anon public key
3. Tocá **Deploy** y esperá 1 o 2 minutos.
4. Cuando termine vas a ver tu dirección, algo como `https://mis-finanzas-tuusuario.vercel.app`. **Copiala.**

> Si te olvidaste de las variables o te equivocaste: Vercel → tu proyecto → **Settings → Environment Variables**, corregilas y después **Deployments →** en el último, menú **⋯ → Redeploy**. Las variables `NEXT_PUBLIC_` solo se aplican al volver a publicar.

### Paso 8 — Avisarle a Supabase cuál es tu dirección

Esto hace que los enlaces de confirmación y de recuperación de contraseña lleven a tu app.

1. En Supabase, entrá a **Authentication → URL Configuration**.
2. En **Site URL**, pegá tu dirección de Vercel: `https://mis-finanzas-tuusuario.vercel.app`
3. En **Redirect URLs**, tocá **Add URL** y agregá:
   - `https://mis-finanzas-tuusuario.vercel.app/**`
   - (Opcional, si vas a probar en tu computadora) `http://localhost:3000/**`
4. Tocá **Save**.

### Paso 9 — Empezar a usarla

1. Abrí tu dirección de Vercel y tocá **Crear cuenta**.
2. Confirmá el correo con el enlace que te llega (si dejaste activada la confirmación).
3. Iniciá sesión. El sistema crea solo tus 3 medios de pago y las categorías iniciales.
4. Andá a **Mi dinero** y cargá el **saldo inicial** de cada medio (ej.: Efectivo $ 100.000, Mercado Pago $ 250.000, Cuenta bancaria $ 500.000 → Total $ 850.000).
5. Listo: registrá gastos e ingresos con el botón **+** (celular) o los botones **Gasto / Ingreso** (computadora).

**Tip para el celular:** abrí la app en el navegador y elegí **Agregar a pantalla de inicio** (Safari: botón compartir; Chrome: menú ⋮). Queda como una app más.

### Cómo actualizar la app en el futuro

Cada vez que cambies archivos en GitHub (por ejemplo subiendo una versión nueva con **Add file → Upload files**), Vercel vuelve a publicar solo en uno o dos minutos.

---

## Probar en tu computadora (opcional)

Necesitás tener instalado [Node.js](https://nodejs.org) (versión 18.18 o más nueva; recomendado la LTS).

```bash
# 1. En la carpeta del proyecto, copiá el archivo de ejemplo
cp .env.example .env.local      # en Windows: copy .env.example .env.local

# 2. Abrí .env.local y pegá tus dos claves de Supabase

# 3. Instalá las dependencias y arrancá
npm install
npm run dev
```

Abrí <http://localhost:3000>. Para comprobar que compila igual que en Vercel: `npm run build`.

---

## Estructura del proyecto

```
mis-finanzas/
├── scripts/
│   └── check-structure.mjs        # Verifica que no falte ningún archivo antes del build
├── supabase/
│   └── schema.sql                 # Tablas, RLS, setup inicial y tiempo real
├── src/
│   ├── middleware.ts              # Protege las páginas (pide iniciar sesión)
│   ├── app/
│   │   ├── layout.tsx             # Layout raíz (fuente, idioma, metadatos)
│   │   ├── globals.css            # Estilos y colores (Tailwind)
│   │   ├── icon.svg               # Ícono de la app
│   │   ├── auth/callback/route.ts # Recibe los enlaces de correo de Supabase
│   │   ├── (auth)/                # Pantallas sin menú
│   │   │   ├── login/             # Iniciar sesión
│   │   │   ├── registro/          # Crear cuenta
│   │   │   ├── recuperar/         # Olvidé mi contraseña
│   │   │   └── nueva-contrasena/  # Elegir contraseña nueva
│   │   └── (app)/                 # Pantallas con menú (requieren sesión)
│   │       ├── page.tsx           # Panel principal
│   │       ├── dinero/            # Mi dinero y saldos iniciales
│   │       ├── gastos/            # Registrar gastos
│   │       ├── ingresos/          # Registrar ingresos
│   │       ├── transferencias/    # Transferir entre medios
│   │       ├── movimientos/       # Historial, filtros, editar y borrar
│   │       ├── informes/          # Informes y estadísticas
│   │       └── categorias/        # Administrar categorías
│   ├── components/
│   │   ├── providers/             # Datos (Supabase + tiempo real) y avisos
│   │   ├── layout/app-shell.tsx   # Menú lateral, menú de celular, carga rápida
│   │   ├── forms/                 # Formulario de movimientos
│   │   ├── charts/                # Gráficos (Recharts)
│   │   └── ui/                    # Tarjetas, ventanas, campos, etc.
│   └── lib/
│       ├── supabase/              # Conexión con Supabase (navegador, servidor, middleware)
│       ├── finance.ts             # Todos los cálculos de saldos y estadísticas
│       ├── dates.ts               # Fechas y períodos (hora de Argentina)
│       ├── format.ts              # Formato de pesos y validación de importes
│       ├── icons.tsx              # Íconos de categorías y medios
│       ├── errors.ts              # Mensajes de error en castellano
│       └── types.ts               # Tipos de datos
├── .env.example                   # Variables de entorno necesarias
├── package.json, tsconfig.json, next.config.ts, postcss.config.mjs
```

## Base de datos

| Tabla | Contenido |
|---|---|
| `accounts` | Los 3 medios de pago de cada usuario y su saldo inicial |
| `categories` | Categorías de ingresos y de gastos (con ícono y color) |
| `transactions` | Ingresos, gastos y transferencias |

Seguridad aplicada:

- **RLS activado** en las tres tablas: cada usuario solo puede leer, crear, editar y borrar filas con su propio `user_id`.
- **Claves foráneas compuestas** `(id, user_id)`: un movimiento no puede apuntar a una cuenta o categoría de otro usuario.
- Validaciones en la base: importes mayores a cero, transferencias con origen y destino distintos, categoría acorde al tipo de movimiento.
- `client_request_id` único por usuario: evita movimientos duplicados por envíos repetidos.
- Los visitantes sin sesión no tienen acceso a ninguna tabla.

## Si falla la publicación en Vercel

Antes de compilar, el proyecto revisa que estén todos los archivos. Si en el registro de Vercel (**Deployments → el que falló → Build Logs**) ves **"La estructura del proyecto en el repositorio está incompleta"**, ahí mismo figura la lista de lo que falta. Casi siempre es porque algún archivo no se subió a GitHub.

> Si ves el error **"doesn't have a root layout"**, la causa es la misma: no llegó al repositorio el archivo `src/app/layout.tsx` (y probablemente tampoco otros), o quedó una carpeta `app/` en la raíz.

**Cómo resubir todo bien (lo más seguro es empezar con un repositorio limpio):**

1. En GitHub, entrá a tu repositorio → **Settings** → al final, **Delete this repository** (o creá uno nuevo con otro nombre, por ejemplo `mis-finanzas-v2`).
2. Creá el repositorio nuevo (**New repository**, *Private*, sin README).
3. Descomprimí el ZIP. Entrá a la carpeta `mis-finanzas` y verificá que adentro veas: `scripts`, `src`, `supabase`, `package.json`, `tsconfig.json`, etc.
4. Usá **Chrome o Edge**. Tocá **uploading an existing file**, seleccioná con el mouse **todo lo que está dentro** de `mis-finanzas` (`Ctrl + A` en Windows, `Cmd + A` en Mac) y arrastralo de una sola vez.
5. Esperá a que la lista de archivos termine de cargarse por completo (tienen que aparecer, entre otros, `src/app/layout.tsx` y `src/app/(app)/layout.tsx`) y recién ahí tocá **Commit changes**.
6. Para confirmar: en GitHub abrí `src` → `app`. Tenés que ver `layout.tsx`, `globals.css`, `icon.svg` y las carpetas `(app)`, `(auth)` y `auth`. En la raíz **no** tiene que haber una carpeta `app`.
7. En Vercel:
   - Si borraste y recreaste el repositorio con **el mismo nombre**, andá a **Deployments → ⋯ → Redeploy**.
   - Si usaste **otro nombre**, andá a **Add New… → Project**, importá el repositorio nuevo y volvé a cargar las dos variables (Paso 7). Después podés borrar el proyecto viejo en **Settings → Delete Project**. Si la dirección cambia, actualizala en Supabase (Paso 8).

Alternativa si el navegador te da problemas al arrastrar carpetas: instalá **GitHub Desktop** (<https://desktop.github.com>), clonás el repositorio, copiás adentro el contenido del ZIP y tocás **Commit** y **Push**.

## Problemas frecuentes

| Problema | Solución |
|---|---|
| "La base de datos no está configurada" | No se ejecutó `supabase/schema.sql`. Hacé el Paso 2. |
| "Faltan las variables NEXT_PUBLIC_SUPABASE_URL…" | Faltan las claves en Vercel. Hacé el Paso 7 y **Redeploy**. |
| El enlace del correo lleva a `localhost` o da error | Revisá el Paso 8 (Site URL y Redirect URLs). |
| "Todavía no confirmaste tu correo" | Buscá el mail de Supabase (también en spam) o desactivá *Confirm email* (Paso 3). |
| Falla el build en Vercel con "Module not found" | `package.json` no quedó en la raíz del repositorio. Revisá el Paso 5.5. |
| "doesn't have a root layout" o "estructura incompleta" | Faltan archivos en GitHub. Seguí **Si falla la publicación en Vercel**. |
| No se puede eliminar una categoría | Tiene movimientos asociados. Editá esos movimientos y cambiales la categoría primero. |
