// The cloth: tens of thousands of small squares of silk on a slow swell, drawn for film. No library.
// First the graphics card adds up, once, how this silk reflects three large soft lights, for every angle, into small tables;
// then each square looks up its light by its angle. A picture of the film is the average of many drawings, spread over the
// time the shutter is open and over fractions of a point: so nothing flickers and nothing jerks.

const rad = (d) => d * Math.PI / 180, TAU = Math.PI * 2
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const mix = (a, b, t) => a + (b - a) * t
const step3 = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const f1 = (x) => { const s = Number(x).toFixed(7); return s }
const v3 = (a) => `vec3(${a.map(f1).join(',')})`

/** Everything the still was made with, and how it moves. Lengths in units of the cloth, angles in degrees, time in seconds. */
export const SCENE = {
  cloth: { at: [0.9659, 0, 0.8697], dir: -42, len: 20, phase: 1.6, phaseC: 0.02, phaseC2: 0.35, amp0: 34, amp1: 32, ampC: [-14, 12], sharp: 0.1, sharpPh: 1 },
  // everything that moves comes back to where it was after this many seconds: the film of it has no seam, and film and live cloth show the same moment
  loop: 14,
  // the waves that travel, heavy, from the loose edge into the cloth: each runs one whole length in a loop
  waves: [{ amp: 4.5, len: 8.5, dir: 52, ph: 1, turns: -1 }, { amp: 12, len: 16, dir: -8, ph: 0.4, turns: -1 }],
  // size: how much a square is larger than its place; joint: how dark the line between two squares is
  grid: { turn: 45, pitch: 0.125, size: 0.146, lap: [2.2, 1.6], jitter: 1, shade: 0.05, joint: 0.6, a: [-24, 24], c: [-24, 24], lining: 0.03 },
  // the wave loosens the edge a little as it passes; and one after the other small groups of squares lift, drift and find their place
  lift: { amount: 0.16, start: 100, own: 0.42, float: 0.2, group: 0, rise: 0.15, stay: 0.24, fall: 0.5 },
  lights: [
    { az: 86, el: 21, w: 46, h: 24, color: [1, 0.61, 0.31], power: 34, soft: 0.7 },
    { az: 96, el: 52, w: 60, h: 24, color: [0.42, 1, 0.84], power: 1.5, soft: 0.8 },
    { az: 20, el: 70, w: 80, h: 50, color: [0.4, 0.82, 1], power: 0.5, soft: 0.9 },
  ],
  env: { sunside: [-1, 0, -0.25], horizonCool: [0.05, 0.1, 0.12], horizonWarm: [0.42, 0.26, 0.15], top: [0.07, 0.13, 0.155], rise: 0.7, below: [0.02, 0.035, 0.04] },
  material: {
    base: [0.004, 0.04, 0.054], yarn1: [[0.012, 0.17, 0.225], [0.05, 0.46, 0.46], [0.96, 0.565, 0.215]], yarn2: [[0.02, 0.16, 0.2], [0.12, 0.38, 0.36], [1, 0.61, 0.265]],
    turn: [0.04, 0.24, 0.28, 0.46], w1: 0.62, w2: 0.5, along: 0.12, across: 0.22, threads: 15, wobble: 1.2, ridge: 0.26, slub: 0.2, cushion: 0.22, groove: 0.25,
  },
  grade: { exposure: 1.3, contrast: 1.2, high: [1.055, 0.98, 0.945], low: [1.02, 1, 0.93], saturation: 0.97, white: 8, grain: 0.012 },
}
export const LOOSE = {
  scale: 14, width: 1.9, freq: 0.13, rough: 0.9, grain: 0.16, whole: 0.4, fade: 0.9, fadePow: 1.4, ease: 0.8, pow: 1.6, wind: [0.15, 0.55, -0.35], swell: 0.6, normal: 0.05,
  spread: 0.1, axis: [0.7, 0, -0.7], open: 25, curl: 2, spin: 25, spinPow: 1.7, part: 1.45, partPow: 1.28, shrink: 0.12, lining: -0.5,
}
const CAMERA = { pos: [0, 17, 20], look: [0, 0, 0], fov: 27, lens: 0.34, focus: [0, -1.61, -1.9], focusNormal: [-0.123, 0.992, 0.013], shift: [0, 0] }
/** The cuts of the picture: how much of the cloth is seen (units across), where its middle lies, and where the cloth ends, in parts of the frame. */
export const see = (aspect, across, x = 0, y = 0) => { const D = 26.25, t = across / aspect / 2 / D; return { ...CAMERA, fov: 2 * Math.atan(t) * 180 / Math.PI, shift: [x / D / (t * aspect), y / D / t] } }
export const CUTS = {
  wide: {
    aspect: 1.44, camera: CAMERA,
    loose: { ...LOOSE, edge: [[0, 0.86], [0.2, 0.775], [0.45, 0.575], [0.62, 0.37], [0.8, 0.13], [0.95, -0.06]],
      groups: [[0.12, 0.71, 13.8, 0.98], [0.74, 0.13, 1.2, 1.03], [0.3, 0.64, 2.6, 0.92], [0.64, 0.27, 4, 0.86], [0.05, 0.78, 5.2, 0.98], [0.86, 0.02, 6.4, 1.09], [0.22, 0.695, 7.7, 0.92], [0.7, 0.19, 9, 0.92], [0.36, 0.6, 10.2, 0.86], [0.1, 0.75, 11.3, 0.92], [0.93, -0.04, 12.4, 1.03]], clear: [[-0.3, -0.3, 0.5, 0.4, 0.05], [-0.3, 0.3, 0.375, 0.5, 0.05], [-0.3, -0.3, 0.56, 0.075, 0.03]] },
  },
  middle: {
    aspect: 1.12, camera: see(1.12, 18.4, 0, -1),
    loose: { ...LOOSE, scale: 17, groups: [[0.12, 0.64, 13.8, 0.98], [0.76, 0.17, 1.4, 1.03], [0.3, 0.58, 3.1, 0.92], [0.6, 0.35, 4.9, 0.86], [0.04, 0.68, 6.7, 0.98], [0.9, 0.03, 8.5, 1.03], [0.22, 0.61, 10.3, 0.92], [0.68, 0.27, 12.1, 0.92]], edge: [[0, 0.74], [0.2, 0.67], [0.45, 0.52], [0.65, 0.34], [0.85, 0.12], [1, -0.04]], clear: [[-0.3, -0.3, 0.56, 0.3, 0.05], [-0.3, 0.2, 0.5, 0.46, 0.05], [-0.3, -0.3, 0.66, 0.08, 0.03]] },
  },
  hand: {
    aspect: 0.48, camera: see(0.48, 5.6, -0.6, -2.4),
    loose: { ...LOOSE, scale: 14, groups: [[0.24, 0.365, 13.8, 0.71], [0.86, 0.225, 1.9, 0.71], [0.55, 0.295, 4.2, 0.69], [0.08, 0.395, 6.5, 0.69], [0.72, 0.255, 8.8, 0.69], [0.38, 0.335, 11.2, 0.69]], edge: [[-0.3, 0.52], [0, 0.44], [0.5, 0.332], [1, 0.222], [1.3, 0.15]], clear: [[-1, -1, 2, 0.155, 0.045]] },
  },
}

