// ================= App: rendering, UI, scenarios =================
const FT = 3.28084, KG2LB = 2.20462;
const $ = id => document.getElementById(id);
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

const KIND = {
  'fit-strikes': { label: 'Fit strikes the truck', color: '--s1' },
  'truck-strikes': { label: 'Truck backs into the Fit', color: '--s2' },
  'corner': { label: 'Corner to corner, both moving', color: '--s3' },
  'miss': { label: 'No collision', color: '--none' }
};

const PRESETS = [
  { id: 'stop25', title: 'Truck stopped with its bumper in the lane, Fit at 25 mph',
    note: 'The truck climbs out of the driveway and stops with its rear bumper 3.0 m past the curb, just inside the Fit\u2019s path. The bumper\u2019s passenger-side corner meets the Fit\u2019s right front corner at full speed.',
    p: { fitMph: 25, truckMode: 'stop', truckMph: 5, truckAccel: 1.6, stopInto: 3.0, fitBrakes: false, prt: 1.5, payload: 0, startBack: 4, truckStart: 2.0 } },
  { id: 'stop30', title: 'Stopped truck, Fit at 30 mph',
    note: 'Same stopped truck, bumper 2.8 m past the curb. At 30 mph the Fit\u2019s right front corner and quarter panel take the hit.',
    p: { fitMph: 30, truckMode: 'stop', truckMph: 5, truckAccel: 1.6, stopInto: 2.8, fitBrakes: false, prt: 1.5, payload: 0, startBack: 4, truckStart: 2.0 } },
  { id: 'stop30b', title: 'Stopped truck, Fit at 30 mph brakes',
    note: 'The Fit driver brakes 1.5 s after the truck appears but is still doing about 24 mph at contact.',
    p: { fitMph: 30, truckMode: 'stop', truckMph: 5, truckAccel: 1.6, stopInto: 2.8, fitBrakes: true, prt: 1.5, payload: 0, startBack: 4, truckStart: 2.0 } },
  { id: 'stop20', title: 'Stopped truck, Fit at 20 mph',
    note: 'At 20 mph the Fit\u2019s right front corner hits the stopped truck\u2019s bumper corner.',
    p: { fitMph: 20, truckMode: 'stop', truckMph: 5, truckAccel: 1.6, stopInto: 2.8, fitBrakes: false, prt: 1.5, payload: 0, startBack: 4, truckStart: 2.0 } },
  { id: 'stopping20', title: 'Truck still rolling as the Fit arrives',
    note: 'The truck driver is braking to stop 2.8 m past the curb and is still rolling at about 1.6 mph when the Fit\u2019s right front corner hits the bumper.',
    p: { fitMph: 20, truckMode: 'stop', truckMph: 5, truckAccel: 1.6, stopInto: 2.8, fitBrakes: false, prt: 1.5, payload: 0, startBack: 4, truckStart: 7.25 } },
  { id: 'moving25', title: 'Truck backing at 5 mph into the quarter panel, Fit at 25 mph',
    note: 'The truck comes up the slope at a walking pace and its bumper corner catches the Fit\u2019s right front quarter panel just behind the headlight.',
    p: { fitMph: 25, truckMode: 'continue', truckMph: 5, truckAccel: 1.6, stopInto: 3.0, fitBrakes: false, prt: 1.5, payload: 0, startBack: 4, truckStart: 5.22 } },
  { id: 'moving30', title: 'Truck backing at 8 mph, Fit at 30 mph',
    note: 'The bumper corner hits the right front quarter panel and the Fit carries on more than 60 ft before it stops.',
    p: { fitMph: 30, truckMode: 'continue', truckMph: 8, truckAccel: 2.5, stopInto: 3.0, fitBrakes: false, prt: 1.5, payload: 0, startBack: 6, truckStart: 4.16 } },
  { id: 'ten25', title: 'Truck backing at 10 mph, Fit at 25 mph',
    note: 'The bumper lands squarely on the quarter panel. The Fit is turned 58\u00b0 and stops 17 ft on.',
    p: { fitMph: 25, truckMode: 'continue', truckMph: 10, truckAccel: 3, stopInto: 3.0, fitBrakes: false, prt: 1.5, payload: 0, startBack: 8, truckStart: 5.68 } },
  { id: 'ten20', title: 'Truck backing at 10 mph, Fit at 20 mph',
    note: 'The bumper\u2019s passenger-side corner hits the quarter panel at 10 mph.',
    p: { fitMph: 20, truckMode: 'continue', truckMph: 10, truckAccel: 3, stopInto: 3.0, fitBrakes: false, prt: 1.5, payload: 0, startBack: 8, truckStart: 8.06 } },
  { id: 'fifteen25', title: 'Truck backing at 15 mph, Fit at 25 mph',
    note: 'Starting 12 m down the slope with the pedal floored, the truck hits the quarter panel at 15 mph and pushes the Fit into a parked van.',
    p: { fitMph: 25, truckMode: 'continue', truckMph: 15, truckAccel: 4, stopInto: 3.0, fitBrakes: false, prt: 1.5, payload: 0, startBack: 12, truckStart: 5.12 } },
  { id: 'fifteen20', title: 'Truck backing at 15 mph, Fit at 20 mph',
    note: 'The bumper corner catches the quarter panel at 15 mph, just ahead of the front wheel.',
    p: { fitMph: 20, truckMode: 'continue', truckMph: 15, truckAccel: 4, stopInto: 3.0, fitBrakes: false, prt: 1.5, payload: 0, startBack: 12, truckStart: 7.56 } },
  { id: 'fifteen30', title: 'Truck backing at 15 mph, Fit at 30 mph',
    note: 'The hardest hit in the set. The Fit is turned 41\u00b0 and pushed into a parked van.',
    p: { fitMph: 30, truckMode: 'continue', truckMph: 15, truckAccel: 4, stopInto: 3.0, fitBrakes: false, prt: 1.5, payload: 0, startBack: 12, truckStart: 3.5 } }
];

// ---------- state ----------
const S = { p: Object.assign({}, PRESETS[0].p), res: null, t: 0, playing: true, active: 'stop25', last: 0 };

// ---------- helpers ----------
function hexRgb(h) { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
function rgb(c, k = 1, add = 0) { return `rgb(${Math.min(255, c[0] * k + add) | 0},${Math.min(255, c[1] * k + add) | 0},${Math.min(255, c[2] * k + add) | 0})`; }
function lerpAng(a, b, f) { return a + (b - a) * f; }
function frameAt(res, t) {
  const F = res.frames, i = Math.max(0, Math.min(F.length - 2, Math.floor(t / 0.005)));
  const a = F[i], b = F[i + 1], f = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0] || 1)));
  const o = a.slice();
  for (const k of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 13]) o[k] = a[k] + (b[k] - a[k]) * f;
  o[0] = t; return o;
}
function pose(res, fr, who) {
  const isF = who === 'fit';
  const x = fr[isF ? 1 : 4], y = fr[isF ? 2 : 5], th = fr[isF ? 3 : 6];
  const cg = res.cg[isF ? 'fit' : 'tr'];
  return { x, y, th, cx: x + cg * Math.cos(th), cy: y + cg * Math.sin(th) };
}
function poseFrom(res, P, who) { const cg = res.cg[who === 'fit' ? 'fit' : 'tr']; return { x: P.x, y: P.y, th: P.th, cx: P.x + cg * Math.cos(P.th), cy: P.y + cg * Math.sin(P.th) }; }
function fmtFt(m) { return `${(m * FT).toFixed(1)} ft`; }
function fmtDeg(d) { return `${d >= 0 ? '' : '−'}${Math.abs(d).toFixed(0)}°`; }

// ---------- canvas sizing ----------
function fit(canvas) {
  const r = canvas.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(10, Math.round(r.width * d)), h = Math.max(10, Math.round(r.height * d));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  return { w, h, d };
}

// ================= TOP VIEW =================
const MAP = { grass: '#6f8a55', grass2: '#678150', road: '#4f5357', walk: '#c3c1b9', drive: '#b4b2aa', curb: '#d6d4cc', mark: '#e7e4da' };

