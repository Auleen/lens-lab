export const W = 1280, H = 800;

function rng(s) {
  return () => {
    s |= 0;
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const gray = v => {
  const g = Math.max(0, Math.min(255, Math.round(v * 255)));
  return `rgb(${g},${g},${g})`;
};

const lg = (x0, y0, x1, y1, st) => c => {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  st.forEach(([o, k]) => g.addColorStop(o, k));
  return g;
};

const rg = (x0, y0, r0, x1, y1, r1, st) => c => {
  const g = c.createRadialGradient(x0, y0, r0, x1, y1, r1);
  st.forEach(([o, k]) => g.addColorStop(o, k));
  return g;
};

function mk(fn) {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const d = c.cloneNode();
  const a = c.getContext("2d"), b = d.getContext("2d");

  // Fill path on both color (a) and depth (b). Pass dep=null to paint color-only (e.g. shadows/highlights)
  const P = (f, col, dep, alpha = 1) => {
    a.save();
    a.globalAlpha = alpha;
    a.fillStyle = typeof col === "function" ? col(a) : col;
    a.beginPath();
    f(a);
    a.fill();
    a.restore();

    if (dep !== null && dep !== undefined) {
      b.save();
      b.fillStyle = typeof dep === "function" ? dep(b) : gray(dep);
      b.beginPath();
      f(b);
      b.fill();
      b.restore();
    }
  };

  // Stroke helper
  const S = (f, col, lw, dep, alpha = 1) => {
    a.save();
    a.globalAlpha = alpha;
    a.strokeStyle = typeof col === "function" ? col(a) : col;
    a.lineWidth = lw;
    a.lineCap = "round";
    a.lineJoin = "round";
    a.beginPath();
    f(a);
    a.stroke();
    a.restore();

    if (dep !== null && dep !== undefined) {
      b.save();
      b.strokeStyle = typeof dep === "function" ? dep(b) : gray(dep);
      b.lineWidth = lw;
      b.lineCap = "round";
      b.beginPath();
      f(b);
      b.stroke();
      b.restore();
    }
  };

  fn(P, S);
  return { c, d };
}

// 1. ALPINE LAKE AT GOLDEN HOUR
function lake(P, S) {
  const r = rng(7);
  // Rich twilight-to-gold sky
  P(c => c.rect(0, 0, W, 520), lg(0, 0, 0, 520, [[0, "#142447"], [0.45, "#6b537a"], [0.8, "#d97b54"], [1, "#ffcf87"]]), 1);
  // Atmospheric sun halo & crisp solar disc
  P(c => c.arc(870, 390, 320, 0, 7), rg(870, 390, 10, 870, 390, 320, [[0, "rgba(255,244,200,.9)"], [0.35, "rgba(255,180,110,.35)"], [1, "rgba(255,150,100,0)"]]), 1);
  P(c => c.arc(870, 390, 36, 0, 7), "#fffbe6", 1);

  // Subtle high-altitude clouds
  for (let i = 0; i < 6; i++) {
    const cx = 120 + i * 210, cy = 140 + (i % 3) * 45;
    P(c => c.ellipse(cx, cy, 130 + r() * 60, 12, 0, 0, 7), "rgba(255, 195, 150, 0.22)", 1);
  }

  // Jagged layered mountain ridges with sunlit rims
  const ridge = (base, amp, seed, col, rimCol, d) => {
    const pts = [];
    for (let x = 0; x <= W; x += 6) {
      const n = Math.abs(Math.sin(x * 0.005 + seed)) * 0.6 + Math.abs(Math.sin(x * 0.015 + seed * 2.3)) * 0.28 + Math.sin(x * 0.04 + seed) * 0.12;
      pts.push([x, base - amp * n]);
    }
    P(c => {
      c.moveTo(0, 525);
      pts.forEach(([x, y]) => c.lineTo(x, y));
      c.lineTo(W, 525);
    }, col, d);
    S(c => pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))), rimCol, 2.5, null, 0.45);
  };
  ridge(435, 135, 0.4, "#695478", "#ffb884", 0.96);
  ridge(465, 110, 1.9, "#483d63", "#e89874", 0.88);
  ridge(495, 80, 3.5, "#2b2a4a", "#9c6d6b", 0.78);
  ridge(518, 45, 5.1, "#181d36", "#5e4c5e", 0.68);

  // Lake water reflecting sky + depth gradient
  P(c => c.rect(0, 520, W, 280), lg(0, 520, 0, 800, [[0, "#f5b57a"], [0.18, "#8c617d"], [0.55, "#283559"], [1, "#0d152b"]]), lg(0, 520, 0, 800, [[0, gray(0.65)], [1, gray(0.08)]]));

  // Shimmering sun reflection path on water
  for (let i = 0; i < 28; i++) {
    const t = i / 28;
    const y = 526 + Math.pow(t, 1.45) * 260;
    const w = 18 + t * 140 + (r() - 0.5) * 30;
    const x = 870 + (r() - 0.5) * (10 + t * 50);
    P(c => c.ellipse(x, y, w, 1.5 + t * 3.5, 0, 0, 7), "#ffecc2", null, 0.65 - t * 0.35);
  }

  // Boat silhouette at focus point (~0.68, 0.5 -> x:870, y:540)
  P(c => { c.moveTo(825, 542); c.lineTo(895, 542); c.lineTo(882, 554); c.lineTo(835, 554); }, "#101424", 0.48);
  P(c => c.ellipse(855, 535, 6, 9, 0, 0, 7), "#101424", 0.48);
  S(c => { c.moveTo(855, 538); c.lineTo(875, 560); }, "#101424", 2, 0.48);

  // Detailed tiered evergreens framing left & right
  const pine = (x, y, s, d) => {
    P(c => c.rect(x - 6 * s, y - 50 * s, 12 * s, 55 * s), "#090e17", d);
    for (let k = 0; k < 7; k++) {
      const w = (24 + k * 15) * s, ty = y - (340 - k * 44) * s, h = 75 * s;
      P(c => {
        c.moveTo(x, ty);
        c.lineTo(x - w, ty + h);
        c.lineTo(x - w * 0.35, ty + h * 0.82);
        c.lineTo(x, ty + h * 0.95);
        c.lineTo(x + w * 0.35, ty + h * 0.82);
        c.lineTo(x + w, ty + h);
      }, "#0b131f", d);
      // Warm rim light on sun-facing edge
      S(c => { c.moveTo(x, ty); c.lineTo(x + w, ty + h); }, "#4a3b47", 1.5 * s, null, 0.5);
    }
  };
  pine(240, 795, 0.72, 0.24);
  pine(1030, 795, 0.75, 0.22);
  pine(95, 810, 1.15, 0.10);
  pine(1185, 810, 1.2, 0.08);

  // Foreground reeds
  for (let i = 0; i < 160; i++) {
    const x = r() * W, h = 35 + r() * 95, bend = (r() - 0.5) * 35;
    S(c => { c.moveTo(x, H); c.quadraticCurveTo(x + bend * 0.4, H - h * 0.5, x + bend, H - h); }, i % 2 ? "#081214" : "#122124", 2 + r() * 2, 0.03);
  }
}

