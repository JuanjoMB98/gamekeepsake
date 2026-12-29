# Arquitectura

La interfaz no conoce rutas ni protocolos de plataforma: solicita al proceso principal escanear, añadir o lanzar un juego por ID. El proceso principal delega cada operación a un proveedor.

Contrato de proveedor:
- id: identificador estable.
- discover(): devuelve una lista de juegos con IDs únicos y título.
- launch(game): solicita al sistema operativo o cliente original iniciar el juego.

Cada adaptador interpreta únicamente sus propios metadatos. Los IDs deben comenzar con el identificador de proveedor. Para iniciar juegos se usan los protocolos oficiales cuando existen o ejecutables seleccionados localmente. No se elude DRM ni se sustituye el cliente original.

La biblioteca separa los errores de proveedores para no impedir que funcionen los demás. No se ejecutan comandos de shell ni se exponen APIs de Node en el frontend. La persistencia manual reside fuera del repositorio. La detección automática se actualiza al escanear.

Electron permite desarrollar la interfaz con HTML/CSS/JS y acceder a las funciones de escritorio mediante un proceso aislado. La implementación actual usa JavaScript sin framework; se puede evolucionar según los requisitos visuales.


## Catálogo visual

Una escena Three.js transforma la misma biblioteca en dos representaciones: disco óptico con anillos concéntricos y caja de juego con volumen. La escena no posee lógica de lanzamiento: el controlador de la interfaz mantiene la selección por ID y se comunica con la API existente.

Las imágenes PNG se copian al directorio de datos de la app, fuera del repositorio. La geometría, los materiales y la textura son independientes. Por ahora se utiliza un único PNG por juego, con recorte cover al área correspondiente; no se ha acordado aún un formato definitivo de imagen, etiqueta, lomo o contraportada. El renderizador hace una textura provisional cuando no hay PNG. No necesita modelos 3D externos ni assets de juegos descargados.

Controles: flechas/Inicio/Fin, rueda y arrastre horizontal; espacio o botón Girar para mostrar el reverso. El catálogo incluye una alternativa 2D si no hay WebGL y respeta prefers-reduced-motion. La apariencia y la calidad de movimiento están pendientes de revisión con el usuario en Windows.
