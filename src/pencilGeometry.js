import * as THREE from 'three';

/**
 * Procedural pencil stroke generator and 3D architectural builder for The Colored Pencil Forest.
 * Creates trees, foliage, terrain contours, celestial mandalas, and motes using line buffers
 * with hand-drawn pencil jitter, lead friction variation, and rich chromatic palettes.
 */

// Global color palettes
// Global color palettes matching screenshots (pure deep black night, clean crisp white day)
export const PALETTES = {
  night: {
    background: 0x010308,
    skyFog: 0x010308,
    terrainPrimary: 0x224d7a,
    terrainSecondary: 0x142848,
    terrainGrass: 0x38bdf8,
    moteCore: 0xffe066,
    celestialRing: 0x93c5fd,
    celestialCore: 0xffffff,
  },
  day: {
    background: 0xfbf8f2, // Warm sketchbook paper as seen in Image 1
    skyFog: 0xf4f0e6,
    terrainPrimary: 0x334155,
    terrainSecondary: 0x64748b,
    terrainGrass: 0x0284c7,
    moteCore: 0xd97706,
    celestialRing: 0x475569,
    celestialCore: 0x1e293b,
  }
};

/**
 * Helper to add slight organic hand-drawn wobble / lead jitter to a coordinate
 */
function jitter(val, amount = 0.08) {
  return val + (Math.random() - 0.5) * 2 * amount;
}

/**
 * Coordenadas del Claro Elevado (Mirador de Estrellas)
 * Ubicado en una meseta abierta sin árboles en X = -58, Z = -35
 */
export const CLEARING_LOCATION = {
  x: -58,
  z: -35,
  radius: 22.0,
  height: 7.8,
};

/**
 * Topography Height function for rolling sketched paper hills
 * Incluye colinas orgánicas y el claro elevado en CLEARING_LOCATION
 */
export function getTerrainHeight(x, z) {
  // Olas suaves con montículos y valles naturales
  const d = Math.sqrt(x * x + z * z);
  const mound1 = Math.sin(x * 0.035) * Math.cos(z * 0.035) * 2.2;
  const mound2 = Math.sin(x * 0.08 + 1.2) * Math.cos(z * 0.07 + 0.8) * 1.1;
  const valley = Math.min(0, Math.sin(d * 0.04)) * 0.5;

  // Claro elevado: meseta pronunciada en CLEARING_LOCATION
  const dxC = x - CLEARING_LOCATION.x;
  const dzC = z - CLEARING_LOCATION.z;
  const distC = Math.sqrt(dxC * dxC + dzC * dzC);
  let clearingElevation = 0;
  if (distC < CLEARING_LOCATION.radius * 1.65) {
    const u = distC / (CLEARING_LOCATION.radius * 1.65);
    const plateau = Math.cos(u * Math.PI * 0.5);
    clearingElevation = Math.pow(plateau, 1.65) * CLEARING_LOCATION.height;
  }

  return mound1 + mound2 + valley + clearingElevation;
}

/**
 * 1. Topographic Contour Ground (Fiel a la Imagen 1 y 2)
 * Líneas longitudinales espaciadas y continuas, con trazo doble grueso de lápiz blando,
 * quiebres angulares sobre el relieve y espacio limpio para que el papel respire.
 */
export function createPencilTerrain(size = 280, segments = 80) {
  const positions = [];
  const colors = [];

  const colDayPrimary = new THREE.Color(0x334155);
  const colNightPrimary = new THREE.Color(0x2563eb);
  const colHighlight = new THREE.Color(0x60a5fa);
  const colSunGlow = new THREE.Color(0xe0f2fe);

  const half = size / 2;

  // 1. Líneas longitudinales limpias y espaciadas (48 líneas en lugar de cientos)
  const numLongitudinalLines = 48;
  const zSteps = 85;
  const zStart = 85;
  const zEnd = -230;
  const zLength = zEnd - zStart;
  const leadThickness = 0.035; // Grosor de trazo doble de lápiz blando

  for (let i = 0; i < numLongitudinalLines; i++) {
    const normX = (i / (numLongitudinalLines - 1)) * 2 - 1; // -1 to +1
    const baseX = normX * half;

    // Frecuencia y ondulación suave del terreno
    const meanderFreq = 0.035 + (i % 5) * 0.005;
    const meanderAmp = 1.8 + (i % 3) * 0.8;

    let px = baseX + Math.sin(zStart * meanderFreq) * meanderAmp;
    let pz = zStart;
    let py = getTerrainHeight(px, pz);

    for (let s = 1; s <= zSteps; s++) {
      const prog = s / zSteps;
      const cz = zStart + prog * zLength;

      // Quiebre angular sutil según la elevación (facetado de boceto como en Imagen 1)
      const rawY = getTerrainHeight(baseX + Math.sin(cz * meanderFreq) * meanderAmp, cz);
      const angleKink = Math.sin(Math.floor(rawY * 3.5)) * 0.45;

      const cx = baseX + Math.sin(cz * meanderFreq) * meanderAmp + angleKink;
      const cy = rawY;

      // Trazo principal
      positions.push(px, py, pz, cx, cy, cz);
      // Trazo gemelo paralelo para grosor de mina 4B
      positions.push(
        px + leadThickness, py, pz + leadThickness * 0.5,
        cx + leadThickness, cy, cz + leadThickness * 0.5
      );

      // Color con gradiente hacia el Sol al fondo
      let col = colNightPrimary;
      if (cz < -165) {
        col = Math.random() > 0.3 ? colSunGlow : colHighlight;
      } else if (Math.random() > 0.8) {
        col = colHighlight;
      }

      colors.push(col.r, col.g, col.b, col.r, col.g, col.b);
      colors.push(col.r * 0.9, col.g * 0.9, col.b * 0.9, col.r * 0.9, col.g * 0.9, col.b * 0.9);

      px = cx;
      py = cy;
      pz = cz;
    }
  }

  // 2. Líneas transversales espaciadas
  const numTransverse = 22;
  for (let t = 0; t < numTransverse; t++) {
    const tz = zStart + (t / numTransverse) * zLength;
    const xSteps = 60;
    let px = -half;
    let pz = tz;
    let py = getTerrainHeight(px, pz);

    for (let s = 1; s <= xSteps; s++) {
      const cx = -half + (s / xSteps) * size;
      const cz = tz;
      const cy = getTerrainHeight(cx, cz);

      positions.push(px, py, pz, cx, cy, cz);
      positions.push(
        px, py, pz + leadThickness,
        cx, cy, cz + leadThickness
      );

      const col = colDayPrimary;
      colors.push(col.r, col.g, col.b, col.r, col.g, col.b);
      colors.push(col.r * 0.9, col.g * 0.9, col.b * 0.9, col.r * 0.9, col.g * 0.9, col.b * 0.9);

      px = cx;
      py = cy;
      pz = cz;
    }
  }

  // 3. Anillos topográficos espaciados
  for (let r = 12; r < half * 0.85; r += 18) {
    const ringSteps = Math.floor(r * 2.2);
    let firstX = 0, firstY = 0, firstZ = 0;
    let px = 0, py = 0, pz = 0;

    for (let i = 0; i <= ringSteps; i++) {
      const a = (i / ringSteps) * Math.PI * 2;
      const cx = Math.cos(a) * r;
      const cz = Math.sin(a) * r - 50;
      const cy = getTerrainHeight(cx, cz);

      if (i === 0) {
        firstX = cx; firstY = cy; firstZ = cz;
        px = cx; py = cy; pz = cz;
      } else {
        positions.push(px, py, pz, cx, cy, cz);
        colors.push(colHighlight.r, colHighlight.g, colHighlight.b, colHighlight.r, colHighlight.g, colHighlight.b);
        px = cx; py = cy; pz = cz;
      }
    }
    positions.push(px, py, pz, firstX, firstY, firstZ);
    colors.push(colHighlight.r, colHighlight.g, colHighlight.b, colHighlight.r, colHighlight.g, colHighlight.b);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

  const material = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    linewidth: 1,
  });

  return new THREE.LineSegments(geometry, material);
}

/**
 * 2. Asteriscos de Pasto (Fiel a la Imagen 2)
 * Delicados asteriscos y estrellas de 3 trazos cruzados repartidos por el suelo
 */
