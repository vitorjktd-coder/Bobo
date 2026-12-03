import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildRoom } from './room.js';
import { Character } from './character.js';
import { Ambience } from './audio.js';
import { BEATS, OPENING, endingFor } from './dialogue.js';
import { makeHeartTexture } from './textures.js';

const app = document.querySelector('#app');
const canvas = document.querySelector('#scene');
const loadingEl = document.querySelector('#loading');
const loadingFill = document.querySelector('#loading-fill');
const startScreen = document.querySelector('#start-screen');
const startBtn = document.querySelector('#start-btn');
const hud = document.querySelector('#hud');
const dialogue = document.querySelector('#dialogue');
const lineEl = document.querySelector('#line');
const choicesEl = document.querySelector('#choices');
const continueRow = document.querySelector('#continue-row');
const continueBtn = document.querySelector('#continue-btn');
const continueLabel = document.querySelector('#continue-label');
const moodEl = document.querySelector('#mood');
const heartsEl = document.querySelector('#hearts');
const endScreen = document.querySelector('#end-screen');
const endTitle = document.querySelector('#end-title');
const endSubtitle = document.querySelector('#end-subtitle');
const endQuote = document.querySelector('#end-quote');
const endNote = document.querySelector('#end-note');
const endHearts = document.querySelector('#end-hearts');
const replayBtn = document.querySelector('#replay-btn');
const soundBtn = document.querySelector('#sound-btn');
const danceBtn = document.querySelector('#dance-btn');
const creditsModal = document.querySelector('#credits-modal');
const creditsClose = document.querySelector('#credits-close');

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isSmall = () => window.innerWidth < 720;
const isMobile = window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
const dprCap = isMobile ? 1.5 : 1.65;

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
  alpha: false,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = isMobile ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x120a10);
scene.fog = new THREE.Fog(0x1a0e16, 4.4, 10.5);

const camera = new THREE.PerspectiveCamera(innerWidth / innerHeight < 0.8 ? 42 : 38, innerWidth / innerHeight, 0.08, 30);
camera.position.set(0.42, 1.3, 2.8);

const pmrem = new THREE.PMREMGenerator(renderer);
const environmentScene = new RoomEnvironment();
const environmentRT = pmrem.fromScene(environmentScene, 0.035);
scene.environment = environmentRT.texture;
scene.environmentIntensity = 0.2;
environmentScene.dispose?.();
pmrem.dispose();

const room = buildRoom(scene, { quality: isMobile ? 'low' : 'high' });

// Lighting: a warm practical lamp, cool rainy window, and a soft key on Maya.
const ambient = new THREE.AmbientLight(0x4a3a46, 1.05);
scene.add(ambient);

const hemi = new THREE.HemisphereLight(0xb9c9f4, 0x2b171f, 0.5);
scene.add(hemi);

const key = new THREE.DirectionalLight(0xffd6bd, 1.85);
key.position.set(1.9, 2.75, 2.1);
key.target.position.set(0, 0.9, -0.65);
key.castShadow = true;
key.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
key.shadow.camera.near = 0.2;
key.shadow.camera.far = 8;
key.shadow.camera.left = -2.4;
key.shadow.camera.right = 2.4;
key.shadow.camera.top = 2.2;
key.shadow.camera.bottom = -1;
key.shadow.bias = -0.0004;
key.shadow.normalBias = 0.02;
scene.add(key);
scene.add(key.target);

const rim = new THREE.SpotLight(0xff947c, 28, 6, 0.6, 0.7, 1.6);
rim.position.set(-0.75, 2.05, -1.65);
rim.target.position.set(0, 1.05, -0.6);
scene.add(rim);
scene.add(rim.target);

const windowFill = new THREE.SpotLight(0x9eb5e9, 17, 6, 0.7, 0.9, 1.5);
windowFill.position.set(-1.9, 1.65, -1.95);
windowFill.target.position.set(-0.1, 0.95, -0.55);
scene.add(windowFill);
scene.add(windowFill.target);

const lampLight = new THREE.PointLight(0xffa65e, 13, 5.5, 1.9);
lampLight.position.copy(room.lampPosition);
scene.add(lampLight);

const candleLight = new THREE.PointLight(0xff8f4d, 2.4, 2.2, 2);
candleLight.position.copy(room.candlePosition);
scene.add(candleLight);

