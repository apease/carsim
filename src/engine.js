// ===== Collision physics engine (SI units; world x = east, y = south, z = up) =====
const MPH = 0.44704, G = 9.81;

const SCENE = {
  roadHalf: 5.5,          // 11 m (36 ft) curb to curb: two 7 ft parking lanes + two 11 ft travel lanes
  curbS: 5.5,             // west curb line (driveway side)
  walkS0: 6.6, walkS1: 8.1, // west sidewalk, behind a 1.1 m grass strip
  walkN0: -8.1, walkN1: -6.6,
  drivewayX0: -2.0, drivewayX1: 2.0,
  fitLaneY: 1.65,         // southbound lane centre
  parkY: 4.3,             // centre line of cars parked along each curb
  parkInner: 3.35,        // street-side edge of the parked cars
  fitStartX: -110,
  // the driveway (and the lot it serves) drops away from the street once past the sidewalk
  slopeY0: 8.1,           // = walkS1, back edge of the west sidewalk
  slopeDeg: 10
};
const SLOPE_TAN = Math.tan(SCENE.slopeDeg * Math.PI / 180), SLOPE_SIN = Math.sin(SCENE.slopeDeg * Math.PI / 180);
// ground height (m, up +) at a world point: flat street and sidewalk, 10° downhill beyond the west sidewalk
function groundZ(x, y) { return y > SCENE.slopeY0 ? -(y - SCENE.slopeY0) * SLOPE_TAN : 0; }
// downhill pull along the ground on a wheel carrying load N (N), as [fx, fy]
function gradeForce(x, y, N) { return y > SCENE.slopeY0 ? [0, N * SLOPE_SIN] : [0, 0]; }

// ---- parked cars lining both curbs (deterministic layout) ----
const PARK_TYPES = [
  { kind: 'sedan', L: 4.85, W: 1.85, H: 1.45, m: 1550 },
  { kind: 'compact', L: 4.40, W: 1.78, H: 1.47, m: 1350 },
  { kind: 'suv', L: 4.75, W: 1.92, H: 1.75, m: 1900 },
  { kind: 'van', L: 5.15, W: 2.00, H: 1.78, m: 2050 }
];
const PARK_COLORS = ['#9aa0a6', '#2e4d70', '#7c2229', '#55595e', '#e6e6e0', '#34503f', '#b9a98b', '#24303d', '#8a8f63', '#6b6e73'];
const PARKED = (() => {
  let seed = 20261218;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const out = [];
  const add = (type, color, cx, side) => out.push({ type, color, cx, y: side * SCENE.parkY, th: side > 0 ? 0 : Math.PI, side });
  const pick = () => PARK_TYPES[Math.floor(rnd() * PARK_TYPES.length)];
  const col = () => PARK_COLORS[Math.floor(rnd() * PARK_COLORS.length)];
  // west curb: a tall SUV right up against the north edge of the driveway apron, a sedan on the south edge
  let x = -3.4; add(PARK_TYPES[2], '#4a5560', x - PARK_TYPES[2].L / 2, 1); x -= PARK_TYPES[2].L + 1.4;
  while (x > -118) { const t = pick(); if (rnd() < .1) x -= 6; add(t, col(), x - t.L / 2, 1); x -= t.L + 1.0 + rnd() * 1.4; }
  x = 3.4; add(PARK_TYPES[0], '#9aa0a6', x + PARK_TYPES[0].L / 2, 1); x += PARK_TYPES[0].L + 1.3;
  while (x < 70) { const t = pick(); if (rnd() < .1) x += 6; add(t, col(), x + t.L / 2, 1); x += t.L + 1.0 + rnd() * 1.4; }
  // east curb
  x = -118;
  while (x < 70) { const t = pick(); if (rnd() < .14) x += 6; add(t, col(), x + t.L / 2, -1); x += t.L + 1.0 + rnd() * 1.6; }
  return out;
})();
function parkSpec(t) { return { name: t.kind, L: t.L, W: t.W, H: t.H, wheelbase: t.L * 0.58, curb: t.m, occupant: 0, frontShare: 0.57, track: t.W - 0.28, driven: 'front' }; }

