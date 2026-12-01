import * as THREE from 'three';
import {
  PALETTES,
  CLEARING_LOCATION,
  getTerrainHeight,
  createPencilTerrain,
  createCelestialMandala,
  createPencilTree,
  createMergedTreeCluster,
  createFlyingBirds,
  createNightSky,
  createShootingStarAndComet,
  createGroundFogSystem
} from './pencilGeometry.js';

/**
 * WorldManager - Manages the procedural forest layout, trees,
 * restoration mechanics, biomes, day/night transitions, and sky elements.
 */
export class WorldManager {
  constructor(scene, audioEngine) {
    this.scene = scene;
    this.audio = audioEngine;

    this.trees = [];
    this.birds = null;
    this.celestialMandala = null;
    this.nightSky = null;
    this.shootingSky = null;
    this.groundFog = null;
    this.lastFogActive = false;
    this.terrain = null;

    this.stats = {
      treesRestored: 0,
      totalDormantTrees: 0,
      currentBiome: 'Avenida de los Bocetos',
    };

    // Day / Night cycle state:
    // Total cycle 480s (8.0 min): Night = 330s (~5.5 min), Day = 150s (~2.5 min)
    this.cycleDuration = 480.0;
    this.cycleTime = 60.0; // Start comfortably in the middle of the starry night
    this.nightFactor = 1.0;
    this.isDayMode = false;
    this.lastDayModeState = false;

    // Callbacks for UI updates
    this.onTreeRestore = null;
    this.onBiomeChange = null;
    this.onToast = null;

    // Pre-allocated scratch color objects for zero-allocation day/night lerps
    this.colNight = new THREE.Color(PALETTES.night.background);
    this.colDay = new THREE.Color(PALETTES.day.background);
    this.fogNight = new THREE.Color(PALETTES.night.skyFog);
    this.fogDay = new THREE.Color(PALETTES.day.skyFog);
    this.currentBgColor = new THREE.Color();
    this.currentFogColor = new THREE.Color();
    this.whiteFogColor = new THREE.Color(0xffffff);

    this.initWorld();
  }

  initWorld() {
    // 1. Terrain limpio sin pasto (fiel al lienzo de papel)
    this.terrain = createPencilTerrain(280, 80);
    this.scene.add(this.terrain);

    // 2. Celestial Mandala in the sky (Horizon position, touching ground plane, with orbital beads)
    this.celestialMandala = createCelestialMandala();
    this.scene.add(this.celestialMandala);

    // 3. Realistic Hand-Sketched Night Sky Stars (175 estrellas limpias)
    this.nightSky = createNightSky(175);
    this.scene.add(this.nightSky.group);

    // 4. Sketched Shooting Stars & Ceremonial Comet
    this.shootingSky = createShootingStarAndComet({
      onAnticipation: () => {
        if (this.onToast) this.onToast('✨ Una calma cósmica desciende sobre el mirador...');
      },
      onStart: () => {
        if (this.audio) this.audio.playCosmicWhisper?.();
        if (this.onToast) this.onToast('🌠 Lluvia de estrellas descendiendo sobre el mirador');
      },
      onEnd: () => {
        if (this.onToast) this.onToast('✨ El cielo descansa; las ascuas reposan en la roca');
      },
      onComet: () => {
        if (this.audio) this.audio.playCometPass?.();
        if (this.onToast) this.onToast('☄️ Un gran cometa ceremonial surca la alta bóveda celeste');
      },
      onStarLand: () => {
        if (this.audio) this.audio.playStarPing?.();
      }
    });
    this.scene.add(this.shootingSky.group);

    // 5. Flying Birds
    this.birds = createFlyingBirds(10);
    this.scene.add(this.birds.group);

    // 6. Sistema de Niebla Baja a Lápiz
    this.groundFog = createGroundFogSystem();
    this.scene.add(this.groundFog.group);

    // 7. Populate the Forest
    this.populateTrees();
  }