// ---- chance and form, the same as in the renderer of the still
export function hash2(i, j, s) {
  let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ Math.imul(s | 0, 1274126177)
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; h = Math.imul(h, 2246822519); h ^= h >>> 13
  return (h >>> 0) / 4294967296
}
function noise(x, y, s) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j
  const a = u * u * u * (u * (u * 6 - 15) + 10), b = v * v * v * (v * (v * 6 - 15) + 10)
  return mix(mix(hash2(i, j, s), hash2(i + 1, j, s), a), mix(hash2(i, j + 1, s), hash2(i + 1, j + 1, s), a), b) * 2 - 1
}
function curve(p) {
  const n = p.length, m = (k) => k <= 0 ? (p[1][1] - p[0][1]) / (p[1][0] - p[0][0]) : k >= n - 1 ? (p[n - 1][1] - p[n - 2][1]) / (p[n - 1][0] - p[n - 2][0]) : (p[k + 1][1] - p[k - 1][1]) / (p[k + 1][0] - p[k - 1][0])
  return (x) => {
    if (x <= p[0][0]) return p[0][1] + (x - p[0][0]) * m(0)
    if (x >= p[n - 1][0]) return p[n - 1][1] + (x - p[n - 1][0]) * m(n - 1)
    let i = 0; while (x > p[i + 1][0]) i++
    const h = p[i + 1][0] - p[i][0], u = (x - p[i][0]) / h, u2 = u * u, u3 = u2 * u
    return p[i][1] * (2 * u3 - 3 * u2 + 1) + m(i) * h * (u3 - 2 * u2 + u) + p[i + 1][1] * (-2 * u3 + 3 * u2) + m(i + 1) * h * (u3 - u2)
  }
}
export function cameraOf(c, aspect) {
  const F = norm(sub(c.look, c.pos)), R = norm(cross(F, [0, 1, 0])), U = cross(R, F)
  return { ...c, F, R, U, aspect, tan: Math.tan(rad(c.fov) / 2), N: norm(c.focusNormal) }
}
export function lightOf(l) {
  const a = rad(l.az), e = rad(l.el), d = [Math.cos(a) * Math.cos(e), Math.sin(e), -Math.sin(a) * Math.cos(e)]
  const u = norm(cross([0, 1, 0], d)), v = cross(d, u)
  return { d, u, v, ex: Math.tan(rad(l.w) / 2), ey: Math.tan(rad(l.h) / 2), color: l.color.map((x) => x * l.power), soft: l.soft }
}

/** The cloth as a net of 175 x 53 knots: along each thread an angle, summed up into a line, so that it bends and never stretches. */
export function net(S) {
  const w = S.cloth, NA = 175, NC = 53, da = 0.3, dc = 1, a0 = -26.1, c0 = -26, mid = 87, n = NA * NC
  const still = new Float32Array(n), sins = S.waves.map(() => new Float32Array(n)), coss = S.waves.map(() => new Float32Array(n)), amps = S.waves.map((r) => rad(r.amp))
  for (let j = 0, k = 0; j < NC; j++) for (let i = 0; i < NA; i++, k++) {
    const a = a0 + i * da, c = c0 + j * dc
    const ph = w.phase + w.phaseC * c + w.phaseC2 * Math.sin(c * 0.13 + 0.7)
    still[k] = rad(mix(w.amp0, w.amp1, step3(w.ampC[0], w.ampC[1], c))) * (Math.sin(TAU * a / w.len + ph) + w.sharp * Math.sin(2 * TAU * a / w.len + 2 * ph + w.sharpPh))
    S.waves.forEach((r, q) => { const x = TAU * (a * Math.cos(rad(r.dir)) + c * Math.sin(rad(r.dir))) / r.len + r.ph; sins[q][k] = Math.sin(x); coss[q][k] = Math.cos(x) })
  }
  const data = new Float32Array(n * 4), there = new Uint8Array(n).fill(1)
  const dir = rad(w.dir), W = [Math.cos(dir), 0, -Math.sin(dir)], C = [Math.sin(dir), 0, Math.cos(dir)]
  // the way to the low sun over the cloth, for the shade that one fold throws on the next
  const sun = lightOf(S.lights[0]).d, sw = dot(sun, W), sc = dot(sun, C), sh = Math.hypot(sw, sc), ew = sw / sh, ec = sc / sh, el = Math.atan2(sun[1], sh)
  const t0 = Math.tan(el - 0.15), t1 = Math.tan(el + 0.15), far = [0.6, 1.2, 1.9, 2.7, 3.6, 4.7, 6, 7.6, 9.4]
  return {
    NA, NC, da, dc, a0, c0, W, C, data, there,
    at(time) {
      const cw = S.waves.map((r) => Math.cos(TAU * r.turns * time / S.loop)), swv = S.waves.map((r) => Math.sin(TAU * r.turns * time / S.loop)), m = S.waves.length
      for (let j = 0; j < NC; j++) {
        const o = j * NA
        for (let i = 0; i < NA; i++) { let th = still[o + i]; for (let q = 0; q < m; q++) th += amps[q] * (sins[q][o + i] * cw[q] + coss[q][o + i] * swv[q]); data[(o + i) * 4 + 2] = th }
        let x = 0, y = 0; data[(o + mid) * 4] = 0; data[(o + mid) * 4 + 1] = 0
        for (let i = mid; i < NA - 1; i++) { const t = (data[(o + i) * 4 + 2] + data[(o + i + 1) * 4 + 2]) / 2; x += Math.cos(t) * da; y += Math.sin(t) * da; data[(o + i + 1) * 4] = x; data[(o + i + 1) * 4 + 1] = y }
        x = 0; y = 0
        for (let i = mid; i > 0; i--) { const t = (data[(o + i) * 4 + 2] + data[(o + i - 1) * 4 + 2]) / 2; x -= Math.cos(t) * da; y -= Math.sin(t) * da; data[(o + i - 1) * 4] = x; data[(o + i - 1) * 4 + 1] = y }
      }
      for (let j = 0; j < NC; j++) for (let i = 0; i < NA; i++) {
        const k = (j * NA + i) * 4, X = data[k], Y = data[k + 1]; let h = -1
        for (let q = 0; q < far.length; q++) {
          const fi = i + ew * far[q] / da, fj = j + ec * far[q] / dc; if (fi < 0 || fi >= NA - 1 || fj < 0 || fj >= NC - 1) break
          const ii = fi | 0, jj = fj | 0, u = fi - ii, v = fj - jj, p = (jj * NA + ii) * 4, o = p + NA * 4
          if (!there[jj * NA + ii] || !there[(jj + 1) * NA + ii]) break
          const at = (z) => mix(mix(data[p + z], data[p + 4 + z], u), mix(data[o + z], data[o + 4 + z], u), v), d = (at(0) - X) / ew
          if (d > 0.2) { const g = (at(1) - Y) / d; if (g > h) h = g }
        }
        data[k + 3] = 1 - step3(t0, t1, h)
      }
      return data
    },
    point(a, c) {
      const x = Math.min(NA - 1.001, Math.max(0, (a - a0) / da)), y = Math.min(NC - 1.001, Math.max(0, (c - c0) / dc)), i = x | 0, j = y | 0, u = x - i, v = y - j, k = (j * NA + i) * 4, l = k + NA * 4
      const X = mix(mix(data[k], data[k + 4], u), mix(data[l], data[l + 4], u), v), Y = mix(mix(data[k + 1], data[k + 5], u), mix(data[l + 1], data[l + 5], u), v)
      return [w.at[0] + C[0] * c + W[0] * X, w.at[1] + Y, w.at[2] + C[2] * c + W[2] * X]
    },
  }
}