// The physics runs in a street frame (x = direction the Fit travels, y = across the street
// toward the driveway). The street runs north–south, so on screen: east = -y, south = x.
function view(w, h, X0, X1, Y0, Y1) {
  const s = Math.min(w / (X1 - X0), h / (Y1 - Y0));
  const ox = (w - s * (X1 - X0)) / 2 - X0 * s, oy = (h - s * (Y1 - Y0)) / 2 - Y0 * s;
  return { s, P: (x, y) => [ox - y * s, oy + x * s] };
}
function rectW(ctx, V, x0, y0, x1, y1, c) {
  const a = V.P(x0, y0), b = V.P(x1, y1);
  ctx.fillStyle = c; ctx.fillRect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
}
function lineW(ctx, V, x0, y0, x1, y1) { const a = V.P(x0, y0), b = V.P(x1, y1); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }

function drawGround(ctx, V, w, h) {
  ctx.fillStyle = MAP.grass; ctx.fillRect(0, 0, w, h);
  for (let x = -80; x < 80; x += 4) rectW(ctx, V, x, -60, x + 2, 60, MAP.grass2); // mow stripes
  rectW(ctx, V, -200, -SCENE.roadHalf - .15, 200, SCENE.roadHalf + .15, MAP.curb);
  rectW(ctx, V, -200, -SCENE.roadHalf, 200, SCENE.roadHalf, MAP.road);
  rectW(ctx, V, -200, SCENE.walkN0, 200, SCENE.walkN1, MAP.walk);
  rectW(ctx, V, -200, SCENE.walkS0, 200, SCENE.walkS1, MAP.walk);
  rectW(ctx, V, SCENE.drivewayX0, SCENE.roadHalf + .15, SCENE.drivewayX1, 40, MAP.drive);
  ctx.fillStyle = MAP.drive; ctx.beginPath();
  for (const [x, y] of [[SCENE.drivewayX0 - 1, SCENE.roadHalf], [SCENE.drivewayX0, SCENE.roadHalf + 1], [SCENE.drivewayX1, SCENE.roadHalf + 1], [SCENE.drivewayX1 + 1, SCENE.roadHalf]]) ctx.lineTo(...V.P(x, y));
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = 1; ctx.beginPath();
  for (let x = -200; x < 200; x += 1.5) { lineW(ctx, V, x, SCENE.walkS0, x, SCENE.walkS1); lineW(ctx, V, x, SCENE.walkN0, x, SCENE.walkN1); }
  ctx.stroke();
  for (const y of [SCENE.fitLaneY - .75, SCENE.fitLaneY + .75, -SCENE.fitLaneY - .75, -SCENE.fitLaneY + .75]) rectW(ctx, V, -200, y - .25, 200, y + .25, 'rgba(0,0,0,.08)');
  // beyond the west sidewalk the ground falls away at 10°: shade it darker with depth
  for (let y = SCENE.slopeY0; y < 60; y += 1) rectW(ctx, V, -200, y, 200, y + 1.02, `rgba(10,20,10,${Math.min(.4, .018 * (y - SCENE.slopeY0 + 1)).toFixed(3)})`);
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.setLineDash([5, 4]); ctx.lineWidth = 1; ctx.beginPath(); lineW(ctx, V, -200, SCENE.slopeY0, 200, SCENE.slopeY0); ctx.stroke(); ctx.restore();
}

function shapeFit(ctx) {
  const L = 4.06, W = 1.70, hl = L / 2, hw = W / 2;
  rr(ctx, -hl, -hw, L, W, .38); ctx.fillStyle = '#17181b'; ctx.fill(); ctx.lineWidth = .05; ctx.strokeStyle = '#4a4e55'; ctx.stroke();
  // mirrors
  ctx.fillStyle = '#17181b'; ctx.fillRect(.75, -hw - .16, .16, .18); ctx.fillRect(.75, hw - .02, .16, .18);
  // hood line
  ctx.strokeStyle = 'rgba(255,255,255,.10)'; ctx.lineWidth = .03; ctx.beginPath(); ctx.moveTo(1.15, -hw + .12); ctx.lineTo(1.9, -hw + .25); ctx.moveTo(1.15, hw - .12); ctx.lineTo(1.9, hw - .25); ctx.stroke();
  // windshield
  ctx.fillStyle = '#5d6f80'; ctx.beginPath(); ctx.moveTo(1.15, -hw + .1); ctx.lineTo(1.15, hw - .1); ctx.lineTo(.3, hw - .16); ctx.lineTo(.3, -hw + .16); ctx.fill();
  // roof
  ctx.fillStyle = '#0d0e10'; rr(ctx, -1.35, -hw + .16, 1.65, W - .32, .12); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fillRect(-1.2, -.25, 1.4, .18);
  // rear glass
  ctx.fillStyle = '#4c5b69'; ctx.fillRect(-1.75, -hw + .2, .4, W - .4);
  // lights
  ctx.fillStyle = '#f3efd9'; ctx.fillRect(1.86, -hw + .06, .14, .32); ctx.fillRect(1.86, hw - .38, .14, .32);
  ctx.fillStyle = '#c4161c'; ctx.fillRect(-2.02, -hw + .05, .1, .3); ctx.fillRect(-2.02, hw - .35, .1, .3);
}
function shapeTruck(ctx) {
  const L = 6.75, W = 2.03, hl = L / 2, hw = W / 2;
  rr(ctx, -hl, -hw, L, W, .16); ctx.fillStyle = '#f3f3ef'; ctx.fill(); ctx.lineWidth = .05; ctx.strokeStyle = '#9fa3a3'; ctx.stroke();
  // tow mirrors
  ctx.fillStyle = '#2b2d2f'; ctx.fillRect(1.35, -hw - .3, .22, .32); ctx.fillRect(1.35, hw - .02, .22, .32);
  // hood bulge & grille
  ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = .035; ctx.beginPath(); ctx.moveTo(1.8, -.45); ctx.lineTo(3.3, -.45); ctx.moveTo(1.8, .45); ctx.lineTo(3.3, .45); ctx.stroke();
  ctx.fillStyle = '#3a3d40'; ctx.fillRect(3.27, -hw + .12, .1, W - .24);
  // windshield / cab
  ctx.fillStyle = '#5d6f80'; ctx.beginPath(); ctx.moveTo(1.75, -hw + .08); ctx.lineTo(1.75, hw - .08); ctx.lineTo(1.2, hw - .14); ctx.lineTo(1.2, -hw + .14); ctx.fill();
  ctx.fillStyle = '#e8e8e3'; ctx.fillRect(-.45, -hw + .14, 1.65, W - .28);
  ctx.fillStyle = '#5d6f80'; ctx.fillRect(-.58, -hw + .2, .13, W - .4);
  // bed
  ctx.fillStyle = '#d9d9d3'; ctx.fillRect(-hl + .05, -hw + .02, 2.75, W - .04);
  ctx.fillStyle = '#55585b'; ctx.fillRect(-hl + .16, -hw + .12, 2.5, W - .24);
  ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = .03; ctx.beginPath();
  for (let y = -hw + .3; y < hw - .2; y += .28) { ctx.moveTo(-hl + .2, y); ctx.lineTo(-hl + 2.6, y); } ctx.stroke();
  ctx.fillStyle = '#c4161c'; ctx.fillRect(-hl - .01, -hw, .12, .2); ctx.fillRect(-hl - .01, hw - .2, .12, .2);
  ctx.fillStyle = '#9ea4aa'; ctx.fillRect(-hl - .07, -hw + .15, .07, W - .3);
}
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }

function drawVehicle(ctx, V, P, who, style = 'solid') {
  ctx.save(); ctx.translate(...V.P(P.cx, P.cy)); ctx.rotate(P.th + Math.PI / 2); ctx.scale(V.s, V.s);
  if (style === 'solid') { if (who === 'fit') shapeFit(ctx); else { ctx.scale(VEH.truck.L / 6.75, 1); shapeTruck(ctx); } }
  else {
    const L = who === 'fit' ? 4.06 : VEH.truck.L, W = who === 'fit' ? 1.7 : 2.03;
    rr(ctx, -L / 2, -W / 2, L, W, who === 'fit' ? .38 : .16);
    ctx.setLineDash(style === 'ghost' ? [.25, .2] : []);
    ctx.lineWidth = Math.max(.06, 1.6 / V.s);
    ctx.strokeStyle = style === 'ghost' ? 'rgba(255,255,255,.9)' : 'rgba(255,255,255,.35)';
    ctx.fillStyle = style === 'ghost' ? 'rgba(255,255,255,.08)' : 'rgba(255,255,255,.12)';
    ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
    // nose tick
    ctx.beginPath(); ctx.moveTo(L / 2 - .5, 0); ctx.lineTo(L / 2 - .1, 0); ctx.stroke();
  }
  ctx.restore();
}

