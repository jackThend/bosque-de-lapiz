import * as THREE from 'three';
import {
  PALETTES,
  getTerrainHeight,
  createPencilTerrain,
  createGrassField,
  createCelestialMandala,
  createPencilTree,
  createMoteObject,
  createFlyingBirds,
  createNightSky,
  createShootingStarAndComet
} from './pencilGeometry.js';

/**
 * WorldManager - Manages the procedural forest layout, trees, motes,
 * restoration mechanics, biomes, day/night transitions, and sky elements.
 */
export class WorldManager {
  constructor(scene, audioEngine) {
    this.scene = scene;
    this.audio = audioEngine;

    this.trees = [];
    this.motes = [];
    this.birds = null;
    this.celestialMandala = null;
    this.nightSky = null;
    this.shootingSky = null;
    this.terrain = null;
    this.grass = null;

    this.stats = {
      motesCollected: 0,
      treesRestored: 0,
      totalDormantTrees: 0,
      currentBiome: 'Avenida Bicromática',
    };

    // Day / Night cycle state:
    // Total cycle 480s (8.0 min): Night = 330s (~5.5 min), Day = 150s (~2.5 min)
    this.cycleDuration = 480.0;
    this.cycleTime = 60.0; // Start comfortably in the middle of the starry night
    this.nightFactor = 1.0;
    this.isDayMode = false;
    this.lastDayModeState = false;

    this.nearbyDormantTree = null;

    // Callbacks for UI updates
    this.onMoteCollect = null;
    this.onTreeRestore = null;
    this.onBiomeChange = null;
    this.onToast = null;

    this.initWorld();
  }

  initWorld() {
    // 1. Terrain & Grass
    this.terrain = createPencilTerrain(240, 120);
    this.scene.add(this.terrain);

    this.grass = createGrassField(900, 200);
    this.scene.add(this.grass);

    // 2. Celestial Mandala in the sky (Horizon position, touching ground plane, with orbital beads)
    this.celestialMandala = createCelestialMandala();
    this.scene.add(this.celestialMandala);

    // 3. Realistic Hand-Sketched Night Sky Stars
    this.nightSky = createNightSky(380);
    this.scene.add(this.nightSky.group);

    // 4. Sketched Shooting Stars & Ceremonial Comet
    this.shootingSky = createShootingStarAndComet();
    this.scene.add(this.shootingSky.group);

    // 5. Flying Birds
    this.birds = createFlyingBirds(10);
    this.scene.add(this.birds.group);

    // 6. Populate the Forest
    this.populateTrees();

    // 7. Scatter Collectible Light Motes
    this.populateMotes();
  }

