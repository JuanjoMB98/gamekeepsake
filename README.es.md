<div align="center">
  <img src="assets/icon.png" width="100" alt="Icono de GameKeepsake">
  <h1>GameKeepsake</h1>
  <p><strong>Juegos digitales. Sensación física.</strong></p>
  <p>Un lanzador de videojuegos para PC, minimalista y de código abierto, inspirado en la esencia de las colecciones físicas.</p>
  <a href="https://github.com/JuanjoMB98/gamekeepsake/releases"><img alt="Última versión" src="https://img.shields.io/github/v/release/JuanjoMB98/gamekeepsake?include_prereleases&label=release"></a>
  <a href="https://github.com/JuanjoMB98/gamekeepsake/actions/workflows/ci.yml"><img alt="Pruebas y compilación" src="https://github.com/JuanjoMB98/gamekeepsake/actions/workflows/ci.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="Licencia MIT" src="https://img.shields.io/badge/license-MIT-334b52"></a>
  <p><a href="#descarga"><strong>Descargar para Windows</strong></a> · <a href="https://juanjomb98.github.io/gamekeepsake/es/">Demo interactiva</a> · <a href="README.md">English</a></p>
</div>

<p align="center">
  <img src="website/media/gamekeepsake-readme.gif" alt="Vídeo promocional de la colección 3D de GameKeepsake" width="100%">
</p>

<p align="center"><a href="https://juanjomb98.github.io/gamekeepsake/es/#trailer">Ver vídeo con sonido</a> · <a href="promo/">Código y créditos del vídeo</a></p>

## Características

- **Colección 3D.** Navega, gira e inspecciona cajas de DVD y discos realistas en 3D.
- **Una única biblioteca.** Detecta los juegos instalados de Steam y añade títulos de otras plataformas mediante sus ejecutables locales.
- **Carátulas personalizadas.** Importa un PNG completo (portada, lomo y contraportada) o una etiqueta de disco. Si no hay etiqueta, el disco reutiliza la portada.
- **Carátulas automáticas.** Primero desplegados de Cover Century, después portadas de Steam, con SteamGridDB e IGDB como fuentes opcionales. Las descargas se guardan en caché.
- **Información bajo demanda.** Ficha de detalles y capturas con caché local.
- **Modos escritorio y TV.** Navega con el mando, inspecciona las carátulas con el stick derecho y utiliza la interfaz de pantalla completa pensada para Moonlight/Sunshine.
- **Biblioteca local.** Tu colección, ajustes y recursos se guardan en tu PC, sin necesidad de una cuenta de GameKeepsake.

## Descarga

**Windows 10/11 (64 bits)** · Versión preliminar

Descarga la última versión desde [GitHub Releases](https://github.com/JuanjoMB98/gamekeepsake/releases).

| Archivo | Descripción |
| --- | --- |
| `GameKeepsake-Setup-<version>-x64.exe` | Instalador recomendado para Windows |
| `GameKeepsake-Portable-<version>-x64.exe` | Ejecutable sin instalación |
| `SHA256SUMS.txt` | Verificación de la integridad de las descargas |

> Los ejecutables aún no tienen firma digital, por lo que Windows SmartScreen puede mostrar un aviso. Verifica el origen y la suma de comprobación antes de ejecutarlos.

## Primeros pasos

1. Abre GameKeepsake. Los juegos instalados de Steam se detectan automáticamente.
2. En **Opciones → Juegos**, añade otros ejecutables o configura las carpetas de biblioteca de Steam.
3. En **Opciones → Assets**, elige una fuente de imágenes, importa PNG o actualiza los recursos guardados. Consulta la [guía de carátulas](docs/artwork.md) para conocer los formatos y configurar los proveedores.

<details>
<summary>Modo TV y controles del mando</summary>

Ejecuta `game-launcher.exe` con `--tv` para iniciar en pantalla completa. Añádelo como aplicación en Sunshine para acceder a través de Moonlight.

| Control | Acción |
| --- | --- |
| Stick izquierdo / cruceta | Navegar |
| A | Jugar |
| Stick derecho | Inspeccionar |
| X / R3 | Girar caja o disco |
| Y | Cambiar modo de visualización |
| LB / B | Abrir o cerrar la ficha de información |
| LT (en la ficha) | Actualizar información |
| Start | Opciones |

Algunos ajustes requieren teclado o ratón. El control mediante streaming, la recuperación del foco al volver de los juegos y los proveedores externos todavía están en fase de validación.

</details>

GameKeepsake ejecuta los juegos instalados mediante sus clientes o ejecutables originales; no distribuye juegos ni sustituye las licencias de las tiendas.

## Desarrollo

Desarrollado con Electron, Three.js y JavaScript. Requiere Node.js LTS y npm.

```bash
git clone https://github.com/JuanjoMB98/gamekeepsake.git
cd gamekeepsake
npm ci
npm start
```

| Comando | Descripción |
| --- | --- |
| `npm test` | Ejecutar pruebas automatizadas |
| `npm run start:tv` | Iniciar en modo TV |
| `npm run build` | Compilar el renderer |
| `npm run dist:win` | Generar los ejecutables en `dist/` (desde Windows) |
| `npm run build:site` | Generar la landing en `website/public/` |
| `npm run preview:site` | Previsualizar la web en local |

## Proyecto y comunidad

Para errores o sugerencias, abre una [issue](https://github.com/JuanjoMB98/gamekeepsake/issues). Las contribuciones son bienvenidas.

[Contribuir](CONTRIBUTING.md) · [Roadmap](docs/roadmap.md) · [Historial de cambios](CHANGELOG.md) · [Arquitectura](docs/architecture.md) · [Privacidad](docs/privacy.md) · [Publicación](docs/publishing.md)

## Licencia

Código bajo [licencia MIT](LICENSE). Las imágenes de videojuegos y las dependencias de terceros mantienen sus derechos y licencias correspondientes. La demo pública utiliza arte ficticio original.

Creado por [JuanjoMB98](https://github.com/JuanjoMB98).