function shapeParked(ctx, c) {
  const L = c.type.L, W = c.type.W, hl = L / 2, hw = W / 2, tall = c.type.kind === 'suv' || c.type.kind === 'van';
  rr(ctx, -hl, -hw, L, W, .3); ctx.fillStyle = c.color; ctx.fill(); ctx.lineWidth = .04; ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.stroke();
  const ws = tall ? hl * .42 : hl * .36, rf = tall ? -hl + .25 : -hl * .55;
  ctx.fillStyle = '#4f5f6e'; ctx.beginPath(); ctx.moveTo(ws + .55, -hw + .12); ctx.lineTo(ws + .55, hw - .12); ctx.lineTo(ws, hw - .17); ctx.lineTo(ws, -hw + .17); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.fillRect(rf, -hw + .17, ws - rf, W - .34);
  ctx.fillStyle = '#4f5f6e'; ctx.fillRect(rf - .35, -hw + .2, .35, W - .4);
  ctx.fillStyle = c.color; ctx.fillRect(ws - .2, -hw - .12, .14, .14); ctx.fillRect(ws - .2, hw - .02, .14, .14);
}
function parkedPose(res, i, k) {
  const c = PARKED[i], tk = res.tracks && res.tracks[i];
  if (!tk || k < tk.k0 || !tk.poses.length) return { cx: c.cx, cy: c.y, th: c.th };
  const q = tk.poses[Math.min(tk.poses.length - 1, k - tk.k0)], cg = res.parkCg[i];
  return { cx: q[0] + cg * Math.cos(q[2]), cy: q[1] + cg * Math.sin(q[2]), th: q[2] };
}
function drawParked(ctx, V, res, k, win) {
  for (let i = 0; i < PARKED.length; i++) {
    const P = parkedPose(res, i, k);
    if (P.cx < win[2] - 4 || P.cx > win[3] + 4) continue;
    ctx.save(); ctx.translate(...V.P(P.cx, P.cy)); ctx.rotate(P.th + Math.PI / 2); ctx.scale(V.s, V.s); shapeParked(ctx, PARKED[i]); ctx.restore();
  }
}

function wheelWorld(res, P, who, i) {
  const [lx, ly] = res.wheels[who === 'fit' ? 'fit' : 'tr'][i];
  const c = Math.cos(P.th), s = Math.sin(P.th);
  return [P.x + lx * c - ly * s, P.y + lx * s + ly * c];
}

function drawSkids(ctx, V, res, tEnd, lw) {
  ctx.strokeStyle = 'rgba(20,20,20,.55)'; ctx.lineWidth = lw; ctx.lineCap = 'round';
  const F = res.frames; const n = Math.min(F.length - 1, Math.floor(tEnd / 0.005));
  ctx.beginPath();
  for (let k = 1; k <= n; k++) {
    const bits = F[k][11]; if (!bits) continue;
    for (let i = 0; i < 8; i++) {
      if (!(bits & (1 << i))) continue;
      const who = i < 4 ? 'fit' : 'tr', wi = i % 4;
      const a = wheelWorld(res, pose(res, F[k - 1], who), who, wi), b = wheelWorld(res, pose(res, F[k], who), who, wi);
      ctx.moveTo(...V.P(a[0], a[1])); ctx.lineTo(...V.P(b[0], b[1]));
    }
  }
  ctx.stroke();
}

function drawPath(ctx, V, res, t0, t1, who, color, lw, dash) {
  const F = res.frames; const a = Math.max(0, Math.floor(t0 / .005)), b = Math.min(F.length - 1, Math.floor(t1 / .005));
  ctx.beginPath(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.setLineDash(dash || []);
  for (let k = a; k <= b; k += 2) { const P = pose(res, F[k], who), q = V.P(P.x, P.y); k === a ? ctx.moveTo(q[0], q[1]) : ctx.lineTo(q[0], q[1]); }
  ctx.stroke(); ctx.setLineDash([]);
}

function burst(ctx, x, y, r) {
  ctx.save(); ctx.translate(x, y); ctx.beginPath();
  for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, rr2 = i % 2 ? r * .45 : r; ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); }
  ctx.closePath(); ctx.fillStyle = '#ffcf33'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#a33'; ctx.stroke(); ctx.restore();
}

function label(ctx, x, y, text, d) {
  ctx.font = `600 ${11 * d}px "IBM Plex Mono", monospace`;
  const w = ctx.measureText(text).width + 10 * d, h = 18 * d;
  ctx.fillStyle = 'rgba(12,16,20,.78)'; rr(ctx, x - w / 2, y - h / 2, w, h, 3 * d); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y + .5);
}

const TOPWIN = [-20, 10, -26, 22];   // east–west, north–south extent of the overhead view (m)
const THUMBWIN = [-13, 9, -15, 21];
function drawTop() {
  const cv = $('top'), { w, h, d } = fit(cv), ctx = cv.getContext('2d');
  const res = S.res, t = S.t;
  const V = view(w, h, ...TOPWIN);
  drawGround(ctx, V, w, h);
  // scale bar, north arrow, lane label
  ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.strokeStyle = 'rgba(255,255,255,.92)'; ctx.lineWidth = 2 * d;
  const bx = 12 * d, by = h - 14 * d;
  ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 10 * V.s, by); ctx.moveTo(bx, by - 5 * d); ctx.lineTo(bx, by + 5 * d); ctx.moveTo(bx + 10 * V.s, by - 5 * d); ctx.lineTo(bx + 10 * V.s, by + 5 * d); ctx.stroke();
  ctx.font = `500 ${11 * d}px "IBM Plex Mono", monospace`; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
  ctx.fillText('10 m · 33 ft', bx, by - 7 * d);
  ctx.textAlign = 'right'; ctx.textBaseline = 'top'; ctx.fillText('N ↑', w - 10 * d, 10 * d);
  ctx.save(); const lp = V.P(TOPWIN[2] + 3, SCENE.fitLaneY + .2); ctx.translate(lp[0], lp[1]); ctx.rotate(Math.PI / 2);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillText('southbound lane →', 0, 0); ctx.restore();
  { const sp = V.P(TOPWIN[2] + 3, SCENE.slopeY0 + 1.2); ctx.save(); ctx.translate(sp[0], sp[1]); ctx.rotate(Math.PI / 2);
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillText(`ground drops ${SCENE.slopeDeg}° beyond the sidewalk`, 0, 0); ctx.restore(); }

  const fr = frameAt(res, t);
  const pf = pose(res, fr, 'fit'), pt = pose(res, fr, 'tr');
  drawSkids(ctx, V, res, t, Math.max(1.5, .18 * V.s));
  drawPath(ctx, V, res, 0, t, 'fit', 'rgba(255,255,255,.5)', 1.5 * d, [4 * d, 4 * d]);
  drawPath(ctx, V, res, 0, t, 'tr', 'rgba(255,255,255,.5)', 1.5 * d, [4 * d, 4 * d]);
  const imp = res.impact;
  if (imp && t >= imp.t) {
    drawVehicle(ctx, V, poseFrom(res, imp.fitPose, 'fit'), 'fit', 'ghost');
    drawVehicle(ctx, V, poseFrom(res, imp.trPose, 'tr'), 'tr', 'ghost');
  }
  drawParked(ctx, V, res, Math.floor(t / 0.005), TOPWIN);
  drawVehicle(ctx, V, pt, 'tr'); drawVehicle(ctx, V, pf, 'fit');
  if (imp && t >= imp.t) burst(ctx, ...V.P(res.contact[0], res.contact[1]), (t - imp.t < .3 ? 16 : 10) * d);
  const done = t >= res.duration - 0.02;
  const fp = V.P(pf.cx, pf.cy), tp = V.P(pt.cx, pt.cy);
  if (fp[1] > 0) label(ctx, fp[0] + 2.6 * V.s + 22 * d, fp[1], done && imp ? 'FIT · REST' : `FIT ${(fr[7] / MPH).toFixed(0)}`, d);
  label(ctx, tp[0] - 2.4 * V.s - 30 * d, tp[1], done && imp ? 'F-250 SD · REST' : `F-250 SD ${(fr[8] / MPH).toFixed(0)}`, d);
  if (fp[1] < 10 * d) {
    // the Fit is still north of the view: marker on the top edge
    const dist = -2.0 - (pf.cx + 2.03);
    const x = V.P(0, SCENE.fitLaneY)[0];
    ctx.fillStyle = 'rgba(12,16,20,.8)'; ctx.beginPath(); ctx.moveTo(x, 30 * d); ctx.lineTo(x - 9 * d, 18 * d); ctx.lineTo(x + 9 * d, 18 * d); ctx.fill();
    label(ctx, Math.max(70 * d, Math.min(w - 70 * d, x)), 8 * d + 1, `FIT ${dist.toFixed(0)} m · ${(fr[7] / MPH).toFixed(0)} mph`, d);
  }
}