export function createGrassField(count = 420, boundsX = 260) {
  const positions = [];
  const colors = [];

  const grassColWhite = new THREE.Color(0xffffff);
  const grassColCyan = new THREE.Color(0x38bdf8);
  const grassColGold = new THREE.Color(0xfef08a);

  for (let i = 0; i < count; i++) {
    const gx = (Math.random() - 0.5) * boundsX;
    const gz = 80 - Math.random() * 305;
    const gy = getTerrainHeight(gx, gz);

    const size = 0.35 + Math.random() * 0.45;
    const rCol = Math.random();
    const col = rCol > 0.5 ? grassColWhite : (rCol > 0.2 ? grassColCyan : grassColGold);

    // 3 trazos en estrella de 6 puntas (asterisco)
    for (let k = 0; k < 3; k++) {
      const ang = (k / 3) * Math.PI + (Math.random() - 0.5) * 0.2;
      const dx = Math.cos(ang) * size;
      const dz = Math.sin(ang) * size;
      const dy = 0.08 + Math.random() * 0.2;

      positions.push(
        gx - dx, gy + 0.02, gz - dz,
        gx + dx, gy + dy, gz + dz
      );

      colors.push(col.r * 0.6, col.g * 0.6, col.b * 0.6, col.r, col.g, col.b);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

  const material = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.88,
  });

  return new THREE.LineSegments(geometry, material);
}

/**
 * 3. Sketched Celestial Mandala (El Sol / Luna celestial del horizonte)
 * Siempre visible desde cualquier punto del escenario con fog: false, apoyado en el suelo en Z = -200.
 */
export function createCelestialMandala() {
  const group = new THREE.Group();
  const positions = [];
  const colors = [];

  const baseCol = new THREE.Color(0xa5c8ec);
  const glowCol = new THREE.Color(0xffffff);
  const ringCol = new THREE.Color(0x78a0cc);

  // Concentric etched rings
  const radii = [4, 6.5, 9, 11.5, 14, 16.5, 19, 22, 25, 28, 32];

  radii.forEach((radius, rIdx) => {
    const numPoints = Math.floor(radius * 14);
    for (let i = 0; i < numPoints; i++) {
      const a1 = (i / numPoints) * Math.PI * 2;
      const a2 = ((i + 1) / numPoints) * Math.PI * 2;

      const r1 = radius + jitter(0, 0.12);
      const r2 = radius + jitter(0, 0.12);

      positions.push(
        Math.cos(a1) * r1, Math.sin(a1) * r1, jitter(0, 0.1),
        Math.cos(a2) * r2, Math.sin(a2) * r2, jitter(0, 0.1)
      );

      const col = rIdx % 3 === 0 ? glowCol : (rIdx % 2 === 0 ? baseCol : ringCol);
      colors.push(col.r, col.g, col.b, col.r, col.g, col.b);
    }

    // Radial tick-marks (astronomical dial / sundial hatches)
    if (rIdx % 2 === 1) {
      const ticks = radius * 4;
      for (let t = 0; t < ticks; t++) {
        const ang = (t / ticks) * Math.PI * 2;
        const innerR = radius - 0.7;
        const outerR = radius + 0.7;

        positions.push(
          Math.cos(ang) * innerR, Math.sin(ang) * innerR, 0,
          Math.cos(ang) * outerR, Math.sin(ang) * outerR, 0
        );

        colors.push(baseCol.r, baseCol.g, baseCol.b, baseCol.r, baseCol.g, baseCol.b);
      }
    }
  });

  // Dense central spiral / hatching core
  for (let s = 0; s < 500; s++) {
    const theta = s * 0.12;
    const r = Math.pow(s / 500, 0.7) * 3.8;
    const nextTheta = (s + 1) * 0.12;
    const nextR = Math.pow((s + 1) / 500, 0.7) * 3.8;

    positions.push(
      Math.cos(theta) * r + jitter(0, 0.05), Math.sin(theta) * r + jitter(0, 0.05), 0,
      Math.cos(nextTheta) * nextR + jitter(0, 0.05), Math.sin(nextTheta) * nextR + jitter(0, 0.05), 0
    );

    colors.push(glowCol.r, glowCol.g, glowCol.b, glowCol.r, glowCol.g, glowCol.b);
  }

  // Radiating geometric rays and arcs
  for (let ray = 0; ray < 24; ray++) {
    const ang = (ray / 24) * Math.PI * 2;
    const len = 34 + Math.sin(ray * 2) * 8;

    positions.push(
      Math.cos(ang) * 12, Math.sin(ang) * 12, 0,
      Math.cos(ang) * len, Math.sin(ang) * len, 0
    );

    colors.push(glowCol.r, glowCol.g, glowCol.b, ringCol.r * 0.5, ringCol.g * 0.5, ringCol.b * 0.5);
  }

  // Astrolabe beads
  const beadRings = [
    { radius: 11.5, count: 3, beadRadius: 0.95, offset: 0 },
    { radius: 19.0, count: 4, beadRadius: 1.2, offset: Math.PI / 4 },
    { radius: 28.0, count: 3, beadRadius: 1.6, offset: Math.PI / 2 }
  ];

  beadRings.forEach(bRing => {
    for (let b = 0; b < bRing.count; b++) {
      const centerAngle = bRing.offset + (b / bRing.count) * Math.PI * 2;
      const beadCenterX = Math.cos(centerAngle) * bRing.radius;
      const beadCenterY = Math.sin(centerAngle) * bRing.radius;
      const beadPoints = 18;

      for (let p = 0; p < beadPoints; p++) {
        const a1 = (p / beadPoints) * Math.PI * 2;
        const a2 = ((p + 1) / beadPoints) * Math.PI * 2;

        const bx1 = beadCenterX + Math.cos(a1) * bRing.beadRadius + jitter(0, 0.04);
        const by1 = beadCenterY + Math.sin(a1) * bRing.beadRadius + jitter(0, 0.04);

        const bx2 = beadCenterX + Math.cos(a2) * bRing.beadRadius + jitter(0, 0.04);
        const by2 = beadCenterY + Math.sin(a2) * bRing.beadRadius + jitter(0, 0.04);

        positions.push(bx1, by1, 0, bx2, by2, 0);
        colors.push(glowCol.r, glowCol.g, glowCol.b, glowCol.r, glowCol.g, glowCol.b);
      }

      positions.push(
        beadCenterX - 0.3, beadCenterY, 0, beadCenterX + 0.3, beadCenterY, 0,
        beadCenterX, beadCenterY - 0.3, 0, beadCenterX, beadCenterY + 0.3, 0
      );
      colors.push(
        glowCol.r, glowCol.g, glowCol.b, glowCol.r, glowCol.g, glowCol.b,
        glowCol.r, glowCol.g, glowCol.b, glowCol.r, glowCol.g, glowCol.b
      );
    }
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

  // CRITICAL: fog: false asegura que el sol se vea radiante y blanco desde cualquier punto sin ser oscurecido
  const material = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    fog: false,
  });

  const mesh = new THREE.LineSegments(geometry, material);
  group.add(mesh);

  // Posicionado en el horizonte a Z = -200 y tocando el plano del suelo directamente
  // Radio exterior 32 a escala 2.0 = radio 64. Con centro en Y = groundY + 62, la base toca el suelo.
  const groundY = getTerrainHeight(0, -200);
  group.position.set(0, groundY + 62, -200);
  group.scale.set(2.0, 2.0, 2.0);

  return group;
}

/**
 * Paletas ultrasaturadas y luminosas (Fieles al contraste de las referencias de X/Twitter)
 * Cada paleta incluye tonos de sombra profunda, cuerpo vibrante y toques claros/luminosos
 */