// 2. BOKEH NIGHT PORTRAIT
function portrait(P, S) {
  const r = rng(11);
  // Deep moody night gradient
  P(c => c.rect(0, 0, W, H), lg(0, 0, 0, H, [[0, "#090d24"], [0.6, "#1f1838"], [1, "#382245"]]), 1);

  // Distant city skyline
  for (let i = 0; i < 12; i++) {
    const x = i * 115 - 20, w = 95 + r() * 45, h = 220 + r() * 290;
    P(c => c.rect(x, H - h, w, h), "#101329", 0.92);
    for (let wy = H - h + 20; wy < H - 120; wy += 26) {
      for (let wx = x + 12; wx < x + w - 14; wx += 22) {
        if (r() > 0.55) P(c => c.rect(wx, wy, 7, 11), r() > 0.3 ? "#ffcf75" : "#7ad7ff", 0.92, 0.55);
      }
    }
  }

  // Layered bokeh orbs (soft outer halo + bright core)
  const pal = ["#ffd27d", "#6be4ff", "#ff85b8", "#fff0c2", "#b388ff"];
  for (let i = 0; i < 75; i++) {
    const x = r() * W, y = 40 + r() * 680, rad = 10 + r() * 28, col = pal[i % pal.length], d = 0.82 + r() * 0.16;
    P(c => c.arc(x, y, rad, 0, 7), col, d, 0.18);
    P(c => c.arc(x, y, rad * 0.72, 0, 7), col, null, 0.25);
  }

  const D = 0.28; // Subject depth
  // Back hair volume
  P(c => c.ellipse(640, 410, 148, 195, 0, 0, 7), "#1c100d", D + 0.02);

  // Shoulders & tailored coat with rim light
  P(c => c.ellipse(640, 840, 310, 230, 0, 0, 7), "#1e2942", D + 0.01);
  S(c => c.ellipse(640, 840, 310, 230, 0, Math.PI * 1.12, Math.PI * 1.88), "#8ad8ff", 5, null, 0.55);
  // Lapels & inner blouse
  P(c => { c.moveTo(560, 625); c.lineTo(640, 780); c.lineTo(720, 625); }, "#e6dfd5", D + 0.01);

  // Neck + chin cast shadow
  P(c => c.rect(596, 480, 88, 145), "#c98b6d", D + 0.01);
  P(c => c.ellipse(640, 505, 52, 26, 0, 0, 7), "#8f5842", null, 0.65);

  // Face oval with warm key light (left) & cool fill (right)
  P(c => c.ellipse(640, 385, 102, 134, 0, 0, 7), lg(540, 340, 740, 440, [[0, "#f2bfa0"], [0.55, "#dfa080"], [1, "#a86e58"]]), D);

  // Eyes (whites, iris, pupil, specular catchlight, lashes)
  for (const dx of [-40, 40]) {
    P(c => c.ellipse(640 + dx, 382, 18, 9.5, 0, 0, 7), "#f7f4f0", D);
    P(c => c.arc(640 + dx, 382, 8, 0, 7), "#422b1d", D);
    P(c => c.arc(640 + dx, 382, 3.8, 0, 7), "#0a0808", D);
    P(c => c.arc(640 + dx - 2.5, 379.5, 2, 0, 7), "#ffffff", null);
    S(c => c.ellipse(640 + dx, 382, 19, 10, 0, Math.PI * 1.08, Math.PI * 1.92), "#1a0f0c", 3, D);
    S(c => { c.moveTo(640 + dx - 22, 362); c.quadraticCurveTo(640 + dx, 354, 640 + dx + 22, 361); }, "#261510", 4.5, D);
  }

  // Nose bridge highlight & shadow
  P(c => { c.moveTo(640, 385); c.lineTo(632, 434); c.lineTo(646, 436); }, "#c28267", null, 0.55);
  S(c => { c.moveTo(638, 388); c.lineTo(636, 430); }, "#ffdec9", 2.5, null, 0.5);

  // Sculpted lips (upper lip darker, lower lip fuller with highlight)
  P(c => { c.moveTo(612, 472); c.quadraticCurveTo(640, 463, 668, 472); c.quadraticCurveTo(640, 476, 612, 472); }, "#9e3b3b", D);
  P(c => { c.moveTo(614, 472); c.quadraticCurveTo(640, 490, 666, 472); }, "#c75654", D);
  P(c => c.ellipse(640, 478, 12, 2.5, 0, 0, 7), "#f2a29b", null, 0.6);

  // Sweeping hair framing face + warm rim strand
  P(c => {
    c.moveTo(535, 390);
    c.bezierCurveTo(525, 240, 640, 220, 665, 255);
    c.bezierCurveTo(610, 285, 555, 330, 542, 460);
  }, "#24130f", D - 0.01);
  P(c => {
    c.moveTo(745, 390);
    c.bezierCurveTo(755, 240, 650, 220, 635, 255);
    c.bezierCurveTo(685, 285, 725, 335, 738, 465);
  }, "#24130f", D - 0.01);
  S(c => c.ellipse(640, 370, 146, 175, 0, -0.4, 0.45), "#ffb870", 3, null, 0.5);

  // Out-of-focus foreground foliage framing corners
  for (let i = 0; i < 14; i++) {
    P(c => c.ellipse(40 + (i % 4) * 35, 680 + i * 12, 65, 22, -0.4 + (i % 3) * 0.2, 0, 7), i % 2 ? "#133324" : "#1e4d36", 0.04);
    P(c => c.ellipse(1240 - (i % 4) * 35, 670 + i * 12, 65, 22, 0.4 - (i % 3) * 0.2, 0, 7), i % 2 ? "#133324" : "#1e4d36", 0.04);
  }
}