// thumbnail for gallery: impact ghosts, rest positions, paths, skids
function drawThumb(cv, res) {
  const { w, h, d } = fit(cv), ctx = cv.getContext('2d');
  const V = view(w, h, ...THUMBWIN);
  drawGround(ctx, V, w, h);
  const end = res.duration;
  drawSkids(ctx, V, res, end, Math.max(1, .16 * V.s));
  const imp = res.impact;
  drawVehicle(ctx, V, pose(res, res.frames[0], 'tr'), 'tr', 'start');
  if (imp) {
    drawPath(ctx, V, res, imp.t, end, 'fit', 'rgba(255,255,255,.85)', 1.5 * d);
    drawPath(ctx, V, res, imp.t, end, 'tr', 'rgba(255,255,255,.85)', 1.5 * d);
    drawVehicle(ctx, V, poseFrom(res, imp.fitPose, 'fit'), 'fit', 'ghost');
    drawVehicle(ctx, V, poseFrom(res, imp.trPose, 'tr'), 'tr', 'ghost');
  } else {
    drawPath(ctx, V, res, 0, end, 'tr', 'rgba(255,255,255,.85)', 1.5 * d, [4 * d, 3 * d]);
  }
  const last = res.frames[res.frames.length - 1];
  drawParked(ctx, V, res, res.frames.length - 1, THUMBWIN);
  drawVehicle(ctx, V, pose(res, last, 'tr'), 'tr'); drawVehicle(ctx, V, pose(res, last, 'fit'), 'fit');
  if (imp) burst(ctx, ...V.P(res.contact[0], res.contact[1]), 7 * d);
}

