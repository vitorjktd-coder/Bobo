import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  makeArtTexture,
  makeBoucleTexture,
  makeCityTexture,
  makeGlowTexture,
  makeRugTexture,
  makeSheerTexture,
  makeWallTexture,
  makeWoodTexture,
} from './textures.js';

const box = (w, h, d, r, mat, x, y, z) => {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, r), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
};

function addGlow(parent, texture, color, scale, opacity, x, y, z) {
  const mat = new THREE.SpriteMaterial({
    map: texture,
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scale, scale, 1);
  sprite.position.set(x, y, z);
  parent.add(sprite);
  return sprite;
}

function makePlant(glowTexture) {
  const group = new THREE.Group();
  const potMat = new THREE.MeshStandardMaterial({ color: 0x8a5b44, roughness: 0.82, metalness: 0.05 });
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.26, 24), potMat);
  pot.position.y = 0.13;
  pot.castShadow = true;
  group.add(pot);

  const soil = new THREE.Mesh(
    new THREE.CircleGeometry(0.165, 24),
    new THREE.MeshStandardMaterial({ color: 0x2a1a12, roughness: 1 }),
  );
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = 0.258;
  group.add(soil);

  const stemMat = new THREE.MeshStandardMaterial({ color: 0x34462f, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3c533b, roughness: 0.82, side: THREE.DoubleSide });
  const leafGeo = new THREE.SphereGeometry(0.13, 10, 6);

  for (let i = 0; i < 11; i += 1) {
    const angle = (i / 11) * Math.PI * 2 + Math.random() * 0.4;
    const lean = 0.12 + Math.random() * 0.3;
    const height = 0.28 + Math.random() * 0.45;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.01, height, 5), stemMat);
    stem.position.set(Math.cos(angle) * lean * 0.5, 0.25 + height / 2, Math.sin(angle) * lean * 0.5);
    stem.rotation.z = Math.cos(angle) * 0.22;
    stem.rotation.x = -Math.sin(angle) * 0.22;
    group.add(stem);

    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.scale.set(0.55 + Math.random() * 0.6, 0.14, 0.9 + Math.random() * 0.5);
    leaf.position.set(
      Math.cos(angle) * (0.17 + lean),
      0.48 + Math.random() * 0.55,
      Math.sin(angle) * (0.17 + lean),
    );
    leaf.rotation.set((Math.random() - 0.5) * 1.1, angle, (Math.random() - 0.5) * 0.8);
    leaf.castShadow = true;
    group.add(leaf);
  }
  return group;
}

function makeWineGlass() {
  const group = new THREE.Group();
  const profile = [
    [0, 0], [0.042, 0.002], [0.045, 0.009], [0.012, 0.016], [0.009, 0.068],
    [0.028, 0.086], [0.064, 0.108], [0.071, 0.148], [0.064, 0.185],
    [0.045, 0.202], [0.02, 0.207],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const geo = new THREE.LatheGeometry(profile, 40);
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0xfff7ef,
    metalness: 0,
    roughness: 0.08,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    envMapIntensity: 1.1,
    depthWrite: false,
  });
  const glass = new THREE.Mesh(geo, mat);
  glass.castShadow = false;
  group.add(glass);

  const wine = new THREE.Mesh(
    new THREE.SphereGeometry(0.064, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.45),
    new THREE.MeshPhysicalMaterial({ color: 0x591324, roughness: 0.2, transparent: true, opacity: 0.9 }),
  );
  wine.position.y = 0.112;
  wine.scale.y = 0.52;
  group.add(wine);
  return group;
}

function makeCandle(glowTexture) {
  const group = new THREE.Group();
  const candle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.036, 0.115, 24),
    new THREE.MeshStandardMaterial({ color: 0xe9dac1, roughness: 0.85, emissive: 0x2b1608, emissiveIntensity: 0.3 }),
  );
  candle.position.y = 0.058;
  candle.castShadow = true;
  group.add(candle);

  const wick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0022, 0.0022, 0.018, 6),
    new THREE.MeshStandardMaterial({ color: 0x22150f }),
  );
  wick.position.y = 0.124;
  group.add(wick);

  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffc46b, transparent: true, opacity: 0.95 });
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 10), flameMat);
  flame.scale.set(1, 2.3, 1);
  flame.position.y = 0.145;
  group.add(flame);

  const glow = addGlow(group, glowTexture, 0xffb266, 0.34, 0.5, 0, 0.147, 0);
  return { group, flame, glow };
}