const VEH = {
  fit: {
    name: 'Honda Fit', color: '#141518',
    L: 4.06, W: 1.70, H: 1.52, wheelbase: 2.53,
    curb: 1130, occupant: 80,
    frontShare: 0.61,            // static weight on front axle
    track: 1.47, driven: 'front',
    eye: { x: -0.25, y: -0.37, z: 1.12 },
    maxAccel: 1.5
  },
  truck: {
    // F-250 Super Duty crew cab, 6¾ ft box: 250 in long, 80 in wide, 159.8 in wheelbase
    name: 'Ford F-250 Super Duty', color: '#f3f3f0',
    L: 6.35, W: 2.03, H: 2.03, wheelbase: 4.06,
    curb: 3270, occupant: 90,
    frontShare: 0.57,
    track: 1.74, driven: 'rear',
    eye: { x: 0.52, y: -0.45, z: 1.88 },
    maxAccel: 1.6
  }
};

// contact within this distance of the truck's rear face counts as the rear bumper (bumper plus its wraparound corner)
const REAR_BUMPER_DEPTH = 0.4;
// Fit body landmarks, metres from its centre along its length (front +)
const FIT_FENDER_REAR = 0.85;  // rear edge of the front fender / A-pillar base
const FIT_B_PILLAR = -0.2;     // rear edge of the front door
const FIT_CORNER_WRAP = 0.30;  // the quarter panel's share of the front face, measured in from the right side
const MU_ROAD = 0.75;      // dry asphalt
const MU_BODY = 0.35;      // sheet metal on sheet metal
const K_CRUSH = 2.6e5;     // N/m per contacting corner (≈ 5.2e5 N/m face-to-face)
const ZETA = 0.5;          // contact damping ratio → restitution ≈ 0.16

function makeBody(spec, mass, x, y, th) {
  // axle positions relative to box centre: assume CG at the box centre lengthwise
  // shifted so the static front/rear split matches frontShare
  const a = spec.wheelbase * (1 - spec.frontShare); // CG → front axle
  const b = spec.wheelbase * spec.frontShare;       // CG → rear axle
  // wheelbase centred in the box with overhangs; CG offset from box centre
  const I = mass * (spec.L * spec.L + spec.W * spec.W) / 12 * 1.05;
  const nf = mass * G * spec.frontShare / 2, nr = mass * G * (1 - spec.frontShare) / 2;
  const tw = spec.track / 2;
  return {
    spec, m: mass, I,
    x, y, th, vx: 0, vy: 0, w: 0,
    cg: -spec.wheelbase * (spec.frontShare - 0.5), // box centre offset from CG along body x (box centre = CG + cg*f)
    wheels: [
      { lx: a, ly: -tw, N: nf, front: true },
      { lx: a, ly: tw, N: nf, front: true },
      { lx: -b, ly: -tw, N: nr, front: false },
      { lx: -b, ly: tw, N: nr, front: false }
    ],
    steer: 0, drive: 0, brake: 0, skid: [false, false, false, false]
  };
}

function boxCorners(B) {
  const c = Math.cos(B.th), s = Math.sin(B.th);
  const cx = B.x + B.cg * c, cy = B.y + B.cg * s;
  const hl = B.spec.L / 2, hw = B.spec.W / 2;
  const out = [];
  for (const [u, v] of [[hl, -hw], [hl, hw], [-hl, hw], [-hl, -hw]]) {
    out.push([cx + u * c - v * s, cy + u * s + v * c]);
  }
  return out;
}

function toLocal(B, px, py) {
  const c = Math.cos(B.th), s = Math.sin(B.th);
  const cx = B.x + B.cg * c, cy = B.y + B.cg * s;
  const dx = px - cx, dy = py - cy;
  return [dx * c + dy * s, -dx * s + dy * c];
}

function pointVel(B, px, py) {
  const rx = px - B.x, ry = py - B.y;
  return [B.vx - B.w * ry, B.vy + B.w * rx];
}

function applyForce(acc, B, px, py, fx, fy) {
  acc.fx += fx; acc.fy += fy;
  acc.t += (px - B.x) * fy - (py - B.y) * fx;
}

