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
    this.lastTime = performance.now() * 0.001;
    this.startTime = this.lastTime;

    // Game Systems
    this.audio = new AudioEngine();
    this.world = null;
    this.controls = null;

    // UI Cache - Minimalist (Zone name, Audio, Wind, Start entrance)
    this.ui = {
      biomeName: document.getElementById('biomeName'),
      biomePill: document.getElementById('biomePill'),
      startOverlay: document.getElementById('startOverlay'),
      btnStart: document.getElementById('btnStart'),
      btnWind: document.getElementById('btnWind'),
      btnAudio: document.getElementById('btnAudio'),
      iconAudioOn: document.getElementById('iconAudioOn'),
      iconAudioOff: document.getElementById('iconAudioOff'),
      toast: document.getElementById('toastNotification'),
      toastText: document.getElementById('toastText'),
      trackFill: document.getElementById('trackFill'),
      restoredCount: document.getElementById('restoredCount'),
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
      1000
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
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.0));
    this.container.appendChild(this.renderer.domElement);

    // 4. Subtle ambient scene light
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    this.scene.add(ambientLight);

    // 5. Initialize Controllers and World
    this.controls = new FirstPersonController(this.camera, this.renderer.domElement);
    this.controls.onToggleDayNight = () => {
      this.world.toggleDayNight();
    };
    this.world = new WorldManager(this.scene, this.audio);

    // 6. Connect World events to UI
    this.world.onTreeRestore = (count) => {
      if (this.ui.restoredCount) {
        this.ui.restoredCount.textContent = count;
        this.ui.restoredCount.classList.add('pulse');
        setTimeout(() => this.ui.restoredCount.classList.remove('pulse'), 300);
      }
    };

    this.world.onBiomeChange = (biome) => {
      if (this.ui.biomeName) {
        this.ui.biomeName.textContent = biome;
      }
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
    // Minimalist entrance click
    const enterWorld = () => {
      this.audio.init();
      this.audio.resume();
      if (this.ui.startOverlay) {
        this.ui.startOverlay.classList.add('hidden');
      }
      this.renderer.domElement.requestPointerLock();
    };

    if (this.ui.btnStart) {
      this.ui.btnStart.addEventListener('click', enterWorld);
      this.ui.btnStart.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') enterWorld();
      });
    }

    // Wind toggle
    if (this.ui.btnWind) {
      this.ui.btnWind.addEventListener('click', (e) => {
        e.stopPropagation();
        const active = this.audio.toggleWind();
        this.ui.btnWind.classList.toggle('active', active);
      });
    }

    // Audio toggle
    if (this.ui.btnAudio) {
      this.ui.btnAudio.addEventListener('click', (e) => {
        e.stopPropagation();
        const enabled = this.audio.toggleAudio();
        this.ui.btnAudio.classList.toggle('active', enabled);
        if (this.ui.iconAudioOn) this.ui.iconAudioOn.classList.toggle('hidden', !enabled);
        if (this.ui.iconAudioOff) this.ui.iconAudioOff.classList.toggle('hidden', enabled);
      });
    }
  }

  showToast(text) {
    if (this.toastTimer) clearTimeout(this.toastTimer);
    if (!this.ui.toastText || !this.ui.toast) return;
    this.ui.toastText.textContent = text;
    this.ui.toast.classList.add('show');
    this.toastTimer = setTimeout(() => {
      if (this.ui.toast) this.ui.toast.classList.remove('show');
    }, 3200);
  }

  onWindowResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.0));
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    const now = performance.now() * 0.001;
    const delta = Math.min(Math.max(now - this.lastTime, 0.0001), 0.1);
    this.lastTime = now;
    const elapsedTime = now - this.startTime;

    // 1. Update exploration controller
    this.controls.update(delta);

    // 2. Track distance
    const stepDist = this.camera.position.distanceTo(this.lastPosition);
    if (stepDist > 0.01) {
      this.exploredDistance += stepDist;
      this.lastPosition.copy(this.camera.position);

      if (this.ui.trackFill) {
        const progress = Math.min(100, 20 + (this.exploredDistance / 400) * 80);
        this.ui.trackFill.style.width = `${progress}%`;
      }
    }

    // 3. Update world systems (automatic day/night, stars, celestial mandala, trees, clearing & comet)
    this.world.update(delta, elapsedTime, this.camera.position);

    // 4. Render frame
    this.renderer.render(this.scene, this.camera);
  }
}

// Instantiate and launch when DOM is ready
window.addEventListener('DOMContentLoaded', () => {
  new ColoredPencilForestApp();
});
