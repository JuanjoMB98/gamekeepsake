# GameKeepsake — Español

**Digital games. Physical feeling.**

A minimalist PC game launcher for people who care about their game collection. Browse realistic 3D cases and discs, personalize artwork, discover installed Steam games and add any local Windows executable. Built around a local-first library with controller-friendly desktop and TV modes.

GameKeepsake nace del deseo de preservar la sensación del formato físico, aunque los juegos sean digitales. No archiva juegos ni sustituye las licencias o los clientes de sus tiendas. En desarrollo para Windows 10/11. Consulta las [versiones preliminares y descargas](https://github.com/JuanjoMB98/gamekeepsake/releases).

- [Web oficial](https://juanjomb98.github.io/gamekeepsake/es/) — demo interactiva con la misma escena 3D del launcher.
- [Contribuir](CONTRIBUTING.md) · [Roadmap](docs/roadmap.md) · [Preparar publicación](docs/publishing.md) · [Privacidad](docs/privacy.md)
- [MIT](LICENSE) — licencia para el código propio; las imágenes de videojuegos y dependencias de terceros tienen sus condiciones independientes.

[English](README.md) · [Descargas](https://github.com/JuanjoMB98/gamekeepsake/releases)

[![Vista previa animada de GameKeepsake](website/media/gamekeepsake-readme.gif)](https://juanjomb98.github.io/gamekeepsake/es/#trailer)

[Ver vídeo promocional con sonido](https://juanjomb98.github.io/gamekeepsake/es/#trailer) · [Código y créditos del vídeo](promo/)

## Desarrollo

Requisitos: Windows 10/11, Node.js y npm. El frontend usa Three.js y se compila automáticamente con esbuild antes de arrancar.

```bash
npm install
npm start
npm test
```

La primera versión permite añadir manualmente ejecutables .exe y detecta instalaciones de Steam en ubicaciones habituales y bibliotecas configuradas. Para una instalación de Steam no estándar, configura la variable de entorno STEAM_PATH con la carpeta de Steam.

La interfaz provisional permite navegar por la biblioteca en 3D y elegir entre discos o carátulas. El selector conserva el juego activo y la preferencia visual se guarda localmente. Cada juego permite asignar un PNG independiente al disco y a la carátula. Si no se configura un PNG de disco, se reutiliza automáticamente el frontal de la carátula sin descargar otra imagen. La carátula es un PNG desplegado en proporción 273:183, dividido automáticamente en contraportada, lomo y portada. Consulta [el formato de carátulas](docs/artwork.md). No se incluyen credenciales ni cuentas de plataformas.

## Ajustes

El botón **Opciones** abre una ventana centrada con tres apartados:

- **General:** vista preferida, descarga automática de carátulas y credenciales opcionales de SteamGridDB e IGDB.
- **Juegos:** rutas de bibliotecas Steam y gestión de ejecutables manuales (añadir, renombrar, cambiar ruta o quitar de la biblioteca).
- **Assets:** buscador de juegos, previsualización independiente de carátula y disco, estado y origen del recurso, elección de fuente y actualización bajo demanda. Permite sustituir ambos PNG y restaurar el recurso automático sin modificar los archivos originales.

## Carátulas automáticas

Por defecto se busca primero un desplegado completo de Cover Century y después una portada frontal de Steam, SteamGridDB o IGDB. Los PNG personalizados siempre tienen prioridad. Los archivos descargados se guardan de forma persistente en los datos locales de la aplicación: no se vuelven a descargar al abrirla. Desde Assets puedes elegir una fuente y forzar una nueva descarga sin perder una imagen personalizada. Si no se encuentra una imagen compatible, se mantiene la anterior. Consulta [fuentes y configuración](docs/artwork.md#carátulas-automáticas).

## Ficha de información

Pulsa **Información** o la tecla **I** (LB con mando) para abrir un panel lateral sin perder la vista de la caja. Se consulta Steam por App ID y, si no hay datos, IGDB por título exacto de PC cuando sus credenciales están configuradas. La ficha incluye descripción, fecha, estudios, géneros, modos, compatibilidad con mando y valoración cuando están disponibles, junto a hasta cuatro capturas. Las capturas y metadatos se almacenan en `game-info` dentro de los datos de usuario, sin nuevas consultas al reabrir la ficha. **Actualizar** (LT en el mando) repite la búsqueda; conserva los datos anteriores si falla. La ficha se obtiene bajo demanda, no al iniciar la biblioteca. Las horas jugadas y los tráilers no se consultan actualmente.

## Landing page

```bash
npm run build:site
npm run preview:site
```

Abre http://127.0.0.1:4173 (inglés o español mediante el selector de idioma). El sitio cuenta con una colección de demostración ficticia, controles de navegación y cambio entre discos y carátulas. El resultado estático se genera en `website/public/`, listo para publicarse mediante el workflow manual de GitHub Pages. No se publica automáticamente.

## Arquitectura

- src/main: proceso de escritorio e IPC restringido.
- src/core: modelo de biblioteca y ejecución de juegos.
- src/providers: adaptadores de cada tienda (descubrimiento y ejecución).
- src/storage: persistencia local en el directorio de datos de la app.
- src/renderer: interfaz HTML, CSS y JavaScript, separada del sistema operativo.
- website: landing pública y colección ficticia; reutiliza la escena 3D del renderer.
- tests: pruebas automatizadas.
- docs: decisiones y roadmap.

Ver [arquitectura](docs/architecture.md) y [roadmap](docs/roadmap.md).


## Modo TV y Moonlight

```bash
npm run start:tv
```

En modo TV, navega con la cruceta o el stick; A juega, el stick derecho inspecciona el objeto (regresa al centro al soltarlo), X o R3 gira 180°, Y alterna disco/caja, Start abre opciones. B retrocede en el menú o devuelve un objeto girado a su frente. RB cambia al siguiente juego, LB abre o cierra la ficha de información. Dentro de la ficha, arriba/abajo desplaza el contenido, B la cierra y LT actualiza la información. El teclado sigue disponible (F11, flechas, Enter y Espacio).

Para generar un instalador Windows x64 desde Windows:

```bash
npm install
npm run dist:win
```

El instalador y la edición portátil x64 se generan en `dist/`. Configura una aplicación en Sunshine que ejecute `game-launcher.exe --tv` desde la instalación, y abre dicha aplicación en Moonlight. El mando se recibe mediante la API Gamepad estándar de Chromium; no se necesita un servicio adicional dentro del launcher. El mando virtual de Sunshine y el retorno de foco desde cada juego deben validarse en un PC real; el launcher no finaliza ni controla los juegos en ejecución.

En modo TV se ocultan los botones de gestión de archivos de la biblioteca. El menú rápido permite actualizar la biblioteca, cambiar visualización, abrir Ajustes, volver al modo ventana o cerrar el launcher. Los ajustes pueden recorrerse con el mando; las tareas que requieren texto o un selector de archivos pueden necesitar teclado y ratón.
