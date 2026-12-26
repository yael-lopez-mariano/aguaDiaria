# 💧 AguaDiaria

**AguaDiaria** es una aplicación móvil para crear el hábito de tomar agua
todos los días. Está hecha con [Expo](https://expo.dev) y React Native
(TypeScript), guarda todo localmente en el dispositivo (`AsyncStorage`)
y te acompaña con recordatorios, estadísticas e historial — como una
verdadera app de hábitos saludables. 🌱

---

## ✨ ¿Por qué esta app?

Tomar suficiente agua es uno de los hábitos de salud más simples y, a la
vez, más fáciles de olvidar en el día a día. AguaDiaria existe para
resolver justo eso: **hacer visible tu progreso, recordarte a tiempo y
celebrar cada vaso que tomas**, sin pedirte cuentas ni conexión a internet.

```mermaid
flowchart LR
    A[💧 Registras un vaso\ncon un toque] --> B[📊 Ves tu progreso\nhacia la meta del día]
    B --> C[🔔 Recibes recordatorios\ncon lo que te falta]
    C --> D[🕒 Revisas tu historial\ny corriges si te equivocas]
    D --> E[⚙️ Ajustas tu meta y\nhorarios a tu ritmo]
    E --> A
```

Cada parte de la app responde a una necesidad concreta del hábito de
hidratarse:

| Parte | Para qué sirve | Por qué importa |
| --- | --- | --- |
| 👋 **Bienvenida personalizada** | La primera vez que abres la app te pregunta tu nombre, y desde ahí te saluda y arma frases motivadoras (y un poco chistosas) que lo incluyen, mezcladas al azar para que no se sientan repetitivas | Una app que te llama por tu nombre se siente hecha para ti, no como un formulario más |
| 💧 **Registro rápido** | Sumar agua con un toque desde la pantalla principal | Si registrar cuesta trabajo, el hábito se abandona — por eso es lo más simple e inmediato posible |
| 📊 **Progreso visual** | Un tanque animado que se llena hacia tu meta diaria | Ver el avance en tiempo real motiva a seguir, mucho más que un número suelto |
| 🔔 **Recordatorios personalizados** | Notificaciones diarias en la mañana, tarde y noche, a la hora que elijas, con un mensaje que dice cuánta agua te falta para tu meta (en la versión web, solo si todavía no la cumpliste) | Un aviso que te dice justo lo que te falta se siente hecho para ti, no genérico |
| 🕒 **Historial editable** | Consulta tus registros por día, con fecha y hora, y borra los que te equivocaste | Un hábito se sostiene si confías en tus datos; poder corregirlos es parte de eso |
| ⚙️ **Configuración a tu medida** | Cambia tu meta diaria, activa/desactiva avisos y ajusta sus horarios — y, si quieres empezar de cero, borra todos tus datos (registros, meta, recordatorios y nombre) con un solo botón y confirmación previa | Cada persona tiene rutinas distintas — la app debe adaptarse a ti, no al revés, e incluso "olvidarse" de ti si así lo pides |
| 🎮 **Zona de juegos** | Tres minijuegos de agua para tomar un descanso: *Llena el termo*, *El pueblo sin agua* y *Botellas brillantes*, con personajes desbloqueables y efectos de sonido | Una pausa divertida (y un aviso diario para jugar) ayuda a despejarse y a acordarse del agua |
| 🎨 **Diseño cálido y animado** | Tarjetas redondeadas, degradados azules, ilustraciones de gotas, animaciones suaves y textos con buen contraste | Una app de bienestar debe sentirse agradable de usar, no como una obligación más |

---

## 🧭 Navegación de la app

La app se organiza en **cinco pestañas** accesibles desde la barra inferior:

| 🏠 Inicio | 📊 Estadísticas | 🕒 Historial | 🎮 Jugar | ⚙️ Ajustes |
| --- | --- | --- | --- | --- |
| Progreso del día | Resumen de hoy | Registros por fecha | Zona de juegos | Meta diaria |
| Botones rápidos | Resumen semanal | Eliminar registros | Personajes y emotes | Recordatorios y horarios |
| Resumen e historial de hoy | Meta editable | | 3 minijuegos | Borrar todos los datos |

### 🎮 Los juegos

- **Llena el termo**: mueve el termo para atrapar gotas y esquivar bombas; 6 niveles y skins que se desbloquean con estrellas.
- **El pueblo sin agua**: gira tuberías hasta que el agua llegue a todas las casas; 5 niveles y avatares de recompensa.
- **Botellas brillantes**: junta 3 o más botellitas del mismo color antes de que se acabe el tiempo. Las combinaciones grandes se convierten en dulces especiales: 🍭 paleta (4 en línea, limpia una fila o columna), 🍬 bombón (L o T, explota en 3×3) y 🌈 gomita arcoíris (5 en línea, borra un color completo). Son 10 niveles, cada uno más difícil que el anterior.

Los efectos de sonido son originales: se generan con [`scripts/generate-sounds.js`](scripts/generate-sounds.js).

---

## 🛠️ Tecnologías

- **[Expo](https://expo.dev) SDK 56** + **React Native 0.85**
- **TypeScript**
- **`@react-native-async-storage/async-storage`** — persistencia local
- **`expo-notifications`** — recordatorios de hidratación
- **`expo-audio`** — efectos de sonido de los juegos
- **`expo-linear-gradient`** — degradados azul-blanco en toda la interfaz
- **`react-native-safe-area-context`** — diseño adaptado a cualquier pantalla

---

## 🚀 Empezar en desarrollo

### Requisitos

- [Node.js](https://nodejs.org/) 20 o superior
- [Expo Go](https://expo.dev/go) en tu celular (para probar sin compilar nada)
- Una cuenta gratuita en [expo.dev](https://expo.dev) (solo si vas a compilar con EAS)

### Instalación y ejecución

```bash
npm install
npx expo start
```

Esto abre Metro Bundler. Desde ahí puedes:

- Escanear el código QR con la app **Expo Go** en un celular Android o iOS
- Pulsar `a` para abrir un emulador de Android
- Pulsar `w` para abrir la versión web en el navegador

---

## 📁 Estructura del proyecto

```
App.tsx              Punto de entrada: maneja la navegación por pestañas
                     y comparte estado global (meta diaria, configuración)
src/
  components/        Piezas de UI reutilizables (tarjetas, botones, etc.)
    game/            Piezas de los juegos (termo, tuberías, botellas, personajes)
  constants/         Colores, degradados, valores por defecto y reglas de los juegos
  hooks/             Hooks de estado (meta diaria, configuración, recordatorios, fecha de hoy)
  screens/           Pantallas: Inicio, Estadísticas, Historial, Configuración y juegos
  services/          Notificaciones locales y efectos de sonido
  storage/           Persistencia con AsyncStorage
  types/             Tipos de TypeScript compartidos
  utils/             Funciones auxiliares (fechas, formatos, resúmenes diarios)
assets/              Ícono, splash screen, imágenes de Android y sonidos
scripts/             Generador de los efectos de sonido
```

---

## 📱 Compilar una app de Android (APK) con EAS Build

El proyecto ya incluye [`eas.json`](eas.json) con un perfil `preview` que
genera directamente un **APK** instalable (en lugar de un AAB para Play Store).

1. Inicia sesión con tu cuenta de Expo (crea una gratis en https://expo.dev si no tienes):

   ```bash
   npx eas-cli login
   ```

2. Vincula el proyecto a tu cuenta (solo la primera vez; genera un `projectId` y lo guarda en `app.json`):

   ```bash
   npx eas-cli init
   ```

3. Lanza la compilación en la nube (no necesitas Android Studio instalado):

   ```bash
   npx eas-cli build --platform android --profile preview
   ```

   Al terminar, EAS te da un enlace para descargar el `.apk` directamente
   a tu celular (o un código QR para escanear). Solo necesitas habilitar
   "Instalar apps de orígenes desconocidos" en Android para instalarlo.

4. Cuando quieras una versión final para subir a Google Play, usa el
   perfil `production` (genera un `.aab`):

   ```bash
   npx eas-cli build --platform android --profile production
   ```

---

## 🌐 Generar una versión web — y como PWA (para Netlify u otro hosting estático)

Expo puede exportar esta misma app como sitio web estático:

```bash
npx expo export --platform web
```

Esto genera la carpeta `dist/` lista para publicar. En Netlify:

- **Build command:** `npx expo export --platform web`
- **Publish directory:** `dist`

### 📲 Esta versión web ya es una PWA (Progressive Web App)

El proyecto incluye en [`public/`](public/) todo lo necesario para que, al
publicarla, los usuarios puedan **instalarla desde el navegador** como si
fuera una app nativa ("Agregar a pantalla de inicio" / "Instalar app"):

- [`public/manifest.json`](public/manifest.json) — nombre, colores, ícono e
  indica que se abra en modo `standalone` (sin la barra del navegador)
- [`public/index.html`](public/index.html) — plantilla HTML que enlaza el
  manifiesto y agrega los metadatos para iOS/Android (`apple-touch-icon`,
  `theme-color`, etc.)
- [`public/service-worker.js`](public/service-worker.js) — guarda en caché
  lo que el usuario va visitando, para que la app siga abriendo (con la
  última información cargada) incluso sin conexión
- `public/icon-192.png` y `public/icon-512.png` — íconos para el ícono de
  la pantalla de inicio

No necesitas hacer nada extra: estos archivos se copian automáticamente a
`dist/` en cada `expo export --platform web`.

> ⚠️ Importante: la versión web/PWA es útil para mostrar o probar la
> interfaz desde un navegador y para que la gente la instale rápido sin
> pasar por una tienda de apps, pero **no reemplaza a la app nativa**.
> Las notificaciones programadas de `expo-notifications` son una función
> **nativa**: dependen de
> Android/iOS y no funcionan igual —o no funcionan— dentro de un navegador,
> incluso instalada como PWA. La experiencia completa, con recordatorios
> reales y guardado persistente en el dispositivo, es la app que se instala
> como APK (compilada con EAS Build, ver arriba) o se prueba con Expo Go.

---

## 📜 Scripts disponibles

| Comando | Descripción |
| --- | --- |
| `npm start` | Inicia el servidor de desarrollo (Metro) |
| `npm run android` | Abre la app en un emulador/dispositivo Android |
| `npm run ios` | Abre la app en un simulador/dispositivo iOS |
| `npm run web` | Abre la versión web en el navegador |

---

## 📄 Licencia

Este proyecto se distribuye bajo los términos de [MIT License](LICENSE).
