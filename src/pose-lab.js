import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x17101a);
scene.fog = new THREE.Fog(0x17101a, 4, 9);

const camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.05, 20);
camera.position.set(1.05, 1.48, 2.35);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.AmbientLight(0x6b5266, 1.5));
scene.add(new THREE.HemisphereLight(0xc7d0f0, 0x2a1820, 0.8));
const key = new THREE.DirectionalLight(0xffd8c2, 2.4);
key.position.set(1.4, 2.6, 2.2);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
scene.add(key);
const rim = new THREE.PointLight(0xff9b82, 4, 4, 2);
rim.position.set(-0.9, 1.7, -1.1);
scene.add(rim);

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(8, 8),
  new THREE.MeshStandardMaterial({ color: 0x3a2a30, roughness: 0.92 }),
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);
const grid = new THREE.GridHelper(6, 24, 0x6d4b58, 0x2d2027);
grid.position.y = 0.002;
scene.add(grid);

// Couch proxy: seat top at 0.69, front edge at z=-0.19.
const couchMat = new THREE.MeshStandardMaterial({ color: 0x8a5a44, roughness: 0.95, transparent: true, opacity: 0.22, depthWrite: false });
const seat = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.34, 0.86), couchMat);
seat.position.set(0, 0.52, -0.62);
seat.receiveShadow = true;
seat.castShadow = true;
scene.add(seat);
const back = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.72, 0.22), couchMat);
back.position.set(0, 0.96, -1.08);
back.castShadow = true;
scene.add(back);

const params = {
  hipY: 0.69,
  hipZ: -0.55,
  lean: 11,
  thigh: 25,
  shin: 20,
  armOut: 0.24,
  armFwd: 0.2,
  foreDown: 0.5,
  foreFwd: 0.82,
  foreRoll: 0,
  foreOut: 0.32,
  curl: 0.1,
  thighSpread: 0.26,
  headLift: 3,
};

const V = (x, y, z) => new THREE.Vector3(x, y, z).normalize();
const UP = new THREE.Vector3(0, 1, 0);
const _parentWorld = new THREE.Quaternion();
const _baseWorld = new THREE.Quaternion();
const _swing = new THREE.Quaternion();
const _tmpDir = new THREE.Vector3();

const restLocal = new Map();
const bones = {};
let model = null;
let hips = null;

function resetPose() {
  for (const [bone, q] of restLocal) bone.quaternion.copy(q);
  if (model) model.updateMatrixWorld(true);
}

function aim(bone, dir, roll = 0) {
  if (!bone || !bone.parent) return;
  bone.parent.updateWorldMatrix(true, false);
  bone.parent.getWorldQuaternion(_parentWorld);
  _baseWorld.copy(_parentWorld).multiply(restLocal.get(bone));
  _tmpDir.copy(UP).applyQuaternion(_baseWorld).normalize();
  _swing.setFromUnitVectors(_tmpDir, dir.clone().normalize());
  _baseWorld.premultiply(_swing);
  if (roll) _baseWorld.multiply(new THREE.Quaternion().setFromAxisAngle(UP, roll));
  bone.quaternion.copy(_parentWorld.invert().multiply(_baseWorld));
  bone.updateMatrixWorld(true);
}

function lookAtPoint(bone, point) {
  if (!bone || !bone.parent) return;
  bone.parent.updateWorldMatrix(true, false);
  bone.parent.getWorldQuaternion(_parentWorld);
  _baseWorld.copy(_parentWorld).multiply(restLocal.get(bone));
  bone.updateWorldMatrix(true, false);
  bone.getWorldPosition(_tmpDir);
  const dir = point.clone().sub(_tmpDir).normalize();
  const restFace = new THREE.Vector3(0, 0, 1).applyQuaternion(_baseWorld).normalize();
  _swing.setFromUnitVectors(restFace, dir);
  _baseWorld.premultiply(_swing);
  bone.quaternion.copy(_parentWorld.invert().multiply(_baseWorld));
  bone.updateMatrixWorld(true);
}

