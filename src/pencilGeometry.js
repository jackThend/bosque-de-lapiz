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
    background: 0xffffff,
    skyFog: 0xf6f6f6,
    terrainPrimary: 0x475569,
    terrainSecondary: 0x94a3b8,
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
 * Topography Height function for rolling sketched paper hills
 */
export function getTerrainHeight(x, z) {
  // Gentle rolling waves with natural forest mounds and valleys
  const d = Math.sqrt(x * x + z * z);
  const mound1 = Math.sin(x * 0.035) * Math.cos(z * 0.035) * 2.2;
  const mound2 = Math.sin(x * 0.08 + 1.2) * Math.cos(z * 0.07 + 0.8) * 1.1;
  const valley = Math.min(0, Math.sin(d * 0.04)) * 0.5;
  return mound1 + mound2 + valley;
}

/**
 * 1. Topographic Contour Ground (Fiel a la Captura 2 y Captura 5)
 * Líneas longitudinales continuas que viajan hacia el horizonte ondulando sobre el relieve
 * del suelo forestal, junto con trama de perspectiva y anillos topográficos.
 */
export function createPencilTerrain(size = 230, segments = 110) {
  const positions = [];
  const colors = [];

  const colPrimary = new THREE.Color(0x2d68a0);
  const colSecondary = new THREE.Color(0x1a3a60);
  const colHighlight = new THREE.Color(0x64b5f6);

  const half = size / 2;

  // 1. Líneas longitudinales continuas que viajan hacia el horizonte (como se ve claramente en la Captura 2)
  // Las líneas no son rectas rígidas: serpentean suavemente y suben/bajan según el relieve del terreno.
  const numLongitudinalLines = 130;
  const zSteps = 80;
  const zStart = 75;
  const zEnd = -135;
  const zLength = zEnd - zStart;

  for (let i = 0; i < numLongitudinalLines; i++) {
    const normX = (i / (numLongitudinalLines - 1)) * 2 - 1; // -1 to +1
    const baseX = normX * half;

    // Frecuencia y amplitud de ondulación lateral propia del terreno forestal
    const meanderFreq = 0.045 + (i % 5) * 0.005;
    const meanderAmp = 2.4 + (i % 3) * 1.2;

    let px = baseX + Math.sin(zStart * meanderFreq) * meanderAmp + jitter(0, 0.04);
    let pz = zStart;
    let py = getTerrainHeight(px, pz);

    for (let s = 1; s <= zSteps; s++) {
      const prog = s / zSteps;
      const cz = zStart + prog * zLength;
      const cx = baseX + Math.sin(cz * meanderFreq) * meanderAmp + jitter(0, 0.04);
      const cy = getTerrainHeight(cx, cz);

      // Cada segmento se une con el siguiente formando una línea continua
      positions.push(px, py, pz, cx, cy, cz);

      const elevNorm = (cy + 3) / 6;
      const col = Math.random() > 0.88 ? colHighlight : (elevNorm > 0.45 ? colPrimary : colSecondary);
      colors.push(col.r, col.g, col.b, col.r, col.g, col.b);

      px = cx;
      py = cy;
      pz = cz;
    }
  }

  // 2. Líneas transversales y diagonales de trama de perspectiva (como en Capturas 1 y 5)
  const numTransverse = 34;
  for (let t = 0; t < numTransverse; t++) {
    const tz = zStart + (t / numTransverse) * zLength;
    const xSteps = 60;
    let px = -half;
    let pz = tz + jitter(0, 0.06);
    let py = getTerrainHeight(px, pz);

    for (let s = 1; s <= xSteps; s++) {
      const cx = -half + (s / xSteps) * size;
      const cz = tz + jitter(0, 0.06);
      const cy = getTerrainHeight(cx, cz);

      positions.push(px, py, pz, cx, cy, cz);
      const col = Math.random() > 0.75 ? colPrimary : colSecondary;
      colors.push(col.r * 0.85, col.g * 0.85, col.b * 0.85, col.r * 0.85, col.g * 0.85, col.b * 0.85);

      px = cx;
      py = cy;
      pz = cz;
    }
  }

  // 3. Anillos topográficos alrededor de las colinas centrales
  for (let r = 8; r < half * 0.8; r += 14) {
    const ringSteps = Math.floor(r * 3.5);
    let firstX = 0, firstY = 0, firstZ = 0;
    let px = 0, py = 0, pz = 0;

    for (let i = 0; i <= ringSteps; i++) {
      const a = (i / ringSteps) * Math.PI * 2;
      const rJitter = r + Math.sin(a * 5) * 1.5 + jitter(0, 0.15);
      const cx = Math.cos(a) * rJitter;
      const cz = Math.sin(a) * rJitter;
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
    opacity: 0.68,
    linewidth: 1,
  });

  return new THREE.LineSegments(geometry, material);
}