function tireForces(B, acc) {
  const c = Math.cos(B.th), s = Math.sin(B.th);
  for (let i = 0; i < 4; i++) {
    const wh = B.wheels[i];
    const px = B.x + wh.lx * c - wh.ly * s, py = B.y + wh.lx * s + wh.ly * c;
    const [vx, vy] = pointVel(B, px, py);
    const ang = B.th + (wh.front ? B.steer : 0);
    const fx = Math.cos(ang), fy = Math.sin(ang);
    const vl = vx * fx + vy * fy, vt = -vx * fy + vy * fx;
    const Fmax = MU_ROAD * wh.N;
    // lateral: slip-angle law, saturating
    const slip = Math.atan2(vt, Math.max(Math.abs(vl), 1.0));
    let Ft = -Fmax * Math.tanh(slip / 0.12);
    // longitudinal: drive + brake + rolling resistance
    const isDriven = (B.spec.driven === 'front') === wh.front;
    let Fl = isDriven ? B.drive / 2 : 0;
    Fl -= (B.brake * 0.9 * Fmax + 0.015 * wh.N) * Math.tanh(vl / 0.15);
    // on the driveway slope gravity pulls the wheel downhill; applied straight to the body
    const [gx, gy] = gradeForce(px, py, wh.N);
    if (gx || gy) {
      applyForce(acc, B, px, py, gx, gy);
      // brakes held at a standstill resist the pull without creeping (static friction)
      const gl = gx * fx + gy * fy;
      if (B.brake > 0.2) Fl -= Math.max(-B.brake * 0.9 * Fmax, Math.min(B.brake * 0.9 * Fmax, gl)) * Math.max(0, 1 - Math.abs(vl) / 0.15);
    }
    // ABS keeps wheels rolling: lateral grip has priority, braking uses what is left
    const room = Math.sqrt(Math.max(0, Fmax * Fmax - Ft * Ft));
    if (Math.abs(Fl) > room) Fl = Math.sign(Fl) * room;
    B.skid[i] = Math.abs(vt) > 0.8 || (B.brake > 0.9 && Math.abs(vl) > 1.0);
    applyForce(acc, B, px, py, Fl * fx - Ft * fy, Fl * fy + Ft * fx);
  }
}

// Contact between box A's vertices and box B's interior.
function contactForces(A, B, accA, accB, state, tag, rec) {
  const corners = boxCorners(A);
  const hl = B.spec.L / 2, hw = B.spec.W / 2;
  const mEff = A.m * B.m / (A.m + B.m);
  const cDamp = 2 * ZETA * Math.sqrt(K_CRUSH * mEff);
  let any = false;
  for (let i = 0; i < 4; i++) {
    const [px, py] = corners[i];
    const [u, v] = toLocal(B, px, py);
    const key = tag + i;
    if (Math.abs(u) >= hl || Math.abs(v) >= hw) { delete state.face[key]; continue; }
    // persistent face choice, picked at first penetration
    let face = state.face[key];
    if (face === undefined) {
      const d = [hl - u, hl + u, hw - v, hw + v];
      face = d.indexOf(Math.min(...d));
      state.face[key] = face;
    }
    const depth = [hl - u, hl + u, hw - v, hw + v][face];
    if (depth <= 0) continue;
    const c = Math.cos(B.th), s = Math.sin(B.th);
    let nx, ny; // outward normal of B's face, world
    if (face === 0) { nx = c; ny = s; } else if (face === 1) { nx = -c; ny = -s; }
    else if (face === 2) { nx = -s; ny = c; } else { nx = s; ny = -c; }
    const [ax, ay] = pointVel(A, px, py), [bx, by] = pointVel(B, px, py);
    const rvx = ax - bx, rvy = ay - by;
    const dRate = -(rvx * nx + rvy * ny);
    const Fn = Math.max(0, K_CRUSH * depth + cDamp * dRate);
    const tx = -ny, ty = nx;
    const vt = rvx * tx + rvy * ty;
    const Ft = -MU_BODY * Fn * Math.tanh(vt / 0.3);
    const fx = Fn * nx + Ft * tx, fy = Fn * ny + Ft * ty;
    applyForce(accA, A, px, py, fx, fy);
    applyForce(accB, B, px, py, -fx, -fy);
    any = true;
    rec.push({ px, py, fx, fy, depth, first: tag });
  }
  return any;
}

