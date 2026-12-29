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

Selecciona Carátulas, el juego deseado y Cambiar carátula PNG. Gira la caja para ver la contraportada. Límite: 12 MB y 8192 píxeles por lado.

## Disco

PNG independiente (no se reutiliza el desplegado de caja). La etiqueta del disco se recorta sobre una superficie circular. La plantilla estándar está definida a continuación.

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
