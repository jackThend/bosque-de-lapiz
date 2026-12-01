import * as THREE from 'three';
import { getTerrainHeight } from './pencilGeometry.js';

/**
 * FirstPersonController - Smooth exploration camera with mouse look,
 * WASD movement, sprint, jump, terrain hugging, and interaction triggers.
 */
export class FirstPersonController {
  constructor(camera, domElement) {
    this.camera = camera;
    this.domElement = domElement;

    // Movement states
    this.keys = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      sprint: false,
      jump: false,
      interact: false,
    };

    // Velocity & Physics
    this.velocity = new THREE.Vector3();
    this.direction = new THREE.Vector3();
    this.playerHeight = 1.75;
    this.verticalVelocity = 0;
    this.isGrounded = true;
    this.gravity = 24.0;
    this.jumpForce = 8.5;

    // Orientation (Euler pitch & yaw)
    this.pitch = 0;
    this.yaw = 0;

    this.isLocked = false;
    this.isDragging = false;
    this.previousMousePosition = { x: 0, y: 0 };

    // Head bobbing
    this.bobTimer = 0;
    this.baseFov = camera.fov;

    // Pre-allocated scratch objects to prevent per-frame GC allocations
    this._euler = new THREE.Euler(0, 0, 0, 'YXZ');
    this._forward = new THREE.Vector3();
    this._right = new THREE.Vector3();
    this._moveVector = new THREE.Vector3();
    this._axisY = new THREE.Vector3(0, 1, 0);

    this.onInteract = null;
    this.onStep = null;

    this.initEvents();
  }

  initEvents() {
    // Keyboard events
    window.addEventListener('keydown', (e) => this.onKeyDown(e));
    window.addEventListener('keyup', (e) => this.onKeyUp(e));

    // Pointer Lock events
    this.domElement.addEventListener('click', () => {
      if (!this.isLocked) {
        this.domElement.requestPointerLock();
      }
    });

    document.addEventListener('pointerlockchange', () => {
      this.isLocked = document.pointerLockElement === this.domElement;
    });

    // Mouse movement
    window.addEventListener('mousemove', (e) => this.onMouseMove(e));

    // Touch / Drag fallback for mobile or when pointer lock isn't active
    this.domElement.addEventListener('mousedown', (e) => {
      if (!this.isLocked) {
        this.isDragging = true;
        this.previousMousePosition = { x: e.clientX, y: e.clientY };
      }
    });

    window.addEventListener('mouseup', () => {
      this.isDragging = false;
    });
  }

  onKeyDown(e) {
    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        this.keys.forward = true;
        break;
      case 'KeyS':
      case 'ArrowDown':
        this.keys.backward = true;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        this.keys.left = true;
        break;
      case 'KeyD':
      case 'ArrowRight':
        this.keys.right = true;
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        this.keys.sprint = true;
        break;
      case 'Space':
        if (this.isGrounded) {
          this.verticalVelocity = this.jumpForce;
          this.isGrounded = false;
        }
        break;
      case 'KeyE':
        if (this.onInteract) this.onInteract();
        break;
      case 'KeyN':
        if (this.onToggleDayNight) this.onToggleDayNight();
        break;
    }
  }

  onKeyUp(e) {
    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        this.keys.forward = false;
        break;
      case 'KeyS':
      case 'ArrowDown':
        this.keys.backward = false;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        this.keys.left = false;
        break;
      case 'KeyD':
      case 'ArrowRight':
        this.keys.right = false;
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        this.keys.sprint = false;
        break;
    }
  }

  onMouseMove(e) {
    let movementX = 0;
    let movementY = 0;

    if (this.isLocked) {
      movementX = e.movementX || 0;
      movementY = e.movementY || 0;
    } else if (this.isDragging) {
      movementX = e.clientX - this.previousMousePosition.x;
      movementY = e.clientY - this.previousMousePosition.y;
      this.previousMousePosition = { x: e.clientX, y: e.clientY };
    } else {
      return;
    }

    const sensitivity = 0.0022;
    this.yaw -= movementX * sensitivity;
    this.pitch -= movementY * sensitivity;

    // Clamp pitch between -85 and +85 degrees
    const maxPitch = Math.PI / 2 - 0.05;
    this.pitch = Math.max(-maxPitch, Math.min(maxPitch, this.pitch));
  }

  update(delta) {
    // 1. Update camera rotation from yaw & pitch (zero-allocation)
    this._euler.set(this.pitch, this.yaw, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(this._euler);

    // 2. Compute movement vectors (zero-allocation)
    const moveSpeed = this.keys.sprint ? 9.5 : 5.2;
    this.direction.z = Number(this.keys.forward) - Number(this.keys.backward);
    this.direction.x = Number(this.keys.right) - Number(this.keys.left);
    this.direction.normalize();

    // Forward & right vectors on XZ plane
    this._forward.set(0, 0, -1).applyAxisAngle(this._axisY, this.yaw);
    this._right.set(1, 0, 0).applyAxisAngle(this._axisY, this.yaw);

    this._moveVector.set(0, 0, 0);
    if (this.direction.z !== 0) this._moveVector.addScaledVector(this._forward, this.direction.z);
    if (this.direction.x !== 0) this._moveVector.addScaledVector(this._right, this.direction.x);

    // Smooth inertia
    const friction = 10.0;
    this.velocity.x -= this.velocity.x * friction * delta;
    this.velocity.z -= this.velocity.z * friction * delta;

    if (this._moveVector.lengthSq() > 0) {
      this.velocity.x += this._moveVector.x * moveSpeed * friction * delta;
      this.velocity.z += this._moveVector.z * moveSpeed * friction * delta;
    }

    // Apply movement
    this.camera.position.x += this.velocity.x * delta;
    this.camera.position.z += this.velocity.z * delta;

    // 3. Gravity and vertical physics
    const groundY = getTerrainHeight(this.camera.position.x, this.camera.position.z) + this.playerHeight;

    if (!this.isGrounded) {
      this.verticalVelocity -= this.gravity * delta;
      this.camera.position.y += this.verticalVelocity * delta;

      if (this.camera.position.y <= groundY) {
        this.camera.position.y = groundY;
        this.verticalVelocity = 0;
        this.isGrounded = true;
      }
    } else {
      // Smoothly stick to ground elevation
      this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, groundY, 0.25);
    }

    // 4. Head bobbing while walking
    const horizontalSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    if (horizontalSpeed > 0.5 && this.isGrounded) {
      this.bobTimer += delta * (this.keys.sprint ? 14 : 9);
      const bobOffset = Math.sin(this.bobTimer) * 0.04;
      this.camera.position.y += bobOffset;
    }

    // 5. Sprint FOV dynamic expansion
    const targetFov = this.keys.sprint && horizontalSpeed > 3.0 ? this.baseFov + 6 : this.baseFov;
    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, delta * 4);
    this.camera.updateProjectionMatrix();
  }
}