/** Which squares there are, and what is each one's own. */
export function squares(S, cut, cam, K) {
  const g = S.grid, l = cut.loose, p = g.pitch, psi = rad(g.turn), cp = Math.cos(psi), sp = Math.sin(psi), line = curve(l.edge)
  const project = (P) => { const q = sub(P, cam.pos), z = dot(q, cam.F); return [(dot(q, cam.R) / z / (cam.tan * cam.aspect) - cam.shift[0]) * 0.5 + 0.5, 0.5 - 0.5 * (dot(q, cam.U) / z / cam.tan - cam.shift[1])] }
  // where the cloth has already come apart it throws no shade
  const loose = (a, c, sx, sy) => (-(sy - line(sx)) * l.scale + noise(a * l.freq, c * l.freq, 11) * l.rough + noise(a * l.freq * 2.7, c * l.freq * 2.7, 12) * l.rough * 0.45) / l.width
  for (let j = 0, k = 0; j < K.NC; j++) for (let i = 0; i < K.NA; i++, k++) { const a = K.a0 + i * K.da, c = K.c0 + j * K.dc, [x, y] = project(K.point(a, c)); K.there[k] = loose(a, c, x, y) < 0.35 ? 1 : 0 }
  const groups = (l.groups || []).map(([x, y, t, r]) => { // the point of the cloth which is seen there
    let best = null, d = 9; for (let j = 0; j < K.NC; j += 0.5) for (let i = 0; i < K.NA; i++) { const a = K.a0 + i * K.da, c = K.c0 + j * K.dc, p = project(K.point(a, c)), e = Math.hypot(p[0] - x, (p[1] - y) / cam.aspect); if (e < d) { d = e; best = { a, c, t, r } } } return best })
  // the words have their room to themselves: how much of it a square would take, loosened by q
  const taken = (sx, sy, q) => {
    let most = 0; const up = Math.pow(q, l.partPow) * l.part / 24, x = sx - up * 0.62, y = sy - up * 1.1
    for (const [x0, y0, x1, y1, soft] of l.clear) { const dx = Math.max(x0 - x, 0, x - x1), dy = Math.max(y0 - y, 0, y - y1) / cam.aspect; most = Math.max(most, 1 - step3(0, soft, Math.hypot(dx, dy))) }
    return most
  }
  const out = [], lining = [], R = Math.ceil((g.a[1] - g.a[0]) / p * 0.75) + 2, all = new Map(), id = (i, j) => i * 4096 + j
  for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) {
    const a = p * (i * cp - j * sp), c = p * (i * sp + j * cp)
    if (a < g.a[0] || a > g.a[1] || c < g.c[0] || c > g.c[1]) continue
    const [sx, sy] = project(K.point(a, c))
    if (sx < -0.4 || sx > 1.4 || sy < -0.6 || sy > 1.6) continue
    const q = loose(a, c, sx, sy) + (hash2(i, j, 1) - 0.5) * l.grain
    if (q > 0) {
      if (hash2(i, j, 2) > Math.exp(-Math.pow(Math.max(0, q - l.whole) / l.fade, l.fadePow)) || q > 4) continue
      if (hash2(i, j, 31) < taken(sx, sy, q)) continue
    }
    all.set(id(i, j), [i, j, a, c, q, sx, sy])
  }
  // one square alone may leave its place in a whole cloth, and come back to it
  let lone = null; if (l.lone) { let d = 9; for (const v of all.values()) { const e = Math.hypot(v[5] - l.lone[0], (v[6] - l.lone[1]) / cam.aspect); if (e < d) { d = e; lone = v } } lone[4] = 0 }
  // a square lies over the next in i and under the next in j: drawn in this order, the card never paints what is covered
  for (const [i, j, a, c, q, sx, sy] of [...all.values()].sort((x, y) => (x[0] - x[1]) - (y[0] - y[1]))) {
    const n1 = all.get(id(i - 1, j)), n2 = all.get(id(i, j + 1)), ax = norm([hash2(i, j, 7) - 0.5, hash2(i, j, 8) - 0.5, hash2(i, j, 9) - 0.5])
    // the group it belongs to: when it lifts, and how much it goes along with it
    let when = 0, along = 0
    for (const g of groups) { const w = 1 - step3(0.25, 1, Math.hypot(a - g.a, c - g.c) / g.r + (hash2(i, j, 41) - 0.5) * 0.35); if (w > along) { along = w * (hash2(i, j, 44) < 0.55 ? 1 : 0.16); when = g.t / S.loop + (hash2(i, j, 42) - 0.5) * 0.05 } }
    if (along && q > 0 && taken(sx, sy, q + S.lift.group) > 0) along = 0 // it would drift into the words
    out.push(a, c, q, ((i + j) & 1), hash2(i, j, 3), hash2(i, j, 4), hash2(i, j, 5), hash2(i, j, 6), noise(a * 0.17 + 3, c * 0.17, 21), noise(a * 0.26, c * 0.26 + 9, 22), hash2(i, j, 1), when, ax[0], ax[1], ax[2], along, n1 ? n1[4] : 9, n2 ? n2[4] : 9, hash2(i, j, 43), 0)
    if (q < l.lining) lining.push(...out.slice(-20))
    if (lone && lone[0] === i && lone[1] === j) { const k = out.length - 20; lining.push(...out.slice(k)); lining[lining.length - 18] = -1; out[k + 11] = l.lone[2] / S.loop; out[k + 15] = out[k + 19] = 1 }
  }
  return { data: new Float32Array(out.concat(lining)), count: out.length / 20, lining: lining.length / 20 }
}

const pause = (ms) => new Promise((done) => setTimeout(done, ms))

// ---- the shaders
const HEAD = '#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D;\n#define PI 3.14159265\n'
const FULL = HEAD + 'out vec2 uv; void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); uv = p; gl_Position = vec4(p * 2. - 1., 0., 1.); }'
const LN = 96, LP = 12 // the light table: normals 96 x 96, twelve directions of the thread

