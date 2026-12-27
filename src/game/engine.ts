/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {REGIONS_CATALOG, VEHICLE_CATALOG} from '../shared/constants/catalog';
import type {
  GraphicsQuality,
  MobileInputState,
  TimeOfDay,
  WeatherKind,
} from '../shared/types/game';
import {apiRequest} from '../services/api';
import {mpClient} from '../services/multiplayer';
import {useGameStore} from '../store/useGameStore';
import {ProceduralAudioEngine} from './audio';
import {avoidBuildingOverlap, updateGameCamera, type FreeOrbitState} from './cameras';
import {createInitialVehicleState, stepVehiclePhysics} from './physics';
import {buildCharacterRig, type CharacterRig} from './characters/characterRig';
import {createProceduralTextures} from './textures';
import {createTrafficAndPoliceSystem, type TrafficPoliceSystem} from './traffic';
import {buildVehicleBySpec} from './vehicles/vehicleFactory';
import type {CarRig} from './vehicles/zarafshonS4';
import {buildTashkentDistrict} from './world/tashkentDistrict';
import {resolveStreetName} from './world/worldData';

interface RainSystem {
  points: THREE.Points;
  velocities: Float32Array;
  setMode: (mode: 'off' | 'rain' | 'snow') => void;
  update: (dt: number, cx: number, cz: number) => void;
}

function createRainSystem(): RainSystem {
  const count = 900;
  const positions = new Float32Array(count * 3);
  const velocities = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 90;
    positions[i * 3 + 1] = Math.random() * 28;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 90;
    velocities[i] = 18 + Math.random() * 10;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xaad4ee,
    size: 0.22,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });
  const points = new THREE.Points(geo, mat);
  points.visible = false;
  points.frustumCulled = false;
  let currentMode: 'off' | 'rain' | 'snow' = 'off';

  return {
    points,
    velocities,
    setMode: (mode) => {
      currentMode = mode;
      points.visible = mode !== 'off';
      if (mode === 'snow') {
        mat.color.setHex(0xf4f8ff);
        mat.size = 0.36;
        mat.opacity = 0.78;
      } else if (mode === 'rain') {
        mat.color.setHex(0xaad4ee);
        mat.size = 0.22;
        mat.opacity = 0.58;
      }
    },
    update: (dt, cx, cz) => {
      if (!points.visible) return;
      const isSnow = currentMode === 'snow';
      const attr = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < count; i++) {
        const fallSpeed = isSnow ? velocities[i] * 0.2 : velocities[i];
        let y = attr.getY(i) - fallSpeed * dt;
        let x = attr.getX(i) + (isSnow ? Math.sin(y + i) * 0.9 * dt : 0);
        if (y < 0.2) {
          y = 26 + Math.random() * 6;
          x = cx + (Math.random() - 0.5) * 90;
          attr.setZ(i, cz + (Math.random() - 0.5) * 90);
        }
        attr.setX(i, x);
        attr.setY(i, y);
      }
      attr.needsUpdate = true;
    },
  };
}

function createWaypointBeacon(): {group: THREE.Group; setTarget: (x: number, z: number, colorHex: string) => void; hide: () => void} {
  const group = new THREE.Group();
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x1fc7b6,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.8, 3.8, 32), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.08;
  group.add(ring);

  const pillarMat = new THREE.MeshBasicMaterial({
    color: 0x1fc7b6,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.2, 26, 20, 1, true), pillarMat);
  pillar.position.y = 13;
  group.add(pillar);

  group.visible = false;

  return {
    group,
    setTarget: (x, z, colorHex) => {
      group.visible = true;
      group.position.set(x, 0, z);
      ringMat.color.set(colorHex);
      pillarMat.color.set(colorHex);
    },
    hide: () => {
      group.visible = false;
    },
  };
}

export class OzbekistonDriveEngine {
  private container: HTMLElement;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private fog!: THREE.Fog;
  private isSoftwareGl = false;

  private audio = new ProceduralAudioEngine();
  private carState = createInitialVehicleState();
  private keys = new Set<string>();
  private mobileInput: MobileInputState = {
    throttle: 0,
    brake: 0,
    steer: 0,
    handbrake: false,
    nitro: false,
  };
  private freeOrbit: FreeOrbitState = {
    yaw: 0.45,
    pitch: 0.28,
    distance: 8.2,
    dragging: false,
  };

  private frameId = 0;
  private disposed = false;
  private lastTime = 0;
  private elapsed = 0;
  private telemetryTimer = 0;
  private fpsSamples: number[] = [];
  private signalTimer = 0;
  private pointerX = 0;
  private pointerY = 0;
  private jobSubmitting = false;
  private raceSubmitting = false;

  private textures!: ReturnType<typeof createProceduralTextures>;
  private district!: ReturnType<typeof buildTashkentDistrict>;
  private carRig!: CarRig;
  private playerChar!: CharacterRig;
  private trafficPolice!: TrafficPoliceSystem;
  private rain!: RainSystem;
  private beacon!: ReturnType<typeof createWaypointBeacon>;
  private remoteRigs = new Map<string, CarRig>();
  private remoteSpecIds = new Map<string, string>();
  private lastStateSyncAt = 0;
  private lastSyncedCarId = '';
  private lastSyncedFuel = -1;
  private lastSyncedDamage = -1;
  private pickupSubmitting = false;

  private isOnFoot = false;
  private charX = 0;
  private charZ = 0;
  private charHeading = 0;
  private doorOpenTarget = 0;
  private doorOpenCur = 0;
  private lastCharAppearanceKey = '';

