# SwissKit

Plataforma bilingüe de utilidades que procesa textos y archivos en el navegador. Astro y TypeScript generan un sitio estático. El procesamiento usa APIs del navegador y workers locales. No hay cuentas, servidor de aplicación, bases de datos ni API de pago.

## Desarrollo

Requisitos: Node.js 24 y npm.

```sh
npm ci
npm run dev
npm run check
npm test
```

Para comprobar la versión estática con Chromium, establece `SITE_URL=https://swisskit.example` como variable de entorno de la terminal y ejecuta:

```sh
npx playwright install chromium firefox webkit
npm run build
npm run test:e2e
```

En PowerShell se establece con `$env:SITE_URL = 'https://swisskit.example'`. La suite comprueba las páginas del build. Las capturas se guardan bajo `test-results/`. Chromium ejecuta la suite completa. Firefox y WebKit comprueban búsqueda, JSON y Flow. GitHub Actions ejecuta los mismos controles.

## Arquitectura

- `src/lib/catalog.ts` y `src/lib/extra-tools.ts` definen el catálogo, las traducciones, las entradas de ejemplo y las operaciones ligeras.
- `src/components/FileWorkspace.astro` gestiona lotes, descargas y estado. `src/lib/file-worker.ts` ejecuta las tareas de imagen, ZIP y PDF en un worker. Los decodificadores nativos de vídeo y audio utilizan APIs del navegador.
- SwissKit Flow para imágenes permite redimensionar, convertir, ajustar calidad, eliminar los metadatos de origen al recodificar y empaquetar el lote en ZIP. Se puede inspeccionar la primera imagen antes y después.
- El service worker guarda páginas y recursos visitados en un origen HTTPS o localhost. Para usar una herramienta sin conexión, abre su página y ejecútala primero en línea, especialmente cuando tiene módulos o workers bajo demanda.
- Se limita la entrada a 40 MiB por lote y hasta 25 archivos. El audio depende de los códecs del navegador y el límite de memoria depende del dispositivo. Cancelar descarta resultados parciales. La decodificación nativa de audio en curso puede terminar después de cancelar.
- Las escasas preferencias se guardan en localStorage. La caché offline contiene recursos públicos del sitio. No guarda documentos ni resultados de procesamiento.

## Publicación en Cloudflare Pages

1. Crea un proyecto Pages en el plan gratuito desde el panel de Cloudflare. Puedes conectar un repositorio Git o subir el resultado con Direct Upload.
2. En la integración Git configura `npm run build` como comando, `dist` como directorio y Node 24 como versión. Con Direct Upload sube el contenido de `dist` después de pasar las pruebas.
3. En Custom domains del proyecto añade el dominio. Sigue la verificación DNS de Cloudflare y comprueba HTTPS. Consulta la guía oficial de dominios para la diferencia entre un dominio raíz y un subdominio.
4. Define `SITE_URL` con el origen definitivo y reconstruye. Comprueba `/sitemap.xml`, `/robots.txt`, canonical y hreflang en el dominio final. Un build sin `SITE_URL` bloquea rastreo por defecto.
5. Evita mantener dos orígenes públicos indexables. Redirige el subdominio de Pages al dominio definitivo cuando esté operativo.

El build verifica el límite de **25 MiB por archivo** de Cloudflare Pages. La plataforma no requiere funciones, almacenamiento de objetos ni plan de pago.

- [Guía de Pages](https://developers.cloudflare.com/pages/get-started/)
- [Dominios personalizados](https://developers.cloudflare.com/pages/configuration/custom-domains/)
- [Límites de Pages](https://developers.cloudflare.com/pages/platform/limits/)

## AdSense y SwissKit Pro

1. Completa las páginas de aviso legal, privacidad, cookies, términos y contacto en ambos idiomas. Revisa los datos del titular, correo, plazos y normativa aplicable al sitio publicado.
2. Añade el dominio en AdSense y verifícalo mediante un método admitido. `PUBLIC_ADSENSE_PUBLISHER` activa la línea correspondiente en `/ads.txt`. Solicita la revisión cuando el sitio esté accesible y completo.
3. Configura una CMP certificada por Google con TCF donde corresponda. Integra un adaptador en la guía que emita el evento `swisskit:ad-consent` con `detail.granted === true` únicamente después de verificar consentimiento vigente. Completa gestión de revocación y accesos al panel antes de producción.
4. Con la cuenta autorizada y el consentimiento comprobado, configura `PUBLIC_ADSENSE_SLOT` y `PUBLIC_ADS_ENABLED=true`. La ubicación inicial está en la guía editorial, separada del procesamiento. Comprueba que los anuncios automáticos estén desactivados para respetar esa ubicación.
5. El modo de build `PUBLIC_SWISSKIT_PRO=true` suprime el componente publicitario. Es un punto de integración futuro sin cuentas ni cobros.

- [Añadir un sitio a AdSense](https://support.google.com/adsense/answer/12169212)
- [Configurar ads.txt](https://support.google.com/adsense/answer/7532444)
- [Requisitos de consentimiento de AdSense](https://support.google.com/adsense/answer/13554116)

El archivo [package-lock.json](package-lock.json) fija las versiones. Las dependencias directas de procesamiento y búsqueda emplean licencias permisivas. Consulte los archivos LICENSE de las versiones fijadas para avisos de redistribución. Consulta el inventario real en [TOOL_CATALOG.md](TOOL_CATALOG.md).