const bounceLight = new THREE.PointLight(0xffc7a0, 1.6, 4, 2);
bounceLight.position.set(0.1, 0.4, 0.9);
scene.add(bounceLight);

const faceFill = new THREE.PointLight(0xffd2b8, 0.65, 2.6, 2);
faceFill.position.set(0.5, 1.42, 0.95);
scene.add(faceFill);

const character = new Character(scene, { url: './models/annie.glb' });
const ambience = new Ambience();

// ---------- Floating hearts ----------
const heartTexture = makeHeartTexture();
const heartColors = [0xffa49a, 0xffc0ae, 0xffd0a4, 0xff8f95];
const hearts = [];
const heartCount = isMobile ? 12 : 22;
for (let i = 0; i < heartCount; i += 1) {
  const material = new THREE.SpriteMaterial({
    map: heartTexture,
    color: heartColors[i % heartColors.length],
    transparent: true,
    opacity: 0,
    depthWrite: false,
    depthTest: true,
    blending: THREE.AdditiveBlending,
  });
  const sprite = new THREE.Sprite(material);
  sprite.visible = false;
  sprite.renderOrder = 6;
  scene.add(sprite);
  hearts.push({ sprite, life: 0, maxLife: 1, velocity: new THREE.Vector3(), spin: 0, phase: 0 });
}
let heartCursor = 0;

function spawnHearts(origin, count = 4, spread = 0.8) {
  const head = origin || character.headWorld;
  for (let i = 0; i < count; i += 1) {
    const h = hearts[heartCursor % hearts.length];
    heartCursor += 1;
    const angle = Math.random() * Math.PI * 2;
    const radius = 0.05 + Math.random() * 0.12;
    h.sprite.position.set(
      head.x + Math.cos(angle) * radius * spread,
      head.y + 0.04 + Math.random() * 0.14,
      head.z + 0.07 + Math.sin(angle) * radius * 0.5,
    );
    const scale = 0.045 + Math.random() * 0.07;
    h.sprite.scale.set(scale, scale, 1);
    h.sprite.material.opacity = 0.9;
    h.sprite.material.rotation = (Math.random() - 0.5) * 0.5;
    h.sprite.visible = true;
    h.life = 1.2 + Math.random() * 0.8;
    h.maxLife = h.life;
    h.velocity.set((Math.random() - 0.5) * 0.08, 0.11 + Math.random() * 0.14, (Math.random() - 0.5) * 0.08);
    h.spin = (Math.random() - 0.5) * 1.2;
    h.phase = Math.random() * Math.PI * 2;
  }
}

function updateHearts(dt, elapsed) {
  for (const h of hearts) {
    if (h.life <= 0) continue;
    h.life -= dt;
    if (h.life <= 0) {
      h.sprite.visible = false;
      continue;
    }
    const progress = 1 - h.life / h.maxLife;
    h.sprite.position.addScaledVector(h.velocity, dt);
    h.sprite.position.x += Math.sin(elapsed * 2.2 + h.phase) * dt * 0.03;
    h.velocity.y *= 1 - dt * 0.35;
    h.sprite.material.opacity = Math.min(0.9, h.life * 1.4) * (1 - Math.max(0, progress - 0.6) * 1.6);
    h.sprite.material.rotation += h.spin * dt;
    const pop = Math.min(1, progress * 9);
    h.sprite.scale.multiplyScalar(1 + dt * (pop < 1 ? 0.9 : 0.08));
  }
}

// ---------- Camera ----------
const camPos = new THREE.Vector3(0.42, 1.46, 2.8);
const camLook = new THREE.Vector3(-0.42, 1.23, -0.7);
const desiredPos = new THREE.Vector3();
const desiredLook = new THREE.Vector3();
const pointer = new THREE.Vector2();
const smoothPointer = new THREE.Vector2();
let cameraMode = 'start';
let cameraTransition = 0;
let cameraTransitionDuration = 2.6;

