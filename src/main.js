import './style.css';
import * as THREE from 'three';
import { createWorld } from './world.js';
import { Game } from './game.js';
import { GameAudio } from './audio.js';

const $ = (id) => document.getElementById(id);

const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
  alpha: false,
  stencil: false,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1.55 : 1.75));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.38;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, .08, 240);
camera.position.set(4, 3, 38);

const world = createWorld(scene, renderer);
const audio = new GameAudio();

const ui = {
  hud: $('hud'),
  title: $('title-screen'),
  start: $('start-button'),
  pause: $('pause-screen'),
  fail: $('fail-screen'),
  win: $('win-screen'),
  objectiveCount: $('objective-count'),
  relays: [...document.querySelectorAll('.relay')],
  extractRow: $('extract-objective'),
  exposureFill: $('exposure-fill'),
  exposureValue: $('exposure-value'),
  exposureWrap: document.querySelector('.exposure-wrap'),
  stealthState: $('stealth-state'),
  exposureHint: $('exposure-hint'),
  clock: $('clock'),
  minimap: $('minimap'),
  interaction: $('interaction'),
  interactionTitle: $('interaction-title'),
  interactionSub: $('interaction-sub'),
  interactionIcon: $('interaction-icon'),
  holdCircle: $('hold-circle'),
  alertBanner: $('alert-banner'),
  toast: $('toast'),
  toastTitle: $('toast-title'),
  toastSub: $('toast-sub'),
  waypoint: $('waypoint-marker'),
  waypointDistance: $('waypoint-distance'),
  chipShadow: $('chip-shadow'),
  chipSilent: $('chip-silent'),
  btnCrouch: $('btn-crouch'),
  btnSprint: $('btn-sprint'),
  btnInteract: $('btn-interact'),
  btnTakedown: $('btn-takedown'),
  btnPause: $('btn-pause'),
  joystick: $('joystick'),
  stickKnob: $('stick-knob'),
  failStats: $('fail-stats'),
  winStats: $('win-stats'),
  rank: $('mission-rank'),
};

const game = new Game({
  scene, camera, renderer, world, audio,
  events: {
    onStart: () => {},
    onRestart: () => {},
    onTakedown: () => {},
    onRelay: () => {},
    onUnlock: () => {},
    onFail: (stats) => {
      resetInputs();
      ui.failStats.innerHTML = `
        <div><small>TIME</small><b>${stats.time}</b></div>
        <div><small>RELAYS</small><b>${stats.relays} / 3</b></div>
        <div><small>TAKEDOWNS</small><b>${stats.takedowns}</b></div>`;
      showModal(ui.fail);
    },
    onWin: (stats) => {
      resetInputs();
      ui.rank.textContent = stats.rank;
      ui.winStats.innerHTML = `
        <div><small>TIME</small><b>${stats.time}</b></div>
        <div><small>TAKEDOWNS</small><b>${stats.takedowns}</b></div>
        <div><small>ALERTS</small><b>${stats.alerts}</b></div>
        <div><small>SCORE</small><b>${stats.score}</b></div>`;
      showModal(ui.win);
    },
  },
});

/* ------------------------------------------------------------------ */
/*  controls                                                           */
/* ------------------------------------------------------------------ */

const keys = new Set();
const joystick = { active: false, pointerId: null, x: 0, y: 0 };
let lookPointer = null;
let lookLastX = 0, lookLastY = 0;
let lastTouch = 0;

function resetInputs() {
  keys.clear();
  joystick.active = false;
  joystick.x = 0;
  joystick.y = 0;
  ui.stickKnob.style.transform = 'translate(0px, 0px)';
  game.setMove(0, 0);
  game.setSprint(false);
  game.setInteract(false);
  ui.btnSprint.classList.remove('pressed');
  ui.btnInteract.classList.remove('pressed');
}

function updateKeyboardMove() {
  let x = 0, y = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) y += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) y -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
  x += joystick.x;
  y += joystick.y;
  const m = Math.hypot(x, y);
  if (m > 1) { x /= m; y /= m; }
  game.setMove(x, y);
}

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (!game.started) return;
  if (e.repeat) {
    if (e.code === 'KeyE') game.setInteract(true);
    return;
  }
  keys.add(e.code);
  if (e.code === 'KeyC') game.toggleCrouch();
  if (e.code === 'KeyE') game.setInteract(true);
  if (e.code === 'KeyF') game.tryTakedown();
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') game.setSprint(true);
  if (e.code === 'Escape') togglePause();
  updateKeyboardMove();
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
  if (e.code === 'KeyE') game.setInteract(false);
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') game.setSprint(false);
  updateKeyboardMove();
});

window.addEventListener('blur', () => {
  keys.clear();
  game.setMove(0, 0);
  game.setSprint(false);
  game.setInteract(false);
});