// 3. SUN-DAPPLED WOODLAND FOREST
function forest(P, S) {
  const r = rng(21);
  // Misty canopy background
  P(c => c.rect(0, 0, W, H), lg(0, 0, 0, H, [[0, "#b8d8be"], [0.45, "#5c8263"], [1, "#182b1e"]]), 1);

  // Volumetric god-rays slanting through trees
  for (let i = 0; i < 5; i++) {
    const x = 320 + i * 165;
    P(c => { c.moveTo(x, 0); c.lineTo(x + 120, 0); c.lineTo(x + 340, H); c.lineTo(x + 140, H); }, lg(0, 0, 0, H, [[0, "rgba(255,250,210,0.22)"], [1, "rgba(255,250,210,0)"]]), null);
  }

  // Mossy forest floor
  P(c => c.rect(0, 565, W, 235), lg(0, 565, 0, H, [[0, "#5c7a44"], [0.45, "#334d29"], [1, "#132112"]]), lg(0, 565, 0, H, [[0, gray(0.65)], [1, gray(0.06)]]));

  // Distant atmospheric trees (high depth)
  for (let i = 0; i < 18; i++) {
    const x = r() * W, w = 14 + r() * 18;
    P(c => c.rect(x, 0, w, 585), "#46664f", 0.78 + r() * 0.15, 0.55);
  }

  // Sunlit forest clearing & fallen log at focus point (~0.55, 0.65 -> x:704, y:520)
  P(c => c.ellipse(704, 625, 220, 38, 0, 0, 7), "#9ec274", null, 0.45);
  P(c => c.ellipse(704, 615, 130, 18, 0, 0, 7), "#1b2916", null, 0.6); // Log shadow
  P(c => { c.moveTo(575, 615); c.lineTo(830, 595); c.lineTo(835, 618); c.lineTo(578, 632); }, lg(0, 595, 0, 632, [[0, "#6e5641"], [1, "#33251a"]]), 0.35);

  // Midground & foreground detailed trees with bark shading + leafy clusters
  for (let i = 0; i < 14; i++) {
    const t = i / 13;
    const d = 0.58 - t * 0.5;
    const x = (i * 197 + 60) % W;
    const w = 22 + t * 54;
    const base = 580 + t * 220;
    P(c => c.rect(x - w / 2, 0, w, base), lg(x - w / 2, 0, x + w / 2, 0, [[0, "#4f3f31"], [0.4, "#33271e"], [1, "#17110d"]]), d);
    // Foliage canopy clusters
    for (let k = 0; k < 4; k++) {
      P(c => c.ellipse(x + (k - 1.5) * w * 0.9, 60 + k * 45, w * 1.9, 55, 0, 0, 7), k % 2 ? "#244f32" : "#3a6e42", d);
    }
  }

  // Foreground ferns & wildflowers
  for (let i = 0; i < 90; i++) {
    const x = r() * W, y = 635 + r() * 165, s = 0.6 + (y - 635) / 165;
    const d = Math.max(0.03, 0.25 - s * 0.2);
    S(c => { c.moveTo(x, y); c.quadraticCurveTo(x - 22 * s, y - 28 * s, x - 42 * s, y - 14 * s); }, "#4b7536", 3 * s, d);
    S(c => { c.moveTo(x, y); c.quadraticCurveTo(x + 22 * s, y - 28 * s, x + 42 * s, y - 14 * s); }, "#639444", 3 * s, d);
    if (i % 5 === 0) P(c => c.arc(x, y - 26 * s, 3.5 * s, 0, 7), "#fff099", d);
  }
}

