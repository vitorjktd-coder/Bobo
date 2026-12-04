import * as THREE from 'three';
import { createPlayer, createGuard } from './character.js';

const SPAWN = new THREE.Vector3(0, 0, 32);
const UP = new THREE.Vector3(0, 1, 0);
const TWO_PI = Math.PI * 2;

function shortestAngle(from, to) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

function dampAngle(current, target, lambda, dt) {
  return current + shortestAngle(current, target) * (1 - Math.exp(-lambda * dt));
}

function angleTo(from, to) {
  return Math.atan2(-(to.x - from.x), -(to.z - from.z));
}

function fanGeometry(segments = 30, halfAngle = THREE.MathUtils.degToRad(50)) {
  const positions = [0, 0, 0];
  const indices = [];
  for (let i = 0; i <= segments; i++) {
    const a = -halfAngle + (i / segments) * halfAngle * 2;
    positions.push(Math.sin(a), 0, -Math.cos(a));
  }
  for (let i = 1; i <= segments; i++) indices.push(0, i, i + 1);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  return geo;
}

const GUARD_DEFS = [
  { name: 'YARD-01', path: [[9, 7], [38, 7], [38, -12], [9, -12]] },
  { name: 'PATROL-02', path: [[-2, 5], [-2, -13], [7, -13], [7, 10]] },
  { name: 'WEST-03', path: [[-12, -6], [-28, -6], [-28, -14], [-12, -14]] },
  { name: 'PUMP-04', path: [[-7, 22], [-12, 18], [-22, 16.5], [-32, 20], [-32, 32], [-13, 34], [-8, 30]] },
  { name: 'EAST-05', path: [[12, 28], [20, 20], [10, 18], [12, 28]] },
];

export class Game {
  constructor({ scene, camera, renderer, world, audio, events = {} }) {
    this.scene = scene;
    this.camera = camera;
    this.renderer = renderer;
    this.world = world;
    this.audio = audio;
    this.events = events;

    this.started = false;
    this.paused = false;
    this.ended = false;
    this.won = false;
    this.time = 0;
    this.missionTime = 0;
    this.previewTime = 0;

    this.player = createPlayer();
    this.player.root.position.copy(SPAWN);
    this.player.root.rotation.y = Math.PI + .18;
    this.scene.add(this.player.root);

    this.cameraYaw = 0;
    this.cameraPitch = .08;
    this.cameraDistance = 3.88;
    this.cameraFov = 56;
    this.camTarget = new THREE.Vector3();
    this.camDesired = new THREE.Vector3();
    this.camSmoothed = new THREE.Vector3(SPAWN.x + 4.2, 2.8, SPAWN.z + 5.2);
    this.camera.position.copy(this.camSmoothed);

    this.input = { x: 0, y: 0, sprint: false, interact: false };
    this.velocity = new THREE.Vector2();
    this.crouch = false;
    this.sprint = false;
    this.exposure = 0;
    this.shadow = false;
    this.relaysDone = 0;
    this.extractionUnlocked = false;
    this.takedowns = 0;
    this.alertCount = 0;
    this.interaction = null;
    this.holdProgress = 0;
    this.interactTarget = null;
    this.takedownTarget = null;
    this.toast = null;
    this.toastTimer = 0;
    this.stepTimer = 0;
    this.footPhase = 0;
    this.raycaster = new THREE.Raycaster();
    this.tmpV = new THREE.Vector3();
    this.tmpV2 = new THREE.Vector3();
    this.rayHit = new THREE.Vector3();
    this.moving = false;

    this.setupGuards();
    this.resetWorldState();

    this.onResize();
  }