function tableShader(S, cam) {
  const m = S.material, L = S.lights.map(lightOf), e = S.env
  const area = (l, i, nx, ny) => `
vec3 light${i}(vec3 v, mat3 M){ vec3 s = vec3(0.); for (int y = 0; y < ${ny}; y++) for (int x = 0; x < ${nx}; x++) {
  vec2 q = (vec2(x, y) + .5) / vec2(${nx}., ${ny}.) * 2. - 1.; vec3 d = normalize(${v3(l.d)} + ${v3(l.u)} * q.x * ${f1(l.ex)} + ${v3(l.v)} * q.y * ${f1(l.ey)});
  float c = dot(d, ${v3(l.d)}); q = abs(q); float w = (1. - smoothstep(${f1(1 - l.soft)}, 1., q.x)) * (1. - smoothstep(${f1(1 - l.soft)}, 1., q.y));
  s += silk(v, d * M) * w * c * c * c; } return s * ${v3(l.color)} * ${f1(4 * l.ex * l.ey / (nx * ny))}; }`
  return HEAD + `
in vec2 uv; out vec4 o; uniform float slice; uniform int which;
const vec2 A1 = vec2(${f1(m.along)}, ${f1(m.across)}), A2 = A1.yx;
vec3 ramp(float c, vec3 lo, vec3 mid, vec3 hi){ float g = 1. - c; return mix(mix(lo, mid, smoothstep(${f1(m.turn[0])}, ${f1(m.turn[1])}, g)), hi, smoothstep(${f1(m.turn[2])}, ${f1(m.turn[3])}, g)); }
vec3 yarn1(float c){ return ramp(c, ${m.yarn1.map(v3).join(', ')}); }
vec3 yarn2(float c){ return ramp(c, ${m.yarn2.map(v3).join(', ')}); }
float D(vec3 h, vec2 a){ float k = h.x * h.x / (a.x * a.x) + h.y * h.y / (a.y * a.y) + h.z * h.z; return 1. / (PI * a.x * a.y * k * k); }
float lam(vec3 v, vec2 a){ return .5 * (sqrt(1. + (a.x * a.x * v.x * v.x + a.y * a.y * v.y * v.y) / (v.z * v.z)) - 1.); }
// what the silk sends to the eye of light from l, times the slant of l
vec3 silk(vec3 v, vec3 l){ if (l.z <= 0.) return vec3(0.); vec3 h = normalize(v + l); float c = clamp(dot(v, h), 0., 1.);
  float g1 = 1. / (1. + lam(v, A1) + lam(l, A1)), g2 = 1. / (1. + lam(v, A2) + lam(l, A2));
  return (${f1(m.w1)} * D(h, A1) * g1 * yarn1(c) + ${f1(m.w2)} * D(h, A2) * g2 * yarn2(c)) / (4. * v.z) + ${v3(m.base)} * l.z / PI; }
${area(L[0], 0, 14, 9)}${area(L[1], 1, 8, 5)}${area(L[2], 2, 7, 5)}
vec3 sky(vec3 d){ float w = pow(max(0., dot(normalize(vec3(d.x, 0., d.z) + 1e-5), ${v3(norm(e.sunside))})), 2.);
  vec3 c = mix(mix(${v3(e.horizonCool)}, ${v3(e.horizonWarm)}, w), ${v3(e.top)}, smoothstep(0., ${f1(e.rise)}, d.y)); return mix(${v3(e.below)}, c, smoothstep(-.12, .05, d.y)); }
vec2 ham(int i, int n){ uint b = uint(i); b = (b << 16u) | (b >> 16u); b = ((b & 0x55555555u) << 1u) | ((b & 0xAAAAAAAAu) >> 1u); b = ((b & 0x33333333u) << 2u) | ((b & 0xCCCCCCCCu) >> 2u); b = ((b & 0x0F0F0F0Fu) << 4u) | ((b & 0xF0F0F0F0u) >> 4u); b = ((b & 0x00FF00FFu) << 8u) | ((b & 0xFF00FF00u) >> 8u); return vec2((float(i) + .5) / float(n), float(b) * 2.3283064365386963e-10); }
vec3 facet(vec3 v, vec2 a, vec2 u){ vec3 s = normalize(vec3(v.xy * a, v.z)); float p = 2. * PI * u.x, z = (1. - u.y) * (1. + s.z) - s.z, t = sqrt(clamp(1. - z * z, 0., 1.)); vec3 h = vec3(t * cos(p), t * sin(p), z) + s; return normalize(vec3(h.xy * a, h.z)); }
void main(){
  // the middle of the outermost texels lies on the rim
  vec2 p = ((uv * ${LN}. - .5) / ${LN - 1}. * 2. - 1.); float r2 = min(dot(p, p), .9975); if (dot(p, p) > r2) p *= sqrt(r2 / dot(p, p));
  vec3 m = vec3(p * sqrt(2. - r2), 1. - r2);
  vec3 n = ${v3(cam.R)} * m.x + ${v3(cam.U)} * m.y - ${v3(cam.F)} * m.z, e1 = normalize(${v3(cam.R)} - n * dot(n, ${v3(cam.R)})), e2 = cross(n, e1);
  float a = (slice + .5) / ${LP}. * PI; vec3 T = e1 * cos(a) + e2 * sin(a); mat3 M = mat3(T, cross(n, T), n);
  vec3 v = -${v3(cam.F)} * M; v.z = max(v.z, .04); v = normalize(v);
  if (which == 0) { o = vec4(light0(v, M), 1.); return; }
  vec3 s = light1(v, M) + light2(v, M); const int N = 40; float l1 = lam(v, A1), l2 = lam(v, A2);
  for (int i = 0; i < N; i++) { vec2 u = ham(i, N);
    vec3 h = facet(v, A1, u), l = reflect(-v, h); if (l.z > 0.) s += ${f1(m.w1)} * yarn1(dot(v, h)) * (1. + l1) / (1. + l1 + lam(l, A1)) * sky(M * l) / float(N);
    h = facet(v, A2, u); l = reflect(-v, h); if (l.z > 0.) s += ${f1(m.w2)} * yarn2(dot(v, h)) * (1. + l2) / (1. + l2 + lam(l, A2)) * sky(M * l) / float(N);
    float q = sqrt(u.x), w = 2. * PI * u.y; s += ${v3(m.base)} * sky(M * vec3(q * cos(w), q * sin(w), sqrt(1. - u.x))) / float(N); }
  o = vec4(s, 1.);
}`
}
/** looking up: n the normal, T the direction of the thread */
const lookup = (cam) => `
vec3 lutAt(vec3 n, vec3 T){ vec3 m = vec3(dot(n, ${v3(cam.R)}), dot(n, ${v3(cam.U)}), max(0., -dot(n, ${v3(cam.F)}))); vec2 p = m.xy / sqrt(1. + m.z); float r = length(p); if (r > .998) p *= .998 / r;
  vec3 e1 = normalize(${v3(cam.R)} - n * m.x), e2 = cross(n, e1); return vec3(((p * .5 + .5) * ${LN - 1}. + .5) / ${LN}., atan(dot(T, e2), dot(T, e1)) / PI + 1.); }`