  /**
   * Distribuye el bosque en cúmulos bien definidos por color:
   * - Zona Morada (Oeste/Noroeste) con 1-2 inserciones amarillas/azules
   * - Zona Roja (Este) con 1-2 inserciones azules/moradas
   * - Zona Celeste/Azul (Suroeste/Sur) con 1-2 inserciones rojas/amarillas
   * - Zona Amarilla/Dorada (Noreste/Norte hacia el sol) con 1-2 inserciones moradas/azules
   * - Avenida central que desciende hacia el Sol en Z = -200
   */
  populateTrees() {
    const allTreeConfigs = [];

    // --- 1. BOSQUE MORADO / VALLE AMATISTA (Oeste / Noroeste) ---
    // Centro aprox: X = -45, Z = -85
    const purpleCluster = [
      { x: -38, z: -55, pal: 'purple' },
      { x: -50, z: -65, pal: 'purple' },
      { x: -32, z: -75, pal: 'purple' },
      { x: -62, z: -78, pal: 'purple' },
      { x: -44, z: -90, pal: 'purple' },
      { x: -56, z: -100, pal: 'purple' },
      { x: -36, z: -110, pal: 'purple' },
      { x: -65, z: -115, pal: 'purple' },
      { x: -48, z: -125, pal: 'purple' },
      { x: -38, z: -138, pal: 'purple' },
      { x: -58, z: -142, pal: 'purple' },
      // 2 Inserciones deliberadas de otros colores en el grupo morado:
      { x: -46, z: -72, pal: 'yellow' }, // Árbol amarillo insertado
      { x: -52, z: -112, pal: 'blue' },   // Árbol celeste insertado
    ];
    purpleCluster.forEach(pt => {
      allTreeConfigs.push({
        cluster: 'purple',
        type: 'scribble',
        palette: pt.pal,
        x: pt.x,
        z: pt.z,
        height: 8.8 + Math.random() * 2.8,
        trunkRadius: 0.75 + Math.random() * 0.22,
        crownRadius: 4.8 + Math.random() * 1.4,
        isRestored: Math.random() > 0.18,
      });
    });

    // --- 2. BOSQUE ROJO / ARBOLEDA CARMÍN DE FUEGO (Este / Sureste) ---
    // Centro aprox: X = +45, Z = -80
    const redCluster = [
      { x: 36, z: -45, pal: 'red' },
      { x: 52, z: -55, pal: 'red' },
      { x: 34, z: -68, pal: 'red' },
      { x: 60, z: -72, pal: 'red' },
      { x: 42, z: -85, pal: 'red' },
      { x: 58, z: -95, pal: 'red' },
      { x: 35, z: -105, pal: 'red' },
      { x: 64, z: -112, pal: 'red' },
      { x: 46, z: -122, pal: 'red' },
      { x: 55, z: -135, pal: 'red' },
      { x: 38, z: -145, pal: 'red' },
      // 2 Inserciones deliberadas de otros colores en el grupo rojo:
      { x: 48, z: -62, pal: 'blue' },   // Árbol azul insertado
      { x: 40, z: -115, pal: 'purple' }, // Árbol morado insertado
    ];
    redCluster.forEach(rt => {
      allTreeConfigs.push({
        cluster: 'red',
        type: 'scribble',
        palette: rt.pal,
        x: rt.x,
        z: rt.z,
        height: 9.0 + Math.random() * 2.6,
        trunkRadius: 0.78 + Math.random() * 0.2,
        crownRadius: 5.0 + Math.random() * 1.3,
        isRestored: Math.random() > 0.18,
      });
    });

    // --- 3. ARBOLEDA DE COBALTO / AZUL (Suroeste / Sur) ---
    // Centro aprox: X = -38, Z = +5
    const blueCluster = [
      { x: -28, z: -15, pal: 'blue' },
      { x: -44, z: -10, pal: 'blue' },
      { x: -55, z: 2, pal: 'blue' },
      { x: -32, z: 8, pal: 'blue' },
      { x: -48, z: 18, pal: 'blue' },
      { x: -25, z: 24, pal: 'blue' },
      { x: -58, z: 30, pal: 'blue' },
      { x: -36, z: 38, pal: 'blue' },
      { x: -48, z: 46, pal: 'blue' },
      // 2 Inserciones deliberadas en el grupo azul:
      { x: -40, z: 5, pal: 'red' },      // Árbol rojo insertado
      { x: -30, z: 30, pal: 'yellow' },  // Árbol amarillo insertado
    ];
    blueCluster.forEach(bt => {
      allTreeConfigs.push({
        cluster: 'blue',
        type: 'scribble',
        palette: bt.pal,
        x: bt.x,
        z: bt.z,
        height: 8.5 + Math.random() * 2.8,
        trunkRadius: 0.75 + Math.random() * 0.22,
        crownRadius: 4.7 + Math.random() * 1.3,
        isRestored: Math.random() > 0.15,
      });
    });

    // --- 4. CLARO SOLAR DORADO / AMARILLO (Noreste / Explanada hacia el Sol) ---
    // Centro aprox: X = +32, Z = -165
    const yellowCluster = [
      { x: 22, z: -145, pal: 'yellow' },
      { x: 38, z: -152, pal: 'yellow' },
      { x: 50, z: -158, pal: 'yellow' },
      { x: 20, z: -168, pal: 'yellow' },
      { x: 35, z: -174, pal: 'yellow' },
      { x: 48, z: -180, pal: 'yellow' },
      { x: 18, z: -188, pal: 'yellow' },
      { x: 32, z: -194, pal: 'yellow' },
      { x: 46, z: -198, pal: 'yellow' },
      // 2 Inserciones deliberadas en el grupo amarillo:
      { x: 28, z: -162, pal: 'purple' }, // Árbol morado insertado
      { x: 42, z: -186, pal: 'blue' },   // Árbol azul insertado
    ];
    yellowCluster.forEach(yt => {
      allTreeConfigs.push({
        cluster: 'yellow',
        type: 'scribble',
        palette: yt.pal,
        x: yt.x,
        z: yt.z,
        height: 8.7 + Math.random() * 2.5,
        trunkRadius: 0.76 + Math.random() * 0.2,
        crownRadius: 4.8 + Math.random() * 1.4,
        isRestored: Math.random() > 0.18,
      });
    });

    // --- 5. AVENIDA MONUMENTAL HACIA EL SOL ---
    // Flanqueada a izquierda y derecha dejando un corredor despejado central (X: -7 a +7)
    // Conduce directamente hacia el Sol en Z = -200
    const avenueTrees = [
      // Entrada icónica (vista inicial del jugador en Z = 12)
      { cluster: 'avenue', type: 'scribble', palette: 'blue', x: -14, z: -18, height: 11.0, trunkRadius: 0.95, crownRadius: 6.2, isRestored: true },
      { cluster: 'avenue', type: 'dual', palette: 'dual', x: 2, z: -22, height: 10.5, trunkRadius: 0.95, crownRadius: 5.8, isRestored: true },
      { cluster: 'avenue', type: 'scribble', palette: 'whiteCloud', x: 15, z: -20, height: 10.0, trunkRadius: 0.85, crownRadius: 5.4, isRestored: true },

      // Pasarela hacia el horizonte
      { cluster: 'avenue', type: 'scribble', palette: 'purple', x: -15, z: -40, height: 9.6, trunkRadius: 0.8, crownRadius: 5.0, isRestored: true },
      { cluster: 'avenue', type: 'scribble', palette: 'red', x: 16, z: -42, height: 9.6, trunkRadius: 0.8, crownRadius: 5.0, isRestored: true },

      { cluster: 'avenue', type: 'scribble', palette: 'purple', x: -16, z: -64, height: 9.2, trunkRadius: 0.8, crownRadius: 4.8, isRestored: true },
      { cluster: 'avenue', type: 'scribble', palette: 'red', x: 15, z: -65, height: 9.2, trunkRadius: 0.8, crownRadius: 4.8, isRestored: true },

      { cluster: 'avenue', type: 'scribble', palette: 'purple', x: -14, z: -88, height: 9.5, trunkRadius: 0.82, crownRadius: 4.9, isRestored: true },
      { cluster: 'avenue', type: 'scribble', palette: 'red', x: 16, z: -90, height: 9.5, trunkRadius: 0.82, crownRadius: 4.9, isRestored: true },

      { cluster: 'avenue', type: 'scribble', palette: 'blue', x: -15, z: -114, height: 9.8, trunkRadius: 0.85, crownRadius: 5.0, isRestored: true },
      { cluster: 'avenue', type: 'scribble', palette: 'yellow', x: 15, z: -115, height: 9.8, trunkRadius: 0.85, crownRadius: 5.0, isRestored: true },

      { cluster: 'avenue', type: 'scribble', palette: 'blue', x: -14, z: -140, height: 10.2, trunkRadius: 0.88, crownRadius: 5.2, isRestored: true },
      { cluster: 'avenue', type: 'scribble', palette: 'yellow', x: 15, z: -142, height: 10.2, trunkRadius: 0.88, crownRadius: 5.2, isRestored: true },

      { cluster: 'avenue', type: 'scribble', palette: 'whiteCloud', x: -13, z: -168, height: 10.5, trunkRadius: 0.9, crownRadius: 5.4, isRestored: true },
      { cluster: 'avenue', type: 'scribble', palette: 'yellow', x: 14, z: -170, height: 10.5, trunkRadius: 0.9, crownRadius: 5.4, isRestored: true },

      // Árboles guardianes al pie del Sol (Z = -192)
      { cluster: 'avenue', type: 'scribble', palette: 'whiteCloud', x: -12, z: -192, height: 11.5, trunkRadius: 1.0, crownRadius: 5.8, isRestored: true },
      { cluster: 'avenue', type: 'scribble', palette: 'yellow', x: 12, z: -192, height: 11.5, trunkRadius: 1.0, crownRadius: 5.8, isRestored: true },
    ];
    avenueTrees.forEach(at => allTreeConfigs.push(at));

    // Contabilizar latentes
    allTreeConfigs.forEach(c => {
      if (!c.isRestored) this.stats.totalDormantTrees++;
    });

    // 1. Preparar datos y raíces interconectadas para todos los árboles
    allTreeConfigs.forEach(config => {
      const groundY = getTerrainHeight(config.x, config.z);
      config.position = new THREE.Vector3(config.x, groundY, config.z);

      // Encontrar vecinos cercanos (distancia < 36 unidades) para orientar raíces largas que se crucen
      config.neighborPositions = allTreeConfigs
        .filter(o => o !== config && Math.hypot(o.x - config.x, o.z - config.z) < 36)
        .slice(0, 4)
        .map(o => new THREE.Vector3(o.x, getTerrainHeight(o.x, o.z), o.z));
    });

    // 2. Árboles latentes individuales (para interactuar y florecer dinámicamente)
    const dormantConfigs = allTreeConfigs.filter(c => !c.isRestored);
    dormantConfigs.forEach(config => {
      const treeObj = createPencilTree(config);
      this.scene.add(treeObj.group);
      this.trees.push(treeObj);
    });

    // 3. Árboles restaurados agrupados por cuadrantes/cúmulos (reducción de 130 a ~10 draw calls)
    const clusterNames = ['purple', 'red', 'blue', 'yellow', 'avenue'];
    clusterNames.forEach(clusterName => {
      const clusterTrees = allTreeConfigs.filter(c => c.isRestored && c.cluster === clusterName);
      if (clusterTrees.length > 0) {
        const mergedMesh = createMergedTreeCluster(clusterTrees);
        this.scene.add(mergedMesh);
      }
    });
  }