export const TREE_PALETTES = {
  // 1. Rojo Carmín / Escarlata Fuego
  red: {
    dominant: new THREE.Color(0xdc2626), // Rojo escarlata intenso
    shadow: new THREE.Color(0x7f1d1d),   // Borgoña / sombra profunda
    tones: [
      new THREE.Color(0x991b1b), // Carmín oscuro
      new THREE.Color(0xef4444), // Rojo vivo
      new THREE.Color(0xf87171), // Coral vibrante
      new THREE.Color(0xf97316), // Naranja ardiente
      new THREE.Color(0xfb923c), // Albaricoque luminoso
      new THREE.Color(0xfacc15), // Amarillo cálido
      new THREE.Color(0xfef08a), // Amarillo limón brillante (reflejo superior)
    ],
    trunkDominant: new THREE.Color(0x831843), // Sombra carmesí profunda
    trunkLighter: new THREE.Color(0xdc2626),  // Acento lápiz rojo
  },
  // 2. Amatista Real / Violeta Eléctrico (Fiel a la Imagen 2)
  purple: {
    dominant: new THREE.Color(0x7c3aed), // Violeta amatista real
    shadow: new THREE.Color(0x3b0764),   // Índigo púrpura profundo
    tones: [
      new THREE.Color(0x4c1d95), // Violeta sombra
      new THREE.Color(0x6d28d9), // Púrpura intenso
      new THREE.Color(0x9333ea), // Violeta eléctrico vivo
      new THREE.Color(0xa855f7), // Amatista brillante
      new THREE.Color(0xc084fc), // Orquídea / lila
      new THREE.Color(0xe9d5ff), // Lavanda claro / destello superior
      new THREE.Color(0x38bdf8), // Toque celeste eléctrico de contraste
    ],
    trunkDominant: new THREE.Color(0x3b0764), // Púrpura pizarra oscuro
    trunkLighter: new THREE.Color(0x7c3aed),  // Acento lápiz violeta
  },
  // 3. Azul Cobalto / Cerúleo Eléctrico (Fiel a la Imagen 1)
  blue: {
    dominant: new THREE.Color(0x0284c7), // Azul cerúleo eléctrico
    shadow: new THREE.Color(0x0f172a),   // Azul noche profundo
    tones: [
      new THREE.Color(0x1e3a8a), // Azul zafiro sombra
      new THREE.Color(0x1d4ed8), // Azul cobalto intenso
      new THREE.Color(0x2563eb), // Azul vivo
      new THREE.Color(0x00f5ff), // Cian eléctrico resplandeciente
      new THREE.Color(0x38bdf8), // Celeste cielo luminoso
      new THREE.Color(0x7dd3fc), // Celeste pastel
      new THREE.Color(0xffffff), // Blanco hielo (destello de luz)
    ],
    trunkDominant: new THREE.Color(0x0f172a), // Pizarra marino
    trunkLighter: new THREE.Color(0x0284c7),  // Acento lápiz cobalto
  },
  // 4. Oro Solar / Ámbar Radiante (Fiel a los árboles amarillos)
  yellow: {
    dominant: new THREE.Color(0xd97706), // Ámbar dorado vivo
    shadow: new THREE.Color(0x451a03),   // Tierra de sombra tostada
    tones: [
      new THREE.Color(0x78350f), // Ocre oscuro / sombra
      new THREE.Color(0xb45309), // Miel ámbar
      new THREE.Color(0xf59e0b), // Oro cálido
      new THREE.Color(0xfacc15), // Amarillo canario brillante
      new THREE.Color(0xfde047), // Limón claro
      new THREE.Color(0xfef08a), // Crema limón
      new THREE.Color(0xffffff), // Blanco solar resplandeciente
    ],
    trunkDominant: new THREE.Color(0x451a03), // Corteza umber oscuro
    trunkLighter: new THREE.Color(0xd97706),  // Acento lápiz dorado
  },
  // 5. Nube Blanca / Algodón de Grafito y Plata (Fiel al árbol blanco del horizonte)
  whiteCloud: {
    dominant: new THREE.Color(0xffffff), // Blanco puro de cuaderno
    shadow: new THREE.Color(0x334155),   // Grafito pizarra
    tones: [
      new THREE.Color(0x64748b), // Mina de lápiz 2B
      new THREE.Color(0x94a3b8), // Grafito plateado
      new THREE.Color(0xcbd5e1), // Plata clara
      new THREE.Color(0xe2e8f0), // Blanco pergamino
      new THREE.Color(0xbae6fd), // Reflejo suave celeste
      new THREE.Color(0xc084fc), // Reflejo suave amatista
      new THREE.Color(0xffffff), // Blanco puro resplandeciente
    ],
    trunkDominant: new THREE.Color(0x1e293b), // Pizarra grafito
    trunkLighter: new THREE.Color(0x64748b),  // Grafito medio
  }
};

// Aliases de compatibilidad
TREE_PALETTES['willow'] = TREE_PALETTES['blue'];
TREE_PALETTES['emberGold'] = TREE_PALETTES['yellow'];
TREE_PALETTES['violetTeal'] = TREE_PALETTES['purple'];

/**
 * Selecciona el color de trazo según la capa de la copa (sombra inferior, cuerpo, destellos superiores)
 */
function getCanopyColor(treePalette, isDormant, layer = 'mid') {
  if (isDormant) {
    return new THREE.Color(0x3e4554).offsetHSL(0, 0, (Math.random() - 0.5) * 0.08);
  }

  if (layer === 'shadow') {
    if (Math.random() < 0.6) return treePalette.shadow.clone();
    return treePalette.dominant.clone();
  }

  if (layer === 'highlight') {
    // Escoge de los tonos más claros al final del array (amarillos/naranjas en rojo, lilas/blancos en morado, etc.)
    const highlightStart = Math.max(0, treePalette.tones.length - 3);
    const idx = highlightStart + Math.floor(Math.random() * (treePalette.tones.length - highlightStart));
    return treePalette.tones[idx].clone();
  }

  // Capa media: cuerpo vibrante
  const r = Math.random();
  if (r < 0.5) {
    return treePalette.dominant.clone();
  } else if (r < 0.82) {
    const idx = Math.floor(Math.random() * treePalette.tones.length);
    return treePalette.tones[idx].clone();
  } else {
    // Toque de brillo superior
    return treePalette.tones[treePalette.tones.length - 1].clone();
  }
}

/**
 * ÁRBOL DE LÁPIZ DE COLOR DE ALTA FIDELIDAD
 * - Tronco acampanado con raíces que se extienden y fusionan con las líneas del suelo
 * - Trazos verticales del tronco con 35% de grafito negro y 65% del color del árbol
 * - Fuste con cáliz superior que se abre en ramas maestras
 * - Copa de "trazos locos" agrupados en nubecillas (puffs de follaje), sin celosías tipo Tron
 * - Trazos dobles paralelos para grosor de mina 4B y textura de lápiz
 * - Capas de color: sombra en base, color saturado en el cuerpo y tonos claros (naranjas/amarillos en rojo, lilas/blanco en morado)
 */
