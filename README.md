# Game Launcher

Launcher local de videojuegos para Windows. Una sola biblioteca, independientemente de la tienda de origen. Nombre provisional.

## Desarrollo

Requisitos: Windows 10/11, Node.js y npm. El frontend usa Three.js y se compila automáticamente con esbuild antes de arrancar.

```bash
npm install
npm start
npm test
```

La primera versión permite añadir manualmente ejecutables .exe y detecta instalaciones de Steam en ubicaciones habituales y bibliotecas configuradas. Para una instalación de Steam no estándar, configura la variable de entorno STEAM_PATH con la carpeta de Steam.

La interfaz provisional permite navegar por la biblioteca en 3D y elegir entre discos o carátulas. El selector conserva el juego activo y la preferencia visual se guarda localmente. Cada juego permite asignar un PNG independiente al disco y a la carátula. La carátula es un PNG desplegado en proporción 273:183, dividido automáticamente en contraportada, lomo y portada. Consulta [el formato de carátulas](docs/artwork.md). No se incluyen credenciales ni cuentas de plataformas.

## Carátulas automáticas

En la vista Carátulas se busca automáticamente el desplegado completo del juego seleccionado y sus vecinos en el catálogo de PC de Cover Century. Si no se encuentra uno compatible, se consultan los archivos locales de Steam y su CDN. La integración opcional con SteamGridDB permite ampliar la búsqueda también a juegos añadidos manualmente. Las imágenes se guardan en la caché local; los PNG desplegados personalizados siempre tienen prioridad. Consulta [fuentes y configuración](docs/artwork.md#carátulas-automáticas).

## Arquitectura

- src/main: proceso de escritorio e IPC restringido.
- src/core: modelo de biblioteca y ejecución de juegos.
- src/providers: adaptadores de cada tienda (descubrimiento y ejecución).
- src/storage: persistencia local en el directorio de datos de la app.
- src/renderer: interfaz HTML, CSS y JavaScript, separada del sistema operativo.
- tests: pruebas automatizadas.
- docs: decisiones y roadmap.

Ver [arquitectura](docs/architecture.md) y [roadmap](docs/roadmap.md).


## Modo TV y Moonlight

```bash
npm run start:tv
```

En modo TV, navega con la cruceta o el stick; A juega, el stick derecho inspecciona el objeto (regresa al centro al soltarlo), X o R3 gira 180°, Y alterna disco/caja, Start abre opciones. B retrocede en el menú o devuelve un objeto girado a su frente. LB/RB cambian de juego. El teclado sigue disponible (F11, flechas, Enter y Espacio).

Para generar un instalador Windows x64 desde Windows:

```bash
npm install
npm run dist:win
```

El instalador se genera en `dist/`. Configura una aplicación en Sunshine que ejecute `game-launcher.exe --tv` desde la instalación, y abre dicha aplicación en Moonlight. El mando se recibe mediante la API Gamepad estándar de Chromium; no se necesita un servicio adicional dentro del launcher. El mando virtual de Sunshine y el retorno de foco desde cada juego deben validarse en un PC real; el launcher no finaliza ni controla los juegos en ejecución.

En modo TV se ocultan las tareas de gestión de archivos (cambiar PNG, añadir un ejecutable), que siguen disponibles en el escritorio. El menú permite actualizar la biblioteca, cambiar visualización, volver al modo ventana o cerrar el launcher.