// ================= DRIVER'S-EYE VIEWS (painter's 3D) =================
function hexa(o) {
  // o: xf0,xr0,w0,z0 (bottom), xf1,xr1,w1,z1 (top), color, top (color), glass
  const v = [
    [o.xf0, -o.w0, o.z0], [o.xf0, o.w0, o.z0], [o.xr0, o.w0, o.z0], [o.xr0, -o.w0, o.z0],
    [o.xf1, -o.w1, o.z1], [o.xf1, o.w1, o.z1], [o.xr1, o.w1, o.z1], [o.xr1, -o.w1, o.z1]];
  const faces = [
    { i: [4, 5, 6, 7], c: o.top || o.color },
    { i: [0, 4, 5, 1], c: o.front || o.color }, // front
    { i: [2, 6, 7, 3], c: o.rear || o.color },  // rear
    { i: [0, 3, 7, 4], c: o.side || o.color },  // left
    { i: [1, 5, 6, 2], c: o.side || o.color }   // right
  ];
  return { v, faces, paint: o.paint, own: o.own };
}
const box = (x0, x1, y0, y1, z0, z1, color, extra = {}) => {
  const v = [[x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [x0, y0, z1]];
  return { v, faces: [{ i: [4, 5, 6, 7], c: extra.top || color }, { i: [0, 4, 5, 1], c: extra.front || color }, { i: [2, 6, 7, 3], c: extra.rear || color }, { i: [0, 3, 7, 4], c: color }, { i: [1, 5, 6, 2], c: color }], paint: extra.paint };
};
const GLASS = '#2f3c48', TIRE = '#1a1a1a', RED = '#b5121b', CHROME = '#aeb4ba';
const MODEL = {
  fit: [
    box(-2.03, 2.03, -.85, .85, .2, .72, '#141518', { paint: true }),
    hexa({ xf0: 2.0, xr0: -2.0, w0: .84, z0: .72, xf1: 1.0, xr1: -2.0, w1: .80, z1: .95, color: '#141518', paint: true }),
    hexa({ xf0: 1.0, xr0: -1.98, w0: .80, z0: .95, xf1: -.05, xr1: -1.85, w1: .66, z1: 1.52, color: GLASS, top: '#101113' }),
    box(-2.05, -2.03, -.82, -.55, .72, .95, RED), box(-2.05, -2.03, .55, .82, .72, .95, RED),
    box(2.0, 2.04, -.8, -.5, .62, .72, '#e8e6da'), box(2.0, 2.04, .5, .8, .62, .72, '#e8e6da'),
    ...[1.18, -1.35].flatMap(x => [box(x - .3, x + .3, -.87, -.62, 0, .6, TIRE), box(x - .3, x + .3, .62, .87, 0, .6, TIRE)])
  ],
  tr: [
    box(1.75, 3.30, -1.0, 1.0, .5, 1.30, '#f3f3ef', { paint: true }),
    box(3.30, 3.375, -.95, .95, .55, 1.25, '#34373a'),
    box(3.375, 3.45, -1.0, 1.0, .42, .62, CHROME),
    box(-.55, 1.75, -1.015, 1.015, .5, 1.30, '#f3f3ef', { paint: true }),
    hexa({ xf0: 1.75, xr0: -.55, w0: .98, z0: 1.30, xf1: 1.15, xr1: -.5, w1: .9, z1: 1.98, color: GLASS, top: '#ecece7' }),
    box(-3.3, -.65, -1.0, 1.0, .5, .95, '#f3f3ef', { top: '#3f4245', paint: true }),
    box(-3.3, -.65, -1.0, -.9, .95, 1.32, '#f3f3ef', { paint: true }),
    box(-3.3, -.65, .9, 1.0, .95, 1.32, '#f3f3ef', { paint: true }),
    box(-.75, -.65, -.9, .9, .95, 1.32, '#f3f3ef', { paint: true }),
    box(-3.3, -3.2, -.9, .9, .95, 1.32, '#f3f3ef', { paint: true }),
    box(-3.31, -3.29, -1.0, -.85, .95, 1.3, RED), box(-3.31, -3.29, .85, 1.0, .95, 1.3, RED),
    box(-3.375, -3.3, -1.0, 1.0, .42, .72, CHROME),
    box(1.4, 1.6, -1.3, -1.02, 1.3, 1.6, '#2b2d2f'), box(1.4, 1.6, 1.02, 1.3, 1.3, 1.6, '#2b2d2f'),
    ...[2.375, -1.725].flatMap(x => [box(x - .42, x + .42, -1.03, -.75, 0, .84, TIRE), box(x - .42, x + .42, .75, 1.03, 0, .84, TIRE)])
  ]
};
const PARK_MODELS = PARKED.map(c => {
  const { L, W, H, kind } = c.type, hl = L / 2, hw = W / 2, tall = kind === 'suv' || kind === 'van';
  const belt = tall ? 1.0 : .86, z0 = tall ? .32 : .26;
  const xf0 = tall ? hl * .42 : hl * .36, xr0 = tall ? -hl + .12 : -hl * .62;
  const parts = [
    box(-hl, hl, -hw, hw, z0, belt, c.color, { paint: true }),
    hexa({ xf0, xr0, w0: hw - .04, z0: belt, xf1: xf0 - (tall ? .55 : .75), xr1: xr0 + (tall ? .08 : .4), w1: hw - .14, z1: H, color: GLASS, top: c.color })
  ];
  parts[1].paint = false;
  const wb = L * .58, r = tall ? .38 : .32;
  const wheels = [wb / 2, -wb / 2].flatMap(x => [box(x - r, x + r, -hw - .01, -hw + .22, 0, 2 * r, TIRE), box(x - r, x + r, hw - .22, hw + .01, 0, 2 * r, TIRE)]);
  const lights = [box(-hl - .02, -hl, -hw + .05, -hw + .35, belt - .2, belt - .05, RED), box(-hl - .02, -hl, hw - .35, hw - .05, belt - .2, belt - .05, RED)];
  return { parts, wheels, lights };
});

// the truck model is drawn at 6.75 m; scale it to the Super Duty's 6.35 m
MODEL.tr.forEach(part => { part.v = part.v.map(([x, y, z]) => [x * VEH.truck.L / 6.75, y, z]); });

const LIGHT = (() => { const l = [.35, -.45, .82]; const n = Math.hypot(...l); return l.map(x => x / n); })();

function groundPolys() {
  const R = (x0, y0, x1, y1, c) => ({ pts: [[x0, y0, groundZ(x0, y0)], [x1, y0, groundZ(x1, y0)], [x1, y1, groundZ(x1, y1)], [x0, y1, groundZ(x0, y1)]], c });
  return [
    R(-400, SCENE.slopeY0, 400, 80, '#647f4c'),           // the lot falling away from the street
    R(SCENE.drivewayX0, SCENE.slopeY0, SCENE.drivewayX1, 30, '#a9a79f'),
    R(-400, -SCENE.roadHalf - .15, 400, SCENE.roadHalf + .15, MAP.curb),
    R(-400, -SCENE.roadHalf, 400, SCENE.roadHalf, MAP.road),
    R(-400, SCENE.walkS0, 400, SCENE.walkS1, MAP.walk),
    R(-400, SCENE.walkN0, 400, SCENE.walkN1, MAP.walk),
    R(SCENE.drivewayX0, SCENE.roadHalf + .15, SCENE.drivewayX1, SCENE.slopeY0, MAP.drive),
    // tire-wear strips give a sense of speed and depth
    R(-400, SCENE.fitLaneY - 1.0, 400, SCENE.fitLaneY - .5, '#4a4e52'),
    R(-400, SCENE.fitLaneY + .5, 400, SCENE.fitLaneY + 1.0, '#4a4e52'),
    R(-400, -SCENE.fitLaneY - 1.0, 400, -SCENE.fitLaneY - .5, '#4a4e52'),
    R(-400, -SCENE.fitLaneY + .5, 400, -SCENE.fitLaneY + 1.0, '#4a4e52')
  ];
}
const GROUND = groundPolys();
// sidewalk joints and lawn edge lines as ground strips
for (let x = -120; x <= 120; x += 3) {
  GROUND.push({ pts: [[x, SCENE.walkS0, 0], [x + .06, SCENE.walkS0, 0], [x + .06, SCENE.walkS1, 0], [x, SCENE.walkS1, 0]], c: '#a3a199' });
  GROUND.push({ pts: [[x, SCENE.walkN0, 0], [x + .06, SCENE.walkN0, 0], [x + .06, SCENE.walkN1, 0], [x, SCENE.walkN1, 0]], c: '#a3a199' });
}

// the truck's height and pitch from where its axles sit on the ground (nose down while its front is on the slope)
function liftOf(res, P) {
  const c = Math.cos(P.th), s = Math.sin(P.th);
  const af = res.wheels.tr[0][0] - res.cg.tr, ar = res.wheels.tr[2][0] - res.cg.tr; // axles from box centre
  const zF = groundZ(P.cx + af * c, P.cy + af * s), zR = groundZ(P.cx + ar * c, P.cy + ar * s);
  const ph = Math.atan2(zF - zR, af - ar);
  return { zc: zR + (0 - ar) * Math.tan(ph), cp: Math.cos(ph), sp: Math.sin(ph), ph };
}

function renderPOV(cv, who) {
  const { w, h, d } = fit(cv), ctx = cv.getContext('2d');
  const res = S.res, t = S.t, fr = frameAt(res, t);
  const me = pose(res, fr, who), other = pose(res, fr, who === 'fit' ? 'tr' : 'fit');
  const spec = VEH[who === 'fit' ? 'fit' : 'truck'];
  const c = Math.cos(me.th), s = Math.sin(me.th);
  if (who === 'tr') me.lift = liftOf(res, me); else other.lift = liftOf(res, other);
  // eye in world (eye given relative to box centre, tipped with the truck on the slope)
  const L = me.lift || { zc: 0, cp: 1, sp: 0, ph: 0 };
  const eyeX = spec.eye.x * L.cp - spec.eye.z * L.sp;
  let ex = me.cx + eyeX * c - spec.eye.y * s, ey = me.cy + eyeX * s + spec.eye.y * c, ez = L.zc + spec.eye.x * L.sp + spec.eye.z * L.cp;
  let yaw = me.th, lookBack = false;
  if (who === 'tr' && $('truckView').value === 'auto' && t >= S.res.params.truckStart - 0.8) { lookBack = true; yaw = me.th + 132 * Math.PI / 180; }
  // the driver's line of sight tips with the truck: nose down looks down ahead and up behind
  const camPitch = L.ph * Math.cos(yaw - me.th), cpc = Math.cos(camPitch), cps = Math.sin(camPitch);
  // head lurch at impact
  const imp = res.impact;
  let shake = 0;
  if (imp && t >= imp.t && t < imp.t + .45) shake = (1 - (t - imp.t) / .45) * (who === 'fit' ? res.dvFitMph : res.dvTrMph) / 20;
  const hfov = 78 * Math.PI / 180, foc = (w / 2) / Math.tan(hfov / 2);
  const cx = w / 2 + Math.sin(t * 90) * shake * 14 * d, cy = h * (lookBack ? .40 : .42) + Math.cos(t * 77) * shake * 10 * d;
  const fx = Math.cos(yaw), fy = Math.sin(yaw), rx = -fy, ry = fx;
  const toCam = (X, Y, Z) => { const dx = X - ex, dy = Y - ey, up = Z - ez, fw = dx * fx + dy * fy; return [dx * rx + dy * ry, up * cpc - fw * cps, fw * cpc + up * cps]; };
  const proj = p => [cx + foc * p[0] / p[2], cy - foc * p[1] / p[2]];
  const NEAR = .06;
  const clip = pts => {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const ain = a[2] >= NEAR, bin = b[2] >= NEAR;
      if (ain) out.push(a);
      if (ain !== bin) { const k = (NEAR - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, NEAR]); }
    }
    return out;
  };
  const fillPoly = (cam, color) => {
    const cp = clip(cam); if (cp.length < 3) return;
    ctx.beginPath(); cp.forEach((p, i) => { const q = proj(p); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); });
    ctx.closePath(); ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.stroke();
  };
  // sky + lawn
  const sky = ctx.createLinearGradient(0, 0, 0, cy);
  sky.addColorStop(0, '#7ea6c9'); sky.addColorStop(1, '#cfdde6');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, cy + 1);
  const gr = ctx.createLinearGradient(0, cy, 0, h);
  gr.addColorStop(0, '#8ea27a'); gr.addColorStop(.15, '#6f8a55'); gr.addColorStop(1, '#5f7a48');
  ctx.fillStyle = gr; ctx.fillRect(0, cy, w, h - cy);
  // distant tree line (soft band at horizon, no objects)
  ctx.fillStyle = 'rgba(70,95,60,.55)'; ctx.fillRect(0, cy - 6 * d, w, 6 * d);
  for (const g of GROUND) fillPoly(g.pts.map(p => toCam(...p)), g.c);
  // skid marks on the road in POV (from top-view data, drawn as thin quads)
  // vehicles
  const faces = [];
  const addModel = (P, parts, isOwn) => {
    const cc = Math.cos(P.th), ss = Math.sin(P.th), L = P.lift;
    for (const part of parts) {
      const wv = part.v.map(([bx, by, bz]) => {
        if (L) { const bx2 = bx * L.cp - bz * L.sp; bz = L.zc + bx * L.sp + bz * L.cp; bx = bx2; }
        return [P.cx + bx * cc - by * ss, P.cy + bx * ss + by * cc, bz];
      });
      const cen = wv.reduce((a, p) => [a[0] + p[0] / 8, a[1] + p[1] / 8, a[2] + p[2] / 8], [0, 0, 0]);
      for (const f of part.faces) {
        const q = f.i.map(k => wv[k]);
        const u = [q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]], v = [q[2][0] - q[0][0], q[2][1] - q[0][1], q[2][2] - q[0][2]];
        let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        const fc = q.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4, a[2] + p[2] / 4], [0, 0, 0]);
        if ((fc[0] - cen[0]) * n[0] + (fc[1] - cen[1]) * n[1] + (fc[2] - cen[2]) * n[2] < 0) n = n.map(x => -x);
        const nl = Math.hypot(...n) || 1; n = n.map(x => x / nl);
        if ((fc[0] - ex) * n[0] + (fc[1] - ey) * n[1] + (fc[2] - ez) * n[2] >= 0) continue; // back face
        const dist = Math.hypot(fc[0] - ex, fc[1] - ey, fc[2] - ez);
        const lam = Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
        const base = hexRgb(f.c);
        const col = part.paint ? rgb(base, .62 + .42 * lam, 26 * lam * lam) : rgb(base, .6 + .45 * lam);
        faces.push({ q, dist, col });
      }
    }
  };
  addModel(other, MODEL[who === 'fit' ? 'tr' : 'fit'], false);
  const k = Math.floor(t / 0.005);
  for (let i = 0; i < PARKED.length; i++) {
    const P = parkedPose(res, i, k);
    const dx = P.cx - ex, dy = P.cy - ey, dist = Math.hypot(dx, dy);
    if (dist > 85 || dx * fx + dy * fy < -4) continue;
    const m = PARK_MODELS[i];
    addModel(P, dist < 35 ? m.parts.concat(m.wheels, m.lights) : m.parts, false);
  }
  // own vehicle: hood when looking forward, own bed when looking back
  const ownParts = who === 'fit' ? MODEL.fit.slice(0, 2) : (lookBack ? MODEL.tr.slice(5, 12) : MODEL.tr.slice(0, 4));
  addModel(me, ownParts, true);
  faces.sort((a, b) => b.dist - a.dist);
  for (const f of faces) fillPoly(f.q.map(p => toCam(...p)), f.col);

  drawCockpit(ctx, w, h, d, who, lookBack, fr, imp && t >= imp.t);
  if (imp && t >= imp.t && t < imp.t + .22) { ctx.fillStyle = `rgba(255,255,255,${.55 * (1 - (t - imp.t) / .22)})`; ctx.fillRect(0, 0, w, h); }
  $('truckCap').textContent = who === 'tr' ? (lookBack ? 'F-250 Super Duty · driver looking back' : 'F-250 Super Duty · driver’s eyes') : $('truckCap').textContent;
}