  setupGuards() {
    this.guards = [];
    const coneGeo = fanGeometry(30, THREE.MathUtils.degToRad(50));
    for (const def of GUARD_DEFS) {
      const guard = createGuard();
      const path = def.path.map(([x, z]) => new THREE.Vector3(x, 0, z));
      guard.root.position.copy(path[0]);
      guard.root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      this.scene.add(guard.root);
      const coneMat = new THREE.MeshBasicMaterial({
        color: 0xffb15c, transparent: true, opacity: .045, depthWrite: false,
        blending: THREE.AdditiveBlending, side: THREE.DoubleSide
      });
      const cone = new THREE.Mesh(coneGeo, coneMat);
      cone.position.set(path[0].x, .045, path[0].z);
      cone.rotation.y = angleTo(path[0], path[1]);
      this.scene.add(cone);
      const marker = new THREE.Mesh(
        new THREE.OctahedronGeometry(.1, 0),
        new THREE.MeshBasicMaterial({ color: 0xffb15c, transparent: true, opacity: .9 })
      );
      marker.position.y = 2.22;
      marker.visible = false;
      guard.root.add(marker);

      const g = {
        ...guard, name: def.name, path, waypoint: 1, wait: 0, scan: 0,
        facing: angleTo(path[0], path[1]), speed: 0, awareness: 0, seeing: false,
        mode: 'patrol', lastSeen: new THREE.Vector3(), down: false, downTime: 0,
        cone, coneMat, marker, spawn: path[0].clone(), spawnFacing: angleTo(path[0], path[1]),
        visionDistance: 14,
      };
      g.root.rotation.y = g.facing;
      this.guards.push(g);
    }
  }

  resetWorldState() {
    this.relaysDone = 0;
    this.extractionUnlocked = false;
    if (this.world.resetRelays) this.world.resetRelays();
    if (this.world.setExtractionUnlocked) this.world.setExtractionUnlocked(false);
  }

  onResize() {
    const aspect = window.innerWidth / window.innerHeight;
    this.portrait = aspect < .82;
    this.cameraDistance = this.portrait ? 4.75 : 3.88;
    this.baseFov = this.portrait ? 62 : 56;
    this.camera.fov = this.baseFov;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  start() {
    if (this.started) return;
    this.started = true;
    this.paused = false;
    this.ended = false;
    this.won = false;
    this.missionTime = 0;
    this.exposure = 0;
    this.takedowns = 0;
    this.alertCount = 0;
    this.crouch = false;
    this.sprint = false;
    this.velocity.set(0, 0);
    this.player.root.position.copy(SPAWN);
    this.player.root.rotation.y = 0;
    this.player.model.rotation.x = 0;
    this.cameraYaw = 0;
    this.cameraPitch = .07;
    this.camSmoothed.set(SPAWN.x + .5, 2.6, SPAWN.z + 4.6);
    this.resetMission();
    this.showToast('INFILTRATION', 'DISABLE THREE RELAYS — THEN EXTRACT', 3.4);
    this.events.onStart?.();
  }

  resetMission() {
    this.resetWorldState();
    this.player.root.position.copy(SPAWN);
    this.player.root.rotation.y = 0;
    this.player.model.rotation.x = 0;
    this.player.model.position.y = 0;
    this.player.shadow.visible = true;
    this.velocity.set(0, 0);
    this.holdProgress = 0;
    this.interactTarget = null;
    this.takedownTarget = null;
    this.interaction = null;
    this.exposure = 0;
    this.shadow = false;
    this.stepTimer = 0;
    for (const g of this.guards) {
      g.down = false;
      g.downTime = 0;
      g.awareness = 0;
      g.mode = 'patrol';
      g.waypoint = 1;
      g.wait = 0;
      g.speed = 0;
      g.seeing = false;
      g.root.position.copy(g.spawn);
      g.root.rotation.x = 0;
      g.model.rotation.x = 0;
      g.model.position.y = 0;
      g.facing = g.spawnFacing;
      g.root.rotation.y = g.facing;
      g.cone.visible = true;
      g.marker.visible = false;
      g.shadow.visible = true;
    }
    this.cameraYaw = 0;
    this.cameraPitch = .07;
  }

  restart() {
    this.ended = false;
    this.won = false;
    this.paused = false;
    this.started = true;
    this.missionTime = 0;
    this.takedowns = 0;
    this.alertCount = 0;
    this.crouch = false;
    this.resetMission();
    this.showToast('OPERATION RESET', 'THE FOUNDRY IS STILL DARK', 2.6);
    this.events.onRestart?.();
  }

  showToast(title, sub, time = 2.5) {
    this.toast = { title, sub };
    this.toastTimer = time;
  }

  setMove(x, y) {
    this.input.x = x;
    this.input.y = y;
  }

  setSprint(on) {
    this.input.sprint = on;
  }

  setInteract(on) {
    this.input.interact = on;
  }

  toggleCrouch() {
    if (!this.started || this.ended) return;
    this.crouch = !this.crouch;
    this.audio?.click();
    if (this.crouch) this.showToast('LOW PROFILE', 'MOVEMENT SILENT — VISION REDUCED', 1.8);
  }

  addLook(dx, dy) {
    if (!this.started || this.paused || this.ended) return;
    this.cameraYaw -= dx * .0044;
    this.cameraPitch += dy * .0032;
    this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch, -.05, .68);
  }

