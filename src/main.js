import * as THREE from 'three';
import { AudioEngine } from './audio.js';
import { WorldManager } from './world.js';
import { FirstPersonController } from './controls.js';
import { PALETTES } from './pencilGeometry.js';

class ColoredPencilForestApp {
  constructor() {
    this.container = document.getElementById('canvas-container');

    // Core Three.js components
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.clock = new THREE.Clock();

    // Game Systems
    this.audio = new AudioEngine();
    this.world = null;
    this.controls = null;

    // UI Cache
    this.ui = {
      motesCount: document.getElementById('motesCount'),
      restoredCount: document.getElementById('restoredCount'),
      biomeName: document.getElementById('biomeName'),
      biomePill: document.getElementById('biomePill'),
      interactPrompt: document.getElementById('interactPrompt'),
      promptText: document.getElementById('promptText'),
      toast: document.getElementById('toastNotification'),
      toastText: document.getElementById('toastText'),
      trackFill: document.getElementById('trackFill'),
      startOverlay: document.getElementById('startOverlay'),
      btnStart: document.getElementById('btnStart'),
      helpModal: document.getElementById('helpModal'),
      btnHelp: document.getElementById('btnHelp'),
      closeHelp: document.getElementById('closeHelp'),
      btnResumeHelp: document.getElementById('btnResumeHelp'),
      sketchbookModal: document.getElementById('sketchbookModal'),
      btnSketchbook: document.getElementById('btnSketchbook'),
      closeSketchbook: document.getElementById('closeSketchbook'),
      btnResumeSketchbook: document.getElementById('btnResumeSketchbook'),
      btnDayNight: document.getElementById('btnDayNight'),
      btnWind: document.getElementById('btnWind'),
      btnAudio: document.getElementById('btnAudio'),
      iconAudioOn: document.getElementById('iconAudioOn'),
      iconAudioOff: document.getElementById('iconAudioOff'),
    };

    this.toastTimer = null;
    this.exploredDistance = 0;
    this.lastPosition = new THREE.Vector3();

    this.init();
  }

  init() {
    // 1. Scene setup
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(PALETTES.night.background);
    this.scene.fog = new THREE.FogExp2(PALETTES.night.skyFog, 0.015);

    // 2. Camera setup
    this.camera = new THREE.PerspectiveCamera(
      65,
      window.innerWidth / window.innerHeight,
      0.1,
      400
    );
    // Initial player viewpoint looking towards the Dual Chromatic Avenue & Celestial Mandala
    this.camera.position.set(0, 1.8, 12);
    this.lastPosition.copy(this.camera.position);

    // 3. Renderer setup
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.container.appendChild(this.renderer.domElement);

    // 4. Subtle ambient scene light
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    this.scene.add(ambientLight);

    // 5. Initialize Controllers and World
    this.controls = new FirstPersonController(this.camera, this.renderer.domElement);
    this.world = new WorldManager(this.scene, this.audio);

    // Connect Interaction trigger [E]
    this.controls.onInteract = () => {
      this.world.restoreNearbyTree();
    };

    // 6. Connect World events to UI
    this.world.onMoteCollect = (count) => {
      this.ui.motesCount.textContent = count;
      this.ui.motesCount.classList.add('pulse');
      setTimeout(() => this.ui.motesCount.classList.remove('pulse'), 300);
    };

    this.world.onTreeRestore = (count) => {
      this.ui.restoredCount.textContent = count;
      this.ui.restoredCount.classList.add('pulse');
      setTimeout(() => this.ui.restoredCount.classList.remove('pulse'), 300);
    };

    this.world.onBiomeChange = (biome) => {
      this.ui.biomeName.textContent = biome;
    };

    this.world.onToast = (message) => {
      this.showToast(message);
    };

    // 7. Bind UI Event Handlers
    this.bindUI();

    // 8. Handle Window Resize
    window.addEventListener('resize', () => this.onWindowResize());

    // 9. Start Main Animation Loop
    this.animate();
  }

  bindUI() {
    // Start button
    this.ui.btnStart.addEventListener('click', () => {
      this.audio.init();
      this.audio.resume();
      this.ui.startOverlay.classList.add('hidden');
      this.renderer.domElement.requestPointerLock();
      this.showToast('Welcome to The Colored Pencil Forest');
    });

    // Day/Night toggle
    this.ui.btnDayNight.addEventListener('click', () => {
      this.world.toggleDayNight();
    });

    // Wind toggle
    this.ui.btnWind.addEventListener('click', () => {
      const active = this.audio.toggleWind();
      this.ui.btnWind.classList.toggle('active', active);
    });

    // Audio toggle
    this.ui.btnAudio.addEventListener('click', () => {
      const enabled = this.audio.toggleAudio();
      this.ui.btnAudio.classList.toggle('active', enabled);
      this.ui.iconAudioOn.classList.toggle('hidden', !enabled);
      this.ui.iconAudioOff.classList.toggle('hidden', enabled);
    });

    // Help modal
    const openHelp = () => {
      document.exitPointerLock();
      this.ui.helpModal.classList.remove('hidden');
    };
    const closeHelp = () => {
      this.ui.helpModal.classList.add('hidden');
    };
    this.ui.btnHelp.addEventListener('click', openHelp);
    this.ui.closeHelp.addEventListener('click', closeHelp);
    this.ui.btnResumeHelp.addEventListener('click', closeHelp);

    // Sketchbook modal
    const openSketchbook = () => {
      document.exitPointerLock();
      this.ui.sketchbookModal.classList.remove('hidden');
    };
    const closeSketchbook = () => {
      this.ui.sketchbookModal.classList.add('hidden');
    };
    this.ui.btnSketchbook.addEventListener('click', openSketchbook);
    this.ui.closeSketchbook.addEventListener('click', closeSketchbook);
    this.ui.btnResumeSketchbook.addEventListener('click', closeSketchbook);
  }

  showToast(text) {
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.ui.toastText.textContent = text;
    this.ui.toast.classList.add('show');
    this.toastTimer = setTimeout(() => {
      this.ui.toast.classList.remove('show');
    }, 3200);
  }

  onWindowResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    const delta = Math.min(this.clock.getDelta(), 0.1);
    const elapsedTime = this.clock.getElapsedTime();

    // 1. Update exploration controller
    this.controls.update(delta);

    // 2. Track distance for bottom progress bar
    const stepDist = this.camera.position.distanceTo(this.lastPosition);
    if (stepDist > 0.01) {
      this.exploredDistance += stepDist;
      this.lastPosition.copy(this.camera.position);

      const progress = Math.min(100, 20 + (this.exploredDistance / 400) * 80);
      this.ui.trackFill.style.width = `${progress}%`;
    }

    // 3. Update world systems (birds, motes, proximity checks, biomes)
    this.world.update(elapsedTime, this.camera.position);

    // 4. Update interaction prompt visibility
    const nearbyDormant = this.world.nearbyDormantTree;
    if (nearbyDormant) {
      if (this.world.stats.motesCollected > 0) {
        this.ui.promptText.textContent = `Press [E] to Restore Arbor (1 Mote)`;
      } else {
        this.ui.promptText.textContent = `Gather Motes ✦ to Restore Arbor`;
      }
      this.ui.interactPrompt.classList.add('visible');
    } else {
      this.ui.interactPrompt.classList.remove('visible');
    }

    // 5. Render frame
    this.renderer.render(this.scene, this.camera);
  }
}

// Instantiate and launch when DOM is ready
window.addEventListener('DOMContentLoaded', () => {
  new ColoredPencilForestApp();
});
