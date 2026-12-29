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

Las imágenes PNG se copian al directorio de datos de la app, fuera del repositorio. La geometría, los materiales y la textura son independientes. Cada juego tiene PNG independientes para disco y caja. La caja emplea una sola imagen desplegada de proporción 273:183, con secciones definidas en el módulo case-layout; el renderizador asigna las tres regiones por coordenadas UV. El disco sigue utilizando recorte cover. El renderizador hace una textura provisional cuando no hay PNG. No necesita modelos 3D externos ni assets de juegos descargados.

Controles: flechas/Inicio/Fin, rueda y arrastre horizontal; espacio o botón Girar para mostrar el reverso. El catálogo incluye una alternativa 2D si no hay WebGL y respeta prefers-reduced-motion. La apariencia y la calidad de movimiento están pendientes de revisión con el usuario en Windows.


## Mando y modo TV

El proceso principal controla la pantalla completa de Electron. El frontend adapta el tamaño y oculta los botones de gestión en modo TV. El módulo gamepad.cjs traduce la distribución estándar a acciones semánticas con zona muerta, repetición de dirección, pulsaciones únicas para las acciones y neutralización tras recuperar el foco. El stick derecho controla los dos ejes de inclinación del objeto activo mediante la misma función que el arrastre con ratón sobre dicho objeto. La zona muerta analógica evita deriva y, al soltarlo, regresa suavemente al frente o reverso. El clic de stick derecho (R3) equivale a X para girar 180°. El sondeo se detiene cuando la ventana pierde el foco, evitando que el launcher responda a controles destinados al juego. No se intercepta el mando a nivel del sistema ni se fuerza el cierre de juegos.