function cameraPresets() {
  const aspect = innerWidth / innerHeight;
  if (aspect < 0.8) {
    // Portrait phone: keep her face above the dialogue card.
    return {
      start: { pos: new THREE.Vector3(0.5, 1.5, 3.15), look: new THREE.Vector3(-0.28, 1.16, -0.68) },
      game: { pos: new THREE.Vector3(0.14, 1.44, 2.72), look: new THREE.Vector3(0, 0.9, -0.64) },
      dance: { pos: new THREE.Vector3(0.12, 1.46, 2.45), look: new THREE.Vector3(0, 1.03, -0.64) },
      ending: { pos: new THREE.Vector3(0.04, 1.33, 1.3), look: new THREE.Vector3(0, 1.2, -0.66) },
    };
  }
  if (aspect < 1.15) {
    return {
      start: { pos: new THREE.Vector3(0.46, 1.48, 3.0), look: new THREE.Vector3(-0.4, 1.18, -0.7) },
      game: { pos: new THREE.Vector3(0.2, 1.36, 2.6), look: new THREE.Vector3(0, 1.09, -0.7) },
      dance: { pos: new THREE.Vector3(0.18, 1.42, 2.35), look: new THREE.Vector3(0, 1.05, -0.67) },
      ending: { pos: new THREE.Vector3(0.05, 1.31, 1.2), look: new THREE.Vector3(0, 1.19, -0.7) },
    };
  }
  return {
    start: { pos: new THREE.Vector3(0.42, 1.46, 2.82), look: new THREE.Vector3(-0.52, 1.2, -0.7) },
    game: { pos: new THREE.Vector3(0.24, 1.34, 2.46), look: new THREE.Vector3(0, 1.115, -0.71) },
    dance: { pos: new THREE.Vector3(0.22, 1.38, 2.3), look: new THREE.Vector3(0, 1.05, -0.69) },
    ending: { pos: new THREE.Vector3(0.06, 1.28, 1.12), look: new THREE.Vector3(0, 1.2, -0.72) },
  };
}

let presets = cameraPresets();
let cameraFrom = { pos: presets.start.pos.clone(), look: presets.start.look.clone() };
let cameraOverride = null;

function setCameraMode(mode) {
  cameraFrom = { pos: camPos.clone(), look: camLook.clone() };
  cameraMode = mode;
  cameraTransition = 0;
  cameraTransitionDuration = mode === 'start' ? 0.01 : 2.4;
}

function updateCamera(dt, elapsed) {
  if (cameraOverride) {
    camera.position.copy(cameraOverride.pos);
    camera.lookAt(cameraOverride.look);
    return;
  }
  const preset = presets[cameraMode] || presets.game;
  desiredPos.copy(preset.pos);
  desiredLook.copy(preset.look);

  cameraTransition = Math.min(1, cameraTransition + dt / cameraTransitionDuration);
  const eased = 1 - Math.pow(1 - cameraTransition, 3);

  if (cameraTransition < 1) {
    desiredPos.lerpVectors(cameraFrom.pos, desiredPos, eased);
    desiredLook.lerpVectors(cameraFrom.look, desiredLook, eased);
  }

  smoothPointer.lerp(pointer, 1 - Math.pow(0.002, dt));
  const driftX = smoothPointer.x * (cameraMode === 'game' ? 0.032 : 0.022);
  const driftY = smoothPointer.y * (cameraMode === 'game' ? 0.016 : 0.012);
  const breatheY = Math.sin(elapsed * 0.72) * 0.0035;
  desiredPos.x += driftX;
  desiredPos.y += driftY + breatheY;
  if (cameraMode === 'dance') {
    desiredPos.x += Math.sin(elapsed * 0.21) * 0.035;
    desiredPos.z += Math.cos(elapsed * 0.21) * 0.025;
    desiredPos.y += Math.sin(elapsed * 0.53) * 0.009;
    desiredLook.y += Math.sin(elapsed * 0.21 + 0.6) * 0.006;
  }

  const rate = cameraMode === 'start' ? 2.8 : 2.2;
  camPos.lerp(desiredPos, 1 - Math.exp(-dt * rate));
  camLook.lerp(desiredLook, 1 - Math.exp(-dt * (rate + 0.7)));

  camera.position.copy(camPos);
  camera.position.x += Math.sin(elapsed * 0.19) * 0.003;
  camera.position.y += Math.cos(elapsed * 0.23) * 0.002;
  camera.lookAt(camLook);
}