function softShader(S, cam) { // the same tables seen through the ridges of the threads, for squares too small to show them
  const m = S.material
  return HEAD + `precision highp sampler3D; in vec2 uv; out vec4 o; uniform sampler3D T3; uniform float slice;${lookup(cam)}
void main(){ vec2 p = ((uv * ${LN}. - .5) / ${LN - 1}. * 2. - 1.); float r2 = min(dot(p, p), .9975); if (dot(p, p) > r2) p *= sqrt(r2 / dot(p, p)); vec3 q = vec3(p * sqrt(2. - r2), 1. - r2);
  vec3 n = ${v3(cam.R)} * q.x + ${v3(cam.U)} * q.y - ${v3(cam.F)} * q.z, e1 = normalize(${v3(cam.R)} - n * dot(n, ${v3(cam.R)})), e2 = cross(n, e1);
  float a = (slice + .5) / ${LP}. * PI; vec3 T = e1 * cos(a) + e2 * sin(a), B = cross(n, T), k = vec3(0.);
  for (int i = 0; i < 24; i++) { float y = (float(i) + .5) / 24. * 2. * PI, t = sin(y) * ${f1(m.ridge)} + (fract(float(i) * .618) - .5) * ${f1(m.slub * 0.6)}, g = 1. - ${f1(m.groove)} * (.5 - .5 * cos(y * 2. + PI)); k += textureLod(T3, lutAt(normalize(n + B * t), T), 0.).rgb * g; }
  o = vec4(k / 24., 1.); }`
}

function squareShaders(S, cut, cam, K) {
  const g = S.grid, l = cut.loose, m = S.material, w = S.cloth, psi = rad(g.turn), cp = Math.cos(psi), sp = Math.sin(psi), sun = lightOf(S.lights[0])
  const sw = S.waves[1], v0 = cam.F.map((x) => -x), h0 = norm([v0[0] + sun.d[0], v0[1] + sun.d[1], v0[2] + sun.d[2]])
  const vert = HEAD + `
layout(location=0) in vec4 a0; layout(location=1) in vec4 a1; layout(location=2) in vec4 a2; layout(location=3) in vec4 a3; layout(location=4) in vec4 a4;
uniform sampler2D knots; uniform float time; uniform vec2 nudge; uniform int lining;
out vec2 v_uv; out vec3 v_off; flat out vec3 v_N, v_T, v_B; flat out vec4 v_own; flat out vec2 v_gone, v_edge; out float v_sun;
const vec3 W = ${v3(K.W)}, C = ${v3(K.C)}, UP = vec3(0., 1., 0.);
vec4 knot(vec2 ac){ vec2 p = clamp((ac - vec2(${f1(K.a0)}, ${f1(K.c0)})) / vec2(${f1(K.da)}, ${f1(K.dc)}), vec2(0.), vec2(${f1(K.NA - 1.001)}, ${f1(K.NC - 1.001)})); ivec2 i = ivec2(p); vec2 f = p - vec2(i);
  return mix(mix(texelFetch(knots, i, 0), texelFetch(knots, i + ivec2(1, 0), 0), f.x), mix(texelFetch(knots, i + ivec2(0, 1), 0), texelFetch(knots, i + ivec2(1, 1), 0), f.x), f.y); }
vec3 turn(vec3 v, vec3 k, float a){ float c = cos(a), s = sin(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1. - c); }
vec3 E(vec3 v){ return vec3(dot(v, ${v3(cam.R)}), dot(v, ${v3(cam.U)}), -dot(v, ${v3(cam.F)})); }
float near(float q){ return smoothstep(-1.3, -.2, q) * (1. - .5 * smoothstep(.7, 2., q)); }
float free(float q){ return smoothstep(.02, .5, q) * (1. - .4 * smoothstep(1., 2.4, q)); }
void main(){
  vec2 ac = a0.xy, e = vec2(0., ${f1(K.dc)}); vec4 k = knot(ac), kp = knot(ac + e), km = knot(ac - e);
  vec3 P = ${v3(w.at)} + C * ac.y + W * k.x + UP * k.y, Ta = W * cos(k.z) + UP * sin(k.z), Tc = normalize(C + (W * (kp.x - km.x) + UP * (kp.y - km.y)) / ${f1(2 * K.dc)});
  vec3 N0 = normalize(cross(Tc, Ta)); Tc = cross(Ta, N0);
  vec3 tv = Ta * ${f1(cp)} + Tc * ${f1(sp)}, bv = Ta * ${f1(sp)} - Tc * ${f1(cp)}, N = N0;
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; float size = ${f1(g.size / 2)}, q = 0.; v_gone = vec2(0.);
  float own = 2. * PI * (time / ${f1(S.loop)} + a4.z);
  float wave = 2. * PI * ((ac.x * ${f1(Math.cos(rad(sw.dir)))} + ac.y * ${f1(Math.sin(rad(sw.dir)))}) / ${f1(sw.len)} + ${f1(sw.turns)} * time / ${f1(S.loop)}) + ${f1(sw.ph + rad(S.lift.start))};
  float now = fract(time / ${f1(S.loop)} - a2.w), up_ = smoothstep(0., ${f1(S.lift.rise)}, now) * (1. - smoothstep(${f1(S.lift.stay)}, ${f1(S.lift.fall)}, now));
  float pace = a2.z < .55 ? 1. : 2., rise = ${f1(S.lift.amount)} * sin(wave) + ${f1(S.lift.own)} * (.5 + .5 * sin(pace * 2. * PI * time / ${f1(S.loop)} + 6.2832 * a1.w)) - ${f1(S.lift.own * 0.5)}, fly = ${f1(S.lift.group)} * up_ * a3.w;
  q = max(0., a0.z + rise * near(a0.z) + fly * (free(a0.z) + a4.w));
  if (lining == 1) { P -= N0 * ${f1(g.lining)}; size = ${f1(g.pitch * 0.62)} * (1. - smoothstep(0., .12, q)); }
  else {
    vec3 j = (a1.xyz - .5) * ${f1(2 * rad(g.jitter))};
    float t = ${f1(-rad(g.lap[0]))} + j.x; tv = turn(tv, bv, t); N = turn(N, bv, t);
    t = ${f1(rad(g.lap[1]))} + j.y; bv = turn(bv, tv, t); N = turn(N, tv, t);
    t = j.z * .35; tv = turn(tv, N, t); bv = turn(bv, N, t);
    // squares near the edge come off as the wave passes, drift, and find their place again
    v_gone = smoothstep(vec2(0.), vec2(.08), max(vec2(q), a4.xy + rise * vec2(near(a4.x), near(a4.y)) + fly * vec2(free(a4.x), free(a4.y)))); // the neighbour has gone, or this one has slid out from under it
    if (q > 0.) {
      float up = pow(q, ${f1(l.pow)});
      P += ${v3(l.wind)} * up * (1. + a2.x * ${f1(l.swell)}) + N0 * ${f1(l.normal)} * pow(q, 1.25) * (1. + a2.y * ${f1(l.swell)}) - W * ${f1(l.part)} * pow(q, ${f1(l.partPow)}) * (1. + a2.y * .25);
      P += (a1.xyz - .5) * vec3(2., 1.6, 2.) * ${f1(l.spread)} * pow(q, 1.3) + vec3(sin(own), sin(own * 2. + 1.), cos(own + a1.y * 6.)) * ${f1(S.lift.float)} * min(q, 1.6);
      t = ${f1(rad(l.open))} * q / (q + ${f1(l.ease)}) * (1. + a2.y * .4) + ${f1(rad(l.curl))} * up * (1. + a2.x * .5); const vec3 X = ${v3(norm(l.axis))}; tv = turn(tv, X, t); bv = turn(bv, X, t);
      t = ${f1(rad(l.spin))} * pow(q, ${f1(l.spinPow)}) * (.4 + a2.z) * (1. + .22 * sin(own + 2.)); t += a0.z > 1.05 ? (a2.w < .5 ? own : -own) : 0.; tv = turn(tv, a3.xyz, t); bv = turn(bv, a3.xyz, t); N = normalize(cross(tv, bv)); // those far out turn round slowly, once in a loop
      size *= (1. - ${f1(l.shrink)} * smoothstep(0., .4, q)) * (1. + 1.1 * smoothstep(.7, 2., q) * a1.x * a1.x);
    }
  }
  P += (tv * corner.x + bv * corner.y) * size + (lining == 1 ? vec3(0.) : N * .01);
  vec3 d = P - ${v3(cam.pos)}; float z = dot(d, ${v3(cam.F)});
  gl_Position = vec4(dot(d, ${v3(cam.R)}) / ${f1(cam.tan * cam.aspect)} - ${f1(cam.shift[0])} * z, dot(d, ${v3(cam.U)}) / ${f1(cam.tan)} - ${f1(cam.shift[1])} * z, z * ${f1((60 + 8) / (60 - 8))} - ${f1(2 * 60 * 8 / (60 - 8))}, z);
  gl_Position.xy += nudge * gl_Position.w;
  // the rest is the same for the whole square: its axes as the eye sees them, the turn of its thread, its two joints
  vec3 l = vec3(dot(tv, ${v3(sun.d)}), dot(bv, ${v3(sun.d)}), max(dot(N, ${v3(sun.d)}), .12));
  v_edge = vec2(${f1(1 - 2 * g.pitch / g.size)}) + vec2(${f1(Math.sin(rad(g.lap[0])) * g.pitch / (g.size / 2))}, ${f1(Math.sin(rad(g.lap[1])) * g.pitch / (g.size / 2))}) * clamp(-l.xy / l.z, 0., 4.);
  if (dot(N, d) > 0.) N = -N;
  // the light table is made for the middle of the picture: turn the normal by what the eye is off it
  v_off = E(${v3(h0)} - normalize(normalize(-d) + ${v3(sun.d)}));
  v_uv = corner; v_N = E(N); v_T = E(tv); v_B = E(bv); v_sun = k.w; v_gone = v_gone;
  vec3 e1 = normalize(vec3(1., 0., 0.) - v_N * v_N.x), e2 = cross(v_N, e1), y = a0.w > .5 ? v_B : v_T;
  v_own = vec4(a0.w, 1. + (a1.z - .5) * ${f1(2 * g.shade)}, a1.w * 200., atan(dot(y, e2), dot(y, e1)) / PI + 1.);
}`
  const frag = HEAD + `precision highp sampler3D;
in vec2 v_uv; in vec3 v_off; flat in vec3 v_N, v_T, v_B; flat in vec4 v_own; flat in vec2 v_gone, v_edge; in float v_sun; out vec4 o;
uniform sampler3D K, KS, AS; uniform sampler2D dust; uniform int lining;
vec3 look(vec3 n){ vec2 p = n.xy / sqrt(1. + max(n.z, 0.)); float r = dot(p, p); if (r > .996) p *= .998 * inversesqrt(r); return vec3(p * ${f1((LN - 1) / LN / 2)} + .5, v_own.w); }
void main(){
  if (lining == 1) { o = vec4(.003, .0105, .013, 1.); return; }
  vec2 uv = v_uv;
  // the cushion of the silk over the square, and its rounded rim
  vec2 rim = max(abs(uv) * 22.222 - 21.222, 0.), cu = uv * abs(uv) * ${f1(m.cushion)} + sign(uv) * rim * rim * 1.4;
  vec3 n = v_N + v_T * cu.x + v_B * cu.y + v_off, c = look(normalize(n));
  // the thread: seen where it is wide enough on the screen, averaged where it isn't
  float across = mix(uv.y, uv.x, v_own.x), wide = ${f1(2 / m.threads)} / (abs(dFdx(across)) + abs(dFdy(across)) + 1e-5), see = smoothstep(1.6, 3., wide);
  vec3 key = see < .98 ? textureLod(KS, c, 0.).rgb * (1. - see) : vec3(0.), rest = textureLod(AS, c, 0.).rgb;
  if (see > .02) { float along = mix(uv.x, uv.y, v_own.x); vec2 id = vec2(v_own.z, v_own.z * 1.7);
    float wob = textureLod(dust, (vec2(across * 9., along * 2.2) + id) / 64., 0.).r - .5, slub = textureLod(dust, (vec2(across * ${f1(m.threads * 0.5)}, along * 5.) + id) / 64., 0.).g - .5;
    float y = across * ${f1(m.threads * Math.PI)} + wob * ${f1(m.wobble)}, s = sin(y);
    key += textureLod(K, look(normalize(n + (v_own.x > .5 ? v_T : v_B) * (s * ${f1(m.ridge)} + slub * ${f1(m.slub)}))), 0.).rgb * (1. - ${f1(m.groove)} * (1. - s * s)) * see; }
  // two neighbours lie over this square, on the side of the sun: what they cover is dark, their edges throw a short shade
  const float edge = ${f1(1 - 2 * g.pitch / g.size)}, line = ${f1(1 - g.joint)}; vec2 bare = smoothstep(vec2(edge - .05), vec2(edge - .01), uv); // what a neighbour should cover and doesn't has light like the rest
  vec2 lit = max(mix(vec2(1.), mix(smoothstep(v_edge - .05, v_edge + .12, uv), vec2(1.), v_gone), bare), line);
  vec2 air = max(mix(vec2(1.), mix(vec2(.42, .6) + vec2(.58, .4) * smoothstep(vec2(edge - .06), vec2(edge + .5), uv), vec2(1.), v_gone), bare), line);
  o = vec4((key * (lit.x * lit.y * mix(v_sun, 1., .7 * min(v_gone.x, v_gone.y))) + rest * (air.x * air.y * 1.18)) * v_own.y, 1.);
}`
  return [vert, frag]
}