// 4. RAINY CYBER/NEON NIGHT STREET
function street(P, S) {
  const r = rng(31);
  // Deep indigo sky + wet asphalt with specular reflections
  P(c => c.rect(0, 0, W, 535), lg(0, 0, 0, 535, [[0, "#0d1326"], [0.65, "#232947"], [1, "#181a29"]]), 1);
  P(c => c.rect(0, 535, W, 265), lg(0, 535, 0, H, [[0, "#1d2130"], [1, "#07080d"]]), lg(0, 535, 0, H, [[0, gray(0.55)], [1, gray(0.05)]]));

  // Perspective building facades
  for (let i = 0; i < 10; i++) {
    const x = i * 138 - 30, w = 128, h = 290 + (i % 3) * 95, d = 0.72 + (i % 3) * 0.06;
    P(c => c.rect(x, 535 - h, w, h), i % 2 ? "#181c2e" : "#22253b", d);
    for (let y = 535 - h + 24; y < 495; y += 38) {
      for (let xx = x + 16; xx < x + w - 18; xx += 32) {
        const lit = (xx + y + i) % 5 === 0;
        P(c => c.rect(xx, y, 18, 22), lit ? "#ffbe5c" : "#29324d", d - 0.02);
      }
    }
  }

  // Glowing neon signs + matching vertical puddle reflections on wet road
  const signs = [
    [180, 310, 95, 34, "#ff3b7f"],
    [410, 260, 120, 40, "#38d6ff"],
    [820, 290, 110, 36, "#ffb84d"],
    [1040, 245, 90, 45, "#5effa1"],
  ];
  signs.forEach(([sx, sy, sw, sh, col]) => {
    P(c => c.ellipse(sx + sw / 2, sy + sh / 2, sw * 1.1, sh * 1.4, 0, 0, 7), col, null, 0.22);
    P(c => c.rect(sx, sy, sw, sh), col, 0.65);
    // Wet street reflection streak
    for (let k = 0; k < 10; k++) {
      const ry = 555 + k * 23;
      P(c => c.ellipse(sx + sw / 2 + (k % 2 ? 6 : -6), ry, sw * 0.45, 3.5, 0, 0, 7), col, null, 0.32 - k * 0.025);
    }
  });

  // Lane markings
  for (let i = 0; i < 6; i++) {
    const y = 550 + i * 42, w = 25 + i * 18;
    P(c => c.ellipse(640, y, w, 2 + i * 0.7, 0, 0, 7), "#8f96ab", null, 0.35);
  }

  // Subject: Pedestrian with umbrella at focus point (~0.48, 0.68 -> x:614, y:544)
  const ux = 614, uy = 544, ud = 0.22;
  P(c => c.ellipse(ux, uy + 165, 65, 14, 0, 0, 7), "#040508", null, 0.75); // Contact shadow
  // Legs & trench coat
  P(c => c.rect(ux - 14, uy + 85, 11, 78), "#151926", ud);
  P(c => c.rect(ux + 4, uy + 85, 11, 78), "#151926", ud);
  P(c => { c.moveTo(ux - 22, uy + 15); c.lineTo(ux + 22, uy + 15); c.lineTo(ux + 30, uy + 98); c.lineTo(ux - 30, uy + 98); }, "#2e3952", ud);
  // Head & warm rim light from neon
  P(c => c.arc(ux, uy, 16, 0, 7), "#d49b7d", ud);
  S(c => c.arc(ux, uy, 16, -1.2, 1.2), "#ff6b9d", 2.5, null, 0.8);
  // Umbrella canopy + shaft
  S(c => { c.moveTo(ux + 12, uy + 35); c.lineTo(ux + 12, uy - 55); }, "#cfd8e3", 2.5, ud);
  P(c => c.ellipse(ux + 10, uy - 45, 78, 34, -0.08, Math.PI, 2 * Math.PI), lg(ux - 60, uy - 75, ux + 80, uy - 40, [[0, "#ff4d88"], [1, "#6b1d3f"]]), ud - 0.01);

  // Diagonal rain streaks
  for (let i = 0; i < 110; i++) {
    const rx = r() * W, ry = r() * H;
    S(c => { c.moveTo(rx, ry); c.lineTo(rx - 6, ry + 22); }, "#b8d8ff", 1.2, null, 0.25);
  }
}

// 5. BOTANICAL MACRO BLOSSOM
function macro(P, S) {
  const r = rng(41);
  // Creamy out-of-focus garden bokeh backdrop
  P(c => c.rect(0, 0, W, H), lg(0, 0, W, H, [[0, "#2c4033"], [0.5, "#597856"], [1, "#1e2e22"]]), 1);
  for (let i = 0; i < 24; i++) {
    P(c => c.arc(r() * W, r() * H, 35 + r() * 75, 0, 7), i % 2 ? "#9ec47c" : "#f5d793", 0.9, 0.14);
  }

  // Soft background leaf
  P(c => c.ellipse(420, 660, 440, 290, -0.25, 0, 7), lg(200, 450, 650, 800, [[0, "#68a357"], [1, "#1e4225"]]), 0.45);
  // Stem
  S(c => { c.moveTo(715, 410); c.quadraticCurveTo(660, 620, 560, 820); }, "#3e6e35", 16, 0.12);

  // Focus flower at (~0.56, 0.49 -> x:716, y:392)
  const fx = 716, fy = 392;
  // Back ring of 8 petals (slightly darker for depth)
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + 0.2;
    P(c => {
      c.save();
      c.translate(fx, fy);
      c.rotate(a);
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(65, -75, 195, -65, 225, 0);
      c.bezierCurveTo(195, 65, 65, 75, 0, 0);
      c.fill();
      c.restore();
    }, "#d96682", 0.05);
  }

  // Front ring of 8 translucent veined petals
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const vx = fx + Math.cos(a) * 185, vy = fy + Math.sin(a) * 185;
    P(c => {
      c.save();
      c.translate(fx, fy);
      c.rotate(a);
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(60, -68, 180, -58, 210, 0);
      c.bezierCurveTo(180, 58, 60, 68, 0, 0);
      c.fill();
      c.restore();
    }, lg(fx, fy, vx, vy, [[0, "#a83250"], [0.35, "#f58ca6"], [0.85, "#ffdbe4"], [1, "#fff2f5"]]), 0.03);
    // Delicate center vein
    S(c => { c.moveTo(fx + Math.cos(a) * 35, fy + Math.sin(a) * 35); c.lineTo(fx + Math.cos(a) * 175, fy + Math.sin(a) * 175); }, "#c94b6b", 1.5, null, 0.35);
  }

  // Golden stamen crown + pollen anthers
  P(c => c.arc(fx, fy, 42, 0, 7), rg(fx - 10, fy - 10, 5, fx, fy, 44, [[0, "#ffe875"], [0.7, "#d98a1c"], [1, "#7a4408"]]), 0.01);
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI * 2) / 24, rad = 46 + (i % 3) * 10;
    const px = fx + Math.cos(a) * rad, py = fy + Math.sin(a) * rad;
    S(c => { c.moveTo(fx + Math.cos(a) * 30, fy + Math.sin(a) * 30); c.lineTo(px, py); }, "#f7d468", 1.8, 0.01);
    P(c => c.ellipse(px, py, 5, 3, a, 0, 7), "#ffea70", 0.01);
  }

  // Dewdrops with specular highlight
  [[620, 320, 8], [810, 440, 10], [670, 480, 6]].forEach(([dx, dy, dr]) => {
    P(c => c.arc(dx, dy, dr, 0, 7), "rgba(255,255,255,0.35)", 0.02);
    P(c => c.arc(dx - dr * 0.3, dy - dr * 0.3, dr * 0.3, 0, 7), "#ffffff", null);
  });
}

