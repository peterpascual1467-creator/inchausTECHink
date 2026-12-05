# inchausTECHink

## Archivos principales

- `index.html`: panel principal.
- `modo-evento.html`: flujo independiente de Modo Evento, dividido en ficha, impacto y decisión.
- `evento.js` / `evento.css`: comportamiento y estilos propios de esa página.
- `style.css`: estilos compartidos del panel.
- `sw.js`, `manifest.webmanifest`, `pwa-register.js`: caché local e instalación PWA.
- `img/`: recursos locales.

## Ejecutar en local

No abras los HTML con `file://` para probar la instalación PWA: los service workers requieren HTTPS o un origen local de desarrollo.

1. Sirve esta carpeta raíz desde un servidor estático local. Por ejemplo, si Python está instalado, abre PowerShell aquí y ejecuta `python -m http.server 8000 --bind 127.0.0.1`.
2. Visita `http://localhost:8000/` y abre **Modo Evento** desde el panel.
3. Espera a que el service worker se active. En Chrome/Edge puedes comprobarlo en DevTools → Application → Service Workers.
4. Recarga una vez y luego activa el modo offline desde DevTools → Network. La página y sus recursos estáticos se sirven desde la caché local.

En un hosting estático, publica esta carpeta completa en un origen HTTPS. No se requiere backend ni paquetes de runtime.

Los datos de Modo Evento se guardan en IndexedDB bajo `inchaustechink-event-mode`. El panel principal conserva su almacenamiento previo del navegador; no introduzcas datos sensibles en el prototipo.

## Guion de demo (2 minutos)

1. Abre el panel, entra a **Modo Evento** y activa el modo offline en DevTools.
2. En la ficha, anota entrada `$75`, transporte `$15` y comida `$10`. Comprueba el total de `$100`, el 10% de la meta y las semanas estimadas.
3. Ve a **Esta vez no voy** y observa que confirmar está bloqueado hasta iniciar y completar la pausa de 60 segundos (o esperar 30 minutos).
4. Completa la micro-lección, confirma y muestra el mensaje final. Recarga: la ficha y la decisión siguen guardadas localmente.
5. En DevTools → Network, confirma que no se cargan recursos externos; en Application → Service Workers, muestra el service worker activo.

## Alcance

Esta entrega implementa la página segmentada de Modo Evento y la base de instalación/cache PWA. El intercambio grupal por QR, los respaldos cifrados y las funciones ya existentes del panel no se convierten aquí en un flujo offline completo.