function eyeShader(S, cam, K) { // the lens and the film: soft where the cloth leaves the plane of sharpness, then exposure, curve, colour, grain, paper
  const g = S.grade
  return HEAD + `in vec2 uv; out vec4 o; uniform sampler2D scene, blur; uniform vec2 px; uniform float ss, unit, grain; uniform vec4 hide;
float hable(float v){ return (v * (.22 * v + .03) + .002) / (v * (.22 * v + .3) + .06) - .01 / .3; }
vec3 film(vec3 x){ float y0 = dot(x, vec3(.2126, .7152, .0722)), t = y0 / (y0 + .25); x *= mix(${v3(g.low)}, ${v3(g.high)}, t); x = .18 * pow(max(x, 0.) / .18, vec3(${f1(g.contrast)}));
  x = vec3(hable(x.r), hable(x.g), hable(x.b)) / hable(${f1(g.white)}); float y = dot(x, vec3(.2126, .7152, .0722)); return mix(vec3(y), x, ${f1(g.saturation)}); }
float h1(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
void main(){
  if (textureLod(scene, uv, 4.).a < .001) { o = vec4(1.); return; }
  float r = texture(blur, uv).r * unit; if (hide.z > 0.) { vec2 h = smoothstep(vec2(0.), vec2(.045), min(uv - hide.xy, hide.zw - uv)); r = max(r, h.x * h.y * unit * .02); } vec4 c;                       // the radius in points of the drawn scene
  if (r < .55 * ss) { vec2 d = px * .25 * ss; c = (textureLod(scene, uv + d, 0.) + textureLod(scene, uv - d, 0.) + textureLod(scene, uv + vec2(d.x, -d.y), 0.) + textureLod(scene, uv + vec2(-d.x, d.y), 0.)) * .25; }
  else { c = vec4(0.); float lod = max(0., log2(r * .66)), a = grain * 6.2832; for (int i = 0; i < 8; i++) { float f = (float(i) + .5) / 8., q = float(i) * 2.399963 + a; c += textureLod(scene, uv + px * r * sqrt(f) * vec2(cos(q), sin(q)), lod); } c *= .125; }
  vec3 x = c.a > .002 ? clamp(film(c.rgb / c.a * ${f1(g.exposure)}), 0., 1.) : vec3(0.);
  float y = dot(x, vec3(.2126, .7152, .0722)), n = 0.;
  x = clamp(x + n * ${f1(g.grain * 1.1)} * (.35 + 1.3 * sqrt(y) * (1. - .6 * y)), 0., 1.);
  x = mix(vec3(1.), x, min(c.a, 1.));
  o = vec4(mix(x * 12.92, 1.055 * pow(x, vec3(1. / 2.4)) - .055, step(.0031308, x)), 1.);
}`
}
// the average, onto eight bits: between two steps the points take turns, so that a soft shade shows no bands
const PAPER = HEAD + `out vec4 o; uniform sampler2D sum; uniform int down;
void main(){ ivec2 p = ivec2(gl_FragCoord.xy); if (down > 0) p.y = down - 1 - p.y; vec3 x = texelFetch(sum, p, 0).rgb;
  float d = fract(52.9829189 * fract(dot(vec2(p), vec2(.06711056, .00583715)))) - .5; o = vec4(x + d / 255. * step(x, vec3(.997)), 1.); }`