// pointer look / drag
canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
  if (!game.started || game.paused || game.ended) return;
  lookPointer = e.pointerId;
  lookLastX = e.clientX;
  lookLastY = e.clientY;
  canvas.setPointerCapture?.(e.pointerId);
  e.preventDefault();
});
canvas.addEventListener('pointermove', (e) => {
  if (lookPointer !== e.pointerId) return;
  const dx = e.clientX - lookLastX;
  const dy = e.clientY - lookLastY;
  lookLastX = e.clientX;
  lookLastY = e.clientY;
  game.addLook(dx, dy);
});
function endLook(e) {
  if (lookPointer === e.pointerId) {
    lookPointer = null;
    canvas.releasePointerCapture?.(e.pointerId);
  }
}
canvas.addEventListener('pointerup', endLook);
canvas.addEventListener('pointercancel', endLook);
canvas.addEventListener('contextmenu', e => e.preventDefault());

// joystick
function updateJoystick(e) {
  const rect = ui.joystick.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  let dx = e.clientX - cx;
  let dy = e.clientY - cy;
  const radius = rect.width * .32;
  const len = Math.hypot(dx, dy);
  if (len > radius) { dx = (dx / len) * radius; dy = (dy / len) * radius; }
  ui.stickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  joystick.x = dx / radius;
  joystick.y = -dy / radius;
  updateKeyboardMove();
}
ui.joystick.addEventListener('pointerdown', (e) => {
  if (!game.started || game.ended) return;
  joystick.active = true;
  joystick.pointerId = e.pointerId;
  ui.joystick.setPointerCapture(e.pointerId);
  updateJoystick(e);
  e.preventDefault();
  e.stopPropagation();
});
ui.joystick.addEventListener('pointermove', (e) => {
  if (!joystick.active || joystick.pointerId !== e.pointerId) return;
  updateJoystick(e);
  e.preventDefault();
});
function endJoystick(e) {
  if (joystick.pointerId !== e.pointerId) return;
  joystick.active = false;
  joystick.pointerId = null;
  joystick.x = 0; joystick.y = 0;
  ui.stickKnob.style.transform = 'translate(0px, 0px)';
  updateKeyboardMove();
  e.preventDefault();
}
ui.joystick.addEventListener('pointerup', endJoystick);
ui.joystick.addEventListener('pointercancel', endJoystick);

// action buttons
ui.btnCrouch.addEventListener('click', (e) => {
  e.preventDefault();
  game.toggleCrouch();
});
ui.btnSprint.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  game.setSprint(true);
  ui.btnSprint.classList.add('pressed');
});
function endSprint(e) {
  game.setSprint(false);
  ui.btnSprint.classList.remove('pressed');
}
ui.btnSprint.addEventListener('pointerup', endSprint);
ui.btnSprint.addEventListener('pointercancel', endSprint);
ui.btnSprint.addEventListener('pointerleave', (e) => { if (e.buttons === 0) endSprint(e); });
ui.btnInteract.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  game.setInteract(true);
  ui.btnInteract.classList.add('pressed');
});
function endInteract(e) {
  game.setInteract(false);
  ui.btnInteract.classList.remove('pressed');
}
ui.btnInteract.addEventListener('pointerup', endInteract);
ui.btnInteract.addEventListener('pointercancel', endInteract);
ui.btnTakedown.addEventListener('click', (e) => {
  e.preventDefault();
  game.tryTakedown();
});

/* ------------------------------------------------------------------ */
/*  screens                                                            */
/* ------------------------------------------------------------------ */

function showModal(el) {
  [ui.pause, ui.fail, ui.win].forEach(m => m.classList.add('hidden'));
  el.classList.remove('hidden');
}
function hideModals() {
  [ui.pause, ui.fail, ui.win].forEach(m => m.classList.add('hidden'));
}
function togglePause() {
  if (!game.started || game.ended) return;
  if (game.paused) {
    game.paused = false;
    hideModals();
  } else {
    game.paused = true;
    resetInputs();
    showModal(ui.pause);
  }
}

ui.start.addEventListener('click', () => {
  audio.init();
  audio.click();
  game.start();
  ui.title.classList.add('leaving');
  ui.hud.classList.remove('hidden');
  requestAnimationFrame(() => ui.hud.classList.add('ready'));
  setTimeout(() => { ui.title.style.display = 'none'; }, 750);
  ui.start.blur();
});

$('resume-button').addEventListener('click', () => {
  game.paused = false;
  hideModals();
});
$('restart-button').addEventListener('click', () => {
  hideModals();
  game.restart();
});
$('retry-button').addEventListener('click', () => {
  hideModals();
  game.restart();
});
$('again-button').addEventListener('click', () => {
  hideModals();
  game.restart();
});
ui.btnPause.addEventListener('click', togglePause);

document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.started && !game.ended && !game.paused) togglePause();
});

/* ------------------------------------------------------------------ */
/*  HUD                                                                */
/* ------------------------------------------------------------------ */