/**
 * 2. Sketched Grass Tufts
 * Clusters of straight pencil strokes protruding from the paper hills
 */
export function createGrassField(count = 750, bounds = 180) {
  const positions = [];
  const colors = [];

  const grassCol1 = new THREE.Color(0x38bdf8); // Light cyan
  const grassCol2 = new THREE.Color(0x818cf8); // Lavender blue
  const grassCol3 = new THREE.Color(0xe0f2fe); // White-blue

  for (let i = 0; i < count; i++) {
    const gx = (Math.random() - 0.5) * bounds;
    const gz = (Math.random() - 0.5) * bounds;
    const gy = getTerrainHeight(gx, gz);

    // Each tuft has 4 to 8 radiating strokes
    const blades = 4 + Math.floor(Math.random() * 5);
    const tuftHeight = 0.45 + Math.random() * 0.65;

    for (let b = 0; b < blades; b++) {
      const angle = (b / blades) * Math.PI + (Math.random() - 0.5) * 0.5;
      const spread = (Math.random() - 0.5) * 0.45;
      const leanX = Math.cos(angle) * spread;
      const leanZ = Math.sin(angle) * spread;

      // Base point
      positions.push(gx + jitter(0, 0.03), gy, gz + jitter(0, 0.03));
      // Tip point with slight curve
      positions.push(gx + leanX, gy + tuftHeight + jitter(0, 0.08), gz + leanZ);

      const rCol = Math.random();
      const col = rCol > 0.6 ? grassCol1 : (rCol > 0.25 ? grassCol2 : grassCol3);

      colors.push(col.r * 0.6, col.g * 0.6, col.b * 0.6); // darker base
      colors.push(col.r, col.g, col.b);                   // brighter tip
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

  const material = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.8,
  });

  return new THREE.LineSegments(geometry, material);
}

/**
 * 3. Sketched Celestial Mandala (The iconic astronomical sun/moon from Image 1)
 */