export function createPencilTree(config = {}) {
  const {
    type = 'scribble',
    height = 9.5,
    trunkRadius = 0.85,
    crownRadius = 5.2,
    position = new THREE.Vector3(0, 0, 0),
    palette = 'red',
    isRestored = true,
  } = config;

  const group = new THREE.Group();
  group.position.copy(position);

  const pal = TREE_PALETTES[palette] || TREE_PALETTES.red;
  const palBlue = TREE_PALETTES.blue;
  const palRed = TREE_PALETTES.red;

  const dormantTrunk = new THREE.Color(0x232733);
  const graphiteBlack = new THREE.Color(0x050505);
  const leadThick = 0.032; // Microdesfase de trazo doble para simular mina gruesa 4B

  // ====================================================
  // 1. TRONCO: BASE ACAMPANADA, RAÍCES EN SUELO Y RAMAS
  // ====================================================
  const trunkPositions = [];
  const trunkColors = [];
  const numStrands = 40;
  const trunkSteps = 20;

  // Ramas maestras que emergen del cáliz hacia la copa
  const branchEndpoints = [];

  for (let s = 0; s < numStrands; s++) {
    const angle = (s / numStrands) * Math.PI * 2;

    // Asignación de color: 35% grafito negro puro, 65% color del árbol
    const isBlackLine = (s % 3 === 0);
    let strandCol = graphiteBlack;
    if (!isBlackLine) {
      if (type === 'dual') {
        const sidePal = Math.cos(angle) > 0 ? palRed : palBlue;
        strandCol = Math.random() > 0.4 ? sidePal.trunkDominant : sidePal.trunkLighter;
      } else {
        strandCol = Math.random() > 0.4 ? pal.trunkDominant : pal.trunkLighter;
      }
    }
    if (!isRestored) strandCol = dormantTrunk;

    // A) Raíz en el suelo (se extiende de 4.0 a 8.5 metros sobre el terreno)
    const rootSpread = 4.2 + Math.random() * 4.3;
    const rootSteps = 8;
    let rxPrev = Math.cos(angle) * (trunkRadius * 2.6 + rootSpread);
    let rzPrev = Math.sin(angle) * (trunkRadius * 2.6 + rootSpread);
    let ryPrev = getTerrainHeight(position.x + rxPrev, position.z + rzPrev) - position.y + 0.04;

    for (let r = rootSteps - 1; r >= 0; r--) {
      const u = r / rootSteps;
      const dist = trunkRadius * 2.6 + u * rootSpread;
      const meander = Math.sin(u * 3.8 + s) * 0.35 * u;
      const rxCurr = Math.cos(angle) * dist + meander;
      const rzCurr = Math.sin(angle) * dist + meander;
      const ryCurr = getTerrainHeight(position.x + rxCurr, position.z + rzCurr) - position.y + 0.04;

      // Trazo principal y doble trazo
      trunkPositions.push(rxPrev, ryPrev, rzPrev, rxCurr, ryCurr, rzCurr);
      trunkPositions.push(
        rxPrev + leadThick, ryPrev, rzPrev + leadThick,
        rxCurr + leadThick, ryCurr, rzCurr + leadThick
      );

      trunkColors.push(strandCol.r, strandCol.g, strandCol.b, strandCol.r, strandCol.g, strandCol.b);
      trunkColors.push(strandCol.r * 0.9, strandCol.g * 0.9, strandCol.b * 0.9, strandCol.r * 0.9, strandCol.g * 0.9, strandCol.b * 0.9);

      rxPrev = rxCurr;
      ryPrev = ryCurr;
      rzPrev = rzCurr;
    }

    // B) Fuste vertical en campana/cáliz (ancho en base, cintura a 38%, cáliz a 72%)
    let px = rxPrev;
    let py = ryPrev;
    let pz = rzPrev;

    for (let step = 1; step <= trunkSteps; step++) {
      const prog = step / trunkSteps;
      const cy = prog * height * 0.72;

      let radiusFactor;
      if (prog < 0.38) {
        const u = prog / 0.38;
        radiusFactor = THREE.MathUtils.lerp(2.6, 0.65, Math.pow(u, 0.65));
      } else {
        const u = (prog - 0.38) / 0.62;
        radiusFactor = THREE.MathUtils.lerp(0.65, 1.65, Math.pow(u, 1.35));
      }

      const r = trunkRadius * radiusFactor;
      const twist = prog * 0.45;
      const swayX = Math.sin(prog * Math.PI) * 0.3;
      const cx = Math.cos(angle + twist) * r + swayX;
      const cz = Math.sin(angle + twist) * r;

      trunkPositions.push(px, py, pz, cx, cy, cz);
      trunkPositions.push(
        px + leadThick, py, pz + leadThick,
        cx + leadThick, cy, cz + leadThick
      );

      trunkColors.push(strandCol.r, strandCol.g, strandCol.b, strandCol.r, strandCol.g, strandCol.b);
      trunkColors.push(strandCol.r * 0.9, strandCol.g * 0.9, strandCol.b * 0.9, strandCol.r * 0.9, strandCol.g * 0.9, strandCol.b * 0.9);

      px = cx;
      py = cy;
      pz = cz;
    }

    // C) Ramas maestras superiores (18 ramas que continúan desde el cáliz hacia las nubes de hojas)
    if (s % 2 === 0) {
      const bAng = angle + (Math.random() - 0.5) * 0.4;
      const bSpread = crownRadius * (0.55 + Math.random() * 0.35);
      const bHeight = height * (0.75 + Math.random() * 0.16);
      const bx = Math.cos(bAng) * bSpread;
      const by = bHeight;
      const bz = Math.sin(bAng) * bSpread;

      trunkPositions.push(px, py, pz, bx, by, bz);
      trunkPositions.push(
        px + leadThick, py, pz + leadThick,
        bx + leadThick, by, bz + leadThick
      );

      trunkColors.push(strandCol.r, strandCol.g, strandCol.b, strandCol.r, strandCol.g, strandCol.b);
      trunkColors.push(strandCol.r * 0.9, strandCol.g * 0.9, strandCol.b * 0.9, strandCol.r * 0.9, strandCol.g * 0.9, strandCol.b * 0.9);

      branchEndpoints.push(new THREE.Vector3(bx, by, bz));
    }
  }

  const trunkGeom = new THREE.BufferGeometry();
  trunkGeom.setAttribute('position', new THREE.Float32BufferAttribute(trunkPositions, 3));
  trunkGeom.setAttribute('color', new THREE.Float32BufferAttribute(trunkColors, 3));

  const trunkMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
  });

  const trunkMesh = new THREE.LineSegments(trunkGeom, trunkMat);
  group.add(trunkMesh);

  // ====================================================
  // 2. COPA: NUBECILLAS DE TRAZOS LOCOS (SCRIBBLE CLUSTERS)
  // Recreación fiel de las referencias de Twitter (sin Tron)
  // ====================================================
  const canopyPositions = [];
  const canopyColors = [];
  const crownCenter = new THREE.Vector3(0, height * 0.84, 0);

  // Definir centros de nubecillas/cúmulos de follaje (5 a 7 por árbol)
  const clusters = [];
  // Cúmulo central superior
  clusters.push({
    center: new THREE.Vector3(0, height * 0.88, 0),
    radius: crownRadius * 0.65,
  });

  // Cúmulos periféricos ubicados sobre las ramas
  const numOuterClusters = Math.min(6, branchEndpoints.length);
  for (let c = 0; c < numOuterClusters; c++) {
    const bp = branchEndpoints[c];
    clusters.push({
      center: new THREE.Vector3(
        bp.x * 0.95,
        bp.y + crownRadius * 0.22,
        bp.z * 0.95
      ),
      radius: crownRadius * (0.42 + Math.random() * 0.18),
    });
  }

  // Generar trazos locos (380 bucles gestuales orgánicos)
  const numScribbles = 390;

  for (let s = 0; s < numScribbles; s++) {
    let loopCenter;

    // 75% agrupados dentro de las nubecillas, 25% envolventes en la copa general
    if (Math.random() < 0.75 && clusters.length > 0) {
      const targetCluster = clusters[Math.floor(Math.random() * clusters.length)];
      const phi = Math.random() * Math.PI * 2;
      const costheta = Math.random() * 2 - 1;
      const theta = Math.acos(costheta);
      const r = Math.cbrt(Math.random()) * targetCluster.radius;

      loopCenter = new THREE.Vector3(
        targetCluster.center.x + r * Math.sin(theta) * Math.cos(phi),
        targetCluster.center.y + r * Math.cos(theta) * 0.8,
        targetCluster.center.z + r * Math.sin(theta) * Math.sin(phi)
      );
    } else {
      const phi = Math.random() * Math.PI * 2;
      const costheta = Math.random() * 2 - 1;
      const theta = Math.acos(costheta);
      const r = Math.cbrt(Math.random()) * crownRadius;

      loopCenter = new THREE.Vector3(
        crownCenter.x + r * Math.sin(theta) * Math.cos(phi) * 1.25,
        crownCenter.y + r * Math.cos(theta) * 0.82,
        crownCenter.z + r * Math.sin(theta) * Math.sin(phi) * 1.25
      );
    }

    // Determinación de paleta (árbol dual: izquierda azul, derecha rojo)
    let strokePal = pal;
    if (type === 'dual') {
      if (loopCenter.x > 0.25) strokePal = palRed;
      else if (loopCenter.x < -0.25) strokePal = palBlue;
      else strokePal = Math.random() > 0.5 ? palRed : palBlue;
    }

    // Capa vertical del trazo: sombra en la base, destello claro arriba
    let layer = 'mid';
    const relY = loopCenter.y - crownCenter.y;
    if (relY < -crownRadius * 0.2) {
      layer = 'shadow';
    } else if (relY > crownRadius * 0.15 || Math.random() < 0.28) {
      layer = 'highlight';
    }

    const strokeCol = getCanopyColor(strokePal, !isRestored, layer);

    // Tipo de trazo: 70% bucles 3D en ocho/espiral, 30% zigzag gestual loco
    const isZigzag = (s % 3 === 0);
    const coilPoints = 8 + Math.floor(Math.random() * 8);
    const coilRadius = 0.5 + Math.random() * 1.15;

    let ppx = loopCenter.x + jitter(0, 0.08);
    let ppy = loopCenter.y + jitter(0, 0.08);
    let ppz = loopCenter.z + jitter(0, 0.08);

    for (let p = 0; p < coilPoints; p++) {
      let cpx, cpy, cpz;

      if (isZigzag) {
        // Zigzag gestual con cambios angulares bruscos ("trazos locos")
        const zAng = p * 1.8;
        const widthMod = 1.0 + ((p % 2) * 0.5 - 0.25);
        cpx = loopCenter.x + Math.cos(zAng) * coilRadius * widthMod + jitter(0, 0.06);
        cpy = loopCenter.y + Math.sin(p * 2.2) * coilRadius * 0.6 + jitter(0, 0.06);
        cpz = loopCenter.z + Math.sin(zAng) * coilRadius * widthMod + jitter(0, 0.06);
      } else {
        // Bucle continuo en espiral/figura-8
        const cAng = (p / coilPoints) * Math.PI * 4;
        cpx = loopCenter.x + Math.cos(cAng) * coilRadius + jitter(0, 0.06);
        cpy = loopCenter.y + (Math.sin(cAng * 1.5) * coilRadius * 0.6) + jitter(0, 0.06);
        cpz = loopCenter.z + Math.sin(cAng) * coilRadius + jitter(0, 0.06);
      }

      // Trazo principal
      canopyPositions.push(ppx, ppy, ppz, cpx, cpy, cpz);
      // Doble trazo con microdesfase para textura y grosor de lápiz
      canopyPositions.push(
        ppx + leadThick, ppy + leadThick * 0.5, ppz + leadThick,
        cpx + leadThick, cpy + leadThick * 0.5, cpz + leadThick
      );

      // Variación sutil de luminosidad entre trazos
      const colVar = isRestored ? strokeCol.clone().offsetHSL(0, 0, (Math.random() - 0.5) * 0.06) : strokeCol;
      canopyColors.push(colVar.r, colVar.g, colVar.b, colVar.r, colVar.g, colVar.b);
      canopyColors.push(colVar.r * 0.92, colVar.g * 0.92, colVar.b * 0.92, colVar.r * 0.92, colVar.g * 0.92, colVar.b * 0.92);

      ppx = cpx;
      ppy = cpy;
      ppz = cpz;
    }
  }

  const canopyGeom = new THREE.BufferGeometry();
  canopyGeom.setAttribute('position', new THREE.Float32BufferAttribute(canopyPositions, 3));
  canopyGeom.setAttribute('color', new THREE.Float32BufferAttribute(canopyColors, 3));

  const canopyMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: isRestored ? 0.92 : 0.45,
  });

  const canopyMesh = new THREE.LineSegments(canopyGeom, canopyMat);
  group.add(canopyMesh);

  return {
    group,
    config,
    isRestored,
    palette,
    treePalette: pal,
    canopyMesh,
    trunkMesh,
    canopyGeom,
    trunkGeom,

    // Restauración interactiva: florece de grafito a colores ultrasaturados
    restore() {
      if (this.isRestored) return;
      this.isRestored = true;

      const cColors = this.canopyGeom.attributes.color.array;
      const cPositions = this.canopyGeom.attributes.position.array;
      const tColors = this.trunkGeom.attributes.color.array;

      for (let i = 0; i < cColors.length; i += 6) {
        const posX = cPositions[i];
        const posY = cPositions[i + 1];

        let activePal = pal;
        if (type === 'dual') {
          if (posX > 0.25) activePal = palRed;
          else if (posX < -0.25) activePal = palBlue;
          else activePal = Math.random() > 0.5 ? palRed : palBlue;
        }

        let layer = 'mid';
        const relY = posY - (height * 0.84);
        if (relY < -crownRadius * 0.2) layer = 'shadow';
        else if (relY > crownRadius * 0.15 || Math.random() < 0.28) layer = 'highlight';

        const col = getCanopyColor(activePal, false, layer);

        cColors[i] = col.r;
        cColors[i + 1] = col.g;
        cColors[i + 2] = col.b;
        cColors[i + 3] = col.r;
        cColors[i + 4] = col.g;
        cColors[i + 5] = col.b;
      }

      for (let i = 0; i < tColors.length; i += 6) {
        const strandIdx = Math.floor(i / 12);
        const isBlack = (strandIdx % 3 === 0);
        let col = graphiteBlack;
        if (!isBlack) {
          if (type === 'dual') {
            const posX = this.trunkGeom.attributes.position.array[i];
            const sidePal = posX > 0 ? palRed : palBlue;
            col = Math.random() > 0.4 ? sidePal.trunkDominant : sidePal.trunkLighter;
          } else {
            col = Math.random() > 0.4 ? pal.trunkDominant : pal.trunkLighter;
          }
        }

        tColors[i] = col.r;
        tColors[i + 1] = col.g;
        tColors[i + 2] = col.b;
        tColors[i + 3] = col.r;
        tColors[i + 4] = col.g;
        tColors[i + 5] = col.b;
      }

      this.canopyGeom.attributes.color.needsUpdate = true;
      this.trunkGeom.attributes.color.needsUpdate = true;
      this.canopyMesh.material.opacity = 0.92;
    }
  };
}