function makeDust(count = 150) {
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = (Math.random() - 0.5) * 5;
    positions[i * 3 + 1] = Math.random() * 2.4 + 0.05;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 4 - 0.3;
    speeds[i] = 0.008 + Math.random() * 0.025;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xffd9a6,
    size: 0.008,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  const points = new THREE.Points(geo, mat);
  return { points, positions, speeds, count };
}

function makeRain(count = 70) {
  const positions = new Float32Array(count * 6);
  const seeds = [];
  for (let i = 0; i < count; i += 1) {
    const x = -2.45 + Math.random() * 1.1;
    const y = 0.8 + Math.random() * 1.6;
    const len = 0.04 + Math.random() * 0.09;
    positions[i * 6] = x;
    positions[i * 6 + 1] = y;
    positions[i * 6 + 2] = -2.415;
    positions[i * 6 + 3] = x - 0.006;
    positions[i * 6 + 4] = y + len;
    positions[i * 6 + 5] = -2.415;
    seeds.push(0.12 + Math.random() * 0.3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.LineBasicMaterial({
    color: 0xb8cffc,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  const rain = new THREE.LineSegments(geo, mat);
  return { rain, positions, seeds, count };
}

export function buildRoom(scene, { quality = 'high' } = {}) {
  const group = new THREE.Group();
  scene.add(group);

  const glowTexture = makeGlowTexture();
  const woodTex = makeWoodTexture();
  const wallTex = makeWallTexture();
  const rugTex = makeRugTexture();
  const boucleTex = makeBoucleTexture();
  const artTex = makeArtTexture();
  const cityTex = makeCityTexture();

  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0xb78f70, roughness: 0.62, metalness: 0.05 });
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, color: 0x8a6c80, roughness: 0.92 });
  const boucleMat = new THREE.MeshStandardMaterial({ map: boucleTex, color: 0xcaada5, roughness: 0.95 });
  const boucleDarkMat = new THREE.MeshStandardMaterial({ map: boucleTex, color: 0xa17f77, roughness: 0.96 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xa87942, roughness: 0.3, metalness: 0.8 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x6b4b39, roughness: 0.6 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xd8c5ad, roughness: 0.88 });

  // Floor and walls
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), woodMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0;
  floor.receiveShadow = true;
  group.add(floor);

  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.2), wallMat);
  backWall.position.set(0, 1.6, -2.5);
  backWall.receiveShadow = true;
  group.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(5, 3.2), wallMat);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-3.2, 1.6, -0.4);
  leftWall.receiveShadow = true;
  group.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(5, 3.2), wallMat);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(3.2, 1.6, -0.4);
  rightWall.receiveShadow = true;
  group.add(rightWall);

  const baseboard = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.12, 0.04), creamMat);
  baseboard.position.set(0, 0.06, -2.47);
  group.add(baseboard);

  // Rug
  const rug = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 2.8),
    new THREE.MeshStandardMaterial({ map: rugTex, roughness: 1, color: 0xd3b094 }),
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, 0.012, -0.42);
  rug.receiveShadow = true;
  group.add(rug);

  // Rug fringe
  const fringeMat = new THREE.MeshStandardMaterial({ color: 0xc8a382, roughness: 1 });
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 28; i += 1) {
      const fringe = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.004, 0.06), fringeMat);
      fringe.position.set(side * 1.79, 0.014, -1.76 + i * 0.095);
      fringe.rotation.y = 0.05;
      group.add(fringe);
    }
  }

  // Couch
  const couch = new THREE.Group();
  couch.position.set(0, 0, 0);
  group.add(couch);

  const legMat = brassMat;
  for (const x of [-0.95, 0.95]) {
    for (const z of [-1.02, -0.28]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, 0.17, 12), legMat);
      leg.position.set(x, 0.085, z);
      leg.castShadow = true;
      couch.add(leg);
    }
  }

  couch.add(box(2.16, 0.24, 0.98, 0.07, boucleDarkMat, 0, 0.29, -0.64));
  couch.add(box(2.08, 0.34, 0.86, 0.12, boucleMat, -0.5, 0.52, -0.62));
  couch.add(box(2.08, 0.34, 0.86, 0.12, boucleMat, 0.5, 0.52, -0.62));
  // Subtle seam between seat cushions
  const seam = new THREE.Mesh(
    new THREE.BoxGeometry(0.012, 0.25, 0.8),
    new THREE.MeshStandardMaterial({ color: 0x5e332f, roughness: 1 }),
  );
  seam.position.set(0, 0.52, -0.62);
  couch.add(seam);

  const back = box(2.2, 0.52, 0.2, 0.09, boucleDarkMat, 0, 0.73, -1.11);
  back.rotation.x = -0.05;
  couch.add(back);

  for (const x of [-0.52, 0.52]) {
    const backCushion = box(1.0, 0.4, 0.24, 0.1, boucleMat, x, 0.75, -0.96);
    backCushion.rotation.x = -0.12;
    backCushion.rotation.z = x < 0 ? -0.01 : 0.01;
    couch.add(backCushion);
  }

  for (const x of [-1.03, 1.03]) {
    const arm = box(0.19, 0.52, 0.94, 0.09, boucleDarkMat, x, 0.47, -0.63);
    arm.rotation.z = x < 0 ? 0.015 : -0.015;
    couch.add(arm);
  }

  // Throw pillow
  const pillow = box(0.44, 0.4, 0.14, 0.1, new THREE.MeshStandardMaterial({
    color: 0xb9935a, roughness: 0.92,
  }), 0.74, 0.71, -0.82);
  pillow.rotation.set(-0.16, -0.5, -0.18);
  couch.add(pillow);

  const sagePillow = box(0.4, 0.36, 0.14, 0.1, new THREE.MeshStandardMaterial({
    color: 0x5f7063, roughness: 0.94,
  }), -0.74, 0.7, -0.84);
  sagePillow.rotation.set(-0.12, 0.42, 0.14);
  couch.add(sagePillow);

  // Throw blanket draped over the left arm
  const blanketMat = new THREE.MeshStandardMaterial({ color: 0x7b4d51, roughness: 0.97, side: THREE.DoubleSide });
  const blanket = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.9, 8, 12), blanketMat);
  const bp = blanket.geometry.attributes.position;
  for (let i = 0; i < bp.count; i += 1) {
    const x = bp.getX(i);
    const y = bp.getY(i);
    bp.setZ(i, Math.sin(y * 8 + x * 5) * 0.018);
  }
  blanket.rotation.set(-Math.PI / 2.35, 0, 0.16);
  blanket.position.set(-1.05, 0.72, -0.52);
  blanket.castShadow = true;
  couch.add(blanket);

  // Coffee table
  const table = new THREE.Group();
  table.position.set(0, 0, 0.52);
  group.add(table);
  const tableTop = box(1.18, 0.055, 0.62, 0.025, darkWoodMat, 0, 0.478, 0);
  table.add(tableTop);
  for (const x of [-0.48, 0.48]) {
    for (const z of [-0.23, 0.23]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.45, 10), brassMat);
      leg.position.set(x, 0.225, z);
      leg.castShadow = true;
      table.add(leg);
    }
  }

  const candle = makeCandle(glowTexture);
  candle.group.position.set(-0.3, 0.506, -0.04);
  table.add(candle.group);

  const glassA = makeWineGlass();
  glassA.position.set(0.33, 0.506, 0.06);
  table.add(glassA);
  const glassB = makeWineGlass();
  glassB.position.set(0.48, 0.506, -0.02);
  glassB.scale.setScalar(0.92);
  table.add(glassB);

  const bookColors = [0x7a3b3b, 0x2f4a46, 0xc2a16c];
  for (let i = 0; i < 3; i += 1) {
    const book = box(0.26 - i * 0.02, 0.028, 0.19 - i * 0.012, 0.006, new THREE.MeshStandardMaterial({
      color: bookColors[i], roughness: 0.8,
    }), 0.02 + i * 0.008, 0.52 + i * 0.03, 0.17);
    book.rotation.y = -0.15 + i * 0.05;
    table.add(book);
  }

  // Small vase with dried stems
  const vase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.05, 0.13, 16),
    new THREE.MeshStandardMaterial({ color: 0x6e7f73, roughness: 0.55 }),
  );
  vase.position.set(-0.5, 0.57, 0.13);
  table.add(vase);
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x927b53, roughness: 1 });
  for (let i = 0; i < 6; i += 1) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 0.24 + Math.random() * 0.14, 4), stemMat);
    stem.position.set(-0.5 + (Math.random() - 0.5) * 0.04, 0.73 + Math.random() * 0.04, 0.13 + (Math.random() - 0.5) * 0.04);
    stem.rotation.set((Math.random() - 0.5) * 0.35, 0, (Math.random() - 0.5) * 0.45);
    table.add(stem);
    const seed = new THREE.Mesh(
      new THREE.SphereGeometry(0.008, 6, 5),
      new THREE.MeshStandardMaterial({ color: 0xc5a574, roughness: 0.9 }),
    );
    seed.position.copy(stem.position).add(new THREE.Vector3(
      Math.sin(stem.rotation.z) * 0.14, 0.14, Math.sin(stem.rotation.x) * 0.14,
    ));
    table.add(seed);
  }

  // Wall art
  const frame = new THREE.Group();
  frame.position.set(0.05, 1.95, -2.46);
  group.add(frame);
  frame.add(box(1.08, 0.78, 0.05, 0.01, new THREE.MeshStandardMaterial({ color: 0x2a1c17, roughness: 0.55 }), 0, 0, 0));
  const art = new THREE.Mesh(
    new THREE.PlaneGeometry(0.98, 0.68),
    new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.82, emissive: 0x1a1010, emissiveIntensity: 0.06 }),
  );
  art.position.z = 0.031;
  frame.add(art);

  // Window with city view
  const windowGroup = new THREE.Group();
  windowGroup.position.set(-1.92, 1.58, -2.44);
  group.add(windowGroup);
  const windowW = 1.12;
  const windowH = 1.5;
  const city = new THREE.Mesh(
    new THREE.PlaneGeometry(windowW, windowH),
    new THREE.MeshBasicMaterial({ map: cityTex, toneMapped: false }),
  );
  windowGroup.add(city);
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(windowW, windowH),
    new THREE.MeshPhysicalMaterial({
      color: 0xaec5e8, transparent: true, opacity: 0.08, roughness: 0.08, metalness: 0.1,
      side: THREE.DoubleSide,
    }),
  );
  glass.position.z = 0.012;
  windowGroup.add(glass);

  const frameMat = new THREE.MeshStandardMaterial({ color: 0x2a1e1b, roughness: 0.6 });
  for (const [w, h, x, y] of [
    [windowW + 0.1, 0.065, 0, windowH / 2 + 0.03],
    [windowW + 0.1, 0.065, 0, -windowH / 2 - 0.03],
    [0.065, windowH + 0.1, -windowW / 2 - 0.03, 0],
    [0.065, windowH + 0.1, windowW / 2 + 0.03, 0],
    [0.035, windowH, 0, 0],
    [windowW, 0.035, 0, 0.18],
  ]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.055), frameMat);
    bar.position.set(x, y, 0.035);
    windowGroup.add(bar);
  }
  const sill = new THREE.Mesh(new THREE.BoxGeometry(windowW + 0.22, 0.06, 0.18), frameMat);
  sill.position.set(0, -windowH / 2 - 0.075, 0.09);
  windowGroup.add(sill);

  // Glowing city haze spilling into the room
  addGlow(windowGroup, glowTexture, 0x7a9ad0, 2.2, 0.08, 0, 0.05, 0.4);

  const sheerTex = makeSheerTexture();
  const curtainMat = new THREE.MeshStandardMaterial({
    map: sheerTex, color: 0xffe9dc, transparent: true, opacity: 0.34,
    roughness: 0.9, side: THREE.DoubleSide, depthWrite: false,
  });
  const curtainL = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 1.7, 8, 12), curtainMat);
  const clp = curtainL.geometry.attributes.position;
  for (let i = 0; i < clp.count; i += 1) {
    const x = clp.getX(i);
    const y = clp.getY(i);
    clp.setZ(i, Math.sin((y + 0.8) * 4 + x * 8) * 0.03);
  }
  curtainL.position.set(-1.28, 1.58, -2.36);
  curtainL.rotation.y = -0.1;
  group.add(curtainL);
  const curtainR = curtainL.clone();
  curtainR.position.x = -2.57;
  curtainR.rotation.y = 0.1;
  group.add(curtainR);

  // Rain streaks on the glass
  const rain = makeRain(quality === 'low' ? 42 : 70);
  group.add(rain.rain);

  // Floor lamp
  const lampGroup = new THREE.Group();
  lampGroup.position.set(1.78, 0, -1.57);
  group.add(lampGroup);
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.035, 24), brassMat);
  lampBase.position.y = 0.018;
  lampGroup.add(lampBase);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.42, 10), brassMat);
  pole.position.y = 0.72;
  lampGroup.add(pole);
  const shadeMat = new THREE.MeshStandardMaterial({
    color: 0xe9c79b, emissive: 0xffa857, emissiveIntensity: 0.85,
    roughness: 0.8, side: THREE.DoubleSide, transparent: true, opacity: 0.92,
  });
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.27, 0.3, 32, 1, true), shadeMat);
  shade.position.y = 1.49;
  lampGroup.add(shade);
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xffd8a0 }),
  );
  bulb.position.y = 1.46;
  lampGroup.add(bulb);
  addGlow(lampGroup, glowTexture, 0xffb46c, 1.1, 0.5, 0, 1.48, 0);

  // Plant
  const plant = makePlant(glowTexture);
  plant.position.set(-1.68, 0, -1.8);
  plant.scale.setScalar(1.1);
  group.add(plant);

  // Shelf with a few books on the right wall
  const shelf = new THREE.Group();
  shelf.position.set(2.56, 1.5, -1.45);
  shelf.rotation.y = -Math.PI / 2;
  group.add(shelf);
  for (const y of [0, 0.42]) {
    const plank = box(1.03, 0.045, 0.22, 0.008, darkWoodMat, 0, y, 0);
    shelf.add(plank);
  }
  for (let i = 0; i < 9; i += 1) {
    const bh = 0.2 + Math.random() * 0.16;
    const book = box(0.045, bh, 0.15, 0.004, new THREE.MeshStandardMaterial({
      color: [0x6c3b38, 0x2f4b45, 0xb08d5c, 0x3c3a55, 0x8b5f4a][i % 5], roughness: 0.85,
    }), -0.4 + i * 0.1, 0.02 + bh / 2, 0);
    book.rotation.z = i === 8 ? 0.18 : 0;
    shelf.add(book);
  }
  const shelfVase = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 14, 10),
    new THREE.MeshStandardMaterial({ color: 0x6d8574, roughness: 0.5 }),
  );
  shelfVase.position.set(0.36, 0.1, 0);
  shelfVase.scale.y = 1.3;
  shelf.add(shelfVase);

  // String lights with a gentle sag across the back wall
  const lightsGroup = new THREE.Group();
  group.add(lightsGroup);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffd49a, toneMapped: false });
  const wireMat = new THREE.LineBasicMaterial({ color: 0x3b2a25, transparent: true, opacity: 0.7 });
  const wirePoints = [];
  const wireCount = 30;
  for (let i = 0; i <= wireCount; i += 1) {
    const x = -2.35 + (i / wireCount) * 4.7;
    const y = 2.38 - Math.sin((i / wireCount) * Math.PI) * 0.28 + Math.sin(i * 1.7) * 0.012;
    wirePoints.push(new THREE.Vector3(x, y, -2.36));
    if (i % 3 === 0) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), bulbMat);
      bulb.position.set(x, y - 0.03, -2.35);
      lightsGroup.add(bulb);
      addGlow(lightsGroup, glowTexture, 0xffbd77, 0.22, 0.45, x, y - 0.03, -2.35);
    }
  }
  lightsGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(wirePoints), wireMat));

  // Dust motes
  const dust = makeDust(quality === 'low' ? 76 : 150);
  group.add(dust.points);

  // Soft warm light pool under the lamp
  const pool = new THREE.Mesh(
    new THREE.CircleGeometry(0.85, 32),
    new THREE.MeshBasicMaterial({
      map: glowTexture, color: 0xffb46c, transparent: true, opacity: 0.12,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }),
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(1.78, 0.018, -1.57);
  group.add(pool);

  // Record player on a sideboard at far right (visible edge)
  const sideboard = box(1.1, 0.52, 0.42, 0.03, darkWoodMat, 2.2, 0.26, -2.15);
  group.add(sideboard);
  const record = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.018, 32),
    new THREE.MeshStandardMaterial({ color: 0x121012, roughness: 0.35, metalness: 0.15 }),
  );
  record.position.set(2.2, 0.56, -2.15);
  group.add(record);
  const recordLabel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.065, 0.02, 20),
    new THREE.MeshStandardMaterial({ color: 0xc28b57, roughness: 0.6 }),
  );
  recordLabel.position.set(2.2, 0.572, -2.15);
  group.add(recordLabel);

  const clock = new THREE.Clock();

  function update(elapsed, delta) {
    // Candle flicker
    const flicker = 0.9 + Math.sin(elapsed * 11.3) * 0.06 + Math.sin(elapsed * 23.7) * 0.03 + Math.random() * 0.02;
    candle.flame.scale.set(1 + (flicker - 0.9) * 0.7, 2.2 + (flicker - 0.9) * 1.6, 1);
    candle.glow.material.opacity = 0.42 + (flicker - 0.9) * 0.7;
    candle.group.children[2].material.opacity = 0.9 + (flicker - 0.9) * 0.4;
    shadeMat.emissiveIntensity = 0.85 + Math.sin(elapsed * 2.2) * 0.06;

    // Dust drift
    const pos = dust.points.geometry.attributes.position;
    for (let i = 0; i < dust.count; i += 1) {
      let y = pos.getY(i) + dust.speeds[i] * delta;
      if (y > 2.6) y = 0.05;
      pos.setY(i, y);
      pos.setX(i, pos.getX(i) + Math.sin(elapsed * 0.25 + i) * delta * 0.004);
    }
    pos.needsUpdate = true;

    // Rain
    const rp = rain.rain.geometry.attributes.position;
    for (let i = 0; i < rain.count; i += 1) {
      let y1 = rp.getY(i * 2);
      let y2 = rp.getY(i * 2 + 1);
      y1 -= rain.seeds[i] * delta;
      y2 -= rain.seeds[i] * delta;
      if (y2 < 0.75) {
        y1 = 2.35;
        y2 = 2.35 + 0.05 + Math.random() * 0.08;
      }
      rp.setY(i * 2, y1);
      rp.setY(i * 2 + 1, y2);
    }
    rp.needsUpdate = true;

    // Record spin
    record.rotation.y += delta * 0.45;

    // Subtle window light pulse
    glass.material.opacity = 0.07 + Math.sin(elapsed * 0.6) * 0.012;
  }

  return {
    group,
    update,
    lampPosition: new THREE.Vector3(1.78, 1.52, -1.57),
    candlePosition: new THREE.Vector3(-0.3, 0.66, 0.48),
    windowPosition: new THREE.Vector3(-1.92, 1.58, -2.4),
    glowTexture,
  };
}