export function createCelestialMandala() {
  const group = new THREE.Group();
  const positions = [];
  const colors = [];

  const baseCol = new THREE.Color(0x94b8db);
  const glowCol = new THREE.Color(0xffffff);
  const ringCol = new THREE.Color(0x6088b4);

  // Concentric etched rings
  const radii = [4, 6.5, 9, 11.5, 14, 16.5, 19, 22, 25, 28, 32];

  radii.forEach((radius, rIdx) => {
    const numPoints = Math.floor(radius * 12);
    for (let i = 0; i < numPoints; i++) {
      const a1 = (i / numPoints) * Math.PI * 2;
      const a2 = ((i + 1) / numPoints) * Math.PI * 2;

      // Add hand-drawn pencil jitter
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
  for (let s = 0; s < 450; s++) {
    const theta = s * 0.12;
    const r = Math.pow(s / 450, 0.7) * 3.8;
    const nextTheta = (s + 1) * 0.12;
    const nextR = Math.pow((s + 1) / 450, 0.7) * 3.8;

    positions.push(
      Math.cos(theta) * r + jitter(0, 0.05), Math.sin(theta) * r + jitter(0, 0.05), 0,
      Math.cos(nextTheta) * nextR + jitter(0, 0.05), Math.sin(nextTheta) * nextR + jitter(0, 0.05), 0
    );

    colors.push(glowCol.r, glowCol.g, glowCol.b, glowCol.r, glowCol.g, glowCol.b);
  }

  // Radiating geometric rays and arcs
  for (let ray = 0; ray < 16; ray++) {
    const ang = (ray / 16) * Math.PI * 2;
    const len = 34 + Math.sin(ray * 2) * 8;

    positions.push(
      Math.cos(ang) * 12, Math.sin(ang) * 12, 0,
      Math.cos(ang) * len, Math.sin(ang) * len, 0
    );

    colors.push(ringCol.r, ringCol.g, ringCol.b, ringCol.r * 0.4, ringCol.g * 0.4, ringCol.b * 0.4);
  }

  // Pequeños círculos y nodos orbitales en algunos de los anillos (como esferas astronómicas / astrolabio)
  const beadRings = [
    { radius: 11.5, count: 3, beadRadius: 0.95, offset: 0 },
    { radius: 19.0, count: 4, beadRadius: 1.2, offset: Math.PI / 4 },
    { radius: 28.0, count: 2, beadRadius: 1.6, offset: Math.PI / 2 }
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

      // Punto central del orbe
      positions.push(
        beadCenterX - 0.25, beadCenterY, 0, beadCenterX + 0.25, beadCenterY, 0,
        beadCenterX, beadCenterY - 0.25, 0, beadCenterX, beadCenterY + 0.25, 0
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

  const material = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.88,
  });

  const mesh = new THREE.LineSegments(geometry, material);
  group.add(mesh);

  // Posicionado a lo lejos en el horizonte misterioso (Z = -195) y rozando el plano del suelo
  // A escala 2.0 y radio exterior 32 (radio mundo 64), centro Y = 62 apoya la base en el horizonte (Y ~ 0)
  group.position.set(0, 62, -195);
  group.scale.set(2.0, 2.0, 2.0);

  return group;
}

/**
 * 4. Procedural Sketched Trees
 * Supports:
 * - 'dual': Split red/ember & blue crown (Dual Chromatic Avenue signature!)
 * - 'willow': Huge weeping cyan hanging filaments
 * - 'scribble': Dense 3D scribbled cloud in white, violet or teal
 * - 'cypress': Crystalline spiraling branches
 */
export function createPencilTree(config = {}) {
  const {
    type = 'dual',
    height = 9.5,
    trunkRadius = 0.85,
    crownRadius = 5.2,
    position = new THREE.Vector3(0, 0, 0),
    palette = 'dual',
    isRestored = true,
  } = config;

  const group = new THREE.Group();
  group.position.copy(position);

  // Define target vibrant colors
  let colCanopyA = new THREE.Color(0x38bdf8); // Cyan / Cerulean
  let colCanopyB = new THREE.Color(0xff4733); // Vivid Scarlet / Ember
  let colTrunk = new THREE.Color(0x1e293b);   // Deep Indigo Slate

  if (palette === 'willow') {
    colCanopyA = new THREE.Color(0x00f0ff); // Electric Cyan
    colCanopyB = new THREE.Color(0x0284c7); // Cerulean
    colTrunk = new THREE.Color(0x0c213d);
  } else if (palette === 'whiteCloud') {
    colCanopyA = new THREE.Color(0xffffff); // Silver White
    colCanopyB = new THREE.Color(0xc084fc); // Amethyst
    colTrunk = new THREE.Color(0x1e1b4b);
  } else if (palette === 'emberGold') {
    colCanopyA = new THREE.Color(0xff5722); // Flame orange
    colCanopyB = new THREE.Color(0xfbbf24); // Amber gold
    colTrunk = new THREE.Color(0x3c1109);
  } else if (palette === 'violetTeal') {
    colCanopyA = new THREE.Color(0x8b5cf6); // Purple
    colCanopyB = new THREE.Color(0x2dd4bf); // Teal
    colTrunk = new THREE.Color(0x181829);
  }

  // Muted graphite colors for dormant / unrestored trees
  const dormantColor = new THREE.Color(0x404859);
  const dormantTrunk = new THREE.Color(0x232733);

  const activeCanopyA = isRestored ? colCanopyA : dormantColor;
  const activeCanopyB = isRestored ? colCanopyB : dormantColor;
  const activeTrunk = isRestored ? colTrunk : dormantTrunk;

  // ----------------------------------------------------
  // TRUNK: Bundle of vertical undulating pencil splines
  // ----------------------------------------------------
  const trunkPositions = [];
  const trunkColors = [];
  const numTrunkStrands = 48;
  const trunkSegments = 16;

  for (let s = 0; s < numTrunkStrands; s++) {
    const angle = (s / numTrunkStrands) * Math.PI * 2;
    const strandRadius = trunkRadius * (0.8 + Math.random() * 0.4);

    let prevX = Math.cos(angle) * strandRadius;
    let prevY = 0;
    let prevZ = Math.sin(angle) * strandRadius;

    for (let seg = 1; seg <= trunkSegments; seg++) {
      const progress = seg / trunkSegments;
      const currY = progress * height * 0.65;

      // Flaring at base and tapering towards crown
      const baseFlare = Math.exp(-progress * 4.0) * 0.9;
      const r = strandRadius * (1.0 - progress * 0.45) + baseFlare;

      // Organic trunk twist and lean
      const twist = progress * 0.6;
      const leanX = Math.sin(progress * 2.0) * 0.4;
      const leanZ = Math.cos(progress * 1.8) * 0.3;

      const currX = Math.cos(angle + twist) * r + leanX + jitter(0, 0.04);
      const currZ = Math.sin(angle + twist) * r + leanZ + jitter(0, 0.04);

      trunkPositions.push(prevX, prevY, prevZ, currX, currY, currZ);

      // Color variation along strand
      const col = activeTrunk.clone().offsetHSL(0, 0, (Math.random() - 0.5) * 0.08);
      trunkColors.push(col.r, col.g, col.b, col.r, col.g, col.b);

      prevX = currX;
      prevY = currY;
      prevZ = currZ;
    }
  }

  // Cross-hatching trunk rings around base
  for (let ring = 0; ring < 12; ring++) {
    const ringY = ring * (height * 0.05);
    const ringR = trunkRadius * (1.1 - ring * 0.04);
    const ringPts = 24;

    for (let p = 0; p < ringPts; p++) {
      const a1 = (p / ringPts) * Math.PI * 2;
      const a2 = ((p + 1) / ringPts) * Math.PI * 2;

      trunkPositions.push(
        Math.cos(a1) * ringR + jitter(0, 0.05), ringY + jitter(0, 0.05), Math.sin(a1) * ringR + jitter(0, 0.05),
        Math.cos(a2) * ringR + jitter(0, 0.05), ringY + jitter(0, 0.05), Math.sin(a2) * ringR + jitter(0, 0.05)
      );

      trunkColors.push(activeTrunk.r, activeTrunk.g, activeTrunk.b, activeTrunk.r, activeTrunk.g, activeTrunk.b);
    }
  }

  const trunkGeom = new THREE.BufferGeometry();
  trunkGeom.setAttribute('position', new THREE.Float32BufferAttribute(trunkPositions, 3));
  trunkGeom.setAttribute('color', new THREE.Float32BufferAttribute(trunkColors, 3));

  const trunkMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.88,
  });

  const trunkMesh = new THREE.LineSegments(trunkGeom, trunkMat);
  group.add(trunkMesh);

  // ----------------------------------------------------
  // CANOPY: Procedural 3D Scribble Loops
  // ----------------------------------------------------
  const canopyPositions = [];
  const canopyColors = [];
  const crownCenter = new THREE.Vector3(0, height * 0.82, 0);

  const numScribbleLoops = 380;

  for (let l = 0; l < numScribbleLoops; l++) {
    // Pick random point in crown ellipsoid
    const phi = Math.random() * Math.PI * 2;
    const costheta = Math.random() * 2 - 1;
    const theta = Math.acos(costheta);
    const r = Math.cbrt(Math.random()) * crownRadius;

    const loopCenter = new THREE.Vector3(
      crownCenter.x + r * Math.sin(theta) * Math.cos(phi) * 1.3,
      crownCenter.y + r * Math.cos(theta) * 0.85,
      crownCenter.z + r * Math.sin(theta) * Math.sin(phi) * 1.3
    );

    // Dual Chromatic logic: left side is Color A, right side is Color B!
    let strokeColor = activeCanopyA;
    if (type === 'dual') {
      strokeColor = loopCenter.x > 0 ? activeCanopyB : activeCanopyA;
    } else {
      strokeColor = Math.random() > 0.5 ? activeCanopyA : activeCanopyB;
    }

    // Generate a coiled pencil scribble around this center
    const coilPoints = 7 + Math.floor(Math.random() * 8);
    const coilRadius = 0.5 + Math.random() * 1.1;

    let ppx = loopCenter.x + jitter(0, 0.1);
    let ppy = loopCenter.y + jitter(0, 0.1);
    let ppz = loopCenter.z + jitter(0, 0.1);

    for (let p = 0; p < coilPoints; p++) {
      const cAng = (p / coilPoints) * Math.PI * 4;
      const cpx = loopCenter.x + Math.cos(cAng) * coilRadius + jitter(0, 0.1);
      const cpy = loopCenter.y + (Math.sin(cAng * 1.5) * coilRadius * 0.6) + jitter(0, 0.1);
      const cpz = loopCenter.z + Math.sin(cAng) * coilRadius + jitter(0, 0.1);

      canopyPositions.push(ppx, ppy, ppz, cpx, cpy, cpz);

      const col = strokeColor.clone().offsetHSL(0, 0, (Math.random() - 0.5) * 0.12);
      canopyColors.push(col.r, col.g, col.b, col.r, col.g, col.b);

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

  // Return tree controller object for interactive restoration
  return {
    group,
    config,
    isRestored,
    originalPalette: { colCanopyA, colCanopyB, colTrunk },
    canopyMesh,
    trunkMesh,
    canopyGeom,
    trunkGeom,
    
    // Restore function: blossoms from graphite to full saturated pencil colors!
    restore() {
      if (this.isRestored) return;
      this.isRestored = true;

      const cColors = this.canopyGeom.attributes.color.array;
      const tColors = this.trunkGeom.attributes.color.array;

      // Animate canopy colors back to original
      for (let i = 0; i < cColors.length; i += 6) {
        const isRight = (this.canopyGeom.attributes.position.array[i] > 0);
        let target = colCanopyA;
        if (type === 'dual') {
          target = isRight ? colCanopyB : colCanopyA;
        } else {
          target = Math.random() > 0.5 ? colCanopyA : colCanopyB;
        }

        cColors[i] = target.r;
        cColors[i + 1] = target.g;
        cColors[i + 2] = target.b;
        cColors[i + 3] = target.r;
        cColors[i + 4] = target.g;
        cColors[i + 5] = target.b;
      }

      // Restaura tronco y raíces extendidas en el suelo
      for (let i = 0; i < tColors.length; i += 6) {
        const posX = this.trunkGeom.attributes.position.array[i];
        let target = colTrunk;
        if (type === 'dual') {
          target = posX > 0 ? colCanopyB : colCanopyA;
        } else {
          target = colCanopyA;
        }
        tColors[i] = target.r;
        tColors[i + 1] = target.g;
        tColors[i + 2] = target.b;
        tColors[i + 3] = target.r;
        tColors[i + 4] = target.g;
        tColors[i + 5] = target.b;
      }

      this.canopyGeom.attributes.color.needsUpdate = true;
      this.trunkGeom.attributes.color.needsUpdate = true;
      this.canopyMesh.material.opacity = 0.95;
    }
  };
}

/**
 * 5. Floating Collectible Motes (`✦ Motes`)
 * Sparkly sketched glowing orbs with orbiting pencil rings
 */
export function createMoteObject(x, z) {
  const y = getTerrainHeight(x, z) + 1.6;
  const group = new THREE.Group();
  group.position.set(x, y, z);

  const positions = [];
  const colors = [];

  const moteCol1 = new THREE.Color(0xffe066); // Radiant amber
  const moteCol2 = new THREE.Color(0xff4733); // Spark red
  const moteCol3 = new THREE.Color(0xffffff); // Core white

  // Concentric floating sketch rings
  const ringRadii = [0.35, 0.65, 0.95];
  ringRadii.forEach((r, idx) => {
    const pts = 18;
    for (let i = 0; i < pts; i++) {
      const a1 = (i / pts) * Math.PI * 2;
      const a2 = ((i + 1) / pts) * Math.PI * 2;

      // Tilted rings
      const rot = idx * 0.7;
      const p1 = new THREE.Vector3(Math.cos(a1) * r, Math.sin(a1) * r * 0.5, 0).applyAxisAngle(new THREE.Vector3(1, 0, 1).normalize(), rot);
      const p2 = new THREE.Vector3(Math.cos(a2) * r, Math.sin(a2) * r * 0.5, 0).applyAxisAngle(new THREE.Vector3(1, 0, 1).normalize(), rot);

      positions.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);

      const col = idx === 0 ? moteCol3 : (idx === 1 ? moteCol1 : moteCol2);
      colors.push(col.r, col.g, col.b, col.r, col.g, col.b);
    }
  });

  // Cross sparkle rays
  const rays = [
    [0, -0.8, 0, 0, 0.8, 0],
    [-0.8, 0, 0, 0.8, 0, 0],
    [0, 0, -0.8, 0, 0, 0.8]
  ];
  rays.forEach(([x1, y1, z1, x2, y2, z2]) => {
    positions.push(x1, y1, z1, x2, y2, z2);
    colors.push(moteCol3.r, moteCol3.g, moteCol3.b, moteCol3.r, moteCol3.g, moteCol3.b);
  });

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

  const mat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
  });

  const lineMesh = new THREE.LineSegments(geom, mat);
  group.add(lineMesh);

  // Tiny glowing center light
  const pointLight = new THREE.PointLight(0xffbe3b, 1.2, 5.0);
  group.add(pointLight);

  return {
    group,
    initialY: y,
    collected: false,
    update(time) {
      if (this.collected) return;
      // Gentle bobbing and spinning
      group.position.y = this.initialY + Math.sin(time * 2.5 + x) * 0.22;
      group.rotation.y = time * 1.5;
      group.rotation.x = Math.sin(time * 0.8) * 0.3;
    }
  };
}