function regionName(B, px, py, isTruck) {
  const [u, v] = toLocal(B, px, py);
  const hl = B.spec.L / 2, hw = B.spec.W / 2;
  const d = [hl - u, hl + u, hw - v, hw + v];
  const f = d.indexOf(Math.min(...d));
  const side = v > 0 ? 'right' : 'left';
  if (isTruck && hl + u < REAR_BUMPER_DEPTH) return Math.abs(v) > hw * 0.5 ? `rear bumper, ${v > 0 ? 'passenger' : 'driver'}-side corner` : 'rear bumper';
  if (f === 0) return Math.abs(v) > hw * 0.5 ? `front bumper, ${side} corner` : 'front bumper';
  if (f === 1) return Math.abs(v) > hw * 0.5 ? `rear bumper, ${side} corner` : 'rear bumper';
  const sideName = (f === 2 ? 'passenger' : 'driver') + ' side';
  const frac = (u + hl) / (2 * hl); // 0 rear → 1 front
  let part;
  if (isTruck) part = frac < 0.12 ? 'rear of bed' : frac < 0.42 ? 'bed' : frac < 0.75 ? 'crew cab doors' : 'front fender';
  else part = u > FIT_FENDER_REAR ? 'front quarter panel' : u > FIT_B_PILLAR ? 'front door' : u > -1.1 ? 'rear door' : 'rear quarter';
  return `${sideName}, ${part}`;
}