  tryTakedown() {
    if (!this.started || this.paused || this.ended) return;
    if (!this.takedownTarget) return;
    const g = this.takedownTarget;
    g.down = true;
    g.downTime = 0;
    g.awareness = 0;
    g.seeing = false;
    g.cone.visible = false;
    g.marker.visible = false;
    g.shadow.visible = false;
    this.takedowns++;
    this.player.playTakedown();
    this.audio?.takedown();
    this.showToast('SILENT TAKEDOWN', `${g.name} NEUTRALIZED`, 2.2);
    this.takedownTarget = null;
    this.events.onTakedown?.(g);
  }

  /* ---------------------------------------------------------------- */
  /*  update                                                          */
  /* ---------------------------------------------------------------- */

  update(dt) {
    dt = Math.min(dt, .05);
    this.time += dt;
    if (this.paused) {
      this.world.update(dt, this.time, this.player.root.position);
      return;
    }

    if (!this.started) {
      this.updatePreview(dt);
      return;
    }

    if (this.ended) {
      this.world.update(dt, this.time, this.player.root.position);
      this.updateCamera(dt);
      this.toastTimer = Math.max(0, this.toastTimer - dt);
      return;
    }

    this.missionTime += dt;
    this.toastTimer = Math.max(0, this.toastTimer - dt);
    if (this.toastTimer <= 0) this.toast = null;

    this.updatePlayer(dt);
    this.updateShadow();
    this.updateGuards(dt);
    this.updateInteraction(dt);
    this.checkExtraction();
    this.updateCamera(dt);
    this.world.update(dt, this.time, this.player.root.position);

    // exposure smoothing
    let maxAware = 0;
    for (const g of this.guards) if (!g.down) maxAware = Math.max(maxAware, g.awareness);
    this.exposure = THREE.MathUtils.damp(this.exposure, maxAware, 12, dt);
    if (this.exposure > .55 && this.audio) this.audio.beep(this.exposure);
    if (this.exposure > .48 && !this.alerted) {
      this.alerted = true;
      this.alertCount++;
      this.audio?.alert();
    }
    if (this.exposure < .25) this.alerted = false;
    if (maxAware >= .999) this.fail();
  }

  updatePreview(dt) {
    this.previewTime += dt;
    const t = this.previewTime;
    this.player.update(dt, { speed: 0, crouch: false, sprint: false }, t);
    this.player.root.rotation.y = Math.PI + .25;
    for (const g of this.guards) {
      if (g.down) continue;
      g.root.rotation.y = g.facing + Math.sin(t * .25 + g.spawn.x) * .15;
      g.update(dt, { speed: 0 }, t);
    }
    this.world.update(dt, t, this.player.root.position);

    const p = this.player.root.position;
    const orbit = Math.sin(t * .075) * .28;
    const side = this.portrait ? 2.8 : 4.55;
    const back = this.portrait ? 5.15 : 5.35;
    this.camDesired.set(p.x + side + orbit, 2.75, p.z + back);
    this.camSmoothed.lerp(this.camDesired, 1 - Math.exp(-3 * dt));
    this.camera.position.copy(this.camSmoothed);
    this.camera.lookAt(p.x - (this.portrait ? .35 : 1.18), 1.16, p.z - .8);
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();
  }

