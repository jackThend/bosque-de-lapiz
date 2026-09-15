# The Colored Pencil Forest ✏️🌲

> Un bosque 3D procedural e interactivo dibujado completamente con **trazos de lápices de colores**.
> Recreación fiel de la experiencia original creada con **Gemini en Google Antigravity** inspirada en el proyecto compartido por **Bee ([@thtbee_](https://x.com/thtbee_))** en X (Twitter).

---

## 🎨 Sobre la Experiencia

En este mini-juego exploratorio en primera persona, te adentras en un cuaderno de bocetos viviente donde cada elemento (árboles, follaje, colinas, sol astronómico y pájaros) está generado proceduralmente mediante **haces de líneas y curvas con textura de lápiz de cera y grafito**.

### ✨ Características Principales
- **Estética de Trazos a Mano:** Geometría 3D construida con miles de líneas con variaciones orgánicas de grosor, jitter de mina de lápiz y colores neón y pastel.
- **Variedad Botánica Procedural:**
  - *Árboles Dual-Cromáticos:* Árboles con copas divididas en dos colores contrastantes (azul cerúleo y rojo fuego) a lo largo de la *"Dual Chromatic Avenue"*.
  - *Sauces Llorones:* Grandes copas con cortinas de lianas y filamentos cian colgantes que se mecen con el viento.
  - *Nubes de Garabatos:* Copas densas de trazos en bucle esférico en blanco plata, violeta amatista y ámbar.
- **Mecánica de Exploración y Restauración:**
  - **Recolección de Motes (`✦ Motes`):** Chispas de luz esbozadas que flotan en los claros del bosque.
  - **Restauración de Árboles (`🌿 Restored`):** Encuentra árboles durmientes en grafito gris y despiértalos con tus motas de luz pulsando `[E]` para hacerlos florecer en colores vivos y emitir acordes armónicos.
  - **Biomas Dinámicos:** Explora la *Dual Chromatic Avenue*, los *Whispering Willows*, el *Prismatic Glade* y el horizonte del *Celestial Solstice*.
- **Cielo Astronómico / Sol Mandala:** Un reloj solar astronómico concéntrico dibujado en el firmamento con anillos concéntricos y marcas radiales.
- **Ciclo Día / Noche:** Alterna entre el modo *Pizarra de Medianoche* (papel negro con lápices neón) y el modo *Pergamino Diurno* (papel crema con lápices cálidos).
- **Paisaje Sonoro Procedural (Web Audio API):** Viento dinámico sintetizado, acordes ambientales pentatónicos, campanas de cristal para las motas y acordes de florecimiento para los árboles (sin necesidad de archivos de audio externos).

---

## 🎮 Controles

| Acción | Tecla / Control |
| :--- | :--- |
| **Moverse** | `W` `A` `S` `D` o Flechas |
| **Mirar / Rotar** | Mover el Ratón (Haz clic en la pantalla para fijar el cursor) |
| **Correr** | `Shift` izquierdo / derecho |
| **Saltar** | `Espacio` |
| **Restaurar Árbol** | `E` (cerca de un árbol durmiente en gris, requiere al menos 1 Mote) |
| **Cambiar Día / Noche** | Botón `☀️` / `🌙` en la esquina superior derecha |
| **Alternar Viento** | Botón `🍃` |
| **Alternar Música** | Botón `🔊` |
| **Cuaderno Botánico** | Botón `📖` |
| **Ayuda y Guía** | Botón `?` |

---

## 🚀 Cómo Ejecutar el Proyecto

1. Clona o abre la carpeta en tu terminal:
   ```bash
   cd "c:\Users\caosd\Desktop\Proyectos Software\the-colored-pencil-forest"
   ```
2. Instala las dependencias (si no están instaladas):
   ```bash
   npm install
   ```
3. Inicia el servidor de desarrollo local:
   ```bash
   npm run dev
   ```
4. Abre tu navegador en [http://localhost:5173/](http://localhost:5173/).

Para compilar para producción:
```bash
npm run build
```

---

## 🛠️ Tecnologías Utilizadas
- **Three.js** (WebGL, `LineSegments`, `BufferGeometry`, curvas Bézier paramétricas)
- **Vite** (Build tool y servidor ultrarrápido)
- **Web Audio API** (Sintetizador procedural en tiempo real)
- **HTML5 & CSS3 moderno** (Glassmorphism, tipografía Cinzel y Playfair Display)
