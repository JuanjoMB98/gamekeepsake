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

La interfaz provisional permite navegar por la biblioteca en 3D y elegir entre discos o carátulas. El selector conserva el juego activo y la preferencia visual se guarda localmente. Cada juego permite asignar un PNG independiente al disco y a la carátula. La carátula es un PNG desplegado en proporción 273:183, dividido automáticamente en contraportada, lomo y portada. Consulta [el formato de carátulas](docs/artwork.md). No se incluyen credenciales, cuentas de plataformas ni servicios cloud.

## Arquitectura

- src/main: proceso de escritorio e IPC restringido.
- src/core: modelo de biblioteca y ejecución de juegos.
- src/providers: adaptadores de cada tienda (descubrimiento y ejecución).
- src/storage: persistencia local en el directorio de datos de la app.
- src/renderer: interfaz HTML, CSS y JavaScript, separada del sistema operativo.
- tests: pruebas automatizadas.
- docs: decisiones y roadmap.

Ver [arquitectura](docs/architecture.md) y [roadmap](docs/roadmap.md).