  updatePlayer(dt) {
    let ix = this.input.x, iy = this.input.y;
    const mag = Math.hypot(ix, iy);
    if (mag > 1) { ix /= mag; iy /= mag; }
    const movingInput = Math.hypot(ix, iy) > .06;

    this.sprint = this.input.sprint && !this.crouch && movingInput;
    const targetSpeed = this.crouch ? 1.12 : this.sprint ? 4.55 : 2.25;

    const fx = -Math.sin(this.cameraYaw), fz = -Math.cos(this.cameraYaw);
    const rx = Math.cos(this.cameraYaw), rz = -Math.sin(this.cameraYaw);
    let dx = rx * ix + fx * iy;
    let dz = rz * ix + fz * iy;
    const dlen = Math.hypot(dx, dz);
    if (dlen > .001) { dx /= dlen; dz /= dlen; }

    const tvx = movingInput ? dx * targetSpeed : 0;
    const tvz = movingInput ? dz * targetSpeed : 0;
    const accel = movingInput ? 12 : 16;
    this.velocity.x = THREE.MathUtils.damp(this.velocity.x, tvx, accel, dt);
    this.velocity.y = THREE.MathUtils.damp(this.velocity.y, tvz, accel, dt);

    const speed = Math.hypot(this.velocity.x, this.velocity.y);
    this.moving = speed > .08;

    if (this.moving) {
      const stepX = this.velocity.x * dt;
      const stepZ = this.velocity.y * dt;
      this.moveWithCollision(stepX, stepZ);
      const targetFacing = Math.atan2(-this.velocity.x, -this.velocity.y);
      this.player.root.rotation.y = dampAngle(this.player.root.rotation.y, targetFacing, 14, dt);
      this.stepTimer -= dt * (this.crouch ? .75 : this.sprint ? 1.55 : 1);
      if (this.stepTimer <= 0) {
        this.stepTimer = this.crouch ? .58 : this.sprint ? .31 : .44;
        this.audio?.step(this.sprint);
      }
    } else {
      this.stepTimer = Math.min(this.stepTimer, .1);
    }

    this.player.update(dt, {
      speed, crouch: this.crouch, sprint: this.sprint
    }, this.time);

    // footstep noise attracts nearby guards when sprinting
    if (this.sprint && speed > 2.8) {
      for (const g of this.guards) {
        if (g.down) continue;
        const d = g.root.position.distanceTo(this.player.root.position);
        if (d < 8.5) {
          g.awareness = Math.min(.95, g.awareness + dt * .065);
          if (g.awareness > .08) {
            g.lastSeen.copy(this.player.root.position);
            g.mode = 'alert';
          }
        }
      }
    }

    this.updateTakedownTarget();
  }

  moveWithCollision(dx, dz) {
    const p = this.player.root.position;
    const radius = .34;
    const tryX = p.x + dx;
    if (!this.collides(tryX, p.z, radius)) p.x = tryX;
    const tryZ = p.z + dz;
    if (!this.collides(p.x, tryZ, radius)) p.z = tryZ;
    p.x = THREE.MathUtils.clamp(p.x, -41.4, 41.4);
    p.z = THREE.MathUtils.clamp(p.z, -41.4, 41.4);
  }

  collides(x, z, r) {
    for (const c of this.world.colliders) {
      if (x > c.x - c.hw - r && x < c.x + c.hw + r && z > c.z - c.hd - r && z < c.z + c.hd + r) return true;
    }
    return false;
  }

  updateShadow() {
    const p = this.player.root.position;
    let shadow = false;
    // covered areas
    if (p.x > -34.2 && p.x < -6 && p.z > -19 && p.z < 2) shadow = true;
    if (!shadow) {
      let nearest = 999;
      for (const l of this.world.lamps) {
        const d = Math.hypot(l.position.x - p.x, l.position.z - p.z);
        nearest = Math.min(nearest, d);
      }
      shadow = nearest > 12.5;
    }
    this.shadow = shadow;
  }