/**
 * Genera la geometría completa (tronco + raíces + copa) de un árbol en arrays continuos,
 * sumando un offset de mundo para permitir fusionar múltiples árboles en una sola malla.
 */
export function generateTreeSegments(config, outPositions, outColors, worldOffset = null) {
  const {
    type = 'scribble',
    height = 9.5,
    trunkRadius = 0.85,
    crownRadius = 5.2,
    position = new THREE.Vector3(0, 0, 0),
    palette = 'red',
    isRestored = true,
  } = config;

  const ox = worldOffset ? worldOffset.x : 0;
  const oy = worldOffset ? worldOffset.y : 0;
  const oz = worldOffset ? worldOffset.z : 0;

  const pal = TREE_PALETTES[palette] || TREE_PALETTES.red;
  const palBlue = TREE_PALETTES.blue;
  const palRed = TREE_PALETTES.red;

  const dormantTrunk = new THREE.Color(0x232733);
  const graphiteBlack = new THREE.Color(0x050505);
  const leadThick = 0.032;

  // 1. TRONCO Y RAÍCES
  const numStrands = 40;
  const trunkSteps = 20;
  const branchEndpoints = [];

  for (let s = 0; s < numStrands; s++) {
    const angle = (s / numStrands) * Math.PI * 2;
    const isBlackLine = (s % 3 === 0);
    let strandCol = graphiteBlack;
    if (!isBlackLine) {
      if (type === 'dual') {
        const sidePal = Math.cos(angle) > 0 ? palRed : palBlue;
        strandCol = Math.random() > 0.4 ? sidePal.trunkDominant : sidePal.trunkLighter;
      } else {
        strandCol = Math.random() > 0.4 ? pal.trunkDominant : pal.trunkLighter;
      }
    }
    if (!isRestored) strandCol = dormantTrunk;

    const rootSpread = 4.2 + Math.random() * 4.3;
    const rootSteps = 8;
    let rxPrev = Math.cos(angle) * (trunkRadius * 2.6 + rootSpread);
    let rzPrev = Math.sin(angle) * (trunkRadius * 2.6 + rootSpread);
    let ryPrev = getTerrainHeight(position.x + rxPrev, position.z + rzPrev) - position.y + 0.04;

    for (let r = rootSteps - 1; r >= 0; r--) {
      const u = r / rootSteps;
      const dist = trunkRadius * 2.6 + u * rootSpread;
      const meander = Math.sin(u * 3.8 + s) * 0.35 * u;
      const rxCurr = Math.cos(angle) * dist + meander;
      const rzCurr = Math.sin(angle) * dist + meander;
      const ryCurr = getTerrainHeight(position.x + rxCurr, position.z + rzCurr) - position.y + 0.04;

      outPositions.push(
        rxPrev + ox, ryPrev + oy, rzPrev + oz,
        rxCurr + ox, ryCurr + oy, rzCurr + oz
      );
      outPositions.push(
        rxPrev + ox + leadThick, ryPrev + oy, rzPrev + oz + leadThick,
        rxCurr + ox + leadThick, ryCurr + oy, rzCurr + oz + leadThick
      );

      outColors.push(strandCol.r, strandCol.g, strandCol.b, strandCol.r, strandCol.g, strandCol.b);
      outColors.push(strandCol.r * 0.9, strandCol.g * 0.9, strandCol.b * 0.9, strandCol.r * 0.9, strandCol.g * 0.9, strandCol.b * 0.9);

      rxPrev = rxCurr;
      ryPrev = ryCurr;
      rzPrev = rzCurr;
    }

    let px = rxPrev;
    let py = ryPrev;
    let pz = rzPrev;

    for (let step = 1; step <= trunkSteps; step++) {
      const prog = step / trunkSteps;
      const cy = prog * height * 0.72;

      let radiusFactor;
      if (prog < 0.38) {
        const u = prog / 0.38;
        radiusFactor = THREE.MathUtils.lerp(2.6, 0.65, Math.pow(u, 0.65));
      } else {
        const u = (prog - 0.38) / 0.62;
        radiusFactor = THREE.MathUtils.lerp(0.65, 1.65, Math.pow(u, 1.35));
      }

      const r = trunkRadius * radiusFactor;
      const twist = prog * 0.45;
      const swayX = Math.sin(prog * Math.PI) * 0.3;
      const cx = Math.cos(angle + twist) * r + swayX;
      const cz = Math.sin(angle + twist) * r;

      outPositions.push(
        px + ox, py + oy, pz + oz,
        cx + ox, cy + oy, cz + oz
      );
      outPositions.push(
        px + ox + leadThick, py + oy, pz + oz + leadThick,
        cx + ox + leadThick, cy + oy, cz + oz + leadThick
      );

      outColors.push(strandCol.r, strandCol.g, strandCol.b, strandCol.r, strandCol.g, strandCol.b);
      outColors.push(strandCol.r * 0.9, strandCol.g * 0.9, strandCol.b * 0.9, strandCol.r * 0.9, strandCol.g * 0.9, strandCol.b * 0.9);

      px = cx;
      py = cy;
      pz = cz;
    }

    if (s % 2 === 0) {
      const bAng = angle + (Math.random() - 0.5) * 0.4;
      const bSpread = crownRadius * (0.55 + Math.random() * 0.35);
      const bHeight = height * (0.75 + Math.random() * 0.16);
      const bx = Math.cos(bAng) * bSpread;
      const by = bHeight;
      const bz = Math.sin(bAng) * bSpread;

      outPositions.push(
        px + ox, py + oy, pz + oz,
        bx + ox, by + oy, bz + oz
      );
      outPositions.push(
        px + ox + leadThick, py + oy, pz + oz + leadThick,
        bx + ox + leadThick, by + oy, bz + oz + leadThick
      );

      outColors.push(strandCol.r, strandCol.g, strandCol.b, strandCol.r, strandCol.g, strandCol.b);
      outColors.push(strandCol.r * 0.9, strandCol.g * 0.9, strandCol.b * 0.9, strandCol.r * 0.9, strandCol.g * 0.9, strandCol.b * 0.9);

      branchEndpoints.push(new THREE.Vector3(bx, by, bz));
    }
  }

  // 2. COPA (CÚMULOS DE TRAZOS LOCOS)
  const crownCenter = new THREE.Vector3(0, height * 0.84, 0);
  const clusters = [];
  clusters.push({
    center: new THREE.Vector3(0, height * 0.88, 0),
    radius: crownRadius * 0.65,
  });

  const numOuterClusters = Math.min(6, branchEndpoints.length);
  for (let c = 0; c < numOuterClusters; c++) {
    const bp = branchEndpoints[c];
    clusters.push({
      center: new THREE.Vector3(
        bp.x * 0.95,
        bp.y + crownRadius * 0.22,
        bp.z * 0.95
      ),
      radius: crownRadius * (0.42 + Math.random() * 0.18),
    });
  }

  const numScribbles = 390;

  for (let s = 0; s < numScribbles; s++) {
    let loopCenter;
    if (Math.random() < 0.75 && clusters.length > 0) {
      const targetCluster = clusters[Math.floor(Math.random() * clusters.length)];
      const phi = Math.random() * Math.PI * 2;
      const costheta = Math.random() * 2 - 1;
      const theta = Math.acos(costheta);
      const r = Math.cbrt(Math.random()) * targetCluster.radius;

      loopCenter = new THREE.Vector3(
        targetCluster.center.x + r * Math.sin(theta) * Math.cos(phi),
        targetCluster.center.y + r * Math.cos(theta) * 0.8,
        targetCluster.center.z + r * Math.sin(theta) * Math.sin(phi)
      );
    } else {
      const phi = Math.random() * Math.PI * 2;
      const costheta = Math.random() * 2 - 1;
      const theta = Math.acos(costheta);
      const r = Math.cbrt(Math.random()) * crownRadius;

      loopCenter = new THREE.Vector3(
        crownCenter.x + r * Math.sin(theta) * Math.cos(phi) * 1.25,
        crownCenter.y + r * Math.cos(theta) * 0.82,
        crownCenter.z + r * Math.sin(theta) * Math.sin(phi) * 1.25
      );
    }

    let strokePal = pal;
    if (type === 'dual') {
      if (loopCenter.x > 0.25) strokePal = palRed;
      else if (loopCenter.x < -0.25) strokePal = palBlue;
      else strokePal = Math.random() > 0.5 ? palRed : palBlue;
    }

    let layer = 'mid';
    const relY = loopCenter.y - crownCenter.y;
    if (relY < -crownRadius * 0.2) {
      layer = 'shadow';
    } else if (relY > crownRadius * 0.15 || Math.random() < 0.28) {
      layer = 'highlight';
    }

    const strokeCol = getCanopyColor(strokePal, !isRestored, layer);

    const isZigzag = (s % 3 === 0);
    const coilPoints = 8 + Math.floor(Math.random() * 8);
    const coilRadius = 0.5 + Math.random() * 1.15;

    let ppx = loopCenter.x + jitter(0, 0.08);
    let ppy = loopCenter.y + jitter(0, 0.08);
    let ppz = loopCenter.z + jitter(0, 0.08);

    for (let p = 0; p < coilPoints; p++) {
      let cpx, cpy, cpz;

      if (isZigzag) {
        const zAng = p * 1.8;
        const widthMod = 1.0 + ((p % 2) * 0.5 - 0.25);
        cpx = loopCenter.x + Math.cos(zAng) * coilRadius * widthMod + jitter(0, 0.06);
        cpy = loopCenter.y + Math.sin(p * 2.2) * coilRadius * 0.6 + jitter(0, 0.06);
        cpz = loopCenter.z + Math.sin(zAng) * coilRadius * widthMod + jitter(0, 0.06);
      } else {
        const cAng = (p / coilPoints) * Math.PI * 4;
        cpx = loopCenter.x + Math.cos(cAng) * coilRadius + jitter(0, 0.06);
        cpy = loopCenter.y + (Math.sin(cAng * 1.5) * coilRadius * 0.6) + jitter(0, 0.06);
        cpz = loopCenter.z + Math.sin(cAng) * coilRadius + jitter(0, 0.06);
      }

      outPositions.push(
        ppx + ox, ppy + oy, ppz + oz,
        cpx + ox, cpy + oy, cpz + oz
      );
      outPositions.push(
        ppx + ox + leadThick, ppy + oy + leadThick * 0.5, ppz + oz + leadThick,
        cpx + ox + leadThick, cpy + oy + leadThick * 0.5, cpz + oz + leadThick
      );

      const colVar = isRestored ? strokeCol.clone().offsetHSL(0, 0, (Math.random() - 0.5) * 0.06) : strokeCol;
      outColors.push(colVar.r, colVar.g, colVar.b, colVar.r, colVar.g, colVar.b);
      outColors.push(colVar.r * 0.92, colVar.g * 0.92, colVar.b * 0.92, colVar.r * 0.92, colVar.g * 0.92, colVar.b * 0.92);

      ppx = cpx;
      ppy = cpy;
      ppz = cpz;
    }
  }
}

