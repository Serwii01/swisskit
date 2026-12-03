# Estado de SwissKit

## Ahora

Aplicación estática implementada con 100 herramientas en 15 categorías y 200 páginas de herramienta bilingües. El catálogo incluye edición y conversiones de texto, JSON, YAML y CSV, seguridad, QR, PDF, ZIP, conversión a WAV y captura de vídeo. SwissKit Flow redimensiona y recodifica un lote de imágenes y lo exporta en ZIP.

## Decisiones

- Astro y TypeScript estricto. APIs nativas y workers locales para procesar archivos. Sin backend, base de datos ni servicios de pago.
- Cloudflare Pages es el destino de publicación. Configurar el origen con SITE_URL para habilitar indexación, sitemap, canonical y hreflang.
- Los anuncios se desactivan por defecto y quedan limitados a la guía pública. La integración con la CMP y los datos del titular están pendientes.
- El modo offline guarda recursos públicos de las rutas visitadas. Los datos de usuario se mantienen en memoria y las preferencias en almacenamiento local.

## Continuidad

- Revisar [TOOL_CATALOG.md](TOOL_CATALOG.md) para el inventario generado. Regenerar con `node scripts/catalog.mjs` al cambiar el registro.
- Consultar [ROADMAP.md](ROADMAP.md) para ampliar documentos, OCR, PDF y multimedia y avanzar hacia más de 200 herramientas.
- Consultar [README.md](README.md) para pruebas y publicación.
- La carpeta de trabajo empezó vacía y el proyecto aún no figura en ProjectHub. Repositorio Git configurado en https://github.com/Serwii01/swisskit. Publicación web, dominio, CMP y solicitud de AdSense pendientes.

## Verificación

- TypeScript estricto sin errores. 87 pruebas unitarias y 107 pruebas Playwright superadas.
- Suite completa en Chromium. Firefox y WebKit comprueban búsqueda, JSON y exportación PNG de Flow.
- Revisión visual en escritorio, móvil en modo oscuro y pantalla de Flow.
- Build con 245 páginas HTML y sitemap de prueba con 234 URL, incluidas las 200 rutas de herramienta. El test de Cloudflare Pages comprueba el límite por archivo.
- La auditoría npm devolvió cero vulnerabilidades conocidas.
## Siguientes pasos
- [ ] Implementar OCR, Excel y edición multimedia para ampliar el catálogo.
- [ ] Configurar dominio, SITE_URL, datos legales y CMP antes de solicitar AdSense.

## Última sesión

### 2026-12-03
- Creé SwissKit con 100 herramientas bilingües y procesamiento local.
- Verifiqué TypeScript, 87 pruebas unitarias, 107 de navegador y el build estático.
- Subí el commit inicial 142ba75 a origin/main y abrí la vista previa local.
