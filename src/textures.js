import * as THREE from 'three';

function canvasTexture(width, height, draw, { repeat = null, nearest = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  draw(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  if (repeat) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeat[0], repeat[1]);
  }
  if (nearest) texture.magFilter = THREE.NearestFilter;
  return texture;
}

function rand(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function makeWoodTexture() {
  return canvasTexture(1024, 1024, (ctx, w, h) => {
    const rng = rand(7);
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#5a3928');
    grad.addColorStop(0.5, '#6b4632');
    grad.addColorStop(1, '#4a2d20');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const plankH = h / 6;
    for (let row = 0; row < 6; row += 1) {
      const y = row * plankH;
      ctx.fillStyle = `rgba(${20 + rng() * 30}, ${12 + rng() * 18}, ${8 + rng() * 12}, 0.16)`;
      ctx.fillRect(0, y, w, 2);
      ctx.fillStyle = 'rgba(255, 205, 160, 0.035)';
      ctx.fillRect(0, y + 2, w, 1);
      for (let i = 0; i < 90; i += 1) {
        const gx = rng() * w;
        const gy = y + rng() * plankH;
        const len = 12 + rng() * 90;
        ctx.strokeStyle = `rgba(${30 + rng() * 40}, ${18 + rng() * 20}, ${10 + rng() * 12}, ${0.05 + rng() * 0.12})`;
        ctx.lineWidth = 0.6 + rng() * 1.4;
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.bezierCurveTo(gx + len * 0.3, gy - 2, gx + len * 0.7, gy + 2, gx + len, gy);
        ctx.stroke();
      }
      const seamX = (row % 2 ? 0.32 : 0.78) * w;
      ctx.fillStyle = 'rgba(18, 10, 6, 0.3)';
      ctx.fillRect(seamX, y, 2, plankH);
    }
    const vignette = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.7);
    vignette.addColorStop(0, 'rgba(255,200,150,0.05)');
    vignette.addColorStop(1, 'rgba(0,0,0,0.18)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, w, h);
  }, { repeat: [2.2, 2.2] });
}

export function makeWallTexture() {
  return canvasTexture(768, 768, (ctx, w, h) => {
    const rng = rand(21);
    ctx.fillStyle = '#3a2733';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 14000; i += 1) {
      const a = rng() * 0.06;
      ctx.fillStyle = rng() > 0.5 ? `rgba(255,225,205,${a})` : `rgba(0,0,0,${a})`;
      ctx.fillRect(rng() * w, rng() * h, 1 + rng() * 2, 1 + rng() * 2);
    }
    for (let i = 0; i < 30; i += 1) {
      const x = rng() * w;
      const y = rng() * h;
      const r = 30 + rng() * 80;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(255,190,160,${0.025 + rng() * 0.02})`);
      g.addColorStop(1, 'rgba(255,190,160,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }, { repeat: [2, 1] });
}

export function makeRugTexture() {
  return canvasTexture(768, 640, (ctx, w, h) => {
    const rng = rand(33);
    ctx.fillStyle = '#b99277';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#c7a58a';
    ctx.fillRect(18, 18, w - 36, h - 36);
    ctx.strokeStyle = '#6f4b3f';
    ctx.lineWidth = 11;
    ctx.strokeRect(38, 38, w - 76, h - 76);
    ctx.strokeStyle = '#8f6754';
    ctx.lineWidth = 4;
    ctx.strokeRect(58, 58, w - 116, h - 116);

    const diamond = (cx, cy, s, color, lw = 3) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(cx, cy - s);
      ctx.lineTo(cx + s * 0.72, cy);
      ctx.lineTo(cx, cy + s);
      ctx.lineTo(cx - s * 0.72, cy);
      ctx.closePath();
      ctx.stroke();
    };
    diamond(w / 2, h / 2, 122, '#714d40', 5);
    diamond(w / 2, h / 2, 84, '#9b715a', 3);
    diamond(w / 2, h / 2, 44, '#5c4038', 3);
    for (let i = 0; i < 5; i += 1) {
      diamond(120 + i * 130, 118, 18, '#87604e', 2);
      diamond(120 + i * 130, h - 118, 18, '#87604e', 2);
    }
    for (let i = 0; i < 8000; i += 1) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,246,230,0.08)' : 'rgba(75,45,35,0.07)';
      ctx.fillRect(rng() * w, rng() * h, 1, 1);
    }
    const g = ctx.createRadialGradient(w / 2, h / 2, 30, w / 2, h / 2, w * 0.7);
    g.addColorStop(0, 'rgba(255,230,200,0.12)');
    g.addColorStop(1, 'rgba(60,35,28,0.18)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

export function makeBoucleTexture() {
  return canvasTexture(512, 512, (ctx, w, h) => {
    const rng = rand(45);
    ctx.fillStyle = '#8c5d56';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 17000; i += 1) {
      const v = rng();
      ctx.fillStyle = v > 0.55
        ? `rgba(255,220,200,${0.06 + rng() * 0.12})`
        : `rgba(45,18,22,${0.05 + rng() * 0.11})`;
      const x = rng() * w;
      const y = rng() * h;
      ctx.beginPath();
      ctx.arc(x, y, 0.7 + rng() * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }, { repeat: [3, 3] });
}

export function makeArtTexture() {
  return canvasTexture(640, 480, (ctx, w, h) => {
    ctx.fillStyle = '#d9c0a7';
    ctx.fillRect(0, 0, w, h);
    const rng = rand(59);
    const colors = ['#7b3f3a', '#c0745e', '#e0a878', '#344d47', '#1f3437', '#dcc9a9'];
    for (let i = 0; i < 8; i += 1) {
      ctx.fillStyle = colors[i % colors.length];
      ctx.globalAlpha = 0.65 + rng() * 0.3;
      if (rng() > 0.5) {
        ctx.beginPath();
        ctx.arc(rng() * w, rng() * h, 28 + rng() * 110, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.save();
        ctx.translate(rng() * w, rng() * h);
        ctx.rotate((rng() - 0.5) * 1.4);
        ctx.fillRect(-rng() * 120, -rng() * 30, 40 + rng() * 170, 18 + rng() * 50);
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(40,25,22,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w * 0.14, h * 0.74);
    ctx.bezierCurveTo(w * 0.3, h * 0.48, w * 0.58, h * 0.62, w * 0.88, h * 0.24);
    ctx.stroke();
    ctx.fillStyle = 'rgba(40,25,22,0.6)';
    ctx.font = 'italic 21px Georgia';
    ctx.fillText('stay a little longer', w * 0.08, h * 0.92);
    // Canvas grain
    for (let i = 0; i < 5000; i += 1) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)';
      ctx.fillRect(rng() * w, rng() * h, 1, 1);
    }
  });
}

export function makeCityTexture() {
  return canvasTexture(640, 900, (ctx, w, h) => {
    const rng = rand(91);
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#101b31');
    sky.addColorStop(0.46, '#23304a');
    sky.addColorStop(0.72, '#4e3444');
    sky.addColorStop(1, '#8a4e42');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Moon glow
    const moon = ctx.createRadialGradient(w * 0.76, h * 0.18, 2, w * 0.76, h * 0.18, 130);
    moon.addColorStop(0, 'rgba(255,241,207,0.95)');
    moon.addColorStop(0.08, 'rgba(255,229,180,0.8)');
    moon.addColorStop(1, 'rgba(255,200,130,0)');
    ctx.fillStyle = moon;
    ctx.fillRect(0, 0, w, h);
    ctx.beginPath();
    ctx.arc(w * 0.76, h * 0.18, 31, 0, Math.PI * 2);
    ctx.fillStyle = '#fff0cf';
    ctx.fill();

    // Distant buildings
    for (let layer = 0; layer < 3; layer += 1) {
      const base = h * (0.8 - layer * 0.04);
      const alpha = 0.28 + layer * 0.2;
      ctx.fillStyle = `rgba(${20 + layer * 8}, ${25 + layer * 8}, ${40 + layer * 8}, ${alpha})`;
      let x = -20;
      while (x < w + 20) {
        const bw = 30 + rng() * 70;
        const bh = 80 + rng() * 260;
        ctx.fillRect(x, base - bh, bw, bh + 200);
        for (let wy = 0; wy < bh - 20; wy += 18) {
          for (let wx = 5; wx < bw - 6; wx += 13) {
            if (rng() > 0.72) {
              ctx.fillStyle = rng() > 0.45 ? 'rgba(255,196,124,0.55)' : 'rgba(184,210,255,0.4)';
              ctx.fillRect(x + wx, base - bh + wy, 4, 3);
            }
          }
        }
        ctx.fillStyle = `rgba(${20 + layer * 8}, ${25 + layer * 8}, ${40 + layer * 8}, ${alpha})`;
        x += bw + 5;
      }
    }

    // Warm bokeh
    const bokeh = [
      [w * 0.16, h * 0.6, 42, 'rgba(255,170,90,0.34)'],
      [w * 0.32, h * 0.67, 28, 'rgba(255,205,130,0.28)'],
      [w * 0.56, h * 0.58, 56, 'rgba(255,145,95,0.2)'],
      [w * 0.84, h * 0.63, 34, 'rgba(170,205,255,0.18)'],
      [w * 0.7, h * 0.73, 68, 'rgba(255,180,110,0.17)'],
      [w * 0.06, h * 0.75, 60, 'rgba(255,130,90,0.16)'],
      [w * 0.44, h * 0.79, 44, 'rgba(255,210,160,0.2)'],
    ];
    for (const [x, y, r, color] of bokeh) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(0.65, color.replace(/[\d.]+\)$/, '0.1)'));
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }

    // Rain streaks
    for (let i = 0; i < 150; i += 1) {
      ctx.strokeStyle = `rgba(190,215,255,${0.05 + rng() * 0.13})`;
      ctx.lineWidth = 1 + rng();
      const x = rng() * w;
      const y = rng() * h;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 6, y + 20 + rng() * 40);
      ctx.stroke();
    }
  });
}

export function makeSheerTexture() {
  return canvasTexture(256, 512, (ctx, w, h) => {
    const rng = rand(77);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,244,235,0.15)';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 120; i += 1) {
      ctx.strokeStyle = `rgba(255,250,245,${0.04 + rng() * 0.08})`;
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(i * 2.2, 0);
      ctx.lineTo(i * 2.2 + 4, h);
      ctx.stroke();
    }
  }, { repeat: [1, 1] });
}

export function makeHeartTexture() {
  return canvasTexture(128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2 + 5);
    ctx.scale(1.25, 1.25);
    const g = ctx.createRadialGradient(-8, -14, 2, 0, 0, 48);
    g.addColorStop(0, 'rgba(255,242,225,0.98)');
    g.addColorStop(0.25, 'rgba(255,166,156,0.95)');
    g.addColorStop(1, 'rgba(218,86,102,0.15)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.bezierCurveTo(-34, -8, -27, -40, -2, -27);
    ctx.bezierCurveTo(0, -26, 0, -26, 2, -27);
    ctx.bezierCurveTo(27, -40, 34, -8, 0, 18);
    ctx.fill();
    ctx.restore();
  });
}

export function makeGlowTexture() {
  return canvasTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,236,196,1)');
    g.addColorStop(0.18, 'rgba(255,198,128,0.78)');
    g.addColorStop(0.5, 'rgba(255,154,92,0.2)');
    g.addColorStop(1, 'rgba(255,130,70,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}