/*
 params: {
   fitMph, truckStart (s), truckMph (backing), truckMode: 'stop'|'continue',
   stopInto (m the truck's rear extends past the curb when it stops),
   steer: -1..1 (truck steering while reversing; + swings rear toward the Fit),
   fitBrakes: bool (driver brakes after perception-reaction time),
   prt (s), payload (kg in truck bed), tMax
 }
*/
function simulate(p, opts = {}) {
  const fitSpec = VEH.fit, trSpec = VEH.truck;
  const fit = makeBody(fitSpec, fitSpec.curb + fitSpec.occupant, SCENE.fitStartX, SCENE.fitLaneY, 0);
  const truckMass = trSpec.curb + trSpec.occupant + (p.payload || 0);
  // payload in the bed shifts weight rearward
  const trShare = (trSpec.frontShare * (trSpec.curb + trSpec.occupant) + 0.0 * (p.payload || 0)) / truckMass;
  const tr = makeBody(Object.assign({}, trSpec, { frontShare: trShare }), truckMass, 0, 0, Math.PI / 2);
  // place truck nose-in, rear bumper 4.0 m south of the curb (driveway apron)
  const rearY0 = SCENE.curbS + (p.startBack ?? 4.0);
  tr.y = rearY0 + trSpec.L / 2 - tr.cg; // box centre = CG + cg*f, f = +y
  tr.x = 0;
  fit.vx = p.fitMph * MPH;
  fit.x += -fit.cg;

  const parked = PARKED.map((c, i) => {
    const B = makeBody(parkSpec(c.type), c.type.m, 0, c.y, c.th);
    B.x = c.cx - B.cg * Math.cos(c.th); B.y = c.y - B.cg * Math.sin(c.th);
    B.brake = 1; B.awake = false; B.idx = i; return B;
  });
  const tracks = {};       // parked cars that get hit: index → { k0, poses }
  const secondary = [];    // later collisions involving parked cars
  const hitPairs = new Set();
  const nearBox = (A, B, m) => {
    for (const [P, Q] of [[A, B], [B, A]]) {
      const hl = Q.spec.L / 2 + m, hw = Q.spec.W / 2 + m;
      for (const [px, py] of boxCorners(P)) { const [u, v] = toLocal(Q, px, py); if (Math.abs(u) < hl && Math.abs(v) < hw) return true; }
    }
    return false;
  };
  let dt = 0.0005; const tMax = p.tMax || 22;
  let nextRec = 0; // record a frame every 5 ms
  const frames = [];
  const state = { face: {} };
  let t = 0, step = 0;
  let impact = null, contactNow = false, lastContactT = -1, sepT = null;
  let hazardT = null, fitBrakeT = null, truckBrakeT = null;
  let peakA_fit = 0, peakA_tr = 0, maxDepth = 0;
  let Jfit = [0, 0], Jtr = [0, 0], contactPts = [];
  let truckStopped = false;
  const fitTarget = p.fitMph * MPH;
  const backV = p.truckMph * MPH;
  // Backing manoeuvre: straight out of the driveway, then full lock so the rear swings
  // up-street (toward the oncoming Fit) and the truck ends up in the Fit's lane facing
  // the same way, ready to drive off. 'stop' = the driver halts partway through the turn.
  const DMAX = 0.62;                                   // front-wheel lock, rad
  const trB = -tr.wheels[2].lx;                        // CG → rear axle
  const R = trSpec.wheelbase / Math.tan(DMAX);         // rear-axle turn radius
  // with cars parked along the curb, the driver backs straight until the rear is past them, then turns
  const rearTurnY = SCENE.parkInner - 0.25;
  const yFar = -SCENE.parkInner + 0.6;
  // street-side-most point of the truck's rear (either rear corner)
  const rearMinY = () => { const cs = boxCorners(tr); return Math.min(cs[2][1], cs[3][1]); };
  const thEnd = 0.04;
  // 'stop': the driver backs straight out and stops with the rear bumper this far past the curb
  const stopRearY = SCENE.curbS - (p.stopInto ?? 3.5);
  const accel = p.truckAccel || trSpec.maxAccel;
  let turning = false;
  // fastest the driver takes the full-lock turn: about 0.3 g sideways (9 mph)
  const vTurn = Math.sqrt(3.0 * R);
  // unwinding the wheel at the end of the turn carries the truck a little further across; aim short of the lane centre by this much
  const LANE_BIAS = 0.4;
  let restT = null;
  let gradeFelt = 0; // the truck driver's throttle allowance for the slope, lagging the slope itself

  const rearOf = B => { const hl = B.spec.L / 2; return [B.x + (B.cg - hl) * Math.cos(B.th), B.y + (B.cg - hl) * Math.sin(B.th)]; };

  while (t < tMax) {
    // coarse steps while the vehicles are far apart, fine steps near and during contact
    let fine = contactNow || Math.hypot(fit.x - tr.x, fit.y - tr.y) < 10;
    const cand = [];
    for (const P of parked) {
      for (const M of [fit, tr]) {
        if (Math.abs(M.x - P.x) < 7 && Math.abs(M.y - P.y) < 7 && nearBox(M, P, 0.3)) { cand.push([M, P]); fine = true; }
      }
      if (P.awake) { fine = true; for (const Q of parked) if (Q !== P && Q.idx > P.idx && Math.abs(Q.x - P.x) < 7 && Math.abs(Q.y - P.y) < 3 && nearBox(P, Q, 0.3)) cand.push([P, Q]); }
    }
    dt = fine ? 0.0005 : 0.0025;
    // ---- drivers ----
    const fitVl = fit.vx * Math.cos(fit.th) + fit.vy * Math.sin(fit.th);
    const trVl = tr.vx * Math.cos(tr.th) + tr.vy * Math.sin(tr.th);
    const [, rearY] = rearOf(tr);
    if (hazardT === null && rearY < SCENE.parkInner) hazardT = t; // truck emerges from behind the parked cars
    if (p.fitBrakes && hazardT !== null && fitBrakeT === null) fitBrakeT = hazardT + p.prt;
    if (impact && fitBrakeT === null) fitBrakeT = impact.t + 0.8; // startled braking after a crash
    if (impact && (fitBrakeT === null || fitBrakeT > impact.t + 0.8)) fitBrakeT = Math.min(fitBrakeT ?? 1e9, impact.t + 0.8);

    if (fitBrakeT !== null && t >= fitBrakeT) { fit.drive = 0; fit.brake = Math.min(1, (t - fitBrakeT) / 0.25); }
    else if (impact) { fit.drive = 0; fit.brake = 0; }
    else { fit.drive = Math.max(-2000, Math.min(2500, fit.m * 2 * (fitTarget - fitVl))); fit.brake = 0; }

    if (impact) {
      if (truckBrakeT === null) truckBrakeT = impact.t + 0.5;
      tr.drive = 0;
      tr.brake = truckStopped ? 1 : (t >= truckBrakeT ? 1 : 0);
    } else if (t < p.truckStart) {
      tr.drive = 0; tr.brake = 1;
    } else if (truckStopped) {
      tr.drive = 0; tr.brake = 1;
    } else {
      // The driver backs straight, then turns so the truck ends parallel to the street, facing south,
      // centred in the southbound lane. On an arc of radius r the rear axle drops r·sin(heading) toward
      // the lane, so the turn starts when that equals the full-lock radius (a little early to allow for
      // winding the wheel), and the steering then follows the radius still needed.
      const raY = tr.y + tr.wheels[2].lx * Math.sin(tr.th);
      const toLane = raY - (SCENE.fitLaneY + LANE_BIAS);
      if (!turning && toLane <= R + Math.abs(trVl) * 0.26) turning = true;
      let target = 0;
      if (turning) {
        const rReq = Math.max(0.05, toLane) / Math.max(0.05, Math.sin(tr.th));
        target = Math.min(DMAX, Math.atan(trSpec.wheelbase / rReq)) * Math.max(0, Math.min(1, tr.th / Math.max(0.04, Math.abs(trVl) * 0.3 / R)));
      }
      tr.steer += Math.max(-1.2 * dt, Math.min(1.2 * dt, target - tr.steer)) ;
      // stop for the turn angle reached, or before the rear reaches the cars parked across the street
      const remain = p.truckMode === 'stop' ? Math.max(0, rearMinY() - stopRearY)
        : Math.min((turning ? 0 : Math.max(0, toLane - R)) + R * Math.max(0, tr.th - thEnd), Math.max(0, rearMinY() - yFar));
      const dec = Math.min(6, Math.max(2.5, 1.5 * accel));
      // slow for the turn before starting it, then hold the turn speed
      const vCap = turning ? Math.min(backV, vTurn) : Math.min(backV, Math.sqrt(vTurn * vTurn + 2 * dec * Math.max(0, toLane - R - Math.abs(trVl) * 0.26)));
      const vDes = Math.min(vCap, Math.sqrt(Math.max(0, 2 * dec * remain)));
      if (remain <= 0.03 && Math.abs(trVl) < 0.35) truckStopped = true;
      // reversing: desired longitudinal velocity is negative
      const err = -vDes - trVl;
      // the slope pulls the truck forward (toward the house); the driver adds throttle for it, with a lag
      let gL = 0;
      { const c = Math.cos(tr.th), s = Math.sin(tr.th);
        for (const wh of tr.wheels) { const [gx, gy] = gradeForce(tr.x + wh.lx * c - wh.ly * s, tr.y + wh.lx * s + wh.ly * c, wh.N); gL += gx * c + gy * s; } }
      gradeFelt += (gL - gradeFelt) * Math.min(1, dt / 0.5);
      const F = tr.m * Math.max(-3, Math.min(3, 2.5 * err)) - gradeFelt;
      if (F < 0) { tr.drive = Math.max(F, -tr.m * accel - Math.max(0, gradeFelt)); tr.brake = 0; }
      else { tr.drive = 0; tr.brake = Math.min(1, F / (MU_ROAD * tr.m * G)); }
      if (truckStopped) { tr.drive = 0; tr.brake = 1; }
    }

    // ---- forces ----
    const aF = { fx: 0, fy: 0, t: 0 }, aT = { fx: 0, fy: 0, t: 0 };
    tireForces(fit, aF); tireForces(tr, aT);
    const rec = [];
    const c1 = contactForces(fit, tr, aF, aT, state, 'f', rec);
    const c2 = contactForces(tr, fit, aT, aF, state, 't', rec);
    // parked cars
    const accOf = new Map([[fit, aF], [tr, aT]]);
    const accFor = B => { if (!accOf.has(B)) { const a = { fx: 0, fy: 0, t: 0 }; accOf.set(B, a); } return accOf.get(B); };
    for (const P of parked) if (P.awake) tireForces(P, accFor(P));
    for (const [A, B] of cand) {
      const junk = [];
      const key = (A === fit ? 'F' : A === tr ? 'T' : 'P' + A.idx) + '-' + (B.idx ?? '');
      const hitA = contactForces(A, B, accFor(A), accFor(B), state, key + 'a', junk);
      const hitB = contactForces(B, A, accFor(B), accFor(A), state, key + 'b', junk);
      if (hitA || hitB) {
        for (const Q of [A, B]) if (Q.idx !== undefined && !Q.awake) { Q.awake = true; if (!(Q.idx in tracks)) tracks[Q.idx] = { k0: frames.length, poses: [] }; if (!accOf.has(Q)) tireForces(Q, accFor(Q)); }
        if (!hitPairs.has(key)) {
          hitPairs.add(key);
          const rv = Math.hypot(A.vx - B.vx, A.vy - B.vy);
          secondary.push({ t, a: A === fit ? 'fit' : A === tr ? 'tr' : 'parked', b: B.idx, speedMph: rv / MPH });
        }
        fine = true;
      }
    }
    // body contact force only (for peak g), measured before tires added? approximate with contact recs
    if (c1 || c2) {
      if (!impact) {
        impact = {
          t, fitV: [fit.vx, fit.vy], trV: [tr.vx, tr.vy],
          fitSpeed: Math.hypot(fit.vx, fit.vy), trSpeed: Math.hypot(tr.vx, tr.vy),
          fitPose: { x: fit.x, y: fit.y, th: fit.th }, trPose: { x: tr.x, y: tr.y, th: tr.th },
          truckMoving: Math.hypot(tr.vx, tr.vy) > 0.2,
          fitBraking: fit.brake > 0.5
        };
      }
      contactNow = true; lastContactT = t;
      rec.forEach(r => { maxDepth = Math.max(maxDepth, r.depth); if (sepT === null) contactPts.push([r.px, r.py, Math.hypot(r.fx, r.fy)]); });
      const fFit = splitFitForce(rec);
      Jfit[0] += fFit[0] * dt; Jfit[1] += fFit[1] * dt;
      Jtr[0] -= fFit[0] * dt; Jtr[1] -= fFit[1] * dt;
      const fm = Math.hypot(fFit[0], fFit[1]);
      peakA_fit = Math.max(peakA_fit, fm / fit.m / G);
      peakA_tr = Math.max(peakA_tr, fm / tr.m / G);
    }
    if (impact && sepT === null && ((contactNow && t - lastContactT > 0.03) || t - impact.t > 0.3)) {
      contactNow = false;
      {
        sepT = t;
        impact.fitVafter = [fit.vx, fit.vy]; impact.trVafter = [tr.vx, tr.vy];
      }
    }

    // ---- integrate ----
    for (const [B, a] of accOf) {
      B.vx += a.fx / B.m * dt; B.vy += a.fy / B.m * dt; B.w += a.t / B.I * dt;
      B.x += B.vx * dt; B.y += B.vy * dt; B.th += B.w * dt;
    }

    if (t >= nextRec - 1e-9) {
      nextRec += 0.005;
      frames.push([t, fit.x, fit.y, fit.th, tr.x, tr.y, tr.th,
        Math.hypot(fit.vx, fit.vy), Math.hypot(tr.vx, tr.vy), fit.brake, tr.brake,
        fit.skid.reduce((m, s, i) => m | (s ? 1 << i : 0), 0) | tr.skid.reduce((m, s, i) => m | (s ? 1 << (i + 4) : 0), 0),
        trVl < -0.05 ? -1 : 0, fitVl]);
      for (const i in tracks) { const P = parked[i]; tracks[i].poses.push([P.x, P.y, P.th]); }
    }
    step++; t += dt;

    const still = Math.hypot(fit.vx, fit.vy) < 0.03 && Math.hypot(tr.vx, tr.vy) < 0.03 && Math.abs(fit.w) < 0.01 && Math.abs(tr.w) < 0.01
      && parked.every(P => !P.awake || (Math.hypot(P.vx, P.vy) < 0.03 && Math.abs(P.w) < 0.01));
    if (impact && still) { if (restT === null) restT = t; if (t - restT > 0.6) break; }
    if (!impact && fit.x > 45) { if (restT === null) restT = t; if (t - restT > 1.0) break; }
    if (!impact && fitVl < 0.03 && fitBrakeT !== null && t > fitBrakeT + 0.5 && (truckStopped || t > p.truckStart + 12)) { if (restT === null) restT = t; if (t - restT > 1.5) break; }
  }
  if (impact && !impact.fitVafter) { impact.fitVafter = [fit.vx, fit.vy]; impact.trVafter = [tr.vx, tr.vy]; }

  const result = {
    params: p, frames, impact, hazardT, fitBrakeT,
    final: { fit: { x: fit.x, y: fit.y, th: fit.th }, tr: { x: tr.x, y: tr.y, th: tr.th } },
    masses: { fit: fit.m, tr: tr.m }, duration: t,
    tracks, secondary, parkCg: parked.map(P => P.cg),
    cg: { fit: fit.cg, tr: tr.cg }, wheels: { fit: fit.wheels.map(w => [w.lx, w.ly]), tr: tr.wheels.map(w => [w.lx, w.ly]) }
  };
  if (impact) {
    const dvF = Math.hypot(impact.fitVafter[0] - impact.fitV[0], impact.fitVafter[1] - impact.fitV[1]);
    const dvT = Math.hypot(impact.trVafter[0] - impact.trV[0], impact.trVafter[1] - impact.trV[1]);
    // force-weighted contact centroid
    let sx = 0, sy = 0, sw = 0; for (const [x, y, w] of contactPts) { sx += x * w; sy += y * w; sw += w; }
    const cx = sx / sw, cy = sy / sw;
    const fitAtImpact = Object.assign({}, fit, impact.fitPose), trAtImpact = Object.assign({}, tr, impact.trPose);
    const rv = [impact.fitV[0] - impact.trV[0], impact.fitV[1] - impact.trV[1]];
    Object.assign(result, {
      closingMph: Math.hypot(rv[0], rv[1]) / MPH,
      dvFitMph: dvF / MPH, dvTrMph: dvT / MPH,
      peakGFit: peakA_fit, peakGTr: peakA_tr,
      crushCm: maxDepth * 100,
      pdofFit: clock(Jfit, impact.fitPose.th), pdofTr: clock(Jtr, impact.trPose.th),
      contact: [cx, cy],
      zoneFit: regionName(fitAtImpact, cx, cy, false),
      zoneTr: regionName(trAtImpact, cx, cy, true),
      // the striking vehicle: the one whose front/rear face did the hitting
      kind: impact.truckMoving ? 'truck-strikes' : 'fit-strikes',
      fitThrowM: Math.hypot(fit.x - impact.fitPose.x, fit.y - impact.fitPose.y),
      trThrowM: Math.hypot(tr.x - impact.trPose.x, tr.y - impact.trPose.y),
      fitRotDeg: (fit.th - impact.fitPose.th) * 180 / Math.PI,
      trRotDeg: (tr.th - impact.trPose.th) * 180 / Math.PI
    });
    // refine kind: if the truck was moving but the Fit's front face hit the truck's side, it's a Fit-strikes-moving-truck case
    // study case: the Fit's right front quarter panel (the fender, ahead of the front door, including where it
    // wraps the front-right corner) against the truck's rear bumper
    const [fu, fv] = toLocal(fitAtImpact, cx, cy), [tu, tv] = toLocal(trAtImpact, cx, cy);
    result.fitLocal = [fu, fv]; result.trLocal = [tu, tv];
    result.inScope = fu > FIT_FENDER_REAR && fv > fitAtImpact.spec.W / 2 - FIT_CORNER_WRAP && tu < -trAtImpact.spec.L / 2 + REAR_BUMPER_DEPTH && Math.abs(tv) < trAtImpact.spec.W / 2 + 0.15;
    const fitFront = /front bumper/.test(result.zoneFit), trRear = /rear bumper/.test(result.zoneTr);
    let rel = Math.abs(((impact.trPose.th - impact.fitPose.th) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI) * 180 / Math.PI;
    result.angleDeg = rel; // 0 = both pointing the same way
    const trMoving = impact.trSpeed > 0.45;
    result.rearEnd = fitFront && trRear && rel < 25;
    if (result.rearEnd && impact.trSpeed > 0.9) result.kind = 'truck-strikes';
    else if (fitFront && trRear && trMoving && rel >= 25) result.kind = 'corner';
    else if (fitFront) result.kind = 'fit-strikes';
    else if (trMoving) result.kind = 'truck-strikes';
    else result.kind = 'fit-strikes';
  } else {
    result.kind = 'miss';
  }
  return result;
}

// rec entries pushed from contactForces(fit, tr) carry force on fit (first body);
// entries from contactForces(tr, fit) carry force on truck. We tag them via onA index ordering.
function splitFitForce(rec) {
  let fx = 0, fy = 0;
  for (const r of rec) { const s = r.first === 'f' ? 1 : -1; fx += s * r.fx; fy += s * r.fy; }
  return [fx, fy];
}

function clock(J, th) {
  // direction the force comes from, relative to the vehicle heading, as clock hours
  const fx = Math.cos(th), fy = Math.sin(th);
  const sx = -J[0], sy = -J[1];
  const fwd = sx * fx + sy * fy, right = -sx * fy + sy * fx;
  let a = Math.atan2(right, fwd) * 180 / Math.PI; if (a < 0) a += 360;
  let h = Math.round(a / 30) % 12; if (h === 0) h = 12;
  return h;
}

if (typeof module !== 'undefined') module.exports = { groundZ, simulate, VEH, SCENE, MPH, boxCorners, makeBody, PARKED };
