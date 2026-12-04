import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);

function mat(color, { rough = .6, metal = .2, env = 1, emissive = 0x000000, ei = 0 } = {}) {
  return new THREE.MeshStandardMaterial({
    color, roughness: rough, metalness: metal, envMapIntensity: env,
    emissive, emissiveIntensity: ei
  });
}

function capsule(r, len, material, seg = 10) {
  return new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 5, seg), material);
}

function sphere(r, material, w = 12, h = 10) {
  return new THREE.Mesh(new THREE.SphereGeometry(r, w, h), material);
}

function box(w, h, d, material) {
  return new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
}

function tubeBetween(a, b, radius, material, segments = 5) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, segments), material);
  mesh.position.copy(a).add(b).multiplyScalar(.5);
  mesh.quaternion.setFromUnitVectors(UP, dir.normalize());
  return mesh;
}

function blobShadow() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(0,0,0,.65)');
  g.addColorStop(.5, 'rgba(0,0,0,.3)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({
    map: tex, transparent: true, opacity: .7, depthWrite: false, color: 0x000000
  }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = .025;
  mesh.renderOrder = 2;
  return mesh;
}

/* ------------------------------------------------------------------ */
/*  WRAITH-07 — player                                                 */
/* ------------------------------------------------------------------ */

export function createPlayer() {
  const root = new THREE.Group();
  const model = new THREE.Group();
  root.add(model);

  const suit = mat(0x0a1017, { rough: .44, metal: .3, env: 2.05, emissive: 0x07121a, ei: .42 });
  const suitSoft = mat(0x0e161d, { rough: .58, metal: .24, env: 1.4, emissive: 0x061018, ei: .3 });
  const suitPanel = mat(0x14222b, { rough: .5, metal: .32, env: 1.55, emissive: 0x07131b, ei: .35 });
  const leather = mat(0x080b0f, { rough: .5, metal: .34, env: 1.2 });
  const rubber = mat(0x0b0e11, { rough: .78, metal: .08 });
  const metal = mat(0x6e7c83, { rough: .3, metal: .9, env: 1.8 });
  const darkMetal = mat(0x202a30, { rough: .42, metal: .78, env: 1.2 });
  const skin = mat(0xc58c76, { rough: .66, metal: .02, env: .6 });
  const skinShade = mat(0xa36d5b, { rough: .7, metal: .02, env: .45 });
  const hair = mat(0x171a20, { rough: .38, metal: .28, env: 1.65 });
  const lip = mat(0x5d2c32, { rough: .55, metal: .1 });
  const cyan = mat(0x49d7e6, { rough: .3, metal: .4, emissive: 0x2ad4e4, ei: 1.7 });

  // hips / pelvis
  const pelvis = sphere(.202, suit, 18, 12);
  pelvis.scale.set(1.08, .68, .84);
  pelvis.position.y = 1.02;
  model.add(pelvis);

  // torso lathe profile: subtle feminine tactical silhouette
  const profile = [
    [.145, 1.01], [.176, 1.06], [.17, 1.12], [.126, 1.2],
    [.113, 1.25], [.14, 1.31], [.173, 1.37], [.17, 1.42],
    [.148, 1.47], [.152, 1.5], [.1, 1.54], [.082, 1.56]
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const torso = new THREE.Mesh(new THREE.LatheGeometry(profile, 28), suit);
  torso.scale.z = .7;
  torso.castShadow = true;
  model.add(torso);

  // subtle under-bust seam
  const underBust = new THREE.Mesh(new THREE.TorusGeometry(.142, .006, 4, 20, Math.PI), darkMetal);
  underBust.rotation.x = Math.PI / 2;
  underBust.rotation.z = Math.PI;
  underBust.scale.z = .7;
  underBust.position.set(0, 1.305, -.012);
  model.add(underBust);
  // open collar with a sliver of skin at the sternum
  const collarShape = new THREE.Shape();
  collarShape.moveTo(-.055, 0);
  collarShape.lineTo(.055, 0);
  collarShape.lineTo(0, .105);
  collarShape.closePath();
  const collarSkin = new THREE.Mesh(new THREE.ShapeGeometry(collarShape), skinShade);
  collarSkin.scale.set(.72, .7, 1);
  collarSkin.position.set(0, 1.418, -.112);
  collarSkin.rotation.x = -.08;
  model.add(collarSkin);
  const collarTrim = new THREE.Mesh(new THREE.TorusGeometry(.073, .006, 4, 16, Math.PI), darkMetal);
  collarTrim.rotation.x = Math.PI / 2;
  collarTrim.rotation.z = Math.PI;
  collarTrim.position.set(0, 1.48, -.025);
  model.add(collarTrim);
  // sternum zipper + pull
  const zip = box(.011, .32, .012, darkMetal);
  zip.position.set(0, 1.31, -.137);
  model.add(zip);
  const zipPull = box(.024, .036, .018, metal);
  zipPull.position.set(0, 1.15, -.144);
  model.add(zipPull);

  // belt, harness, pouches
  const belt = new THREE.Mesh(new THREE.TorusGeometry(.146, .023, 6, 24), leather);
  belt.rotation.x = Math.PI / 2;
  belt.scale.z = .72;
  belt.position.y = 1.12;
  model.add(belt);
  const buckle = box(.07, .05, .025, metal);
  buckle.position.set(0, 1.12, -.14);
  model.add(buckle);

  // shoulder harness straps
  for (const side of [-1, 1]) {
    const top = new THREE.Vector3(side * .135, 1.49, -.07);
    const bottom = new THREE.Vector3(side * .05, 1.17, -.145);
    const strap = tubeBetween(top, bottom, .012, leather, 4);
    model.add(strap);
    const clip = box(.035, .045, .022, metal);
    clip.position.set(side * .083, 1.34, -.14);
    clip.rotation.z = side * -.35;
    model.add(clip);
  }
  // back harness X
  for (const side of [-1, 1]) {
    const a = new THREE.Vector3(side * .13, 1.47, .085);
    const b = new THREE.Vector3(-side * .055, 1.17, .12);
    model.add(tubeBetween(a, b, .011, leather, 4));
  }

  // hip pouches
  for (const side of [-1, 1]) {
    const pouch = box(.082, .11, .062, leather);
    pouch.position.set(side * .145, 1.075, .105);
    pouch.rotation.z = side * .12;
    model.add(pouch);
    const flap = box(.086, .028, .068, rubber);
    flap.position.set(side * .145, 1.13, .105);
    model.add(flap);
  }
  // shaped seat / rear panels
  for (const side of [-1, 1]) {
    const glute = sphere(.1, suit, 12, 10);
    glute.scale.set(.92, .82, .62);
    glute.position.set(side * .083, 1.025, .11);
    model.add(glute);
  }
  // rear utility pack
  const pack = box(.17, .22, .075, suitPanel);
  pack.position.set(0, 1.31, .145);
  pack.rotation.x = -.08;
  model.add(pack);
  const packLine = box(.09, .012, .012, cyan);
  packLine.position.set(0, 1.39, .188);
  model.add(packLine);
  const packLogo = box(.04, .04, .008, mat(0x49d7e6, { rough: .3, metal: .4, emissive: 0x2ad4e4, ei: 1.3 }));
  packLogo.position.set(0, 1.3, .187);
  packLogo.rotation.z = Math.PI / 4;
  model.add(packLogo);
  // rear harness cross and spine seam
  for (const side of [-1, 1]) {
    const a = new THREE.Vector3(side * .155, 1.46, .095);
    const b = new THREE.Vector3(-side * .07, 1.13, .14);
    model.add(tubeBetween(a, b, .014, leather, 4));
    const buckle = box(.032, .028, .02, metal);
    buckle.position.set(side * .1, 1.27, .155);
    buckle.rotation.z = side * -.5;
    model.add(buckle);
  }

  // neck
  const neck = capsule(.047, .06, skin, 10);
  neck.position.y = 1.565;
  model.add(neck);

  // head
  const head = sphere(.108, skin, 20, 16);
  head.scale.set(.94, 1.08, .9);
  head.position.y = 1.665;
  head.castShadow = true;
  model.add(head);
  // jaw/chin
  const jaw = sphere(.073, skinShade, 14, 10);
  jaw.scale.set(.86, .7, .82);
  jaw.position.set(0, 1.6, -.015);
  model.add(jaw);

  // hair cap and back
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(.113, 18, 12, 0, Math.PI * 2, 0, Math.PI * .41), hair);
  hairCap.scale.set(1.01, 1.08, 1.0);
  hairCap.position.set(0, 1.678, .006);
  model.add(hairCap);
  const hairBack = sphere(.108, hair, 14, 10);
  hairBack.scale.set(.93, 1.12, .5);
  hairBack.position.set(0, 1.64, .082);
  model.add(hairBack);
  for (const side of [-1, 1]) {
    const lock = capsule(.022, .16, hair, 6);
    lock.position.set(side * .09, 1.6, -.005);
    lock.rotation.z = side * .12;
    model.add(lock);
  }
  const sideStrandCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-.1, 1.66, -.02),
    new THREE.Vector3(-.115, 1.55, -.055),
    new THREE.Vector3(-.095, 1.44, -.075),
    new THREE.Vector3(-.075, 1.36, -.08)
  ]);
  const sideStrand = new THREE.Mesh(new THREE.TubeGeometry(sideStrandCurve, 10, .014, 5, false), hair);
  model.add(sideStrand);
  const fringeCurves = [
    [[-.075, 1.765, -.055], [-.03, 1.745, -.1], [.035, 1.735, -.105], [.088, 1.71, -.06]],
    [[-.08, 1.74, -.06], [-.045, 1.71, -.102], [.005, 1.70, -.11]],
    [[.085, 1.755, -.055], [.05, 1.725, -.098], [-.005, 1.715, -.105]],
  ];
  for (const pts of fringeCurves) {
    const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
    const strand = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, .013, 5, false), hair);
    model.add(strand);
  }

  // ponytail
  const ponytail = new THREE.Group();
  ponytail.position.set(0, 1.7, .095);
  const ponyCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(.02, -.14, .09),
    new THREE.Vector3(-.025, -.36, .145),
    new THREE.Vector3(.015, -.58, .11),
    new THREE.Vector3(-.005, -.7, .045)
  ]);
  const pony = new THREE.Mesh(new THREE.TubeGeometry(ponyCurve, 16, .048, 6, false), hair);
  ponytail.add(pony);
  const ponyTip = new THREE.Mesh(new THREE.ConeGeometry(.046, .18, 6), hair);
  ponyTip.position.set(-.005, -.79, .035);
  ponyTip.rotation.x = -.18;
  ponytail.add(ponyTip);
  const tie = new THREE.Mesh(new THREE.TorusGeometry(.052, .011, 4, 10), cyan);
  tie.position.y = -.03;
  ponytail.add(tie);
  model.add(ponytail);

  // face
  for (const side of [-1, 1]) {
    const eyeWhite = sphere(.019, mat(0xe8eeec, { rough: .32, metal: 0, env: .6 }), 8, 6);
    eyeWhite.scale.set(1.02, .54, .5);
    eyeWhite.position.set(side * .039, 1.684, -.1);
    model.add(eyeWhite);
    const iris = sphere(.0095, mat(0x172a2d, { rough: .22, metal: .25, env: .9 }), 8, 6);
    iris.scale.set(1, 1.05, .55);
    iris.position.set(side * .039, 1.684, -.11);
    model.add(iris);
    const brow = box(.034, .0045, .008, hair);
    brow.position.set(side * .04, 1.706, -.103);
    brow.rotation.z = side * -.12;
    model.add(brow);
    const lash = box(.038, .004, .006, hair);
    lash.position.set(side * .04, 1.696, -.108);
    lash.rotation.z = side * -.08;
    model.add(lash);
    const glint = sphere(.0035, mat(0xffffff, { rough: .1, metal: 0, emissive: 0xffffff, ei: .4 }), 5, 4);
    glint.position.set(side * .039 + .003, 1.687, -.115);
    model.add(glint);
    const liner = box(.042, .004, .006, mat(0x1a1114, { rough: .6, metal: .05 }));
    liner.position.set(side * .04, 1.696, -.106);
    liner.rotation.z = side * -.06;
    model.add(liner);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(.016, .04, 6), skin);
  nose.rotation.x = -Math.PI / 2;
  nose.position.set(0, 1.657, -.105);
  model.add(nose);
  const lips = sphere(.025, lip, 10, 6);
  lips.scale.set(1.2, .3, .3);
  lips.position.set(0, 1.616, -.1);
  model.add(lips);

  // headset
  for (const side of [-1, 1]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(.036, .04, .026, 12), darkMetal);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(side * .102, 1.67, .005);
    model.add(cup);
  }
  const band = new THREE.Mesh(new THREE.TorusGeometry(.108, .009, 4, 16, Math.PI), darkMetal);
  band.rotation.y = Math.PI / 2;
  band.rotation.z = Math.PI / 2;
  band.position.set(0, 1.695, .005);
  model.add(band);
  const mic = tubeBetween(new THREE.Vector3(-.098, 1.65, -.015), new THREE.Vector3(-.053, 1.61, -.11), .006, darkMetal, 4);
  model.add(mic);
  const micTip = sphere(.007, cyan, 6, 5);
  micTip.position.set(-.047, 1.612, -.116);
  model.add(micTip);

  // shoulder armor
  for (const side of [-1, 1]) {
    const shoulder = sphere(.075, suitPanel, 10, 8);
    shoulder.scale.set(.78, .48, .68);
    shoulder.position.set(side * .147, 1.472, 0);
    model.add(shoulder);
    const pad = box(.062, .022, .078, darkMetal);
    pad.position.set(side * .15, 1.494, -.01);
    pad.rotation.z = side * .16;
    model.add(pad);
  }

  // arms
  const arms = {};
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(side * .163, 1.455, 0);
    arm.rotation.z = side * .06;
    const upper = capsule(.045, .21, suit, 10);
    upper.position.y = -.13;
    arm.add(upper);
    const bicep = sphere(.05, suitPanel, 10, 8);
    bicep.scale.set(.92, 1.15, .92);
    bicep.position.y = -.1;
    arm.add(bicep);
    const elbow = new THREE.Group();
    elbow.position.y = -.27;
    const fore = capsule(.036, .2, suitSoft, 10);
    fore.position.y = -.12;
    elbow.add(fore);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(.038, .01, 4, 10), darkMetal);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -.26;
    elbow.add(cuff);
    const hand = sphere(.046, leather, 10, 8);
    hand.scale.set(.72, .98, .66);
    hand.position.y = -.305;
    elbow.add(hand);
    const knuckle = box(.075, .028, .07, darkMetal);
    knuckle.position.set(0, -.302, -.035);
    elbow.add(knuckle);
    arm.add(elbow);
    model.add(arm);
    arms[side === -1 ? 'left' : 'right'] = { arm, elbow };
  }

  // legs — long, tapered, athletic silhouette
  const legs = {};
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(side * .099, 1.015, 0);
    const hipCap = sphere(.1, suit, 14, 10);
    hipCap.scale.set(.98, .86, .92);
    hipCap.position.y = -.005;
    leg.add(hipCap);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(.097, .066, .42, 14), suit);
    thigh.position.y = -.225;
    leg.add(thigh);
    const thighShape = sphere(.088, suit, 12, 9);
    thighShape.scale.set(.95, 1.3, .92);
    thighShape.position.set(0, -.15, .008);
    leg.add(thighShape);
    const thighPanel = box(.088, .2, .028, suitPanel);
    thighPanel.position.set(side * .01, -.2, -.076);
    thighPanel.rotation.x = -.05;
    leg.add(thighPanel);
    const thighSeam = box(.007, .3, .007, mat(0x3aa8b5, { rough: .35, metal: .4, emissive: 0x1a7480, ei: .65 }));
    thighSeam.position.set(side * .094, -.21, .006);
    leg.add(thighSeam);
    const knee = new THREE.Group();
    knee.position.y = -.455;
    const kneePad = sphere(.058, darkMetal, 8, 6);
    kneePad.scale.set(.9, .58, 1.0);
    kneePad.position.set(0, .005, -.05);
    knee.add(kneePad);
    // sleek knee-high tactical boot
    const boot = new THREE.Group();
    boot.position.y = -.2;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.075, .052, .4, 14), leather);
    shaft.position.y = 0;
    boot.add(shaft);
    const calfShape = sphere(.074, leather, 12, 9);
    calfShape.scale.set(.95, 1.25, .9);
    calfShape.position.set(0, -.08, .014);
    boot.add(calfShape);
    const bootCuff = new THREE.Mesh(new THREE.TorusGeometry(.076, .01, 4, 14), darkMetal);
    bootCuff.rotation.x = Math.PI / 2;
    bootCuff.position.y = .2;
    boot.add(bootCuff);
    const bootSeam = box(.006, .3, .006, mat(0x3aa8b5, { rough: .35, metal: .4, emissive: 0x1a7480, ei: .6 }));
    bootSeam.position.set(side * .073, -.02, .01);
    boot.add(bootSeam);
    const foot = new THREE.Group();
    foot.position.y = -.2;
    const bootBody = box(.095, .12, .15, leather);
    bootBody.position.set(0, -.04, -.02);
    foot.add(bootBody);
    const toe = box(.1, .06, .135, leather);
    toe.position.set(0, -.085, -.1);
    foot.add(toe);
    const sole = box(.104, .018, .275, rubber);
    sole.position.set(0, -.108, -.045);
    foot.add(sole);
    const heel = box(.052, .06, .06, rubber);
    heel.position.set(0, -.095, .075);
    foot.add(heel);
    boot.add(foot);
    knee.add(boot);
    leg.add(knee);
    model.add(leg);
    legs[side === -1 ? 'left' : 'right'] = { leg, knee, boot };
  }

  // thigh holster + sidearm on right
  const holster = box(.11, .23, .095, leather);
  holster.position.set(.1, -.24, -.01);
  holster.rotation.z = .06;
  legs.right.leg.add(holster);
  const grip = box(.055, .1, .045, rubber);
  grip.position.set(.103, -.1, -.03);
  grip.rotation.x = .35;
  legs.right.leg.add(grip);
  const holsterLight = box(.012, .025, .012, cyan);
  holsterLight.position.set(.14, -.21, -.06);
  legs.right.leg.add(holsterLight);

  // knife sheath on left boot
  const sheath = box(.035, .19, .05, leather);
  sheath.position.set(-.08, -.22, .02);
  legs.left.knee.add(sheath);
  const knifeHandle = box(.03, .08, .03, darkMetal);
  knifeHandle.position.set(-.08, -.1, .02);
  legs.left.knee.add(knifeHandle);

  // collar light
  const collar = new THREE.Mesh(new THREE.TorusGeometry(.085, .007, 4, 20), cyan);
  collar.rotation.x = Math.PI / 2;
  collar.scale.z = .8;
  collar.position.y = 1.525;
  model.add(collar);

  // slim illuminated spine seam catches the moonlight from behind
  const spineSeam = box(.012, .34, .008, mat(0x4b9aa6, { rough: .3, metal: .4, emissive: 0x1d7c8c, ei: .8 }));
  spineSeam.position.set(0, 1.28, .132);
  model.add(spineSeam);

  const shadow = blobShadow();
  root.add(shadow);

  // animation state
  let phase = 0;
  let actionTime = 0;
  const base = {
    armL: arms.left.arm.rotation.x, armR: arms.right.arm.rotation.x,
    legL: legs.left.leg.rotation.x, legR: legs.right.leg.rotation.x,
  };

  function update(dt, state, t) {
    const speed = state.speed || 0;
    const crouch = state.crouch ? 1 : 0;
    const sprint = state.sprint ? 1 : 0;
    const moving = speed > .08;
    phase += dt * (4.4 + speed * 1.9 + sprint * 2.2) * (moving ? 1 : 0);
    if (actionTime > 0) actionTime = Math.max(0, actionTime - dt);

    const crouchLerp = THREE.MathUtils.damp(model.position.y, crouch ? -.16 : 0, 12, dt);
    const bob = moving ? Math.sin(phase * 2) * (crouch ? .008 : .018) * (sprint ? 1.5 : 1) : Math.sin(t * 1.6) * .006;
    model.position.y = crouchLerp + bob;

    const swing = Math.sin(phase);
    const amp = moving ? (sprint ? .95 : crouch ? .28 : .58) * Math.min(1, speed / 2.3) : 0;
    const crouchThigh = .58;
    const crouchKnee = -.95;

    const targetLegL = moving ? swing * amp : crouch ? crouchThigh : 0;
    const targetLegR = moving ? -swing * amp : crouch ? crouchThigh : 0;
    legs.left.leg.rotation.x = THREE.MathUtils.damp(legs.left.leg.rotation.x, targetLegL, 14, dt);
    legs.right.leg.rotation.x = THREE.MathUtils.damp(legs.right.leg.rotation.x, targetLegR, 14, dt);
    const kneeL = moving ? -Math.max(0, Math.sin(phase + .3)) * amp * 1.4 : crouch ? crouchKnee : 0;
    const kneeR = moving ? -Math.max(0, -Math.sin(phase + .3)) * amp * 1.4 : crouch ? crouchKnee : 0;
    legs.left.knee.rotation.x = THREE.MathUtils.damp(legs.left.knee.rotation.x, kneeL, 16, dt);
    legs.right.knee.rotation.x = THREE.MathUtils.damp(legs.right.knee.rotation.x, kneeR, 16, dt);
    if (!moving && !crouch) {
      legs.right.leg.rotation.x = THREE.MathUtils.damp(legs.right.leg.rotation.x, .045, 5, dt);
      legs.right.knee.rotation.x = THREE.MathUtils.damp(legs.right.knee.rotation.x, -.09, 5, dt);
      legs.left.leg.rotation.z = THREE.MathUtils.damp(legs.left.leg.rotation.z, .018, 5, dt);
      legs.right.leg.rotation.z = THREE.MathUtils.damp(legs.right.leg.rotation.z, -.018, 5, dt);
    } else {
      legs.left.leg.rotation.z = THREE.MathUtils.damp(legs.left.leg.rotation.z, 0, 8, dt);
      legs.right.leg.rotation.z = THREE.MathUtils.damp(legs.right.leg.rotation.z, 0, 8, dt);
    }

    const targetArmL = moving ? -swing * amp * .9 : -.12 - crouch * .3;
    const targetArmR = moving ? swing * amp * .9 : -.12 - crouch * .3;
    arms.left.arm.rotation.x = THREE.MathUtils.damp(arms.left.arm.rotation.x, targetArmL, 12, dt);
    arms.right.arm.rotation.x = THREE.MathUtils.damp(arms.right.arm.rotation.x, targetArmR, 12, dt);
    arms.left.elbow.rotation.x = THREE.MathUtils.damp(arms.left.elbow.rotation.x, -.22 - crouch * .5 - Math.max(0, swing) * amp * .3, 12, dt);
    arms.right.elbow.rotation.x = THREE.MathUtils.damp(arms.right.elbow.rotation.x, -.22 - crouch * .5 - Math.max(0, -swing) * amp * .3, 12, dt);

    // torso lean + breathing
    const lean = sprint ? .18 : crouch ? .22 : .04;
    model.rotation.x = THREE.MathUtils.damp(model.rotation.x, lean, 8, dt);
    model.rotation.z = THREE.MathUtils.damp(model.rotation.z, moving ? Math.sin(phase) * .015 : 0, 6, dt);
    torso.scale.x = 1 + Math.sin(t * 1.8) * .006;

    // head / ponytail secondary motion
    ponytail.rotation.x = .12 + Math.sin(t * 2.1 + .4) * .055 + (moving ? Math.sin(phase * 2) * .07 : 0) - sprint * .14;
    ponytail.rotation.z = Math.sin(t * 1.5) * .05 + (moving ? Math.sin(phase) * .07 : 0);

    if (actionTime > 0) {
      const a = 1 - actionTime / .45;
      arms.right.arm.rotation.x = -1.2 + a * .4;
      arms.right.elbow.rotation.x = -1.3;
      model.rotation.x = .35;
    }
  }

  function playTakedown() { actionTime = .45; }

  // soft cinematic fill that travels with the operative
  const fill = new THREE.PointLight(0x9edbe8, 4.2, 6, 2);
  fill.position.set(0, 1.9, 1.55);
  root.add(fill);
  const frontFill = new THREE.PointLight(0xffb88a, 1.6, 4, 2);
  frontFill.position.set(0, 1.45, -1.1);
  root.add(frontFill);

  return { root, model, parts: { arms, legs, torso, ponytail }, shadow, update, playTakedown };
}