function drawCockpit(ctx, w, h, d, who, lookBack, fr, crashed) {
  const ink = '#16181b', ink2 = '#22262a';
  ctx.fillStyle = ink;
  if (!lookBack) {
    // roof header
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w, 0); ctx.lineTo(w, h * .05); ctx.quadraticCurveTo(w / 2, h * .1, 0, h * .05); ctx.fill();
    // A-pillars (driver sits left, so left pillar is close and thick)
    ctx.beginPath(); ctx.moveTo(0, h * .04); ctx.lineTo(w * .07, h * .04); ctx.lineTo(0, h * .62); ctx.fill();
    ctx.beginPath(); ctx.moveTo(w, h * .04); ctx.lineTo(w * .955, h * .05); ctx.lineTo(w * .86, h * .70); ctx.lineTo(w, h * .70); ctx.fill();
    // dashboard
    const top = who === 'fit' ? .80 : .76;
    ctx.fillStyle = ink2; ctx.beginPath(); ctx.moveTo(0, h * (top + .02)); ctx.quadraticCurveTo(w * .5, h * (top - .03), w, h * (top + .04)); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.fill();
    // instrument hood in front of driver
    ctx.fillStyle = ink; ctx.beginPath(); ctx.ellipse(w * .3, h * (top + .07), w * .14, h * .08, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(w * .16, h * (top + .07), w * .28, h);
    // mirror
    ctx.fillStyle = ink; rr(ctx, w * .56, h * .07, w * .12, h * .055, 4 * d); ctx.fill(); ctx.fillRect(w * .615, 0, 3 * d, h * .08);
  } else {
    // over-the-shoulder: headliner, C-pillar between rear window and rear door glass, seat backs
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w, 0); ctx.lineTo(w, h * .08); ctx.quadraticCurveTo(w / 2, h * .14, 0, h * .09); ctx.fill();
    ctx.beginPath(); ctx.moveTo(w * .30, 0); ctx.lineTo(w * .40, 0); ctx.lineTo(w * .43, h); ctx.lineTo(w * .31, h); ctx.fill();
    ctx.beginPath(); ctx.moveTo(w * .88, 0); ctx.lineTo(w, 0); ctx.lineTo(w, h); ctx.lineTo(w * .93, h); ctx.fill();
    ctx.fillStyle = ink2; ctx.beginPath(); ctx.moveTo(0, h * .80); ctx.lineTo(w, h * .84); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.fill();
    ctx.fillStyle = '#2b2f34';
    rr(ctx, w * .08, h * .64, w * .16, h * .2, 12 * d); ctx.fill();
    rr(ctx, w * .55, h * .66, w * .16, h * .2, 12 * d); ctx.fill();
  }
  // HUD
  const mph = (fr[who === 'fit' ? 7 : 8] / MPH);
  const brake = fr[who === 'fit' ? 9 : 10] > .3 && mph > .3;
  const gear = who === 'fit' ? 'D' : (S.t >= S.res.params.truckStart ? 'R' : 'P');
  const x = lookBack ? w * .08 : w * .3, y = lookBack ? h * .93 : h * .935;
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#f2f4f5'; ctx.font = `600 ${Math.round(h * .085)}px "Barlow Condensed", sans-serif`;
  ctx.fillText(mph.toFixed(0), x, y);
  ctx.font = `500 ${Math.round(h * .035)}px "IBM Plex Mono", monospace`; ctx.fillStyle = '#9aa6b1';
  ctx.fillText('MPH  ' + gear, x + (lookBack ? w * .1 : w * .09), y);
  if (brake) { ctx.fillStyle = '#ff4d4d'; ctx.fillText('● BRAKE', x - (lookBack ? -w * .1 : w * .1), y - h * .055); }
}

// ================= UI =================
const inputs = ['fitMph', 'prt', 'truckStart', 'startBack', 'truckMph', 'truckAccel', 'stopInto', 'payload'];
function readUI() {
  for (const k of inputs) S.p[k] = parseFloat($(k).value);
  S.p.fitBrakes = $('fitBrakes').checked;
}
function writeUI() {
  for (const k of inputs) $(k).value = S.p[k];
  $('fitBrakes').checked = S.p.fitBrakes;
  $('modeStop').setAttribute('aria-pressed', S.p.truckMode === 'stop'); $('modeGo').setAttribute('aria-pressed', S.p.truckMode !== 'stop');
  labels();
}
function labels() {
  $('fitMphV').textContent = `${S.p.fitMph.toFixed(1)} mph · ${(S.p.fitMph * MPH * 3.6).toFixed(0)} km/h`;
  $('prtV').textContent = `${S.p.prt.toFixed(2)} s`;
  $('truckStartV').textContent = `t = ${S.p.truckStart.toFixed(2)} s`;
  $('truckMphV').textContent = `${S.p.truckMph.toFixed(1)} mph`;
  $('startBackV').textContent = `${S.p.startBack.toFixed(0)} m · ${(S.p.startBack * FT).toFixed(0)} ft from the curb`;
  $('stopIntoV').textContent = `${S.p.stopInto.toFixed(1)} m · ${(S.p.stopInto * FT).toFixed(1)} ft`;
  $('truckAccelV').textContent = `${S.p.truckAccel.toFixed(1)} m/s² · ${(S.p.truckAccel / 9.81).toFixed(2)} g`;
  $('payloadV').textContent = `${S.p.payload} kg · ${(S.p.payload * KG2LB).toFixed(0)} lb`;
  $('prtField').hidden = !S.p.fitBrakes;
  $('stopField').hidden = S.p.truckMode !== 'stop';
  const distAt = -SCENE.fitStartX - 2.03 - 2 - S.p.fitMph * MPH * S.p.truckStart;
  $('startHint').textContent = distAt > 0 ? `When the truck starts moving, the Fit's bumper is ${distAt.toFixed(0)} m (${(distAt * FT).toFixed(0)} ft) from the driveway.` : `The Fit has already reached the driveway when the truck starts moving.`;
}

function run(keepTime) {
  S.res = simulate(Object.assign({}, S.p));
  $('scrub').max = S.res.duration.toFixed(3);
  if (!keepTime) { const imp = S.res.impact; S.t = Math.max(0, (imp ? imp.t : S.res.duration) - 4.5); S.playing = true; }
  S.t = Math.min(S.t, S.res.duration);
  $('play').textContent = S.playing ? 'Pause' : 'Play';
  renderData();
  document.querySelectorAll('.card').forEach(c => c.classList.toggle('active', c.dataset.id === S.active));
  scheduleSweep();
}

function sevOf(dv) {
  if (dv < 8) return ['Minor', 'var(--good)'];
  if (dv < 15) return ['Moderate', 'var(--warn)'];
  return ['Serious', 'var(--bad)'];
}