/**
 * Fusiona un conjunto de árboles en una sola malla optimizada (1 solo draw call por cuadrante/cúmulo).
 */
export function createMergedTreeCluster(configs) {
  const positions = [];
  const colors = [];

  for (let i = 0; i < configs.length; i++) {
    const cfg = configs[i];
    generateTreeSegments(cfg, positions, colors, cfg.position);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeBoundingSphere();

  const material = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
  });

  const mesh = new THREE.LineSegments(geometry, material);
  mesh.frustumCulled = true;
  return mesh;
}

/**
 * 5. Sketched Flying Birds
 * Animated pencil strokes gliding smoothly across the sky
 */
export function createFlyingBirds(count = 9) {
  const birds = [];
  const group = new THREE.Group();

  for (let i = 0; i < count; i++) {
    const birdGeom = new THREE.BufferGeometry();
    const positions = new Float32Array([
      -0.6, 0.15, 0,   0, 0, 0,
       0, 0, 0,        0.6, 0.15, 0
    ]);
    birdGeom.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const birdMat = new THREE.LineBasicMaterial({
      color: 0x90b8d8,
      transparent: true,
      opacity: 0.75,
      linewidth: 1,
    });

    const mesh = new THREE.LineSegments(birdGeom, birdMat);
    const speed = 0.08 + Math.random() * 0.06;
    const altitude = 22 + Math.random() * 12;
    const angle = Math.random() * Math.PI * 2;
    const radius = 35 + Math.random() * 35;

    mesh.position.set(Math.cos(angle) * radius, altitude, Math.sin(angle) * radius);
    group.add(mesh);

    birds.push({
      mesh,
      speed,
      angle,
      radius,
      altitude,
      wingSpeed: 4.5 + Math.random() * 2.0,
      wingOffset: Math.random() * Math.PI * 2
    });
  }

  return {
    group,
    update(time) {
      birds.forEach(b => {
        b.angle += b.speed * 0.12;
        b.mesh.position.x = Math.cos(b.angle) * b.radius;
        b.mesh.position.z = Math.sin(b.angle) * b.radius;
        b.mesh.position.y = b.altitude + Math.sin(time + b.angle) * 1.2;

        b.mesh.rotation.y = -b.angle + Math.PI / 2;

        const flap = Math.sin(time * b.wingSpeed + b.wingOffset) * 0.35;
        const pos = b.mesh.geometry.attributes.position.array;
        pos[1] = 0.15 + flap;
        pos[10] = 0.15 + flap;
        b.mesh.geometry.attributes.position.needsUpdate = true;
      });
    }
  };
}

