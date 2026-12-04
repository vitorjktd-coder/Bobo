import * as THREE from 'three';

/* ------------------------------------------------------------------ */
/*  procedural textures                                                */
/* ------------------------------------------------------------------ */

function canvasTexture(w, h, draw, { srgb = true, repeat = null } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  tex.anisotropy = 4;
  return tex;
}

function noiseFill(ctx, w, h, base, amount = 18, count = 8000) {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < count; i++) {
    const a = Math.random() * amount;
    ctx.fillStyle = `rgba(${Math.random() > .5 ? 255 : 0},${Math.random() > .5 ? 255 : 0},${Math.random() > .5 ? 255 : 0},${a / 255})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, Math.random() * 3 + 1, Math.random() * 3 + 1);
  }
}

function makeConcrete() {
  return canvasTexture(512, 512, (ctx, w, h) => {
    noiseFill(ctx, w, h, '#374147', 24, 16000);
    for (let i = 0; i < 34; i++) {
      ctx.strokeStyle = `rgba(4,7,9,${0.1 + Math.random() * .24})`;
      ctx.lineWidth = .6 + Math.random() * 1.4;
      ctx.beginPath();
      let x = Math.random() * w, y = Math.random() * h;
      ctx.moveTo(x, y);
      for (let j = 0; j < 5; j++) {
        x += (Math.random() - .5) * 55;
        y += Math.random() * 28;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 22; i++) {
      const x = Math.random() * w, y = Math.random() * h, r = 12 + Math.random() * 60;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(5,9,11,${.1 + Math.random() * .24})`);
      g.addColorStop(1, 'rgba(5,9,11,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 12; i++) {
      ctx.strokeStyle = 'rgba(72,85,88,.11)';
      ctx.lineWidth = 1;
      ctx.strokeRect(Math.random() * w, Math.random() * h, 40 + Math.random() * 90, 2);
    }
  }, { repeat: [18, 18] });
}

function makeMetal() {
  return canvasTexture(256, 256, (ctx, w, h) => {
    noiseFill(ctx, w, h, '#30383d', 22, 5000);
    for (let x = 0; x < w; x += 22) {
      ctx.fillStyle = 'rgba(7,10,12,.34)';
      ctx.fillRect(x, 0, 2, h);
      ctx.fillStyle = 'rgba(180,196,200,.08)';
      ctx.fillRect(x + 3, 0, 1, h);
    }
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = `rgba(116,63,35,${.08 + Math.random() * .16})`;
      ctx.beginPath();
      ctx.arc(Math.random() * w, Math.random() * h, 5 + Math.random() * 20, 0, 7);
      ctx.fill();
    }
  }, { repeat: [2, 2] });
}

function makeContainerSkin() {
  return canvasTexture(256, 128, (ctx, w, h) => {
    noiseFill(ctx, w, h, '#b8b8b8', 26, 5000);
    for (let x = 0; x < w; x += 12) {
      ctx.fillStyle = 'rgba(18,20,21,.42)';
      ctx.fillRect(x, 0, 2, h);
      ctx.fillStyle = 'rgba(255,255,255,.16)';
      ctx.fillRect(x + 3, 0, 2, h);
    }
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = `rgba(89,44,25,${.05 + Math.random() * .2})`;
      ctx.beginPath();
      ctx.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 10, 0, 7);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(20,24,25,.14)';
    ctx.fillRect(0, h - 16, w, 16);
    ctx.fillRect(0, 0, w, 5);
  }, { repeat: [1, 1] });
}

function makeChainlink() {
  return canvasTexture(128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(168,188,193,.7)';
    ctx.lineWidth = 1.5;
    for (let i = -w; i < w * 2; i += 22) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + h, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i + h, 0); ctx.lineTo(i, h); ctx.stroke();
    }
  }, { srgb: false, repeat: [22, 2] });
}