function renderData() {
  const r = S.res, k = KIND[r.kind];
  $('kind').innerHTML = `<i class="dot" style="background:var(${k.color})"></i><span>${k.label}</span>`;
  $('scope').innerHTML = !r.impact ? '<i class="dot" style="background:var(--none)"></i>No contact: outside the study case'
    : r.inScope ? '<i class="dot" style="background:var(--good)"></i>In the study case: Fit\u2019s right front quarter panel on the rear bumper'
    : `<i class="dot" style="background:var(--warn)"></i>Outside the study case: ${r.zoneFit} on ${r.zoneTr}`;
  const st = [];
  const row = (a, b) => st.push(`<div class="stat"><span>${a}</span><span>${b}</span></div>`);
  if (r.impact) {
    const [sv, sc] = sevOf(r.dvFitMph);
    $('dvBig').innerHTML = `${r.dvFitMph.toFixed(1)}<small>mph Fit delta-V</small>`;
    $('sev').innerHTML = `<span class="pill" style="margin-top:8px"><i class="dot" style="background:${sc}"></i>${sv} severity for the Fit's occupants</span>`;
    const fitSpeed = r.impact.fitSpeed / MPH, trSpeed = r.impact.trSpeed / MPH;
    $('summary').textContent = r.kind === 'fit-strikes' && r.rearEnd
      ? `The truck has finished backing out and is stopped in the lane facing south. The Fit rear-ends it at ${fitSpeed.toFixed(0)} mph${r.impact.fitBraking ? ' while braking' : ''}.`
      : r.kind === 'fit-strikes'
      ? `The Fit hits the truck at ${fitSpeed.toFixed(0)} mph${r.impact.fitBraking ? ' while braking' : ' without braking'}. The ${(r.masses.tr / r.masses.fit).toFixed(1)}× heavier truck barely moves, so the Fit absorbs most of the velocity change.`
      : r.kind === 'truck-strikes' && r.rearEnd
      ? `The truck has lined up in the Fit's lane but is still reversing at ${trSpeed.toFixed(0)} mph, so the two bumpers meet nearly head-on with a closing speed of ${r.closingMph.toFixed(0)} mph.`
      : r.kind === 'truck-strikes'
      ? `The truck, backing at ${trSpeed.toFixed(0)} mph, strikes the Fit's side as it passes at ${fitSpeed.toFixed(0)} mph. The push is sideways, so the Fit keeps much of its speed and is deflected.`
      : `Both vehicles are moving when the Fit's front corner meets the truck's rear bumper, at ${fitSpeed.toFixed(0)} and ${trSpeed.toFixed(0)} mph.`;
    row('First contact', `t = ${r.impact.t.toFixed(2)} s`);
    row('Fit speed at impact', `${fitSpeed.toFixed(1)} mph`);
    row('Truck speed at impact', `${trSpeed.toFixed(1)} mph`);
    row('Closing speed', `${r.closingMph.toFixed(1)} mph`);
    row('Truck top backing speed', `${(Math.max(...r.frames.filter(f => f[0] <= r.impact.t).map(f => f[8])) / MPH).toFixed(1)} mph`);
    row('Fit delta-V', `${r.dvFitMph.toFixed(1)} mph`);
    row('Truck delta-V', `${r.dvTrMph.toFixed(1)} mph`);
    row('Peak deceleration, Fit', `${r.peakGFit.toFixed(0)} g`);
    row('Peak deceleration, truck', `${r.peakGTr.toFixed(0)} g`);
    row('Maximum crush (both)', `${r.crushCm.toFixed(0)} cm · ${(r.crushCm / 2.54).toFixed(0)} in`);
    row('Damage on Fit', r.zoneFit);
    row('Damage on truck', r.zoneTr);
    row('Force direction (clock)', `Fit ${r.pdofFit} o'clock · truck ${r.pdofTr} o'clock`);
    row('Fit travels after impact', `${fmtFt(r.fitThrowM)}, turns ${fmtDeg(r.fitRotDeg)}`);
    row('Truck travels after impact', `${fmtFt(r.trThrowM)}, turns ${fmtDeg(r.trRotDeg)}`);
    const sec = (r.secondary || []).filter(s => s.a !== 'parked');
    row('Parked cars hit', sec.length ? sec.map(s => `${s.a === 'fit' ? 'Fit' : 'F-250 SD'} → ${PARKED[s.b].type.kind} at ${s.speedMph.toFixed(0)} mph`).join('; ') : 'none');
  } else {
    $('dvBig').innerHTML = `0<small>mph delta-V</small>`;
    $('sev').innerHTML = '';
    const ff = r.final.fit;
    const stopped = ff.x < -2;
    $('summary').textContent = stopped ? `The Fit driver brakes in time and stops short of the truck.` : `The Fit passes the driveway before the truck reaches its lane.`;
    row('Truck enters the street', r.hazardT !== null ? `t = ${r.hazardT.toFixed(2)} s` : 'does not');
    if (r.fitBrakeT !== null) row('Fit driver brakes', `t = ${r.fitBrakeT.toFixed(2)} s`);
  }
  $('stats').innerHTML = st.join('');
}

// ---------- gallery ----------
function buildGallery() {
  const g = $('gallery'); g.innerHTML = '';
  for (const pr of PRESETS) {
    const r = simulate(Object.assign({}, pr.p));
    pr.res = r;
    const k = KIND[r.kind];
    const el = document.createElement('button');
    el.className = 'card'; el.dataset.id = pr.id; el.type = 'button';
    const fr = r.final.fit, ft = r.final.tr;
    el.innerHTML = `<canvas></canvas><div class="body">
      <span class="tag"><i class="dot" style="background:var(${k.color})"></i>${k.label}</span>
      <h3>${pr.title}</h3><p>${pr.note}</p>
      <div class="kv">
        <div>Fit at impact<b>${r.impact ? (r.impact.fitSpeed / MPH).toFixed(0) + ' mph' : '—'}</b></div>
        <div>Fit delta-V<b>${r.impact ? r.dvFitMph.toFixed(1) + ' mph' : '0'}</b></div>
        <div>Fit moves after<b>${r.impact ? fmtFt(r.fitThrowM) : 'stopped'}</b></div>
      </div></div>`;
    el.addEventListener('click', () => { S.p = Object.assign({}, pr.p); S.active = pr.id; writeUI(); run(); window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });
    g.appendChild(el);
    requestAnimationFrame(() => drawThumb(el.querySelector('canvas'), r));
  }
}