/**
 * 6. Firmamento Nocturno Limpio y Estilizado
 * Reducido a 175 estrellas delicadas para no saturar la vista (fog: false)
 */
export function createNightSky(count = 175) {
  const group = new THREE.Group();
  const positions = [];
  const colors = [];

  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.04 + Math.random() * 0.96);
    const dist = 250 + Math.random() * 50;

    const x = dist * Math.sin(phi) * Math.cos(theta);
    const y = dist * Math.cos(phi) + 12;
    const z = dist * Math.sin(phi) * Math.sin(theta);

    const size = 0.65 + Math.random() * 0.95;
    const isDiamond = Math.random() < 0.25;
    const starSize = isDiamond ? size * 1.6 : size;

    // Trazo cruzado horizontal
    positions.push(x - starSize, y, z, x + starSize, y, z);
    // Trazo cruzado vertical
    positions.push(x, y - starSize, z, x, y + starSize, z);

    if (isDiamond) {
      const diag = starSize * 0.65;
      positions.push(x - diag, y - diag, z, x + diag, y + diag, z);
      positions.push(x - diag, y + diag, z, x + diag, y - diag, z);
    }

    const paletteChoice = Math.random();
    let col = new THREE.Color(0xffffff);
    if (paletteChoice < 0.35) col = new THREE.Color(0xbfe6ff); // Celeste hielo
    else if (paletteChoice < 0.55) col = new THREE.Color(0xfff0c2); // Oro cálido
    else if (paletteChoice < 0.70) col = new THREE.Color(0xe9d5ff); // Lavanda suave

    const segCount = isDiamond ? 4 : 2;
    for (let s = 0; s < segCount * 2; s++) {
      colors.push(col.r, col.g, col.b);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

  const mat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    fog: false,
  });

  const mesh = new THREE.LineSegments(geom, mat);
  group.add(mesh);

  return {
    group,
    mesh,
    mat,
    update(time, nightFactor = 1.0) {
      mat.opacity = THREE.MathUtils.clamp(nightFactor * 0.98, 0, 0.98);
      mesh.visible = mat.opacity > 0.02;
      group.rotation.y = time * 0.0025;
    }
  };
}

/**
 * 7. Lluvia de Estrellas del Claro Elevado & Gran Cometa Ceremonial
 * - Lluvia de estrellas: 100% activa únicamente cuando el jugador está en el claro elevado (0% en otros sitios).
 *   Caen muchas estrellas lentas y hermosas desde el cielo alto hasta tocar el suelo.
 * - Gran Cometa: 100% activo únicamente cuando el jugador está cerca del sol y mira hacia el lado contrario (al sur).
 *   Es gigante, con estrella en la punta y larga cola, atravesando lentamente el cielo y descendiendo fuera del mundo.
 */