  canSee(g) {
    const p = this.player.root.position;
    const dx = p.x - g.root.position.x;
    const dz = p.z - g.root.position.z;
    const dist = Math.hypot(dx, dz);
    const viewDist = this.crouch ? 10.5 : this.sprint ? 16.5 : 14;
    if (dist > viewDist) return false;
    const nx = dx / (dist || 1), nz = dz / (dist || 1);
    const fx = -Math.sin(g.facing), fz = -Math.cos(g.facing);
    const dot = nx * fx + nz * fz;
    if (dot < .62) return false;

    const start = this.tmpV.set(g.root.position.x, 1.5, g.root.position.z);
    const end = this.tmpV2.set(p.x, this.crouch ? .82 : 1.2, p.z);
    const dir = new THREE.Vector3().subVectors(end, start);
    const len = dir.length();
    dir.normalize();
    this.raycaster.set(start, dir);
    for (const box of this.world.occluders) {
      const hit = this.raycaster.ray.intersectBox(box, this.rayHit);
      if (hit && start.distanceTo(hit) < len - .25) return false;
    }
    return true;
  }

  updateGuards(dt) {
    for (const g of this.guards) {
      if (g.down) {
        g.downTime += dt;
        const k = Math.min(1, g.downTime / .65);
        g.model.rotation.x = THREE.MathUtils.lerp(0, -Math.PI / 2, k * k);
        g.model.position.y = .16 * k;
        g.cone.visible = false;
        g.marker.visible = false;
        continue;
      }

      g.visionDistance = this.crouch ? 10.5 : this.sprint ? 16.5 : 14;
      const seen = this.canSee(g);
      g.seeing = seen;
      let dist = 99;
      if (seen) {
        dist = g.root.position.distanceTo(this.player.root.position);
        g.lastSeen.copy(this.player.root.position);
        let rate = .31 + .33 * (1 - dist / g.visionDistance);
        if (this.crouch) rate *= .56;
        if (this.shadow) rate *= .78;
        if (this.sprint) rate *= 1.18;
        g.awareness = Math.min(1, g.awareness + rate * dt);
        g.mode = 'alert';
      } else {
        const decay = g.awareness > .35 ? .15 : .26;
        g.awareness = Math.max(0, g.awareness - decay * dt);
        if (g.awareness <= .01) g.mode = 'patrol';
      }

      if (g.mode === 'alert' || g.awareness > .06) {
        g.speed = 0;
        const targetAngle = g.lastSeen.lengthSq() > 0 ? angleTo(g.root.position, g.lastSeen) : g.facing;
        g.facing = dampAngle(g.facing, targetAngle, 3.2, dt);
        g.root.rotation.y = g.facing;
      } else {
        // patrol
        const target = g.path[g.waypoint];
        if (g.wait > 0) {
          g.wait -= dt;
          g.speed = 0;
          g.scan += dt;
          g.facing += Math.sin(g.scan * 1.4) * dt * .65;
          g.root.rotation.y = g.facing;
        } else {
          const dx = target.x - g.root.position.x;
          const dz = target.z - g.root.position.z;
          const d = Math.hypot(dx, dz);
          if (d < .32) {
            g.wait = 1.6 + Math.random() * 1.7;
            g.scan = 0;
            g.waypoint = (g.waypoint + 1) % g.path.length;
          } else {
            const targetAngle = Math.atan2(-dx, -dz);
            g.facing = dampAngle(g.facing, targetAngle, 4.5, dt);
            g.root.rotation.y = g.facing;
            const speed = .92;
            g.root.position.x += (dx / d) * speed * dt;
            g.root.position.z += (dz / d) * speed * dt;
            g.speed = speed;
          }
        }
      }

      g.update(dt, { speed: g.speed }, this.time);
      g.cone.position.set(g.root.position.x, .045, g.root.position.z);
      g.cone.rotation.y = g.facing;
      g.cone.scale.set(g.visionDistance, 1, g.visionDistance);
      const a = g.awareness;
      const col = new THREE.Color(0xffb15c).lerp(new THREE.Color(0xff3e4d), Math.min(1, a * 1.6));
      g.coneMat.color.copy(col);
      g.coneMat.opacity = .028 + a * .11 + (seen ? .03 : 0);
      g.marker.visible = a > .07;
      g.marker.position.y = 2.2 + Math.sin(this.time * 3 + g.spawn.x) * .07;
      g.marker.material.color.copy(col);
      g.marker.material.opacity = .55 + Math.sin(this.time * 7) * .25;
      g.setAlert(a);
    }
  }