// ---------- sweep chart ----------
let sweepJob = 0, sweepData = [];
function scheduleSweep() {
  const key = JSON.stringify(Object.assign({}, S.p, { truckStart: 0 }));
  if (key === scheduleSweep.key) { drawSweep(); return; }
  scheduleSweep.key = key;
  const job = ++sweepJob; sweepData = [];
  const ts = []; for (let x = 0; x <= 10.0001; x += 0.1) ts.push(+x.toFixed(2));
  let i = 0;
  const step = () => {
    if (job !== sweepJob) return;
    const t0 = performance.now();
    while (i < ts.length && performance.now() - t0 < 24) {
      const r = simulate(Object.assign({}, S.p, { truckStart: ts[i] }));
      sweepData.push({ ts: ts[i], kind: r.kind, scope: !!r.inScope, dv: r.impact ? r.dvFitMph : 0, v: r.impact ? r.impact.fitSpeed / MPH : 0, zone: r.impact ? r.zoneFit : '' });
      i++;
    }
    $('sweepProg').textContent = i < ts.length ? `Running ${i} of ${ts.length} simulations…` : `${ts.length} simulations`;
    drawSweep();
    if (i < ts.length) setTimeout(step, 0); else fillSweepTable();
  };
  setTimeout(step, 30);
}
function drawSweep() {
  const svg = $('sweep'), W = svg.clientWidth || 800, H = 300;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const m = { l: 46, r: 14, t: 12, b: 36 };
  const maxDv = Math.max(10, ...sweepData.map(d => d.dv));
  const yMax = Math.ceil(maxDv / 5) * 5;
  const X = x => m.l + x / 10 * (W - m.l - m.r), Y = y => H - m.b - y / yMax * (H - m.t - m.b);
  let s = '';
  for (let y = 0; y <= yMax; y += 5) s += `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(y)}" y2="${Y(y)}" stroke="var(--line)" stroke-width="1"/><text x="${m.l - 8}" y="${Y(y) + 4}" text-anchor="end">${y}</text>`;
  for (let x = 0; x <= 10; x += 1) s += `<text x="${X(x)}" y="${H - m.b + 18}" text-anchor="middle">${x}</text>`;
  s += `<text x="${(m.l + W - m.r) / 2}" y="${H - 4}" text-anchor="middle">truck starts backing at (s)</text>`;
  s += `<text x="12" y="${m.t + 4}" transform="rotate(-90 12 ${m.t + 4})" text-anchor="end">Fit delta-V (mph)</text>`;
  // current start time marker
  s += `<line x1="${X(S.p.truckStart)}" x2="${X(S.p.truckStart)}" y1="${m.t}" y2="${H - m.b}" stroke="var(--accent)" stroke-width="2" stroke-dasharray="4 3"/>`;
  for (const d of sweepData) {
    const col = `var(${KIND[d.kind].color})`;
    if (d.kind === 'miss') s += `<circle cx="${X(d.ts)}" cy="${Y(0)}" r="4" fill="var(--panel)" stroke="${col}" stroke-width="1.5"/>`;
    else if (!d.scope) s += `<path d="M${X(d.ts) - 3.5},${Y(d.dv) - 3.5}l7,7m0,-7l-7,7" stroke="var(--none)" stroke-width="1.5"/>`;
    else s += `<circle cx="${X(d.ts)}" cy="${Y(d.dv)}" r="4.5" fill="${col}" stroke="var(--panel)" stroke-width="2"/>`;
  }
  // hit targets
  for (const d of sweepData) s += `<rect class="hit" data-ts="${d.ts}" x="${X(d.ts) - (W - m.l - m.r) / 200}" y="${m.t}" width="${(W - m.l - m.r) / 100}" height="${H - m.t - m.b}" fill="transparent" style="cursor:pointer"/>`;
  svg.innerHTML = s;
  svg.querySelectorAll('.hit').forEach(el => {
    const d = sweepData.find(q => q.ts === +el.dataset.ts);
    el.addEventListener('mouseenter', e => {
      const tip = $('tip'); tip.hidden = false;
      tip.innerHTML = `Truck starts at <b>${d.ts.toFixed(1)} s</b><br>${d.kind !== 'miss' && !d.scope ? 'Outside the study case · ' : ''}${KIND[d.kind].label}${d.kind !== 'miss' ? `<br>Fit at impact <b>${d.v.toFixed(0)} mph</b>, delta-V <b>${d.dv.toFixed(1)} mph</b><br>${d.zone}` : ''}`;
      const bx = X(d.ts), wrap = svg.parentElement.getBoundingClientRect(), sr = svg.getBoundingClientRect();
      const px = (bx / W) * sr.width + (sr.left - wrap.left) + svg.parentElement.scrollLeft;
      tip.style.left = Math.min(px + 12, sr.width - 230) + 'px'; tip.style.top = (Y(d.dv) / H * sr.height - 10) + 'px';
    });
    el.addEventListener('mouseleave', () => { $('tip').hidden = true; });
    el.addEventListener('click', () => { S.p.truckStart = d.ts; S.active = null; writeUI(); run(); });
  });
}
function fillSweepTable() {
  $('sweepTbl').innerHTML = `<thead><tr><th class="n">Truck start (s)</th><th>In study case</th><th>Outcome</th><th class="n">Fit at impact (mph)</th><th class="n">Fit delta-V (mph)</th><th>Damage on Fit</th></tr></thead><tbody>` +
    sweepData.map(d => `<tr><td class="n">${d.ts.toFixed(1)}</td><td>${d.scope ? 'yes' : 'no'}</td><td>${KIND[d.kind].label}</td><td class="n">${d.kind === 'miss' ? '—' : d.v.toFixed(1)}</td><td class="n">${d.dv.toFixed(1)}</td><td>${d.zone || '—'}</td></tr>`).join('') + '</tbody>';
}
$('sweepLegend').innerHTML = ['fit-strikes', 'truck-strikes', 'corner', 'miss'].map(k =>
  `<span><svg width="12" height="12"><circle cx="6" cy="6" r="${k === 'miss' ? 4 : 5}" fill="${k === 'miss' ? 'var(--panel)' : `var(${KIND[k].color})`}" stroke="var(${KIND[k].color})" stroke-width="1.5"/></svg>${KIND[k].label}${k === 'miss' ? '' : ' (in study case)'}</span>`).join('')
  + '<span><svg width="12" height="12"><path d="M2.5,2.5l7,7m0,-7l-7,7" stroke="var(--none)" stroke-width="1.5"/></svg>Other contact, outside the study case</span>';

// ---------- specs ----------
(function specs() {
  const rows = [['Honda Fit', VEH.fit], ['Ford F-250 Super Duty', VEH.truck]];
  $('specs').innerHTML = rows.map(([n, v]) => {
    const kg = v.curb + v.occupant;
    return `<tr><td>${n}</td><td class="n">${v.L.toFixed(2)} m · ${(v.L * FT).toFixed(1)} ft</td><td class="n">${v.W.toFixed(2)} m</td><td class="n">${v.H.toFixed(2)} m</td><td class="n">${v.wheelbase.toFixed(2)} m</td><td class="n">${kg.toLocaleString()} kg · ${Math.round(kg * KG2LB).toLocaleString()} lb</td></tr>`;
  }).join('');
})();

// ---------- events ----------
let debounce;
for (const k of inputs) $(k).addEventListener('input', () => { readUI(); labels(); S.active = null; clearTimeout(debounce); debounce = setTimeout(() => run(), 60); });
$('fitBrakes').addEventListener('change', () => { readUI(); labels(); S.active = null; run(); });
$('modeStop').addEventListener('click', () => { S.p.truckMode = 'stop'; S.active = null; writeUI(); run(); });
$('modeGo').addEventListener('click', () => { S.p.truckMode = 'continue'; S.active = null; writeUI(); run(); });
$('play').addEventListener('click', () => { if (!S.playing && S.t >= S.res.duration - .01) S.t = 0; S.playing = !S.playing; $('play').textContent = S.playing ? 'Pause' : 'Play'; });
$('restart').addEventListener('click', () => { S.t = 0; S.playing = true; $('play').textContent = 'Pause'; });
$('toImpact').addEventListener('click', () => { if (S.res.impact) { S.t = Math.max(0, S.res.impact.t - 1.2); S.playing = true; $('play').textContent = 'Pause'; } });
$('scrub').addEventListener('input', e => { S.t = parseFloat(e.target.value); S.playing = false; $('play').textContent = 'Play'; });
$('truckView').addEventListener('change', () => {});
$('random').addEventListener('click', () => {
  const btn = $('random'); if (btn.disabled) return;
  btn.disabled = true; let tries = 0;
  const step = () => {
    for (let k = 0; k < 4; k++, tries++) {
      const q = Object.assign({}, S.p, { fitMph: Math.round((20 + Math.random() * 10) * 2) / 2, truckStart: Math.round(Math.random() * 1000) / 100 });
      const r = simulate(q);
      if (r.impact && r.inScope) { S.p = q; S.active = null; writeUI(); run(); btn.disabled = false; btn.textContent = 'Random in-study run'; return; }
    }
    btn.textContent = `Searching… ${tries} runs`;
    if (tries < 160) setTimeout(step, 0); else { btn.disabled = false; btn.textContent = 'None found with these truck settings, try again'; }
  };
  step();
});

// ---------- loop ----------
function tick(now) {
  const dt = Math.min(.05, (now - (S.last || now)) / 1000); S.last = now;
  if (S.playing && S.res) {
    let rate = parseFloat($('rate').value);
    const imp = S.res.impact;
    if ($('slowmo').checked && imp && S.t > imp.t - .5 && S.t < imp.t + 1.2) rate = Math.min(rate, .2);
    S.t += dt * rate;
    if (S.t >= S.res.duration) { S.t = S.res.duration; S.playing = false; $('play').textContent = 'Replay'; }
  }
  if (S.res) {
    $('scrub').value = S.t; $('tread').textContent = `t = ${S.t.toFixed(2)} s`;
    drawTop(); renderPOV($('povFit'), 'fit'); renderPOV($('povTruck'), 'tr');
  }
  requestAnimationFrame(tick);
}
window.addEventListener('resize', () => { drawSweep(); PRESETS.forEach(pr => { const c = document.querySelector(`.card[data-id="${pr.id}"] canvas`); if (c && pr.res) drawThumb(c, pr.res); }); });

writeUI(); buildGallery(); run(); requestAnimationFrame(tick);