export function createShootingStarAndComet() {
  const group = new THREE.Group();

  // ====================================================
  // A. LLUVIA DE ESTRELLAS LENTAS HACIA EL SUELO (36 meteoros)
  // ====================================================
  const maxMeteors = 36;
  const segsPerMeteor = 14;
  const totalVertices = maxMeteors * segsPerMeteor * 2;
  const shootPositions = new Float32Array(totalVertices * 3);
  const shootColors = new Float32Array(totalVertices * 3);

  const shootGeom = new THREE.BufferGeometry();
  shootGeom.setAttribute('position', new THREE.BufferAttribute(shootPositions, 3));
  shootGeom.setAttribute('color', new THREE.BufferAttribute(shootColors, 3));

  const shootMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    fog: false,
  });
  const shootMesh = new THREE.LineSegments(shootGeom, shootMat);
  group.add(shootMesh);
  shootMesh.visible = false;

  const meteors = [];
  for (let m = 0; m < maxMeteors; m++) {
    meteors.push({
      active: false,
      progress: 0,
      duration: 4.2,
      origin: new THREE.Vector3(),
      target: new THREE.Vector3(),
      delay: m * 0.25, // Cascada escalonada continua
      color: new THREE.Color(0xffffff),
    });
  }

  function spawnMeteor(m) {
    m.active = true;
    m.progress = 0;
    // Caída lenta, hermosa y suave (3.5 a 5.5 segundos)
    m.duration = 3.6 + Math.random() * 2.0;

    // Origen alto en la bóveda celeste sobre el claro elevado
    const spreadX = (Math.random() - 0.5) * 85;
    const spreadZ = (Math.random() - 0.5) * 85;
    const origX = CLEARING_LOCATION.x + spreadX;
    const origZ = CLEARING_LOCATION.z + spreadZ;
    const origY = 90 + Math.random() * 40;
    m.origin.set(origX, origY, origZ);

    // Destino en el suelo (cae de verdad hasta el relieve)
    const driftX = (Math.random() - 0.45) * 45;
    const driftZ = (Math.random() - 0.5) * 40;
    const targX = origX + driftX;
    const targZ = origZ + driftZ;
    const targY = getTerrainHeight(targX, targZ);
    m.target.set(targX, targY, targZ);

    const r = Math.random();
    if (r < 0.45) m.color.set(0xffffff); // Blanco puro
    else if (r < 0.78) m.color.set(0x38bdf8); // Celeste cian resplandeciente
    else m.color.set(0xfef08a); // Oro polvo
  }

  // ====================================================
  // B. GRAN COMETA CEREMONIAL (Al lado contrario del Sol)
  // ====================================================
  const cometGroup = new THREE.Group();
  group.add(cometGroup);
  cometGroup.visible = false;

  // 1. Cabeza: Gran estrella dibujada con anillos y rayos radiantes
  const cometHeadGeom = new THREE.BufferGeometry();
  const headPositions = [];
  const headColors = [];
  const headRays = [
    // Rayos principales en cruz (longitud 8.5)
    [0, -8.5, 0, 0, 8.5, 0],
    [-8.5, 0, 0, 8.5, 0, 0],
    [0, 0, -8.5, 0, 0, 8.5],
    // Rayos diagonales (longitud 6.0)
    [-5.0, -5.0, 0, 5.0, 5.0, 0],
    [-5.0, 5.0, 0, 5.0, -5.0, 0],
    [0, -5.0, -5.0, 0, 5.0, 5.0],
  ];
  headRays.forEach(([x1, y1, z1, x2, y2, z2]) => {
    headPositions.push(x1, y1, z1, x2, y2, z2);
    headColors.push(1, 1, 1, 1, 1, 1);
  });

  // Anillos concéntricos de la estrella del cometa
  [1.8, 3.6, 5.8].forEach((rad, rIdx) => {
    const pts = 24;
    for (let i = 0; i < pts; i++) {
      const a1 = (i / pts) * Math.PI * 2;
      const a2 = ((i + 1) / pts) * Math.PI * 2;
      headPositions.push(
        Math.cos(a1) * rad, Math.sin(a1) * rad, 0,
        Math.cos(a2) * rad, Math.sin(a2) * rad, 0
      );
      const col = rIdx === 0 ? [1, 1, 1] : (rIdx === 1 ? [0.4, 0.8, 1] : [1, 0.9, 0.4]);
      headColors.push(col[0], col[1], col[2], col[0], col[1], col[2]);
    }
  });

  cometHeadGeom.setAttribute('position', new THREE.Float32BufferAttribute(headPositions, 3));
  cometHeadGeom.setAttribute('color', new THREE.Float32BufferAttribute(headColors, 3));
  const cometHeadMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.98,
    depthWrite: false,
    fog: false,
  });
  const cometHeadMesh = new THREE.LineSegments(cometHeadGeom, cometHeadMat);
  cometGroup.add(cometHeadMesh);

  // Luz estelar en la punta del cometa
  const cometLight = new THREE.PointLight(0xfff0aa, 2.5, 35.0);
  cometGroup.add(cometLight);

  // 2. Gran Cola del Cometa (48 filamentos y 95 unidades de largo)
  const cometTailGeom = new THREE.BufferGeometry();
  const cometTailLines = 48;
  const cometTailSegs = 14;
  const cometPositions = new Float32Array(cometTailLines * cometTailSegs * 2 * 3);
  const cometColors = new Float32Array(cometTailLines * cometTailSegs * 2 * 3);

  cometTailGeom.setAttribute('position', new THREE.BufferAttribute(cometPositions, 3));
  cometTailGeom.setAttribute('color', new THREE.BufferAttribute(cometColors, 3));

  const cometTailMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    fog: false,
  });
  const cometTailMesh = new THREE.LineSegments(cometTailGeom, cometTailMat);
  cometGroup.add(cometTailMesh);

  let cometActive = false;
  let cometProgress = 0;
  let cometDuration = 38.0; // Muy lento y majestuoso
  // Aparece al lado contrario del sol (Sur, Z en +75 a +130)
  let cometStart = new THREE.Vector3(-220, 120, 75);
  let cometEnd = new THREE.Vector3(220, 32, 125);

  function triggerGiantComet() {
    cometActive = true;
    cometProgress = 0;
    cometDuration = 36.0 + Math.random() * 8.0;

    // Dirección: cruza todo el cielo hacia el sur (lado contrario al sol en Z = -200)
    const fromLeft = Math.random() > 0.5;
    const startX = fromLeft ? -230 : 230;
    const endX = -startX;
    // Comienza muy alto y desciende suavemente ("bajando, fuera del mundo")
    cometStart.set(startX, 115 + Math.random() * 25, 70 + Math.random() * 30);
    cometEnd.set(endX, 28 + Math.random() * 15, 110 + Math.random() * 30);

    cometGroup.visible = true;
  }

  return {
    group,
    update(delta, time, nightFactor = 1.0, isPlayerInClearing = false, isPlayerNearSun = false) {
      // ----------------------------------------------------
      // 1. LLUVIA DE ESTRELLAS: 100% en el claro, 0% afuera
      // ----------------------------------------------------
      if (isPlayerInClearing) {
        shootMesh.visible = true;

        for (let mIdx = 0; mIdx < maxMeteors; mIdx++) {
          const m = meteors[mIdx];
          if (!m.active) {
            if (m.delay > 0) {
              m.delay -= delta;
            } else {
              spawnMeteor(m);
            }
          }
        }
      }

      let anyMeteorActive = false;
      const posArr = shootGeom.attributes.position.array;
      const colArr = shootGeom.attributes.color.array;

      for (let mIdx = 0; mIdx < maxMeteors; mIdx++) {
        const m = meteors[mIdx];
        const baseOffset = mIdx * segsPerMeteor * 6;

        if (m.active) {
          m.progress += delta / m.duration;

          if (m.progress >= 1.0) {
            m.active = false;
            // Si el jugador sigue en el claro, se reinicia en bucle continuo
            if (isPlayerInClearing) {
              m.delay = Math.random() * 0.8;
            }
            for (let k = 0; k < segsPerMeteor * 6; k++) {
              posArr[baseOffset + k] = 0;
              colArr[baseOffset + k] = 0;
            }
          } else {
            anyMeteorActive = true;
            const ox = m.origin.x, oy = m.origin.y, oz = m.origin.z;
            const tx = m.target.x, ty = m.target.y, tz = m.target.z;

            const hx = ox + (tx - ox) * m.progress;
            const hy = oy + (ty - oy) * m.progress;
            const hz = oz + (tz - oz) * m.progress;

            const tdx = tx - ox;
            const tdy = ty - oy;
            const tdz = tz - oz;
            const travelLen = Math.hypot(tdx, tdy, tdz) || 1.0;
            const invTravel = 1.0 / travelLen;
            const dirX = tdx * invTravel;
            const dirY = tdy * invTravel;
            const dirZ = tdz * invTravel;
            const trailLen = Math.min(26.0, travelLen * m.progress);

            for (let i = 0; i < segsPerMeteor; i++) {
              const fracA = i / segsPerMeteor;
              const fracB = (i + 1) / segsPerMeteor;

              const lenA = fracA * trailLen;
              const lenB = fracB * trailLen;

              const idx = baseOffset + i * 6;
              posArr[idx]     = hx - dirX * lenA;
              posArr[idx + 1] = hy - dirY * lenA;
              posArr[idx + 2] = hz - dirZ * lenA;
              posArr[idx + 3] = hx - dirX * lenB;
              posArr[idx + 4] = hy - dirY * lenB;
              posArr[idx + 5] = hz - dirZ * lenB;

              const fadeA = (1.0 - fracA) * Math.sin(m.progress * Math.PI);
              const fadeB = (1.0 - fracB) * Math.sin(m.progress * Math.PI);

              colArr[idx] = fadeA * m.color.r;
              colArr[idx + 1] = fadeA * m.color.g;
              colArr[idx + 2] = fadeA * m.color.b;

              colArr[idx + 3] = fadeB * m.color.r * 0.7;
              colArr[idx + 4] = fadeB * m.color.g * 0.7;
              colArr[idx + 5] = fadeB * m.color.b * 0.7;
            }
          }
        } else {
          // Limpiar si no está activo
          for (let k = 0; k < segsPerMeteor * 6; k++) {
            posArr[baseOffset + k] = 0;
            colArr[baseOffset + k] = 0;
          }
        }
      }

      if (anyMeteorActive) {
        shootGeom.attributes.position.needsUpdate = true;
        shootGeom.attributes.color.needsUpdate = true;
      } else {
        shootMesh.visible = false;
      }

      // ----------------------------------------------------
      // 2. GRAN COMETA: 100% cerca del sol, 0% afuera
      // ----------------------------------------------------
      if (isPlayerNearSun) {
        if (!cometActive) {
          triggerGiantComet();
        }
      } else {
        if (cometActive) {
          cometActive = false;
          cometGroup.visible = false;
        }
      }

      if (cometActive) {
        cometProgress += delta / cometDuration;
        if (cometProgress >= 1.0) {
          // Si continúa cerca del sol, reinicia inmediatamente
          if (isPlayerNearSun) {
            triggerGiantComet();
          } else {
            cometActive = false;
            cometGroup.visible = false;
          }
        } else {
          // Posición de la cabeza (zero-allocation)
          const headX = cometStart.x + (cometEnd.x - cometStart.x) * cometProgress;
          const headY = cometStart.y + (cometEnd.y - cometStart.y) * cometProgress;
          const headZ = cometStart.z + (cometEnd.z - cometStart.z) * cometProgress;

          cometHeadMesh.position.set(headX, headY, headZ);
          cometHeadMesh.rotation.z = time * 0.8;
          cometHeadMesh.rotation.x = Math.sin(time * 0.5) * 0.3;
          cometLight.position.set(headX, headY, headZ);

          const cdx = cometEnd.x - cometStart.x;
          const cdy = cometEnd.y - cometStart.y;
          const cdz = cometEnd.z - cometStart.z;
          const cTravelLen = Math.hypot(cdx, cdy, cdz) || 1.0;
          const oppDirX = -(cdx / cTravelLen);
          const oppDirY = -(cdy / cTravelLen);
          const oppDirZ = -(cdz / cTravelLen);

          const cPosArr = cometTailGeom.attributes.position.array;
          const cColArr = cometTailGeom.attributes.color.array;

          let pIdx = 0;
          let cIdx = 0;

          for (let l = 0; l < cometTailLines; l++) {
            const isDustTail = l % 2 === 0;
            const spread = (Math.random() - 0.5) * (isDustTail ? 0.42 : 0.16);
            const tailLength = isDustTail ? 70.0 : 95.0;

            let prevX = headX;
            let prevY = headY;
            let prevZ = headZ;

            for (let s = 1; s <= cometTailSegs; s++) {
              const u = s / cometTailSegs;
              const curve = isDustTail ? Math.sin(u * 1.5) * 8.0 : 0;

              const currX = headX + oppDirX * (u * tailLength) + spread * (u * 22) + curve;
              const currY = headY + oppDirY * (u * tailLength) + curve * 0.7;
              const currZ = headZ + oppDirZ * (u * tailLength) + spread * (u * 22);

              cPosArr[pIdx++] = prevX;
              cPosArr[pIdx++] = prevY;
              cPosArr[pIdx++] = prevZ;
              cPosArr[pIdx++] = currX;
              cPosArr[pIdx++] = currY;
              cPosArr[pIdx++] = currZ;

              const tailFade = (1.0 - u) * Math.sin(cometProgress * Math.PI);
              const r = isDustTail ? 1.0 * tailFade : 0.22 * tailFade;
              const g = isDustTail ? 0.85 * tailFade : 0.92 * tailFade;
              const b = isDustTail ? 0.25 * tailFade : 1.0 * tailFade;

              cColArr[cIdx++] = r;
              cColArr[cIdx++] = g;
              cColArr[cIdx++] = b;
              cColArr[cIdx++] = r * 0.8;
              cColArr[cIdx++] = g * 0.8;
              cColArr[cIdx++] = b * 0.8;

              prevX = currX;
              prevY = currY;
              prevZ = currZ;
            }
          }

          cometTailGeom.attributes.position.needsUpdate = true;
          cometTailGeom.attributes.color.needsUpdate = true;
        }
      }
    }
  };
}