// ---------- Story state ----------
let spark = 0;
let beatIndex = 0;
let phase = 'idle';
let typeTimer = null;
let typeDone = null;
let typeFull = '';
let typing = false;
let started = false;
let pendingTimers = [];
let currentChoice = null;

function clearTimers() {
  for (const timer of pendingTimers) clearTimeout(timer);
  pendingTimers = [];
}

function later(fn, ms) {
  const timer = setTimeout(() => {
    pendingTimers = pendingTimers.filter((t) => t !== timer);
    fn();
  }, ms);
  pendingTimers.push(timer);
  return timer;
}

function stopTyping(complete = false) {
  if (!typing) return;
  clearInterval(typeTimer);
  typeTimer = null;
  if (complete) {
    lineEl.textContent = typeFull;
    typing = false;
    const done = typeDone;
    typeDone = null;
    if (done) done();
  } else {
    typing = false;
    typeDone = null;
  }
}

function typeLine(text, { speed = 22, className = '', onDone = null } = {}) {
  if (typeTimer) clearInterval(typeTimer);
  typing = false;
  typeDone = null;
  lineEl.className = `line ${className}`.trim();
  lineEl.textContent = '';
  typeFull = text;

  if (prefersReducedMotion) {
    lineEl.textContent = text;
    if (onDone) onDone();
    return;
  }

  typing = true;
  let index = 0;
  const cursor = document.createElement('span');
  cursor.className = 'cursor';
  lineEl.appendChild(cursor);

  typeDone = () => {
    if (typeTimer) clearInterval(typeTimer);
    typeTimer = null;
    lineEl.textContent = text;
    typing = false;
    typeDone = null;
    if (onDone) onDone();
  };

  typeTimer = setInterval(() => {
    index += 1;
    lineEl.textContent = text.slice(0, index);
    lineEl.appendChild(cursor);
    if (index >= text.length) {
      clearInterval(typeTimer);
      typeTimer = null;
      cursor.remove();
      typing = false;
      typeDone = null;
      if (onDone) onDone();
    }
  }, speed);
}

function setMood(mood) {
  moodEl.textContent = mood;
  moodEl.animate(
    [{ opacity: 0.2, transform: 'translateY(2px)' }, { opacity: 1, transform: 'translateY(0)' }],
    { duration: 380, easing: 'ease-out' },
  );
}

function updateHeartsDisplay(animate = false) {
  const filled = Math.min(5, Math.round((spark / 6) * 5));
  const spans = heartsEl.querySelectorAll('span');
  spans.forEach((span, i) => {
    const on = i < filled;
    if (on && !span.classList.contains('is-on') && animate) {
      span.classList.remove('pop');
      void span.offsetWidth;
      span.classList.add('pop');
    }
    span.classList.toggle('is-on', on);
  });
}

function addSpark(amount) {
  spark += amount;
  updateHeartsDisplay(true);
}

function hideChoices() {
  choicesEl.classList.add('is-hidden');
  choicesEl.innerHTML = '';
}

function hideContinue() {
  continueRow.classList.add('is-hidden');
}

function showContinue(label) {
  continueLabel.textContent = label;
  continueRow.classList.remove('is-hidden');
  phase = 'waiting';
  character.say(1.2);
}

function showChoices(index) {
  const beat = BEATS[index];
  choicesEl.innerHTML = '';
  beat.choices.forEach((choice, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'choice';
    button.style.transitionDelay = `${i * 45}ms`;
    button.innerHTML = `
      <span class="choice-top">
        <span class="choice-num">${i + 1}</span>
        <span class="choice-tone"><i>${choice.icon}</i>${choice.tone}</span>
      </span>
      <span class="choice-text">${choice.text}</span>
    `;
    button.addEventListener('click', () => choose(i));
    choicesEl.appendChild(button);
  });
  choicesEl.classList.remove('is-hidden');
  phase = 'choosing';
  character.say(2.2);
}

function showBeat(index) {
  beatIndex = index;
  currentChoice = null;
  hideChoices();
  hideContinue();
  const isOpening = index === 0;
  const prompt = isOpening ? OPENING.line : BEATS[index].prompt;
  setMood(isOpening ? OPENING.mood : 'curious');
  if (isOpening) character.react('tease');
  character.say(4.4);
  phase = 'typing';
  typeLine(prompt, {
    speed: 19,
    onDone: () => {
      later(() => {
        phase = 'choosing';
        showChoices(index);
      }, 380);
    },
  });
}

