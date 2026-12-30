/* ============================================================================
   VOLUMETRIC 3D ISOMETRIC DIORAMA & KENNEY CC0 GLTF ENGINE (diorama-3d.js v2)
   Built on Three.js r188 + GLTFLoader + SkeletonUtils (100% Offline & file:// Safe)
   - Height-clamped proportional Kenney 3D props (zero oversized pillars)
   - True 3D Volumetric Sakura Blossom Trees & East Asian Flared Pavilion Roofs
   - Open-Deck 3D Flagship Galleon Hull + Separated Starboard Ghost Galleon Boss
   - Zero foreground occlusion + 3D recessed window sills & L-wall Shoji rooms
   ============================================================================ */
(function () {
  'use strict';

  const THREE = window.THREE;
  const { GLTFLoader, SkeletonUtils } = window.THREE_ADDONS;

  const TILE = 1.18;
  const BUILD_SIZE = 6;
  const ISO_ELEV = Math.atan(1 / Math.sqrt(2));

  function b64ToArrayBuffer(b64) {
    const bin = atob(b64);
    const len = bin.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  }

  function gridToWorld(gx, gy) {
    return {
      x: (gx - 2.5) * TILE,
      z: (gy - 2.5) * TILE
    };
  }

  function worldToGrid(wx, wz) {
    return {
      gx: Math.round(wx / TILE + 2.5),
      gy: Math.round(wz / TILE + 2.5)
    };
  }

  const FLOOR_TEX_CACHE = {};
  function getFloorTexture(style, variant = 0) {
    const key = `${style}_${variant}`;
    if (FLOOR_TEX_CACHE[key]) return FLOOR_TEX_CACHE[key];

    const cvs = document.createElement('canvas');
    cvs.width = 128;
    cvs.height = 128;
    const ctx = cvs.getContext('2d');

    if (style === 'tatami') {
      ctx.fillStyle = variant ? '#a8cc64' : '#b5d971';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      for (let y = 0; y < 128; y += 4) ctx.fillRect(0, y, 128, 2);
      ctx.strokeStyle = '#3d6329';
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, 118, 118);
    } else if (style === 'pastry') {
      ctx.fillStyle = '#fff9f0';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = variant ? '#f7cfa8' : '#fce0c5';
      ctx.fillRect(0, 0, 64, 64);
      ctx.fillRect(64, 64, 64, 64);
      ctx.strokeStyle = '#debda0';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, 124, 124);
    } else if (style === 'manga') {
      ctx.fillStyle = variant ? '#dba160' : '#e6ae6e';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#b0763c';
      for (let x = 0; x < 128; x += 32) {
        ctx.fillRect(x, 0, 3, 128);
        ctx.fillRect(x + 3, (x * 2) % 128, 29, 3);
      }
    } else if (style === 'mall') {
      ctx.fillStyle = variant ? '#eaf1f8' : '#f7fbff';
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = '#c8d6e5';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, 124, 124);
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(18, 110);
      ctx.lineTo(110, 18);
      ctx.stroke();
    } else if (style === 'changan') {
      ctx.fillStyle = variant ? '#aeb7c2' : '#bcc5d0';
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = '#7c8692';
      ctx.lineWidth = 5;
      ctx.strokeRect(2, 2, 124, 124);
      ctx.strokeRect(20, 20, 88, 88);
    } else if (style === 'pirate') {
      ctx.fillStyle = variant ? '#c28340' : '#cf914e';
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = '#7a4a1c';
      for (let y = 0; y < 128; y += 26) ctx.fillRect(0, y, 128, 3);
      ctx.fillStyle = '#ffd970';
      [[14, 12], [112, 12], [14, 64], [112, 64]].forEach(([nx, ny]) => ctx.fillRect(nx, ny, 5, 5));
    } else {
      ctx.fillStyle = '#dcd0b8';
      ctx.fillRect(0, 0, 128, 128);
    }

    const tex = new THREE.CanvasTexture(cvs);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    FLOOR_TEX_CACHE[key] = tex;
    return tex;
  }

  /* Custom Sculpted 3D Volumetric Sakura / Peony Blossom Tree */
  function createBlossomTree3D(height = 1.45, cMain = '#ff9ebb', cLight = '#ffd1e1', cDeep = '#eb6b92') {
    const g = new THREE.Group();
    const barkMat = new THREE.MeshStandardMaterial({ color: '#613920', roughness: 0.86 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.07 * height, 0.12 * height, 0.52 * height, 8), barkMat);
    trunk.position.y = 0.26 * height;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    g.add(trunk);

    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.04 * height, 0.06 * height, 0.34 * height, 6), barkMat);
    b1.position.set(-0.1 * height, 0.48 * height, 0.05 * height);
    b1.rotation.z = 0.5;
    b1.castShadow = true;
    g.add(b1);

    const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.04 * height, 0.06 * height, 0.32 * height, 6), barkMat);
    b2.position.set(0.11 * height, 0.47 * height, -0.06 * height);
    b2.rotation.z = -0.48;
    b2.castShadow = true;
    g.add(b2);

    const mMain = new THREE.MeshStandardMaterial({ color: cMain, roughness: 0.68 });
    const mLight = new THREE.MeshStandardMaterial({ color: cLight, roughness: 0.65 });
    const mDeep = new THREE.MeshStandardMaterial({ color: cDeep, roughness: 0.72 });

    const puffs = [
      [0, 0.76, 0, 0.32, mLight],
      [-0.2, 0.64, 0.12, 0.25, mMain],
      [0.22, 0.65, -0.1, 0.25, mMain],
      [0.12, 0.62, 0.18, 0.22, mDeep],
      [-0.14, 0.63, -0.17, 0.23, mDeep],
      [0.02, 0.86, 0.04, 0.22, mLight]
    ];
    puffs.forEach(([px, py, pz, rad, mat]) => {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(rad * height, 1), mat);
      m.position.set(px * height, py * height, pz * height);
      m.scale.y = 0.78;
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    });
    return g;
  }

  /* Custom Sculpted 3D Tiered East Asian Hip-and-Gable Flared Roof (歇山飞檐瓦顶) */
  function createEastAsianRoof3D(width = 1.15, depth = 1.05, tileHex = '#c93b2b', goldHex = '#ffd257') {
    const g = new THREE.Group();
    const tileMat = new THREE.MeshStandardMaterial({ color: tileHex, roughness: 0.58 });
    const eaveMat = new THREE.MeshStandardMaterial({ color: '#4a2816', roughness: 0.75 });
    const goldMat = new THREE.MeshStandardMaterial({ color: goldHex, roughness: 0.32, metalness: 0.55 });

    const lower = new THREE.Mesh(new THREE.BoxGeometry(width, 0.09, depth), tileMat);
    lower.position.y = 0.045;
    lower.castShadow = true;
    g.add(lower);

    // Upturned flying corner eaves
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.16), goldMat);
      tip.position.set(sx * (width / 2 + 0.03), 0.09, sz * (depth / 2 + 0.03));
      tip.rotation.z = -sx * 0.28;
      tip.rotation.x = sz * 0.28;
      g.add(tip);
    });

    const mid = new THREE.Mesh(new THREE.BoxGeometry(width * 0.74, 0.11, depth * 0.74), tileMat);
    mid.position.y = 0.14;
    mid.castShadow = true;
    g.add(mid);

    const upper = new THREE.Mesh(new THREE.BoxGeometry(width * 0.46, 0.1, depth * 0.46), eaveMat);
    upper.position.y = 0.24;
    upper.castShadow = true;
    g.add(upper);

    const ridge = new THREE.Mesh(new THREE.BoxGeometry(width * 0.52, 0.07, 0.1), goldMat);
    ridge.position.y = 0.31;
    g.add(ridge);

    return g;
  }

  class DioramaEngine {
    constructor() {
      this.templates = {};
      this.ready = false;
      this.pixelMode = false;

      this.canvas = document.getElementById('webgl-stage');
      this.overlay = document.getElementById('hud-overlay-canvas');
      this.octx = this.overlay ? this.overlay.getContext('2d') : null;

      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        alpha: false,
        preserveDrawingBuffer: true
      });
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.12;
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color('#9ad7ff');
      this.scene.fog = new THREE.FogExp2('#b8e3ff', 0.014);

      this.frustumSize = 11.0;
      this.camera = new THREE.OrthographicCamera(-8, 8, 5, -5, 0.5, 90);
      this.yawStep = 0;
      this.currentYaw = Math.PI / 4;
      this.targetYaw = Math.PI / 4;
      this.currentZoom = 1.0;
      this.targetZoom = 1.0;
      this.camDist = 26;

      this._setupLights();

      this.worldGroup = new THREE.Group();
      this.facGroup = new THREE.Group();
      this.actorGroup = new THREE.Group();
      this.fxGroup = new THREE.Group();
      this.ghostGroup = new THREE.Group();
      this.scene.add(this.worldGroup, this.facGroup, this.actorGroup, this.fxGroup, this.ghostGroup);

      this.cutawayWalls = [];
      this.waterMesh = null;
      this.bossGroup = null;
      this.facMeshes = new Array(36).fill(null);
      this.ghostKey = '';

      this.raycaster = new THREE.Raycaster();
      this.pickPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      this.pointerNDC = new THREE.Vector2();

      this.thumbScene = new THREE.Scene();
      const tHemi = new THREE.HemisphereLight('#fffdf5', '#bfa582', 1.35);
      const tDir = new THREE.DirectionalLight('#fff5e0', 2.65);
      tDir.position.set(6, 11, 7);
      this.thumbScene.add(tHemi, tDir);
      this.thumbRoot = new THREE.Group();
      this.thumbScene.add(this.thumbRoot);
      this.thumbCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 40);
      this.iconCache = {};

      window.addEventListener('resize', () => this.resize());
      this.resize();
    }

    _setupLights() {
      this.hemiLight = new THREE.HemisphereLight('#fff9eb', '#7d9c64', 1.1);
      this.scene.add(this.hemiLight);

      this.sunLight = new THREE.DirectionalLight('#fff1d6', 2.65);
      this.sunLight.position.set(11, 18, 9);
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.width = 2048;
      this.sunLight.shadow.mapSize.height = 2048;
      this.sunLight.shadow.camera.near = 2;
      this.sunLight.shadow.camera.far = 48;
      const d = 12.0;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.bias = -0.0005;
      this.sunLight.shadow.normalBias = 0.022;
      this.scene.add(this.sunLight);

      this.rimLight = new THREE.DirectionalLight('#9ed8ff', 0.68);
      this.rimLight.position.set(-10, 9, -11);
      this.scene.add(this.rimLight);
    }

    async initModels() {
      if (this.ready) return;
      const pack = window.KENNEY_GLB_B64 || {};
      const loader = new GLTFLoader();
      const keys = Object.keys(pack);

      await Promise.all(
        keys.map(
          (k) =>
            new Promise((resolve) => {
              try {
                const buf = b64ToArrayBuffer(pack[k]);
                loader.parse(
                  buf,
                  '',
                  (gltf) => {
                    gltf.scene.traverse((n) => {
                      if (n.isMesh) {
                        n.castShadow = true;
                        n.receiveShadow = true;
                        const mats = Array.isArray(n.material) ? n.material : [n.material];
                        mats.forEach((m) => {
                          if (!m) return;
                          if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
                          if (typeof m.roughness === 'number') m.roughness = Math.max(0.52, m.roughness);
                          if (typeof m.metalness === 'number') m.metalness = Math.min(0.28, m.metalness);
                        });
                      }
                    });
                    const box = new THREE.Box3().setFromObject(gltf.scene);
                    const size = new THREE.Vector3();
                    const center = new THREE.Vector3();
                    box.getSize(size);
                    box.getCenter(center);
                    this.templates[k] = {
                      scene: gltf.scene,
                      animations: gltf.animations || [],
                      size,
                      center,
                      minY: box.min.y
                    };
                    resolve();
                  },
                  () => resolve()
                );
              } catch (_e) {
                resolve();
              }
            })
        )
      );
      this.ready = true;
    }

    spawnProp(key, targetSpan = 0.85, opts = {}) {
      const tpl = this.templates[key];
      if (!tpl) return new THREE.Group();

      const clone = tpl.scene.clone(true);
      if (opts.goldCoat) {
        const goldMat = new THREE.MeshStandardMaterial({
          color: '#ffd242',
          roughness: 0.25,
          metalness: 0.72
        });
        clone.traverse((n) => {
          if (n.isMesh) n.material = goldMat;
        });
      } else if (opts.solidColor) {
        const solidMat = new THREE.MeshStandardMaterial({
          color: opts.solidColor,
          roughness: 0.65
        });
        clone.traverse((n) => {
          if (n.isMesh) n.material = solidMat;
        });
      }

      const maxHoriz = Math.max(0.01, tpl.size.x, tpl.size.z);
      const maxHeight = opts.maxHeight || targetSpan * 1.45;
      const scale = opts.fitHeight
        ? targetSpan / Math.max(0.01, tpl.size.y)
        : Math.min(targetSpan / maxHoriz, maxHeight / Math.max(0.01, tpl.size.y));

      clone.scale.setScalar(scale);
      clone.position.set(
        -tpl.center.x * scale,
        -tpl.minY * scale,
        -tpl.center.z * scale
      );

      const wrap = new THREE.Group();
      wrap.add(clone);
      if (opts.rotY) wrap.rotation.y = opts.rotY;
      if (opts.x || opts.y || opts.z) wrap.position.set(opts.x || 0, opts.y || 0, opts.z || 0);
      return wrap;
    }

    spawnCharacter(key, roleColor = '#ffca38', isStaff = false) {
      const tpl = this.templates[key] || this.templates.char_male;
      const root = new THREE.Group();
      if (!tpl) return { root, mixer: null, actions: {}, play: () => {} };

      const skinned = SkeletonUtils.clone(tpl.scene);
      skinned.traverse((n) => {
        if (n.isMesh) {
          n.castShadow = true;
          n.receiveShadow = true;
        }
      });

      const scale = 0.68 / Math.max(0.1, tpl.size.y);
      skinned.scale.setScalar(scale);
      skinned.position.set(-tpl.center.x * scale, -tpl.minY * scale, -tpl.center.z * scale);
      root.add(skinned);

      const ringGeo = new THREE.RingGeometry(0.15, 0.22, 20);
      ringGeo.rotateX(-Math.PI / 2);
      const ring = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({
          color: isStaff ? '#ffca38' : roleColor,
          transparent: true,
          opacity: isStaff ? 0.85 : 0.45
        })
      );
      ring.position.y = 0.02;
      root.add(ring);

      const mixer = new THREE.AnimationMixer(skinned);
      const actions = {};
      tpl.animations.forEach((clip) => {
        actions[clip.name] = mixer.clipAction(clip);
      });

      let currentClip = '';
      const play = (name) => {
        if (currentClip === name || !actions[name]) return;
        const next = actions[name];
        if (currentClip && actions[currentClip]) actions[currentClip].fadeOut(0.16);
        next.reset().fadeIn(0.16).play();
        currentClip = name;
      };
      if (actions.idle) play('idle');

      return { root, mixer, actions, play };
    }

    setPixelMode(enabled) {
      this.pixelMode = Boolean(enabled);
      const frame = document.getElementById('iso-viewport-frame');
      if (frame) frame.classList.toggle('is-pixel-mode', this.pixelMode);
      this.resize();
    }

    rotateCamera(stepDelta = 1) {
      this.yawStep = (this.yawStep + stepDelta + 4) % 4;
      this.targetYaw = Math.PI / 4 + this.yawStep * (Math.PI / 2);
    }

    setZoom(zoomVal) {
      this.targetZoom = zoomVal;
    }

    resize() {
      if (!this.canvas || !this.canvas.parentElement) return;
      const rect = this.canvas.parentElement.getBoundingClientRect();
      const w = Math.max(320, Math.floor(rect.width));
      const h = Math.max(200, Math.floor(rect.height));

      const dpr = this.pixelMode ? 0.42 : Math.min(window.devicePixelRatio || 1, 2);
      this.renderer.setPixelRatio(dpr);
      this.renderer.setSize(w, h, false);

      const aspect = w / h;
      this.camera.left = (-this.frustumSize * aspect) / 2;
      this.camera.right = (this.frustumSize * aspect) / 2;
      this.camera.top = this.frustumSize / 2;
      this.camera.bottom = -this.frustumSize / 2;
      this.camera.updateProjectionMatrix();

      if (this.overlay) {
        const odpr = Math.min(window.devicePixelRatio || 1, 2);
        this.overlay.width = Math.floor(w * odpr);
        this.overlay.height = Math.floor(h * odpr);
      }
    }

    clientToGrid(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      this.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointerNDC, this.camera);
      const hit = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(this.pickPlane, hit)) {
        return worldToGrid(hit.x, hit.z);
      }
      return { gx: -1, gy: -1 };
    }

    projectToOverlay(wx, wy, wz) {
      if (!this.overlay) return { x: 0, y: 0 };
      const v = new THREE.Vector3(wx, wy, wz).project(this.camera);
      return {
        x: (v.x * 0.5 + 0.5) * this.overlay.width,
        y: (-v.y * 0.5 + 0.5) * this.overlay.height
      };
    }

    /* ========================================================================
       THEMATICALLY DISTINCT 3D DIORAMA WORLDS (ZERO FOREGROUND OCCLUSION)
       ======================================================================== */
    buildThemeWorld(gameCfg) {
      this._clearGroup(this.worldGroup);
      this._clearGroup(this.facGroup);
      this._clearGroup(this.fxGroup);
      this._clearGroup(this.ghostGroup);
      this.facMeshes = new Array(36).fill(null);
      this.cutawayWalls = [];
      this.waterMesh = null;
      this.bossGroup = null;
      this.ghostKey = '';

      if (gameCfg.id === 'pirate') {
        this.scene.background = new THREE.Color('#7ecbff');
        this.scene.fog = new THREE.FogExp2('#9cd9ff', 0.013);
        this.hemiLight.groundColor.set('#286aa3');
        this._buildPirateOceanWorld(gameCfg);
      } else {
        const skyMap = {
          onsen: '#9ed9ff',
          cakery: '#ffe6ee',
          manga: '#a6dcff',
          mall: '#9cd6ff',
          changan: '#ffe2ba'
        };
        const sky = skyMap[gameCfg.id] || '#9ed9ff';
        this.scene.background = new THREE.Color(sky);
        this.scene.fog = new THREE.FogExp2(sky, 0.013);
        this.hemiLight.groundColor.set('#75945c');
        this._buildLandDioramaWorld(gameCfg);
      }
    }

    _buildLandDioramaWorld(gameCfg) {
      // 1. Thick Multi-Strata 3D Exhibition Pedestal
      const frameMesh = new THREE.Mesh(
        new THREE.BoxGeometry(11.6, 0.32, 11.6),
        new THREE.MeshStandardMaterial({ color: '#3b2313', roughness: 0.75 })
      );
      frameMesh.position.y = -0.8;
      frameMesh.receiveShadow = true;
      this.worldGroup.add(frameMesh);

      const soilMesh = new THREE.Mesh(
        new THREE.BoxGeometry(11.25, 0.44, 11.25),
        new THREE.MeshStandardMaterial({ color: '#7c5335', roughness: 0.88 })
      );
      soilMesh.position.y = -0.44;
      soilMesh.receiveShadow = true;
      this.worldGroup.add(soilMesh);

      const lawnColors = {
        onsen: '#65bd4a',
        cakery: '#78cf5d',
        manga: '#68bd4f',
        mall: '#cfd8e3',
        changan: '#c7bca8'
      };
      const turfMesh = new THREE.Mesh(
        new THREE.BoxGeometry(11.1, 0.18, 11.1),
        new THREE.MeshStandardMaterial({ color: lawnColors[gameCfg.id] || '#65bd4a', roughness: 0.85 })
      );
      turfMesh.position.y = -0.15;
      turfMesh.receiveShadow = true;
      this.worldGroup.add(turfMesh);

      // 2. Front Promenade Boulevard & West Koi Stream (Zero tall foreground obstacles!)
      const roadMat = new THREE.MeshStandardMaterial({
        color: gameCfg.id === 'mall' ? '#586370' : '#dfd2b8',
        roughness: 0.82
      });
      const frontStreet = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.06, 1.35), roadMat);
      frontStreet.position.set(0, -0.04, 4.55);
      frontStreet.receiveShadow = true;
      this.worldGroup.add(frontStreet);

      const welcomeSteps = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 0.1, 0.58),
        new THREE.MeshStandardMaterial({ color: gameCfg.gateColor || '#d94436', roughness: 0.72 })
      );
      welcomeSteps.position.set(0, -0.02, 3.92);
      welcomeSteps.receiveShadow = true;
      this.worldGroup.add(welcomeSteps);

      if (gameCfg.id === 'onsen' || gameCfg.id === 'changan') {
        const streamBed = new THREE.Mesh(
          new THREE.BoxGeometry(1.05, 0.07, 8.2),
          new THREE.MeshStandardMaterial({ color: '#3999cf', roughness: 0.22, metalness: 0.15 })
        );
        streamBed.position.set(-4.55, -0.045, -0.35);
        this.worldGroup.add(streamBed);
      }

      // 3. Raised 6x6 Architectural Building Plinth
      const plinthSpan = BUILD_SIZE * TILE + 0.52;
      const plinthMat = new THREE.MeshStandardMaterial({
        color: gameCfg.id === 'changan' || gameCfg.id === 'mall' ? '#8f969e' : '#855831',
        roughness: 0.78
      });
      const buildingPlinth = new THREE.Mesh(new THREE.BoxGeometry(plinthSpan, 0.18, plinthSpan), plinthMat);
      buildingPlinth.position.y = -0.07;
      buildingPlinth.castShadow = true;
      buildingPlinth.receiveShadow = true;
      this.worldGroup.add(buildingPlinth);

      // 4. 36 Individual Beveled 3D Floor Tiles
      const tileGeo = new THREE.BoxGeometry(TILE - 0.05, 0.07, TILE - 0.05);
      for (let gy = 0; gy < BUILD_SIZE; gy++) {
        for (let gx = 0; gx < BUILD_SIZE; gx++) {
          const wp = gridToWorld(gx, gy);
          const tex = getFloorTexture(gameCfg.floorStyle, (gx + gy) & 1);
          const slab = new THREE.Mesh(tileGeo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }));
          slab.position.set(wp.x, 0.015, wp.z);
          slab.receiveShadow = true;
          this.worldGroup.add(slab);
        }
      }

      // 5. Extruded 3D Cutaway Walls with 3D Recessed Windows & Thematic North Backdrop Roofs!
      this._buildExtrudedCutawayWalls(gameCfg, plinthSpan);

      // 6. Backdrop & Side Landscape Props (Strictly along North & West back borders so ZERO foreground occlusion!)
      const backdropCoords = [
        [-4.55, -4.55, 1.15],
        [-1.85, -4.65, 1.05],
        [2.05, -4.65, 1.08],
        [4.55, -4.55, 1.12],
        [-4.65, 1.65, 1.05]
      ];
      backdropCoords.forEach(([tx, tz, sc], idx) => {
        if (gameCfg.id === 'onsen') {
          const sakura = createBlossomTree3D(1.32 * sc, '#ff9ebb', '#ffd6e4', '#e8688f');
          sakura.position.set(tx, -0.06, tz);
          this.worldGroup.add(sakura);
        } else if (gameCfg.id === 'changan') {
          const tree = idx % 2 === 0
            ? createBlossomTree3D(1.3 * sc, '#f26d85', '#ffb3c1', '#c93b54')
            : this.spawnProp('tree_oak', 1.15 * sc, { maxHeight: 1.5 });
          tree.position.set(tx, -0.06, tz);
          this.worldGroup.add(tree);
        } else {
          const tKey = idx % 2 === 0 ? 'tree_round' : 'tree_oak';
          this.worldGroup.add(this.spawnProp(tKey, 1.1 * sc, { maxHeight: 1.48, x: tx, y: -0.06, z: tz, rotY: idx }));
        }
      });

      // Petite Proportional Garden / Street Lanterns (maxHeight = 0.58m!)
      [[-1.25, 4.05], [1.25, 4.05]].forEach(([lx, lz]) => {
        this.worldGroup.add(this.spawnProp('lantern', 0.35, { maxHeight: 0.56, x: lx, y: -0.03, z: lz }));
      });

      if (gameCfg.id === 'onsen') {
        this.worldGroup.add(this.spawnProp('watermill', 1.45, { maxHeight: 1.5, x: -4.5, y: -0.04, z: -1.8, rotY: Math.PI / 2 }));
      } else if (gameCfg.id === 'changan') {
        const zhuqueTower = new THREE.Group();
        zhuqueTower.position.set(0, 1.54, -plinthSpan / 2);
        zhuqueTower.add(createEastAsianRoof3D(2.9, 1.05, '#c93b2b', '#ffd257'));
        this.worldGroup.add(zhuqueTower);
        this.worldGroup.add(this.spawnProp('cart_high', 0.95, { maxHeight: 0.95, x: -3.2, y: -0.02, z: 4.55, rotY: 0.25 }));
      } else if (gameCfg.id === 'cakery') {
        this.worldGroup.add(this.spawnProp('parasol', 1.05, { maxHeight: 1.15, x: -3.2, y: -0.02, z: 4.55 }));
      } else if (gameCfg.id === 'mall') {
        this.worldGroup.add(this.spawnProp('building_shop', 1.65, { maxHeight: 1.9, x: -4.55, y: -0.04, z: -1.6, rotY: Math.PI / 2 }));
      }
    }

    _buildExtrudedCutawayWalls(gameCfg, plinthSpan) {
      const half = plinthSpan / 2 - 0.12;
      const wallH = 1.46;
      const wallThick = 0.24;
      const wallMat = new THREE.MeshStandardMaterial({ color: gameCfg.wallFill || '#fbf0da', roughness: 0.78 });
      const pillarColor = gameCfg.id === 'changan' ? '#9e2a1f' : (gameCfg.id === 'mall' ? '#4a607a' : '#5c361a');
      const trimMat = new THREE.MeshStandardMaterial({ color: pillarColor, roughness: 0.68 });
      const sillMat = new THREE.MeshStandardMaterial({ color: '#d9b382', roughness: 0.7 });
      const glassMat = new THREE.MeshStandardMaterial({
        color: '#c2eeff',
        emissive: '#fff2cc',
        emissiveIntensity: 0.35,
        roughness: 0.18
      });

      const sides = [
        { name: 'north', nx: 0, nz: -1, x: 0, z: -half, len: plinthSpan, rotY: 0, isFrontGate: false },
        { name: 'south', nx: 0, nz: 1, x: 0, z: half, len: plinthSpan, rotY: 0, isFrontGate: true },
        { name: 'west', nx: -1, nz: 0, x: -half, z: 0, len: plinthSpan, rotY: Math.PI / 2, isFrontGate: false },
        { name: 'east', nx: 1, nz: 0, x: half, z: 0, len: plinthSpan, rotY: Math.PI / 2, isFrontGate: false }
      ];

      sides.forEach((sd) => {
        const pivot = new THREE.Group();
        pivot.position.set(sd.x, 0.02, sd.z);
        pivot.rotation.y = sd.rotY;

        if (sd.isFrontGate) {
          const segLen = (sd.len - 1.75) / 2;
          [-1, 1].forEach((dir) => {
            const cx = dir * (segLen / 2 + 0.875);
            const body = new THREE.Mesh(new THREE.BoxGeometry(segLen, wallH, wallThick), wallMat);
            body.position.set(cx, wallH / 2, 0);
            body.castShadow = true;
            body.receiveShadow = true;
            pivot.add(body);

            const cap = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.04, 0.12, wallThick + 0.08), trimMat);
            cap.position.set(cx, wallH + 0.05, 0);
            cap.castShadow = true;
            pivot.add(cap);
          });
        } else {
          const body = new THREE.Mesh(new THREE.BoxGeometry(sd.len, wallH, wallThick), wallMat);
          body.position.set(0, wallH / 2, 0);
          body.castShadow = true;
          body.receiveShadow = true;
          pivot.add(body);

          const cap = new THREE.Mesh(new THREE.BoxGeometry(sd.len + 0.08, 0.13, wallThick + 0.1), trimMat);
          cap.position.set(0, wallH + 0.05, 0);
          cap.castShadow = true;
          pivot.add(cap);

          // Structural 3D Timber/Steel Bays & Protruding 3D Window Sills + Mullions
          [-3.5, -1.18, 1.18, 3.5].forEach((px) => {
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, wallH + 0.04, wallThick + 0.08), trimMat);
            post.position.set(px, wallH / 2, 0);
            post.castShadow = true;
            pivot.add(post);
          });

          [-2.34, 0, 2.34].forEach((wx) => {
            const frame = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.66, wallThick + 0.07), trimMat);
            frame.position.set(wx, 0.88, 0);
            frame.castShadow = true;
            pivot.add(frame);

            const pane = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, wallThick + 0.09), glassMat);
            pane.position.set(wx, 0.88, 0);
            pivot.add(pane);

            const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.52, wallThick + 0.11), trimMat);
            mullion.position.set(wx, 0.88, 0);
            pivot.add(mullion);

            const sill = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, wallThick + 0.22), sillMat);
            sill.position.set(wx, 0.53, 0);
            sill.castShadow = true;
            pivot.add(sill);
          });

          // Thematic Eave Roof Overhang on North Backdrop Wall
          if (sd.name === 'north' && (gameCfg.id === 'onsen' || gameCfg.id === 'changan')) {
            const roofColor = gameCfg.id === 'onsen' ? '#3d5e4c' : '#c93b2b';
            const eave = createEastAsianRoof3D(2.5, 0.82, roofColor, '#ffd257');
            eave.position.set(0, wallH + 0.1, 0);
            pivot.add(eave);
          }
        }

        this.worldGroup.add(pivot);
        this.cutawayWalls.push({ pivot, normal: new THREE.Vector3(sd.nx, 0, sd.nz), curScale: 1 });
      });
    }

    _buildPirateOceanWorld(gameCfg) {
      // 1. Horizon-Wide 3D Ocean Block + Specular Vertex-Animated Wave Mesh
      const deepSea = new THREE.Mesh(
        new THREE.BoxGeometry(38, 0.72, 38),
        new THREE.MeshStandardMaterial({ color: '#145a91', roughness: 0.5 })
      );
      deepSea.position.y = -0.82;
      this.worldGroup.add(deepSea);

      const waveGeo = new THREE.PlaneGeometry(38, 38, 36, 36);
      waveGeo.rotateX(-Math.PI / 2);
      const waveMesh = new THREE.Mesh(
        waveGeo,
        new THREE.MeshStandardMaterial({
          color: '#2593db',
          roughness: 0.22,
          metalness: 0.12,
          transparent: true,
          opacity: 0.92
        })
      );
      waveMesh.position.y = -0.36;
      waveMesh.receiveShadow = true;
      waveMesh.userData.basePos = Float32Array.from(waveGeo.attributes.position.array);
      this.worldGroup.add(waveMesh);
      this.waterMesh = waveMesh;

      // 2. Sculpted Open-Deck 3D Flagship Galleon Hull (6x6 Deck is 100% Unobstructed!)
      const deckSpan = BUILD_SIZE * TILE + 0.42;
      const hullMat = new THREE.MeshStandardMaterial({ color: '#78471e', roughness: 0.74 });
      const darkWood = new THREE.MeshStandardMaterial({ color: '#4f2c11', roughness: 0.78 });
      const goldTrim = new THREE.MeshStandardMaterial({ color: '#ffca38', roughness: 0.35, metalness: 0.55 });

      const mainHull = new THREE.Mesh(new THREE.BoxGeometry(deckSpan, 0.52, deckSpan), hullMat);
      mainHull.position.y = -0.22;
      mainHull.castShadow = true;
      mainHull.receiveShadow = true;
      this.worldGroup.add(mainHull);

      const goldBand = new THREE.Mesh(new THREE.BoxGeometry(deckSpan + 0.08, 0.08, deckSpan + 0.08), goldTrim);
      goldBand.position.y = -0.05;
      this.worldGroup.add(goldBand);

      // Sculpted Pointed 3D Bow Forecastle & Bowsprit extending to North-West (-X)
      const bowGeo = new THREE.ConeGeometry(deckSpan * 0.48, 2.25, 4);
      bowGeo.rotateZ(Math.PI / 2);
      bowGeo.rotateX(Math.PI / 4);
      const bowCone = new THREE.Mesh(bowGeo, hullMat);
      bowCone.position.set(-deckSpan / 2 - 1.0, -0.18, 0);
      bowCone.scale.set(1, 0.34, 1.02);
      bowCone.castShadow = true;
      this.worldGroup.add(bowCone);

      const bowRail = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.16, 0.14), goldTrim);
      bowRail.position.set(-deckSpan / 2 - 0.65, 0.14, 0);
      this.worldGroup.add(bowRail);

      const bowsprit = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 1.9, 8), darkWood);
      bowsprit.rotation.z = Math.PI / 2 - 0.24;
      bowsprit.position.set(-deckSpan / 2 - 1.85, 0.2, 0);
      bowsprit.castShadow = true;
      this.worldGroup.add(bowsprit);

      // Detailed Captain's Aft Quarterdeck Cabin on Back (-Z) Edge
      const sternCabin = new THREE.Mesh(new THREE.BoxGeometry(deckSpan * 0.72, 0.76, 1.05), darkWood);
      sternCabin.position.set(0, 0.38, -deckSpan / 2 - 0.4);
      sternCabin.castShadow = true;
      sternCabin.receiveShadow = true;
      this.worldGroup.add(sternCabin);

      const sternRoof = new THREE.Mesh(new THREE.BoxGeometry(deckSpan * 0.76, 0.1, 1.14), hullMat);
      sternRoof.position.set(0, 0.79, -deckSpan / 2 - 0.4);
      sternRoof.castShadow = true;
      this.worldGroup.add(sternRoof);

      const sternTrim = new THREE.Mesh(new THREE.BoxGeometry(deckSpan * 0.78, 0.07, 1.16), goldTrim);
      sternTrim.position.set(0, 0.85, -deckSpan / 2 - 0.4);
      this.worldGroup.add(sternTrim);

      const cabinGlass = new THREE.MeshStandardMaterial({ color: '#ffe89e', emissive: '#ffbe3b', emissiveIntensity: 0.45 });
      [-1.5, -0.5, 0.5, 1.5].forEach((wx) => {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 0.08), cabinGlass);
        win.position.set(wx, 0.44, -deckSpan / 2 + 0.12);
        this.worldGroup.add(win);
      });
      this.worldGroup.add(this.spawnProp('lantern', 0.28, { maxHeight: 0.46, x: -2.1, y: 0.86, z: -deckSpan / 2 - 0.4 }));
      this.worldGroup.add(this.spawnProp('lantern', 0.28, { maxHeight: 0.46, x: 2.1, y: 0.86, z: -deckSpan / 2 - 0.4 }));

      // Escort Pirate Ship in North-West Open Sea
      this.worldGroup.add(this.spawnProp('ship_pirate', 2.4, { maxHeight: 2.3, x: -4.8, y: -0.42, z: -4.3, rotY: 0.4 }));

      // 3D Brass Cannon Gunports along Front Hull Side (+Z)
      for (let gp = -2.4; gp <= 2.4; gp += 1.2) {
        const portFrame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.1), goldTrim);
        portFrame.position.set(gp, -0.22, deckSpan / 2 + 0.02);
        this.worldGroup.add(portFrame);
        const barrel = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.07, 0.34, 8),
          new THREE.MeshStandardMaterial({ color: '#2b3036', metalness: 0.6, roughness: 0.35 })
        );
        barrel.rotation.x = Math.PI / 2;
        barrel.position.set(gp, -0.22, deckSpan / 2 + 0.16);
        this.worldGroup.add(barrel);
      }

      // 36 Individual Teak Plank 3D Deck Tiles (100% Open & Clear!)
      const tileGeo = new THREE.BoxGeometry(TILE - 0.05, 0.07, TILE - 0.05);
      for (let gy = 0; gy < BUILD_SIZE; gy++) {
        for (let gx = 0; gx < BUILD_SIZE; gx++) {
          const wp = gridToWorld(gx, gy);
          const tex = getFloorTexture(gameCfg.floorStyle, (gx + gy) & 1);
          const slab = new THREE.Mesh(tileGeo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }));
          slab.position.set(wp.x, 0.02, wp.z);
          slab.receiveShadow = true;
          this.worldGroup.add(slab);
        }
      }

      // Low 3D Wooden Ship Bulwark Railings
      const railH = 0.28;
      [
        [0, -deckSpan / 2, deckSpan, 0.14],
        [0, deckSpan / 2, deckSpan, 0.14],
        [-deckSpan / 2, 0, 0.14, deckSpan],
        [deckSpan / 2, 0, 0.14, deckSpan]
      ].forEach(([rx, rz, rw, rd]) => {
        const r = new THREE.Mesh(new THREE.BoxGeometry(rw, railH, rd), darkWood);
        r.position.set(rx, railH / 2, rz);
        r.castShadow = true;
        this.worldGroup.add(r);
      });

      // Starboard Enemy Ghost Galleon Boss across Wide Open Ocean Channel (zero collision!)
      const bossRoot = new THREE.Group();
      bossRoot.position.set(6.75, -0.4, 1.45);
      bossRoot.add(this.spawnProp('ship_ghost', 3.3, { maxHeight: 3.1, rotY: 0.35 }));
      this.worldGroup.add(bossRoot);
      this.bossGroup = bossRoot;
    }

    /* ========================================================================
       16 FULL-FOOTPRINT (90% TILE) MULTI-PROP 3D FACILITY PREFABS
       ======================================================================== */
    createFacilityDiorama(fac, lv = 1, hasSynergy = false) {
      const root = new THREE.Group();

      const matColorMap = {
        rock_onsen: '#b8b2a6',
        tatami_room: '#a4cc5e',
        sakura_zen: '#ede7d8',
        manga_desk: '#7ac7f0',
        vending_nook: '#e3dac8',
        cake_showcase: '#ffe3ec',
        brick_oven: '#d6c7b2',
        parasol_cafe: '#cde8c5',
        bookshelf_wall: '#ebd7b2',
        pingpong_court: '#f2e2c2',
        arcade_gacha: '#5c4d7d',
        tang_pavilion: '#d6cdc0',
        fashion_boutique: '#f7dceb',
        deck_cannon: '#a86f3a',
        pirate_helm: '#ba7d40',
        grand_monument: '#fff0bd'
      };
      const basePlinth = new THREE.Mesh(
        new THREE.BoxGeometry(1.08, 0.06, 1.08),
        new THREE.MeshStandardMaterial({ color: matColorMap[fac.arch] || '#e6dac3', roughness: 0.78 })
      );
      basePlinth.position.y = 0.06;
      basePlinth.castShadow = true;
      basePlinth.receiveShadow = true;
      root.add(basePlinth);

      const content = new THREE.Group();
      content.position.y = 0.09;
      root.add(content);

      const arch = fac.arch;
      if (arch === 'rock_onsen') {
        // Sculpted 3D Boulder Ring + Steaming Turquoise Hot Spring Pool + Petite Stone Lantern
        const rimMat = new THREE.MeshStandardMaterial({ color: '#7b828a', roughness: 0.85 });
        const poolBase = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.22, 16), rimMat);
        poolBase.position.y = 0.11;
        poolBase.castShadow = true;
        content.add(poolBase);

        const water = new THREE.Mesh(
          new THREE.CylinderGeometry(0.39, 0.39, 0.06, 18),
          new THREE.MeshStandardMaterial({
            color: fac.c1 || '#46dff2',
            emissive: '#29c5db',
            emissiveIntensity: 0.35,
            roughness: 0.12
          })
        );
        water.position.y = 0.21;
        content.add(water);

        for (let b = 0; b < 7; b++) {
          const ang = (b / 7) * Math.PI * 2;
          const rk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.13 + (b % 2) * 0.04, 0), rimMat);
          rk.position.set(Math.cos(ang) * 0.4, 0.18, Math.sin(ang) * 0.4);
          rk.castShadow = true;
          content.add(rk);
        }
        const miniSakura = createBlossomTree3D(0.68, '#ff9ebb', '#ffd6e4', '#e8688f');
        miniSakura.position.set(-0.28, 0.12, -0.28);
        content.add(miniSakura);
        content.add(this.spawnProp('lantern', 0.26, { maxHeight: 0.42, x: 0.34, z: 0.32 }));

      } else if (arch === 'tatami_room') {
        // Real 3D L-Shaped Shoji Lattice Partition Walls + Chabudai Table + Zabuton Cushions!
        const woodMat = new THREE.MeshStandardMaterial({ color: '#754621', roughness: 0.72 });
        const paperMat = new THREE.MeshStandardMaterial({
          color: '#fffbf0',
          emissive: '#fff0cc',
          emissiveIntensity: 0.22,
          roughness: 0.6
        });
        const backShoji = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.72, 0.06), paperMat);
        backShoji.position.set(0, 0.36, -0.44);
        backShoji.castShadow = true;
        content.add(backShoji);

        const sideShoji = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 0.96), paperMat);
        sideShoji.position.set(-0.44, 0.36, 0);
        sideShoji.castShadow = true;
        content.add(sideShoji);

        const topBeam1 = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.06, 0.08), woodMat);
        topBeam1.position.set(0, 0.72, -0.44);
        content.add(topBeam1);
        const topBeam2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.98), woodMat);
        topBeam2.position.set(-0.44, 0.72, 0);
        content.add(topBeam2);

        const chabudai = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.46), woodMat);
        chabudai.position.set(0.06, 0.09, 0.06);
        chabudai.castShadow = true;
        content.add(chabudai);
        content.add(this.spawnProp('tea_cup', 0.22, { maxHeight: 0.22, x: 0.06, y: 0.19, z: 0.06 }));

        const zabMat = new THREE.MeshStandardMaterial({ color: fac.c1 || '#e05646', roughness: 0.7 });
        [[0.06, 0.38], [0.38, 0.06]].forEach(([zx, zz]) => {
          const zc = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.24), zabMat);
          zc.position.set(zx, 0.03, zz);
          zc.castShadow = true;
          content.add(zc);
        });
        content.add(this.spawnProp('potted_plant', 0.32, { maxHeight: 0.42, x: 0.32, z: -0.28 }));

      } else if (arch === 'sakura_zen') {
        // Real Pink Volumetric 3D Sakura Blossom Tree + Zen Rocks + Petite Stone Lantern!
        const sakura = createBlossomTree3D(0.98, fac.c1 || '#ff9ebb', fac.c3 || '#ffd6e4', fac.c2 || '#d9688e');
        sakura.position.set(-0.12, 0, -0.08);
        content.add(sakura);
        content.add(this.spawnProp('rock_large', 0.44, { maxHeight: 0.42, x: 0.26, z: 0.22, rotY: 0.9 }));
        content.add(this.spawnProp('lantern', 0.28, { maxHeight: 0.48, x: 0.3, z: -0.26 }));

      } else if (arch === 'manga_desk') {
        content.add(this.spawnProp('desk', 0.86, { maxHeight: 0.58, z: -0.08 }));
        content.add(this.spawnProp('pc_screen', 0.4, { maxHeight: 0.38, x: -0.08, y: 0.42, z: -0.12 }));
        content.add(this.spawnProp('lamp_table', 0.28, { maxHeight: 0.34, x: 0.24, y: 0.42, z: -0.12 }));
        content.add(this.spawnProp('chair_desk', 0.46, { maxHeight: 0.56, z: 0.28, rotY: Math.PI }));

      } else if (arch === 'vending_nook') {
        content.add(this.spawnProp('vending', 0.58, { maxHeight: 0.86, x: -0.2, z: -0.06 }));
        content.add(this.spawnProp('freezer_glass', 0.54, { maxHeight: 0.82, x: 0.22, z: -0.06 }));
        content.add(this.spawnProp('potted_plant', 0.34, { maxHeight: 0.44, x: 0.32, z: 0.3 }));

      } else if (arch === 'cake_showcase') {
        content.add(this.spawnProp('display_bakery', 0.92, { maxHeight: 0.78, z: -0.05 }));
        content.add(this.spawnProp('cake_bday', 0.34, { maxHeight: 0.32, x: -0.16, y: 0.48, z: -0.04 }));
        content.add(this.spawnProp('sundae', 0.26, { maxHeight: 0.3, x: 0.18, y: 0.48, z: -0.04 }));
        content.add(this.spawnProp('cash_register', 0.36, { maxHeight: 0.36, x: 0.3, z: 0.28 }));

      } else if (arch === 'brick_oven') {
        content.add(this.spawnProp('stove', 0.78, { maxHeight: 0.74, x: -0.1, z: -0.06 }));
        const hood = new THREE.Mesh(
          new THREE.BoxGeometry(0.62, 0.38, 0.48),
          new THREE.MeshStandardMaterial({ color: '#b85236', roughness: 0.75 })
        );
        hood.position.set(-0.1, 0.68, -0.08);
        hood.castShadow = true;
        content.add(hood);
        const fire = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.2, 0.1),
          new THREE.MeshStandardMaterial({ color: '#ff9924', emissive: '#ff6a00', emissiveIntensity: 0.95 })
        );
        fire.position.set(-0.1, 0.28, 0.2);
        content.add(fire);
        content.add(this.spawnProp('barrel', 0.38, { maxHeight: 0.44, x: 0.3, z: 0.18 }));

      } else if (arch === 'parasol_cafe') {
        content.add(this.spawnProp('table_cloth', 0.64, { maxHeight: 0.48 }));
        content.add(this.spawnProp('parasol', 0.96, { maxHeight: 0.98, y: 0.02 }));
        content.add(this.spawnProp('sundae', 0.24, { maxHeight: 0.26, x: -0.1, y: 0.36, z: 0.04 }));
        content.add(this.spawnProp('tea_cup', 0.2, { maxHeight: 0.2, x: 0.12, y: 0.36, z: -0.05 }));

      } else if (arch === 'bookshelf_wall') {
        content.add(this.spawnProp('bookcase', 0.9, { maxHeight: 0.88, z: -0.22 }));
        content.add(this.spawnProp('desk', 0.58, { maxHeight: 0.44, x: 0.08, z: 0.2 }));
        content.add(this.spawnProp('lamp_table', 0.26, { maxHeight: 0.32, x: 0.22, y: 0.34, z: 0.2 }));

      } else if (arch === 'pingpong_court') {
        content.add(this.spawnProp('air_hockey', 0.98, { maxHeight: 0.64 }));

      } else if (arch === 'arcade_gacha') {
        content.add(this.spawnProp('arcade', 0.58, { maxHeight: 0.86, x: -0.24, z: -0.08 }));
        content.add(this.spawnProp('claw_machine', 0.58, { maxHeight: 0.86, x: 0.24, z: -0.08 }));
        content.add(this.spawnProp('prize_wheel', 0.48, { maxHeight: 0.62, x: 0.0, z: 0.28 }));

      } else if (arch === 'tang_pavilion') {
        // Authentic East Asian Flying-Eave Pavilion Stall!
        content.add(this.spawnProp('stall_red', 0.88, { maxHeight: 0.72 }));
        const roof = createEastAsianRoof3D(1.04, 0.96, fac.c1 || '#c93b2b', '#ffd257');
        roof.position.y = 0.68;
        content.add(roof);
        content.add(this.spawnProp('sushi', 0.28, { maxHeight: 0.24, x: -0.1, y: 0.36, z: 0.14 }));
        content.add(this.spawnProp('lantern', 0.26, { maxHeight: 0.44, x: 0.36, z: 0.3 }));

      } else if (arch === 'fashion_boutique') {
        content.add(this.spawnProp('stall_green', 0.9, { maxHeight: 0.82, z: -0.06 }));
        content.add(this.spawnProp('cash_register', 0.36, { maxHeight: 0.36, x: 0.28, z: 0.26 }));
        content.add(this.spawnProp('potted_plant', 0.34, { maxHeight: 0.44, x: -0.32, z: 0.28 }));

      } else if (arch === 'deck_cannon') {
        content.add(this.spawnProp('cannon', 0.94, { maxHeight: 0.68, rotY: Math.PI / 2 }));
        content.add(this.spawnProp('barrel', 0.38, { maxHeight: 0.44, x: -0.3, z: -0.26 }));
        content.add(this.spawnProp('crate_bottles', 0.4, { maxHeight: 0.38, x: 0.28, z: -0.26 }));

      } else if (arch === 'pirate_helm') {
        content.add(this.spawnProp('chest', 0.66, { maxHeight: 0.56, x: -0.14, z: 0.08 }));
        content.add(this.spawnProp('prize_wheel', 0.62, { maxHeight: 0.72, x: 0.22, z: -0.16 }));
        content.add(this.spawnProp('barrel', 0.34, { maxHeight: 0.4, x: -0.32, z: -0.26 }));

      } else {
        // grand_monument: Gleaming Tall Golden Kairobot Trophy Statue + Petite Honor Torches!
        const ped = new THREE.Mesh(
          new THREE.CylinderGeometry(0.36, 0.44, 0.22, 16),
          new THREE.MeshStandardMaterial({ color: '#fff6d6', roughness: 0.35 })
        );
        ped.position.y = 0.11;
        ped.castShadow = true;
        content.add(ped);

        const goldRing = new THREE.Mesh(
          new THREE.CylinderGeometry(0.39, 0.39, 0.05, 16),
          new THREE.MeshStandardMaterial({ color: '#ffd242', roughness: 0.25, metalness: 0.72 })
        );
        goldRing.position.y = 0.23;
        content.add(goldRing);

        const statue = this.spawnProp('char_vip', 0.76, { y: 0.25, fitHeight: true, goldCoat: true });
        content.add(statue);
        content.add(this.spawnProp('lantern', 0.22, { maxHeight: 0.36, x: -0.36, z: 0.3 }));
        content.add(this.spawnProp('lantern', 0.22, { maxHeight: 0.36, x: 0.36, z: 0.3 }));
      }

      if (hasSynergy) {
        const synRing = new THREE.Mesh(
          new THREE.RingGeometry(0.49, 0.55, 24),
          new THREE.MeshBasicMaterial({ color: '#ffca38', side: THREE.DoubleSide })
        );
        synRing.rotation.x = -Math.PI / 2;
        synRing.position.y = 0.1;
        root.add(synRing);
      }

      if (lv > 1) {
        for (let i = 0; i < Math.min(4, lv - 1); i++) {
          const gem = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.07, 0),
            new THREE.MeshStandardMaterial({ color: '#ffca38', emissive: '#ff9900', emissiveIntensity: 0.45 })
          );
          gem.position.set(-0.34 + i * 0.17, 0.15, 0.46);
          root.add(gem);
        }
      }

      return root;
    }

    syncFacilities(gameCfg, tiles, mults, selectedIdx) {
      for (let i = 0; i < 36; i++) {
        const t = tiles[i];
        const gx = i % BUILD_SIZE;
        const gy = Math.floor(i / BUILD_SIZE);
        const wp = gridToWorld(gx, gy);
        const hasSyn = mults[i] > 1.01;
        const sig = t ? `${gameCfg.id}_${t.facId}_${t.lv}_${hasSyn}_${selectedIdx === i}` : '';

        if (!t) {
          if (this.facMeshes[i]) {
            this.facGroup.remove(this.facMeshes[i]);
            this.facMeshes[i] = null;
          }
          continue;
        }

        if (!this.facMeshes[i] || this.facMeshes[i].userData.sig !== sig) {
          const isNew = !this.facMeshes[i];
          if (this.facMeshes[i]) this.facGroup.remove(this.facMeshes[i]);
          const f = gameCfg.facilities.find((x) => x.id === t.facId);
          if (!f) continue;
          const mesh = this.createFacilityDiorama(f, t.lv, hasSyn);
          mesh.position.set(wp.x, 0, wp.z);
          mesh.userData.sig = sig;
          mesh.userData.popAnim = isNew ? 0.01 : 1.0;

          if (selectedIdx === i) {
            const selBox = new THREE.Mesh(
              new THREE.RingGeometry(0.53, 0.6, 4),
              new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide })
            );
            selBox.rotation.x = -Math.PI / 2;
            selBox.rotation.z = Math.PI / 4;
            selBox.position.y = 0.115;
            mesh.add(selBox);
          }

          this.facGroup.add(mesh);
          this.facMeshes[i] = mesh;
        }
      }
    }

    updateHoverGhost(gameCfg, gx, gy, brushId, occupied) {
      if (gx < 0 || gx >= BUILD_SIZE || gy < 0 || gy >= BUILD_SIZE || occupied || !brushId) {
        this.ghostGroup.visible = false;
        return;
      }
      const key = `${gameCfg.id}_${brushId}`;
      if (this.ghostKey !== key) {
        this._clearGroup(this.ghostGroup);
        const f = gameCfg.facilities.find((x) => x.id === brushId);
        if (f) {
          const preview = this.createFacilityDiorama(f, 1, false);
          preview.traverse((n) => {
            if (n.isMesh && n.material) {
              n.material = n.material.clone();
              n.material.transparent = true;
              n.material.opacity = 0.62;
            }
          });
          this.ghostGroup.add(preview);
        }
        this.ghostKey = key;
      }
      const wp = gridToWorld(gx, gy);
      this.ghostGroup.position.set(wp.x, 0.03, wp.z);
      this.ghostGroup.visible = true;
    }

    spawnBurstFX(gx, gy, colorHex = '#ffca38') {
      const wp = gridToWorld(gx, gy);
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const cube = new THREE.Mesh(
          new THREE.BoxGeometry(0.11, 0.11, 0.11),
          new THREE.MeshBasicMaterial({ color: colorHex })
        );
        cube.position.set(wp.x, 0.35, wp.z);
        cube.userData = {
          vx: Math.cos(ang) * 1.4,
          vy: 2.2 + Math.random() * 0.8,
          vz: Math.sin(ang) * 1.4,
          life: 0.65
        };
        this.fxGroup.add(cube);
      }
    }

    /* ========================================================================
       OFFSCREEN 3D SNAPSHOT STUDIO (CRISP ZOOMED THUMBNAILS & 6 HUB BANNERS)
       ======================================================================== */
    renderFacilityIcon(targetCanvas, fac) {
      if (!this.ready || !targetCanvas) return;
      const cacheKey = `v2_${fac.arch}_${fac.c1}_${fac.c2}`;
      if (!this.iconCache[cacheKey]) {
        this._clearGroup(this.thumbRoot);
        const dio = this.createFacilityDiorama(fac, 1, false);
        this.thumbRoot.add(dio);

        this.thumbCam.left = -0.68;
        this.thumbCam.right = 0.68;
        this.thumbCam.top = 0.68;
        this.thumbCam.bottom = -0.68;
        this.thumbCam.position.set(4, 3.6, 4);
        this.thumbCam.lookAt(0, 0.42, 0);
        this.thumbCam.updateProjectionMatrix();

        const iconBuf = document.createElement('canvas');
        iconBuf.width = 96;
        iconBuf.height = 96;
        this._captureSceneToCanvas(this.thumbScene, this.thumbCam, iconBuf, null);
        this.iconCache[cacheKey] = iconBuf;
      }
      const ctx = targetCanvas.getContext('2d');
      ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
      ctx.drawImage(this.iconCache[cacheKey], 0, 0, targetCanvas.width, targetCanvas.height);
    }

    renderSynthesisPreview(targetCanvas, gameId, i1, i2, i3) {
      if (!this.ready || !targetCanvas) return;
      this._clearGroup(this.thumbRoot);

      const plate = new THREE.Mesh(
        new THREE.CylinderGeometry(0.5, 0.42, 0.08, 20),
        new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 })
      );
      plate.position.y = 0.04;
      this.thumbRoot.add(plate);

      const propKey = gameId === 'manga'
        ? 'bookcase'
        : gameId === 'pirate'
          ? 'chest'
          : (i2 % 2 === 0 ? 'cake_bday' : 'sundae');
      const mainItem = this.spawnProp(propKey, 0.72, {
        maxHeight: 0.78,
        y: 0.08,
        rotY: (i1 + i3) * 0.45
      });
      this.thumbRoot.add(mainItem);

      this.thumbCam.left = -0.66;
      this.thumbCam.right = 0.66;
      this.thumbCam.top = 0.66;
      this.thumbCam.bottom = -0.66;
      this.thumbCam.position.set(3.6, 3.1, 3.6);
      this.thumbCam.lookAt(0, 0.36, 0);
      this.thumbCam.updateProjectionMatrix();

      this._captureSceneToCanvas(this.thumbScene, this.thumbCam, targetCanvas, null);
    }

    renderHubBanners(gamesDict, savesDict, hubCanvases) {
      if (!this.ready) return;
      Object.keys(gamesDict).forEach((gKey) => {
        const outCvs = hubCanvases[gKey];
        if (!outCvs) return;
        const g = gamesDict[gKey];
        const s = savesDict[gKey];

        this.buildThemeWorld(g);
        const showcaseTiles = s.tiles.slice();
        if (showcaseTiles.filter(Boolean).length <= 4) {
          [[4, 1, 'f4'], [4, 3, 'f6'], [2, 4, 'f7'], [0, 2, 'f8']].forEach(([gx, gy, fid]) => {
            const idx = gy * 6 + gx;
            if (!showcaseTiles[idx]) showcaseTiles[idx] = { facId: fid, lv: 1, visits: 0 };
          });
        }
        const mults = new Array(36).fill(1);
        this.syncFacilities(g, showcaseTiles, mults, -1);

        this._clearGroup(this.actorGroup);
        ['char_staff', 'char_female', 'char_male'].forEach((ck, idx) => {
          const ch = this.spawnCharacter(ck, '#38a1eb', idx === 0);
          const wp = gridToWorld(1.4 + idx * 1.3, 2.2 + (idx % 2) * 1.2);
          ch.root.position.set(wp.x, 0.05, wp.z);
          ch.root.rotation.y = idx * 1.4;
          this.actorGroup.add(ch.root);
        });

        const aspect = outCvs.width / outCvs.height;
        const fSize = gKey === 'pirate' ? 11.6 : 11.5;
        this.thumbCam.left = (-fSize * aspect) / 2;
        this.thumbCam.right = (fSize * aspect) / 2;
        this.thumbCam.top = fSize / 2;
        this.thumbCam.bottom = -fSize / 2;
        const yaw = Math.PI / 4;
        const horiz = Math.cos(ISO_ELEV) * 25;
        this.thumbCam.position.set(
          Math.sin(yaw) * horiz,
          Math.sin(ISO_ELEV) * 25,
          Math.cos(yaw) * horiz
        );
        this.thumbCam.lookAt(0, 0.02, 0);
        this.thumbCam.updateProjectionMatrix();

        this.cutawayWalls.forEach((cw) => {
          const camDir = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
          cw.pivot.scale.y = cw.normal.dot(camDir) > 0.15 ? 0.14 : 1.0;
        });

        this._captureSceneToCanvas(this.scene, this.thumbCam, outCvs, this.scene.background);
      });
      this._clearGroup(this.actorGroup);
    }

    _captureSceneToCanvas(sceneObj, camObj, destCanvas, bgCol) {
      const prevBg = sceneObj.background;
      const prevAlpha = this.renderer.getClearAlpha();
      const prevSize = new THREE.Vector2();
      this.renderer.getSize(prevSize);
      const prevPR = this.renderer.getPixelRatio();

      sceneObj.background = bgCol;
      this.renderer.setPixelRatio(1);
      this.renderer.setSize(destCanvas.width, destCanvas.height, false);
      if (!bgCol) this.renderer.setClearColor(0x000000, 0);
      this.renderer.render(sceneObj, camObj);

      const ctx = destCanvas.getContext('2d');
      ctx.clearRect(0, 0, destCanvas.width, destCanvas.height);
      ctx.drawImage(this.renderer.domElement, 0, 0, destCanvas.width, destCanvas.height);

      sceneObj.background = prevBg;
      this.renderer.setClearAlpha(prevAlpha);
      this.renderer.setPixelRatio(prevPR);
      this.renderer.setSize(prevSize.x, prevSize.y, false);
    }

    renderFrame(dt, nowSec, overlayState) {
      const damp = 1 - Math.exp(-9 * dt);
      let diff = this.targetYaw - this.currentYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.currentYaw += diff * damp;
      this.currentZoom += (this.targetZoom - this.currentZoom) * damp;

      const horiz = Math.cos(ISO_ELEV) * this.camDist;
      this.camera.position.set(
        Math.sin(this.currentYaw) * horiz,
        Math.sin(ISO_ELEV) * this.camDist,
        Math.cos(this.currentYaw) * horiz
      );
      this.camera.lookAt(0, 0.24, 0);
      this.camera.zoom = this.currentZoom;
      this.camera.updateProjectionMatrix();

      const camHoriz = new THREE.Vector3(Math.sin(this.currentYaw), 0, Math.cos(this.currentYaw));
      this.cutawayWalls.forEach((cw) => {
        const facing = cw.normal.dot(camHoriz) > 0.12;
        const goal = facing ? 0.14 : 1.0;
        cw.curScale += (goal - cw.curScale) * damp;
        cw.pivot.scale.y = cw.curScale;
      });

      for (let i = 0; i < 36; i++) {
        const m = this.facMeshes[i];
        if (m && m.userData.popAnim < 1.0) {
          m.userData.popAnim = Math.min(1.0, m.userData.popAnim + dt * 4.2);
          const p = m.userData.popAnim;
          const backOut = 1 + 1.8 * Math.pow(p - 1, 3) + 0.8 * Math.pow(p - 1, 2);
          m.scale.setScalar(Math.max(0.1, backOut));
        }
      }

      if (this.waterMesh && this.waterMesh.geometry.attributes.position && this.waterMesh.userData.basePos) {
        const pos = this.waterMesh.geometry.attributes.position;
        const base = this.waterMesh.userData.basePos;
        for (let i = 0; i < pos.count; i++) {
          const bx = base[i * 3];
          const bz = base[i * 3 + 2];
          pos.array[i * 3 + 1] = Math.sin(bx * 0.9 + nowSec * 2.4) * 0.06 + Math.cos(bz * 0.8 + nowSec * 2.0) * 0.06;
        }
        pos.needsUpdate = true;
      }

      if (this.bossGroup) {
        this.bossGroup.visible = Boolean(overlayState.boss && overlayState.boss.active);
        if (this.bossGroup.visible) {
          this.bossGroup.position.y = -0.4 + Math.sin(nowSec * 2.5) * 0.08;
          this.bossGroup.rotation.z = Math.sin(nowSec * 1.8) * 0.04;
        }
      }

      for (let i = this.fxGroup.children.length - 1; i >= 0; i--) {
        const p = this.fxGroup.children[i];
        p.position.x += p.userData.vx * dt;
        p.position.y += p.userData.vy * dt;
        p.position.z += p.userData.vz * dt;
        p.userData.vy -= 5.8 * dt;
        p.userData.life -= dt;
        p.scale.setScalar(Math.max(0.01, p.userData.life * 1.5));
        if (p.userData.life <= 0) this.fxGroup.remove(p);
      }

      this.renderer.render(this.scene, this.camera);
      this._drawCrispOverlay(overlayState);
    }

    _drawCrispOverlay(st) {
      if (!this.octx || !this.overlay) return;
      const ctx = this.octx;
      const w = this.overlay.width;
      const h = this.overlay.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.clearRect(0, 0, w, h);

      const drawPill = (sx, sy, text, bg, fg) => {
        ctx.save();
        ctx.font = `800 ${Math.round(12 * dpr)}px "Inter", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei UI", sans-serif`;
        const tw = Math.ceil(ctx.measureText(text).width);
        const pw = tw + Math.round(12 * dpr);
        const ph = Math.round(20 * dpr);
        const x = Math.round(sx - pw / 2);
        const y = Math.round(sy - ph / 2);
        ctx.fillStyle = '#361c04';
        ctx.fillRect(x - 2, y - 2, pw + 4, ph + 4);
        ctx.fillStyle = bg;
        ctx.fillRect(x, y, pw, ph);
        ctx.fillStyle = fg;
        ctx.fillText(text, x + Math.round(6 * dpr), y + Math.round(14.5 * dpr));
        ctx.restore();
      };

      if (st.pairs) {
        st.pairs.forEach((pr) => {
          const w1 = gridToWorld(pr.x1, pr.y1);
          const w2 = gridToWorld(pr.x2, pr.y2);
          const sp = this.projectToOverlay((w1.x + w2.x) / 2, 1.05, (w1.z + w2.z) / 2);
          drawPill(sp.x, sp.y, '★连携', '#ffca38', '#361c04');
        });
      }

      if (st.hoverHits && st.hoverHits.length > 0) {
        const hw = gridToWorld(st.hoverGx, st.hoverGy);
        const hScreen = this.projectToOverlay(hw.x, 0.55, hw.z);
        st.hoverHits.forEach((hit) => {
          const nw = gridToWorld(hit.nx, hit.ny);
          const nScreen = this.projectToOverlay(nw.x, 0.55, nw.z);
          ctx.save();
          ctx.strokeStyle = '#ef5b46';
          ctx.lineWidth = 2.5 * dpr;
          ctx.setLineDash([6 * dpr, 4 * dpr]);
          ctx.beginPath();
          ctx.moveTo(hScreen.x, hScreen.y);
          ctx.lineTo(nScreen.x, nScreen.y);
          ctx.stroke();
          ctx.restore();
          drawPill(
            (hScreen.x + nScreen.x) / 2,
            (hScreen.y + nScreen.y) / 2 - 14 * dpr,
            `✨${st.synergyTerm}:${hit.name}`,
            '#ef5b46',
            '#ffffff'
          );
        });
      }

      if (st.hasBoss && st.boss && st.boss.active) {
        const bp = this.projectToOverlay(6.75, 2.2, 1.45);
        const bw = Math.round(78 * dpr);
        const bh = Math.round(9 * dpr);
        ctx.fillStyle = '#24140a';
        ctx.fillRect(bp.x - bw / 2 - 2, bp.y - 2, bw + 4, bh + 4);
        ctx.fillStyle = '#4ec244';
        ctx.fillRect(bp.x - bw / 2, bp.y, Math.max(4, Math.round((st.boss.hp / st.boss.maxHp) * bw)), bh);
        drawPill(bp.x, bp.y - 14 * dpr, `幽灵海怪船 HP ${st.boss.hp}`, '#5c33cc', '#ffffff');
      }

      if (st.emotes) {
        st.emotes.forEach((em) => {
          const ep = this.projectToOverlay(em.wx, 1.05, em.wz);
          drawPill(ep.x, ep.y, em.icon, '#ffffff', '#28190d');
        });
      }

      if (st.floaters) {
        st.floaters.forEach((fl) => {
          const fp = this.projectToOverlay(fl.wx, fl.wy, fl.wz);
          drawPill(fp.x, fp.y, fl.text, fl.bg, fl.fg);
        });
      }
    }

    _clearGroup(grp) {
      while (grp.children.length > 0) grp.remove(grp.children[0]);
    }
  }

  window.DioramaEngine = DioramaEngine;
  window.DIORAMA_GRID = { gridToWorld, worldToGrid, TILE, BUILD_SIZE };
})();