  updateTakedownTarget() {
    let best = null, bestDist = 1.9;
    const p = this.player.root.position;
    for (const g of this.guards) {
      if (g.down || g.awareness > .65) continue;
      const dx = p.x - g.root.position.x;
      const dz = p.z - g.root.position.z;
      const d = Math.hypot(dx, dz);
      if (d > bestDist) continue;
      const fx = -Math.sin(g.facing), fz = -Math.cos(g.facing);
      const dot = (dx / (d || 1)) * fx + (dz / (d || 1)) * fz;
      if (dot < -.1) {
        best = g; bestDist = d;
      }
    }
    this.takedownTarget = best;
  }

  updateInteraction(dt) {
    const p = this.player.root.position;
    let near = null, nearDist = 2.35;
    for (const o of this.world.objectives) {
      if (o.disabled) continue;
      const d = Math.hypot(o.position.x - p.x, o.position.z - p.z);
      if (d < nearDist) { near = o; nearDist = d; }
    }
    this.interactTarget = near;

    if (near) {
      this.interaction = {
        type: 'relay', title: `DISABLE ${near.label}`, sub: 'HOLD TO OVERRIDE',
        progress: this.holdProgress
      };
      if (this.input.interact) {
        if (this.holdProgress === 0) this.audio?.relayStart();
        this.holdProgress = Math.min(1, this.holdProgress + dt / 1.55);
        this.audio?.beep(this.holdProgress);
        if (this.holdProgress >= 1) this.completeRelay(near);
      } else {
        this.holdProgress = Math.max(0, this.holdProgress - dt * 2.2);
      }
    } else {
      this.holdProgress = Math.max(0, this.holdProgress - dt * 2.6);
      const d = p.distanceTo(this.world.extractionPosition);
      if (!this.extractionUnlocked && d < 6.2) {
        this.interaction = { type: 'locked', title: 'EXTRACTION LOCKED', sub: 'RELAY GRID STILL ONLINE', progress: 0 };
      } else {
        this.interaction = null;
      }
    }
    if (this.interaction) this.interaction.progress = this.holdProgress;
  }

  completeRelay(obj) {
    if (obj.disabled) return;
    this.world.disableRelay(obj);
    this.relaysDone++;
    this.holdProgress = 0;
    this.input.interact = false;
    this.audio?.relayDone();
    this.showToast(`${obj.label} OFFLINE`, `${this.relaysDone} / 3 RELAYS DISABLED`, 2.5);
    this.events.onRelay?.(this.relaysDone, obj);
    if (this.relaysDone >= 3) {
      this.extractionUnlocked = true;
      this.world.setExtractionUnlocked(true);
      this.showToast('GRID BLACKOUT', 'EXTRACTION OPEN — SOUTH GATE', 4);
      this.events.onUnlock?.();
    }
  }

  checkExtraction() {
    if (!this.extractionUnlocked) return;
    const d = this.player.root.position.distanceTo(this.world.extractionPosition);
    if (d < 2.85) this.win();
  }

