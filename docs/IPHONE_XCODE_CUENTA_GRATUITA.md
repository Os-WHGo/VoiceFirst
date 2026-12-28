# Instalar Mumu Talk en tu iPhone con Xcode y una cuenta gratuita de Apple

Esta guía sirve para probar en un iPhone real la rama de revisión `claude/mumu-talk-v3-planeta`, incluida la clase manos libres con la pantalla apagada. No publica nada en la App Store ni en TestFlight, y no tiene coste.

## Lo que necesitas

- **Un Mac** con **Xcode 26** o posterior, gratis en la Mac App Store. GitHub compila esta app con Xcode 26.6.
- **Un Apple ID normal.** No hace falta pagar el programa de desarrollador.
- **Tu iPhone** con iOS 16.4 o posterior y un cable USB.
- En el Mac: **Node.js 22** (https://nodejs.org), **Git** (viene con Xcode) y **CocoaPods** (`sudo gem install cocoapods` o `brew install cocoapods`).

Límites de la cuenta gratuita:
- La app instalada **caduca a los 7 días**. Para renovarla, vuelve a pulsar ▶︎ en Xcode con el iPhone conectado; el progreso guardado en el teléfono se mantiene.
- Puedes tener como máximo 3 apps de desarrollo instaladas a la vez.

## 1. Descargar y preparar el proyecto (Terminal del Mac)

```bash
git clone https://github.com/Os-WHGo/VoiceFirst.git
cd VoiceFirst
git checkout claude/mumu-talk-v3-planeta
npm ci --ignore-scripts
npm run build:core
cd mobile
npx expo prebuild --platform ios --clean
cd ios
pod install
open *.xcworkspace
```

Se abre Xcode. Abre siempre el archivo `.xcworkspace`, no el `.xcodeproj`.

## 2. Firmar con tu cuenta gratuita (Xcode)

1. Xcode → **Settings → Accounts → +** → Apple ID, e inicia sesión. Se crea un equipo llamado «(tu nombre) (Personal Team)».
2. En la barra lateral izquierda, pulsa el proyecto (icono azul) → **TARGETS** → la app → pestaña **Signing & Capabilities**.
3. Marca **Automatically manage signing** y, en **Team**, elige tu *Personal Team*.
4. Si aparece un error con el **Bundle Identifier** `com.oswhgo.voicefirst`, cámbialo **solo en tu Mac** por uno único, por ejemplo `com.tunombre.mumutalk`. No subas ese cambio al repositorio.
5. En la misma pestaña debe aparecer **Background Modes → Audio, AirPlay, and Picture in Picture**. Lo añade la configuración de la app y la cuenta gratuita lo permite. Es lo que hace posible la clase con la pantalla apagada.

## 3. Preparar el iPhone

1. Conecta el iPhone por cable y, si lo pide, pulsa **Confiar en este ordenador**.
2. Activa el **modo desarrollador** en el iPhone: Ajustes → Privacidad y seguridad → **Modo desarrollador** → activar. El iPhone se reinicia. La opción aparece después de conectarlo a Xcode.
3. Para que el reconocimiento funcione sin internet, instala el dictado de los idiomas que vas a practicar: Ajustes → General → Teclado → **Dictado**, con los idiomas de teclado correspondientes.

## 4. Compilar una versión que funcione sin el Mac

Para que la app no dependa del Mac (Metro) mientras la pruebas:

1. Xcode → menú **Product → Scheme → Edit Scheme…** → **Run** → **Build Configuration: Release** → Close.
2. Arriba, elige tu iPhone como destino.
3. Pulsa **▶︎ (Run)**. La primera compilación tarda varios minutos.
4. Si el iPhone dice «Desarrollador no fiable», ve a Ajustes → General → **VPN y gestión de dispositivos**, toca tu Apple ID → **Confiar**. Vuelve a pulsar ▶︎.

## 5. Probar la clase manos libres con la pantalla apagada

1. En la app: **Ajustes → Cómo prefieres aprender → Clase con pantalla apagada → Activar**.
2. Ve a **Hoy → Activar guía de voz** y empieza la sesión. Acepta los permisos de **micrófono** y de **reconocimiento de voz**.
3. **Bloquea el iPhone** con el botón lateral. MUMU debería seguir hablando y escuchándote en tus turnos.
4. Para detener la clase, usa el control de reproducción de la pantalla bloqueada (pausa), la pausa de tus audífonos o «Detener» dentro de la app. Una llamada también la termina.

Anota lo que pase en cada caso:

| Prueba | ¿Funciona? |
|---|---|
| MUMU sigue hablando con la pantalla bloqueada | |
| Te reconoce la voz con la pantalla bloqueada | |
| Pausa en la pantalla bloqueada detiene la clase | |
| Con audífonos con cable | |
| Con AirPods/Bluetooth (también al conectarlos o quitarlos a mitad de clase) | |
| Una llamada entrante termina la clase | |
| Batería: cuánto baja en 15 minutos | |

**Riesgo conocido.** La librería de reconocimiento de voz detiene la escucha si cambia la ruta de audio con la app en segundo plano. Si al bloquear la pantalla MUMU habla pero no te escucha, ese es el motivo más probable. Avísame y lo corrijo en el código nativo.

## Si algo falla

- **Error de `pod install`:** ejecuta `pod repo update` y repítelo.
- **«No such module 'ExpoModulesCore'»** o errores parecidos: cierra Xcode, borra `mobile/ios` y repite el paso 1 desde `npx expo prebuild`.
- **Errores de firma:** revisa el Team y el Bundle Identifier (paso 2).
- **Copia el mensaje de error completo** de Xcode (panel de errores, a la izquierda) y pásamelo.