function makeGlow() {
  return canvasTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(.12, 'rgba(255,255,255,.9)');
    g.addColorStop(.4, 'rgba(255,255,255,.22)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, { srgb: false });
}

function makeSmoke() {
  return canvasTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(210,225,230,.45)');
    g.addColorStop(.35, 'rgba(150,172,180,.19)');
    g.addColorStop(.7, 'rgba(100,120,130,.05)');
    g.addColorStop(1, 'rgba(100,120,130,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, { srgb: false });
}

function makeShadow() {
  return canvasTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(0,0,0,.72)');
    g.addColorStop(.45, 'rgba(0,0,0,.4)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, { srgb: false });
}

function makeStreak() {
  return canvasTexture(64, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(.2, 'rgba(255,255,255,.8)');
    g.addColorStop(.5, 'rgba(255,255,255,.24)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const side = ctx.createLinearGradient(0, 0, w, 0);
    side.addColorStop(0, 'rgba(0,0,0,0)');
    side.addColorStop(.5, 'rgba(255,255,255,1)');
    side.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = side;
    ctx.fillRect(0, 0, w, h);
  }, { srgb: false });
}

function makeWindows() {
  return canvasTexture(128, 256, (ctx, w, h) => {
    ctx.fillStyle = '#05080b';
    ctx.fillRect(0, 0, w, h);
    for (let y = 8; y < h - 6; y += 18) {
      for (let x = 7; x < w - 6; x += 18) {
        const lit = Math.random();
        if (lit > .55) {
          ctx.fillStyle = lit > .84 ? 'rgba(255,188,105,.8)' : 'rgba(88,153,175,.45)';
          ctx.fillRect(x, y, 9, 8);
          if (lit > .92) {
            ctx.fillStyle = 'rgba(255,220,160,.25)';
            ctx.fillRect(x - 2, y - 2, 13, 12);
          }
        } else {
          ctx.fillStyle = 'rgba(24,35,41,.7)';
          ctx.fillRect(x, y, 9, 8);
        }
      }
    }
  }, { repeat: [2, 1] });
}

function makeHazard() {
  return canvasTexture(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#b98a2d';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#171b1d';
    for (let x = -h; x < w + h; x += 38) {
      ctx.beginPath();
      ctx.moveTo(x, h); ctx.lineTo(x + h, 0); ctx.lineTo(x + h + 18, 0); ctx.lineTo(x + 18, h);
      ctx.closePath(); ctx.fill();
    }
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = `rgba(40,35,25,${Math.random() * .2})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
  }, { repeat: [2, 1] });
}

function makeSign(lines, { accent = '#62f3ff', bg = '#081116', w = 512, h = 160, big = 72 } = {}) {
  return canvasTexture(w, h, (ctx) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = accent;
    ctx.fillRect(8, 8, 10, h - 16);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${big}px Arial Narrow, Impact, sans-serif`;
    ctx.fillStyle = '#e8f6f7';
    ctx.fillText(lines[0], 36, h * .43);
    ctx.font = '500 19px monospace';
    ctx.fillStyle = accent;
    ctx.fillText(lines[1] || '', 38, h * .76);
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    ctx.fillRect(38, h * .62, w * .52, 2);
  });
}

/* ------------------------------------------------------------------ */
/*  world                                                              */
/* ------------------------------------------------------------------ */

export function createWorld(scene, renderer) {
  const group = new THREE.Group();
  group.name = 'world';
  scene.add(group);

  const colliders = [];
  const occluders = [];
  const lamps = [];
  const glows = [];
  const flickers = [];
  const rainLines = [];
  const steam = [];

  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const concreteMap = makeConcrete(); concreteMap.anisotropy = maxAniso;
  const metalMap = makeMetal(); metalMap.anisotropy = maxAniso;
  const containerMap = makeContainerSkin(); containerMap.anisotropy = maxAniso;
  const glowTex = makeGlow();
  const shadowTex = makeShadow();
  const smokeTex = makeSmoke();
  const streakTex = makeStreak();
  const chainTex = makeChainlink();
  const hazardMap = makeHazard();

  const M = {
    concrete: new THREE.MeshStandardMaterial({ color: 0xb6c0c4, map: concreteMap, roughness: .74, metalness: .16, envMapIntensity: .75 }),
    concreteDark: new THREE.MeshStandardMaterial({ color: 0x707d82, map: concreteMap, roughness: .82, metalness: .12, envMapIntensity: .55 }),
    metal: new THREE.MeshStandardMaterial({ color: 0x657177, map: metalMap, roughness: .46, metalness: .7, envMapIntensity: 1.1 }),
    metalDark: new THREE.MeshStandardMaterial({ color: 0x242d32, roughness: .5, metalness: .72, envMapIntensity: .9 }),
    rust: new THREE.MeshStandardMaterial({ color: 0x4d342b, roughness: .78, metalness: .28, envMapIntensity: .55 }),
    black: new THREE.MeshStandardMaterial({ color: 0x080b0e, roughness: .6, metalness: .25 }),
    hazard: new THREE.MeshStandardMaterial({ color: 0xffffff, map: hazardMap, roughness: .7, metalness: .2 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x07151b, roughness: .12, metalness: .85, envMapIntensity: 1.6 }),
    green: new THREE.MeshBasicMaterial({ color: 0x9dff87 }),
    red: new THREE.MeshBasicMaterial({ color: 0xff4f5e }),
    cyan: new THREE.MeshBasicMaterial({ color: 0x62f3ff }),
    amber: new THREE.MeshBasicMaterial({ color: 0xffb15c }),
  };

  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  function box(x, y, z, w, h, d, mat, { rot = 0, collide = false, shadow = true, name = '' } = {}) {
    const mesh = new THREE.Mesh(boxGeo, mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.rotation.y = rot;
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    mesh.name = name;
    group.add(mesh);
    if (collide) addCollider(x, z, rot ? Math.max(w, d) : w, rot ? Math.max(w, d) : d, h, y + h / 2, name);
    return mesh;
  }

  function addCollider(x, z, w, d, height = 8, top = height, name = '') {
    colliders.push({ x, z, hw: w / 2, hd: d / 2, height, top, name });
    if (height > 1.2) {
      occluders.push(new THREE.Box3(
        new THREE.Vector3(x - w / 2, 0, z - d / 2),
        new THREE.Vector3(x + w / 2, top, z + d / 2)
      ));
    }
  }

  function shadowDecal(x, z, sx, sz, opacity = .7) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), new THREE.MeshBasicMaterial({
      map: shadowTex, transparent: true, opacity, depthWrite: false, color: 0x000000
    }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, .018, z);
    m.renderOrder = 1;
    group.add(m);
    return m;
  }

  /* ---------------- sky, fog, atmosphere ---------------- */
  scene.fog = new THREE.FogExp2(0x0a1420, 0.0115);

  const skyGeo = new THREE.SphereGeometry(190, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      top: { value: new THREE.Color(0x02050a) },
      mid: { value: new THREE.Color(0x0b1728) },
      low: { value: new THREE.Color(0x1b2a3d) },
      horizon: { value: new THREE.Color(0x2e3540) },
    },
    vertexShader: `varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `varying vec3 vPos; uniform vec3 top; uniform vec3 mid; uniform vec3 low; uniform vec3 horizon;
      void main(){ float h = normalize(vPos).y;
        vec3 c = mix(low, horizon, smoothstep(-.08,.06,h));
        c = mix(c, mid, smoothstep(.02,.35,h));
        c = mix(c, top, smoothstep(.3,.8,h));
        gl_FragColor = vec4(c,1.0);
      }`
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  const starGeo = new THREE.BufferGeometry();
  const starPos = [];
  for (let i = 0; i < 340; i++) {
    const phi = Math.random() * Math.PI * 2;
    const theta = Math.random() * .48 * Math.PI;
    const r = 150;
    starPos.push(Math.cos(phi) * Math.sin(theta) * r, Math.cos(theta) * r + 10, Math.sin(phi) * Math.sin(theta) * r);
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0x9db6ce, size: .38, transparent: true, opacity: .65, sizeAttenuation: true })));

  const moonSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x9fc6ef, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false }));
  moonSprite.position.set(-62, 58, -120);
  moonSprite.scale.set(26, 26, 1);
  scene.add(moonSprite);
  const moonDisc = new THREE.Mesh(new THREE.CircleGeometry(3.5, 32), new THREE.MeshBasicMaterial({ color: 0xd6e8fa }));
  moonDisc.position.copy(moonSprite.position).add(new THREE.Vector3(0, 0, 1));
  moonDisc.lookAt(0, 0, 0);
  scene.add(moonDisc);

  // Distant skyline
  const windows = makeWindows();
  windows.anisotropy = maxAniso;
  for (let i = 0; i < 26; i++) {
    const angle = (i / 26) * Math.PI * 2 + .08;
    const radius = 62 + Math.random() * 28;
    const w = 5 + Math.random() * 8;
    const h = 9 + Math.random() * 27;
    const d = 5 + Math.random() * 8;
    const mat = new THREE.MeshStandardMaterial({
      color: 0x111922, map: i % 3 === 0 ? windows : null,
      emissive: i % 3 === 0 ? 0x6d7f84 : 0x000000, emissiveMap: i % 3 === 0 ? windows : null, emissiveIntensity: .28,
      roughness: .9, metalness: .1
    });
    const b = new THREE.Mesh(boxGeo, mat);
    b.position.set(Math.cos(angle) * radius, h / 2 - 1, Math.sin(angle) * radius);
    b.scale.set(w, h, d);
    b.rotation.y = -angle;
    group.add(b);
    if (Math.random() > .55) {
      const light = new THREE.Mesh(new THREE.SphereGeometry(.18, 5, 4), Math.random() > .5 ? M.red : M.amber);
      light.position.set(b.position.x, h + .4, b.position.z);
      group.add(light);
    }
  }

  // horizon haze
  const hazeMat = new THREE.SpriteMaterial({ map: glowTex, color: 0xff9c55, transparent: true, opacity: .12, blending: THREE.AdditiveBlending, depthWrite: false });
  for (let i = 0; i < 5; i++) {
    const s = new THREE.Sprite(hazeMat.clone());
    s.material.opacity = .04 + Math.random() * .06;
    s.position.set(-80 + i * 40, 8, -115);
    s.scale.set(70, 22, 1);
    scene.add(s);
  }

  /* ---------------- ground ---------------- */
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(130, 130, 1, 1),
    new THREE.MeshStandardMaterial({
      color: 0xd3dde0, map: concreteMap, roughness: .3, metalness: .5, envMapIntensity: 1.25
    })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0;
  ground.receiveShadow = true;
  group.add(ground);

  // ground tint patches and wet puddles
  for (let i = 0; i < 24; i++) {
    const x = (Math.random() - .5) * 80, z = (Math.random() - .5) * 80;
    const p = new THREE.Mesh(new THREE.CircleGeometry(1, 22), new THREE.MeshStandardMaterial({
      color: 0x02070c, roughness: .08, metalness: 1, transparent: true, opacity: .52 + Math.random() * .25, envMapIntensity: 2
    }));
    p.rotation.x = -Math.PI / 2;
    p.scale.set(1.5 + Math.random() * 4.4, .5 + Math.random() * 1.7, 1);
    p.position.set(x, .012, z);
    group.add(p);
  }


  // wet reflections under key lights
  const streakMat = (color, opacity) => new THREE.MeshBasicMaterial({ map: streakTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
  const reflections = [
    [-16, 8, 0xffb15c, .34], [22, 7, 0x65d9ff, .25], [-21, 26, 0xff8a4a, .24], [5, 32, 0xffb15c, .28], [16, -19, 0x6ec9ff, .2]
  ];
  for (const [x, z, color, op] of reflections) {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 12), streakMat(color, op));
    r.rotation.x = -Math.PI / 2;
    r.position.set(x, .02, z);
    group.add(r);
  }

  /* ---------------- perimeter fence ---------------- */
  const fenceMat = new THREE.MeshBasicMaterial({ map: chainTex, transparent: true, opacity: .23, side: THREE.DoubleSide, depthWrite: false, color: 0x9db4bb });
  for (const side of ['n', 's', 'e', 'w']) {
    const horizontal = side === 'n' || side === 's';
    const len = 86;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(len, 3.1), fenceMat);
    if (horizontal) {
      mesh.position.set(0, 1.55, side === 'n' ? -43 : 43);
    } else {
      mesh.position.set(side === 'e' ? 43 : -43, 1.55, 0);
      mesh.rotation.y = Math.PI / 2;
    }
    group.add(mesh);
  }
  const postGeo = new THREE.BoxGeometry(.11, 3.25, .11);
  const postMat = new THREE.MeshStandardMaterial({ color: 0x3b464b, roughness: .5, metalness: .65 });
  for (let i = -42; i <= 42; i += 4.2) {
    for (const [x, z] of [[i, -43], [i, 43], [-43, i], [43, i]]) {
      const p = new THREE.Mesh(postGeo, postMat);
      p.position.set(x, 1.6, z);
      p.castShadow = true;
      group.add(p);
    }
  }
  // barbed wire
  const wireMat = new THREE.LineBasicMaterial({ color: 0x5f6c70, transparent: true, opacity: .55 });
  for (const y of [3.2, 3.45, 3.7]) {
    for (const z of [43, -43]) {
      const pts = [];
      for (let i = -43; i <= 43; i += .8) {
        pts.push(new THREE.Vector3(i, y + Math.sin(i * 2.4) * .035, z));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      group.add(new THREE.Line(geo, wireMat));
    }
    for (const x of [43, -43]) {
      const pts = [];
      for (let i = -43; i <= 43; i += .8) {
        pts.push(new THREE.Vector3(x, y + Math.sin(i * 2.4) * .035, i));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      group.add(new THREE.Line(geo, wireMat));
    }
  }
  // boundary collision
  addCollider(0, -43, 88, 1, 4); addCollider(0, 43, 88, 1, 4);
  addCollider(-43, 0, 1, 88, 4); addCollider(43, 0, 1, 88, 4);

  /* ---------------- warehouse (west) ---------------- */
  const wh = { x: -20, z: -8.5, w: 28, d: 21, h: 8.4 };
  // floor
  box(wh.x, .05, wh.z, wh.w, .1, wh.d, M.concreteDark, { shadow: false });
  // walls
  box(-34, 4.2, -8.5, .55, 8.4, 21, M.concrete, { collide: true });
  box(-20, 4.2, -19, 28.4, 8.4, .55, M.concrete, { collide: true });
  box(-20, 4.2, 2, 28.4, 8.4, .55, M.concrete, { collide: true });
  box(-6, 4.2, -15.2, .55, 8.4, 7.6, M.concrete, { collide: true });
  box(-6, 4.2, -.5, .55, 8.4, 5, M.concrete, { collide: true });
  // roof + beams
  box(-20, 8.4, -8.5, 28.5, .45, 21.2, M.concreteDark, { shadow: true });
  for (let x = -32; x < -7; x += 5) {
    box(x, 7.9, -8.5, .3, .45, 21, M.metalDark);
    box(x, 7.75, -8.5, .12, .12, 20.5, M.metalDark);
  }
  // door frame
  box(-6, 4.1, -9.3, .7, 8.2, .45, M.metalDark);
  box(-6, 4.1, -3, .7, 8.2, .45, M.metalDark);
  box(-6, 8.0, -6.1, .8, .45, 6.8, M.metalDark);
  // warehouse facade sign
  const signMat = new THREE.MeshStandardMaterial({
    map: makeSign(['MERCER 09', 'FABRICATION / WEST BAY'], { accent: '#ffb15c', bg: '#0a1115', w: 768, h: 192, big: 96 }),
    emissive: 0xffffff, emissiveIntensity: .18, roughness: .7
  });
  const whSign = new THREE.Mesh(new THREE.PlaneGeometry(12, 3), signMat);
  whSign.position.set(-20, 6.3, -18.65);
  group.add(whSign);
  const southSignMat = new THREE.MeshStandardMaterial({
    map: makeSign(['MERCER 09', 'NIGHT SHIFT / KEEP OUT'], { accent: '#ffb15c', bg: '#0a1115', w: 900, h: 210, big: 112 }),
    emissive: 0xff9c55, emissiveIntensity: .22, roughness: .65
  });
  const southSign = new THREE.Mesh(new THREE.PlaneGeometry(13, 3), southSignMat);
  southSign.position.set(-20, 6.2, 2.31);
  group.add(southSign);
  const southSignGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xff9c55, transparent: true, opacity: .13, blending: THREE.AdditiveBlending, depthWrite: false }));
  southSignGlow.position.set(-20, 6.1, 2.5);
  southSignGlow.scale.set(14, 5, 1);
  group.add(southSignGlow);

  // interior lights
  for (const x of [-27, -18, -10]) {
    const p = new THREE.PointLight(0xffc07a, 46, 18, 1.8);
    p.position.set(x, 5.6, -8.5);
    group.add(p);
    const fixture = box(x, 7.5, -8.5, .8, .16, .5, M.metalDark);
    const bulb = new THREE.Mesh(new THREE.PlaneGeometry(.7, .25), new THREE.MeshBasicMaterial({ color: 0xffd39b }));
    bulb.rotation.x = Math.PI / 2;
    bulb.position.set(x, 7.4, -8.5);
    group.add(bulb);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffb15c, transparent: true, opacity: .34, blending: THREE.AdditiveBlending, depthWrite: false }));
    glow.position.set(x, 7.3, -8.5);
    glow.scale.set(2.4, 2.4, 1);
    group.add(glow);
  }
  // interior shelves, crates
  for (const [x, z, s] of [[-30, -14, 2.2], [-30, -10, 1.7], [-30, -5, 2.1], [-12, -15, 1.8], [-10, -11, 1.4]]) {
    box(x, s / 2, z, s, s, s * .8, M.rust, { collide: true });
    box(x, s + .25, z, s * .84, .5, s * .7, M.metalDark, { collide: true });
  }
  // mezzanine rail
  box(-28, 4.1, -16.8, 10, .2, .25, M.metalDark);
  box(-28, 5.1, -16.8, 10, .12, .12, M.metalDark);
  for (let x = -32; x <= -24; x += 1.2) box(x, 4.6, -16.8, .06, 1, .06, M.metalDark);
  // hazard strip at door
  box(-6.4, .025, -6, 1.1, .03, 5.6, M.hazard, { shadow: false });

  /* ---------------- container yard (east) ---------------- */
  const containerColors = [0x83372c, 0x1c4d51, 0x8b6728, 0x253c57, 0x653d2d, 0x2b4c43];
  function container(x, z, rot, color, y = 0, label = '') {
    const w = 7.2, h = 2.55, d = 2.55;
    const mat = new THREE.MeshStandardMaterial({
      color, map: containerMap, roughness: .7, metalness: .38, envMapIntensity: .7
    });
    const mesh = new THREE.Mesh(boxGeo, mat);
    mesh.position.set(x, y + h / 2, z);
    mesh.scale.set(w, h, d);
    mesh.rotation.y = rot;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    // door end
    const endMat = new THREE.MeshStandardMaterial({ color: color, map: containerMap, roughness: .72, metalness: .3 });
    const end = new THREE.Mesh(boxGeo, endMat);
    end.position.set(x + Math.cos(rot) * w / 2, y + h / 2, z - Math.sin(rot) * w / 2);
    end.scale.set(.08, h, d);
    end.rotation.y = rot;
    group.add(end);
    // corner posts
    const sx = Math.cos(rot), sz = -Math.sin(rot);
    for (const ox of [-1, 1]) for (const oz of [-1, 1]) {
      const px = x + sx * ox * (w / 2 - .12) + Math.cos(rot + Math.PI / 2) * oz * (d / 2 - .1);
      const pz = z + sz * ox * (w / 2 - .12) - Math.sin(rot + Math.PI / 2) * oz * (d / 2 - .1);
      box(px, y + h / 2, pz, .14, h, .14, M.metalDark, { shadow: false });
    }
    addCollider(x, z, rot % Math.PI === 0 ? w : d, rot % Math.PI === 0 ? d : w, h, y + h, 'container');
    shadowDecal(x, z, rot % Math.PI === 0 ? w + 2 : d + 2, rot % Math.PI === 0 ? d + 2 : w + 2, .62);
    if (label) {
      const text = new THREE.Mesh(new THREE.PlaneGeometry(4.8, .75), new THREE.MeshStandardMaterial({
        map: makeSign([label, 'MERCER FREIGHT / 09'], { accent: '#d8e7e9', bg: '#10171a', w: 640, h: 100, big: 48 }),
        roughness: .75, emissive: 0x111111, emissiveIntensity: .1
      }));
      text.position.set(x, y + h - .62, z + d / 2 + .012);
      text.rotation.y = rot;
      group.add(text);
    }
  }
  container(14, -6, 0, containerColors[0], 0, 'M-774');
  container(22, -6, 0, containerColors[1], 0, 'N-209');
  container(30, -6, 0, containerColors[2], 0, 'K-118');
  container(18, -6, 0, containerColors[3], 2.58, '');
  container(14, 1.4, 0, containerColors[4], 0, 'C-402');
  container(23, 1.4, 0, containerColors[5], 0, '');
  container(12, 12, Math.PI / 2, containerColors[2], 0, 'A-077');
  container(27, 12, 0, containerColors[0], 0, 'R-301');
  container(34, 8, Math.PI / 2, containerColors[1], 0, '');
  // barricades
  for (const [x, z] of [[7, 8], [7, -14], [38, -14], [38, 17]]) {
    box(x, .5, z, 2.2, .1, .25, M.hazard, { shadow: false });
    box(x, .25, z, .12, .5, .12, M.metalDark);
  }

  /* ---------------- pump / tank yard (north-west) ---------------- */
  const tankMat = new THREE.MeshStandardMaterial({ color: 0x5d686b, map: metalMap, roughness: .4, metalness: .75, envMapIntensity: 1.2 });
  function tank(x, z, r, h) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24), tankMat);
    mesh.position.set(x, h / 2, z);
    mesh.castShadow = true; mesh.receiveShadow = true;
    group.add(mesh);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * .92, r, .35, 24), M.metalDark);
    cap.position.set(x, h + .15, z);
    group.add(cap);
    for (const y of [h * .25, h * .55, h * .82]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(r + .04, .055, 5, 30), M.metalDark);
      band.rotation.x = Math.PI / 2;
      band.position.set(x, y, z);
      group.add(band);
    }
    addCollider(x, z, r * 1.7, r * 1.7, h, h, 'tank');
    shadowDecal(x, z, r * 2.8, r * 2.8, .7);
    // vertical ladder
    for (let i = 0; i < 7; i++) box(x + r * .88, .6 + i * .8, z, .12, .08, .45, M.metalDark);
    // warning sign
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.8, .7), new THREE.MeshStandardMaterial({
      map: makeSign(['FLAMMABLE', 'TANK 04 / NO SMOKING'], { accent: '#ffb15c', bg: '#20150b', w: 512, h: 180, big: 50 }),
      roughness: .6, emissive: 0x211207, emissiveIntensity: .25
    }));
    sign.position.set(x, h * .45, z + r + .03);
    group.add(sign);
  }
  tank(-27, 27, 3.2, 7.2);
  tank(-16.5, 30, 2.6, 6.2);
  // pipes between tanks
  for (const [y, r] of [[1.2, .18], [2.2, .12], [3.1, .09]]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 9.5, 8), M.rust);
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(-21.7, y, 28.3);
    group.add(pipe);
  }
  for (const z of [25.5, 28.5, 31.5]) {
    box(-21.7, .6, z, .25, 1.2, .25, M.metalDark);
  }
  // pump skid
  box(-21, .8, 21.8, 5.5, 1.6, 2.5, M.metal, { collide: true });
  for (const x of [-23, -20.5, -18]) {
    const pump = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, 1.5, 14), M.rust);
    pump.rotation.z = Math.PI / 2;
    pump.position.set(x, 1.8, 21.8);
    group.add(pump);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(.35, .08, 5, 14), M.metalDark);
    wheel.position.set(x + .8, 1.8, 21.8);
    group.add(wheel);
  }
  box(-21, .06, 25.5, 10, .1, 10, M.concreteDark, { shadow: false });
  // pipework wall
  for (let i = 0; i < 5; i++) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(.11 + i * .02, .11 + i * .02, 11, 8), i % 2 ? M.rust : M.metalDark);
    p.rotation.z = Math.PI / 2;
    p.position.set(-20, .4 + i * .3, 34);
    group.add(p);
  }

  /* ---------------- control building (north-east) ---------------- */
  box(18, 5, -27, 24, 10, 11, M.concreteDark, { collide: true });
  box(18, 10.1, -27, 24.3, .3, 11.3, M.metalDark);
  // windows
  const winTex = makeWindows();
  const windowMat = new THREE.MeshStandardMaterial({ map: winTex, emissive: 0x9bc1cc, emissiveMap: winTex, emissiveIntensity: .45, roughness: .25, metalness: .3 });
  for (const x of [11, 18, 25]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.4), windowMat);
    w.position.set(x, 6.8, -21.44);
    group.add(w);
  }
  const controlSign = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.9), new THREE.MeshStandardMaterial({
    map: makeSign(['MERCER CONTROL', 'SECTOR 09 / AUTHORIZED ONLY'], { accent: '#62f3ff', bg: '#081116', w: 900, h: 150, big: 72 }),
    emissive: 0x0b1a1e, emissiveIntensity: .4, roughness: .65
  }));
  controlSign.position.set(18, 9.2, -21.4);
  group.add(controlSign);
  // rooftop antenna
  box(26, 12.2, -28, .15, 4.5, .15, M.metalDark);
  const antennaLight = new THREE.Mesh(new THREE.SphereGeometry(.16, 6, 5), new THREE.MeshBasicMaterial({ color: 0xff4f5e, transparent: true, opacity: .9 }));
  antennaLight.position.set(26, 14.5, -28);
  group.add(antennaLight);
  flickers.push({ mesh: antennaLight, base: 1, speed: .8, phase: Math.random() * 6 });

  /* ---------------- central yard props ---------------- */
  // stack of crates
  for (const [x, z, s] of [[1, 7, 1.6], [3, 7, 1.2], [2, 5.5, 1], [-3, 15, 1.8], [6, 18, 1.5], [4, 20, 1.1]]) {
    box(x, s / 2, z, s, s, s, M.rust, { collide: true });
    box(x, s / 2 + s / 2 - .1, z, s * 1.02, .1, s * 1.02, M.metalDark);
    shadowDecal(x, z, s * 2.2, s * 2.2, .5);
  }
  // barrels
  const barrelMat = new THREE.MeshStandardMaterial({ color: 0x34433f, roughness: .58, metalness: .4 });
  for (let i = 0; i < 9; i++) {
    const x = -2 + Math.random() * 13, z = 22 + Math.random() * 7;
    const b = new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, .9, 12), i % 4 === 0 ? M.metalDark : barrelMat);
    b.position.set(x, .45, z);
    b.castShadow = true;
    group.add(b);
    addCollider(x, z, .7, .7, .9, .9, 'barrel');
  }
  // supply cluster near the south approach
  for (const [x, z, s] of [[-5, 24, 1.5], [-6.4, 23.4, 1.0], [-4.2, 22.8, .8]]) {
    box(x, s / 2, z, s, s, s, M.rust, { collide: true });
    box(x, s + .03, z, s * 1.02, .08, s * 1.02, M.metalDark);
    shadowDecal(x, z, s * 2.2, s * 2.2, .5);
  }
  // forklift silhouette
  box(9, .5, 12, 2.2, 1, 1.2, M.rust, { collide: true });
  box(9, 1.6, 11.6, 1.1, 1.2, 1, M.metalDark);
  box(9.8, 1.9, 12, .1, 2.6, .1, M.metalDark);
  // cable spools
  for (const [x, z] of [[39, 24], [39, -1]]) {
    const spool = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 1.4, 16), M.metalDark);
    spool.rotation.z = Math.PI / 2;
    spool.position.set(x, 1.1, z);
    spool.castShadow = true;
    group.add(spool);
    addCollider(x, z, 2.2, 2.2, 2.2, 2.2, 'spool');
  }
  // floor hazard markings
  box(0, .022, 4, 14, .03, .28, M.hazard, { shadow: false });
  box(0, .022, 20, 14, .03, .28, M.hazard, { shadow: false });
  // drains / steam vents
  const vents = [[-4, 9], [18, 18], [-11, 31], [32, -15], [7, -2], [5, 24]];
  for (const [x, z] of vents) {
    const grate = new THREE.Mesh(new THREE.PlaneGeometry(1.4, .8), new THREE.MeshStandardMaterial({ color: 0x161c1e, roughness: .5, metalness: .7 }));
    grate.rotation.x = -Math.PI / 2;
    grate.position.set(x, .025, z);
    group.add(grate);
    for (let i = 0; i < 4; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, color: 0xa8b9bd, transparent: true, opacity: .15, depthWrite: false }));
      s.position.set(x + (Math.random() - .5) * .8, .2 + Math.random() * .8, z + (Math.random() - .5) * .5);
      s.scale.set(2, 2, 1);
      group.add(s);
      steam.push({ sprite: s, x, z, phase: Math.random() * 5, speed: .2 + Math.random() * .2 });
    }
  }

  /* ---------------- lamps ---------------- */
  function lamp(x, z, color, intensity, height = 8, radius = 19) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.12, .18, height, 8), M.metalDark);
    pole.position.set(x, height / 2, z);
    pole.castShadow = true;
    group.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.7, .12, .12), M.metalDark);
    arm.position.set(x + .8, height - .15, z);
    group.add(arm);
    const head = new THREE.Mesh(new THREE.BoxGeometry(.9, .2, .42), M.metalDark);
    head.position.set(x + 1.55, height - .25, z);
    group.add(head);
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(.75, .28), new THREE.MeshBasicMaterial({ color }));
    panel.rotation.x = Math.PI / 2;
    panel.position.set(x + 1.55, height - .36, z);
    group.add(panel);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false }));
    glow.position.set(x + 1.55, height - .35, z);
    glow.scale.set(5.2, 5.2, 1);
    group.add(glow);
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(4.3, height - .3, 18, 1, true),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .022, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    cone.position.set(x + 1.55, (height - .3) / 2, z);
    group.add(cone);
    const light = new THREE.PointLight(color, intensity, radius, 1.8);
    light.position.set(x + 1.55, height - .8, z);
    group.add(light);
    lamps.push({ position: new THREE.Vector3(x + 1.55, height - .8, z), radius });
    addCollider(x, z, .35, .35, height, height, 'lamp');
    return light;
  }
  lamp(-7, 6, 0xffb15c, 130, 8.5, 25);
  lamp(8, 31, 0xffb15c, 115, 8, 23);
  lamp(39, 3, 0x7cddff, 105, 9, 24);
  lamp(-21, 15, 0xff9c5c, 95, 7.5, 21);
  lamp(5, -15, 0x8ac9ff, 80, 7, 20);
  lamp(37, -19, 0xffb15c, 80, 8, 19);
  lamp(-9, 37.5, 0xffc078, 78, 8, 18);

  // cool strip lights on containers
  for (const [x, y, z, color] of [[14, 2.2, 2.72, 0x62f3ff], [22, 1.1, 2.72, 0xffb15c], [30, 1.1, 2.72, 0x62f3ff]]) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(2.6, .08), new THREE.MeshBasicMaterial({ color }));
    strip.position.set(x, y, z);
    group.add(strip);
    const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false }));
    g.position.set(x, y, z + .1);
    g.scale.set(3, 1, 1);
    group.add(g);
  }

  /* ---------------- south extraction gate ---------------- */
  box(-4.5, 3.2, 42, .7, 6.4, .8, M.concreteDark, { collide: true });
  box(4.5, 3.2, 42, .7, 6.4, .8, M.concreteDark, { collide: true });
  box(0, 6.4, 42, 9.7, .6, .8, M.metalDark);
  const gateSign = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 1.5), new THREE.MeshStandardMaterial({
    map: makeSign(['SOUTH GATE', 'EXTRACTION / SECTOR 09'], { accent: '#ffb15c', bg: '#0b1216', w: 800, h: 160, big: 80 }),
    emissive: 0x1d1308, emissiveIntensity: .35, roughness: .6
  }));
  gateSign.position.set(0, 5.25, 41.55);
  gateSign.rotation.y = Math.PI;
  group.add(gateSign);
  const gateStripMat = new THREE.MeshBasicMaterial({ color: 0xff4f5e });
  const gateStrip = new THREE.Mesh(new THREE.PlaneGeometry(8.4, .1), gateStripMat);
  gateStrip.position.set(0, 6.0, 41.56);
  group.add(gateStrip);

  // extraction ring
  const extraction = new THREE.Group();
  extraction.position.set(0, 0, 39.2);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xff4f5e, transparent: true, opacity: .6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.05, 2.35, 64), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = .03;
  extraction.add(ring);
  const ring2 = new THREE.Mesh(new THREE.RingGeometry(.55, .7, 40), ringMat.clone());
  ring2.rotation.x = -Math.PI / 2;
  ring2.position.y = .035;
  extraction.add(ring2);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xff4f5e, transparent: true, opacity: .045, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.2, 6, 32, 1, true), beamMat);
  beam.position.y = 3;
  extraction.add(beam);
  const extractionLight = new THREE.PointLight(0xff4f5e, 18, 12, 1.8);
  extractionLight.position.y = 2;
  extraction.add(extractionLight);
  group.add(extraction);

  /* ---------------- overhead cables ---------------- */
  const cableMat = new THREE.MeshBasicMaterial({ color: 0x11171a });
  const cablePairs = [
    [new THREE.Vector3(-6, 8.6, -3), new THREE.Vector3(7, 9.2, -14)],
    [new THREE.Vector3(7, 9.2, -14), new THREE.Vector3(27, 10.5, -21)],
    [new THREE.Vector3(-34, 7.5, -16), new THREE.Vector3(-38, 10, 16)],
    [new THREE.Vector3(22, 8, -6), new THREE.Vector3(40, 8.6, 3)],
    [new THREE.Vector3(-7, 8.5, 6), new THREE.Vector3(-21, 7, 19)],
  ];
  for (const [a, b] of cablePairs) {
    const mid = a.clone().add(b).multiplyScalar(.5);
    mid.y -= 1.3;
    const curve = new THREE.CatmullRomCurve3([a, mid, b]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, .025, 4, false), cableMat);
    group.add(tube);
  }

  /* ---------------- rain ---------------- */
  const rainCount = window.innerWidth < 700 ? 520 : 1050;
  const rainGeo = new THREE.BufferGeometry();
  const rainPositions = new Float32Array(rainCount * 6);
  const rainData = [];
  for (let i = 0; i < rainCount; i++) {
    const x = (Math.random() - .5) * 55;
    const z = (Math.random() - .5) * 55;
    const y = Math.random() * 26;
    const len = .45 + Math.random() * .7;
    rainData.push({ x, z, y, len, speed: 18 + Math.random() * 15 });
    rainPositions.set([x, y, z, x - .02, y - len, z + .03], i * 6);
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.LineBasicMaterial({ color: 0x9cb6c8, transparent: true, opacity: .24, blending: THREE.AdditiveBlending, depthWrite: false });
  const rain = new THREE.LineSegments(rainGeo, rainMat);
  rain.frustumCulled = false;
  scene.add(rain);

  /* ---------------- ambient motes ---------------- */
  const moteGeo = new THREE.BufferGeometry();
  const motePos = [];
  for (let i = 0; i < 180; i++) motePos.push((Math.random() - .5) * 70, Math.random() * 10, (Math.random() - .5) * 70);
  moteGeo.setAttribute('position', new THREE.Float32BufferAttribute(motePos, 3));
  const motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({ color: 0x92a7ad, size: .035, transparent: true, opacity: .3, depthWrite: false }));
  scene.add(motes);

  /* ---------------- objective relay models ---------------- */
  const objectives = [];
  function relay(position, label, code, accent) {
    const g = new THREE.Group();
    g.position.copy(position);
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.25, .22, 1.05), M.metalDark);
    base.position.y = .11;
    g.add(base);
    const cabinet = new THREE.Mesh(new THREE.BoxGeometry(.82, 1.28, .52), new THREE.MeshStandardMaterial({ color: 0x1b252a, map: metalMap, roughness: .46, metalness: .7 }));
    cabinet.position.y = .85;
    cabinet.castShadow = true;
    g.add(cabinet);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(.58, .38), new THREE.MeshBasicMaterial({ color: accent }));
    face.position.set(0, 1.1, .266);
    g.add(face);
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(.7, .1), M.hazard);
    stripe.position.set(0, .43, .266);
    g.add(stripe);
    for (const x of [-.27, .27]) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .05, 6), M.metal);
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(x, .72, .28);
      g.add(bolt);
    }
    const conduit = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 2.1, 8), M.metalDark);
    conduit.position.set(.42, 1.4, 0);
    g.add(conduit);
    const lamp = new THREE.PointLight(accent, 5, 6, 1.8);
    lamp.position.set(0, 1.4, .7);
    g.add(lamp);
    const ringMat2 = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const r = new THREE.Mesh(new THREE.RingGeometry(.75, .9, 32), ringMat2);
    r.rotation.x = -Math.PI / 2;
    r.position.y = .025;
    g.add(r);
    // floating tag
    const tagCanvas = document.createElement('canvas');
    tagCanvas.width = 512; tagCanvas.height = 128;
    const ctx = tagCanvas.getContext('2d');
    ctx.fillStyle = 'rgba(4,12,16,.8)';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = accent; ctx.lineWidth = 3; ctx.strokeRect(4, 4, 504, 120);
    ctx.fillStyle = '#e8f8fa'; ctx.font = '900 54px Arial Narrow, Impact, sans-serif';
    ctx.fillText(label, 26, 62);
    ctx.fillStyle = accent; ctx.font = '500 22px monospace';
    ctx.fillText(code, 28, 101);
    const tagTex = new THREE.CanvasTexture(tagCanvas);
    tagTex.colorSpace = THREE.SRGBColorSpace;
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tagTex, transparent: true, opacity: .92, depthWrite: false }));
    tag.position.set(0, 2.25, 0);
    tag.scale.set(2.9, .72, 1);
    g.add(tag);
    group.add(g);
    addCollider(position.x, position.z, 1.3, 1.1, 1.6, 1.6, 'relay');
    const obj = {
      group: g, position: position.clone(), label, code, accent,
      screen: face, light: lamp, ring: r, tag, disabled: false,
      baseScreenColor: new THREE.Color(accent),
      baseRingColor: new THREE.Color(accent),
      baseLightIntensity: 5,
    };
    objectives.push(obj);
    return obj;
  }
  relay(new THREE.Vector3(-23, 0, -11.5), 'RELAY A', 'WEST BAY / GRID 01', '#62f3ff');
  relay(new THREE.Vector3(28.5, 0, 16.2), 'RELAY B', 'CONTAINER YARD / GRID 02', '#ffb15c');
  relay(new THREE.Vector3(-21.5, 0, 18.4), 'RELAY C', 'PUMP YARD / GRID 03', '#a5ff8a');

  /* ---------------- lighting ---------------- */
  const hemi = new THREE.HemisphereLight(0x89a9d6, 0x0a0d10, .95);
  scene.add(hemi);

  const moon = new THREE.DirectionalLight(0xa8c8ff, 1.15);
  moon.position.set(-28, 38, 24);
  moon.castShadow = true;
  const shadowSize = window.innerWidth < 700 ? 1024 : 2048;
  moon.shadow.mapSize.set(shadowSize, shadowSize);
  moon.shadow.camera.left = -48;
  moon.shadow.camera.right = 48;
  moon.shadow.camera.top = 48;
  moon.shadow.camera.bottom = -48;
  moon.shadow.camera.near = 1;
  moon.shadow.camera.far = 120;
  moon.shadow.bias = -.0006;
  moon.shadow.normalBias = .035;
  scene.add(moon);
  scene.add(moon.target);

  // cool fill from the east
  const fill = new THREE.DirectionalLight(0x5d8dbd, .4);
  fill.position.set(30, 16, -18);
  scene.add(fill);

  /* ---------------- environment reflections ---------------- */
  const envCanvas = document.createElement('canvas');
  envCanvas.width = 1024; envCanvas.height = 512;
  const ectx = envCanvas.getContext('2d');
  const grad = ectx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#03070e');
  grad.addColorStop(.38, '#0c1929');
  grad.addColorStop(.55, '#2b3442');
  grad.addColorStop(.63, '#101820');
  grad.addColorStop(1, '#020507');
  ectx.fillStyle = grad; ectx.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 30; i++) {
    const x = Math.random() * 1024, y = 250 + Math.random() * 60, r = 8 + Math.random() * 38;
    const g = ectx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, Math.random() > .5 ? 'rgba(255,171,88,.75)' : 'rgba(80,190,220,.55)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ectx.fillStyle = g; ectx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const envTex = new THREE.CanvasTexture(envCanvas);
  envTex.mapping = THREE.EquirectangularReflectionMapping;
  envTex.colorSpace = THREE.SRGBColorSpace;
  scene.environment = envTex;

  /* ---------------- dynamic updates ---------------- */
  let elapsed = 0;
  const tmp = new THREE.Vector3();

  function update(dt, t, playerPos) {
    elapsed = t;
    // rain
    const pos = rain.geometry.attributes.position;
    for (let i = 0; i < rainData.length; i++) {
      const d = rainData[i];
      d.y -= d.speed * dt;
      if (d.y < -.2) {
        d.y = 22 + Math.random() * 6;
        d.x = (Math.random() - .5) * 55;
        d.z = (Math.random() - .5) * 55;
      }
      const o = i * 6;
      pos.array[o] = d.x; pos.array[o + 1] = d.y; pos.array[o + 2] = d.z;
      pos.array[o + 3] = d.x - .015; pos.array[o + 4] = d.y - d.len; pos.array[o + 5] = d.z + .03;
    }
    pos.needsUpdate = true;
    if (playerPos) rain.position.set(playerPos.x, 0, playerPos.z);
    motes.rotation.y = t * .005;

    // steam
    for (const s of steam) {
      s.phase += dt * s.speed;
      const life = s.phase % 1;
      s.sprite.position.y = .15 + life * 3.2;
      s.sprite.position.x = s.x + Math.sin(t * .5 + s.phase * 4) * .5;
      s.sprite.position.z = s.z + Math.cos(t * .4 + s.phase * 3) * .4;
      s.sprite.material.opacity = .13 * (1 - life) * Math.min(1, life * 5);
      const sc = 1.2 + life * 2.4;
      s.sprite.scale.set(sc, sc, 1);
    }

    // objective pulse
    for (const o of objectives) {
      if (o.disabled) continue;
      const p = .5 + .5 * Math.sin(t * 2.3 + o.position.x);
      o.ring.scale.setScalar(.92 + p * .16);
      o.ring.material.opacity = .25 + p * .35;
      o.light.intensity = 3 + p * 4;
    }

    // extraction ring
    ring.rotation.z = t * .35;
    ring2.rotation.z = -t * .8;
    const p = .5 + .5 * Math.sin(t * 2);
    ring.material.opacity = .38 + p * .3;
    beam.material.opacity = .025 + p * .025;
    extractionLight.intensity = 12 + p * 8;

    // antenna blinks
    for (const f of flickers) {
      const v = .55 + .45 * Math.sin(t * f.speed * 4 + f.phase);
      f.mesh.material.opacity = v;
    }

    // lamp glow breathing
    for (let i = 0; i < glows.length; i++) glows[i].material.opacity = glows[i].userData.base * (.9 + .1 * Math.sin(t * 1.7 + i));
  }

  function setExtractionUnlocked(on) {
    const color = on ? 0xa5ff8a : 0xff4f5e;
    ringMat.color.setHex(color);
    ring2.material.color.setHex(color);
    beamMat.color.setHex(color);
    extractionLight.color.setHex(color);
    gateStripMat.color.setHex(color);
    gateStrip.material.needsUpdate = true;
  }

  function disableRelay(obj) {
    obj.disabled = true;
    obj.screen.material.color.setHex(0x2a3336);
    obj.ring.material.color.setHex(0x4d5a5e);
    obj.ring.material.opacity = .08;
    obj.light.intensity = 0;
    obj.tag.material.opacity = .18;
  }

  function resetRelays() {
    for (const o of objectives) {
      o.disabled = false;
      o.screen.material.color.copy(o.baseScreenColor);
      o.ring.material.color.copy(o.baseRingColor);
      o.ring.material.opacity = .5;
      o.light.intensity = o.baseLightIntensity;
      o.tag.material.opacity = .92;
    }
  }

  return {
    group, colliders, occluders, lamps, objectives, extraction, extractionPosition: new THREE.Vector3(0, 0, 39.2),
    update, setExtractionUnlocked, disableRelay, resetRelays,
    materials: M, textures: { glowTex, shadowTex, smokeTex, streakTex }
  };
}