function choose(index) {
  if (phase !== 'choosing') return;
  if (character.dance.active) setDance(false);
  const choice = BEATS[beatIndex].choices[index];
  currentChoice = choice;
  phase = 'reacting';
  ambience.click();
  hideContinue();

  const buttons = [...choicesEl.querySelectorAll('.choice')];
  buttons.forEach((button, i) => {
    button.disabled = true;
    button.classList.toggle('is-selected', i === index);
    if (i !== index) button.classList.add('is-faded');
  });

  addSpark(choice.spark);
  setMood(choice.mood);
  character.react(choice.reaction);
  character.say(3.4);

  if (choice.reaction === 'laugh') {
    ambience.laugh();
    spawnHearts(character.headWorld, 6, 1.1);
  } else if (choice.reaction === 'soft') {
    ambience.soft();
    spawnHearts(character.headWorld, 3, 0.7);
  } else {
    spawnHearts(character.headWorld, 2, 0.6);
  }

  later(() => {
    hideChoices();
    lineEl.className = 'line';
    phase = 'typing';
    typeLine(`You — “${choice.text}”`, {
      speed: 8,
      className: 'you-line',
      onDone: () => {
        later(() => {
          if (!started) return;
          setMood(choice.mood);
          character.say(3.8);
          typeLine(choice.reply, {
            speed: 17,
            onDone: () => {
              const last = beatIndex === BEATS.length - 1;
              showContinue(last ? 'Let the night settle' : 'Let her continue');
            },
          });
        }, 620);
      },
    });
  }, 620);
}

function nextBeat() {
  if (phase !== 'waiting') return;
  if (character.dance.active) setDance(false);
  ambience.click();
  if (beatIndex >= BEATS.length - 1) {
    showEnding();
    return;
  }
  hideContinue();
  later(() => showBeat(beatIndex + 1), 220);
}

function setEndHearts() {
  const filled = Math.min(5, Math.round((spark / 6) * 5));
  endHearts.innerHTML = '';
  for (let i = 0; i < 5; i += 1) {
    const span = document.createElement('span');
    span.textContent = '♥';
    if (i < filled) span.classList.add('is-on');
    span.style.transitionDelay = `${i * 80}ms`;
    endHearts.appendChild(span);
  }
}

function showEnding() {
  phase = 'ending';
  setDance(false);
  hideChoices();
  hideContinue();
  stopTyping(true);
  const ending = endingFor(spark);
  endTitle.textContent = ending.title;
  endSubtitle.innerHTML = `<span></span> ${ending.subtitle.toUpperCase()} <span></span>`;
  endQuote.textContent = ending.quote;
  endNote.textContent = ending.note;
  setEndHearts();
  dialogue.classList.add('is-hidden');
  hud.classList.add('is-hidden');
  setCameraMode(spark >= 5 ? 'ending' : 'game');
  character.react(spark >= 5 ? 'soft' : 'nod');
  if (spark >= 5) {
    spawnHearts(character.headWorld, 8, 1.2);
    later(() => spawnHearts(character.headWorld, 5, 1), 500);
  }
  later(() => {
    endScreen.classList.remove('is-hidden');
    updateHeartsDisplay(false);
  }, 520);
}

function resetStory() {
  clearTimers();
  stopTyping(false);
  setDance(false);
  spark = 0;
  beatIndex = 0;
  currentChoice = null;
  phase = 'idle';
  updateHeartsDisplay(false);
  lineEl.textContent = '';
  choicesEl.innerHTML = '';
  choicesEl.classList.add('is-hidden');
  continueRow.classList.add('is-hidden');
  endScreen.classList.add('is-hidden');
  dialogue.classList.remove('is-hidden');
  hud.classList.remove('is-hidden');
  setCameraMode('game');
  character.react('sit');
  later(() => showBeat(0), 500);
}

function replay() {
  resetStory();
}