function blurShaders(S, cam, K) { // how far each part of the cloth is out of focus, drawn small from the net itself
  const w = S.cloth
  return [HEAD + `uniform sampler2D knots; uniform vec2 skip; out float v; const vec3 W = ${v3(K.W)}, C = ${v3(K.C)};
void main(){ int i = gl_VertexID; ivec2 q = ivec2((i % ${(K.NA / 2 | 0) + 1}) * 2, i / ${(K.NA / 2 | 0) + 1}); vec4 k = texelFetch(knots, min(q, ivec2(${K.NA - 1}, ${K.NC - 1})), 0); float c = ${f1(K.c0)} + float(q.y) * ${f1(K.dc)};
  vec3 d = ${v3(w.at)} + C * c + W * k.x + vec3(0., k.y, 0.) - ${v3(cam.pos)}; float z = dot(d, ${v3(cam.F)}); vec3 e = d / z; float zf = ${f1(dot(sub(cam.focus, cam.pos), cam.N))} / dot(e, ${v3(cam.N)});
  v = ${f1(cam.lens / (2 * cam.tan))} * abs(z - zf) / (zf * z); // the radius as a part of the height of the picture
  gl_Position = vec4(dot(d, ${v3(cam.R)}) / ${f1(cam.tan * cam.aspect)} - ${f1(cam.shift[0])} * z, dot(d, ${v3(cam.U)}) / ${f1(cam.tan)} - ${f1(cam.shift[1])} * z, z * ${f1((60 + 8) / (60 - 8))} - ${f1(2 * 60 * 8 / (60 - 8))}, z); }`,
  HEAD + 'in float v; out vec4 o; void main(){ o = vec4(v, 0., 0., 1.); }']
}