  /**
   * Spawns floating light motes across scenic points and along the path to the sun
  /**
   * Smooth step function for fluid atmospheric transitions
   */
  smoothstep(x) {
    const t = Math.max(0, Math.min(1, x));
    return t * t * (3 - 2 * t);
  }

  /**
   * Updates animations, day/night cycle, stars, proximity checks, and biomes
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

    // 2. Update Atmospheric Fog Event (Niebla blanca difuminada real que envuelve los árboles)
    let fogIntensity = 0;
    if (this.groundFog) {
      this.groundFog.update(delta, time, this.nightFactor, playerPos);
      fogIntensity = this.groundFog.fogIntensity || 0;
      if (this.groundFog.isFogActive && !this.lastFogActive) {
        this.lastFogActive = true;
        if (this.onToast) {
          this.onToast('🌫️ Una densa niebla blanca envuelve el bosque');
        }
      } else if (!this.groundFog.isFogActive && this.lastFogActive) {
        this.lastFogActive = false;
        if (this.onToast) {
          this.onToast('🌤️ La niebla blanca se disipa y los árboles vuelven a emerger');
        }
      }
    }

    // Smoothly interpolate background and fog colors (zero-allocation)
    this.currentBgColor.copy(this.colDay).lerp(this.colNight, this.nightFactor);
    this.currentFogColor.copy(this.fogDay).lerp(this.fogNight, this.nightFactor);
    const baseFogDensity = this.nightFactor * 0.015;

    if (fogIntensity > 0) {
      // Difuminado blanco envolvente (scene.fog real que oculta los árboles a lo lejos)
      this.currentBgColor.lerp(this.whiteFogColor, fogIntensity * 0.98);
      this.currentFogColor.lerp(this.whiteFogColor, fogIntensity * 0.98);
      this.scene.fog.density = THREE.MathUtils.lerp(baseFogDensity, 0.052, fogIntensity);
    } else {
      this.scene.fog.density = baseFogDensity;
    }

    this.scene.background.copy(this.currentBgColor);
    this.scene.fog.color.copy(this.currentFogColor);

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

    // 3. Animate Celestial Mandala (Sol amarillo radiante de día, Luna plateada de noche)
    if (this.celestialMandala && this.celestialMandala.update) {
      this.celestialMandala.update(delta, this.nightFactor);
    }

    // 4. Update Night Sky Stars
    if (this.nightSky) {
      this.nightSky.update(time, this.nightFactor);
    }

    // 5. Update Celestial Events: Lluvia de estrellas en el claro y Cometa cerca del sol
    const distToClearing = Math.hypot(playerPos.x - CLEARING_LOCATION.x, playerPos.z - CLEARING_LOCATION.z);
    const isPlayerInClearing = distToClearing < (CLEARING_LOCATION.radius * 1.6);
    const isPlayerNearSun = (playerPos.z < -155);

    if (this.shootingSky) {
      this.shootingSky.update(delta, time, this.nightFactor, isPlayerInClearing, isPlayerNearSun, playerPos);
    }

    // 6. Animate flying birds
    if (this.birds) {
      this.birds.update(time);
    }

    // 6. Restauración automática al acercarse a un árbol latente
    this.checkDormantTrees(playerPos);

    // 7. Check Biome / Region trigger
    this.updateBiome(playerPos, isPlayerInClearing, isPlayerNearSun);
  }

  /**
   * Al acercarse el jugador al árbol sin color, este recupera su color automáticamente
   */
  checkDormantTrees(playerPos) {
    const interactRadius = 6.5;

    this.trees.forEach(tree => {
      if (!tree.isRestored) {
        const dist = playerPos.distanceTo(tree.group.position);
        if (dist < interactRadius) {
          tree.restore();
          this.stats.treesRestored++;

          if (this.audio) {
            this.audio.playRestorationBloom();
          }

          if (this.onTreeRestore) {
            this.onTreeRestore(this.stats.treesRestored);
          }

          if (this.onToast) {
            this.onToast(`🌿 Árbol despertado: ¡los colores florecen!`);
          }
        }
      }
    });
  }