/**
 * 6. Sketched Flying Birds
 * Animated pencil strokes gliding smoothly across the sky
 */
export function createFlyingBirds(count = 9) {
  const birds = [];
  const group = new THREE.Group();

  for (let i = 0; i < count; i++) {
    const birdGeom = new THREE.BufferGeometry();
    // V-shaped wing stroke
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

        // Face forward along tangent
        b.mesh.rotation.y = -b.angle + Math.PI / 2;

        // Flap wings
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
 * 7. Sketched Night Stars
 * Cross-hatched hand-drawn pencil stars distributed across the night sky dome
 */
export function createNightSky(count = 380) {
  const group = new THREE.Group();
  const positions = [];
  const colors = [];
  const starData = [];

  for (let i = 0; i < count; i++) {
    // Spherical dome distribution (upper hemisphere)
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.08 + Math.random() * 0.92); // avoid low ground horizon
    const dist = 210 + Math.random() * 70;

    const x = dist * Math.sin(phi) * Math.cos(theta);
    const y = dist * Math.cos(phi) + 10;
    const z = dist * Math.sin(phi) * Math.sin(theta);

    const size = 0.4 + Math.random() * 0.9;
    const isSpecial = Math.random() < 0.15; // 4-pointed or 6-pointed sketch star
    const starSize = isSpecial ? size * 1.6 : size;

    // Cross stroke 1: horizontal
    positions.push(x - starSize, y, z, x + starSize, y, z);
    // Cross stroke 2: vertical
    positions.push(x, y - starSize, z, x, y + starSize, z);

    if (isSpecial) {
      // Diagonal strokes for diamond sparkle
      const diag = starSize * 0.7;
      positions.push(x - diag, y - diag, z, x + diag, y + diag, z);
      positions.push(x - diag, y + diag, z, x + diag, y - diag, z);
    }

    // Colors: subtle cool white, soft cyan, or warm amber
    const paletteChoice = Math.random();
    let col = new THREE.Color(0xffffff);
    if (paletteChoice < 0.25) col = new THREE.Color(0xbfe6ff); // icy blue
    else if (paletteChoice < 0.4) col = new THREE.Color(0xffeacc); // warm gold
    else if (paletteChoice < 0.5) col = new THREE.Color(0xdfc2fe); // soft violet

    const segCount = isSpecial ? 4 : 2;
    for (let s = 0; s < segCount * 2; s++) {
      colors.push(col.r, col.g, col.b);
    }

    starData.push({
      baseBrightness: 0.5 + Math.random() * 0.5,
      twinkleSpeed: 1.5 + Math.random() * 3.5,
      phase: Math.random() * Math.PI * 2
    });
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

  const mat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    depthWrite: false
  });

  const mesh = new THREE.LineSegments(geom, mat);
  group.add(mesh);

  return {
    group,
    mesh,
    mat,
    update(time, nightFactor = 1.0) {
      // Fade stars out during day mode
      mat.opacity = THREE.MathUtils.clamp(nightFactor * 0.95, 0, 0.95);
      mesh.visible = mat.opacity > 0.01;
      // Gentle cosmic rotation
      group.rotation.y = time * 0.003;
    }
  };
}