// 6. MODERNIST MUSEUM ARCHITECTURE
function architecture(P, S) {
  // Crisp azure sky
  P(c => c.rect(0, 0, W, 560), lg(0, 0, 0, 560, [[0, "#3b7ab8"], [0.65, "#8ec2e6"], [1, "#dcebf5"]]), 1);
  // Plaza & reflecting pool
  P(c => c.rect(0, 560, W, 145), lg(0, 560, 0, 705, [[0, "#d9d2c5"], [1, "#b8b0a2"]]), lg(0, 560, 0, 705, [[0, gray(0.6)], [1, gray(0.28)]]));
  P(c => c.rect(0, 705, W, 95), lg(0, 705, 0, H, [[0, "#4e7999"], [1, "#1e374d"]]), lg(0, 705, 0, H, [[0, gray(0.28)], [1, gray(0.08)]]));

  // Background glass tower
  P(c => c.rect(760, 140, 360, 420), lg(760, 140, 1120, 560, [[0, "#5b829e"], [1, "#2c4659"]]), 0.72);
  for (let y = 165; y < 540; y += 34) {
    S(c => { c.moveTo(760, y); c.lineTo(1120, y); }, "#9ec7e0", 1.5, 0.72, 0.45);
  }

  // Main cantilevered concrete wing (sunlit front, shaded underside)
  P(c => { c.moveTo(110, 560); c.lineTo(440, 185); c.lineTo(860, 560); }, "#ebe6dc", 0.36);
  // Deep architectural shadow under overhang
  P(c => { c.moveTo(440, 260); c.lineTo(790, 560); c.lineTo(440, 560); }, "#6b6862", 0.42);
  // Recessed glass atrium
  P(c => c.rect(470, 365, 290, 195), lg(470, 365, 760, 560, [[0, "#1f3a4d"], [1, "#4d7c99"]]), 0.44);
  for (let x = 510; x < 750; x += 48) {
    S(c => { c.moveTo(x, 365); c.lineTo(x, 560); }, "#a8d2eb", 2, 0.44, 0.5);
  }

  // Plaza cast shadow & scale pedestrian silhouettes
  P(c => { c.moveTo(110, 560); c.lineTo(860, 560); c.lineTo(960, 635); c.lineTo(220, 635); }, "#8c8478", null, 0.5);
  [[576, 560, 0.35], [610, 565, 0.34], [340, 595, 0.26]].forEach(([px, py, pd]) => {
    P(c => c.ellipse(px, py, 14, 3, 0, 0, 7), "#4a453e", null, 0.6);
    P(c => c.rect(px - 4, py - 34, 8, 24), "#1f242b", pd);
    P(c => c.arc(px, py - 40, 4.5, 0, 7), "#1f242b", pd);
  });

  // Water reflection of the white triangle museum
  P(c => { c.moveTo(110, 705); c.lineTo(860, 705); c.lineTo(440, 800); }, "#89aec7", null, 0.35);
}

// 7. TROPICAL TURQUOISE COVE
function beach(P, S) {
  const r = rng(61);
  // Warm tropical sky
  P(c => c.rect(0, 0, W, 460), lg(0, 0, 0, 460, [[0, "#3a98c9"], [0.65, "#9cd9e6"], [1, "#fff0cc"]]), 1);
  // Distant volcanic headland
  P(c => { c.moveTo(0, 460); c.quadraticCurveTo(210, 385, 460, 460); }, "#6e969e", 0.9);

  // Turquoise-to-cerulean ocean
  P(c => c.rect(0, 460, W, 175), lg(0, 460, 0, 635, [[0, "#1d7a99"], [0.55, "#36b5b0"], [1, "#7ae0cf"]]), lg(0, 460, 0, 635, [[0, gray(0.85)], [1, gray(0.45)]]));

  // Wet & dry golden sand
  P(c => { c.moveTo(0, 600); c.quadraticCurveTo(640, 560, W, 625); c.lineTo(W, H); c.lineTo(0, H); }, lg(0, 580, 0, H, [[0, "#c9a36b"], [0.22, "#f2d69e"], [1, "#d9b477"]]), lg(0, 580, 0, H, [[0, gray(0.48)], [1, gray(0.08)]]));

  // Foamy curling wave crest
  S(c => { c.moveTo(0, 595); c.quadraticCurveTo(640, 555, W, 620); }, "#ffffff", 9, 0.45, 0.85);
  S(c => { c.moveTo(0, 608); c.quadraticCurveTo(640, 568, W, 632); }, "#ffffff", 4, 0.44, 0.5);

  // Outrigger boat & palm tree at focus (~0.65, 0.58 -> x:832, y:464)
  // Leaning coconut palm on right
  S(c => { c.moveTo(1060, 660); c.quadraticCurveTo(990, 470, 910, 330); }, "#594331", 18, 0.25);
  for (let i = 0; i < 7; i++) {
    const a = -2.6 + i * 0.72;
    S(c => { c.moveTo(910, 330); c.quadraticCurveTo(910 + Math.cos(a) * 95, 310 + Math.sin(a) * 55, 910 + Math.cos(a) * 165, 345 + Math.sin(a) * 95); }, i % 2 ? "#2d6b38" : "#448c46", 9, 0.24);
  }
  // Wooden skiff on shoreline
  P(c => c.ellipse(815, 585, 58, 12, -0.06, 0, 7), "#8c5230", 0.34);
  P(c => c.ellipse(815, 582, 48, 8, -0.06, 0, 7), "#d99b66", 0.34);

  // Seashells & pebbles on sand
  for (let i = 0; i < 65; i++) {
    const x = r() * W, y = 635 + r() * 160;
    P(c => c.ellipse(x, y, 3 + r() * 4, 2 + r() * 2, r() * 3, 0, 7), i % 2 ? "#fff3db" : "#a88254", 0.1 + r() * 0.25);
  }
}

