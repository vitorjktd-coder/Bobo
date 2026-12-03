import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const _qParent = new THREE.Quaternion();
const _qWorld = new THREE.Quaternion();
const _qLocal = new THREE.Quaternion();
const _qSwing = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _v = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();

const UP = new THREE.Vector3(0, 1, 0);
const FORWARD = new THREE.Vector3(0, 0, 1);

function smoothstep(edge0, edge1, x) {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function makeShadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 124);
  g.addColorStop(0, 'rgba(12,5,8,0.62)');
  g.addColorStop(0.45, 'rgba(12,5,8,0.34)');
  g.addColorStop(1, 'rgba(12,5,8,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBlushTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, 'rgba(255,128,140,0.9)');
  g.addColorStop(0.42, 'rgba(255,110,126,0.55)');
  g.addColorStop(1, 'rgba(255,90,110,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  // A few tiny freckle-like dots keep it from looking like a perfect blob.
  ctx.fillStyle = 'rgba(255,150,150,0.28)';
  for (const [x, y, r] of [[48, 62, 1.2], [58, 76, 1], [70, 58, 1.1], [80, 72, 0.9], [64, 82, 0.8]]) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeMouthTexture(kind) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 96;
  const ctx = c.getContext('2d');
  const dark = '#5a2329';
  const deep = '#3c141b';
  const lip = '#a84c55';
  const tongue = '#d97b82';
  const teeth = '#fff2ea';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (kind === 'neutral') {
    ctx.strokeStyle = dark;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(40, 49);
    ctx.quadraticCurveTo(64, 57, 88, 49);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,175,165,0.28)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(46, 54);
    ctx.quadraticCurveTo(64, 60, 82, 54);
    ctx.stroke();
  } else if (kind === 'smile') {
    ctx.strokeStyle = dark;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(24, 44);
    ctx.quadraticCurveTo(64, 70, 104, 44);
    ctx.stroke();
    ctx.fillStyle = 'rgba(120,40,48,0.22)';
    ctx.beginPath();
    ctx.moveTo(30, 46);
    ctx.quadraticCurveTo(64, 66, 98, 46);
    ctx.quadraticCurveTo(64, 51, 30, 46);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,170,160,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(38, 54);
    ctx.quadraticCurveTo(64, 69, 90, 54);
    ctx.stroke();
  } else if (kind === 'open') {
    ctx.fillStyle = deep;
    ctx.beginPath();
    ctx.ellipse(64, 52, 22, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = tongue;
    ctx.beginPath();
    ctx.ellipse(64, 59, 13, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = teeth;
    ctx.beginPath();
    ctx.ellipse(64, 44, 15, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = lip;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(64, 52, 23, 15, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = deep;
    ctx.beginPath();
    ctx.ellipse(64, 50, 27, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = tongue;
    ctx.beginPath();
    ctx.ellipse(64, 62, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = teeth;
    ctx.beginPath();
    ctx.ellipse(64, 37, 18, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = lip;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(64, 50, 28, 20, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeGlowSprite(texture, color, size) {
  const mat = new THREE.SpriteMaterial({
    map: texture,
    color,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    depthTest: true,
    blending: THREE.AdditiveBlending,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(size, size * 0.62, 1);
  return sprite;
}

/**
 * Annie — a light, rigged character with a custom seated idle.
 *
 * The source GLB is a T-pose with dedicated breast bones. Everything here is
 * authored in metres: the hips are placed on the sofa cushion (y 0.69) and the
 * limbs are aimed with world-space directions so the pose survives any rig
 * hierarchy changes. Reactions are layered on top of a saved seated base pose.
 */
export class Character {
  constructor(scene, { url = './models/annie.glb' } = {}) {
    this.scene = scene;
    this.url = url;
    this.group = new THREE.Group();
    this.group.name = 'Maya';
    this.group.position.set(0, 0, 0);
    scene.add(this.group);

    this.model = null;
    this.bones = {};
    this.restLocal = new Map();
    this.basePose = new Map();
    this.materials = [];
    this.mouthMaterial = null;
    this.mouthMesh = null;
    this.mouthPlane = null;
    this.mouthTextures = {};
    this.mouthState = '';
    this.eyeMaterials = [];
    this.browMaterial = null;
    this.blinkUniform = { value: 0 };
    this.browUniform = { value: 0.8 };
    this.blushSprites = [];
    this.shadows = [];

    this.pointer = new THREE.Vector2();
    this.smoothPointer = new THREE.Vector2();
    this.lookTarget = new THREE.Vector3(0.24, 1.28, 2.3);
    this.talking = 0;
    this.reaction = 'idle';
    this.reactionTime = 0;
    this.reactionDuration = 0;
    this.lean = 0;
    this.leanTarget = 0;
    this.prevLean = 0;
    this.headYaw = 0;
    this.prevHeadYaw = 0;
    this.time = 0;
    this.ready = false;
    this.jiggleIntensity = 1;
    this.hairBones = [];
    this.dance = {
      active: false,
      energy: 0,
      time: 0,
      mode: 0,
      previousMode: 0,
      modeTime: 0,
      modeDuration: 9.5,
      blend: 1,
    };

    // p.x = forward/back swing, p.y = side swing (radians)
    this.jiggle = {
      L: { p: new THREE.Vector2(), v: new THREE.Vector2(), k: 54, c: 6.6 },
      R: { p: new THREE.Vector2(), v: new THREE.Vector2(), k: 49, c: 6.2 },
    };

    this.blink = {
      next: 2.6 + Math.random() * 2.8,
      time: 0,
      duration: 0.16,
      amount: 0,
    };
    this.blush = { value: 0, target: 0 };
  }

  async load(onProgress) {
    const loader = new GLTFLoader();
    const gltf = await loader.loadAsync(this.url, (event) => {
      if (onProgress && event.total) onProgress(event.loaded / event.total);
    });

    const model = gltf.scene;
    this.model = model;
    this.group.add(model);

    model.traverse((object) => {
      if (object.isMesh) {
        object.castShadow = true;
        object.receiveShadow = false;
        object.frustumCulled = false;
        const mats = Array.isArray(object.material) ? object.material : [object.material];
        for (const mat of mats) {
          this.materials.push(mat);
          // The model is unlit toon art. A gentle warm tint helps it sit inside
          // the amber apartment lighting without losing the painted shading.
          if (mat.color) {
            if (/SKIN/i.test(mat.name || '')) {
              mat.color.multiplyScalar(1.02).lerp(new THREE.Color(0xffc6a4), 0.22);
            } else {
              mat.color.multiplyScalar(0.96).lerp(new THREE.Color(0xffddc8), 0.1);
            }
          }
          mat.toneMapped = true;
          if (mat.map) mat.map.anisotropy = 4;
          if (/FaceMouth/i.test(mat.name || '')) {
            this.mouthMaterial = mat;
            this.mouthMesh = object;
          }
          if (/FaceBrow/i.test(mat.name || '')) this.browMaterial = mat;
          if (/EyeWhite|EyeIris|EyeHighlight|EyeExtra|FaceEyeline|FaceEyelash/i.test(mat.name || '')) {
            this.eyeMaterials.push(mat);
          }
        }
      }
      if (object.isBone) {
        this.restLocal.set(object, object.quaternion.clone());
        const name = object.name;
        const put = (key, re) => {
          if (!this.bones[key] && re.test(name)) this.bones[key] = object;
        };
        put('hips', /Hips_/i);
        put('spine', /Spine_/i);
        put('chest', /Chest_/i);
        put('neck', /Neck_/i);
        put('head', /Head_/i);
        put('breastL', /Breast_L/i);
        put('breastR', /Breast_R/i);
        put('bustL', /Bust2_L|J_Sec_L_Bust2/i);
        put('bustR', /Bust2_R|J_Sec_R_Bust2/i);
        put('leftShoulder', /Left[_ ]shoulder/i);
        put('rightShoulder', /Right[_ ]shoulder/i);
        put('leftArm', /Left[_ ]arm_/i);
        put('rightArm', /Right[_ ]arm_/i);
        put('leftElbow', /Left[_ ]elbow/i);
        put('rightElbow', /Right[_ ]elbow/i);
        put('leftWrist', /Left[_ ]wrist/i);
        put('rightWrist', /Right[_ ]wrist/i);
        put('leftLeg', /Left[_ ]leg_/i);
        put('rightLeg', /Right[_ ]leg_/i);
        put('leftKnee', /Left[_ ]knee/i);
        put('rightKnee', /Right[_ ]knee/i);
        put('leftAnkle', /Left[_ ]ankle/i);
        put('rightAnkle', /Right[_ ]ankle/i);
        put('leftToe', /Left[_ ]toe/i);
        put('rightToe', /Right[_ ]toe/i);
        put('eyeL', /^Eye_L/i);
        put('eyeR', /^Eye_R/i);
        if (/HairJoint/i.test(name)) this.hairBones.push(object);

        const finger = name.match(/^(Index|Little|Middle|Ring|Thumb)(?:Finger)?(\d)_?([LR])/);
        if (finger) this.bones[`${finger[1]}${finger[2]}${finger[3]}`] = object;
      }
    });

    this.poseSeated();
    this.snapshotBasePose();
    this.buildFaceShaders();
    this.buildBlush();
    this.addSoftShadow();
    this.ready = true;
    return this;
  }

  // ---------- Pose authoring ----------

  aimBone(bone, dir, roll = 0) {
    if (!bone || !bone.parent) return;
    bone.parent.updateWorldMatrix(true, false);
    bone.parent.getWorldQuaternion(_qParent);
    _qWorld.copy(_qParent).multiply(this.restLocal.get(bone));
    _v.copy(UP).applyQuaternion(_qWorld).normalize();
    _qSwing.setFromUnitVectors(_v, _v2.copy(dir).normalize());
    _qWorld.premultiply(_qSwing);
    if (roll) _qWorld.multiply(_qLocal.setFromAxisAngle(UP, roll));
    bone.quaternion.copy(_qParent.invert().multiply(_qWorld));
    bone.updateMatrixWorld(true);
  }

  aimHead(point) {
    const head = this.bones.head;
    if (!head || !head.parent) return;
    head.parent.updateWorldMatrix(true, false);
    head.parent.getWorldQuaternion(_qParent);
    _qWorld.copy(_qParent).multiply(this.basePose.get(head) || this.restLocal.get(head));
    head.getWorldPosition(_v);
    _v2.copy(point).sub(_v).normalize();
    _v3.copy(FORWARD).applyQuaternion(_qWorld).normalize();
    _qSwing.setFromUnitVectors(_v3, _v2);
    _qWorld.premultiply(_qSwing);
    head.quaternion.copy(_qParent.invert().multiply(_qWorld));
    head.updateMatrixWorld(true);
  }

  poseSeated() {
    const model = this.model;
    if (!model) return;
    for (const [bone, q] of this.restLocal) bone.quaternion.copy(q);
    model.position.set(0, 0, 0);
    model.updateMatrixWorld(true);

    // Pin the hips onto the cushion (seat top is 0.69 m).
    const hips = this.bones.hips;
    if (hips) {
      hips.getWorldPosition(_v);
      model.position.set(-_v.x, 0.78 - _v.y, -0.56 - _v.z);
      model.updateMatrixWorld(true);
    }

    const lean = THREE.MathUtils.degToRad(10);
    const thigh = THREE.MathUtils.degToRad(8);
    const shin = THREE.MathUtils.degToRad(20);

    this.aimBone(this.bones.spine, new THREE.Vector3(0, Math.cos(lean), Math.sin(lean)));
    this.aimBone(this.bones.chest, new THREE.Vector3(0, Math.cos(lean * 0.8), Math.sin(lean * 0.8)));
    this.aimBone(this.bones.neck, new THREE.Vector3(0, Math.cos(lean * 0.35), Math.sin(lean * 0.35) + 0.04));
    this.aimHead(this.lookTarget);

    this.aimBone(this.bones.leftLeg, new THREE.Vector3(0.26, -Math.sin(thigh), Math.cos(thigh)));
    this.aimBone(this.bones.rightLeg, new THREE.Vector3(-0.26, -Math.sin(thigh), Math.cos(thigh)));
    this.aimBone(this.bones.leftKnee, new THREE.Vector3(0.02, -Math.cos(shin), Math.sin(shin)));
    this.aimBone(this.bones.rightKnee, new THREE.Vector3(-0.02, -Math.cos(shin), Math.sin(shin)));
    this.aimBone(this.bones.leftAnkle, new THREE.Vector3(0.02, -0.02, 1));
    this.aimBone(this.bones.rightAnkle, new THREE.Vector3(-0.02, -0.02, 1));

    this.aimBone(this.bones.leftShoulder, new THREE.Vector3(0.96, -0.22, 0.1));
    this.aimBone(this.bones.rightShoulder, new THREE.Vector3(-0.96, -0.22, 0.1));
    this.aimBone(this.bones.leftArm, new THREE.Vector3(0.24, -0.92, 0.2));
    this.aimBone(this.bones.rightArm, new THREE.Vector3(-0.24, -0.92, 0.2));
    this.aimBone(this.bones.leftElbow, new THREE.Vector3(0.3, -0.52, 0.82), 1.05);
    this.aimBone(this.bones.rightElbow, new THREE.Vector3(-0.3, -0.52, 0.82), -1.05);

    // Relax the fingers instead of leaving a splayed T-pose hand.
    for (const side of ['L', 'R']) {
      for (const finger of ['Index', 'Little', 'Middle', 'Ring']) {
        for (let i = 1; i <= 3; i += 1) {
          const bone = this.bones[`${finger}${i}${side}`];
          if (bone) bone.rotateX(-0.11);
        }
      }
      const thumb = this.bones[`Thumb1${side}`];
      if (thumb) thumb.rotateX(-0.1);
    }

    model.updateMatrixWorld(true);
    this.modelBasePosition = model.position.clone();
  }

  snapshotBasePose() {
    this.basePose.clear();
    this.model.traverse((object) => {
      if (object.isBone) this.basePose.set(object, object.quaternion.clone());
    });
    for (const eye of [this.bones.eyeL, this.bones.eyeR]) {
      if (eye) eye.userData.baseScale = eye.scale.clone();
    }
  }

  // ---------- Expressive extras ----------

  buildFaceShaders() {
    // Eye blinks: squash the eye-white, iris, liner and lash vertices toward
    // the eye line. This works without morph targets and keeps the closed eye
    // reading as a clean horizontal line.
    for (const material of this.eyeMaterials) {
      material.onBeforeCompile = (shader) => {
        shader.uniforms.uBlink = this.blinkUniform;
        shader.vertexShader = `
          uniform float uBlink;
        ` + shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           float eyeCenter = 1.444;
           transformed.y = eyeCenter + (transformed.y - eyeCenter) * (1.0 - uBlink * 0.92);`,
        );
      };
      material.customProgramCacheKey = () => 'annie-eye-blink-v1';
      material.needsUpdate = true;
    }

    // Brows: lift the inner ends so the resting face reads friendly instead
    // of stern. Reactions can push this value up or down.
    if (this.browMaterial) {
      const material = this.browMaterial;
      material.onBeforeCompile = (shader) => {
        shader.uniforms.uBrow = this.browUniform;
        shader.vertexShader = `
          uniform float uBrow;
        ` + shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           float inner = 1.0 - smoothstep(0.006, 0.055, abs(position.x));
           transformed.y += uBrow * 0.014 * inner + uBrow * 0.002;
           transformed.x += sign(position.x) * uBrow * 0.006 * inner;`,
        );
      };
      material.customProgramCacheKey = () => 'annie-brow-v1';
      material.needsUpdate = true;
    }

    // The authored mouth is an inset mesh that cannot open or smile. Hide it
    // and draw a small animated mouth just in front of the face instead.
    this.mouthTextures = {
      neutral: makeMouthTexture('neutral'),
      smile: makeMouthTexture('smile'),
      open: makeMouthTexture('open'),
      laugh: makeMouthTexture('laugh'),
    };
    if (this.mouthMesh) this.mouthMesh.visible = false;
    if (!this.bones.head) return;
    const material = new THREE.MeshBasicMaterial({
      map: this.mouthTextures.smile,
      transparent: true,
      opacity: 0.98,
      depthWrite: false,
      depthTest: true,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    this.mouthPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.041, 0.028), material);
    this.mouthPlane.position.set(0, 0.002, 0.112);
    this.mouthPlane.renderOrder = 6;
    this.mouthPlane.frustumCulled = false;
    this.bones.head.add(this.mouthPlane);
  }

  setMouthState(state) {
    if (this.mouthState === state || !this.mouthPlane) return;
    this.mouthState = state;
    const map = this.mouthTextures[state];
    if (!map) return;
    this.mouthPlane.material.map = map;
    this.mouthPlane.material.needsUpdate = true;
  }

  buildBlush() {
    if (!this.bones.head) return;
    const texture = makeBlushTexture();
    const head = this.bones.head;
    // The head bone's local +Y is up and +Z is forward, so these cheeks stay
    // attached correctly no matter where the body root is placed.
    const points = [
      new THREE.Vector3(0.052, 0.038, 0.104),
      new THREE.Vector3(-0.052, 0.038, 0.104),
    ];
    for (const local of points) {
      const mat = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        depthTest: true,
        blending: THREE.NormalBlending,
        toneMapped: false,
      });
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(0.072, 0.046), mat);
      plane.position.copy(local);
      plane.position.z += 0.004;
      plane.renderOrder = 4;
      head.add(plane);
      this.blushSprites.push(plane);
    }
  }

  addSoftShadow() {
    const texture = makeShadowTexture();
    const addBlob = (w, h, x, y, z, opacity) => {
      const mat = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        opacity,
        depthWrite: false,
        color: 0x2a1216,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x, y, z);
      mesh.renderOrder = 1;
      this.group.add(mesh);
      this.shadows.push(mesh);
    };
    addBlob(1.15, 0.62, 0, 0.696, -0.59, 0.6);
    addBlob(1.25, 0.55, 0, 0.012, -0.12, 0.38);
  }

  // ---------- Public controls ----------

  setPointer(nx, ny) {
    this.pointer.set(THREE.MathUtils.clamp(nx, -1, 1), THREE.MathUtils.clamp(ny, -1, 1));
  }

  setLookTarget(target) {
    this.lookTarget.copy(target);
  }

  say(duration = 2.8) {
    this.talking = Math.max(this.talking, duration);
  }

  impulse(side, pitch, roll, delay = 0) {
    this.pendingImpulses = this.pendingImpulses || [];
    this.pendingImpulses.push({ side, pitch, roll, delay });
  }

  react(kind) {
    this.reaction = kind;
    this.reactionDuration = {
      laugh: 2.0,
      shy: 1.8,
      tease: 1.5,
      soft: 1.5,
      nod: 0.9,
      sit: 1.4,
    }[kind] ?? 1.2;
    this.reactionTime = this.reactionDuration;

    if (kind === 'laugh') {
      this.impulse('L', 0.9, 0.12);
      this.impulse('R', 0.85, -0.1, 0.035);
      this.impulse('L', 0.35, -0.05, 0.22);
      this.impulse('R', 0.3, 0.06, 0.26);
      this.leanTarget = 0.045;
      this.blush.target = 0.36;
    } else if (kind === 'shy') {
      this.impulse('L', 0.42, 0.04);
      this.impulse('R', 0.38, -0.04, 0.03);
      this.leanTarget = -0.03;
      this.blush.target = 0.95;
    } else if (kind === 'tease') {
      this.impulse('R', 0.34, -0.06);
      this.leanTarget = -0.02;
      this.blush.target = 0.2;
    } else if (kind === 'soft') {
      this.impulse('L', 0.24, 0.02);
      this.impulse('R', 0.23, -0.02, 0.03);
      this.leanTarget = 0.065;
      this.blush.target = 0.62;
    } else if (kind === 'sit') {
      this.impulse('L', 0.38, 0.02);
      this.impulse('R', 0.36, -0.02, 0.03);
      this.leanTarget = 0.02;
    } else {
      this.blush.target = 0.15;
    }
  }

  applyWorldDelta(bone, x, y, z) {
    if (!bone) return;
    bone.parent.updateWorldMatrix(true, false);
    bone.parent.getWorldQuaternion(_qParent);
    _euler.set(x, y, z, 'YXZ');
    _qWorld.setFromEuler(_euler);
    _qLocal.copy(_qParent).invert().multiply(_qWorld).multiply(_qParent);
    bone.quaternion.premultiply(_qLocal);
  }

  // ---------- Frame update ----------

  update(dt, elapsed, mouseActive = false) {
    if (!this.ready) return;
    this.time = elapsed;
    dt = Math.min(dt, 0.05);

    const t = elapsed;
    this.talking = Math.max(0, this.talking - dt);
    if (this.reactionTime > 0) {
      this.reactionTime = Math.max(0, this.reactionTime - dt);
      if (this.reactionTime === 0) this.reaction = 'idle';
    }

    // Sensual seated dance: a slow 84 BPM loop that rotates through three
    // moves (hip sway, body wave, shoulder shimmy) with a soft crossfade.
    const dance = this.dance;
    dance.time += dt;
    const danceTarget = dance.active ? 1 : 0;
    const danceRate = danceTarget ? 2.0 : 1.5;
    dance.energy += (danceTarget - dance.energy) * (1 - Math.exp(-dt * danceRate));
    if (dance.energy < 0.001) dance.energy = 0;
    if (dance.active) {
      dance.modeTime += dt;
      if (dance.modeTime >= dance.modeDuration) {
        dance.previousMode = dance.mode;
        dance.mode = (dance.mode + 1) % 3;
        dance.modeTime = 0;
        dance.blend = 0;
      }
      dance.blend = Math.min(1, dance.blend + dt / 1.4);
    }
    const dE = dance.energy;
    const dBlend = smoothstep(0, 1, dance.blend);
    const modeW = [0, 0, 0];
    if (dE > 0) {
      modeW[dance.mode] += dBlend;
      if (dance.blend < 1) modeW[dance.previousMode] += 1 - dBlend;
    }
    const danceGain = 1.55;
    const swayW = modeW[0] * dE * danceGain;
    const waveW = modeW[1] * dE * danceGain;
    const shimmyW = modeW[2] * dE * danceGain;
    const beat = dance.time * (84 / 60) * Math.PI * 2;
    const slow = Math.sin(beat * 0.5);
    const slowB = Math.sin(beat * 0.5 + 1.05);
    const fast = Math.sin(beat * 2);

    // Start from the authored seated pose.
    for (const [bone, q] of this.basePose) bone.quaternion.copy(q);
    this.model.updateMatrixWorld(true);

    this.smoothPointer.lerp(this.pointer, 1 - Math.pow(0.0015, dt));
    const happy = Math.max(
      this.reaction === 'laugh' ? 1 : this.reaction === 'soft' ? 0.45 : 0,
      Math.min(1, dE * 0.9),
    );
    const talking = this.talking > 0 ? 1 : 0;
    const talkWave = Math.sin(t * 5.1) * 0.5 + Math.sin(t * 3.3 + 0.7) * 0.5;
    const breathe = Math.sin(t * 1.35);
    const sway = Math.sin(t * 0.7 + 0.4) * 0.6 + Math.sin(t * 0.31) * 0.4;

    this.leanTarget += (0 - this.leanTarget) * (1 - Math.pow(0.08, dt));
    this.lean += (this.leanTarget + (happy ? 0.02 : 0)) * 0.14 - this.lean * 0.14;
    const leanVelocity = (this.lean - this.prevLean) / Math.max(dt, 0.001);
    this.prevLean = this.lean;

    let bounce = 0;
    if (this.reaction === 'laugh') {
      const p = 1 - this.reactionTime / this.reactionDuration;
      bounce = Math.sin(p * Math.PI * 5.5) * (1 - p) * 0.06;
    } else if (this.reaction === 'sit') {
      const p = 1 - this.reactionTime / this.reactionDuration;
      bounce = -Math.exp(-p * 7) * Math.sin(p * 18) * 0.05;
    } else if (this.reaction === 'nod') {
      const p = 1 - this.reactionTime / this.reactionDuration;
      bounce = Math.sin(p * Math.PI * 2) * (1 - p) * 0.02;
    }
    bounce += dE * 0.011 * Math.sin(beat * 0.5 + 0.5);

    const danceSpineX = waveW * 0.045 * slowB + swayW * 0.012 * slow + shimmyW * 0.01 * fast;
    const danceSpineY = swayW * 0.02 * Math.sin(beat * 0.5 + 0.4) + waveW * 0.015 * slowB;
    const danceSpineZ = -swayW * 0.04 * slow - shimmyW * 0.016 * fast;
    const danceChestX = waveW * 0.035 * slowB + swayW * 0.008 * slow + shimmyW * 0.008 * fast;
    const danceChestY = swayW * 0.015 * slow + waveW * 0.012 * slowB;
    const danceChestZ = -swayW * 0.035 * slow - shimmyW * 0.014 * fast;
    const danceHipX = waveW * 0.018 * slowB + shimmyW * 0.004 * fast;
    const danceHipY = swayW * 0.035 * Math.sin(beat * 0.5 + 0.3) + shimmyW * 0.012 * fast;
    const danceHipZ = swayW * 0.06 * slow + waveW * 0.02 * slowB + shimmyW * 0.024 * fast;

    if (this.bones.spine) {
      this.applyWorldDelta(
        this.bones.spine,
        this.lean * 0.85 + bounce * 0.45 + breathe * 0.004 + danceSpineX,
        sway * 0.008 + danceSpineY,
        danceSpineZ,
      );
    }
    if (this.bones.chest) {
      this.applyWorldDelta(
        this.bones.chest,
        this.lean * 0.5 + bounce * 0.9 + breathe * 0.006 + danceChestX,
        (talking ? talkWave * 0.007 : 0) + sway * 0.005 + danceChestY,
        Math.sin(t * 0.45) * 0.004 + danceChestZ,
      );
    }
    if (this.bones.hips) {
      this.applyWorldDelta(this.bones.hips, danceHipX, danceHipY, sway * 0.005 + danceHipZ);
    }

    this.model.updateMatrixWorld(true);

    // Real gaze: she looks at the camera, with an idle drift and a little
    // pointer-led curiosity layered on top.
    this.aimHead(this.lookTarget);
    const idleGlanceX = Math.sin(t * 0.23) * 0.5 + Math.sin(t * 0.11 + 1.2) * 0.5;
    const idleGlanceY = Math.sin(t * 0.17 + 2.1);
    const pointerX = this.smoothPointer.x * (mouseActive ? 0.9 : 0.3);
    const pointerY = this.smoothPointer.y * (mouseActive ? 0.75 : 0.15);
    let yaw = pointerX * 0.11 + idleGlanceX * 0.016 + (talking ? talkWave * 0.01 : 0);
    let pitch = -pointerY * 0.055 + Math.sin(t * 0.83) * 0.008;
    let roll = Math.sin(t * 0.57) * 0.01 + idleGlanceX * 0.004;

    if (this.reaction === 'laugh') {
      const p = 1 - this.reactionTime / this.reactionDuration;
      yaw += Math.sin(p * Math.PI * 3) * 0.022;
      pitch -= Math.sin(p * Math.PI * 4) * 0.03;
      roll += Math.sin(p * Math.PI * 2) * 0.045;
    } else if (this.reaction === 'shy') {
      const p = 1 - this.reactionTime / this.reactionDuration;
      const fade = Math.sin(Math.min(1, p * 1.3) * Math.PI);
      yaw += 0.11 * fade;
      pitch += 0.075 * fade;
      roll -= 0.05 * fade;
    } else if (this.reaction === 'tease') {
      const p = 1 - this.reactionTime / this.reactionDuration;
      const fade = Math.sin(Math.min(1, p * 1.4) * Math.PI);
      yaw += 0.035 * fade;
      pitch -= 0.038 * fade;
      roll += 0.06 * fade;
    } else if (this.reaction === 'soft') {
      const p = 1 - this.reactionTime / this.reactionDuration;
      const fade = Math.sin(Math.min(1, p * 1.4) * Math.PI);
      yaw += 0.025 * fade;
      pitch -= 0.025 * fade;
      roll -= 0.035 * fade;
    } else if (this.reaction === 'nod') {
      pitch -= Math.sin((1 - this.reactionTime / this.reactionDuration) * Math.PI) * 0.07;
    }

    if (dE > 0.01) {
      yaw += swayW * 0.075 * Math.sin(beat * 0.5 + 0.7) + waveW * 0.035 * slowB + shimmyW * 0.045 * fast;
      pitch += waveW * 0.03 * Math.sin(beat * 0.5 + 1.9) + swayW * 0.012 * slow + shimmyW * 0.012 * fast;
      roll += swayW * 0.07 * slowB + shimmyW * 0.05 * fast;
    }
    yaw = THREE.MathUtils.clamp(yaw, -0.3, 0.3);
    pitch = THREE.MathUtils.clamp(pitch, -0.16, 0.16);
    this.headYaw = yaw;
    this.applyWorldDelta(this.bones.head, pitch, yaw, roll);

    // Conversational gestures stay small and inside the seated silhouette.
    const gesture = talking ? talkWave : 0;
    const shy = this.reaction === 'shy' ? 1 : 0;
    const tease = this.reaction === 'tease' ? 1 : 0;
    if (this.bones.leftShoulder) {
      this.applyWorldDelta(this.bones.leftShoulder, shimmyW * 0.008 * fast, shimmyW * 0.01 * fast, breathe * 0.005 + happy * 0.01 + bounce * 0.1 + shimmyW * 0.03 * fast + swayW * 0.008 * slow);
    }
    if (this.bones.rightShoulder) {
      this.applyWorldDelta(this.bones.rightShoulder, -shimmyW * 0.008 * fast, -shimmyW * 0.01 * fast, -breathe * 0.005 - happy * 0.01 - bounce * 0.1 - shimmyW * 0.03 * fast - swayW * 0.008 * slow);
    }
    if (this.bones.leftArm) {
      this.applyWorldDelta(
        this.bones.leftArm,
        gesture * 0.02 + shy * 0.015 + waveW * 0.03 * slowB + shimmyW * 0.006 * fast,
        gesture * 0.008 + swayW * 0.008 * slow,
        -happy * 0.014 - bounce * 0.16 - shy * 0.05 + swayW * 0.022 * slow + waveW * 0.012 * slowB,
      );
    }
    if (this.bones.rightArm) {
      this.applyWorldDelta(
        this.bones.rightArm,
        -gesture * 0.019 + shy * 0.02 - waveW * 0.03 * slowB - shimmyW * 0.006 * fast,
        -gesture * 0.007 - swayW * 0.008 * slow,
        happy * 0.011 + bounce * 0.14 + shy * 0.05 - swayW * 0.022 * slow - waveW * 0.012 * slowB,
      );
    }
    if (this.bones.leftElbow) {
      this.applyWorldDelta(this.bones.leftElbow, gesture * 0.026 + shy * 0.02 + waveW * 0.02 * slowB, 0, -gesture * 0.01 + swayW * 0.01 * slow);
    }
    if (this.bones.rightElbow) {
      this.applyWorldDelta(this.bones.rightElbow, -gesture * 0.03 + shy * 0.03 + waveW * 0.02 * slowB, 0, gesture * 0.008 - swayW * 0.01 * slow);
    }
    if (this.bones.leftWrist) {
      this.applyWorldDelta(this.bones.leftWrist, gesture * 0.02 + swayW * 0.016 * slow, 0, tease * 0.02 + shimmyW * 0.012 * fast);
    }
    if (this.bones.rightWrist) {
      this.applyWorldDelta(this.bones.rightWrist, -gesture * 0.018 - swayW * 0.016 * slow, 0, -tease * 0.02 - shimmyW * 0.012 * fast);
    }

    this.model.updateMatrixWorld(true);

    if (dE > 0.01) {
      for (let i = 0; i < this.hairBones.length; i += 1) {
        const bone = this.hairBones[i];
        const phase = i * 0.85;
        const amp = dE * (0.007 + 0.005 * Math.abs(fast));
        this.applyWorldDelta(
          bone,
          Math.sin(beat * 0.5 + phase) * amp,
          0,
          Math.sin(beat * 0.5 + phase + 0.8) * amp,
        );
      }
      this.model.updateMatrixWorld(true);
    }

    this.updateGazeBlink(dt, t, happy);
    this.updateMouth(t, happy, talking, talkWave);
    this.updateBlush(dt, happy, shy);
    this.updateChestPhysics(dt, t, leanVelocity, bounce);
    this.model.updateMatrixWorld(true);
  }

  updateGazeBlink(dt, t, happy) {
    this.blink.next -= dt;
    if (this.blink.next <= 0) {
      this.blink.time = this.blink.duration;
      this.blink.next = 2.4 + Math.random() * 3.4;
    }
    let amount = 0;
    if (this.blink.time > 0) {
      this.blink.time = Math.max(0, this.blink.time - dt);
      const p = 1 - this.blink.time / this.blink.duration;
      amount = Math.sin(p * Math.PI);
    }
    // A happy squint gives the smile a place to live even without morphs.
    amount = Math.max(amount, happy * 0.2);
    this.blink.amount = amount;
    this.blinkUniform.value = amount;
  }

  updateMouth(t, happy, talking, talkWave) {
    if (!this.mouthPlane) return;
    let state = 'neutral';
    let sy = 1;
    if (this.reaction === 'laugh') {
      state = 'laugh';
      sy = 1.05 + Math.sin(t * 16) * 0.12;
    } else if (talking) {
      state = 'open';
      sy = 0.55 + Math.abs(talkWave) * 0.75;
    } else if (this.reaction === 'shy') {
      state = 'neutral';
      sy = 0.9;
    } else if (this.reaction === 'soft') {
      state = 'smile';
      sy = 1;
    } else if (this.reaction === 'tease') {
      state = 'smile';
      sy = 1.02;
    }
    if (this.dance.energy > 0.25 && !talking && this.reaction !== 'laugh') {
      state = 'smile';
      sy = 1 + Math.sin(this.dance.time * 4) * 0.04;
    }
    this.setMouthState(state);
    const targetScale = sy;
    this.mouthPlane.scale.y += (targetScale - this.mouthPlane.scale.y) * 0.2;

    // Brows: soft neutral -> raised laugh -> smaller shy.
    let browTarget = 0.8;
    if (happy) browTarget = 1.0;
    else if (this.reaction === 'shy') browTarget = 0.28;
    else if (this.reaction === 'tease') browTarget = 0.72;
    else if (this.reaction === 'soft') browTarget = 0.82;
    if (this.dance.energy > 0.25) browTarget = 0.98;
    this.browUniform.value += (browTarget - this.browUniform.value) * 0.08;
  }

  updateBlush(dt, happy, shy) {
    if (this.reaction === 'idle' && this.dance.energy < 0.1) this.blush.target = 0.12;
    if (this.dance.energy > 0.2) this.blush.target = Math.max(this.blush.target, 0.45);
    const rate = 1 - Math.pow(0.02, dt);
    this.blush.value += (this.blush.target - this.blush.value) * rate;
    const pulse = 0.9 + Math.sin(this.time * 1.4) * 0.1;
    const opacity = THREE.MathUtils.clamp(this.blush.value * 0.5 * pulse, 0, 0.5);
    for (const plane of this.blushSprites) {
      plane.material.opacity = opacity;
      const scale = 0.92 + this.blush.value * 0.12;
      plane.scale.setScalar(scale);
    }
  }

  updateChestPhysics(dt, t, leanVelocity, bounce) {
    const headDelta = this.headYaw - this.prevHeadYaw;
    this.prevHeadYaw = this.headYaw;
    const headVel = headDelta / Math.max(dt, 0.001);
    const laugh = this.reaction === 'laugh' ? 1 : 0;
    const talking = this.talking > 0 ? 1 : 0;
    const breath = Math.sin(t * 1.35);
    const talk = Math.sin(t * 4.7) * talking;

    this.pendingImpulses = this.pendingImpulses || [];
    for (let i = this.pendingImpulses.length - 1; i >= 0; i -= 1) {
      const imp = this.pendingImpulses[i];
      imp.delay -= dt;
      if (imp.delay <= 0) {
        const spring = this.jiggle[imp.side];
        spring.v.x += imp.pitch;
        spring.v.y += imp.roll;
        spring.p.x += imp.pitch * 0.018;
        spring.p.y += imp.roll * 0.018;
        this.pendingImpulses.splice(i, 1);
      }
    }

    const driveL = new THREE.Vector2(
      -leanVelocity * 0.22 + breath * 0.011 + Math.abs(talk) * 0.016 + bounce * 0.5,
      -headVel * 0.03 + Math.sin(t * 0.8) * 0.008,
    );
    const driveR = new THREE.Vector2(
      -leanVelocity * 0.2 + breath * 0.01 + Math.abs(talk) * 0.014 + bounce * 0.46,
      -headVel * 0.026 + Math.sin(t * 0.8 + 1.2) * 0.008,
    );
    if (laugh) {
      driveL.x += Math.sin(t * 18) * 0.035;
      driveR.x += Math.sin(t * 18 + 1.1) * 0.032;
      driveL.y += Math.sin(t * 9) * 0.018;
      driveR.y += Math.sin(t * 9 + 0.8) * 0.018;
    }
    const danceEnergy = this.dance.energy;
    if (danceEnergy > 0.01) {
      const danceBeat = this.dance.time * (84 / 60) * Math.PI * 2;
      driveL.x += danceEnergy * (Math.sin(danceBeat * 0.5) * 0.031 + Math.sin(danceBeat) * 0.012);
      driveR.x += danceEnergy * (Math.sin(danceBeat * 0.5 + 0.6) * 0.028 + Math.sin(danceBeat + 0.4) * 0.012);
      driveL.y += danceEnergy * Math.sin(danceBeat * 0.5 + 0.3) * 0.018;
      driveR.y += danceEnergy * Math.sin(danceBeat * 0.5 + 0.9) * 0.018;
    }

    for (const [side, drive] of [['L', driveL], ['R', driveR]]) {
      const s = this.jiggle[side];
      const scale = this.jiggleIntensity;
      const ax = -s.p.x * s.k * scale - s.v.x * s.c * Math.sqrt(scale) + drive.x;
      const ay = -s.p.y * s.k * scale - s.v.y * s.c * Math.sqrt(scale) + drive.y;
      s.v.x += ax * dt;
      s.v.y += ay * dt;
      s.p.x += s.v.x * dt;
      s.p.y += s.v.y * dt;
      s.p.x = THREE.MathUtils.clamp(s.p.x, -0.115, 0.115);
      s.p.y = THREE.MathUtils.clamp(s.p.y, -0.075, 0.075);
    }

    // Positive pitch swings the breasts forward/up; the smaller bust joint
    // adds a touch of follow-through instead of moving as one rigid piece.
    this.applyWorldDelta(this.bones.breastL, this.jiggle.L.p.x, 0, this.jiggle.L.p.y);
    this.applyWorldDelta(this.bones.breastR, this.jiggle.R.p.x, 0, this.jiggle.R.p.y);
    this.applyWorldDelta(this.bones.bustL, this.jiggle.L.p.x * 0.32, 0, this.jiggle.L.p.y * 0.32);
    this.applyWorldDelta(this.bones.bustR, this.jiggle.R.p.x * 0.32, 0, this.jiggle.R.p.y * 0.32);
  }

  get headWorld() {
    if (!this.bones.head) return new THREE.Vector3(0, 1.1, -0.55);
    return this.bones.head.getWorldPosition(new THREE.Vector3());
  }

  get chestWorld() {
    if (!this.bones.chest) return new THREE.Vector3(0, 1.0, -0.55);
    return this.bones.chest.getWorldPosition(new THREE.Vector3());
  }

  startDance() {
    this.dance.active = true;
    this.dance.time = 0;
    this.dance.modeTime = 0;
    this.dance.blend = 1;
    this.blush.target = Math.max(this.blush.target, 0.5);
  }

  stopDance() {
    this.dance.active = false;
  }

  toggleDance() {
    if (this.dance.active) this.stopDance();
    else this.startDance();
    return this.dance.active;
  }

  get dancing() {
    return this.dance.active || this.dance.energy > 0.02;
  }

  setJiggleIntensity(amount) {
    this.jiggleIntensity = Math.max(0.2, amount);
  }
}