function startGame() {
  if (started) return;
  started = true;
  ambience.init();
  startScreen.classList.add('is-hidden');
  loadingEl.classList.add('is-hidden');
  hud.classList.remove('is-hidden');
  setCameraMode('game');
  cameraTransition = 0;
  character.react('sit');
  spawnHearts(character.headWorld, 3, 0.7);
  later(() => {
    dialogue.classList.remove('is-hidden');
    showBeat(0);
  }, 1400);
}

// ---------- Input ----------
let touchDragging = false;
let touchStartX = 0;
let touchStartY = 0;
let touchMoved = 0;

function updatePointer(clientX, clientY) {
  const w = window.visualViewport?.width || window.innerWidth;
  const h = window.visualViewport?.height || window.innerHeight;
  pointer.x = (clientX / w) * 2 - 1;
  pointer.y = -((clientY / h) * 2 - 1);
  character.setPointer(pointer.x, pointer.y);
}

window.addEventListener('pointermove', (event) => {
  if (event.pointerType === 'touch') {
    if (!touchDragging) return;
    touchMoved += Math.abs(event.clientX - touchStartX) + Math.abs(event.clientY - touchStartY);
    touchStartX = event.clientX;
    touchStartY = event.clientY;
    updatePointer(event.clientX, event.clientY);
    return;
  }
  updatePointer(event.clientX, event.clientY);
});

canvas.addEventListener('pointerdown', (event) => {
  if (event.pointerType !== 'touch') return;
  touchDragging = true;
  touchMoved = 0;
  touchStartX = event.clientX;
  touchStartY = event.clientY;
  updatePointer(event.clientX, event.clientY);
});

window.addEventListener('pointerup', (event) => {
  if (event.pointerType !== 'touch') return;
  touchDragging = false;
  // A tap (not a drag) is the mobile equivalent of clicking the scene.
  if (touchMoved < 14 && typing) stopTyping(true);
});

window.addEventListener('pointercancel', () => {
  touchDragging = false;
});

// Tapping the dialogue card finishes the current line without stealing taps
// from the choice buttons (choices only exist once typing has finished).
dialogue.addEventListener('pointerup', (event) => {
  if (event.target.closest('button')) return;
  if (typing) stopTyping(true);
});

window.addEventListener(
  'keydown',
  (event) => {
    if (!creditsModal.classList.contains('is-hidden')) {
      if (event.key === 'Escape') creditsModal.classList.add('is-hidden');
      return;
    }
    if (!started) return;
    if (event.key === 'Escape') {
      if (character.dance.active) {
        setDance(false);
        return;
      }
      creditsModal.classList.add('is-hidden');
      return;
    }
    if (typing && (event.key === ' ' || event.key === 'Enter')) {
      event.preventDefault();
      stopTyping(true);
      return;
    }
    if (event.key.toLowerCase() === 'd') {
      event.preventDefault();
      toggleDance();
      return;
    }
    if (phase === 'choosing' && /^[1-3]$/.test(event.key)) {
      const index = Number(event.key) - 1;
      if (BEATS[beatIndex].choices[index]) choose(index);
      return;
    }
    if (phase === 'waiting' && (event.key === ' ' || event.key === 'Enter')) {
      event.preventDefault();
      nextBeat();
    }
  },
  { passive: false },
);

startBtn.addEventListener('click', startGame);
continueBtn.addEventListener('click', nextBeat);
replayBtn.addEventListener('click', replay);

soundBtn.addEventListener('click', () => {
  const wasOn = soundBtn.classList.contains('sound-on');
  soundBtn.classList.toggle('sound-on', !wasOn);
  soundBtn.classList.toggle('sound-off', wasOn);
  soundBtn.setAttribute('aria-label', wasOn ? 'Turn sound on' : 'Turn sound off');
  ambience.setEnabled(!wasOn);
  if (!wasOn && character.dance.active) ambience.startDance();
});

let preDanceMood = '';
let preDanceDialogueHidden = true;