// 8. SAHARAN SAND DUNES
function desert(P, S) {
  const r = rng(71);
  // Blazing cobalt-to-amber sky
  P(c => c.rect(0, 0, W, 520), lg(0, 0, 0, 520, [[0, "#2c6ea3"], [0.55, "#8ec0d6"], [1, "#fae0ad"]]), 1);
  P(c => c.arc(920, 230, 58, 0, 7), "#fff8d6", 1);

  // Far dunes
  P(c => { c.moveTo(0, 490); c.quadraticCurveTo(380, 410, 780, 485); c.quadraticCurveTo(1050, 430, W, 475); c.lineTo(W, H); c.lineTo(0, H); }, "#d99f5b", 0.85);

  // S-curved sculpted foreground dune with crisp light/shadow ridge split!
  // Shadow side (left)
  P(c => { c.moveTo(0, 520); c.bezierCurveTo(360, 440, 620, 560, 920, 475); c.lineTo(760, H); c.lineTo(0, H); }, lg(0, 460, 800, H, [[0, "#9e5c2b"], [1, "#5c3114"]]), lg(0, 460, 0, H, [[0, gray(0.62)], [1, gray(0.08)]]));
  // Sunlit side (right)
  P(c => { c.moveTo(920, 475); c.quadraticCurveTo(1110, 430, W, 465); c.lineTo(W, H); c.lineTo(760, H); }, lg(820, 450, W, H, [[0, "#ffd085"], [1, "#d98f45"]]), lg(0, 460, 0, H, [[0, gray(0.62)], [1, gray(0.08)]]));

  // Desert scrub & long cast shadow at focus (~0.72, 0.6 -> x:921, y:480)
  P(c => c.ellipse(840, 565, 75, 8, -0.15, 0, 7), "#593014", null, 0.6); // Long shadow
  for (let i = 0; i < 14; i++) {
    const a = -2.8 + i * 0.18;
    S(c => { c.moveTo(915, 555); c.quadraticCurveTo(915 + Math.cos(a) * 28, 530, 915 + Math.cos(a) * 48, 555 + Math.sin(a) * 35); }, i % 2 ? "#4a5c32" : "#6f8249", 3, 0.36);
  }

  // Wind-blown sand ripples
  for (let i = 0; i < 18; i++) {
    const y = 610 + i * 11;
    S(c => { c.moveTo(820 - i * 8, y); c.quadraticCurveTo(1020, y - 8, 1260, y + 6); }, "#b87435", 1.5, null, 0.35);
  }
  void r;
}

// 9. ALPINE WINTER PEAKS
function snow(P, S) {
  const r = rng(81);
  // Crisp cold winter sky
  P(c => c.rect(0, 0, W, 560), lg(0, 0, 0, 560, [[0, "#5c8ab8"], [0.65, "#b8d2e6"], [1, "#edf4f7"]]), 1);

  // Faceted snow mountain (lit left slopes vs icy blue shadow right slopes)
  const peak = (px, py, w, h, d) => {
    P(c => { c.moveTo(px - w, py + h); c.lineTo(px, py); c.lineTo(px + w * 0.15, py + h); }, "#ffffff", d);
    P(c => { c.moveTo(px, py); c.lineTo(px + w, py + h); c.lineTo(px + w * 0.15, py + h); }, "#7a9ec2", d);
  };
  peak(340, 210, 380, 380, 0.88);
  peak(860, 175, 440, 415, 0.84);
  peak(610, 275, 320, 320, 0.76);

  // Rolling snowdrifts
  P(c => { c.moveTo(0, 565); c.quadraticCurveTo(420, 520, 860, 575); c.quadraticCurveTo(1080, 550, W, 565); c.lineTo(W, H); c.lineTo(0, H); }, lg(0, 540, 0, H, [[0, "#f5f9fa"], [1, "#b4cad9"]]), lg(0, 540, 0, H, [[0, gray(0.65)], [1, gray(0.08)]]));

  // Frozen glacial pond & snow-laden pine at focus (~0.5, 0.54 -> x:640, y:432)
  P(c => c.ellipse(640, 625, 210, 26, -0.04, 0, 7), lg(450, 610, 820, 640, [[0, "#6c9ab8"], [1, "#9cc4db"]]), 0.34);

  // Falling snowflakes (bokeh foreground + fine distant flakes)
  for (let i = 0; i < 120; i++) {
    const x = r() * W, y = r() * H, big = i < 18;
    P(c => c.arc(x, y, big ? 5 + r() * 5 : 1.5 + r() * 2, 0, 7), "#ffffff", big ? 0.05 : 0.5, big ? 0.45 : 0.8);
  }
}