  /**
   * Arranges the forest to closely match Image 1's scenic composition:
   * A central avenue flanked by weeping willows, dual chromatic trees, and glowing scribble canopies.
   */
  populateTrees() {
    // Signature trees matching scenic composition:
    const landmarkTrees = [
      // Left cyan scribble tree
      { type: 'scribble', palette: 'willow', x: -18, z: -22, height: 11.5, trunkRadius: 1.0, crownRadius: 6.8, isRestored: true },
      // Far left blue tree
      { type: 'scribble', palette: 'willow', x: -32, z: -18, height: 9.5, trunkRadius: 0.8, crownRadius: 5.5, isRestored: true },
      // Center Left cyan tree
      { type: 'scribble', palette: 'willow', x: -8, z: -25, height: 8.8, trunkRadius: 0.75, crownRadius: 4.8, isRestored: true },
      
      // Center iconic Dual Chromatic tree (blue on left, fiery red on right!)
      { type: 'dual', palette: 'dual', x: 2, z: -23, height: 10.2, trunkRadius: 0.95, crownRadius: 5.8, isRestored: true },

      // Center Right glowing white/silver scribble cloud tree
      { type: 'scribble', palette: 'whiteCloud', x: 16, z: -24, height: 9.8, trunkRadius: 0.8, crownRadius: 5.2, isRestored: true },
      // Right violet scribble tree
      { type: 'scribble', palette: 'violetTeal', x: 28, z: -20, height: 9.0, trunkRadius: 0.75, crownRadius: 5.0, isRestored: true },
      // Far right fiery amber tree
      { type: 'dual', palette: 'emberGold', x: 40, z: -24, height: 10.5, trunkRadius: 0.85, crownRadius: 5.4, isRestored: true },
    ];

    // Avenue lines receding into the distance
    for (let i = 1; i <= 6; i++) {
      const zPos = -24 - i * 14;
      const xOffset = 3 + Math.sin(i * 0.8) * 4;

      landmarkTrees.push(
        { type: 'dual', palette: 'dual', x: -14 + xOffset, z: zPos, height: 9.0, trunkRadius: 0.75, crownRadius: 4.6, isRestored: true },
        { type: 'scribble', palette: i % 2 === 0 ? 'whiteCloud' : 'emberGold', x: 16 + xOffset, z: zPos, height: 9.0, trunkRadius: 0.75, crownRadius: 4.6, isRestored: true }
      );
    }

    // Surrounding groves and Dormant Trees needing restoration
    const dormantCoordinates = [
      { x: -10, z: 12, pal: 'dual' },
      { x: 14, z: 15, pal: 'emberGold' },
      { x: -35, z: -5, pal: 'violetTeal' },
      { x: 34, z: -4, pal: 'violetTeal' },
      { x: -24, z: 28, pal: 'whiteCloud' },
      { x: 22, z: 32, pal: 'dual' },
      { x: 0, z: 38, pal: 'emberGold' },
      { x: -45, z: -35, pal: 'willow' },
    ];

    dormantCoordinates.forEach(dc => {
      landmarkTrees.push({
        type: dc.pal === 'dual' ? 'dual' : 'scribble',
        palette: dc.pal,
        x: dc.x,
        z: dc.z,
        height: 8.5 + Math.random() * 2.5,
        trunkRadius: 0.7 + Math.random() * 0.25,
        crownRadius: 4.5 + Math.random() * 1.5,
        isRestored: false // Dormant tree!
      });
      this.stats.totalDormantTrees++;
    });

    // Outer perimeter natural forest trees
    for (let o = 0; o < 32; o++) {
      const angle = (o / 32) * Math.PI * 2;
      const dist = 55 + (Math.random() - 0.5) * 25;
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;

      const types = ['dual', 'scribble'];
      const palettes = ['dual', 'willow', 'whiteCloud', 'emberGold', 'violetTeal'];

      landmarkTrees.push({
        type: types[Math.floor(Math.random() * types.length)],
        palette: palettes[Math.floor(Math.random() * palettes.length)],
        x,
        z,
        height: 7.5 + Math.random() * 4,
        trunkRadius: 0.65 + Math.random() * 0.3,
        crownRadius: 4.0 + Math.random() * 2.0,
        isRestored: Math.random() > 0.25
      });
    }

    // Build tree instances
    landmarkTrees.forEach(config => {
      const groundY = getTerrainHeight(config.x, config.z);
      const treeObj = createPencilTree({
        ...config,
        position: new THREE.Vector3(config.x, groundY, config.z),
      });

      this.scene.add(treeObj.group);
      this.trees.push(treeObj);
    });
  }

  /**
   * Spawns floating light motes across scenic points
   */
  populateMotes() {
    const moteCoords = [
      { x: 1.5, z: -16 }, // Right near the player's initial gaze
      { x: -12, z: -18 },
      { x: 12, z: -17 },
      { x: -5, z: -32 },
      { x: 8, z: -34 },
      { x: -24, z: -12 },
      { x: 26, z: -14 },
      { x: 0, z: 8 },
      { x: -16, z: 18 },
      { x: 18, z: 22 },
      { x: -28, z: 24 },
      { x: 30, z: 26 },
      { x: -4, z: 30 },
      { x: -38, z: -25 },
      { x: 36, z: -28 },
      { x: 0, z: -55 },
    ];

    moteCoords.forEach(c => {
      const mote = createMoteObject(c.x, c.z);
      this.scene.add(mote.group);
      this.motes.push(mote);
    });
  }

  /**
   * Smooth step function for fluid atmospheric transitions
   */
  smoothstep(x) {
    const t = Math.max(0, Math.min(1, x));
    return t * t * (3 - 2 * t);
  }