let uiFrame = 0;
const clockFmt = (sec) => {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

function updateHUD() {
  if (!game.started) return;
  uiFrame++;

  const count = game.relaysDone;
  ui.objectiveCount.textContent = `${count} / 3`;
  for (let i = 0; i < 3; i++) {
    ui.relays[i].classList.toggle('done', world.objectives[i].disabled);
    ui.relays[i].classList.toggle('active', !world.objectives[i].disabled && game.interactTarget === world.objectives[i]);
  }
  ui.extractRow.classList.toggle('unlocked', game.extractionUnlocked);
  ui.extractRow.querySelector('b').textContent = game.extractionUnlocked ? 'OPEN' : 'LOCKED';

  const exposure = Math.round(game.exposure * 100);
  ui.exposureFill.style.width = `${Math.min(100, exposure)}%`;
  ui.exposureValue.textContent = `${exposure}%`;
  const state = game.getStatusText();
  ui.stealthState.textContent = state;
  ui.exposureWrap.classList.toggle('detecting', game.exposure > .08);
  ui.exposureWrap.classList.toggle('danger', game.exposure > .6);
  if (game.exposure > .55) ui.exposureHint.textContent = 'BREAK LINE OF SIGHT';
  else if (game.crouch && game.shadow) ui.exposureHint.textContent = 'CONCEALED IN SHADOW';
  else if (game.crouch) ui.exposureHint.textContent = 'LOW PROFILE ACTIVE';
  else ui.exposureHint.textContent = 'STAY OUT OF THE LIGHT';

  ui.clock.textContent = clockFmt(game.missionTime);
  ui.chipShadow.classList.toggle('on', game.shadow);
  ui.chipSilent.classList.toggle('on', game.crouch);
  ui.btnCrouch.classList.toggle('active', game.crouch);

  ui.alertBanner.classList.toggle('hidden', game.exposure < .33 || game.ended);

  // contextual prompt
  let interaction = game.interaction;
  if (!interaction && game.takedownTarget) {
    interaction = { type: 'takedown', title: 'SILENT TAKEDOWN', sub: 'PRESS F — FROM BEHIND', progress: 0 };
  }
  if (interaction && !game.ended) {
    ui.interaction.classList.remove('hidden');
    ui.interactionTitle.textContent = interaction.title;
    ui.interactionSub.textContent = interaction.sub;
    ui.interactionIcon.textContent = interaction.type === 'locked' ? '!' : interaction.type === 'takedown' ? '✦' : 'E';
    const prog = interaction.type === 'relay' ? game.holdProgress : 0;
    ui.holdCircle.style.strokeDashoffset = `${113 * (1 - prog)}`;
    ui.interaction.classList.toggle('ready', prog > .02);
  } else {
    ui.interaction.classList.add('hidden');
  }

  const showInteract = !!game.interactTarget && !game.ended;
  ui.btnInteract.classList.toggle('hidden', !showInteract);
  ui.btnTakedown.classList.toggle('hidden', !game.takedownTarget || game.ended);

  // waypoint
  const target = game.nearestObjective();
  if (target) {
    const p = game.player.root.position;
    const tx = target.position.x, tz = target.position.z;
    const targetYaw = Math.atan2(-(tx - p.x), -(tz - p.z));
    const rel = Math.atan2(Math.sin(targetYaw - game.cameraYaw), Math.cos(targetYaw - game.cameraYaw));
    const x = Math.max(4, Math.min(96, 50 + (rel / (Math.PI / 2)) * 47));
    ui.waypoint.style.left = `${x}%`;
    const d = Math.round(Math.hypot(tx - p.x, tz - p.z));
    ui.waypointDistance.textContent = target.extraction ? `EXTRACT ${d}M` : `${target.label} ${d}M`;
    ui.waypoint.style.opacity = d < 2.5 ? '0' : '1';
  }

  // toast
  if (game.toast && game.toastTimer > 0) {
    ui.toast.classList.remove('hidden');
    ui.toastTitle.textContent = game.toast.title;
    ui.toastSub.textContent = game.toast.sub;
  } else {
    ui.toast.classList.add('hidden');
  }

  if (uiFrame % 2 === 0) game.drawMinimap(ui.minimap);
}

/* ------------------------------------------------------------------ */
/*  resize / loop                                                      */
/* ------------------------------------------------------------------ */

function onResize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, w < 700 ? 1.55 : 1.75));
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  game.onResize();
}
window.addEventListener('resize', onResize);
window.addEventListener('orientationchange', () => setTimeout(onResize, 150));

const clock = new THREE.Clock();
let running = true;

function frame() {
  if (!running) return;
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), .05);
  game.update(dt);
  updateHUD();
  renderer.render(scene, camera);
}

// warm-up compile to avoid first-frame hitch
renderer.compile(scene, camera);
frame();

// Expose a tiny debug API for automated visual checks without affecting gameplay.
window.__nightfall = {
  game,
  start: () => ui.start.click(),
  snapshot: () => ({
    started: game.started, ended: game.ended, relays: game.relaysDone,
    exposure: game.exposure, position: game.player.root.position.toArray(),
  }),
  teleport: (x, z) => { game.player.root.position.set(x, 0, z); },
};
