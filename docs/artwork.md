# Formato de imágenes

## Carátula DVD (desplegada)

Un único PNG horizontal, sin sangrado ni márgenes añadidos. Formato base: **273:183**.

| Región | Tamaño a resolución recomendada |
|---|---:|
| Contraportada (izquierda) | 1295 × 1830 px |
| Lomo (centro) | 140 × 1830 px |
| Portada (derecha) | 1295 × 1830 px |
| Imagen completa | 2730 × 1830 px |

Se aceptan otras resoluciones con una desviación de proporción de hasta ±1%, por ejemplo 2048 × 1372. El modelo 3D conserva las proporciones de la caja: ancho 1295, altura 1830, grosor 140. Las tres partes se aplican mediante UV a la cara delantera, la trasera y el lateral izquierdo. La cara de apertura y los cantos superior e inferior son plástico neutro.

En Opciones → Assets, selecciona el juego y Cambiar PNG en Carátula. Gira la caja para ver la contraportada. Límite: 12 MB y 8192 píxeles por lado.

## Disco

Por defecto se reutiliza la portada de la carátula: si es un desplegado, se extrae solo el frontal y se recorta al centro sin deformarlo. La textura se obtiene a partir del recurso ya guardado, sin una segunda descarga. Un PNG de disco independiente siempre tiene prioridad. La etiqueta del disco se recorta sobre una superficie circular. La plantilla estándar está definida a continuación.

### Plantilla de disco estándar (DVD)

- Resolución recomendada: **2048 × 2048 px**, proporción 1:1 (tolerancia del 1%).
- Centro: (1024, 1024).
- Radio físico exterior: 1024 px.
- Límite exterior imprimible: 997,4 px de radio.
- Límite interior imprimible: 245,8 px de radio.
- Agujero central: 143,4 px de radio (286,7 px de diámetro).
- Entre el agujero y la impresión se genera un núcleo de plástico y metal auténtico en 3D.
- La etiqueta es una textura plana; la geometría recorta la circunferencia y conserva el agujero real. No hace falta dibujar reflejos, grosor ni materiales en el PNG.
- Guía visual: [disc-guide.png](templates/disc-guide.png). Úsala como capa de referencia y sustitúyela por tu diseño antes de exportar.


## Carátulas automáticas

Por orden de prioridad:

1. PNG completo personalizado.
2. Desplegado completo del catálogo PC de [Cover Century](https://www.covercentury.com/index.php?p=pccovers), sin clave. Se comprueba el título, las dimensiones indicadas y las dimensiones reales de la imagen.
3. Portada vertical de la caché local de Steam (incluidos los directorios con hash).
4. Portada vertical del CDN de Steam, por App ID.
5. SteamGridDB (opcional), por App ID de Steam o título exacto no ambiguo para los juegos manuales.
6. IGDB (opcional), por coincidencia exacta del título en PC.
7. Caja neutra con el nombre del juego si no hay imagen.

Los desplegados completos se aplican automáticamente a las tres caras mediante el mismo mapa UV que los PNG personalizados (contraportada, lomo, portada). Solo se admiten desplegados con la proporción DVD 273:183 (±1%) y al menos 1000 × 650 px. Las portadas de Steam, SteamGridDB e IGDB se aplican exclusivamente al frontal, sin inventar el resto. El catálogo externo contiene sobre todo juegos con edición física y no garantiza cobertura de todos los títulos.

### Caché y gestión

- Los archivos descargados, su origen y su fecha se conservan en el directorio de datos de la app, fuera del repositorio. No caducan ni se descargan otra vez al arrancar.
- Los frontales de versiones anteriores pueden pasar por una búsqueda de migración única a desplegados completos; los recursos ya guardados con los nuevos metadatos no se consultan de nuevo automáticamente.
- Las búsquedas sin resultado se reintentan como máximo cada 15 minutos al consultar el juego. La descarga automática puede desactivarse desde General.
- En Assets, selecciona una fuente y pulsa **Actualizar descarga** para repetir la búsqueda. Si no hay resultado, se conserva la imagen anterior. Si existe un PNG personalizado, este sigue siendo el recurso visible hasta restaurar la carátula automática.
- Los discos sin PNG personalizado se generan a partir de la portada guardada (aunque se navegue inicialmente en modo Discos). Las fuentes implementadas no proporcionan etiquetas de discos oficiales.

La consulta de Cover Century está limitada a seis páginas por letra, cinco candidatos y nueve segundos; respeta robots.txt y no intenta sortear bloqueos. El catálogo no tiene una API oficial conocida: los cambios en su HTML pueden afectar a la detección. La búsqueda automática se hace al navegar por Carátulas o Discos (si no hay una etiqueta personalizada); si se consulta internet, se envía el identificador de Steam o el título del juego, no las rutas de archivos locales.

### Credenciales opcionales

- SteamGridDB: crea una clave en [preferencias de SteamGridDB](https://www.steamgriddb.com/profile/preferences).
- IGDB: crea una aplicación en [Twitch Developer](https://dev.twitch.tv/console/apps) y consulta la [documentación de IGDB](https://api-docs.igdb.com/). La API tiene condiciones de uso no comercial.

Introduce las credenciales en Opciones → General. Se guardan cifradas mediante el almacén seguro del sistema operativo; cuando no está disponible, solo se mantienen en la sesión. También se admiten variables de entorno `STEAMGRIDDB_API_KEY`, `IGDB_CLIENT_ID` e `IGDB_CLIENT_SECRET`. No se guardan claves en Git.

RAWG, ScreenScraper y TheGamesDB quedan como posibles fuentes futuras. ScreenScraper requiere credenciales de desarrollador para la aplicación.