/** Draws the cloth into a canvas; `why` in the answer says what is missing when it can't. */
export async function weave(canvas, piece = 'wide', { S = SCENE, sharp = 1.5, samples = 4, hole = null } = {}) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: false })
  if (!gl) return { why: 'no WebGL 2' }
  if (!gl.getExtension('EXT_color_buffer_float')) return { why: 'no deep colour' }
  const info = gl.getExtension('WEBGL_debug_renderer_info'), card = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''
  if (/swiftshader|llvmpipe|software|basic render/i.test(card)) return { why: 'no graphics card, only the processor' }
  gl.getExtension('OES_texture_float_linear'); const blend = gl.getExtension('EXT_float_blend')
  const cut = CUTS[piece] || piece, cam = cameraOf(cut.camera, cut.aspect), K = net(S)
  K.at(0)
  const Q = squares(S, cut, cam, K)
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s }
  const program = (v, f) => { const p = gl.createProgram(), a = make(gl.VERTEX_SHADER, v), b = make(gl.FRAGMENT_SHADER, f); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); p.parts = [a, b]; return p }
  const together = gl.getExtension('KHR_parallel_shader_compile')
  const list = { table: program(FULL, tableShader(S, cam)), soft: program(FULL, softShader(S, cam)), square: program(...squareShaders(S, cut, cam, K)), blur: program(...blurShaders(S, cam, K)), eye: program(FULL, eyeShader(S, cam, K)), paper: program(FULL, PAPER) }
  if (together) while (!gl.isContextLost() && Object.values(list).some((p) => !gl.getProgramParameter(p, together.COMPLETION_STATUS_KHR))) await pause(20)
  for (const [n, p] of Object.entries(list)) if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return { why: `shader ${n}: ${gl.getProgramInfoLog(p)}` }
  const U = {}; for (const [n, p] of Object.entries(list)) { U[n] = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const u = gl.getActiveUniform(p, i).name; U[n][u] = gl.getUniformLocation(p, u) } }
  const texture = (w, h, inner, format, type, data, filter = gl.LINEAR) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, format, type, data); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter === gl.NEAREST ? gl.NEAREST : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t }
  const volume = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_3D, t); gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA16F, LN, LN, LP); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_3D, k, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.REPEAT); return t }
  const bind3 = (p, name, unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_3D, t); gl.uniform1i(U[p][name], unit) }
  const half = (w, h) => texture(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null)
  const target = (...tex) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); tex.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)); gl.drawBuffers(tex.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); return f }
  const bind = (p, name, unit, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(U[p][name], unit) }
  const none = gl.createVertexArray()

  // The tables, once, in small pieces. A slow card would stand still for a second otherwise, and the page with it: there every
  // piece is followed by a rest as long as the piece itself. A fast card does them all in one go.
  const key = volume(), rest = volume(), keyS = volume(), restS = volume(), layer = gl.createFramebuffer()
  const finished = async () => { const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); do await pause(1); while (!gl.isContextLost() && gl.clientWaitSync(f, 0, 0) === gl.TIMEOUT_EXPIRED); gl.deleteSync(f) }
  let pieces = 0, fast = false
  gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(none); gl.viewport(0, 0, LN, LN); gl.enable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, layer)
  // One output a pass, never two: for a second one some systems compile the whole shader again at the first draw, and everything waits for it.
  for (const [name, into, which, from] of [['table', key, 0], ['table', rest, 1], ['soft', keyS, 0, key], ['soft', restS, 1, rest]]) {
    gl.useProgram(list[name]); if (from) bind3('soft', 'T3', 0, from); else gl.uniform1i(U.table.which, which)
    for (let i = 0; i < LP; i++) {
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, into, 0, i); gl.uniform1f(U[name].slice, i)
      for (let y = 0; y < LN; y += LN / 2) {
        const t = performance.now(); gl.scissor(0, y, LN, LN / 2); gl.drawArrays(gl.TRIANGLES, 0, 3)
        if (fast) continue
        await finished(); const took = performance.now() - t
        if (++pieces === 3) fast = took < 4
        if (!fast) await pause(Math.min(took, 24))
      }
    }
  }
  gl.disable(gl.SCISSOR_TEST)
  const specks = new Uint8Array(64 * 64 * 2); for (let i = 0; i < specks.length; i++) specks[i] = hash2(i, 5, 77) * 255
  const dust = texture(64, 64, gl.RG8, gl.RG, gl.UNSIGNED_BYTE, specks); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.REPEAT)

  // the squares
  const vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, Q.data, gl.STATIC_DRAW)
  const point = (from) => { for (let i = 0; i < 5; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 80, from * 80 + i * 16); gl.vertexAttribDivisor(i, 1) } }
  const knots = texture(K.NA, K.NC, gl.RGBA32F, gl.RGBA, gl.FLOAT, K.data, gl.NEAREST)
  // the small net for the lens
  const mesh = gl.createVertexArray(); gl.bindVertexArray(mesh); const cols = (K.NA / 2 | 0) + 1, idx = []
  for (let j = 0; j < K.NC - 1; j++) for (let i = 0; i < cols - 1; i++) { const a = j * cols + i; idx.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols) }
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW); gl.bindVertexArray(none)
  const BW = 128, BH = Math.round(128 / cut.aspect), far = half(BW, BH), farT = target(far)

  let size = null, drawn = 0
  function resize(w, h) { // w x h: points of the canvas; the scene is drawn larger by `sharp`
    const sw = Math.round(w * sharp), sh = Math.round(h * sharp)
    if (size && size.w === w && size.h === h && size.sw === sw) return
    if (size) { gl.deleteTexture(size.tex); gl.deleteRenderbuffer(size.c); gl.deleteRenderbuffer(size.d); gl.deleteFramebuffer(size.ms); gl.deleteFramebuffer(size.one); gl.deleteTexture(size.sum); gl.deleteFramebuffer(size.sumT); gl.deleteTexture(size.out); gl.deleteFramebuffer(size.outT) }
    canvas.width = w; canvas.height = h
    const n = Math.min(samples, gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES)[0] || 0), c = gl.createRenderbuffer(), d = gl.createRenderbuffer(), ms = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, ms); gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA16F, sw, sh); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c)
    gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, sw, sh); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d)
    const tex = half(sw, sh); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 4)
    const sum = texture(w, h, blend ? gl.RGBA32F : gl.RGBA16F, gl.RGBA, blend ? gl.FLOAT : gl.HALF_FLOAT, null, gl.NEAREST), out = texture(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, gl.NEAREST)
    size = { w, h, sw, sh, c, d, ms, tex, one: target(tex), sum, sumT: target(sum), out, outT: target(out) }
  }
  const halton = (i, b) => { let f = 1, x = 0; while (i > 0) { f /= b; x += f * (i % b); i = Math.floor(i / b) } return x }
  /** One picture: the average of n drawings while the shutter is open (seconds, around `time`), each a fraction of a point aside. */
  function frame(time, n = 1, shutter = 0) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, size.sumT); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT)
    for (let i = 0; i < n; i++) draw(time + shutter * ((i + 0.5) / n - 0.5), n === 1 ? [0, 0] : [(halton(i + 1, 2) * 2 - 1) / size.w, (halton(i + 1, 3) * 2 - 1) / size.h], i / n, 1 / n, i % 4 !== 0)
    for (const to of [size.outT, null]) { gl.bindFramebuffer(gl.FRAMEBUFFER, to); gl.viewport(0, 0, size.w, size.h); gl.useProgram(list.paper); gl.bindVertexArray(none); bind('paper', 'sum', 0, size.sum); gl.uniform1i(U.paper.down, to ? size.h : 0); gl.drawArrays(gl.TRIANGLES, 0, 3) }
  }
  /** The last picture as bytes, RGBA, from the top left. */
  function bytes(into = new Uint8Array(size.w * size.h * 4)) { gl.bindFramebuffer(gl.FRAMEBUFFER, size.outT); gl.readPixels(0, 0, size.w, size.h, gl.RGBA, gl.UNSIGNED_BYTE, into); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return into }
  function draw(time, nudge, turned, part, still) {
    if (!still) { gl.bindTexture(gl.TEXTURE_2D, knots); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, K.NA, K.NC, gl.RGBA, gl.FLOAT, K.at(time)) }
    // how soft, where
    gl.bindFramebuffer(gl.FRAMEBUFFER, farT); gl.viewport(0, 0, BW, BH); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(list.blur); bind('blur', 'knots', 0, knots); gl.bindVertexArray(mesh); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0)
    // the squares, and close under them the lining
    gl.bindFramebuffer(gl.FRAMEBUFFER, size.ms); gl.viewport(0, 0, size.sw, size.sh); gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.useProgram(list.square); bind('square', 'knots', 0, knots); bind3('square', 'K', 1, key); bind3('square', 'KS', 3, keyS); bind3('square', 'AS', 4, restS); bind('square', 'dust', 5, dust)
    gl.uniform1f(U.square.time, time); gl.uniform2f(U.square.nudge, ...nudge); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.uniform1i(U.square.lining, 0); point(0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Q.count)
    gl.uniform1i(U.square.lining, 1); point(Q.count); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Q.lining)
    gl.disable(gl.DEPTH_TEST); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, size.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, size.one); gl.blitFramebuffer(0, 0, size.sw, size.sh, 0, 0, size.sw, size.sh, gl.COLOR_BUFFER_BIT, gl.NEAREST)
    gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT])
    // through the lens onto the paper, where the drawings add up
    gl.bindFramebuffer(gl.FRAMEBUFFER, size.sumT); gl.viewport(0, 0, size.w, size.h); gl.useProgram(list.eye); gl.bindVertexArray(none); bind('eye', 'scene', 0, size.tex); gl.generateMipmap(gl.TEXTURE_2D); bind('eye', 'blur', 1, far)
    gl.uniform2f(U.eye.px, 1 / size.sw, 1 / size.sh); gl.uniform1f(U.eye.ss, size.sw / size.w); gl.uniform1f(U.eye.unit, size.sh); gl.uniform1f(U.eye.grain, turned); gl.uniform4f(U.eye.hide, ...(S.hide || [0, 0, 0, 0]))
    gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, part); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND)
  }
  return { gl, frame, resize, bytes, count: Q.count }
}