function applyPose() {
  if (!model) return;
  resetPose();
  model.position.set(0, 0, 0);
  model.updateMatrixWorld(true);
  const hp = hips.getWorldPosition(new THREE.Vector3());
  model.position.set(-hp.x, params.hipY - hp.y, params.hipZ - hp.z);
  model.updateMatrixWorld(true);

  const lean = THREE.MathUtils.degToRad(params.lean);
  aim(bones.spine, V(0, Math.cos(lean), Math.sin(lean)));
  aim(bones.chest, V(0, Math.cos(lean * 0.8), Math.sin(lean * 0.8)));
  aim(bones.neck, V(0, Math.cos(lean * 0.35 + 0.06), Math.sin(lean * 0.35 + 0.06) + 0.04));
  lookAtPoint(bones.head, camera.position.clone().add(new THREE.Vector3(0, 0.02 + params.headLift * 0.006, 0)));

  const thigh = THREE.MathUtils.degToRad(params.thigh);
  const shin = THREE.MathUtils.degToRad(params.shin);
  aim(bones.leftLeg, V(params.thighSpread, -Math.sin(thigh), Math.cos(thigh)));
  aim(bones.rightLeg, V(-params.thighSpread, -Math.sin(thigh), Math.cos(thigh)));
  aim(bones.leftKnee, V(0, -Math.cos(shin), Math.sin(shin)));
  aim(bones.rightKnee, V(0, -Math.cos(shin), Math.sin(shin)));
  aim(bones.leftAnkle, V(0.01, -0.02, 1));
  aim(bones.rightAnkle, V(-0.01, -0.02, 1));

  aim(bones.leftShoulder, V(0.96, -0.22, 0.1));
  aim(bones.rightShoulder, V(-0.96, -0.22, 0.1));
  const armOut = params.armOut;
  const armFwd = params.armFwd;
  const armDown = Math.sqrt(Math.max(0.05, 1 - armOut * armOut - armFwd * armFwd));
  aim(bones.leftArm, V(armOut, -armDown, armFwd));
  aim(bones.rightArm, V(-armOut, -armDown, armFwd));

  const foreDown = params.foreDown;
  const foreFwd = params.foreFwd;
  const foreOut = params.foreOut;
  aim(bones.leftElbow, V(foreOut, -foreDown, foreFwd), params.foreRoll);
  aim(bones.rightElbow, V(-foreOut, -foreDown, foreFwd), -params.foreRoll);

  // Relax the hands: a light curl on every finger joint.
  for (const side of ['L', 'R']) {
    for (const finger of ['Index', 'Little', 'Middle', 'Ring']) {
      for (let i = 1; i <= 3; i += 1) {
        const b = bones[`${finger}${i}${side}`] || bones[finger === 'Little' ? `LittleFinger${i}_${side}` : ''];
        if (b) b.rotateX(-params.curl);
      }
    }
    const thumb = bones[`Thumb1${side}`] || bones[`Thumb${side}`];
    if (thumb) thumb.rotateX(-params.curl);
  }
  model.updateMatrixWorld(true);

  const hy = hips.getWorldPosition(new THREE.Vector3());
  const lw = bones.leftWrist?.getWorldPosition(new THREE.Vector3());
  const rw = bones.rightWrist?.getWorldPosition(new THREE.Vector3());
  const la = bones.leftAnkle?.getWorldPosition(new THREE.Vector3());
  const ra = bones.rightAnkle?.getWorldPosition(new THREE.Vector3());
  const stats = document.querySelector('#stats');
  if (stats) {
    stats.textContent = [
      `hips ${hy.y.toFixed(2)} ${hy.z.toFixed(2)}`,
      lw ? `L wrist ${lw.y.toFixed(2)} ${lw.z.toFixed(2)}` : '',
      rw ? `R wrist ${rw.y.toFixed(2)} ${rw.z.toFixed(2)}` : '',
      la ? `L ankle ${la.y.toFixed(2)} ${la.z.toFixed(2)}` : '',
      ra ? `R ankle ${ra.y.toFixed(2)} ${ra.z.toFixed(2)}` : '',
    ].filter(Boolean).join('\n');
  }
  window.__POSE__.stats = {
    hips: hy.toArray(),
    leftWrist: lw?.toArray(),
    rightWrist: rw?.toArray(),
    leftAnkle: la?.toArray(),
    rightAnkle: ra?.toArray(),
  };
}

function addSlider(label, key, min, max, step = 0.01) {
  const panel = document.querySelector('#panel');
  const id = `slider-${key}`;
  const row = document.createElement('label');
  row.innerHTML = `<span>${label}</span><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${params[key]}"><output>${params[key]}</output>`;
  panel.appendChild(row);
  const input = row.querySelector('input');
  const out = row.querySelector('output');
  input.addEventListener('input', () => {
    params[key] = Number(input.value);
    out.textContent = params[key];
    applyPose();
  });
}