// 10. SAVANNAH LION IN GOLDEN GRASS
function wildlife(P, S) {
  const r = rng(91);
  // Warm savannah haze
  P(c => c.rect(0, 0, W, 540), lg(0, 0, 0, 540, [[0, "#7ea37e"], [0.55, "#c4be82"], [1, "#e8d292"]]), 1);
  // Distant acacia silhouette
  P(c => c.rect(240, 465, 10, 75), "#6b6e4e", 0.88);
  P(c => c.ellipse(245, 462, 85, 16, 0, 0, 7), "#6b6e4e", 0.88);

  // Golden savannah grassland
  P(c => c.rect(0, 540, W, 260), lg(0, 540, 0, H, [[0, "#bfa454"], [1, "#4a421f"]]), lg(0, 540, 0, H, [[0, gray(0.62)], [1, gray(0.06)]]));

  // Back grass blades
  for (let i = 0; i < 140; i++) {
    const x = r() * W, y = 545 + r() * 90, h = 45 + r() * 65;
    S(c => { c.moveTo(x, y); c.quadraticCurveTo(x + 12, y - h * 0.5, x + 22, y - h); }, i % 2 ? "#c9ad59" : "#9c8338", 2.5, 0.48);
  }

  // Reclining Lion at focus (~0.48, 0.58 -> x:614, y:464)
  const lx = 614, ly = 480, ld = 0.24;
  P(c => c.ellipse(lx + 40, ly + 115, 220, 24, 0, 0, 7), "#332b12", null, 0.65); // Shadow
  // Muscular tawny torso & hindquarters
  P(c => c.ellipse(lx + 75, ly + 45, 155, 78, -0.05, 0, 7), lg(lx, ly - 30, lx, ly + 120, [[0, "#deb368"], [1, "#9c7232"]]), ld);
  // Extended front paws
  P(c => c.ellipse(lx - 85, ly + 102, 78, 22, 0.04, 0, 7), "#cfa155", ld - 0.01);
  // Layered dark-amber & mahogany mane
  P(c => c.ellipse(lx - 22, ly - 15, 92, 98, -0.15, 0, 7), lg(lx - 90, ly - 90, lx + 50, ly + 70, [[0, "#75461e"], [1, "#2b1608"]]), ld - 0.01);
  // Regal lion head, muzzle, ears, amber eyes
  P(c => c.ellipse(lx - 58, ly - 28, 52, 48, 0, 0, 7), "#dba958", ld - 0.02);
  P(c => c.ellipse(lx - 92, ly - 16, 26, 22, 0, 0, 7), "#ebd096", ld - 0.02); // Muzzle
  P(c => { c.moveTo(lx - 114, ly - 24); c.lineTo(lx - 102, ly - 14); c.lineTo(lx - 112, ly - 10); }, "#241811", ld - 0.02); // Nose
  P(c => c.arc(lx - 74, ly - 36, 4.5, 0, 7), "#ffd15c", ld - 0.02); // Eye
  P(c => c.arc(lx - 32, ly - 64, 15, 0, 7), "#9e6e30", ld - 0.02); // Ear

  // Foreground out-of-focus tall grass blades framing lion
  for (let i = 0; i < 95; i++) {
    const x = r() * W, y = 665 + r() * 145, h = 70 + r() * 110;
    S(c => { c.moveTo(x, y); c.quadraticCurveTo(x - 15, y - h * 0.5, x - 28, y - h); }, i % 2 ? "#d9be6c" : "#806b2c", 4, 0.05);
  }
}

// 11. PARKOUR / TRAIL RUNNER IN MOTION
function action(P, S) {
  const r = rng(101);
  // Dynamic tilted horizon & crisp sky
  P(c => c.rect(0, 0, W, H), lg(0, 0, 0, H, [[0, "#3d85b8"], [0.55, "#b8d9e8"], [1, "#5c733d"]]), 1);
  // Sweeping hillside
  P(c => { c.moveTo(0, 560); c.lineTo(W, 470); c.lineTo(W, H); c.lineTo(0, H); }, lg(0, 480, 0, H, [[0, "#6d8544"], [1, "#2c3b1b"]]), lg(0, 480, 0, H, [[0, gray(0.68)], [1, gray(0.1)]]));

  // Speed-blur streaks in background
  for (let i = 0; i < 22; i++) {
    const y = 320 + r() * 340;
    S(c => { c.moveTo(80 + r() * 400, y); c.lineTo(750 + r() * 450, y - 35); }, "rgba(255,255,255,0.28)", 2 + r() * 3, 0.75);
  }

  // Mid-air leaping runner at focus (~0.43, 0.55 -> x:550, y:440)
  const rx = 550, ry = 435, rd = 0.16;
  // Ground shadow far below showing height of leap
  P(c => c.ellipse(rx + 25, 685, 95, 16, -0.06, 0, 7), "#1c2611", null, 0.55);

  // Back arm & back leg
  S(c => { c.moveTo(rx - 10, ry - 15); c.lineTo(rx - 65, ry + 20); }, "#c79270", 16, rd + 0.01);
  S(c => { c.moveTo(rx - 15, ry + 55); c.lineTo(rx - 85, ry + 95); c.lineTo(rx - 125, ry + 75); }, "#1e293b", 22, rd + 0.01);

  // Angled athletic torso (coral tech shirt)
  P(c => c.ellipse(rx, ry + 15, 28, 56, 0.42, 0, 7), lg(rx - 30, ry - 30, rx + 30, ry + 50, [[0, "#ff6b4a"], [1, "#b8351d"]]), rd);
  // Head + flying hair
  P(c => c.arc(rx + 26, ry - 48, 22, 0, 7), "#d9a07c", rd);
  P(c => c.ellipse(rx + 14, ry - 58, 24, 14, -0.3, 0, 7), "#261914", rd);

  // Leading knee-drive leg & forward arm
  S(c => { c.moveTo(rx - 5, ry + 55); c.lineTo(rx + 65, ry + 45); c.lineTo(rx + 55, ry + 115); }, "#27364f", 24, rd - 0.01);
  P(c => c.ellipse(rx + 68, ry + 120, 22, 10, 0.1, 0, 7), "#f8fafc", rd - 0.01); // Running shoe
  S(c => { c.moveTo(rx + 12, ry - 12); c.lineTo(rx + 62, ry - 25); c.lineTo(rx + 85, ry - 55); }, "#dba380", 16, rd - 0.01);

  // Kicked-up dust/gravel particles
  for (let i = 0; i < 24; i++) {
    P(c => c.arc(rx - 90 + r() * 140, 610 + r() * 80, 2 + r() * 4, 0, 7), "#d9cfa3", 0.25, 0.7);
  }
}

