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
    background: 0xffffff, // Lienzo blanco cerrado puro
    skyFog: 0xffffff,
    terrainPrimary: 0x334155,
    terrainSecondary: 0x64748b,
    terrainGrass: 0x0284c7,
    moteCore: 0xd97706,
    celestialRing: 0xf59e0b, // Sol de lápiz amarillo cálido
    celestialCore: 0xfacc15, // Núcleo amarillo radiante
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

  // 1. Líneas longitudinales orgánicas y desordenadas de forma natural (trazo único y nítido)
  const numLongitudinalLines = 96;
  const zSteps = 80;
  const zStart = 85;
  const zEnd = -230;
  const zLength = zEnd - zStart;

  for (let i = 0; i < numLongitudinalLines; i++) {
    const normX = (i / (numLongitudinalLines - 1)) * 2 - 1; // -1 to +1

    // Desorden natural: espaciado orgánico irregular para romper la cuadrícula
    const jitterX = (Math.sin(i * 3.7) * 2.4 + Math.cos(i * 6.1) * 1.6);
    const baseX = normX * half + jitterX;

    // Frecuencia y ondulación suave del terreno con variación de trazo a mano
    const meanderFreq = 0.032 + (i % 7) * 0.004;
    const meanderAmp = 1.4 + (i % 5) * 0.7;

    // Variación orgánica de inicio y fin de trazo (líneas de boceto que no empiezan todas iguales)
    const startOffset = (Math.sin(i * 2.3) * 0.5 + 0.5) * 22;
    const endOffset = (Math.cos(i * 1.9) * 0.5 + 0.5) * 28;
    const lineZStart = zStart - startOffset;
    const lineZEnd = zEnd + endOffset;
    const lineLength = lineZEnd - lineZStart;

    let px = baseX + Math.sin(lineZStart * meanderFreq) * meanderAmp;
    let pz = lineZStart;
    let py = getTerrainHeight(px, pz);

    for (let s = 1; s <= zSteps; s++) {
      const prog = s / zSteps;
      const cz = lineZStart + prog * lineLength;

      // Pausas orgánicas del trazo de lápiz (saltos leves de boceto a mano alzada)
      if (Math.sin(s * 0.5 + i * 2.1) > 0.88) {
        px = baseX + Math.sin(cz * meanderFreq) * meanderAmp;
        py = getTerrainHeight(px, cz);
        pz = cz;
        continue;
      }

      // Quiebre angular sutil según la elevación (facetado de boceto natural)
      const rawY = getTerrainHeight(baseX + Math.sin(cz * meanderFreq) * meanderAmp, cz);
      const angleKink = Math.sin(Math.floor(rawY * 3.5) + i * 0.3) * 0.4;

      const cx = baseX + Math.sin(cz * meanderFreq) * meanderAmp + angleKink;
      const cy = rawY;

      // Trazo único, limpio y nítido (sin duplicado artificial)
      positions.push(px, py, pz, cx, cy, cz);

      // Color con gradiente hacia el Sol al fondo
      let col = colNightPrimary;
      if (cz < -165) {
        col = Math.random() > 0.3 ? colSunGlow : colHighlight;
      } else if (Math.random() > 0.82) {
        col = colHighlight;
      }

      colors.push(col.r, col.g, col.b, col.r, col.g, col.b);

      px = cx;
      py = cy;
      pz = cz;
    }
  }

  // 2. Líneas transversales orgánicas (espaciado y longitud irregular)
  const numTransverse = 46;
  for (let t = 0; t < numTransverse; t++) {
    // Espaciado dinámico irregular a lo largo de Z
    const tProg = t / numTransverse;
    const tz = zStart + (tProg + (Math.sin(t * 2.8) * 0.02)) * zLength;
    const xSteps = 65;

    // Extremos con variación para que los contornos no corten en un bloque cuadrado perfecto
    const startXOffset = (Math.sin(t * 3.1) * 0.5 + 0.5) * 18;
    const endXOffset = (Math.cos(t * 2.7) * 0.5 + 0.5) * 18;
    const lineXStart = -half + startXOffset;
    const lineXEnd = half - endXOffset;
    const lineWidth = lineXEnd - lineXStart;

    let px = lineXStart;
    let pz = tz;
    let py = getTerrainHeight(px, pz);

    for (let s = 1; s <= xSteps; s++) {
      const cx = lineXStart + (s / xSteps) * lineWidth;
      const cz = tz + Math.sin(cx * 0.05 + t * 0.8) * 1.5;
      const cy = getTerrainHeight(cx, cz);

      // Interrupciones de trazo ocasionales para aspecto espontáneo
      if (Math.sin(s * 0.6 + t * 2.4) > 0.86) {
        px = cx;
        py = cy;
        pz = cz;
        continue;
      }

      positions.push(px, py, pz, cx, cy, cz);

      const col = colDayPrimary;
      colors.push(col.r, col.g, col.b, col.r, col.g, col.b);

      px = cx;
      py = cy;
      pz = cz;
    }
  }

  // 3. Tramas diagonales sueltas y asimétricas (cross-hatching a mano alzada)
  const numDiagonalHatches = 34;
  for (let d = 0; d < numDiagonalHatches; d++) {
    const diagProg = (d / (numDiagonalHatches - 1)) * 2 - 1; // -1 to 1
    const angleTilt = ((d % 2 === 0) ? 1 : -0.7) * (70 + (d % 4) * 20);
    const startX = diagProg * half * 1.1 + (Math.sin(d * 4.1) * 15);
    const endX = startX + angleTilt;
    const startZ = zStart - (d % 3) * 14;
    const endZ = zEnd + (d % 5) * 16;
    const dSteps = 38;

    let px = startX;
    let pz = startZ;
    let py = getTerrainHeight(px, pz);

    for (let s = 1; s <= dSteps; s++) {
      const prog = s / dSteps;
      const cx = startX + (endX - startX) * prog;
      const cz = startZ + (endZ - startZ) * prog;
      const cy = getTerrainHeight(cx, cz);

      if (Math.abs(cx) <= half * 0.95 && cz <= zStart && cz >= zEnd && Math.abs(px) <= half * 0.95) {
        positions.push(px, py, pz, cx, cy, cz);
        colors.push(colNightPrimary.r * 0.68, colNightPrimary.g * 0.68, colNightPrimary.b * 0.68,
                    colNightPrimary.r * 0.68, colNightPrimary.g * 0.68, colNightPrimary.b * 0.68);
      }
      px = cx;
      py = cy;
      pz = cz;
    }
  }

  // 4. Anillos topográficos densos
  for (let r = 10; r < half * 0.85; r += 12) {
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

  const baseColNight = new THREE.Color(0xa5c8ec);
  const glowColNight = new THREE.Color(0xffffff);
  const ringColNight = new THREE.Color(0x78a0cc);

  // Líneas del sol de día amarillas de lápiz puro
  const baseColDay = new THREE.Color(0xf59e0b); // Ámbar dorado cálido
  const glowColDay = new THREE.Color(0xfacc15); // Amarillo canario brillante
  const ringColDay = new THREE.Color(0xd97706); // Ocre solar

  const nightColors = [];
  const dayColors = [];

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

      const colN = rIdx % 3 === 0 ? glowColNight : (rIdx % 2 === 0 ? baseColNight : ringColNight);
      const colD = rIdx % 3 === 0 ? glowColDay : (rIdx % 2 === 0 ? baseColDay : ringColDay);
      nightColors.push(colN.r, colN.g, colN.b, colN.r, colN.g, colN.b);
      dayColors.push(colD.r, colD.g, colD.b, colD.r, colD.g, colD.b);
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

        nightColors.push(baseColNight.r, baseColNight.g, baseColNight.b, baseColNight.r, baseColNight.g, baseColNight.b);
        dayColors.push(baseColDay.r, baseColDay.g, baseColDay.b, baseColDay.r, baseColDay.g, baseColDay.b);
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

    nightColors.push(glowColNight.r, glowColNight.g, glowColNight.b, glowColNight.r, glowColNight.g, glowColNight.b);
    dayColors.push(glowColDay.r, glowColDay.g, glowColDay.b, glowColDay.r, glowColDay.g, glowColDay.b);
  }

  // Radiating geometric rays and arcs
  for (let ray = 0; ray < 24; ray++) {
    const ang = (ray / 24) * Math.PI * 2;
    const len = 34 + Math.sin(ray * 2) * 8;

    positions.push(
      Math.cos(ang) * 12, Math.sin(ang) * 12, 0,
      Math.cos(ang) * len, Math.sin(ang) * len, 0
    );

    nightColors.push(glowColNight.r, glowColNight.g, glowColNight.b, ringColNight.r * 0.5, ringColNight.r * 0.5, ringColNight.r * 0.5);
    dayColors.push(glowColDay.r, glowColDay.g, glowColDay.b, ringColDay.r * 0.7, ringColDay.r * 0.7, ringColDay.r * 0.7);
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
        nightColors.push(glowColNight.r, glowColNight.g, glowColNight.b, glowColNight.r, glowColNight.g, glowColNight.b);
        dayColors.push(glowColDay.r, glowColDay.g, glowColDay.b, glowColDay.r, glowColDay.g, glowColDay.b);
      }

      positions.push(
        beadCenterX - 0.3, beadCenterY, 0, beadCenterX + 0.3, beadCenterY, 0,
        beadCenterX, beadCenterY - 0.3, 0, beadCenterX, beadCenterY + 0.3, 0
      );
      nightColors.push(
        glowColNight.r, glowColNight.g, glowColNight.b, glowColNight.r, glowColNight.g, glowColNight.b,
        glowColNight.r, glowColNight.g, glowColNight.b, glowColNight.r, glowColNight.g, glowColNight.b
      );
      dayColors.push(
        glowColDay.r, glowColDay.g, glowColDay.b, glowColDay.r, glowColDay.g, glowColDay.b,
        glowColDay.r, glowColDay.g, glowColDay.b, glowColDay.r, glowColDay.g, glowColDay.b
      );
    }
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  // Inicialmente en modo noche
  const activeColors = new Float32Array(nightColors);
  geometry.setAttribute('color', new THREE.BufferAttribute(activeColors, 3));

  // CRITICAL: fog: false asegura que el sol se vea radiante y limpio desde cualquier punto sin ser velado
  const material = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    fog: false,
  });

  const mesh = new THREE.LineSegments(geometry, material);
  group.add(mesh);

  // Posicionado en el horizonte a Z = -200 y tocando el plano del suelo directamente
  const groundY = getTerrainHeight(0, -200);
  group.position.set(0, groundY + 62, -200);
  group.scale.set(2.0, 2.0, 2.0);

  const f32Day = new Float32Array(dayColors);
  const f32Night = new Float32Array(nightColors);
  let lastNightFactor = -1;

  group.update = function(delta, nightFactor = 1.0) {
    // Rotación continua diurna y nocturna: suave de día (0.016 rad/s) y ceremonial de noche (0.030 rad/s)
    const rotSpeed = THREE.MathUtils.lerp(0.016, 0.030, nightFactor);
    group.rotation.z += rotSpeed * delta;

    if (Math.abs(nightFactor - lastNightFactor) > 0.01) {
      lastNightFactor = nightFactor;
      const cA = geometry.attributes.color.array;
      for (let k = 0; k < cA.length; k += 3) {
        cA[k]     = THREE.MathUtils.lerp(f32Day[k],     f32Night[k],     nightFactor);
        cA[k + 1] = THREE.MathUtils.lerp(f32Day[k + 1], f32Night[k + 1], nightFactor);
        cA[k + 2] = THREE.MathUtils.lerp(f32Day[k + 2], f32Night[k + 2], nightFactor);
      }
      geometry.attributes.color.needsUpdate = true;
    }
  };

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
  const numStrands = 52;
  const trunkSteps = 20;

  // Ramas maestras que emergen del cáliz hacia la copa
  const branchEndpoints = [];

  for (let s = 0; s < numStrands; s++) {
    // Desorden natural de hebras: ángulo irregular no simétrico
    const angleJitter = (Math.sin(s * 7.3) * 0.5 + Math.cos(s * 13.1) * 0.5) * (Math.PI / numStrands) * 1.3;
    const angle = (s / numStrands) * Math.PI * 2 + angleJitter;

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

    // A) Raíz en el suelo: longitudes variables (cortas, medianas y largas) y desorden orgánico
    const lenSeed = (Math.sin(s * 5.7 + position.x * 0.3) * 0.5 + 0.5);
    let rootSpread;
    if (lenSeed < 0.28) {
      rootSpread = 7.0 + lenSeed * 25.0; // 7m a 14m
    } else if (lenSeed < 0.65) {
      rootSpread = 16.0 + (lenSeed - 0.28) * 38.0; // 16m a 30m
    } else {
      rootSpread = 32.0 + (lenSeed - 0.65) * 58.0; // 32m a 52m
    }

    const rootSteps = 16;
    let rxPrev = Math.cos(angle) * (trunkRadius * 2.6 + rootSpread);
    let rzPrev = Math.sin(angle) * (trunkRadius * 2.6 + rootSpread);
    let ryPrev = getTerrainHeight(position.x + rxPrev, position.z + rzPrev) - position.y + 0.04;

    for (let r = rootSteps - 1; r >= 0; r--) {
      const u = r / rootSteps;
      const dist = trunkRadius * 2.6 + u * rootSpread;

      // Quiebre orgánico sutil para apariencia natural de raíz
      const kink = Math.sin(u * 4.8 + s * 1.6) * 0.09 * (1.0 - u);
      const rxCurr = Math.cos(angle + kink) * dist;
      const rzCurr = Math.sin(angle + kink) * dist;
      const ryCurr = getTerrainHeight(position.x + rxCurr, position.z + rzCurr) - position.y + 0.04;

      // Trazo único, limpio y nítido (sin doble línea artificial)
      trunkPositions.push(rxPrev, ryPrev, rzPrev, rxCurr, ryCurr, rzCurr);
      trunkColors.push(strandCol.r, strandCol.g, strandCol.b, strandCol.r, strandCol.g, strandCol.b);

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
      trunkColors.push(strandCol.r, strandCol.g, strandCol.b, strandCol.r, strandCol.g, strandCol.b);

      px = cx;
      py = cy;
      pz = cz;
    }

    // C) Ramas maestras superiores hacia las nubes de hojas
    if (s % 2 === 0) {
      const bAng = angle + (Math.random() - 0.5) * 0.4;
      const bSpread = crownRadius * (0.55 + Math.random() * 0.35);
      const bHeight = height * (0.75 + Math.random() * 0.16);
      const bx = Math.cos(bAng) * bSpread;
      const by = bHeight;
      const bz = Math.sin(bAng) * bSpread;

      trunkPositions.push(px, py, pz, bx, by, bz);
      trunkColors.push(strandCol.r, strandCol.g, strandCol.b, strandCol.r, strandCol.g, strandCol.b);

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

  // Generar trazos locos más tupidos (520 bucles gestuales orgánicos)
  const numScribbles = 520;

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

      // Trazo principal nítido
      canopyPositions.push(ppx, ppy, ppz, cpx, cpy, cpz);

      // Variación sutil de luminosidad entre trazos
      const colVar = isRestored ? strokeCol.clone().offsetHSL(0, 0, (Math.random() - 0.5) * 0.06) : strokeCol;
      canopyColors.push(colVar.r, colVar.g, colVar.b, colVar.r, colVar.g, colVar.b);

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
  const numStrands = 52;
  const trunkSteps = 20;
  const branchEndpoints = [];

  for (let s = 0; s < numStrands; s++) {
    // Desorden natural de hebras: ángulo irregular no simétrico
    const angleJitter = (Math.sin(s * 7.3) * 0.5 + Math.cos(s * 13.1) * 0.5) * (Math.PI / numStrands) * 1.3;
    const angle = (s / numStrands) * Math.PI * 2 + angleJitter;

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

    // A) Raíz en el suelo: longitudes variables (cortas, medianas y largas) y desorden orgánico
    const lenSeed = (Math.sin(s * 5.7 + position.x * 0.3) * 0.5 + 0.5);
    let rootSpread;
    if (lenSeed < 0.28) {
      rootSpread = 7.0 + lenSeed * 25.0; // 7m a 14m
    } else if (lenSeed < 0.65) {
      rootSpread = 16.0 + (lenSeed - 0.28) * 38.0; // 16m a 30m
    } else {
      rootSpread = 32.0 + (lenSeed - 0.65) * 58.0; // 32m a 52m
    }

    const rootSteps = 16;
    let rxPrev = Math.cos(angle) * (trunkRadius * 2.6 + rootSpread);
    let rzPrev = Math.sin(angle) * (trunkRadius * 2.6 + rootSpread);
    let ryPrev = getTerrainHeight(position.x + rxPrev, position.z + rzPrev) - position.y + 0.04;

    for (let r = rootSteps - 1; r >= 0; r--) {
      const u = r / rootSteps;
      const dist = trunkRadius * 2.6 + u * rootSpread;

      // Quiebre orgánico sutil para apariencia natural de raíz
      const kink = Math.sin(u * 4.8 + s * 1.6) * 0.09 * (1.0 - u);
      const rxCurr = Math.cos(angle + kink) * dist;
      const rzCurr = Math.sin(angle + kink) * dist;
      const ryCurr = getTerrainHeight(position.x + rxCurr, position.z + rzCurr) - position.y + 0.04;

      // Trazo único, limpio y nítido (sin doble línea)
      outPositions.push(
        rxPrev + ox, ryPrev + oy, rzPrev + oz,
        rxCurr + ox, ryCurr + oy, rzCurr + oz
      );
      outColors.push(strandCol.r, strandCol.g, strandCol.b, strandCol.r, strandCol.g, strandCol.b);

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
      outColors.push(strandCol.r, strandCol.g, strandCol.b, strandCol.r, strandCol.g, strandCol.b);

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
      outColors.push(strandCol.r, strandCol.g, strandCol.b, strandCol.r, strandCol.g, strandCol.b);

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

  // Generar trazos locos más tupidos (520 bucles gestuales orgánicos)
  const numScribbles = 520;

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

      const colVar = isRestored ? strokeCol.clone().offsetHSL(0, 0, (Math.random() - 0.5) * 0.06) : strokeCol;
      outColors.push(colVar.r, colVar.g, colVar.b, colVar.r, colVar.g, colVar.b);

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
// ====================================================
// CONFIGURACIÓN DE LA LLUVIA DE ESTRELLAS (Fácil de modificar para pruebas)
// ====================================================
export const STAR_SHOWER_CONFIG = {
  durationSeconds: 120.0,      // 2 minutos continuos de lluvia de estrellas
  maxStars: 110,               // 110 estrellas para densidad continua y viva sin vacíos
  minEntryDelay: 1.0,          // Mínimo de espera al llegar al cerro
  maxEntryDelay: 7.0,          // Máximo de espera (random 1 a 7s)
  cooldownSeconds: 22.0,       // Intervalo de calma cósmica antes de repetir si el jugador permanece arriba
  remoteTriggerChance: 1.0,    // 100% en pruebas para mirador remoto
  remoteSpot: { x: 38, z: 22, radius: 25 }, // Mirador panorámico lejano
};

export function createShootingStarAndComet(callbacks = {}) {
  const group = new THREE.Group();

  // ====================================================
  // A. LLUVIA DE ESTRELLAS EN EL MIRADOR (CLARO ELEVADO)
  // Trazos a lápiz con forma de asterisco/esfera luminosa,
  // avance direccional en cada rebote, flujo continuo ininterrumpido (110 estrellas)
  // y persistencia en el mundo para verse desde lejos tras salir del cerro.
  // ====================================================
  const maxStars = STAR_SHOWER_CONFIG.maxStars;
  let showerState = 'idle'; // 'idle' | 'waiting_to_start' | 'active'
  let anticipationTimer = 0;
  let showerElapsed = 0;
  let remoteCooldown = 0;
  let hillCooldown = 0;
  let lastBounceAudioTime = 0;

  // Segmentos locales del asterisco a lápiz (cruz principal + 2 diagonales + eje de profundidad 3D)
  const ASTERISK_SEGS = [
    [0, -1.0, 0,  0, 1.0, 0],
    [-1.0, 0, 0,  1.0, 0, 0],
    [-0.71, -0.71, 0,  0.71, 0.71, 0],
    [-0.71, 0.71, 0,  0.71, -0.71, 0],
    [0, 0, -0.55,  0, 0, 0.55],
  ];

  const asteriskSegCount = ASTERISK_SEGS.length; // 5
  const trailSegCount = 3;                       // 3 segmentos de estela
  const segsPerStar = asteriskSegCount + trailSegCount; // 8 segmentos = 16 vértices por estrella
  const totalVertices = maxStars * segsPerStar * 2;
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

  // Helper de textura suave circular para chispas de fuego y polvo estelar
  function createSparkTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.25, 'rgba(255, 235, 180, 0.95)');
    grad.addColorStop(0.55, 'rgba(255, 140, 40, 0.45)');
    grad.addColorStop(0.85, 'rgba(255, 60, 20, 0.1)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 32);
    return new THREE.CanvasTexture(canvas);
  }

  const sparkTexture = createSparkTexture();

  // Partículas de Ascuas de Estrellas Caídas ("fueguitos / chispas de fogata")
  const MAX_EMBER_PARTS = 420;
  const emberPosArr = new Float32Array(MAX_EMBER_PARTS * 3);
  const emberColArr = new Float32Array(MAX_EMBER_PARTS * 3);
  const emberGeom = new THREE.BufferGeometry();
  emberGeom.setAttribute('position', new THREE.BufferAttribute(emberPosArr, 3));
  emberGeom.setAttribute('color', new THREE.BufferAttribute(emberColArr, 3));

  const emberMat = new THREE.PointsMaterial({
    size: 0.72,
    map: sparkTexture,
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const emberPoints = new THREE.Points(emberGeom, emberMat);
  group.add(emberPoints);

  const emberParticles = [];
  for (let i = 0; i < MAX_EMBER_PARTS; i++) {
    emberParticles.push({
      active: false,
      x: 0, y: 0, z: 0,
      vx: 0, vy: 0, vz: 0,
      life: 0,
      maxLife: 1.0,
    });
  }

  function spawnEmber(x, y, z, parentVx = 0, parentVz = 0) {
    for (let i = 0; i < MAX_EMBER_PARTS; i++) {
      const p = emberParticles[i];
      if (!p.active) {
        p.active = true;
        p.x = x + (Math.random() - 0.5) * 0.28;
        p.y = y + 0.08 + Math.random() * 0.14;
        p.z = z + (Math.random() - 0.5) * 0.28;
        p.vx = (Math.random() - 0.5) * 0.45 + parentVx * 0.2;
        p.vy = 0.9 + Math.random() * 1.5; // Flota hacia arriba como aire caliente de fogata
        p.vz = (Math.random() - 0.5) * 0.45 + parentVz * 0.2;
        p.life = 0;
        p.maxLife = 0.75 + Math.random() * 0.95;
        break;
      }
    }
  }

  // Partículas de Polvo Cósmico del Gran Cometa
  const MAX_COMET_PARTS = 260;
  const cometPosArr = new Float32Array(MAX_COMET_PARTS * 3);
  const cometColArr = new Float32Array(MAX_COMET_PARTS * 3);
  const cometDustGeom = new THREE.BufferGeometry();
  cometDustGeom.setAttribute('position', new THREE.BufferAttribute(cometPosArr, 3));
  cometDustGeom.setAttribute('color', new THREE.BufferAttribute(cometColArr, 3));

  const cometDustMat = new THREE.PointsMaterial({
    size: 4.8, // Gran tamaño en la alta estratósfera a 170m
    map: sparkTexture,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const cometDustPoints = new THREE.Points(cometDustGeom, cometDustMat);
  group.add(cometDustPoints);

  const cometDustParticles = [];
  for (let i = 0; i < MAX_COMET_PARTS; i++) {
    cometDustParticles.push({
      active: false,
      x: 0, y: 0, z: 0,
      vx: 0, vy: 0, vz: 0,
      life: 0,
      maxLife: 2.2,
      r: 1, g: 1, b: 1,
    });
  }

  function spawnCometDust(x, y, z, oppVx, oppVy, oppVz) {
    for (let i = 0; i < MAX_COMET_PARTS; i++) {
      const p = cometDustParticles[i];
      if (!p.active) {
        p.active = true;
        p.x = x + (Math.random() - 0.5) * 4.5;
        p.y = y + (Math.random() - 0.5) * 4.5;
        p.z = z + (Math.random() - 0.5) * 4.5;
        p.vx = oppVx * (3.5 + Math.random() * 8.0) + (Math.random() - 0.5) * 2.5;
        p.vy = oppVy * (3.5 + Math.random() * 8.0) + (Math.random() - 0.5) * 2.5;
        p.vz = oppVz * (3.5 + Math.random() * 8.0) + (Math.random() - 0.5) * 2.5;
        p.life = 0;
        p.maxLife = 1.8 + Math.random() * 1.8;

        const choice = Math.random();
        if (choice < 0.42) {
          p.r = 1.0; p.g = 1.0; p.b = 1.0; // Blanco diamante
        } else if (choice < 0.76) {
          p.r = 0.45; p.g = 0.85; p.b = 1.0; // Cian astral
        } else {
          p.r = 1.0; p.g = 0.88; p.b = 0.35; // Oro estelar
        }
        break;
      }
    }
  }

  const stars = [];
  for (let s = 0; s < maxStars; s++) {
    stars.push({
      active: false,
      x: 0, y: 0, z: 0,
      vx: 0, vy: 0, vz: 0,
      rotX: 0, rotY: 0, rotZ: 0,
      scale: 0.35,
      baseScale: 0.42,
      bounces: 0,
      maxBounces: 4,
      elasticity: 0.80,
      travelHeading: 0,
      forwardSpeed: 3.5,
      hasTouchedGround: false,
      fadeTimer: 0,
      fadeDuration: 3.5,
      delay: 0,
      baseColor: new THREE.Color(0xffffff),
    });
  }

  function spawnStar(star) {
    star.active = true;
    star.bounces = 0;
    star.hasTouchedGround = false;
    star.fadeTimer = 0;
    star.fadeDuration = 2.6 + Math.random() * 3.4; // Ritmo aleatorio de extinción (2.6s a 6.0s)
    star.baseScale = 0.32 + Math.random() * 0.14;
    star.scale = star.baseScale * 0.22;

    // Física de esfera y avance direccional suave
    star.maxBounces = 3 + Math.floor(Math.random() * 3); // 3 a 5 rebotes
    star.elasticity = 0.74 + Math.random() * 0.14;       // 0.74 a 0.88
    star.travelHeading = Math.random() * Math.PI * 2;   // Dirección en la que avanza botando
    star.forwardSpeed = 2.2 + Math.random() * 1.6;      // Impulso moderado para permanecer en el cerro

    // Enfoque celestial concentrado directamente sobre el mirador (radio 18m)
    // Evita que caigan alejadas del cerro y permite contemplarlas claramente desde lejos
    const spawnRadius = 18.0;
    const ang = Math.random() * Math.PI * 2;
    const dist = Math.sqrt(Math.random()) * spawnRadius;
    star.x = CLEARING_LOCATION.x + Math.cos(ang) * dist;
    star.z = CLEARING_LOCATION.z + Math.sin(ang) * dist;
    star.y = 150 + Math.random() * 35;

    // Descenso majestuoso enfocado (deriva horizontal mínima para no salir del cerro)
    star.vx = (Math.random() - 0.5) * 0.35;
    star.vz = (Math.random() - 0.5) * 0.35;
    star.vy = -(2.8 + Math.random() * 1.8);

    star.rotX = Math.random() * Math.PI * 2;
    star.rotY = Math.random() * Math.PI * 2;
    star.rotZ = Math.random() * Math.PI * 2;

    const r = Math.random();
    if (r < 0.45) star.baseColor.set(0xffffff);      // Blanco luz
    else if (r < 0.78) star.baseColor.set(0x7dd3fc); // Celeste cristalino
    else star.baseColor.set(0xfef08a);               // Oro polvo tenue
  }

  // ====================================================
  // B. GRAN COMETA CEREMONIAL (Alta Bóveda Celeste)
  // ====================================================
  const cometGroup = new THREE.Group();
  group.add(cometGroup);
  cometGroup.visible = false;

  // 1. Cabeza: Gran estrella monumental con 16 rayos y 4 anillos concéntricos
  const cometHeadGeom = new THREE.BufferGeometry();
  const headPositions = [];
  const headColors = [];
  const headRays = [
    // Rayos principales en cruz (longitud 12.0)
    [0, -12.0, 0, 0, 12.0, 0],
    [-12.0, 0, 0, 12.0, 0, 0],
    [0, 0, -12.0, 0, 0, 12.0],
    // Rayos diagonales principales (longitud 9.0)
    [-7.0, -7.0, 0, 7.0, 7.0, 0],
    [-7.0, 7.0, 0, 7.0, -7.0, 0],
    [0, -7.0, -7.0, 0, 7.0, 7.0],
    // Rayos estelares secundarios (longitud 6.5)
    [-3.0, -6.5, 0, 3.0, 6.5, 0],
    [-6.5, -3.0, 0, 6.5, 3.0, 0],
    [0, -3.0, -6.5, 0, 3.0, 6.5],
  ];
  headRays.forEach(([x1, y1, z1, x2, y2, z2]) => {
    headPositions.push(x1, y1, z1, x2, y2, z2);
    headColors.push(1, 0.96, 0.75, 1, 0.96, 0.75);
  });

  // 4 Anillos concéntricos radiantes
  [1.6, 3.4, 5.8, 8.5].forEach((rad, rIdx) => {
    const pts = 28;
    for (let i = 0; i < pts; i++) {
      const a1 = (i / pts) * Math.PI * 2;
      const a2 = ((i + 1) / pts) * Math.PI * 2;
      headPositions.push(
        Math.cos(a1) * rad, Math.sin(a1) * rad, 0,
        Math.cos(a2) * rad, Math.sin(a2) * rad, 0
      );
      const col = rIdx === 0 ? [1, 1, 1] : (rIdx === 1 ? [1, 0.9, 0.4] : (rIdx === 2 ? [0.4, 0.85, 1] : [1, 0.75, 0.2]));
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

  // Luz estelar radiante
  const cometLight = new THREE.PointLight(0xfff8d0, 4.8, 65.0);
  cometGroup.add(cometLight);

  // 2. Gran Cola del Cometa (96 filamentos y 150 unidades de largo)
  const cometTailGeom = new THREE.BufferGeometry();
  const cometTailLines = 96;
  const cometTailSegs = 16;
  const cometPositions = new Float32Array(cometTailLines * cometTailSegs * 2 * 3);
  const cometColors = new Float32Array(cometTailLines * cometTailSegs * 2 * 3);

  cometTailGeom.setAttribute('position', new THREE.BufferAttribute(cometPositions, 3));
  cometTailGeom.setAttribute('color', new THREE.BufferAttribute(cometColors, 3));

  const cometTailMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.96,
    depthWrite: false,
    fog: false,
  });
  const cometTailMesh = new THREE.LineSegments(cometTailGeom, cometTailMat);
  cometGroup.add(cometTailMesh);

  let cometActive = false;
  let cometWaitTimer = 0;
  let cometPending = false;
  let cometProgress = 0;
  let cometDuration = 42.0; // Atraviesa el cielo completo en 42 segundos
  // Atraviesa en la alta bóveda celeste (Y ~ 160 a 180) de horizonte a horizonte
  let cometStart = new THREE.Vector3(-340, 175, 75);
  let cometEnd = new THREE.Vector3(340, 160, 95);

  function triggerGiantComet() {
    cometActive = true;
    cometProgress = 0;
    cometDuration = 40.0 + Math.random() * 8.0;

    const fromLeft = Math.random() > 0.5;
    const startX = fromLeft ? -340 : 340;
    const endX = -startX;
    // Cruza la alta cúpula sin descender al terreno
    cometStart.set(startX, 168 + Math.random() * 12, 75 + Math.random() * 20);
    cometEnd.set(endX, 158 + Math.random() * 12, 90 + Math.random() * 20);

    cometGroup.visible = true;
    callbacks.onComet?.();
  }

  return {
    group,
    update(delta, time, nightFactor = 1.0, isPlayerInClearing = false, isPlayerNearSun = false, playerPos = null) {
      // ----------------------------------------------------
      // 1. LLUVIA DE ESTRELLAS: FENÓMENO PERSISTENTE DEL MUNDO (SOLO DE NOCHE)
      // ----------------------------------------------------
      const isNight = (nightFactor > 0.45);

      if (remoteCooldown > 0) {
        remoteCooldown -= delta;
      }
      if (hillCooldown > 0) {
        hillCooldown -= delta;
      }
      if (!isPlayerInClearing) {
        hillCooldown = 0; // Disponible de inmediato si el jugador baja y vuelve a subir
      }

      // Comprobar punto de observación remoto
      const inRemoteSpot = (playerPos &&
        Math.hypot(playerPos.x - STAR_SHOWER_CONFIG.remoteSpot.x, playerPos.z - STAR_SHOWER_CONFIG.remoteSpot.z) < STAR_SHOWER_CONFIG.remoteSpot.radius);

      if (isNight) {
        if (showerState === 'idle') {
          if (isPlayerInClearing && hillCooldown <= 0) {
            // Llegada al cerro: tiempo de espera aleatorio de 1 a 7 segundos
            showerState = 'waiting_to_start';
            anticipationTimer = STAR_SHOWER_CONFIG.minEntryDelay + Math.random() * (STAR_SHOWER_CONFIG.maxEntryDelay - STAR_SHOWER_CONFIG.minEntryDelay);
            callbacks.onAnticipation?.();
          } else if (inRemoteSpot && remoteCooldown <= 0) {
            // Mirador lejano: probabilidad de gatillar la lluvia a lo lejos (100% en pruebas)
            if (Math.random() <= STAR_SHOWER_CONFIG.remoteTriggerChance) {
              showerState = 'waiting_to_start';
              anticipationTimer = 1.5 + Math.random() * 3.0;
              remoteCooldown = 180.0;
              callbacks.onAnticipation?.();
            }
          }
        }
      } else {
        // En el día la lluvia no se produce
        if (showerState !== 'idle') {
          showerState = 'idle';
          anticipationTimer = 0;
          showerElapsed = 0;
          shootMesh.visible = false;
          for (let sIdx = 0; sIdx < maxStars; sIdx++) {
            stars[sIdx].active = false;
          }
        }
      }

      if (showerState === 'waiting_to_start') {
        anticipationTimer -= delta;
        if (anticipationTimer <= 0) {
          showerState = 'active';
          showerElapsed = 0;
          shootMesh.visible = true;
          callbacks.onStart?.();

          // Sembrar las 110 estrellas a lo largo de toda la columna de aire para lluvia continua desde segundo 0
          for (let sIdx = 0; sIdx < maxStars; sIdx++) {
            const s = stars[sIdx];
            spawnStar(s);
            const gY = getTerrainHeight(s.x, s.z);
            s.y = gY + 10 + Math.random() * 165;
            s.delay = 0;
          }
        }
      }

      if (showerState === 'active') {
        showerElapsed += delta;
        shootMesh.visible = true;
      }

      const canSpawnNew = (showerState === 'active') && (showerElapsed < STAR_SHOWER_CONFIG.durationSeconds);
      let anyStarActive = false;
      const posArr = shootGeom.attributes.position.array;
      const colArr = shootGeom.attributes.color.array;

      if (showerState === 'active') {
        for (let sIdx = 0; sIdx < maxStars; sIdx++) {
          const m = stars[sIdx];
          const baseOffset = sIdx * segsPerStar * 6;

          if (!m.active) {
            if (canSpawnNew) {
              if (m.delay > 0) {
                m.delay -= delta;
              } else {
                spawnStar(m);
              }
            }
          }

          if (m.active) {
            const groundY = getTerrainHeight(m.x, m.z);
            const altitude = Math.max(0, m.y - groundY);

            if (m.hasTouchedGround) {
              m.fadeTimer += delta;
            }
            const fadeProg = m.hasTouchedGround
              ? THREE.MathUtils.clamp(m.fadeTimer / m.fadeDuration, 0, 1)
              : 0;

            if (fadeProg >= 1.0) {
              m.active = false;
              m.delay = Math.random() * 0.25; // Reaparición inmediata asíncrona
              for (let k = 0; k < segsPerStar * 6; k++) {
                posArr[baseOffset + k] = 0;
                colArr[baseOffset + k] = 0;
              }
              continue;
            }

            // Gravedad
            m.vy += -5.2 * delta;
            if (m.vy < -8.0) m.vy = -8.0;

            m.x += m.vx * delta;
            m.y += m.vy * delta;
            m.z += m.vz * delta;

            if (!m.hasTouchedGround) {
              const distFactor = THREE.MathUtils.clamp(1.0 - (altitude / 125.0), 0.22, 1.0);
              m.scale = m.baseScale * distFactor;
            } else {
              m.scale = Math.max(0.04, m.baseScale * (1.0 - fadeProg * 0.65));
            }

            // Normal del terreno
            const eps = 0.45;
            const hL = getTerrainHeight(m.x - eps, m.z);
            const hR = getTerrainHeight(m.x + eps, m.z);
            const hD = getTerrainHeight(m.x, m.z - eps);
            const hU = getTerrainHeight(m.x, m.z + eps);
            const nx = (hL - hR) / (2 * eps);
            const nz = (hD - hU) / (2 * eps);
            const invLen = 1.0 / Math.sqrt(nx * nx + 1.0 + nz * nz);
            const normX = nx * invLen;
            const normY = 1.0 * invLen;
            const normZ = nz * invLen;

            const contactY = groundY + m.scale * 0.4;
            if (m.y <= contactY) {
              m.y = contactY;

              if (!m.hasTouchedGround) {
                m.hasTouchedGround = true;
                m.fadeTimer = 0;
              }

              m.bounces++;
              if (m.bounces === 1 && (time - lastBounceAudioTime > 0.16)) {
                lastBounceAudioTime = time;
                callbacks.onStarLand?.();
              }

              // Vector de avance horizontal fijo de la estrella
              const fwdX = Math.cos(m.travelHeading);
              const fwdZ = Math.sin(m.travelHeading);

              const vDotN = m.vx * normX + m.vy * normY + m.vz * normZ;

              if (vDotN < 0 && m.bounces <= m.maxBounces) {
                const e = m.elasticity * Math.pow(0.80, m.bounces - 1);

                // Salto vertical elevado
                const minVy = Math.max(1.2, 4.4 * Math.pow(0.74, m.bounces - 1));
                m.vy = Math.min(5.4, Math.max(minVy, -vDotN * normY * e));

                // Impulso de avance hacia adelante moderado (permanece sobre el cerro)
                const bFwdSpd = (m.forwardSpeed * 0.55) * Math.pow(0.86, m.bounces - 1);
                m.vx = fwdX * bFwdSpd + normX * 0.6;
                m.vz = fwdZ * bFwdSpd + normZ * 0.6;
              } else {
                // Rodadura mientras se extingue: avanza suavemente deslizándose
                m.vy = 0;
                const rollFriction = Math.pow(0.18, delta);
                m.vx = m.vx * rollFriction + fwdX * (m.forwardSpeed * 0.20) * delta + normX * 0.8 * delta;
                m.vz = m.vz * rollFriction + fwdZ * (m.forwardSpeed * 0.20) * delta + normZ * 0.8 * delta;
              }

              // Emisión de ascuas y chispas de fogata viva ("fueguitos pequeños") mientras rebota y rueda
              if (m.hasTouchedGround && fadeProg < 0.90) {
                if (Math.random() < 0.45) {
                  spawnEmber(m.x, m.y, m.z, m.vx, m.vz);
                }
              }
            }

            // Rotación esférica de rodadura
            m.rotX += m.vz * 4.5 * delta;
            m.rotZ -= m.vx * 4.5 * delta;
            m.rotY += 0.8 * delta;

            anyStarActive = true;

            // Color y desvanecimiento
            let cr = 1.0, cg = 1.0, cb = 1.0;
            if (!m.hasTouchedGround) {
              cr = m.baseColor.r;
              cg = m.baseColor.g;
              cb = m.baseColor.b;
            } else {
              const sparkFlicker = 1.0 + Math.sin(time * 30 + m.x * 5.0) * 0.15;
              if (fadeProg < 0.28) {
                const u = fadeProg / 0.28;
                cr = 1.0 * sparkFlicker;
                cg = THREE.MathUtils.lerp(0.92, 0.65, u) * sparkFlicker;
                cb = THREE.MathUtils.lerp(0.55, 0.18, u) * sparkFlicker;
              } else if (fadeProg < 0.68) {
                const u = (fadeProg - 0.28) / 0.40;
                cr = THREE.MathUtils.lerp(1.0, 0.68, u) * sparkFlicker;
                cg = THREE.MathUtils.lerp(0.65, 0.16, u) * sparkFlicker;
                cb = THREE.MathUtils.lerp(0.18, 0.02, u);
              } else {
                const u = (fadeProg - 0.68) / 0.32;
                const alphaFade = Math.max(0, 1.0 - u);
                cr = 0.68 * alphaFade;
                cg = 0.16 * alphaFade;
                cb = 0.02 * alphaFade;
              }
            }

            // Dibujar 5 segmentos asterisco rotado en 3D
            const cosX = Math.cos(m.rotX), sinX = Math.sin(m.rotX);
            const cosY = Math.cos(m.rotY), sinY = Math.sin(m.rotY);
            const cosZ = Math.cos(m.rotZ), sinZ = Math.sin(m.rotZ);
            const sc = m.scale;
            const cx = m.x, cy = m.y, cz = m.z;

            for (let s = 0; s < asteriskSegCount; s++) {
              const seg = ASTERISK_SEGS[s];
              const idx = baseOffset + s * 6;

              const lx1 = seg[0], ly1 = seg[1], lz1 = seg[2];
              const y1_a = ly1 * cosX - lz1 * sinX;
              const z1_a = ly1 * sinX + lz1 * cosX;
              const x2_a = lx1 * cosY + z1_a * sinY;
              const z2_a = -lx1 * sinY + z1_a * cosY;
              posArr[idx]     = cx + (x2_a * cosZ - y1_a * sinZ) * sc;
              posArr[idx + 1] = cy + (x2_a * sinZ + y1_a * cosZ) * sc;
              posArr[idx + 2] = cz + z2_a * sc;

              const lx2 = seg[3], ly2 = seg[4], lz2 = seg[5];
              const y1_b = ly2 * cosX - lz2 * sinX;
              const z1_b = ly2 * sinX + lz2 * cosX;
              const x2_b = lx2 * cosY + z1_b * sinY;
              const z2_b = -lx2 * sinY + z1_b * cosY;
              posArr[idx + 3] = cx + (x2_b * cosZ - y1_b * sinZ) * sc;
              posArr[idx + 4] = cy + (x2_b * sinZ + y1_b * cosZ) * sc;
              posArr[idx + 5] = cz + z2_b * sc;

              colArr[idx]     = cr;
              colArr[idx + 1] = cg;
              colArr[idx + 2] = cb;
              colArr[idx + 3] = cr * 0.95;
              colArr[idx + 4] = cg * 0.95;
              colArr[idx + 5] = cb * 0.95;
            }

            // Estela (pierde la cola poco antes de tocar suelo o al tocarlo)
            const speed = Math.hypot(m.vx, m.vy, m.vz);
            const hasTrail = (!m.hasTouchedGround && altitude > 2.8 && speed > 0.8);
            const invSpd = hasTrail ? (1.0 / speed) : 0;
            const tDirX = m.vx * invSpd, tDirY = m.vy * invSpd, tDirZ = m.vz * invSpd;
            const trailLen = hasTrail ? Math.min(4.8, speed * 0.55) : 0;

            for (let t = 0; t < trailSegCount; t++) {
              const idx = baseOffset + (asteriskSegCount + t) * 6;
              if (hasTrail) {
                const fracA = t / trailSegCount;
                const fracB = (t + 1) / trailSegCount;
                const lenA = fracA * trailLen;
                const lenB = fracB * trailLen;

                posArr[idx]     = cx - tDirX * lenA;
                posArr[idx + 1] = cy - tDirY * lenA;
                posArr[idx + 2] = cz - tDirZ * lenA;
                posArr[idx + 3] = cx - tDirX * lenB;
                posArr[idx + 4] = cy - tDirY * lenB;
                posArr[idx + 5] = cz - tDirZ * lenB;

                const fadeA = (1.0 - fracA) * 0.85;
                const fadeB = (1.0 - fracB) * 0.85;

                colArr[idx]     = cr * fadeA;
                colArr[idx + 1] = cg * fadeA;
                colArr[idx + 2] = cb * fadeA;
                colArr[idx + 3] = cr * fadeB;
                colArr[idx + 4] = cg * fadeB;
                colArr[idx + 5] = cb * fadeB;
              } else {
                for (let k = 0; k < 6; k++) {
                  posArr[idx + k] = 0;
                  colArr[idx + k] = 0;
                }
              }
            }
          } else {
            for (let k = 0; k < segsPerStar * 6; k++) {
              posArr[baseOffset + k] = 0;
              colArr[baseOffset + k] = 0;
            }
          }
        }
      }

      if (anyStarActive) {
        shootGeom.attributes.position.needsUpdate = true;
        shootGeom.attributes.color.needsUpdate = true;
      } else if (showerState === 'idle') {
        shootMesh.visible = false;
      }

      // Si el tiempo de lluvia terminó y ya no quedan estrellas activas, pasa a reposo
      if (showerState === 'active' && showerElapsed >= STAR_SHOWER_CONFIG.durationSeconds && !anyStarActive) {
        showerState = 'idle';
        shootMesh.visible = false;
        hillCooldown = STAR_SHOWER_CONFIG.cooldownSeconds || 22.0;
        callbacks.onEnd?.();
      }

      // ----------------------------------------------------
      // 2. GRAN COMETA EN LA ALTA BÓVEDA CELESTE
      // ----------------------------------------------------
      if (isPlayerNearSun) {
        if (!cometActive && !cometPending) {
          cometPending = true;
          cometWaitTimer = 2.0 + Math.random() * 5.0; // Espera aleatoria de 2 a 7 segundos
        }
      } else {
        cometPending = false;
        if (cometActive) {
          cometActive = false;
          cometGroup.visible = false;
        }
      }

      if (cometPending) {
        cometWaitTimer -= delta;
        if (cometWaitTimer <= 0) {
          cometPending = false;
          triggerGiantComet();
        }
      }

      if (cometActive) {
        cometProgress += delta / cometDuration;
        if (cometProgress >= 1.0) {
          if (isPlayerNearSun) {
            cometPending = true;
            cometWaitTimer = 2.0 + Math.random() * 5.0;
            cometActive = false;
            cometGroup.visible = false;
          } else {
            cometActive = false;
            cometGroup.visible = false;
          }
        } else {
          // Posición en la alta bóveda celeste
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

          // Emisión de polvo estelar brillante en la cabeza y estela del cometa
          for (let k = 0; k < 3; k++) {
            spawnCometDust(headX, headY, headZ, oppDirX, oppDirY, oppDirZ);
          }

          const cPosArr = cometTailGeom.attributes.position.array;
          const cColArr = cometTailGeom.attributes.color.array;

          let pIdx = 0;
          let cIdx = 0;

          for (let l = 0; l < cometTailLines; l++) {
            const isDustTail = l % 2 === 0;
            const spread = (Math.random() - 0.5) * (isDustTail ? 0.45 : 0.20);
            const tailLength = isDustTail ? 110.0 : 150.0;

            let prevX = headX;
            let prevY = headY;
            let prevZ = headZ;

            for (let s = 1; s <= cometTailSegs; s++) {
              const u = s / cometTailSegs;
              const curve = isDustTail ? Math.sin(u * 1.6) * 12.0 : Math.sin(u * 2.2) * 4.0;

              const currX = headX + oppDirX * (u * tailLength) + spread * (u * 32) + curve;
              const currY = headY + oppDirY * (u * tailLength) + curve * 0.5;
              const currZ = headZ + oppDirZ * (u * tailLength) + spread * (u * 32);

              cPosArr[pIdx++] = prevX;
              cPosArr[pIdx++] = prevY;
              cPosArr[pIdx++] = prevZ;
              cPosArr[pIdx++] = currX;
              cPosArr[pIdx++] = currY;
              cPosArr[pIdx++] = currZ;

              const tailFade = (1.0 - u) * Math.sin(cometProgress * Math.PI);
              const r = isDustTail ? 1.0 * tailFade : 0.35 * tailFade;
              const g = isDustTail ? 0.88 * tailFade : 0.95 * tailFade;
              const b = isDustTail ? 0.35 * tailFade : 1.0 * tailFade;

              cColArr[cIdx++] = r;
              cColArr[cIdx++] = g;
              cColArr[cIdx++] = b;
              cColArr[cIdx++] = r * 0.85;
              cColArr[cIdx++] = g * 0.85;
              cColArr[cIdx++] = b * 0.85;

              prevX = currX;
              prevY = currY;
              prevZ = currZ;
            }
          }

          cometTailGeom.attributes.position.needsUpdate = true;
          cometTailGeom.attributes.color.needsUpdate = true;
        }
      }

      // ----------------------------------------------------
      // 3. ACTUALIZACIÓN DE PARTÍCULAS: ASCUAS DE FOGATA Y POLVO DE COMETA
      // ----------------------------------------------------
      // A) Ascuas de estrellas caídas ("fueguitos / chispas de fogata")
      let activeEmberCount = 0;
      for (let i = 0; i < MAX_EMBER_PARTS; i++) {
        const p = emberParticles[i];
        const idx = i * 3;
        if (p.active) {
          p.life += delta;
          if (p.life >= p.maxLife) {
            p.active = false;
            emberPosArr[idx] = 0; emberPosArr[idx + 1] = 0; emberPosArr[idx + 2] = 0;
            emberColArr[idx] = 0; emberColArr[idx + 1] = 0; emberColArr[idx + 2] = 0;
            continue;
          }
          p.vy += 0.35 * delta; // Ascenso térmico como humo y fuego
          p.x += p.vx * delta;
          p.y += p.vy * delta;
          p.z += p.vz * delta;

          const u = p.life / p.maxLife;
          const fade = Math.sin((1.0 - u) * Math.PI * 0.5);

          // Transición de fuego: amarillo incandescente -> naranja fuego -> rojo rubí carbón
          let r = 1.0, g = 0.9, b = 0.2;
          if (u < 0.3) {
            const t = u / 0.3;
            r = 1.0;
            g = THREE.MathUtils.lerp(0.95, 0.58, t);
            b = THREE.MathUtils.lerp(0.35, 0.08, t);
          } else if (u < 0.7) {
            const t = (u - 0.3) / 0.4;
            r = THREE.MathUtils.lerp(1.0, 0.85, t);
            g = THREE.MathUtils.lerp(0.58, 0.16, t);
            b = THREE.MathUtils.lerp(0.08, 0.01, t);
          } else {
            const t = (u - 0.7) / 0.3;
            r = THREE.MathUtils.lerp(0.85, 0.35, t);
            g = THREE.MathUtils.lerp(0.16, 0.02, t);
            b = 0.005;
          }

          emberPosArr[idx]     = p.x;
          emberPosArr[idx + 1] = p.y;
          emberPosArr[idx + 2] = p.z;
          emberColArr[idx]     = r * fade;
          emberColArr[idx + 1] = g * fade;
          emberColArr[idx + 2] = b * fade;
          activeEmberCount++;
        } else {
          emberPosArr[idx] = 0; emberPosArr[idx + 1] = 0; emberPosArr[idx + 2] = 0;
          emberColArr[idx] = 0; emberColArr[idx + 1] = 0; emberColArr[idx + 2] = 0;
        }
      }
      if (activeEmberCount > 0) {
        emberGeom.attributes.position.needsUpdate = true;
        emberGeom.attributes.color.needsUpdate = true;
        emberPoints.visible = true;
      } else {
        emberPoints.visible = false;
      }

      // B) Polvo cósmico del gran cometa
      let activeDustCount = 0;
      for (let i = 0; i < MAX_COMET_PARTS; i++) {
        const p = cometDustParticles[i];
        const idx = i * 3;
        if (p.active) {
          p.life += delta;
          if (p.life >= p.maxLife) {
            p.active = false;
            cometPosArr[idx] = 0; cometPosArr[idx + 1] = 0; cometPosArr[idx + 2] = 0;
            cometColArr[idx] = 0; cometColArr[idx + 1] = 0; cometColArr[idx + 2] = 0;
            continue;
          }
          p.x += p.vx * delta;
          p.y += p.vy * delta;
          p.z += p.vz * delta;

          const u = p.life / p.maxLife;
          const fade = Math.sin((1.0 - u) * Math.PI * 0.5);
          const twinkle = 0.85 + Math.sin(p.life * 25.0) * 0.15;

          cometPosArr[idx]     = p.x;
          cometPosArr[idx + 1] = p.y;
          cometPosArr[idx + 2] = p.z;
          cometColArr[idx]     = p.r * fade * twinkle;
          cometColArr[idx + 1] = p.g * fade * twinkle;
          cometColArr[idx + 2] = p.b * fade * twinkle;
          activeDustCount++;
        } else {
          cometPosArr[idx] = 0; cometPosArr[idx + 1] = 0; cometPosArr[idx + 2] = 0;
          cometColArr[idx] = 0; cometColArr[idx + 1] = 0; cometColArr[idx + 2] = 0;
        }
      }
      if (activeDustCount > 0) {
        cometDustGeom.attributes.position.needsUpdate = true;
        cometDustGeom.attributes.color.needsUpdate = true;
        cometDustPoints.visible = true;
      } else {
        cometDustPoints.visible = false;
      }
    }
  };
}

/**
 * 8. Evento Atmosférico de Niebla Blanca Difuminada
 * Modula la niebla volumétrica del mundo (scene.fog) creando un velo blanco difuminado
 * que envuelve y oculta suavemente los árboles a la distancia, como una bruma pura.
 * Activada al entrar a un claro íntimo y específico en medio del bosque (X = 0, Z = -75, radio 14m).
 * Permanece densa durante 2 minutos y luego se despeja suavemente.
 */
export function createGroundFogSystem() {
  const group = new THREE.Group();

  let phase = 'idle'; // 'idle' | 'rolling_in' | 'dense' | 'clearing' | 'cooldown'
  let timer = 0;
  let fogIntensity = 0.0;

  const DENSE_DURATION = 120.0; // 2 minutos continuos
  const ROLL_DURATION = 14.0;
  const CLEAR_DURATION = 16.0;
  const COOLDOWN_DURATION = 45.0;

  // Claro íntimo y específico en medio del bosque (radio reducido a 14m)
  const TRIGGER_ZONE = { x: 0, z: -75, radius: 14.0 };

  return {
    group,
    get isFogActive() {
      return phase === 'rolling_in' || phase === 'dense' || phase === 'clearing';
    },
    get fogIntensity() {
      return fogIntensity;
    },
    trigger() {
      if (phase === 'idle' || phase === 'cooldown') {
        phase = 'rolling_in';
        timer = 0;
      }
    },
    update(delta, time, nightFactor, playerPos) {
      // Detección en claro íntimo específico en medio del bosque
      const inTriggerSpot = (playerPos &&
        Math.hypot(playerPos.x - TRIGGER_ZONE.x, playerPos.z - TRIGGER_ZONE.z) < TRIGGER_ZONE.radius);

      if (phase === 'idle') {
        if (inTriggerSpot) {
          this.trigger();
        } else {
          fogIntensity = 0.0;
          return;
        }
      }

      timer += delta;

      if (phase === 'rolling_in') {
        const u = Math.min(1.0, timer / ROLL_DURATION);
        fogIntensity = THREE.MathUtils.smoothstep(u, 0, 1);
        if (timer >= ROLL_DURATION) {
          phase = 'dense';
          timer = 0;
          fogIntensity = 1.0;
        }
      } else if (phase === 'dense') {
        fogIntensity = 1.0;
        if (timer >= DENSE_DURATION) {
          phase = 'clearing';
          timer = 0;
        }
      } else if (phase === 'clearing') {
        const u = Math.min(1.0, timer / CLEAR_DURATION);
        fogIntensity = 1.0 - THREE.MathUtils.smoothstep(u, 0, 1);
        if (timer >= CLEAR_DURATION) {
          phase = 'cooldown';
          timer = 0;
          fogIntensity = 0.0;
        }
      } else if (phase === 'cooldown') {
        fogIntensity = 0.0;
        if (!inTriggerSpot || timer >= COOLDOWN_DURATION) {
          phase = 'idle';
          timer = 0;
        }
      }
    }
  };
}