const panel = document.querySelector('#panel');
panel.innerHTML = '<h3>ANNIE POSE LAB</h3>';
addSlider('hip height', 'hipY', 0.52, 0.9);
addSlider('hip depth', 'hipZ', -0.85, -0.3);
addSlider('torso lean', 'lean', 0, 30, 0.5);
addSlider('thigh down', 'thigh', 0, 50, 0.5);
addSlider('shin forward', 'shin', -10, 45, 0.5);
addSlider('arm out', 'armOut', 0, 0.55);
addSlider('arm fwd', 'armFwd', 0, 0.7);
addSlider('forearm down', 'foreDown', 0.2, 1);
addSlider('forearm fwd', 'foreFwd', 0.2, 1.1);
addSlider('palm roll', 'foreRoll', -1.6, 1.6);
addSlider('knee spread', 'thighSpread', 0, 0.45);
addSlider('forearm out', 'foreOut', -0.1, 0.45);
addSlider('finger curl', 'curl', 0, 0.6);
addSlider('head lift', 'headLift', -6, 8, 0.5);
const stats = document.createElement('div');
stats.id = 'stats';
panel.appendChild(stats);

const litRow = document.createElement('label');
litRow.style.marginTop = '8px';
litRow.innerHTML = '<span>lit materials</span><input id="lit-toggle" type="checkbox"><output></output>';
panel.appendChild(litRow);

function makeLit(src) {
  return new THREE.MeshStandardMaterial({
    map: src.map || null,
    color: src.color ? src.color.clone() : new THREE.Color(0xffffff),
    roughness: 0.74,
    metalness: 0,
    transparent: src.transparent,
    opacity: src.opacity,
    alphaTest: src.alphaTest || 0,
    side: src.side,
    emissive: new THREE.Color(0x3a201c),
    emissiveMap: src.map || null,
    emissiveIntensity: 0.32,
  });
}

let litOn = false;
const originals = new Map();
function setLit(on) {
  if (!model) return;
  model.traverse((o) => {
    if (!o.isMesh) return;
    if (!originals.has(o)) originals.set(o, o.material);
    if (on) {
      if (!o.userData.lit) {
        o.userData.lit = Array.isArray(o.material)
          ? o.material.map(makeLit)
          : makeLit(o.material);
      }
      o.material = o.userData.lit;
    } else {
      o.material = originals.get(o);
    }
  });
  litOn = on;
}

document.querySelector('#lit-toggle').addEventListener('change', (e) => setLit(e.target.checked));

window.__POSE__ = { params, applyPose, setLit, get bones() { return bones; }, get model() { return model; } };

new GLTFLoader().load('./models/annie.glb', (gltf) => {
  model = gltf.scene;
  scene.add(model);
  model.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      o.frustumCulled = false;
    }
    if (o.isBone) {
      restLocal.set(o, o.quaternion.clone());
      const n = o.name;
      const put = (key, re) => { if (!bones[key] && re.test(n)) bones[key] = o; };
      put('hips', /Hips_/i);
      put('spine', /Spine_/i);
      put('chest', /Chest_/i);
      put('neck', /Neck_/i);
      put('head', /Head_/i);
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
      const fm = n.match(/^(Index|Little|Middle|Ring|Thumb)(?:Finger)?(\d)_([LR])/);
      if (fm) bones[`${fm[1]}${fm[2]}${fm[3]}`] = o;
    }
  });
  hips = bones.hips;
  applyPose();
  setInterval(() => lookAtPoint(bones.head, camera.position.clone().add(new THREE.Vector3(0, 0.02 + params.headLift * 0.006, 0))), 120);
}, undefined, (err) => console.error(err));

let dragging = false;
let lastX = 0;
let lastY = 0;
let yaw = 0.4;
let pitch = 0.12;
renderer.domElement.addEventListener('pointerdown', (e) => {
  dragging = true;
  lastX = e.clientX;
  lastY = e.clientY;
});
addEventListener('pointerup', () => { dragging = false; });
addEventListener('pointermove', (e) => {
  if (!dragging) return;
  yaw += (e.clientX - lastX) * 0.005;
  pitch = THREE.MathUtils.clamp(pitch + (e.clientY - lastY) * 0.003, -0.15, 0.7);
  lastX = e.clientX;
  lastY = e.clientY;
});

function tick() {
  requestAnimationFrame(tick);
  const r = 2.6;
  camera.position.set(Math.sin(yaw) * r, 0.95 + Math.sin(pitch) * r, Math.cos(yaw) * r - 0.4);
  camera.lookAt(0, 0.86, -0.45);
  renderer.render(scene, camera);
}
tick();

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