  updateBiome(playerPos, isPlayerInClearing = false, isPlayerNearSun = false) {
    let biome = 'Avenida de los Bocetos';

    if (isPlayerInClearing) {
      biome = 'Mirador de las Estrellas';
    } else if (isPlayerNearSun) {
      biome = 'Umbral del Sol Celestial';
    } else if (playerPos.x < -20 && playerPos.z < -45) {
      biome = 'Bosque Amatista';
    } else if (playerPos.x > 20 && playerPos.z < -30 && playerPos.z > -130) {
      biome = 'Bosque Carmín de Fuego';
    } else if (playerPos.x < -15 && playerPos.z >= -45) {
      biome = 'Arboleda de Cobalto';
    } else if (playerPos.x > 15 && playerPos.z <= -130) {
      biome = 'Claro Solar Dorado';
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

  /**
   * Alterna instantáneamente entre el ciclo diurno y nocturno para pruebas y exploración
   */
  toggleDayNight() {
    if (this.nightFactor > 0.45) {
      // Pasa a Modo Día
      this.cycleTime = 340.0;
      if (this.onToast) this.onToast('☀️ Modo Día: Lienzo blanco y trazos de sol dorado');
    } else {
      // Pasa a Modo Noche
      this.cycleTime = 40.0;
      if (this.onToast) this.onToast('🌙 Modo Noche: Papel negro y luna de plata');
    }
  }
}