/**
 * 8. Sketched Shooting Stars & Ceremonial Comet
 * High trigger probability for verification as requested by the user
 */
export function createShootingStarAndComet() {
  const group = new THREE.Group();

  // --- SHOOTING STAR (Fast pencil streak) ---
  const shootGeom = new THREE.BufferGeometry();
  // 12-segment tapering pencil line
  const shootPositions = new Float32Array(12 * 2 * 3);
  const shootColors = new Float32Array(12 * 2 * 3);
  shootGeom.setAttribute('position', new THREE.BufferAttribute(shootPositions, 3));
  shootGeom.setAttribute('color', new THREE.BufferAttribute(shootColors, 3));

  const shootMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    depthWrite: false
  });
  const shootMesh = new THREE.LineSegments(shootGeom, shootMat);
  group.add(shootMesh);
  shootMesh.visible = false;

  let shootActive = false;
  let shootProgress = 0;
  let shootDuration = 0.85; // seconds
  let shootOrigin = new THREE.Vector3();
  let shootDir = new THREE.Vector3();
  let shootNextSpawn = 3.0; // Quick initial spawn for verification

  // --- CEREMONIAL COMET (Double pencil tail) ---
  const cometGroup = new THREE.Group();
  const cometTailGeom = new THREE.BufferGeometry();
  const cometTailLines = 36;
  const cometTailSegs = 10;
  const cometPositions = new Float32Array(cometTailLines * cometTailSegs * 2 * 3);
  const cometColors = new Float32Array(cometTailLines * cometTailSegs * 2 * 3);

  cometTailGeom.setAttribute('position', new THREE.BufferAttribute(cometPositions, 3));
  cometTailGeom.setAttribute('color', new THREE.BufferAttribute(cometColors, 3));

  const cometMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    depthWrite: false
  });

  const cometMesh = new THREE.LineSegments(cometTailGeom, cometMat);
  cometGroup.add(cometMesh);
  group.add(cometGroup);
  cometGroup.visible = false;

  let cometActive = false;
  let cometProgress = 0;
  let cometDuration = 18.0; // Slow, majestic transit
  let cometStart = new THREE.Vector3(-180, 110, -160);
  let cometEnd = new THREE.Vector3(180, 60, -190);
  let cometNextSpawn = 10.0; // Spawn early for testing

  function triggerShootingStar() {
    shootActive = true;
    shootProgress = 0;
    shootDuration = 0.6 + Math.random() * 0.5;

    // Random start in upper night sky
    const x = (Math.random() - 0.5) * 260;
    const y = 80 + Math.random() * 80;
    const z = -120 - Math.random() * 120;
    shootOrigin.set(x, y, z);

    // Streaking downward and slightly angled
    const dx = (Math.random() - 0.4) * 60;
    const dy = -40 - Math.random() * 30;
    const dz = (Math.random() - 0.5) * 40;
    shootDir.set(dx, dy, dz).normalize();

    shootMesh.visible = true;
  }

  function triggerComet() {
    cometActive = true;
    cometProgress = 0;
    cometDuration = 16.0 + Math.random() * 6.0;

    // Random sweep across sky
    const startX = Math.random() > 0.5 ? -200 : 200;
    const endX = -startX;
    cometStart.set(startX, 90 + Math.random() * 40, -160 - Math.random() * 50);
    cometEnd.set(endX, 45 + Math.random() * 30, -180 - Math.random() * 40);

    cometGroup.visible = true;
  }

  return {
    group,
    triggerShootingStar,
    triggerComet,
    update(delta, time, nightFactor = 1.0) {
      // Only trigger if somewhat dark or for verification
      const isVisible = nightFactor > 0.15;

      // --- Shooting Star Update ---
      if (!shootActive && isVisible) {
        shootNextSpawn -= delta;
        if (shootNextSpawn <= 0) {
          triggerShootingStar();
          // High frequency for user verification: every 4 to 9 seconds!
          shootNextSpawn = 4.0 + Math.random() * 5.0;
        }
      }

      if (shootActive) {
        shootProgress += delta / shootDuration;
        if (shootProgress >= 1.0) {
          shootActive = false;
          shootMesh.visible = false;
        } else {
          const trailLen = 22.0;
          const headPos = shootOrigin.clone().addScaledVector(shootDir, shootProgress * 140.0);
          const posArr = shootMesh.geometry.attributes.position.array;
          const colArr = shootMesh.geometry.attributes.color.array;

          const numSegments = 12;
          for (let i = 0; i < numSegments; i++) {
            const fracA = i / numSegments;
            const fracB = (i + 1) / numSegments;

            const p1 = headPos.clone().addScaledVector(shootDir, -fracA * trailLen);
            const p2 = headPos.clone().addScaledVector(shootDir, -fracB * trailLen);

            const idx = i * 6;
            posArr[idx] = p1.x;
            posArr[idx + 1] = p1.y;
            posArr[idx + 2] = p1.z;
            posArr[idx + 3] = p2.x;
            posArr[idx + 4] = p2.y;
            posArr[idx + 5] = p2.z;

            // Fade from brilliant white head to cyan tail
            const fadeA = (1.0 - fracA) * Math.sin(shootProgress * Math.PI);
            const fadeB = (1.0 - fracB) * Math.sin(shootProgress * Math.PI);

            colArr[idx] = fadeA * 1.0;
            colArr[idx + 1] = fadeA * 0.95;
            colArr[idx + 2] = fadeA * 0.85;

            colArr[idx + 3] = fadeB * 0.4;
            colArr[idx + 4] = fadeB * 0.8;
            colArr[idx + 5] = fadeB * 1.0;
          }
          shootMesh.geometry.attributes.position.needsUpdate = true;
          shootMesh.geometry.attributes.color.needsUpdate = true;
          shootMat.opacity = nightFactor;
        }
      }

      // --- Comet Update ---
      if (!cometActive && isVisible) {
        cometNextSpawn -= delta;
        if (cometNextSpawn <= 0) {
          triggerComet();
          // High frequency for user verification: every 28 to 45 seconds!
          cometNextSpawn = 28.0 + Math.random() * 18.0;
        }
      }

      if (cometActive) {
        cometProgress += delta / cometDuration;
        if (cometProgress >= 1.0) {
          cometActive = false;
          cometGroup.visible = false;
        } else {
          // Current head position
          const head = cometStart.clone().lerp(cometEnd, cometProgress);
          const travelDir = cometEnd.clone().sub(cometStart).normalize();
          const oppDir = travelDir.clone().negate();

          const cPosArr = cometMesh.geometry.attributes.position.array;
          const cColArr = cometMesh.geometry.attributes.color.array;

          let pIdx = 0;
          let cIdx = 0;

          // Double tail: Main ion tail (straight blue) and Dust tail (curved gold)
          for (let l = 0; l < cometTailLines; l++) {
            const isDustTail = l % 2 === 0;
            const spread = (Math.random() - 0.5) * (isDustTail ? 0.35 : 0.12);
            const tailLength = isDustTail ? 45.0 : 65.0;

            let prevX = head.x;
            let prevY = head.y;
            let prevZ = head.z;

            for (let s = 1; s <= cometTailSegs; s++) {
              const u = s / cometTailSegs;
              const curve = isDustTail ? Math.sin(u * 1.5) * 4.0 : 0;

              const currX = head.x + oppDir.x * (u * tailLength) + spread * (u * 12) + curve;
              const currY = head.y + oppDir.y * (u * tailLength) + curve * 0.5;
              const currZ = head.z + oppDir.z * (u * tailLength) + spread * (u * 12);

              cPosArr[pIdx++] = prevX;
              cPosArr[pIdx++] = prevY;
              cPosArr[pIdx++] = prevZ;
              cPosArr[pIdx++] = currX;
              cPosArr[pIdx++] = currY;
              cPosArr[pIdx++] = currZ;

              // Color: Cyan/White for Ion tail, Amber/Warm for Dust tail
              const tailFade = (1.0 - u) * Math.sin(cometProgress * Math.PI);
              const r = isDustTail ? 1.0 * tailFade : 0.4 * tailFade;
              const g = isDustTail ? 0.75 * tailFade : 0.85 * tailFade;
              const b = isDustTail ? 0.3 * tailFade : 1.0 * tailFade;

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

          cometMesh.geometry.attributes.position.needsUpdate = true;
          cometMesh.geometry.attributes.color.needsUpdate = true;
          cometMat.opacity = nightFactor * 0.95;
        }
      }
    }
  };
}