function setDance(on) {
  if (on) character.startDance();
  else character.stopDance();
  app.classList.toggle('is-dancing', on);
  danceBtn.classList.toggle('is-dancing', on);
  danceBtn.setAttribute('aria-pressed', String(on));
  danceBtn.setAttribute('aria-label', on ? 'Stop dancing' : 'Ask Maya to dance');
  if (on) {
    ambience.startDance();
    preDanceDialogueHidden = dialogue.classList.contains('is-hidden');
    preDanceMood = moodEl.textContent;
    if (!preDanceDialogueHidden) dialogue.classList.add('is-hidden');
    setCameraMode('dance');
    spawnHearts(character.headWorld, 2, 0.8);
  } else {
    ambience.stopDance();
    if (!preDanceDialogueHidden && phase !== 'ending' && phase !== 'idle') {
      dialogue.classList.remove('is-hidden');
      setMood(preDanceMood || 'amused');
    }
    if (phase !== 'ending' && phase !== 'idle') setCameraMode('game');
    preDanceMood = '';
  }
}

function toggleDance() {
  if (!started || phase === 'ending' || phase === 'idle') return false;
  const on = !character.dance.active;
  setDance(on);
  return on;
}

danceBtn.addEventListener('click', toggleDance);

function openCredits() {
  creditsModal.classList.remove('is-hidden');
}

for (const id of ['#credits-btn', '#credits-btn-2']) {
  document.querySelector(id)?.addEventListener('click', openCredits);
}
creditsClose.addEventListener('click', () => creditsModal.classList.add('is-hidden'));
creditsModal.addEventListener('click', (event) => {
  if (event.target === creditsModal) creditsModal.classList.add('is-hidden');
});

let resizeRaf = 0;
function handleResize() {
  resizeRaf = 0;
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.fov = w / h < 0.8 ? 42 : 38;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
  renderer.setSize(w, h);
  presets = cameraPresets();
}
function scheduleResize() {
  if (resizeRaf) return;
  resizeRaf = requestAnimationFrame(handleResize);
}
window.addEventListener('resize', scheduleResize);
window.addEventListener('orientationchange', () => setTimeout(scheduleResize, 140));
window.visualViewport?.addEventListener('resize', scheduleResize);

// Mouse users can still click the scene to skip typing.
canvas.addEventListener('click', () => {
  if (typing) stopTyping(true);
});

// ---------- Boot ----------
const clock = new THREE.Clock();
let elapsed = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;

  room.update(elapsed, dt);
  updateCamera(dt, elapsed);
  character.setLookTarget(camera.position);
  character.update(dt, elapsed, !isMobile || touchDragging);
  updateHearts(dt, elapsed);

  candleLight.intensity = 2.1 + Math.sin(elapsed * 12.3) * 0.22 + Math.sin(elapsed * 22.1) * 0.12;
  lampLight.intensity = 12.5 + Math.sin(elapsed * 2.1) * 0.45;
  bounceLight.intensity = 1.4 + Math.sin(elapsed * 1.2) * 0.15;

  renderer.render(scene, camera);
}

animate();

character
  .load((progress) => {
    loadingFill.style.width = `${Math.round(progress * 100)}%`;
  })
  .then(() => {
    loadingFill.style.width = '100%';
    updateHeartsDisplay(false);
    // Let the first frame settle behind the loading veil.
    later(() => {
      loadingEl.classList.add('is-hidden');
      startScreen.classList.remove('is-hidden');
    }, 520);
  })
  .catch((error) => {
    console.error(error);
    loadingEl.querySelector('p').textContent = 'could not load the scene';
    loadingFill.style.width = '100%';
    loadingFill.style.background = '#a65a5a';
  });

// Tiny debug handle for capture and QA. Opt-in with ?debug so normal play
// keeps its internals private.
if (new URLSearchParams(location.search).has('debug')) {
  window.__COUCH_TALK__ = {
  scene,
  camera,
  character,
  get spark() {
    return spark;
  },
  get phase() {
    return phase;
  },
  get beatIndex() {
    return beatIndex;
  },
  start: startGame,
  choose,
  nextBeat,
  reset: resetStory,
  dance(on = true) {
    setDance(!!on);
    return character.dance.active;
  },
  toggleDance,
  view(px, py, pz, lx, ly, lz, fov = 38) {
    cameraOverride = {
      pos: new THREE.Vector3(px, py, pz),
      look: new THREE.Vector3(lx, ly, lz),
    };
    camera.fov = fov;
    camera.updateProjectionMatrix();
  },
  freeView() {
    cameraOverride = null;
    camera.fov = innerWidth / innerHeight < 0.8 ? 42 : 38;
    camera.updateProjectionMatrix();
  },
  };
}