  /**
   * Updates animations, day/night cycle, stars, mote collection, proximity checks, and biomes
   */
  update(delta, time, playerPos) {
    // 1. Advance automatic Day/Night cycle
    // Total cycle 480s (8 min): Night = 330s (5.5 min), Day = 150s (2.5 min)
    this.cycleTime = (this.cycleTime + delta) % this.cycleDuration;
    const t = this.cycleTime;

    if (t < 300.0) {
      // Full Night
      this.nightFactor = 1.0;
    } else if (t < 330.0) {
      // Dawn transition (30s): 1.0 -> 0.0
      const p = (t - 300.0) / 30.0;
      this.nightFactor = 1.0 - this.smoothstep(p);
    } else if (t < 450.0) {
      // Full Day
      this.nightFactor = 0.0;
    } else {
      // Dusk transition (30s): 0.0 -> 1.0
      const p = (t - 450.0) / 30.0;
      this.nightFactor = this.smoothstep(p);
    }

    this.isDayMode = this.nightFactor < 0.5;

    // Smoothly interpolate background and fog colors
    const colNight = new THREE.Color(PALETTES.night.background);
    const colDay = new THREE.Color(PALETTES.day.background);
    this.scene.background = colDay.clone().lerp(colNight, this.nightFactor);

    const fogNight = new THREE.Color(PALETTES.night.skyFog);
    const fogDay = new THREE.Color(PALETTES.day.skyFog);
    this.scene.fog.color = fogDay.clone().lerp(fogNight, this.nightFactor);

    // Sync body theme class on threshold crossing
    if (this.isDayMode !== this.lastDayModeState) {
      this.lastDayModeState = this.isDayMode;
      if (this.isDayMode) {
        document.body.classList.remove('night-mode');
        document.body.classList.add('day-mode');
        if (this.onToast) {
          this.onToast('☀️ El amanecer ilumina el bosque de lápiz');
        }
      } else {
        document.body.classList.remove('day-mode');
        document.body.classList.add('night-mode');
        if (this.onToast) {
          this.onToast('🌙 La noche cubre el santuario de grafito');
        }
      }
    }

    // 2. Animate Celestial Mandala
    // Sol/Luna: Rotates slowly during night (moon); stays stationary during day (sun)
    if (this.celestialMandala) {
      if (this.nightFactor > 0.05) {
        this.celestialMandala.rotation.z += 0.03 * delta * this.nightFactor;
      }
    }

    // 3. Update Night Sky Stars and Celestial Events
    if (this.nightSky) {
      this.nightSky.update(time, this.nightFactor);
    }
    if (this.shootingSky) {
      this.shootingSky.update(delta, time, this.nightFactor);
    }

    // 4. Animate flying birds
    if (this.birds) {
      this.birds.update(time);
    }

    // 5. Animate and collect light motes
    const pickupRadius = 2.4;
    this.motes.forEach(mote => {
      if (!mote.collected) {
        mote.update(time);

        // Distance to player
        const dist = playerPos.distanceTo(mote.group.position);
        if (dist < pickupRadius) {
          this.collectMote(mote);
        }
      }
    });

    // 6. Check proximity to dormant trees for [E] interaction
    this.checkDormantTrees(playerPos);

    // 7. Check Biome / Region trigger
    this.updateBiome(playerPos);
  }

  collectMote(mote) {
    mote.collected = true;
    this.stats.motesCollected++;

    // Audio chime
    if (this.audio) {
      this.audio.playMoteChime();
    }

    // Animate mote shrinking & floating away
    const startScale = mote.group.scale.x;
    let progress = 0;
    const shrink = () => {
      progress += 0.08;
      if (progress < 1) {
        const s = (1 - progress) * startScale;
        mote.group.scale.set(s, s, s);
        mote.group.position.y += 0.1;
        requestAnimationFrame(shrink);
      } else {
        this.scene.remove(mote.group);
      }
    };
    shrink();

    if (this.onMoteCollect) {
      this.onMoteCollect(this.stats.motesCollected);
    }

    if (this.onToast) {
      this.onToast(`✦ Destello de Luz recogido (${this.stats.motesCollected} Destellos)`);
    }
  }

  checkDormantTrees(playerPos) {
    const interactRadius = 6.2;
    let closestDormant = null;
    let minDist = Infinity;

    this.trees.forEach(tree => {
      if (!tree.isRestored) {
        const dist = playerPos.distanceTo(tree.group.position);
        if (dist < interactRadius && dist < minDist) {
          minDist = dist;
          closestDormant = tree;
        }
      }
    });

    this.nearbyDormantTree = closestDormant;
    return closestDormant;
  }

  restoreNearbyTree() {
    if (!this.nearbyDormantTree || this.nearbyDormantTree.isRestored) return false;

    // Check if player has motes
    if (this.stats.motesCollected <= 0) {
      if (this.onToast) {
        this.onToast(`¡Recoge Destellos de Luz ✦ para despertar este árbol latente!`);
      }
      return false;
    }

    // Spend 1 mote to restore
    this.stats.motesCollected--;
    this.stats.treesRestored++;
    if (this.onMoteCollect) this.onMoteCollect(this.stats.motesCollected);

    // Restore tree geometry & colors
    this.nearbyDormantTree.restore();

    // Audio bloom sound
    if (this.audio) {
      this.audio.playRestorationBloom();
    }

    if (this.onTreeRestore) {
      this.onTreeRestore(this.stats.treesRestored);
    }

    if (this.onToast) {
      this.onToast(`🌿 ¡Árbol Latente Restaurado! ¡Los colores despiertan!`);
    }

    this.nearbyDormantTree = null;
    return true;
  }

  updateBiome(playerPos) {
    let biome = 'Avenida Bicromática';

    if (playerPos.z < -45) {
      biome = 'Horizonte del Solsticio Celestial';
    } else if (playerPos.x < -20) {
      biome = 'Arboleda de Cobalto';
    } else if (playerPos.x > 20) {
      biome = 'Claro Prismático';
    } else if (playerPos.z > 20) {
      biome = 'Colina de Contornos';
    }

    if (biome !== this.stats.currentBiome) {
      this.stats.currentBiome = biome;
      if (this.onBiomeChange) {
        this.onBiomeChange(biome);
      }
      if (this.onToast) {
        this.onToast(`Entrando a: ${biome}`);
      }
    }
  }
}

