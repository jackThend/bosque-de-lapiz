import * as THREE from 'three';

/**
 * Procedural pencil stroke generator and 3D architectural builder for The Colored Pencil Forest.
 * Creates trees, foliage, terrain contours, celestial mandalas, and motes using line buffers
 * with hand-drawn pencil jitter, lead friction variation, and rich chromatic palettes.
 */

// Global color palettes
export const PALETTES = {
  night: {
    background: 0x080b18,
    skyFog: 0x0a0f22,
    terrainPrimary: 0x224870,
    terrainSecondary: 0x142848,
    terrainGrass: 0x4fc3f7,
    moteCore: 0xffe066,
    celestialRing: 0x88b0d8,
    celestialCore: 0xd8e8f8,
  },
  day: {
    background: 0xede4d3,
    skyFog: 0xe5dac5,
    terrainPrimary: 0x8c7860,
    terrainSecondary: 0xb5a088,
    terrainGrass: 0x3d7858,
    moteCore: 0xd97706,
    celestialRing: 0x5a4838,
    celestialCore: 0x3a2c20,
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
  // Gentle rolling waves with soft mounds
  const d = Math.sqrt(x * x + z * z);
  const mound1 = Math.sin(x * 0.035) * Math.cos(z * 0.035) * 2.2;
  const mound2 = Math.sin(x * 0.08 + 1.2) * Math.cos(z * 0.07 + 0.8) * 1.1;
  const valley = Math.min(0, Math.sin(d * 0.04)) * 0.5;
  return mound1 + mound2 + valley;
}

/**
 * 1. Topographic Contour Ground
 * Generates elevation rings and directional hatching lines across the landscape
 */
export function createPencilTerrain(size = 220, segments = 110) {
  const positions = [];
  const colors = [];

  const colPrimary = new THREE.Color(0x2d68a0);
  const colSecondary = new THREE.Color(0x1a3a60);
  const colHighlight = new THREE.Color(0x64b5f6);

  const half = size / 2;
  const step = size / segments;

  // Longitudinal contour lines
  for (let z = -half; z <= half; z += step * 1.4) {
    for (let x = -half; x < half; x += step) {
      const x1 = x;
      const z1 = z + jitter(0, 0.06);
      const y1 = getTerrainHeight(x1, z1);

      const x2 = x + step;
      const z2 = z + jitter(0, 0.06);
      const y2 = getTerrainHeight(x2, z2);

      positions.push(x1, y1, z1, x2, y2, z2);

      // Color based on elevation and curvature
      const c = (y1 + 3) / 6;
      const col = Math.random() > 0.85 ? colHighlight : (c > 0.5 ? colPrimary : colSecondary);
      colors.push(col.r, col.g, col.b, col.r, col.g, col.b);
    }
  }

  // Cross-hatching elevation contours
  for (let x = -half; x <= half; x += step * 2.2) {
    for (let z = -half; z < half; z += step * 1.2) {
      const x1 = x + jitter(0, 0.08);
      const z1 = z;
      const y1 = getTerrainHeight(x1, z1);

      const x2 = x + jitter(0, 0.08);
      const z2 = z + step * 1.2;
      const y2 = getTerrainHeight(x2, z2);

      positions.push(x1, y1, z1, x2, y2, z2);

      const col = Math.random() > 0.7 ? colPrimary : colSecondary;
      colors.push(col.r, col.g, col.b, col.r, col.g, col.b);
    }
  }

  // Concentric circle elevation ripples (like topographic maps)
  for (let r = 8; r < half; r += 12) {
    const ringSteps = Math.floor(r * 2.5);
    for (let i = 0; i < ringSteps; i++) {
      const a1 = (i / ringSteps) * Math.PI * 2;
      const a2 = ((i + 1) / ringSteps) * Math.PI * 2;

      const rJitter1 = r + jitter(0, 0.2);
      const rJitter2 = r + jitter(0, 0.2);

      const x1 = Math.cos(a1) * rJitter1;
      const z1 = Math.sin(a1) * rJitter1;
      const y1 = getTerrainHeight(x1, z1);

      const x2 = Math.cos(a2) * rJitter2;
      const z2 = Math.sin(a2) * rJitter2;
      const y2 = getTerrainHeight(x2, z2);

      positions.push(x1, y1, z1, x2, y2, z2);

      colors.push(colHighlight.r, colHighlight.g, colHighlight.b, colHighlight.r, colHighlight.g, colHighlight.b);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

  const material = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.65,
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

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

  const material = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
  });

  const mesh = new THREE.LineSegments(geometry, material);
  group.add(mesh);

  // Position high in the sky
  group.position.set(0, 36, -95);
  group.scale.set(1.4, 1.4, 1.4);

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
  const numTrunkStrands = 36;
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
  // CANOPY: Procedural pencil strokes based on type
  // ----------------------------------------------------
  const canopyPositions = [];
  const canopyColors = [];
  const crownCenter = new THREE.Vector3(0, height * 0.82, 0);

  if (type === 'willow') {
    // Hanging vertical curtains of pencil filaments
    const numTendrils = 260;
    for (let t = 0; t < numTendrils; t++) {
      const startAngle = Math.random() * Math.PI * 2;
      const startDist = 0.5 + Math.random() * (crownRadius * 1.15);
      const startX = crownCenter.x + Math.cos(startAngle) * startDist;
      const startY = crownCenter.y + (Math.random() - 0.3) * 2.0;
      const startZ = crownCenter.z + Math.sin(startAngle) * startDist;

      const tendrilLen = 4.0 + Math.random() * 5.5;
      const tendrilSegs = 10;

      let px = startX;
      let py = startY;
      let pz = startZ;

      for (let seg = 1; seg <= tendrilSegs; seg++) {
        const prog = seg / tendrilSegs;
        const cy = startY - prog * tendrilLen;
        // Swaying curve in the breeze
        const cx = px + Math.sin(prog * 3.0 + t) * 0.12 + jitter(0, 0.03);
        const cz = pz + Math.cos(prog * 2.5 + t) * 0.12 + jitter(0, 0.03);

        canopyPositions.push(px, py, pz, cx, cy, cz);

        const col = Math.random() > 0.4 ? activeCanopyA : activeCanopyB;
        canopyColors.push(col.r, col.g, col.b, col.r * 0.8, col.g * 0.8, col.b * 0.8);

        px = cx;
        py = cy;
        pz = cz;
      }
    }
  } else {
    // 3D Scribble Loops and Contour Canopies (Dual Chromatic & Scribble Clouds)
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

      for (let i = 0; i < tColors.length; i += 6) {
        tColors[i] = colTrunk.r;
        tColors[i + 1] = colTrunk.g;
        tColors[i + 2] = colTrunk.b;
        tColors[i + 3] = colTrunk.r;
        tColors[i + 4] = colTrunk.g;
        tColors[i + 5] = colTrunk.b;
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