  win() {
    if (this.ended) return;
    this.ended = true;
    this.won = true;
    this.audio?.win();
    const time = this.missionTime;
    const score = Math.max(1, Math.round(1000 - time * 4 - this.takedowns * 15 + (this.alertCount === 0 ? 300 : 0)));
    const rank = this.alertCount === 0 && time < 200 ? 'S' : this.alertCount < 3 && time < 300 ? 'A' : time < 420 ? 'B' : 'C';
    this.events.onWin?.({
      time: this.formatTime(time), takedowns: this.takedowns,
      alerts: this.alertCount, score, rank
    });
  }

  fail() {
    if (this.ended) return;
    this.ended = true;
    this.won = false;
    this.audio?.fail();
    this.events.onFail?.({
      time: this.formatTime(this.missionTime), takedowns: this.takedowns,
      relays: this.relaysDone, alerts: this.alertCount
    });
  }

  formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  /* ---------------------------------------------------------------- */
  /*  camera                                                          */
  /* ---------------------------------------------------------------- */

  updateCamera(dt) {
    const p = this.player.root.position;
    const targetY = this.crouch ? 1.06 : 1.36;
    const look = this.tmpV.set(p.x, targetY, p.z);
    const cp = Math.cos(this.cameraPitch);
    const dist = this.cameraDistance;
    const rightX = Math.cos(this.cameraYaw), rightZ = -Math.sin(this.cameraYaw);
    const desired = this.camDesired.set(
      look.x + Math.sin(this.cameraYaw) * cp * dist + rightX * .84,
      look.y + Math.sin(this.cameraPitch) * dist + .26,
      look.z + Math.cos(this.cameraYaw) * cp * dist + rightZ * .84
    );

    // camera collision
    const dir = new THREE.Vector3().subVectors(desired, look);
    const full = dir.length();
    dir.normalize();
    this.raycaster.set(look, dir);
    let nearest = full;
    for (const box of this.world.occluders) {
      const hit = this.raycaster.ray.intersectBox(box, this.rayHit);
      if (hit) {
        const d = look.distanceTo(hit);
        if (d > .35 && d < nearest) nearest = d;
      }
    }
    if (nearest < full) desired.copy(look).addScaledVector(dir, Math.max(.7, nearest - .26));
    desired.y = Math.max(desired.y, .48);

    const lambda = 11;
    this.camSmoothed.lerp(desired, 1 - Math.exp(-lambda * dt));
    this.camera.position.copy(this.camSmoothed);
    const lookAheadX = -Math.sin(this.cameraYaw) * .8;
    const lookAheadZ = -Math.cos(this.cameraYaw) * .8;
    this.camera.lookAt(look.x + lookAheadX, look.y + .02, look.z + lookAheadZ);
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, this.baseFov + (this.sprint ? 4 : 0), 4, dt);
    this.camera.updateProjectionMatrix();
  }

  /* ---------------------------------------------------------------- */
  /*  minimap / HUD helpers                                           */
  /* ---------------------------------------------------------------- */

  nearestObjective() {
    if (this.relaysDone >= 3) return { position: this.world.extractionPosition, label: 'EXTRACTION', extraction: true };
    let best = null, bd = 999;
    for (const o of this.world.objectives) {
      if (o.disabled) continue;
      const d = this.player.root.position.distanceTo(o.position);
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }

  drawMinimap(canvas) {
    const ctx = canvas.getContext('2d');
    const size = canvas.width;
    ctx.clearRect(0, 0, size, size);
    const pad = 18;
    const scale = (size - pad * 2) / 90;
    const toX = x => pad + (x + 45) * scale;
    const toY = z => pad + (z + 45) * scale;

    const bg = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size * .72);
    bg.addColorStop(0, 'rgba(10,24,30,.9)');
    bg.addColorStop(1, 'rgba(3,8,11,.95)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // grid
    ctx.strokeStyle = 'rgba(95,148,160,.1)';
    ctx.lineWidth = 1;
    for (let i = -40; i <= 40; i += 10) {
      ctx.beginPath(); ctx.moveTo(toX(i), pad); ctx.lineTo(toX(i), size - pad); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(pad, toY(i)); ctx.lineTo(size - pad, toY(i)); ctx.stroke();
    }

    // perimeter
    ctx.strokeStyle = 'rgba(117,163,174,.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(toX(-43), toY(-43), 86 * scale, 86 * scale);

    // structures
    for (const c of this.world.colliders) {
      if (c.hw < .45 && c.hd < .45) continue;
      if (c.name === 'barrel' || c.name === 'relay') continue;
      ctx.fillStyle = 'rgba(63,88,94,.34)';
      ctx.strokeStyle = 'rgba(103,139,147,.22)';
      ctx.lineWidth = 1;
      const x = toX(c.x - c.hw), y = toY(c.z - c.hd);
      const w = c.hw * 2 * scale, h = c.hd * 2 * scale;
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);
    }

    // extraction
    const ex = toX(this.world.extractionPosition.x), ey = toY(this.world.extractionPosition.z);
    ctx.strokeStyle = this.extractionUnlocked ? 'rgba(165,255,138,.8)' : 'rgba(255,79,94,.5)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ex, ey, 3.2 * scale, 0, TWO_PI); ctx.stroke();
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.arc(ex, ey, 5.8 * scale, 0, TWO_PI); ctx.stroke();
    ctx.setLineDash([]);

    // guards + vision
    for (const g of this.guards) {
      if (g.down) {
        ctx.fillStyle = 'rgba(120,130,130,.5)';
        ctx.beginPath(); ctx.arc(toX(g.root.position.x), toY(g.root.position.z), 3, 0, TWO_PI); ctx.fill();
        continue;
      }
      const gx = toX(g.root.position.x), gy = toY(g.root.position.z);
      const angle = Math.atan2(-Math.cos(g.facing), -Math.sin(g.facing));
      const radius = g.visionDistance * scale;
      ctx.fillStyle = g.awareness > .5 ? 'rgba(255,60,80,.11)' : 'rgba(255,177,92,.07)';
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.arc(gx, gy, radius, angle - .87, angle + .87);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = g.awareness > .5 ? '#ff4f5e' : g.awareness > .1 ? '#ffb15c' : 'rgba(255,100,105,.9)';
      ctx.beginPath(); ctx.arc(gx, gy, g.awareness > .1 ? 4 : 3.2, 0, TWO_PI); ctx.fill();
      if (g.awareness > .1) {
        ctx.strokeStyle = 'rgba(255,120,90,.7)';
        ctx.beginPath(); ctx.arc(gx, gy, 7 + Math.sin(this.time * 8) * 2, 0, TWO_PI); ctx.stroke();
      }
    }

    // relays
    for (const o of this.world.objectives) {
      const x = toX(o.position.x), y = toY(o.position.z);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = o.disabled ? 'rgba(100,115,118,.35)' : o.accent;
      ctx.shadowColor = o.disabled ? 'transparent' : o.accent;
      ctx.shadowBlur = 8;
      ctx.fillRect(-4, -4, 8, 8);
      ctx.restore();
    }

    // player arrow
    const px = toX(this.player.root.position.x), py = toY(this.player.root.position.z);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(this.player.root.rotation.y);
    ctx.fillStyle = '#62f3ff';
    ctx.shadowColor = '#62f3ff';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(5.5, 6);
    ctx.lineTo(0, 3.4);
    ctx.lineTo(-5.5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // scan sweep
    const sweep = (this.time * .22) % 1;
    const grad = ctx.createLinearGradient(0, 0, size, 0);
    grad.addColorStop(Math.max(0, sweep - .06), 'rgba(98,243,255,0)');
    grad.addColorStop(sweep, 'rgba(98,243,255,.12)');
    grad.addColorStop(Math.min(1, sweep + .06), 'rgba(98,243,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // N marker
    ctx.fillStyle = 'rgba(150,190,200,.6)';
    ctx.font = '500 15px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('N', size / 2, 14);
  }

  getStatusText() {
    if (this.exposure > .82) return 'DETECTED';
    if (this.exposure > .42) return 'EXPOSED';
    if (this.exposure > .08) return 'SUSPICION';
    return this.shadow && this.crouch ? 'HIDDEN' : 'CONCEALED';
  }
}