// 12. CHIAROSCURO STILL LIFE (CERAMICS & FRUIT)
function stillLife(P, S) {
  const r = rng(111);
  // Warm Dutch-master plaster wall with directional window light from upper-left
  P(c => c.rect(0, 0, W, 565), rg(320, 180, 40, 640, 320, 820, [[0, "#8f755c"], [0.55, "#4d3c30"], [1, "#241b16"]]), 1);
  // Aged oak tabletop
  P(c => c.rect(0, 565, W, 235), lg(0, 565, 0, H, [[0, "#9e7b54"], [0.35, "#6e5136"], [1, "#2e2014"]]), lg(0, 565, 0, H, [[0, gray(0.66)], [1, gray(0.1)]]));

  // Cast shadows to the right (consistent with upper-left key light)
  P(c => c.ellipse(475, 608, 125, 22, 0, 0, 7), "#1f140c", null, 0.65);
  P(c => c.ellipse(715, 622, 245, 34, 0, 0, 7), "#1f140c", null, 0.7);

  // Stoneware pitcher on left
  const px = 415, py = 465, pd = 0.36;
  S(c => c.arc(px - 62, py + 15, 42, Math.PI * 0.55, Math.PI * 1.45), "#b5a68e", 16, pd); // Handle
  P(c => c.ellipse(px, py + 25, 68, 105, 0, 0, 7), lg(px - 65, py, px + 65, py + 50, [[0, "#ede3d1"], [0.55, "#b8a88e"], [1, "#665a49"]]), pd);
  P(c => c.ellipse(px, py - 72, 46, 14, 0, 0, 7), "#3b2d23", pd); // Rim opening

  // Shallow ceramic bowl at focus (~0.5, 0.58 -> x:640, y:464)
  const bx = 665, by = 575, bd = 0.22;
  P(c => c.ellipse(bx, by, 210, 48, 0, 0, 7), lg(bx - 200, by, bx + 200, by, [[0, "#e8dec8"], [1, "#7d715d"]]), bd);
  P(c => c.ellipse(bx, by - 8, 195, 34, 0, 0, 7), "#4f4639", bd);

  // Shaded fruits with specular highlights (apples, pears, grapes)
  const fruit = (fx, fy, rx, ry, c1, c2, d) => {
    P(c => c.ellipse(fx, fy, rx, ry, 0, 0, 7), rg(fx - rx * 0.35, fy - ry * 0.35, 4, fx, fy, Math.max(rx, ry), [[0, c1], [1, c2]]), d);
    P(c => c.ellipse(fx - rx * 0.32, fy - ry * 0.32, rx * 0.16, ry * 0.1, -0.5, 0, 7), "#ffffff", null, 0.55);
  };
  fruit(585, 535, 44, 42, "#e84a3c", "#631410", 0.18); // Red apple
  fruit(665, 520, 40, 52, "#f2cf5c", "#7a5e18", 0.16); // Golden pear
  fruit(745, 538, 46, 42, "#d93b2e", "#59110d", 0.17); // Red apple
  // Cluster of dark grapes spilling over bowl rim
  for (let i = 0; i < 14; i++) {
    const gx = 610 + (i % 5) * 20 + (i > 7 ? 10 : 0);
    const gy = 562 + Math.floor(i / 4) * 16;
    fruit(gx, gy, 13, 13, "#7a4e8c", "#24112e", 0.12);
  }

  // Subtle floating dust motes in window light
  for (let i = 0; i < 28; i++) {
    P(c => c.arc(220 + r() * 750, 180 + r() * 340, 1.5 + r() * 2, 0, 7), "#ffe9bf", null, 0.35);
  }
}

export const SC = {
  lake: { ...mk(lake), fp: [0.68, 0.68] },
  port: { ...mk(portrait), fp: [0.5, 0.48] },
  forest: { ...mk(forest), fp: [0.55, 0.76] },
  street: { ...mk(street), fp: [0.48, 0.68] },
  macro: { ...mk(macro), fp: [0.56, 0.49] },
  architecture: { ...mk(architecture), fp: [0.45, 0.68] },
  beach: { ...mk(beach), fp: [0.64, 0.72] },
  desert: { ...mk(desert), fp: [0.72, 0.69] },
  snow: { ...mk(snow), fp: [0.5, 0.78] },
  wildlife: { ...mk(wildlife), fp: [0.48, 0.58] },
  action: { ...mk(action), fp: [0.43, 0.54] },
  stillLife: { ...mk(stillLife), fp: [0.52, 0.68] },
};