/* ------------------------------------------------------------------ */
/*  MERCER security guard                                              */
/* ------------------------------------------------------------------ */

export function createGuard() {
  const root = new THREE.Group();
  const model = new THREE.Group();
  root.add(model);

  const cloth = mat(0x202b2c, { rough: .75, metal: .12, env: .6 });
  const clothDark = mat(0x11191a, { rough: .8, metal: .1, env: .5 });
  const vest = mat(0x2c3735, { rough: .55, metal: .22, env: .8 });
  const armor = mat(0x3b4643, { rough: .45, metal: .38, env: .9 });
  const black = mat(0x090c0d, { rough: .6, metal: .3 });
  const skin = mat(0x9d6e57, { rough: .72, metal: .02, env: .4 });
  const visor = mat(0xffa34e, { rough: .25, metal: .55, emissive: 0xff6d1a, ei: 1.5 });
  const red = mat(0xff4f5e, { rough: .3, metal: .3, emissive: 0xff2030, ei: 1.4 });

  const hips = sphere(.17, cloth, 12, 8);
  hips.scale.set(1.05, .65, .8);
  hips.position.y = .94;
  model.add(hips);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(.19, .17, .5, 10), cloth);
  torso.position.y = 1.23;
  model.add(torso);

  const plate = box(.34, .38, .24, vest);
  plate.position.set(0, 1.26, -.015);
  model.add(plate);
  const plate2 = box(.3, .22, .27, armor);
  plate2.position.set(0, 1.36, 0);
  model.add(plate2);
  for (const side of [-1, 1]) {
    const pouch = box(.09, .12, .07, black);
    pouch.position.set(side * .12, 1.15, -.135);
    model.add(pouch);
  }
  const belt = new THREE.Mesh(new THREE.TorusGeometry(.165, .022, 4, 14), black);
  belt.rotation.x = Math.PI / 2;
  belt.scale.z = .76;
  belt.position.y = 1.03;
  model.add(belt);

  // neck + head
  const neck = capsule(.045, .05, skin, 8);
  neck.position.y = 1.54;
  model.add(neck);
  const head = sphere(.105, skin, 14, 10);
  head.scale.set(.94, 1.04, .9);
  head.position.y = 1.65;
  model.add(head);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(.118, 14, 9, 0, Math.PI * 2, 0, Math.PI * .6), armor);
  helmet.position.y = 1.67;
  model.add(helmet);
  const brim = box(.23, .025, .13, armor);
  brim.position.set(0, 1.71, -.06);
  model.add(brim);
  const visorMesh = box(.17, .035, .015, visor);
  visorMesh.position.set(0, 1.67, -.098);
  model.add(visorMesh);
  const visorGlow = new THREE.PointLight(0xff7a2e, .55, 1.3, 2);
  visorGlow.position.set(0, 1.67, -.16);
  model.add(visorGlow);

  // shoulders
  for (const side of [-1, 1]) {
    const sh = sphere(.08, armor, 8, 6);
    sh.scale.set(1.1, .7, .9);
    sh.position.set(side * .2, 1.46, 0);
    model.add(sh);
    const radio = box(.055, .11, .04, black);
    radio.position.set(side * .19, 1.38, .02);
    model.add(radio);
  }

  // arms
  const arms = {};
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(side * .2, 1.44, 0);
    arm.rotation.z = side * .08;
    const upper = capsule(.055, .2, cloth, 8);
    upper.position.y = -.13;
    arm.add(upper);
    const elbow = new THREE.Group();
    elbow.position.y = -.27;
    const fore = capsule(.045, .19, clothDark, 8);
    fore.position.y = -.12;
    elbow.add(fore);
    const glove = sphere(.05, black, 8, 6);
    glove.scale.set(.8, 1, .75);
    glove.position.y = -.29;
    elbow.add(glove);
    arm.add(elbow);
    model.add(arm);
    arms[side === -1 ? 'left' : 'right'] = { arm, elbow };
  }

  // rifle held across body
  const rifle = new THREE.Group();
  rifle.position.set(0, 1.22, -.23);
  rifle.rotation.z = -.12;
  const body = box(.07, .09, .68, black);
  rifle.add(body);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .34, 6), black);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.z = -.5;
  rifle.add(barrel);
  const stock = box(.06, .12, .2, armor);
  stock.position.z = .4;
  rifle.add(stock);
  const mag = box(.045, .18, .1, black);
  mag.position.set(0, -.1, -.02);
  rifle.add(mag);
  const scope = new THREE.Mesh(new THREE.CylinderGeometry(.028, .028, .15, 6), armor);
  scope.rotation.x = Math.PI / 2;
  scope.position.set(0, .08, -.05);
  rifle.add(scope);
  model.add(rifle);

  // legs
  const legs = {};
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(side * .1, .94, 0);
    const thigh = capsule(.085, .28, cloth, 8);
    thigh.position.y = -.2;
    leg.add(thigh);
    const knee = new THREE.Group();
    knee.position.y = -.43;
    const pad = box(.12, .09, .1, armor);
    pad.position.set(0, .015, -.03);
    knee.add(pad);
    const shin = capsule(.065, .28, clothDark, 8);
    shin.position.y = -.17;
    knee.add(shin);
    const boot = box(.14, .15, .27, black);
    boot.position.set(0, -.34, -.04);
    knee.add(boot);
    leg.add(knee);
    model.add(leg);
    legs[side === -1 ? 'left' : 'right'] = { leg, knee };
  }

  const shadow = blobShadow();
  root.add(shadow);
  let phase = 0;

  function update(dt, state, t) {
    const speed = state.speed || 0;
    const moving = speed > .05;
    phase += dt * (5.2 + speed * 1.8) * (moving ? 1 : 0);
    const swing = Math.sin(phase);
    const amp = moving ? .48 * Math.min(1, speed / 1.2) : 0;
    legs.left.leg.rotation.x = THREE.MathUtils.damp(legs.left.leg.rotation.x, swing * amp, 10, dt);
    legs.right.leg.rotation.x = THREE.MathUtils.damp(legs.right.leg.rotation.x, -swing * amp, 10, dt);
    legs.left.knee.rotation.x = THREE.MathUtils.damp(legs.left.knee.rotation.x, -Math.max(0, Math.sin(phase + .2)) * amp * 1.4, 12, dt);
    legs.right.knee.rotation.x = THREE.MathUtils.damp(legs.right.knee.rotation.x, -Math.max(0, -Math.sin(phase + .2)) * amp * 1.4, 12, dt);
    arms.left.arm.rotation.x = THREE.MathUtils.damp(arms.left.arm.rotation.x, -swing * amp * .35 - .3, 8, dt);
    arms.right.arm.rotation.x = THREE.MathUtils.damp(arms.right.arm.rotation.x, swing * amp * .35 - .55, 8, dt);
    arms.left.elbow.rotation.x = THREE.MathUtils.damp(arms.left.elbow.rotation.x, -.75, 8, dt);
    arms.right.elbow.rotation.x = THREE.MathUtils.damp(arms.right.elbow.rotation.x, -.9, 8, dt);
    model.position.y = moving ? Math.sin(phase * 2) * .018 : Math.sin(t * 1.4) * .005;
    model.rotation.z = moving ? Math.sin(phase) * .012 : 0;
    visorGlow.intensity = .35 + Math.sin(t * 2 + phase) * .15;
  }

  function setAlert(level) {
    if (level > .75) visor.emissive.setHex(0xff1a22);
    else if (level > .2) visor.emissive.setHex(0xffa21a);
    else visor.emissive.setHex(0xff6d1a);
    visor.emissiveIntensity = 1.2 + level * 1.4;
  }

  function setDown() {
    // handled by game with a tween
  }

  return { root, model, parts: { arms, legs, rifle, visor }, shadow, update, setAlert, setDown };
}