  private lastTimeOfDay: TimeOfDay | null = null;
  private lastWeather: WeatherKind | null = null;
  private lastGraphics: GraphicsQuality | null = null;
  private lastRegionId: string | null = null;
  private lastPaintKey = '';
  private lastSpecId = '';
  private fineSubmitting = false;

  constructor(container: HTMLElement) {
    this.container = container;
    this.init();
  }

  private detectSoftwareGl(): boolean {
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return true;
    }
  }

  private async init(): Promise<void> {
    const store = useGameStore.getState();
    store.setLoading(12, 'Grafika dvigateli ishga tushmoqda');

    this.isSoftwareGl = this.detectSoftwareGl();

    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      store.setWebglError('WebGL ishga tushmadi. Iltimos, zamonaviy brauzerdan foydalaning.');
      return;
    }

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.84;
    this.renderer.setSize(
      this.container.clientWidth || window.innerWidth,
      this.container.clientHeight || window.innerHeight,
    );
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      useGameStore.getState().pushToast('Grafika konteksti tiklanmoqda…', 'warning');
    });

    this.scene = new THREE.Scene();
    this.fog = new THREE.Fog(0x9ab8d6, 95, 365);
    this.scene.fog = this.fog;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.34;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(
      54,
      (this.container.clientWidth || window.innerWidth) /
        Math.max(1, this.container.clientHeight || window.innerHeight),
      0.15,
      900,
    );

    this.hemiLight = new THREE.HemisphereLight(0x76aee6, 0x2f2b22, 0.44);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffe8c0, 1.72);
    this.sunLight.position.set(70, 56, 48);
    this.sunLight.castShadow = !this.isSoftwareGl;
    const shadowRes = this.isSoftwareGl ? 1024 : 2048;
    this.sunLight.shadow.mapSize.set(shadowRes, shadowRes);
    this.sunLight.shadow.radius = 2.6;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 260;
    const sd = 82;
    this.sunLight.shadow.camera.left = -sd;
    this.sunLight.shadow.camera.right = sd;
    this.sunLight.shadow.camera.top = sd;
    this.sunLight.shadow.camera.bottom = -sd;
    this.sunLight.shadow.bias = -0.00035;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    store.setLoading(36, 'Teksturalar yaratilmoqda');
    await new Promise((r) => window.setTimeout(r, 40));
    if (this.disposed) return;

    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());

    store.setLoading(62, 'O‘zbekiston markazi qurilmoqda');
    await new Promise((r) => window.setTimeout(r, 50));
    if (this.disposed) return;

    this.district = buildTashkentDistrict(this.textures);
    this.scene.add(this.district.group);

    store.setLoading(84, 'Avtomobil, trafik va YPX politsiya tayyorlanmoqda');
    await new Promise((r) => window.setTimeout(r, 40));
    if (this.disposed) return;

    const initialSpec = store.getActiveVehicleSpec();
    this.lastSpecId = initialSpec.id;
    this.carRig = buildVehicleBySpec(initialSpec, this.textures, this.isSoftwareGl, true);
    this.carRig.root.position.set(this.carState.x, 0, this.carState.z);
    this.carRig.root.rotation.y = this.carState.heading;
    this.scene.add(this.carRig.root);

    this.playerChar = buildCharacterRig(
      store.user?.appearance || {
        skinTone: '#DFB592',
        hairStyle: 'short',
        hairColor: '#1E1B18',
        outfit: 'casual',
        topColor: '#2456D6',
        pantsColor: '#1B2840',
        shoesColor: '#F4F1E8',
        accessory: 'none',
      },
    );
    this.playerChar.root.visible = false;
    this.scene.add(this.playerChar.root);

    this.trafficPolice = createTrafficAndPoliceSystem(this.textures, this.isSoftwareGl);
    this.scene.add(this.trafficPolice.group);

    this.rain = createRainSystem();
    this.scene.add(this.rain.points);

    this.beacon = createWaypointBeacon();
    this.scene.add(this.beacon.group);

    this.applyAtmosphere(store.settings.timeOfDay, store.settings.weather, store.activeRegionId);
    this.district.setRegionArchitecture(store.activeRegionId);
    this.applyGraphics(store.settings.graphics);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    mpClient.connect();

    store.setLoading(100, 'Tayyor');
    await new Promise((r) => window.setTimeout(r, 220));
    if (this.disposed) return;
    store.setScreen(store.user ? 'menu' : 'auth');

    this.lastTime = performance.now();
    this.tick();
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('wheel', this.onWheel, {passive: true});
  }

  private onResize = (): void => {
    if (this.disposed || !this.renderer) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onBlur = (): void => {
    this.keys.clear();
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    this.audio.unlock();
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) return;

    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }

    const store = useGameStore.getState();
    const isPlaying = store.screen === 'playing' && !store.activeOverlay && !store.isSettingsOpen;

    if (!this.keys.has(code) && isPlaying) {
      if (code === 'KeyC') {
        store.cycleCameraMode();
        this.audio.playClick(true);
      } else if (code === 'KeyE') {
        this.toggleEngine();
      } else if (code === 'KeyF') {
        this.toggleOnFoot();
      } else if (code === 'KeyL') {
        this.toggleHeadlights();
      } else if (code === 'KeyH') {
        this.honk();
      } else if (code === 'KeyR') {
        this.resetCar();
      } else if (code === 'KeyP' || code === 'Tab') {
        e.preventDefault();
        store.setActiveOverlay('phone');
      } else if (code === 'KeyG') {
        store.setActiveOverlay('garage');
      } else if (code === 'KeyB') {
        store.setActiveOverlay('bank');
      } else if (code === 'KeyJ') {
        store.setActiveOverlay('jobs');
      } else if (code === 'KeyM') {
        store.setActiveOverlay('regions');
      } else if (code === 'KeyQ') {
        this.setSignal(this.carState.turnSignal === 'left' ? 'off' : 'left');
      } else if (code === 'KeyZ') {
        this.setSignal(this.carState.turnSignal === 'right' ? 'off' : 'right');
      } else if (code === 'KeyX') {
        this.setSignal(this.carState.turnSignal === 'hazard' ? 'off' : 'hazard');
      } else if (code === 'BracketRight' && store.settings.transmission === 'manual') {
        this.shiftUp();
      } else if (code === 'BracketLeft' && store.settings.transmission === 'manual') {
        this.shiftDown();
      } else if (code === 'Escape') {
        store.setScreen('menu');
      }
    } else if (!this.keys.has(code) && code === 'Escape' && store.activeOverlay) {
      store.setActiveOverlay(null);
    }

    this.keys.add(code);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onPointerDown = (e: PointerEvent): void => {
    this.audio.unlock();
    const store = useGameStore.getState();
    if (store.screen === 'playing' && store.cameraMode === 'free' && !store.activeOverlay) {
      this.freeOrbit.dragging = true;
      this.pointerX = e.clientX;
      this.pointerY = e.clientY;
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.freeOrbit.dragging) return;
    const dx = e.clientX - this.pointerX;
    const dy = e.clientY - this.pointerY;
    this.pointerX = e.clientX;
    this.pointerY = e.clientY;
    const sens = useGameStore.getState().settings.cameraSensitivity || 1;
    this.freeOrbit.yaw -= dx * 0.007 * sens;
    this.freeOrbit.pitch = Math.max(0.08, Math.min(1.15, this.freeOrbit.pitch + dy * 0.005 * sens));
  };

  private onPointerUp = (): void => {
    this.freeOrbit.dragging = false;
  };

  private onWheel = (e: WheelEvent): void => {
    if (useGameStore.getState().cameraMode !== 'free') return;
    this.freeOrbit.distance = Math.max(4.5, Math.min(18, this.freeOrbit.distance + e.deltaY * 0.01));
  };

  public unlockAudio(): void {
    this.audio.unlock();
  }

  public setMobileInput(partial: Partial<MobileInputState>): void {
    Object.assign(this.mobileInput, partial);
  }

  public toggleEngine(): void {
    this.audio.unlock();
    this.carState.engineOn = !this.carState.engineOn;
    this.audio.playClick(this.carState.engineOn);
    useGameStore.getState().pushToast(
      this.carState.engineOn ? 'Dvigatel yoqildi' : 'Dvigatel o‘chirildi',
      this.carState.engineOn ? 'success' : 'info',
      1600,
    );
  }

  public toggleHeadlights(): void {
    this.audio.unlock();
    this.carState.headlightsOn = !this.carState.headlightsOn;
    this.audio.playClick();
  }

  public honk(): void {
    this.audio.unlock();
    this.audio.playHorn();
  }

  public setSignal(sig: 'off' | 'left' | 'right' | 'hazard'): void {
    this.carState.turnSignal = sig;
    this.audio.playClick();
  }

  public shiftUp(): void {
    if (this.carState.gear < 6) {
      this.carState.gear += 1;
      this.audio.playClick(true);
    }
  }

  public shiftDown(): void {
    if (this.carState.gear > -1) {
      this.carState.gear -= 1;
      this.audio.playClick(false);
    }
  }

  public resetCar(): void {
    this.carState = createInitialVehicleState();
    this.trafficPolice?.clearWanted();
    this.audio.playClick();
    useGameStore.getState().pushToast('Avtomobil Amir Temur shoh ko‘chasiga tiklandi', 'info', 2000);
  }

  public payPoliceFineVoluntary(): void {
    if (!this.trafficPolice || this.trafficPolice.wantedLevel <= 0) return;
    const stars = this.trafficPolice.wantedLevel;
    this.carState.vx = 0;
    this.carState.vz = 0;
    this.trafficPolice.clearWanted();
    this.submitPoliceFine(stars, true);
  }

  private submitPoliceFine(stars: number, voluntary: boolean): void {
    const store = useGameStore.getState();
    if (!store.user) {
      store.pushToast(
        voluntary ? 'YPX to‘xtatdi. Ogohlantirish bilan qo‘yib yuborildingiz!' : 'YPX ushladi! Mehmon rejimida ogohlantirish.',
        'warning',
        3400,
      );
      return;
    }
    if (this.fineSubmitting) return;
    this.fineSubmitting = true;
    apiRequest<{user: ReturnType<typeof useGameStore.getState>['user']; fineUzs: number}>(
      '/api/police/fine',
      {method: 'POST', body: JSON.stringify({wantedLevel: stars, voluntary})},
    )
      .then((res) => {
        if (res.user) store.setUser(res.user);
        store.pushToast(
          voluntary
            ? `Ixtiyoriy to‘xtash: -${res.fineUzs.toLocaleString('uz-UZ')} so‘m (chegirma)`
            : `YPX jarima: -${res.fineUzs.toLocaleString('uz-UZ')} so‘m (${stars}★)`,
          'warning',
          3800,
        );
      })
      .catch((err) => store.pushToast(err.message, 'danger'))
      .finally(() => {
        this.fineSubmitting = false;
      });
  }

  private applyAtmosphere(time: TimeOfDay, weather: WeatherKind, regionId: string): void {
    const region = REGIONS_CATALOG.find((r) => r.id === regionId) || REGIONS_CATALOG[0];
    const isCloudy = weather === 'cloudy' || weather === 'rain' || weather === 'snow' || weather === 'fog';
    const presets: Record<
      TimeOfDay,
      {bg: number; horizon: number; fog: number; sun: number; sunInt: number; sunPos: [number, number, number]; hemiSky: number; hemiGround: number; hemiInt: number; lamps: number; windows: number}
    > = {
      morning: {
        bg: isCloudy ? 0x52657d : 0x3b6ca8,
        horizon: isCloudy ? 0x7e92a8 : 0xe4aa7a,
        fog: isCloudy ? 0x728499 : 0xbfa896,
        sun: 0xffd096,
        sunInt: isCloudy ? 0.85 : 1.5,
        sunPos: [95, 36, 40],
        hemiSky: 0x8bb6e2,
        hemiGround: 0x3b3026,
        hemiInt: 0.4,
        lamps: 0.15,
        windows: 0.05,
      },
      day: {
        bg: isCloudy ? 0x546880 : 0x2862a8,
        horizon: isCloudy ? 0x8292a6 : 0xa0c2e0,
        fog: isCloudy ? 0x78889c : 0x9ab8d6,
        sun: 0xffe8c0,
        sunInt: isCloudy ? 0.98 : 1.72,
        sunPos: [62, 92, 48],
        hemiSky: 0x76aee6,
        hemiGround: 0x2f2b22,
        hemiInt: 0.44,
        lamps: 0.0,
        windows: 0.0,
      },
      evening: {
        bg: isCloudy ? 0x202a3f : 0x162442,
        horizon: isCloudy ? 0x434e64 : 0xd47d4e,
        fog: isCloudy ? 0x333f54 : region.fogColorEvening,
        sun: 0xffa860,
        sunInt: isCloudy ? 0.65 : 1.28,
        sunPos: [-90, 26, -32],
        hemiSky: 0x4c6b9c,
        hemiGround: 0x221f2a,
        hemiInt: 0.36,
        lamps: 1.85,
        windows: 0.9,
      },
      night: {
        bg: 0x070d19,
        horizon: 0x15223b,
        fog: 0x0c1526,
        sun: 0x6f95c9,
        sunInt: 0.44,
        sunPos: [-45, 72, -55],
        hemiSky: 0x1f3457,
        hemiGround: 0x0c121c,
        hemiInt: 0.3,
        lamps: 2.35,
        windows: 1.25,
      },
    };

    const p = presets[time];
    this.scene.background = new THREE.Color(p.bg);
    this.scene.environmentIntensity = time === 'night' ? 0.2 : time === 'evening' ? 0.28 : 0.34;
    this.fog.color.setHex(weather === 'fog' ? 0x7b8899 : p.fog);
    this.fog.near = weather === 'fog' ? 28 : weather === 'rain' || weather === 'snow' ? 52 : isCloudy ? 76 : 95;
    this.fog.far = weather === 'fog' ? 140 : weather === 'rain' || weather === 'snow' ? 225 : 365;

    this.sunLight.color.setHex(p.sun);
    this.sunLight.intensity = p.sunInt;
    this.sunLight.position.set(...p.sunPos);
    this.hemiLight.color.setHex(p.hemiSky);
    this.hemiLight.groundColor.setHex(p.hemiGround);
    this.hemiLight.intensity = p.hemiInt;

    this.district.skyDome.setPalette(
      p.bg,
      weather === 'fog' ? 0x8996a6 : p.horizon,
      p.sun,
      p.sunPos,
      weather === 'clear' ? 0.26 : weather === 'fog' ? 0.08 : 0.45,
    );
    this.district.setRegionArchitecture(regionId);

    for (const m of this.district.lampBulbMaterials) m.emissiveIntensity = p.lamps;
    for (const m of this.district.windowEmissiveMaterials) m.emissiveIntensity = p.windows;

    this.rain.setMode(weather === 'rain' ? 'rain' : weather === 'snow' ? 'snow' : 'off');
    this.district.setWetness(weather === 'rain' ? 1 : weather === 'snow' ? 0.45 : 0);
    this.lastTimeOfDay = time;
    this.lastWeather = weather;
    this.lastRegionId = regionId;
  }

  private applyGraphics(q: GraphicsQuality): void {
    const dprCap = this.isSoftwareGl
      ? 1
      : q === 'low'
        ? 0.85
        : q === 'medium'
          ? 1.15
          : q === 'high'
            ? Math.min(window.devicePixelRatio, 1.65)
            : Math.min(window.devicePixelRatio, 2);
    this.renderer.setPixelRatio(dprCap);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && q !== 'low';
    this.sunLight.castShadow = !this.isSoftwareGl && q !== 'low';
    this.lastGraphics = q;
  }

  private syncRemoteCars(dt: number): void {
    const remoteList = useGameStore.getState().remotePlayers;
    const activeIds = new Set(remoteList.map((p) => p.id));

    for (const [id, rig] of this.remoteRigs.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(rig.root);
        this.remoteRigs.delete(id);
        this.remoteSpecIds.delete(id);
      }
    }

    const lerpA = 1 - Math.exp(-8 * dt);
    for (const p of remoteList) {
      const targetSpecId = p.specId || 'zarafshon-s4';
      const existingSpecId = this.remoteSpecIds.get(p.id);
      let rig = this.remoteRigs.get(p.id);

      if (!rig || existingSpecId !== targetSpecId) {
        if (rig) this.scene.remove(rig.root);
        const baseSpec = VEHICLE_CATALOG.find((v) => v.id === targetSpecId) || VEHICLE_CATALOG[0];
        rig = buildVehicleBySpec({...baseSpec, bodyColor: p.color}, this.textures, this.isSoftwareGl, false);
        rig.root.position.set(p.x, 0, p.z);
        rig.root.rotation.y = p.heading;
        this.scene.add(rig.root);
        this.remoteRigs.set(p.id, rig);
        this.remoteSpecIds.set(p.id, targetSpecId);
      } else {
        rig.root.position.x += (p.x - rig.root.position.x) * lerpA;
        rig.root.position.z += (p.z - rig.root.position.z) * lerpA;
        rig.root.rotation.y = p.heading;
      }

      rig.setAppearance(p.color, p.rimStyle || 'standard');
      rig.setTuning?.({
        spoiler: p.spoilerStyle || 'none',
        lowered: p.lowered || 0,
        turbo: Boolean(p.turboInstalled),
      });
      rig.setLights(true, false, false, false);
    }
  }

  private checkActiveObjectives(): void {
    const store = useGameStore.getState();
    const job = store.activeJob;
    const race = store.activeRace;

    if (race) {
      const cp = race.checkpoints[race.nextIndex];
      if (cp) {
        this.beacon.setTarget(cp.x, cp.z, '#E9B44C');
        const dist = Math.hypot(this.carState.x - cp.x, this.carState.z - cp.z);
        if (this.carState.isDrifting) {
          store.setActiveRace({...race, driftScore: race.driftScore + 1});
        }
        if (dist < 10.5) {
          this.audio.playClick(true);
          if (race.nextIndex + 1 >= race.checkpoints.length) {
            if (!this.raceSubmitting) {
              this.raceSubmitting = true;
              const elapsedSec = (Date.now() - race.startedAtMs) / 1000;
              store.setActiveRace(null);
              this.beacon.hide();
              apiRequest<{user: ReturnType<typeof useGameStore.getState>['user']; rewardUzs: number}>(
                '/api/races/finish',
                {
                  method: 'POST',
                  body: JSON.stringify({
                    raceId: race.raceId,
                    elapsedSec,
                    driftScore: race.driftScore,
                  }),
                },
              )
                .then((res) => {
                  if (res.user) store.setUser(res.user);
                  store.pushToast(
                    `${race.title} yakunlandi! +${res.rewardUzs.toLocaleString('uz-UZ')} so‘m`,
                    'success',
                    3600,
                  );
                })
                .catch((err) => store.pushToast(err.message, 'danger'))
                .finally(() => {
                  this.raceSubmitting = false;
                });
            }
          } else {
            store.setActiveRace({...race, nextIndex: race.nextIndex + 1});
          }
        }
      }
      return;
    }

    if (job) {
      const tx = job.stage === 'to_pickup' ? job.pickupX : job.dropoffX;
      const tz = job.stage === 'to_pickup' ? job.pickupZ : job.dropoffZ;
      this.beacon.setTarget(tx, tz, job.stage === 'to_pickup' ? '#1FC7B6' : '#4CD98A');
      const dist = Math.hypot(this.carState.x - tx, this.carState.z - tz);
      if (dist < 8.5 && this.carState.speedKmh < 45) {
        if (job.stage === 'to_pickup') {
          if (!this.pickupSubmitting) {
            this.pickupSubmitting = true;
            this.audio.playClick(true);
            store.setActiveJob({...job, stage: 'to_dropoff'});
            store.pushToast(`Yo‘lovchi/yuk olindi! Manzil: ${job.dropoffLabel}`, 'info', 3000);
            if (store.user) {
              apiRequest('/api/jobs/pickup', {
                method: 'POST',
                body: JSON.stringify({jobId: job.id}),
              })
                .catch(() => undefined)
                .finally(() => {
                  this.pickupSubmitting = false;
                });
            } else {
              this.pickupSubmitting = false;
            }
          }
        } else if (!this.jobSubmitting) {
          this.jobSubmitting = true;
          apiRequest<{user: ReturnType<typeof useGameStore.getState>['user']; rewardUzs: number}>(
            '/api/jobs/complete',
            {method: 'POST', body: JSON.stringify({jobId: job.id})},
          )
            .then((res) => {
              if (res.user) store.setUser(res.user);
              store.setActiveJob(null);
              this.beacon.hide();
              store.pushToast(
                `Buyurtma bajarildi! +${res.rewardUzs.toLocaleString('uz-UZ')} so‘m`,
                'success',
                3800,
              );
            })
            .catch((err) => store.pushToast(err.message, 'danger'))
            .finally(() => {
              this.jobSubmitting = false;
            });
        }
      }
      return;
    }

    this.beacon.hide();
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;

    const store = useGameStore.getState();
    const {settings, screen, cameraMode, activeRegionId} = store;
    const activeSpec = store.getActiveVehicleSpec();
    const ownedCar = store.user?.vehicles.find((v) => v.instanceId === store.user?.activeVehicleId);

    // Swap 3D vehicle silhouette when player selects a different car category/model
    if (activeSpec.id !== this.lastSpecId) {
      this.scene.remove(this.carRig.root);
      this.carRig = buildVehicleBySpec(activeSpec, this.textures, this.isSoftwareGl, true);
      this.scene.add(this.carRig.root);
      this.lastSpecId = activeSpec.id;
      this.lastPaintKey = '';
    }

    // Restore saved fuel/damage when switching active owned vehicle
    if (ownedCar && ownedCar.instanceId !== this.lastSyncedCarId) {
      this.lastSyncedCarId = ownedCar.instanceId;
      this.carState.fuel = Math.max(0, Math.min(100, ownedCar.fuel));
      this.carState.damage = Math.max(0, Math.min(100, ownedCar.damage));
      this.lastSyncedFuel = Math.round(this.carState.fuel);
      this.lastSyncedDamage = Math.round(this.carState.damage);
    }

    const paintKey = `${activeSpec.bodyColor}:${ownedCar?.rimStyle || 'standard'}:${ownedCar?.spoilerStyle || 'none'}:${ownedCar?.lowered || 0}:${ownedCar?.turboInstalled ? 1 : 0}`;
    if (paintKey !== this.lastPaintKey) {
      this.carRig.setAppearance(activeSpec.bodyColor, ownedCar?.rimStyle || 'standard');
      this.carRig.setTuning?.({
        spoiler: ownedCar?.spoilerStyle || (activeSpec.category === 'sport' ? 'gt' : activeSpec.category === 'daily' || activeSpec.category === 'electric' ? 'lip' : 'none'),
        lowered: ownedCar?.lowered || 0,
        turbo: Boolean(ownedCar?.turboInstalled),
      });
      this.lastPaintKey = paintKey;
    }

    if (
      settings.timeOfDay !== this.lastTimeOfDay ||
      settings.weather !== this.lastWeather ||
      activeRegionId !== this.lastRegionId
    ) {
      this.applyAtmosphere(settings.timeOfDay, settings.weather, activeRegionId);
    }
    if (settings.graphics !== this.lastGraphics) {
      this.applyGraphics(settings.graphics);
    }

    this.audio.setVolumes(settings.audioMaster, settings.audioEngine, settings.audioSfx, settings.audioMuted);

    const isPlaying = screen === 'playing' && !store.activeOverlay && !store.isSettingsOpen && !store.upcomingModal;

    let throttle = this.mobileInput.throttle;
    let brake = this.mobileInput.brake;
    let steer = this.mobileInput.steer;
    let handbrake = this.mobileInput.handbrake;
    let nitro = this.mobileInput.nitro;

    // Sync player character appearance if edited in CharacterCreator
    const curApp = store.user?.appearance;
    if (curApp) {
      const aKey = JSON.stringify(curApp);
      if (aKey !== this.lastCharAppearanceKey) {
        this.playerChar.updateAppearance(curApp);
        this.lastCharAppearanceKey = aKey;
      }
    }

    let charSpeedNorm = 0;
    if (isPlaying && !this.isOnFoot) {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) throttle = Math.max(throttle, 1);
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) brake = Math.max(brake, 1);
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) steer -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) steer += 1;
      steer = Math.max(-1, Math.min(1, steer * (settings.steerSensitivity || 1)));
      if (this.keys.has('Space')) handbrake = true;
      if (this.keys.has('KeyN') || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) nitro = true;
    } else {
      throttle = 0;
      brake = 0;
      steer = 0;
      handbrake = this.isOnFoot;
      nitro = false;
    }

    if (isPlaying && this.isOnFoot) {
      let moveZ = 0;
      let moveX = 0;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveZ -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveZ += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveX -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveX += 1;
      const len = Math.hypot(moveX, moveZ);
      const running = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
      if (len > 0.05) {
        const speed = running ? 6.8 : 3.6;
        const nx = moveX / len;
        const nz = moveZ / len;
        this.charX = Math.max(-185, Math.min(185, this.charX + nx * speed * dt));
        this.charZ = Math.max(-185, Math.min(185, this.charZ + nz * speed * dt));
        const targetYaw = Math.atan2(-nx, -nz);
        let dYaw = targetYaw - this.charHeading;
        while (dYaw > Math.PI) dYaw -= Math.PI * 2;
        while (dYaw < -Math.PI) dYaw += Math.PI * 2;
        this.charHeading += dYaw * Math.min(1, dt * 11);
        charSpeedNorm = running ? 1.0 : 0.55;
      }
      this.playerChar.root.visible = true;
      this.playerChar.root.position.set(this.charX, 0, this.charZ);
      this.playerChar.root.rotation.y = this.charHeading;
      this.playerChar.setWalkCycle(charSpeedNorm, dt, this.elapsed);
    } else {
      this.playerChar.root.visible = false;
    }

    // Smooth swinging driver door animation
    this.doorOpenCur += (this.doorOpenTarget - this.doorOpenCur) * Math.min(1, dt * 7);
    this.carRig.setDoorOpen?.(this.doorOpenCur);
    this.carRig.setDriverVisible?.(!this.isOnFoot);

    stepVehiclePhysics(
      this.carState,
      {throttle, brake, steer, handbrake, nitro},
      activeSpec,
      this.district.colliders,
      dt,
      {
        transmission: settings.transmission,
        absEnabled: settings.absEnabled,
        espEnabled: settings.espEnabled,
        weather: settings.weather === 'snow' ? 'rain' : settings.weather === 'fog' ? 'cloudy' : settings.weather,
      },
    );

    if (this.carState.lastImpactStrength > 0.22) {
      this.audio.playImpact(this.carState.lastImpactStrength);
    }

    this.carRig.root.position.set(this.carState.x, 0, this.carState.z);
    this.carRig.root.rotation.y = this.carState.heading;
    this.carRig.chassis.rotation.x = this.carState.pitch;
    this.carRig.chassis.rotation.z = this.carState.roll;

    this.carRig.wheelPivots.fl.rotation.y = -this.carState.steerAngle;
    this.carRig.wheelPivots.fr.rotation.y = -this.carState.steerAngle;
    this.carRig.wheelMeshes.fl.rotation.x = -this.carState.wheelSpin;
    this.carRig.wheelMeshes.fr.rotation.x = -this.carState.wheelSpin;
    this.carRig.wheelMeshes.rl.rotation.x = -this.carState.wheelSpin;
    this.carRig.wheelMeshes.rr.rotation.x = -this.carState.wheelSpin;
    this.carRig.steeringWheel.rotation.z = -this.carState.steerAngle * 3.1;

    this.signalTimer += dt;
    const blinkOn = Math.floor(this.signalTimer * 2.2) % 2 === 0;
    const sigL = (this.carState.turnSignal === 'left' || this.carState.turnSignal === 'hazard') && blinkOn;
    const sigR = (this.carState.turnSignal === 'right' || this.carState.turnSignal === 'hazard') && blinkOn;

    this.carRig.setLights(this.carState.headlightsOn, this.carState.brakingVisual, sigL, sigR);
    this.carRig.setNitro(this.carState.nitroActive, 1);

    if (this.sunLight.castShadow) {
      this.sunLight.target.position.set(this.carState.x, 0, this.carState.z);
      const offX = settings.timeOfDay === 'evening' ? -90 : settings.timeOfDay === 'night' ? -45 : 65;
      const offY = settings.timeOfDay === 'evening' ? 30 : 88;
      this.sunLight.position.set(this.carState.x + offX, offY, this.carState.z + 42);
    }

    for (let i = 0; i < this.district.fountainRings.length; i++) {
      const ring = this.district.fountainRings[i];
      const phase = (this.elapsed * 0.45 + i * 0.5) % 1;
      const scale = 0.35 + phase * 1.15;
      ring.scale.set(scale, scale, 1);
      (ring.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * 0.52;
    }

    this.district.skyDome.update(dt, this.isOnFoot ? this.charX : this.carState.x, this.isOnFoot ? this.charZ : this.carState.z);
    this.district.updatePedestrians(dt, settings.pedestriansEnabled);
    this.district.updateTrafficLights(this.elapsed);
    this.rain.update(dt, this.isOnFoot ? this.charX : this.carState.x, this.isOnFoot ? this.charZ : this.carState.z);

    this.trafficPolice.update(
      dt,
      this.elapsed,
      this.carState.x,
      this.carState.z,
      this.carState.speedKmh,
      this.carState.isDrifting,
      settings.timeOfDay === 'evening' || settings.timeOfDay === 'night',
      settings.trafficEnabled,
      settings.policeEnabled,
      isPlaying && !this.isOnFoot,
      (lvl, reason) => {
        if (reason) store.pushToast(`${reason} (${lvl}★)`, 'warning', 3200);
      },
      (stars) => {
        this.carState.vx = 0;
        this.carState.vz = 0;
        this.submitPoliceFine(stars, false);
      },
      () => {
        store.pushToast('Politsiyadan qochib qutuldingiz!', 'success', 3000);
      },
      (pushX, pushZ, strength) => {
        this.carState.vx += pushX;
        this.carState.vz += pushZ;
        this.carState.damage = Math.min(100, this.carState.damage + strength * 8);
        this.audio.playImpact(strength);
      },
    );

    const sirenProx =
      this.trafficPolice.wantedLevel > 0 && settings.sirenEnabled && screen === 'playing'
        ? Math.max(0, 1 - this.trafficPolice.nearestPoliceDist / 90)
        : 0;
    this.audio.updateSiren(sirenProx > 0.02, sirenProx, dt);

    this.syncRemoteCars(dt);
    if (screen === 'playing') {
      this.checkActiveObjectives();
      mpClient.sendMove(
        this.isOnFoot ? this.charX : this.carState.x,
        this.isOnFoot ? this.charZ : this.carState.z,
        this.isOnFoot ? this.charHeading : this.carState.heading,
        this.isOnFoot ? 0 : this.carState.speedKmh,
        activeSpec.bodyColor,
        activeRegionId,
        {
          specId: activeSpec.id,
          rimStyle: ownedCar?.rimStyle || 'standard',
          spoilerStyle: ownedCar?.spoilerStyle || 'none',
          lowered: ownedCar?.lowered || 0,
          turboInstalled: Boolean(ownedCar?.turboInstalled),
        },
      );

      // Persist fuel & damage periodically to server when logged in
      if (store.user && ownedCar && this.elapsed - this.lastStateSyncAt > 15) {
        const curFuel = Math.round(this.carState.fuel);
        const curDmg = Math.round(this.carState.damage);
        if (Math.abs(curFuel - this.lastSyncedFuel) >= 2 || Math.abs(curDmg - this.lastSyncedDamage) >= 2) {
          this.lastStateSyncAt = this.elapsed;
          this.lastSyncedFuel = curFuel;
          this.lastSyncedDamage = curDmg;
          apiRequest('/api/vehicles/state', {
            method: 'POST',
            body: JSON.stringify({instanceId: ownedCar.instanceId, fuel: curFuel, damage: curDmg}),
          }).catch(() => undefined);
        }
      }
    }

    if (this.isOnFoot && screen === 'playing') {
      const fx = -Math.sin(this.charHeading);
      const fz = -Math.cos(this.charHeading);
      const targetPos = new THREE.Vector3(this.charX - fx * 4.8, 2.55, this.charZ - fz * 4.8);
      avoidBuildingOverlap(this.charX, this.charZ, targetPos, this.district.colliders, 0.75);
      this.camera.position.lerp(targetPos, Math.min(1, dt * 6));
      this.camera.lookAt(this.charX + fx * 2.5, 1.28, this.charZ + fz * 2.5);
    } else {
      updateGameCamera(
        this.camera,
        this.carState,
        cameraMode,
        screen !== 'playing' || store.activeOverlay === 'garage',
        this.elapsed,
        dt,
        this.freeOrbit,
        settings.reducedMotion,
        this.district.colliders,
      );
    }

    this.audio.update(
      this.carState.engineOn,
      this.carState.rpm,
      activeSpec.redlineRpm,
      throttle,
      this.carState.driftAmount,
      this.carState.nitroActive,
      screen !== 'playing',
    );

    this.renderer.render(this.scene, this.camera);

    this.fpsSamples.push(1 / dt);
    if (this.fpsSamples.length > 20) this.fpsSamples.shift();
    this.telemetryTimer += dt;
    if (this.telemetryTimer >= 0.08) {
      this.telemetryTimer = 0;
      const avgFps = Math.round(
        this.fpsSamples.reduce((a, b) => a + b, 0) / Math.max(1, this.fpsSamples.length),
      );
      const regionName = REGIONS_CATALOG.find((r) => r.id === activeRegionId)?.name || 'Toshkent shahri';
      store.setTelemetry({
        speedKmh: Math.round(this.carState.speedKmh),
        rpm: Math.round(this.carState.rpm),
        maxRpm: activeSpec.redlineRpm,
        gear: this.carState.gear,
        fuel: Math.round(this.carState.fuel),
        nitro: Math.round(this.carState.nitro),
        damage: Math.round(this.carState.damage),
        engineOn: this.carState.engineOn,
        headlightsOn: this.carState.headlightsOn,
        handbrakeOn: this.carState.handbrakeOn,
        absActive: this.carState.absActive,
        espActive: this.carState.espActive,
        turboBoost: this.carState.turboBoost,
        nitroActive: this.carState.nitroActive,
        turnSignal: this.carState.turnSignal,
        isDrifting: this.carState.isDrifting,
        wantedLevel: this.trafficPolice.wantedLevel,
        policeDistanceM: this.trafficPolice.nearestPoliceDist,
        policeArrestProgress: this.trafficPolice.arrestProgress,
        policeEscapeProgress: this.trafficPolice.escapeProgress,
        isOnFoot: this.isOnFoot,
        nearCar: Math.hypot(this.charX - this.carState.x, this.charZ - this.carState.z) < 5.5,
        activeBlips: this.trafficPolice.blips,
        x: this.isOnFoot ? this.charX : this.carState.x,
        z: this.isOnFoot ? this.charZ : this.carState.z,
        heading: this.isOnFoot ? this.charHeading : this.carState.heading,
        steerAngle: this.carState.steerAngle,
        districtLabel: regionName,
        streetLabel: resolveStreetName(this.isOnFoot ? this.charX : this.carState.x, this.isOnFoot ? this.charZ : this.carState.z),
        fps: avgFps,
      });
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    mpClient.disconnect();
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    if (this.renderer?.domElement) {
      this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
      this.renderer.domElement.removeEventListener('wheel', this.onWheel);
    }
    this.audio.dispose();
    this.playerChar?.dispose();
    this.trafficPolice?.dispose();
    this.district?.dispose();
    this.textures?.dispose();
    this.renderer?.dispose();
    if (this.renderer?.domElement?.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }

  public toggleOnFoot(): void {
    const store = useGameStore.getState();
    if (!this.isOnFoot) {
      if (this.carState.speedKmh > 18) {
        store.pushToast('Mashinadan tushish uchun avval to‘xtang!', 'warning', 2200);
        return;
      }
      this.isOnFoot = true;
      this.carState.vx = 0;
      this.carState.vz = 0;
      const sideX = -Math.cos(this.carState.heading);
      const sideZ = Math.sin(this.carState.heading);
      this.charX = this.carState.x + sideX * 2.0;
      this.charZ = this.carState.z + sideZ * 2.0;
      this.charHeading = this.carState.heading;
      this.doorOpenTarget = 1;
      window.setTimeout(() => {
        if (this.isOnFoot) this.doorOpenTarget = 0;
      }, 1100);
      this.audio.playClick(true);
      store.pushToast('Piyoda rejim! WASD — yurish, Shift — yugurish, F — mashinaga o‘tirish.', 'info', 2800);
    } else {
      const dist = Math.hypot(this.charX - this.carState.x, this.charZ - this.carState.z);
      if (dist > 6.5) {
        store.pushToast('Mashinaga yaqinroq boring!', 'warning', 2000);
        return;
      }
      this.isOnFoot = false;
      this.doorOpenTarget = 1;
      window.setTimeout(() => {
        if (!this.isOnFoot) this.doorOpenTarget = 0;
      }, 900);
      this.audio.playClick(false);
    }
  }
}
