// src/runtime/model-fetch.ts
function modelFetch(url) {
  return fetch(url);
}

// src/runtime/tts-wgsl.ts
var STORAGE = 128;
var UNIFORM = 64;
var COPY_DST = 8;
var COPY_SRC = 4;
var MAP_READ = 1;
var WG = 64;
var ROWS = 8;
var GELU = `
fn erf1(v: f32) -> f32 {
  // Abramowitz-Stegun 7.1.26 (|error| < 1.5e-7)
  let a = abs(v);
  let t = 1.0 / (1.0 + 0.3275911 * a);
  let y = 1.0 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * exp(-a * a);
  return select(-y, y, v >= 0.0);
}
fn gelu(v: f32) -> f32 { return 0.5 * v * (1.0 + erf1(v * 0.70710678118654752)); }`;
var WEIGHT_READ = {
  fp16: `fn wrow(i: u32, o4: u32) -> vec4<f32> {
  let k = (i * p.O4 + o4) * 2u;
  return vec4<f32>(unpack2x16float(w[k]), unpack2x16float(w[k + 1u]));
}`,
  int8: `fn wrow(i: u32, o4: u32) -> vec4<f32> {
  let u = bitcast<i32>(w[i * p.O4 + o4]);
  return vec4<f32>(f32((u << 24u) >> 24u), f32((u << 16u) >> 24u), f32((u << 8u) >> 24u), f32(u >> 24u));
}`
};
var linear = (f) => `${GELU}
struct P { T: u32, I: u32, O4: u32, act: u32, res: u32 }
@group(0) @binding(0) var<uniform> p: P;
@group(0) @binding(1) var<storage, read> x: array<f32>;
@group(0) @binding(2) var<storage, read> w: array<u32>;
@group(0) @binding(3) var<storage, read> sb: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> y: array<vec4<f32>>;
var<workgroup> part: array<array<vec4<f32>, ${ROWS}>, ${WG}>;
${WEIGHT_READ[f]}
@compute @workgroup_size(${WG}) fn main(@builtin(workgroup_id) wg: vec3<u32>, @builtin(local_invocation_index) li: u32) {
  let n = wg.x + wg.y * 65535u;
  let o4 = n % p.O4;
  let t0 = (n / p.O4) * ${ROWS}u;
  let valid = t0 < p.T;
  let rows = select(0u, min(${ROWS}u, p.T - t0), valid);
  var acc: array<vec4<f32>, ${ROWS}>;
  for (var i = li; i < p.I; i += ${WG}u) {
    let wv = wrow(i, o4);
    for (var r = 0u; r < rows; r++) { acc[r] += x[(t0 + r) * p.I + i] * wv; }
  }
  part[li] = acc;
  workgroupBarrier();
  for (var k = ${WG / 2}u; k > 0u; k >>= 1u) {
    if (li < k) { for (var r = 0u; r < ${ROWS}u; r++) { part[li][r] += part[li + k][r]; } }
    workgroupBarrier();
  }
  if (li >= rows) { return; }
  var v = part[0][li] * sb[o4] + sb[p.O4 + o4];
  if (p.act == 1u) { v = vec4<f32>(gelu(v.x), gelu(v.y), gelu(v.z), gelu(v.w)); }
  if (p.act == 2u) { v = max(v, vec4<f32>(0.0)); }
  let k = (t0 + li) * p.O4 + o4;
  if (p.res == 1u) { y[k] += v; } else { y[k] = v; }
}`;
var IM2COL = `
struct P { T: u32, C: u32, K: u32 }
@group(0) @binding(0) var<uniform> p: P;
@group(0) @binding(1) var<storage, read> x: array<f32>;
@group(0) @binding(2) var<storage, read_write> col: array<f32>;
@compute @workgroup_size(${WG}) fn main(@builtin(global_invocation_id) g: vec3<u32>) {
  let n = g.x + g.y * 65535u * ${WG}u;
  let W = p.K * p.C;
  if (n >= p.T * W) { return; }
  let t = i32(n / W);
  let k = (n % W) / p.C;
  let c = n % p.C;
  let tt = t + i32(k) - i32(p.K / 2u);
  col[n] = select(0.0, x[u32(max(tt, 0)) * p.C + c], tt >= 0 && tt < i32(p.T));
}`;
var DW_NORM = `
struct P { T: u32, D: u32, K: u32, conv: u32, eps: f32 }
@group(0) @binding(0) var<uniform> p: P;
@group(0) @binding(1) var<storage, read> x: array<f32>;
@group(0) @binding(2) var<storage, read> prm: array<f32>;
@group(0) @binding(3) var<storage, read_write> y: array<f32>;
var<workgroup> red: array<f32, ${WG}>;
fn total(v: f32, li: u32) -> f32 {
  red[li] = v;
  workgroupBarrier();
  for (var k = ${WG / 2}u; k > 0u; k >>= 1u) {
    if (li < k) { red[li] += red[li + k]; }
    workgroupBarrier();
  }
  let s = red[0];
  workgroupBarrier();
  return s;
}
@compute @workgroup_size(${WG}) fn main(@builtin(workgroup_id) wg: vec3<u32>, @builtin(local_invocation_index) li: u32) {
  let t = wg.x;
  let D = p.D;
  let ln = select(0u, D * p.K + D, p.conv == 1u);
  var s = 0.0;
  for (var c = li; c < D; c += ${WG}u) {
    var v = 0.0;
    if (p.conv == 1u) {
      v = prm[D * p.K + c];
      for (var k = 0u; k < p.K; k++) {
        let tt = i32(t) + i32(k) - i32(p.K / 2u);
        if (tt >= 0 && tt < i32(p.T)) { v += prm[c * p.K + k] * x[u32(tt) * D + c]; }
      }
    } else { v = x[t * D + c]; }
    y[t * D + c] = v;
    s += v;
  }
  let mean = total(s, li) / f32(D);
  var q = 0.0;
  for (var c = li; c < D; c += ${WG}u) { let d = y[t * D + c] - mean; q += d * d; }
  let r = inverseSqrt(total(q, li) / f32(D) + p.eps);
  for (var c = li; c < D; c += ${WG}u) { y[t * D + c] = (y[t * D + c] - mean) * r * prm[ln + c] + prm[ln + D + c]; }
}`;
function toHalf(v) {
  const f = new Float32Array([v]);
  const x = new Uint32Array(f.buffer)[0];
  const sign = x >>> 16 & 32768;
  const e = (x >>> 23 & 255) - 127 + 15;
  let m = x & 8388607;
  if (e <= 0) {
    if (e < -10) return sign;
    m |= 8388608;
    const s = 14 - e;
    return sign | m + (1 << s - 1) >>> s;
  }
  if (e >= 31) return sign | 31744;
  const h = sign | e << 10 | m >>> 13;
  return m & 4096 ? h + 1 : h;
}
function packLinear(w, I, O, f) {
  const O4 = Math.ceil(O / 4);
  const scale = new Float32Array(O4 * 4).fill(1);
  if (f === "fp16") {
    const h = new Uint16Array(I * O4 * 4);
    for (let i = 0; i < I; i++) for (let o = 0; o < O; o++) h[i * O4 * 4 + o] = toHalf(w[i * O + o]);
    return { data: new Uint32Array(h.buffer), scale, O4 };
  }
  for (let o = 0; o < O; o++) {
    let m = 0;
    for (let i = 0; i < I; i++) m = Math.max(m, Math.abs(w[i * O + o]));
    scale[o] = m > 0 ? m / 127 : 1;
  }
  const q = new Int8Array(I * O4 * 4);
  for (let i = 0; i < I; i++) for (let o = 0; o < O; o++) q[i * O4 * 4 + o] = Math.round(w[i * O + o] / scale[o]);
  return { data: new Uint32Array(q.buffer), scale, O4 };
}
function uniformData(fields) {
  const n = Math.ceil(fields.length / 4) * 4;
  const b = new ArrayBuffer(n * 4);
  const u = new Uint32Array(b);
  const f = new Float32Array(b);
  fields.forEach((v, i) => {
    if (typeof v === "number") u[i] = v;
    else f[i] = v.f;
  });
  return b;
}

// src/runtime/vits-attn.ts
var MAX_PHONES = 512;
var SCORE_ROW = `
var<workgroup> sc: array<f32, ${MAX_PHONES}>;
var<workgroup> red: array<f32, ${WG}>;
fn maxAll(v: f32, li: u32) -> f32 {
  red[li] = v;
  workgroupBarrier();
  for (var k = ${WG / 2}u; k > 0u; k >>= 1u) { if (li < k) { red[li] = max(red[li], red[li + k]); } workgroupBarrier(); }
  let s = red[0];
  workgroupBarrier();
  return s;
}
fn sumAll(v: f32, li: u32) -> f32 {
  red[li] = v;
  workgroupBarrier();
  for (var k = ${WG / 2}u; k > 0u; k >>= 1u) { if (li < k) { red[li] += red[li + k]; } workgroupBarrier(); }
  let s = red[0];
  workgroupBarrier();
  return s;
}`;
var VITS_ATTN = `
struct P { T: u32, H: u32, DH: u32, W: u32 }
@group(0) @binding(0) var<uniform> p: P;
@group(0) @binding(1) var<storage, read> qkv: array<f32>;
@group(0) @binding(2) var<storage, read> relk: array<f32>;
@group(0) @binding(3) var<storage, read> relv: array<f32>;
@group(0) @binding(4) var<storage, read_write> o: array<f32>;
${SCORE_ROW}
@compute @workgroup_size(${WG}) fn main(@builtin(workgroup_id) wg: vec3<u32>, @builtin(local_invocation_index) li: u32) {
  let h = wg.x / p.T;
  let i = wg.x % p.T;
  let D = p.H * p.DH;
  let qo = i * 3u * D + h * p.DH;
  let r = inverseSqrt(f32(p.DH));
  var m = -3.4e38;
  for (var j = li; j < p.T; j += ${WG}u) {
    let ko = j * 3u * D + D + h * p.DH;
    let d = i32(j) - i32(i);
    let near = abs(d) <= i32(p.W);
    let ro = u32(clamp(d + i32(p.W), 0, 2 * i32(p.W))) * p.DH;
    var s = 0.0;
    for (var c = 0u; c < p.DH; c++) { s += qkv[qo + c] * (qkv[ko + c] + select(0.0, relk[ro + c], near)); }
    s *= r;
    sc[j] = s;
    m = max(m, s);
  }
  m = maxAll(m, li);
  var su = 0.0;
  for (var j = li; j < p.T; j += ${WG}u) { let e = exp(sc[j] - m); sc[j] = e; su += e; }
  su = sumAll(su, li);
  for (var c = li; c < p.DH; c += ${WG}u) {
    var acc = 0.0;
    for (var j = 0u; j < p.T; j++) { acc += sc[j] * qkv[j * 3u * D + 2u * D + h * p.DH + c]; }
    let lo = u32(max(i32(i) - i32(p.W), 0));
    let hi = min(i + p.W, p.T - 1u);
    for (var j = lo; j <= hi; j++) { acc += sc[j] * relv[(j + p.W - i) * p.DH + c]; }
    o[i * D + h * p.DH + c] = acc / su;
  }
}`;

// src/runtime/half.ts
var HALF = (() => {
  const t = new Float32Array(65536);
  for (let h = 0; h < 65536; h++) {
    const s = h & 32768 ? -1 : 1;
    const e = h >> 10 & 31;
    const m = h & 1023;
    t[h] = e === 0 ? s * m * 2 ** -24 : e === 31 ? m ? NaN : s * Infinity : s * (1 + m / 1024) * 2 ** (e - 15);
  }
  return t;
})();

// src/runtime/nsf-weights.ts
var NSF = {
  zDim: 192,
  dim: 384,
  ffDim: 1152,
  layers: 8,
  kernel: 7,
  nFft: 2048,
  bins: 1025,
  hop: 512,
  sampleRate: 44100,
  lnEps: 1e-6,
  maxMag: 100,
  /** cap of the noise gain exp(log G) for noiseBranch 'direct' (the training clamp) */
  noiseMaxMag: 1e4,
  f0zDim: 192,
  f0zFf: 576,
  f0zLayers: 4
};
var TRUNK = { prefix: "", C: NSF.zDim + 2, D: NSF.dim, F: NSF.ffDim, layers: NSF.layers };
var F0Z = { prefix: "f0z.", C: NSF.zDim, D: NSF.f0zDim, F: NSF.f0zFf, layers: NSF.f0zLayers };
function nsfHeadRows(meta) {
  if (meta.noiseBranch === void 0) return 3;
  if (meta.noiseBranch !== "direct") throw new Error(`nsf.json: unknown noiseBranch ${String(meta.noiseBranch)}`);
  if (meta.noiseMaxMag !== void 0 && meta.noiseMaxMag !== NSF.noiseMaxMag) throw new Error(`nsf.json: noiseMaxMag ${meta.noiseMaxMag} (this runtime: ${NSF.noiseMaxMag})`);
  return 5;
}
function nsfDirectNoise(W) {
  const n = W["head.b"]?.length;
  if (n === 5 * NSF.bins) return true;
  if (n === 3 * NSF.bins) return false;
  throw new Error(`nsf weights: head.b has ${n} values (want ${3 * NSF.bins} or ${5 * NSF.bins})`);
}
var DEFAULT_NSF_F0_NORM = { logF0Mean: 5.43, logF0Std: 0.25 };
var DEFAULT_NSF_OUTPUT_GAIN = 1;
var NSF_LIMIT_KNEE = 0.8;
var NSF_LIMIT_CEILING = 0.95;
function applyOutputLevel(audio, gain) {
  if (gain === 1) return audio;
  const k = NSF_LIMIT_KNEE, span = NSF_LIMIT_CEILING - NSF_LIMIT_KNEE, limit = gain > 1;
  for (let i = 0; i < audio.length; i++) {
    let y = audio[i] * gain;
    if (limit) {
      const a = Math.abs(y);
      if (a > k) y = Math.sign(y) * (k + span * Math.tanh((a - k) / span));
    }
    audio[i] = Math.fround(y);
  }
  return audio;
}
function nsfOutputGain(meta) {
  const g = meta.outputGain ?? DEFAULT_NSF_OUTPUT_GAIN;
  if (!Number.isFinite(g) || !(g > 0)) throw new Error(`nsf.json: bad outputGain ${g}`);
  return g;
}
function nsfF0Norm(meta) {
  const n = { logF0Mean: meta.logF0Mean ?? DEFAULT_NSF_F0_NORM.logF0Mean, logF0Std: meta.logF0Std ?? DEFAULT_NSF_F0_NORM.logF0Std };
  if (!Number.isFinite(n.logF0Mean) || !(n.logF0Std > 0)) throw new Error(`nsf.json: bad logF0Mean / logF0Std ${n.logF0Mean} / ${n.logF0Std}`);
  return n;
}
function nsfExportToWeights(meta, bin) {
  const byName = new Map(meta.tensors.map((t) => [t.name, t]));
  const used = /* @__PURE__ */ new Set();
  const get = (name, size) => {
    const t = byName.get(name);
    if (!t) throw new Error(`nsf weights: ${name} missing`);
    const n = t.shape.reduce((a, b) => a * b, 1);
    if (n !== size) throw new Error(`nsf weights: ${name} has ${n} values (want ${size})`);
    used.add(name);
    const out = new Float32Array(n);
    if (meta.dtype === "fp16") {
      const h = new Uint16Array(bin, t.offset, n);
      for (let i = 0; i < n; i++) out[i] = HALF[h[i]];
    } else out.set(new Float32Array(bin, t.offset, n));
    return out;
  };
  const transpose = (w2, O, I, colScale) => {
    const r = new Float32Array(I * O);
    for (let o = 0; o < O; o++) {
      const s = colScale ? colScale[o] : 1;
      for (let i = 0; i < I; i++) r[i * O + o] = w2[o * I + i] * s;
    }
    return r;
  };
  const cat = (...a) => {
    const r = new Float32Array(a.reduce((n, x) => n + x.length, 0));
    let k = 0;
    for (const x of a) {
      r.set(x, k);
      k += x.length;
    }
    return r;
  };
  const K = NSF.kernel;
  const w = {};
  for (const [net, src] of [[TRUNK, "nsf."], [F0Z, "f0z."]]) {
    const p = net.prefix;
    const { C, D, F } = net;
    const ew = get(`${src}embed.weight`, D * C * K);
    const embed = new Float32Array(K * C * D);
    for (let o = 0; o < D; o++) for (let c = 0; c < C; c++) for (let k = 0; k < K; k++) embed[(k * C + c) * D + o] = ew[(o * C + c) * K + k];
    w[`${p}embed.w`] = embed;
    w[`${p}embed.b`] = get(`${src}embed.bias`, D);
    w[`${p}embed.norm`] = cat(get(`${src}norm.weight`, D), get(`${src}norm.bias`, D));
    for (let l = 0; l < net.layers; l++) {
      const b = `${src}blocks.${l}.`;
      const gamma = get(`${b}gamma`, D);
      w[`${p}${l}.dw`] = cat(get(`${b}dwconv.weight`, D * K), get(`${b}dwconv.bias`, D), get(`${b}norm.weight`, D), get(`${b}norm.bias`, D));
      w[`${p}${l}.pw1.w`] = transpose(get(`${b}pw1.weight`, F * D), F, D);
      w[`${p}${l}.pw1.b`] = get(`${b}pw1.bias`, F);
      w[`${p}${l}.pw2.w`] = transpose(get(`${b}pw2.weight`, D * F), D, F, gamma);
      const pb = get(`${b}pw2.bias`, D);
      for (let o = 0; o < D; o++) pb[o] = pb[o] * gamma[o];
      w[`${p}${l}.pw2.b`] = pb;
    }
  }
  w["final.norm"] = cat(get("nsf.final_norm.weight", NSF.dim), get("nsf.final_norm.bias", NSF.dim));
  const rows = nsfHeadRows(meta) * NSF.bins;
  w["head.w"] = transpose(get("nsf.out.weight", rows * NSF.dim), rows, NSF.dim);
  w["head.b"] = get("nsf.out.bias", rows);
  w["f0z.out.w"] = transpose(get("f0z.out.weight", 2 * NSF.f0zDim), 2, NSF.f0zDim);
  w["f0z.out.b"] = get("f0z.out.bias", 2);
  const unused = meta.tensors.map((t) => t.name).filter((n) => !used.has(n));
  if (unused.length) throw new Error(`nsf weights: unused tensors ${unused.join(", ")}`);
  return w;
}

// src/runtime/nsf-wgsl.ts
var f32Lit = (x) => {
  const t = String(x);
  return /[.e]/.test(t) ? t : `${t}.0`;
};
var FFT_WG = 256;
var NH = NSF.nFft / 2;
var LOG2_NH = Math.log2(NH);
var F0_OUT = (n) => `
struct P { T: u32 }
@group(0) @binding(0) var<uniform> p: P;
@group(0) @binding(1) var<storage, read> o: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> f0: array<f32>;
@compute @workgroup_size(${WG}) fn main(@builtin(global_invocation_id) g: vec3<u32>) {
  let t = g.x;
  if (t >= p.T) { return; }
  let v = o[t];
  f0[t] = select(0.0, exp(v.x * ${f32Lit(n.logF0Std)} + ${f32Lit(n.logF0Mean)}), v.y > 0.0);
}`;
var TRUNK_IN = (n) => `
struct P { T: u32 }
@group(0) @binding(0) var<uniform> p: P;
@group(0) @binding(1) var<storage, read> z: array<f32>;
@group(0) @binding(2) var<storage, read> f0: array<f32>;
@group(0) @binding(3) var<storage, read_write> x: array<f32>;
const C = ${NSF.zDim + 2}u;
@compute @workgroup_size(${WG}) fn main(@builtin(global_invocation_id) g: vec3<u32>) {
  let n = g.x + g.y * 65535u * ${WG}u;
  if (n >= p.T * C) { return; }
  let t = n / C;
  let c = n % C;
  let f = f0[t];
  let v = select(0.0, 1.0, f > 0.0);
  var r = v;
  if (c < ${NSF.zDim}u) { r = z[t * ${NSF.zDim}u + c]; }
  else if (c == ${NSF.zDim}u) { r = (log(max(f, 1.0)) - ${f32Lit(n.logF0Mean)}) / ${f32Lit(n.logF0Std)} * v; }
  x[n] = r;
}`;
var EXC_SCAN = `
struct P { T: u32 }
@group(0) @binding(0) var<uniform> p: P;
@group(0) @binding(1) var<storage, read> f0: array<f32>;
@group(0) @binding(2) var<storage, read_write> up: array<vec2<f32>>;
@group(0) @binding(3) var<storage, read_write> loc: array<f32>;
@group(0) @binding(4) var<storage, read_write> tot: array<f32>;
const HOP = ${NSF.hop}u;
var<workgroup> sc: array<f32, ${NSF.hop}>;
@compute @workgroup_size(${NSF.hop / 2}) fn main(@builtin(workgroup_id) wg: vec3<u32>, @builtin(local_invocation_index) li: u32) {
  let f = wg.x;
  let i1 = min(f + 1u, p.T - 1u);
  let a = f0[f];
  let b = f0[i1];
  let v0 = select(0.0, 1.0, a > 0.0);
  let v1 = select(0.0, 1.0, b > 0.0);
  let l0 = log(max(a, 1.0)) * v0;
  let l1 = log(max(b, 1.0)) * v1;
  for (var k = 0u; k < 2u; k++) {
    let j = li + k * (HOP / 2u);
    let w = f32(j) / f32(HOP);
    let vs = v0 * (1.0 - w) + v1 * w;
    let ls = (l0 * (1.0 - w) + l1 * w) / max(vs, 1e-3);
    let fs = select(0.0, exp(ls), vs > 0.5);
    up[f * HOP + j] = vec2<f32>(fs, vs);
    sc[j] = fs / ${NSF.sampleRate}.0;
  }
  workgroupBarrier();
  for (var off = 1u; off < HOP; off <<= 1u) {
    let j0 = li;
    let j1 = li + HOP / 2u;
    let s0 = sc[j0] + select(0.0, sc[max(j0, off) - off], j0 >= off);
    let s1 = sc[j1] + select(0.0, sc[max(j1, off) - off], j1 >= off);
    workgroupBarrier();
    sc[j0] = s0;
    sc[j1] = s1;
    workgroupBarrier();
  }
  loc[f * HOP + li] = sc[li];
  loc[f * HOP + li + HOP / 2u] = sc[li + HOP / 2u];
  if (li == 0u) { tot[f] = sc[HOP - 1u]; }
}`;
var EXC_PREFIX = `
struct P { T: u32 }
@group(0) @binding(0) var<uniform> p: P;
@group(0) @binding(1) var<storage, read> tot: array<f32>;
@group(0) @binding(2) var<storage, read_write> off: array<f32>;
@compute @workgroup_size(1) fn main() {
  var acc = 0.0;
  for (var f = 0u; f < p.T; f++) { off[f] = acc; acc = fract(acc + fract(tot[f])); }
}`;
var PCG = `fn pcg(v: u32) -> u32 {
  let s = v * 747796405u + 2891336453u;
  let w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u;
  return (w >> 22u) ^ w;
}`;
var EXC_SOURCE = `
struct P { N: u32, noise: u32, seed: u32 }
@group(0) @binding(0) var<uniform> p: P;
@group(0) @binding(1) var<storage, read> up: array<vec2<f32>>;
@group(0) @binding(2) var<storage, read> loc: array<f32>;
@group(0) @binding(3) var<storage, read> off: array<f32>;
@group(0) @binding(4) var<storage, read_write> ex: array<vec2<f32>>;
const PI2 = 6.283185307179586;
${PCG}
fn wrap(a: f32) -> f32 { return a - PI2 * floor(a / PI2 + 0.5); }
@compute @workgroup_size(${WG}) fn main(@builtin(global_invocation_id) g: vec3<u32>) {
  let n = g.x + g.y * 65535u * ${WG}u;
  if (n >= p.N) { return; }
  let u = up[n];
  let c = off[n / ${NSF.hop}u] + loc[n];
  let x = PI2 * (c - floor(c + 0.5));
  let K = clamp(floor(0.45 * ${NSF.sampleRate}.0 / max(u.x, 1.0)), 1.0, 320.0);
  let s = sin(x * 0.5);
  var d = K;
  if (abs(s) >= 1e-4) { d = sin(wrap((K + 0.5) * x)) / (2.0 * s) - 0.5; }
  let eh = 0.1 * d * select(0.0, 1.0, u.x > 0.0) * clamp(u.y, 0.0, 1.0);
  var en = ex[n].y;
  if (p.noise == 1u) {
    let h1 = pcg(n * 2u + p.seed * 0x9e3779b9u);
    let h2 = pcg(n * 2u + 1u + p.seed * 0x9e3779b9u);
    let u1 = (f32(h1 >> 8u) + 1.0) / 16777217.0;
    let u2 = f32(h2 >> 8u) / 16777216.0;
    en = sqrt(-2.0 * log(u1)) * cos(PI2 * u2);
  }
  ex[n] = vec2<f32>(eh, en);
}`;
var FFT_COMMON = `
const NH = ${NH}u;
const PI2 = 6.283185307179586;
var<workgroup> a: array<vec2<f32>, NH>;
fn cmul(x: vec2<f32>, y: vec2<f32>) -> vec2<f32> { return vec2<f32>(x.x * y.x - x.y * y.y, x.x * y.y + x.y * y.x); }
/** radix-2 in-place FFT of a (loaded bit-reversed); sgn -1 forward, +1 inverse (unscaled). */
fn fft(li: u32, sgn: f32) {
  for (var hs = 1u; hs < NH; hs <<= 1u) {
    for (var j = li; j < NH / 2u; j += ${FFT_WG}u) {
      let pos = j % hs;
      let i0 = (j / hs) * hs * 2u + pos;
      let ang = sgn * PI2 * f32(pos) / f32(hs * 2u);
      let v = cmul(a[i0 + hs], vec2<f32>(cos(ang), sin(ang)));
      let u = a[i0];
      a[i0] = u + v;
      a[i0 + hs] = u - v;
    }
    workgroupBarrier();
  }
}
fn brev(m: u32) -> u32 { return reverseBits(m) >> ${32 - LOG2_NH}u; }`;
var STFT_FILTER = (direct) => `
struct P { T: u32, N: u32, O: u32, maxMag: f32, offset: u32, headOffset: u32 }
@group(0) @binding(0) var<uniform> p: P;
@group(0) @binding(1) var<storage, read> ex: array<vec2<f32>>;
@group(0) @binding(2) var<storage, read> s: array<f32>;
@group(0) @binding(3) var<storage, read_write> Y: array<vec2<f32>>;
${FFT_COMMON}
${PCG}
fn noisePhase(t: u32, k: u32) -> f32 { return 6.2831853 * (f32(pcg(t * 1031u + k * 7919u + 17u)) / 4294967295.0); }
fn xs(t: u32, j: u32, c: u32) -> f32 {
  var i = i32(t * ${NSF.hop}u + j) - ${NH};
  if (i < 0) { i = -i; }
  if (i >= i32(p.N)) { i = 2 * (i32(p.N) - 1) - i; }
  let w = 0.5 - 0.5 * cos(PI2 * f32(j) / ${NSF.nFft}.0);
  return ex[u32(i)][c] * w;
}
fn bin(k: u32) -> vec2<f32> {
  let zk = a[k % NH];
  let q = a[(NH - k) % NH];
  let zc = vec2<f32>(q.x, -q.y);
  let fe = (zk + zc) * 0.5;
  let d = (zk - zc) * 0.5;
  let fo = vec2<f32>(d.y, -d.x);
  let ang = -PI2 * f32(k) / ${NSF.nFft}.0;
  return fe + cmul(fo, vec2<f32>(cos(ang), sin(ang)));
}
@compute @workgroup_size(${FFT_WG}) fn main(@builtin(workgroup_id) wg: vec3<u32>, @builtin(local_invocation_index) li: u32) {
  let t = wg.x + p.offset;
  let r = (wg.x + p.headOffset) * p.O;
  let yr = t * ${NSF.bins}u;
  for (var c = 0u; c < ${direct ? 1 : 2}u; c++) {
    for (var m = li; m < NH; m += ${FFT_WG}u) { a[brev(m)] = vec2<f32>(xs(t, 2u * m, c), xs(t, 2u * m + 1u, c)); }
    workgroupBarrier();
    fft(li, -1.0);
    for (var k = li; k <= NH; k += ${FFT_WG}u) {
      let X = bin(k);
      if (c == 0u) {
        let m = min(exp(s[r + k]), p.maxMag);
        let ph = s[r + ${NSF.bins}u + k];
        Y[yr + k] = cmul(m * vec2<f32>(cos(ph), sin(ph)), X);${direct ? `
        let a = noisePhase(t, k);
        Y[yr + k] += min(exp(s[r + ${2 * NSF.bins}u + k]), ${NSF.noiseMaxMag.toFixed(1)}) * vec2<f32>(cos(a), sin(a));` : ""}
      } else {
        Y[yr + k] += min(exp(s[r + ${2 * NSF.bins}u + k]), p.maxMag) * X;
      }
    }
    workgroupBarrier();
  }
}`;
var ISTFT = `
struct P { T: u32, offset: u32 }
@group(0) @binding(0) var<uniform> p: P;
@group(0) @binding(1) var<storage, read> Y: array<vec2<f32>>;
@group(0) @binding(2) var<storage, read_write> frames: array<f32>;
${FFT_COMMON}
@compute @workgroup_size(${FFT_WG}) fn main(@builtin(workgroup_id) wg: vec3<u32>, @builtin(local_invocation_index) li: u32) {
  let t = min(wg.x, p.T - 1u) + p.offset;
  let yr = t * ${NSF.bins}u;
  for (var k = li; k < NH; k += ${FFT_WG}u) {
    var x = Y[yr + k];
    var xc = Y[yr + NH - k];
    if (k == 0u) { x.y = 0.0; xc.y = 0.0; }
    xc = vec2<f32>(xc.x, -xc.y);
    let e = (x + xc) * 0.5;
    let ang = PI2 * f32(k) / f32(2u * NH);
    let o = cmul((x - xc) * 0.5, vec2<f32>(cos(ang), sin(ang)));
    a[brev(k)] = e + vec2<f32>(-o.y, o.x);
  }
  workgroupBarrier();
  fft(li, 1.0);
  let N = 2u * NH;
  for (var m = li; m < NH; m += ${FFT_WG}u) {
    let v = a[m] / f32(NH);
    let n0 = 2u * m;
    let w0 = 0.5 - 0.5 * cos(PI2 * f32(n0) / f32(N));
    let w1 = 0.5 - 0.5 * cos(PI2 * f32(n0 + 1u) / f32(N));
    frames[t * N + n0] = v.x * w0;
    frames[t * N + n0 + 1u] = v.y * w1;
  }
}`;
var OLA = `
struct P { T: u32, N: u32, offset: u32 }
@group(0) @binding(0) var<uniform> p: P;
@group(0) @binding(1) var<storage, read> frames: array<f32>;
@group(0) @binding(2) var<storage, read_write> y: array<f32>;
const F = ${NSF.nFft}u;
const HOP = ${NSF.hop}u;
@compute @workgroup_size(${WG}) fn main(@builtin(global_invocation_id) g: vec3<u32>) {
  let i = g.x + g.y * 65535u * ${WG}u;
  if (i >= p.N) { return; }
  let o = i + p.offset;
  let n = o + F / 2u;
  let last = min(n / HOP, p.T - 1u);
  var acc = 0.0;
  var env = 0.0;
  for (var t = select(0u, (n - F) / HOP + 1u, n >= F); t <= last; t++) {
    let i = n - t * HOP;
    let w = 0.5 - 0.5 * cos(6.283185307179586 * f32(i) / f32(F));
    acc += frames[t * F + i];
    env += w * w;
  }
  y[o] = select(0.0, acc / env, env > 1e-11);
}`;
async function loadNsfWeights(base) {
  const [mr, br] = await Promise.all([modelFetch(`${base}.json`), modelFetch(`${base}.bin`)]);
  if (!mr.ok || !br.ok) throw new Error(`nsf weights ${base}: ${mr.status} / ${br.status}`);
  const meta = await mr.json();
  const bin = await br.arrayBuffer();
  return { weights: nsfExportToWeights(meta, bin), meta, binBytes: bin.byteLength };
}
var NSF_PARTS = ["f0z", "embed", "blocks", "head", "upsample", "source", "filter", "istft"];
var WgslNsfDecoder = class _WgslNsfDecoder {
  constructor(device, maxT, seed, outputGain = 1) {
    this.device = device;
    this.maxT = maxT;
    this.seed = seed;
    this.outputGain = outputGain;
  }
  pipelines = {};
  buffers = [];
  steps = [];
  T = 0;
  noiseMode = 1;
  /** noiseBranch 'direct' weights (head 5 * 1025) */
  direct = false;
  stream = null;
  f0Cache;
  zIn;
  f0;
  ex;
  audio;
  read;
  f0Read;
  bytes = 0;
  weightBytes = 0;
  static async create(device, weights, maxT, seed = 1234, f0Norm = DEFAULT_NSF_F0_NORM, outputGain = 1) {
    const m = new _WgslNsfDecoder(device, maxT, seed, outputGain);
    const codes = { linear: linear("fp16"), im2col: IM2COL, dwNorm: DW_NORM, f0Out: F0_OUT(f0Norm), trunkIn: TRUNK_IN(f0Norm), excScan: EXC_SCAN, excPrefix: EXC_PREFIX, excSource: EXC_SOURCE, stft: STFT_FILTER(nsfDirectNoise(weights)), istft: ISTFT, ola: OLA };
    for (const [name, code] of Object.entries(codes)) {
      m.pipelines[name] = await device.createComputePipelineAsync({ layout: "auto", compute: { module: device.createShaderModule({ code }), entryPoint: "main" } });
    }
    m.build(weights);
    return m;
  }
  static samples(T) {
    return T * NSF.hop;
  }
  /** The decoder's output at its voice's level (nsf.json outputGain; 1 = as the weights give it). */
  level(audio) {
    return applyOutputLevel(audio, this.outputGain);
  }
  buffer(size, usage) {
    const s = Math.ceil(size / 16) * 16;
    this.bytes += s;
    const b = this.device.createBuffer({ size: s, usage });
    this.buffers.push(b);
    return b;
  }
  upload(data) {
    const b = this.buffer(data.byteLength, STORAGE | COPY_DST);
    this.weightBytes += data.byteLength;
    this.device.queue.writeBuffer(b, 0, data.buffer, data.byteOffset, data.byteLength);
    return b;
  }
  step(part, name, buffers, params, groups) {
    const pipeline = this.pipelines[name];
    const uniform = this.buffer(32, UNIFORM | COPY_DST);
    const bind = this.device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [uniform, ...buffers].map((buffer, binding) => ({ binding, resource: { buffer } })) });
    return { part, pipeline, bind, uniform, params, groups };
  }
  linearStep(part, x, w, bias, I, O, y, act, res) {
    const pk = packLinear(w, I, O, "fp16");
    const sb = new Float32Array(pk.O4 * 8);
    sb.set(pk.scale);
    sb.set(bias, pk.O4 * 4);
    const wb = this.upload(pk.data);
    const sbb = this.upload(sb);
    return this.step(part, "linear", [x, wb, sbb, y], () => uniformData([this.T, I, pk.O4, act, res]), () => pk.O4 * Math.ceil(this.T / ROWS));
  }
  /** embed conv + LN + ConvNeXt blocks of one net: input src [T, C] -> x [T, D] (h, a scratch). */
  convnext(W, net, src, col, x, h, a, embedPart, blockPart) {
    const need = (k) => {
      const v = W[net.prefix + k];
      if (!v) throw new Error(`nsf weight ${net.prefix}${k} missing`);
      return v;
    };
    const T = () => this.T;
    const K = NSF.kernel;
    const KC = K * net.C;
    const norm = (part, s2, prm, d, conv) => {
      const pb = this.upload(prm);
      return this.step(part, "dwNorm", [s2, pb, d], () => uniformData([T(), net.D, K, conv, { f: NSF.lnEps }]), T);
    };
    const s = [];
    s.push(this.step(embedPart, "im2col", [src, col], () => uniformData([T(), net.C, K]), () => Math.ceil(T() * KC / WG)));
    s.push(this.linearStep(embedPart, col, need("embed.w"), need("embed.b"), KC, net.D, h, 0, 0));
    s.push(norm(embedPart, h, need("embed.norm"), x, 0));
    for (let l = 0; l < net.layers; l++) {
      s.push(norm(blockPart, x, need(`${l}.dw`), h, 1));
      s.push(this.linearStep(blockPart, h, need(`${l}.pw1.w`), need(`${l}.pw1.b`), net.D, net.F, a, 1, 0));
      s.push(this.linearStep(blockPart, a, need(`${l}.pw2.w`), need(`${l}.pw2.b`), net.F, net.D, x, 0, 1));
    }
    return s;
  }
  build(W) {
    const maxT = this.maxT;
    const N = _WgslNsfDecoder.samples(maxT);
    const D = NSF.dim;
    this.direct = nsfDirectNoise(W);
    const O = (this.direct ? 5 : 3) * NSF.bins;
    const O4 = Math.ceil(O / 4);
    const T = () => this.T;
    const n = () => _WgslNsfDecoder.samples(this.T);
    this.zIn = this.buffer(maxT * NSF.zDim * 4, STORAGE | COPY_DST);
    this.f0 = this.buffer(maxT * 4, STORAGE | COPY_DST | COPY_SRC);
    const tin = this.buffer(maxT * (NSF.zDim + 2) * 4, STORAGE);
    const col = this.buffer(maxT * NSF.kernel * (NSF.zDim + 2) * 4, STORAGE);
    const x = this.buffer(maxT * D * 4, STORAGE);
    const h = this.buffer(maxT * D * 4, STORAGE);
    const a = this.buffer(maxT * Math.max(NSF.ffDim, O4 * 4) * 4, STORAGE);
    const up = this.buffer(N * 8, STORAGE);
    const loc = this.buffer(N * 4, STORAGE);
    const tot = this.buffer(maxT * 4, STORAGE);
    const off = this.buffer(maxT * 4, STORAGE);
    this.ex = this.buffer(N * 8, STORAGE | COPY_DST);
    const Y = this.buffer(maxT * NSF.bins * 8, STORAGE);
    const frames = this.buffer(maxT * NSF.nFft * 4, STORAGE);
    this.audio = this.buffer(N * 4, STORAGE | COPY_SRC);
    this.read = this.buffer(N * 4, MAP_READ | COPY_DST);
    this.f0Read = this.buffer(maxT * 4, MAP_READ | COPY_DST);
    this.f0Cache = this.buffer(maxT * 4, STORAGE | COPY_SRC | COPY_DST);
    const s = [];
    s.push(...this.convnext(W, F0Z, this.zIn, col, x, h, a, "f0z", "f0z"));
    s.push(this.linearStep("f0z", x, W["f0z.out.w"], W["f0z.out.b"], NSF.f0zDim, 2, a, 0, 0));
    s.push(this.step("f0z", "f0Out", [a, this.f0], () => uniformData([T()]), () => Math.ceil(T() / WG)));
    s.push(this.step("embed", "trunkIn", [this.zIn, this.f0, tin], () => uniformData([T()]), () => Math.ceil(T() * (NSF.zDim + 2) / WG)));
    s.push(...this.convnext(W, TRUNK, tin, col, x, h, a, "embed", "blocks"));
    const fn = this.upload(W["final.norm"]);
    s.push(this.step("head", "dwNorm", [x, fn, h], () => uniformData([T(), D, NSF.kernel, 0, { f: NSF.lnEps }]), T));
    s.push(this.linearStep("head", h, W["head.w"], W["head.b"], D, O, a, 0, 0));
    s.push(this.step("upsample", "excScan", [this.f0, up, loc, tot], () => uniformData([T()]), T));
    s.push(this.step("upsample", "excPrefix", [tot, off], () => uniformData([T()]), () => 1));
    s.push(this.step("source", "excSource", [up, loc, off, this.ex], () => uniformData([n(), this.noiseMode, this.seed]), () => Math.ceil(n() / WG)));
    s.push(this.step("filter", "stft", [this.ex, a, Y], () => uniformData([this.stream ? this.stream.end - this.stream.start : T(), this.stream ? this.stream.total * NSF.hop : n(), O4 * 4, { f: NSF.maxMag }, this.stream?.start ?? 0, this.stream ? this.stream.start - this.stream.from : 0]), () => this.stream ? this.stream.end - this.stream.start : T()));
    s.push(this.step("istft", "istft", [Y, frames], () => uniformData([this.stream ? this.stream.end - this.stream.start : T(), this.stream?.start ?? 0]), () => this.stream ? this.stream.end - this.stream.start : T()));
    s.push(this.step("istft", "ola", [frames, this.audio], () => uniformData([this.stream?.end ?? T(), this.stream?.sampleCount ?? n(), this.stream?.sampleStart ?? 0]), () => Math.ceil((this.stream?.sampleCount ?? n()) / WG)));
    this.steps = s;
  }
  /** z: written to the decoder's input here; null: the caller copies it in (runFromBuffer). */
  prepare(z, T, opt) {
    if (T < 3 || T > this.maxT) throw new Error(`nsf decoder T ${T} (3..${this.maxT})`);
    this.T = T;
    if (z) this.device.queue.writeBuffer(this.zIn, 0, z.buffer, z.byteOffset, T * NSF.zDim * 4);
    if (opt.f0) this.device.queue.writeBuffer(this.f0, 0, opt.f0.buffer, opt.f0.byteOffset, T * 4);
    this.noiseMode = opt.noise || this.direct ? 0 : 1;
    if (opt.noise && !this.direct) {
      const e = new Float32Array(2 * T * NSF.hop);
      for (let i = 0; i < T * NSF.hop; i++) e[2 * i + 1] = opt.noise[i];
      this.device.queue.writeBuffer(this.ex, 0, e.buffer, 0, e.byteLength);
    }
    const steps = opt.f0 ? this.steps.filter((st) => st.part !== "f0z") : this.steps;
    for (const st of steps) this.device.queue.writeBuffer(st.uniform, 0, st.params());
    return steps;
  }
  encode(enc, steps) {
    const pass = enc.beginComputePass();
    for (const st of steps) {
      const groups = st.groups();
      pass.setPipeline(st.pipeline);
      pass.setBindGroup(0, st.bind);
      pass.dispatchWorkgroups(Math.min(groups, 65535), Math.ceil(groups / 65535));
    }
    pass.end();
  }
  /** z [T, zDim] -> audio [T * 512] and the frame F0 [T] used (one submit). */
  async run(z, T, opt = {}) {
    return this.runEncoded(this.prepare(z, T, opt), T, null);
  }
  /** The same on z [T, zDim] already in a GPU buffer (src rows from..from+T-1: the own TTS generator's output). */
  async runFromBuffer(src, from, T, opt = {}) {
    const steps = this.prepare(null, T, opt);
    return this.runEncoded(steps, T, (enc) => enc.copyBufferToBuffer(src, from * NSF.zDim * 4, this.zIn, 0, T * NSF.zDim * 4));
  }
  async runEncoded(steps, T, before) {
    const enc = this.device.createCommandEncoder();
    before?.(enc);
    this.encode(enc, steps);
    const bytes = _WgslNsfDecoder.samples(T) * 4;
    enc.copyBufferToBuffer(this.audio, 0, this.read, 0, bytes);
    enc.copyBufferToBuffer(this.f0, 0, this.f0Read, 0, T * 4);
    this.device.queue.submit([enc.finish()]);
    await Promise.all([this.read.mapAsync(1, 0, bytes), this.f0Read.mapAsync(1, 0, T * 4)]);
    const audio = this.level(new Float32Array(this.read.getMappedRange(0, bytes).slice(0)));
    const f0 = new Float32Array(this.f0Read.getMappedRange(0, T * 4).slice(0));
    this.read.unmap();
    this.f0Read.unmap();
    return { audio, f0 };
  }
  /**
   * Exact lookahead streaming of a non-causal model (not independent padded-window synthesis).
   * f0/excitation are global: oscillator prefix and PCG sample indices never reset. Trunk radius is
   * (embed + 8 blocks) * 3 = 27 frames. Global inverse-FFT frames retain the OLA tail; two future
   * filter frames are needed before a sample is final. The caller must keep src alive until done.
   */
  async *streamFromBuffer(src, T, blockFrames = 128, opt = {}) {
    if (!Number.isInteger(blockFrames) || blockFrames < 4 || blockFrames > this.maxT) throw new Error("nsf streaming block size");
    if (this.stream) throw new Error("nsf streaming already active");
    const t0 = performance.now();
    const steps = this.prepare(null, T, opt);
    const pre = this.device.createCommandEncoder();
    pre.copyBufferToBuffer(src, 0, this.zIn, 0, T * NSF.zDim * 4);
    this.encode(pre, steps.filter((s) => s.part === "f0z" || s.part === "upsample" || s.part === "source"));
    pre.copyBufferToBuffer(this.f0, 0, this.f0Cache, 0, T * 4);
    this.device.queue.submit([pre.finish()]);
    await this.device.queue.onSubmittedWorkDone();
    const prepareMs = performance.now() - t0;
    let emitted = 0;
    try {
      for (let start = 0; start < T; start += blockFrames) {
        const end = Math.min(T, start + blockFrames);
        const from = Math.max(0, start - 27);
        const to = Math.min(T, end + 27);
        const sampleEnd = end === T ? T * NSF.hop : Math.max(0, end * NSF.hop - NSF.nFft / 2);
        this.T = to - from;
        this.stream = { total: T, start, end, from, sampleStart: emitted, sampleCount: sampleEnd - emitted };
        const work = steps.filter((s) => s.part !== "f0z" && s.part !== "upsample" && s.part !== "source");
        for (const st of work) this.device.queue.writeBuffer(st.uniform, 0, st.params());
        const at = performance.now();
        const enc = this.device.createCommandEncoder();
        enc.copyBufferToBuffer(src, from * NSF.zDim * 4, this.zIn, 0, this.T * NSF.zDim * 4);
        enc.copyBufferToBuffer(this.f0Cache, from * 4, this.f0, 0, this.T * 4);
        this.encode(enc, work);
        const bytes = (sampleEnd - emitted) * 4;
        enc.copyBufferToBuffer(this.audio, emitted * 4, this.read, 0, bytes);
        this.device.queue.submit([enc.finish()]);
        await this.read.mapAsync(1, 0, bytes);
        const audio = this.level(new Float32Array(this.read.getMappedRange(0, bytes).slice(0)));
        this.read.unmap();
        yield { audio, final: end === T, sampleStart: emitted, blockMs: performance.now() - at, prepareMs, firstMs: performance.now() - t0, frames: to - from };
        emitted = sampleEnd;
        if (end < T) await decoderRenderTurn();
      }
    } finally {
      this.stream = null;
      this.T = T;
    }
  }
  /** The same run, one submit per part, each waited for: ms per part (the sum is a little over run()'s time). */
  async profile(z, T, opt = {}) {
    const steps = this.prepare(z, T, opt);
    const out = {};
    await this.device.queue.onSubmittedWorkDone();
    for (const part of NSF_PARTS) {
      const ps = steps.filter((st) => st.part === part);
      if (!ps.length) {
        out[part] = 0;
        continue;
      }
      const t0 = performance.now();
      const enc = this.device.createCommandEncoder();
      this.encode(enc, ps);
      this.device.queue.submit([enc.finish()]);
      await this.device.queue.onSubmittedWorkDone();
      out[part] = performance.now() - t0;
    }
    return out;
  }
  destroy() {
    for (const b of this.buffers) b.destroy();
    this.buffers.length = 0;
  }
};
function decoderRenderTurn() {
  return new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
}

// src/runtime/emotion.ts
var emotionNames = ["neutral", "happy", "sad", "angry", "apologetic"];
var neutralBlend = Object.freeze({ neutral: 1, happy: 0, sad: 0, angry: 0, apologetic: 0 });
function blendFrom(values) {
  const total = values.reduce((a, b) => a + b, 0);
  return Object.freeze(Object.fromEntries(emotionNames.map((k, i) => [k, values[i] / total])));
}

// src/runtime/latin-words.ts
var ROMAJI_EXCLUDE = "aaa\naachen\naaron\naaronson\naase\naasen\nabadie\nabare\nabasia\nabate\nabbate\nabbie\nabe\nabee\naberration\nabide\nabie\nabode\nabomination\naboodi\naborigine\nabou\nabuse\nachaean\nache\nachebe\nachee\nachene\nachoo\nadage\nadaire\nadame\nadan\nadare\naddeo\naddie\naddition\nade\nadee\naden\nadena\nadenine\nadenosine\nadieu\nadine\nadipose\nado\nadobe\nadoration\nadore\nadoree\nae\naegean\naegon\naerie\naerien\naero\naerogenosa\naeroperu\naffine\nafire\nafonso\nagache\nagain\nagan\nagape\nagate\nage\nagee\nagenda\naggie\nagie\nagitate\nagitation\nagonize\nagora\nagoura\nagouron\nagua\naguado\naguanga\naguayo\nague\naguero\naguirra\naguirre\naharon\naherin\nai\naidan\naide\naiden\naidenn\naiesha\naiken\naikin\naime\naimee\naimetti\naimone\naine\nainge\nainu\naitchison\naja\najami\nakamine\nakao\nake\nakebono\naken\nakkadian\nama\namadea\namadeo\namadou\namandime\namante\namarante\namaze\nambase\nambisone\nambition\nameche\namedee\nameen\namen\namerigo\namerindian\namerine\nameron\namerongen\namide\namidon\namie\namine\nammeen\nammo\nammonia\nammonite\nammunition\namoeba\namorette\namoruso\namperage\nampere\namputate\namputation\namputee\namuse\nanaerobe\nanchorage\nandean\nandera\nandesite\nandie\nandiron\nane\nanemia\nanemone\nanette\nange\nangie\nangina\nanguiano\nanimate\nanimation\nanion\nanise\nanisette\nannamese\nanne\nannese\nannette\nannie\nannotate\nannotation\nanode\nanomie\nanse\nantagonize\nantaya\nante\nantenna\nantennae\nantenne\nantidote\nantigone\nantigua\nantipode\nantisense\nantoine\nantoinette\nantone\nantoniou\nantonsen\nantoon\nanyon\nanyone\naon\naoun\naouzou\napache\napatite\nape\napennine\napi\napo\napogee\naponte\napparition\nappease\nappendage\nappetite\nappointee\narabian\narabie\naragon\naraiza\naran\narapahoe\nare\narea\narena\narenson\nariane\narie\narise\narisen\narison\narone\naronie\naronson\narose\narouse\narrange\narrearage\narreguin\narrieta\narrogate\narroyo\narrupe\naryan\nasea\nashame\nashare\nashe\nasheboro\nashen\nashore\nasia\nasiain\nasian\naside\nasinine\nassante\nassassin\nassassinate\nassassination\nassuage\nassume\nassure\natamian\natcheson\nate\naten\nati\natienza\natocha\naton\natone\natorino\nattache\nattain\nattendee\nattention\nattenuate\nattenuation\nattie\nattire\nattitude\nattune\naube\naubin\naubuchon\nauden\naudette\naudia\naudino\naudio\naudiotape\naudition\naudubon\naue\naufiero\nauge\nauman\naumann\naune\nauntie\naura\nauria\nauriemma\naussie\nauto\nautobon\nautodie\nautoeurope\nautoimmune\nautomata\nautomate\nautomation\nautomaton\nauton\nautotote\nauzenne\nawake\nawaken\nawan\naware\nawoke\naye\nayesha\nayo\nayon\nayotte\nayuso\nazure\nbaa\nbaade\nbabbage\nbabe\nbabette\nbabineau\nbaboon\nbache\nbachera\nbade\nbadeau\nbaden\nbae\nbaeten\nbaeza\nbagan\nbaggage\nbagge\nbaggie\nbaguette\nbahamian\nbahe\nbahena\nbaie\nbain\nbaine\nbainton\nbaise\nbaize\nbake\nbakeman\nbakeware\nbakke\nbamboo\nbame\nbandage\nbane\nbange\nbangee\nbanke\nbanoun\nbanshee\nbao\nbare\nbarentine\nbaribeau\nbarite\nbaritone\nbarone\nbarradino\nbarragan\nbarrage\nbarre\nbarreiro\nbarren\nbarrentine\nbarrette\nbarrie\nbarriere\nbarrineau\nbarrio\nbarrone\nbasara\nbase\nbasehore\nbaseman\nbashore\nbasie\nbasin\nbasore\nbasse\nbassette\nbassoon\nbataan\nbatan\nbate\nbateman\nbateson\nbatie\nbatte\nbaudoin\nbaudouin\nbaun\nbayanjou\nbaye\nbayesian\nbayonne\nbayou\nbazan\nbaze\nbazemore\nbazooka\nbe\nbea\nbeagan\nbeagen\nbeahan\nbeaman\nbeamon\nbean\nbeane\nbeara\nbeare\nbeason\nbeata\nbeaten\nbeatie\nbeato\nbeaton\nbeattie\nbeau\nbeaubien\nbeauchaine\nbeauchemin\nbeauchene\nbeaudette\nbeaudin\nbeaudoin\nbebeau\nbebee\nbeddoe\nbede\nbedizen\nbedore\nbedoya\nbee\nbeebe\nbeede\nbeedie\nbeeman\nbeen\nbeene\nbeenken\nbeese\nbeeson\nbeeton\nbeffa\nbefore\nbegan\nbegeman\nbegonia\nbegotten\nbegue\nbegun\nbeidaihe\nbeige\nbein\nbeine\nbeji\nbekaa\nbeman\nbemoan\nbemuse\nbenedetto\nbeneke\nbenenati\nbenge\nbengoechea\nbenhamou\nbenin\nbenjimen\nbenke\nbenne\nbennette\nbennie\nbennion\nbensenyore\nbente\nbenten\nbentonite\nbenware\nbenzene\nbenzie\nbenzine\nbenzodiazepine\nberadino\nberate\nbere\nberea\nberenson\nberetta\nberezine\nberrie\nberube\nberumen\nbeshara\nbeshore\nbeside\nbesiege\nbesse\nbessette\nbessie\nbessire\nbetake\nbetaseron\nbetide\nbette\nbettenhausen\nbeu\nbeukema\nbeware\nbezaire\nbi\nbiamonte\nbibbee\nbibeau\nbibee\nbiddie\nbide\nbiden\nbieda\nbien\nbieri\nbiggie\nbike\nbikini\nbinette\nbinge\nbinion\nbinnie\nbio\nbiogen\nbiome\nbiondi\nbiotin\nbiotite\nbireme\nbiron\nbirren\nbise\nbison\nbissette\nbissonette\nbissonnette\nbite\nbitesize\nbizarre\nboa\nboake\nboan\nboase\nbobbette\nbobbi\nbobbie\nbobbin\nbobbo\nbobe\nboche\nbodden\nboddie\nbode\nbodeguita\nbodie\nbodine\nboe\nboege\nboeke\nboen\nboese\nboesen\nboffa\nboge\nbogen\nboggan\nbogie\nbogosian\nbogue\nbohanan\nbohannon\nbohanon\nbohemian\nboike\nboise\nboisseau\nbomba\nbommarito\nbonadonna\nbonafide\nbondage\nbonde\nbondi\nbone\nbonfire\nbonine\nbonn\nbonne\nbonneau\nbonnema\nbonnette\nbonnie\nbonnin\nbonomo\nbonsai\nbonta\nbonte\nbontempo\nboo\nbooe\nbooee\nboogie\nbookie\nbookin\nboon\nboone\nboonton\nboose\nboote\nbooten\nbootie\nbooton\nbooze\nbore\nboron\nborosage\nborre\nbose\nboseman\nbosse\nbossen\nbossie\nbotin\nbotta\nbotten\nbottone\nbouche\nbouchie\nboudin\nboudoin\nbougie\nbouie\nbouman\nbourassa\nbouse\nboutin\nbouton\nboutte\nbouza\nboyajian\nboyan\nboye\nboyea\nboyette\nboze\nbozeman\nbozza\nbozzi\nbozzo\nbuche\nbudde\nbuddenhagen\nbuddie\nbue\nbueche\nbuege\nbuena\nbuendia\nbueno\nbufe\nbufete\nbufferin\nbuffone\nbuffoon\nbugaboo\nbugeye\nbugge\nbui\nbuie\nbuikema\nbuisson\nbuitoni\nbun\nbunche\nbunde\nbunge\nbungee\nbunke\nbunnie\nbuntain\nbunte\nbuonanno\nbuono\nbuonomo\nbureau\nburrage\nburrito\nburro\nburundi\nbuse\nbuseman\nbushee\nbusse\nbussie\nbussiere\nbutane\nbutare\nbute\nbuteau\nbutte\nbutton\nbuzze\nbyassee\nbyu\nchabon\nchachere\nchadian\nchae\nchafe\nchafee\nchafete\nchaffee\nchaiken\nchaikin\nchain\nchaise\nchaisson\nchampeau\nchampine\nchampion\nchandon\nchange\nchao\nchaperone\nchapin\nchapoton\nchappie\ncharade\ncharasse\ncharette\ncharon\ncharren\ncharrette\ncharron\nchase\nchasse\nchateau\nchato\nchattahoochee\nchattanooga\nchau\nchaudoin\nchausse\nchaussee\nchayon\nchazen\nchea\ncheane\ncheapen\ncheapo\nchechen\nchee\ncheerio\ncheese\ncheeseman\ncheetan\nchemania\nchemie\nchemise\nchemo\nchenette\ncheramie\ncherie\ncherokee\ncherubini\nchesapeake\ncheshire\ncheuse\ncheyenne\nchi\nchianese\nchiapparone\nchiappone\nchiara\nchiaramonte\nchide\nchieffo\nchien\nchiesa\nchiffon\nchihuahua\nchimayo\nchime\nchimerine\nchimie\nchimpanzee\nchimurenga\nchina\nchinese\nchipote\nchiron\nchiu\nchoate\nchoe\nchoiniere\nchoke\nchombiono\nchonko\nchoo\nchoon\nchoose\nchopin\nchore\nchose\nchosen\nchou\nchuse\nchute\ndaane\ndade\ndado\ndae\ndaemon\ndaewoo\ndafoe\ndagan\ndagon\ndague\ndaido\ndaidone\ndain\ndaini\ndainippon\ndaise\ndaishowa\ndajun\ndake\ndakin\ndamage\ndaman\ndame\ndamian\ndamien\ndaminozide\ndamme\ndamon\ndamone\ndamoose\ndamore\ndana\ndandeneau\ndane\ndanese\ndania\ndanjube\ndannie\ndansereau\ndansie\ndantuono\ndanube\ndao\ndapozzo\ndare\ndaren\ndarienzo\ndase\ndaseke\ndata\ndatabase\ndate\ndau\ndaube\ndaun\ndauria\ndaya\ndayan\ndaye\ndaze\ndea\ndeaden\ndeafen\ndeakin\ndean\ndeana\ndeanda\ndeane\ndeanna\ndease\ndeason\ndeaton\ndebase\ndebate\ndebauche\ndebbie\ndebenedetto\ndebenture\ndebiase\ndebo\ndeboe\ndebona\ndebono\ndebora\ndebose\ndebutante\ndechene\ndechine\ndede\ndee\ndeedee\ndeegan\ndeehan\ndeen\ndeepen\ndeere\ndeese\ndefabio\ndefamation\ndefame\ndefazio\ndefee\ndefense\ndefeo\ndefina\ndefine\ndefinite\ndefinition\ndefino\ndefiore\ndefoe\ndefore\ndefuse\ndegaetano\ndegan\ndegenerate\ndegeneration\ndegennaro\ndegidio\ndeguerin\ndeguire\ndegussa\ndegutare\ndehaan\ndehere\ndehumanization\ndehumanize\ndeike\ndeion\ndejean\ndejonge\ndemaggio\ndemagogue\ndemain\ndemaio\ndeman\ndemaree\ndemaria\ndemarino\ndemario\ndemasi\ndematteo\ndemattia\ndemauro\ndemayo\ndemean\ndementia\ndemeo\ndemeree\ndemise\ndemma\ndemme\ndemon\ndemonization\ndemonize\ndemonte\ndemore\ndemote\ndemotion\ndemure\ndemuro\ndena\ndenarii\ndenaro\ndenature\ndenbo\ndeneau\ndeneen\ndeneke\ndengue\ndenike\ndenio\ndeniro\ndenise\ndenne\ndennie\ndenominate\ndenomination\ndenomme\ndenosse\ndenote\ndense\ndentine\ndentino\ndentition\ndenture\ndenude\ndeo\ndeon\ndepeche\ndepina\ndepinto\ndeponte\ndepose\ndeposition\ndeppe\ndepue\ndeputize\nderamo\nderange\nderen\nderenzo\nderide\nderienzo\nderise\nderision\nderiso\nderoche\nderoo\nderosa\nderose\nderosia\nderouen\nderouin\nderousse\nderuko\ndesanti\ndesantiago\ndesanto\ndesena\ndesensitize\ndeshane\ndesiderata\ndesiderio\ndesimone\ndesio\ndesire\ndesiree\ndesoto\ndesousa\ndesouza\ndetain\ndetainee\ndetamore\ndetente\ndetention\ndeteriorate\ndeterioration\ndetienne\ndetonate\ndetonation\ndetore\ndettore\ndewan\ndeware\ndeyoe\ndiabase\ndiahann\ndiamanta\ndiamante\ndiamono\ndian\ndiana\ndiane\ndianna\ndianne\ndiantonio\ndiario\ndiazo\ndibenedetto\ndibiase\ndibuono\ndido\ndidonna\ndie\ndiede\ndietitian\ndifazio\ndiffee\ndifferentiate\ndifferentiation\ndiffuse\ndiffusion\ndifiore\ndifonzo\ndigaetano\ndigate\ndigeronimo\ndigioia\ndigitize\ndigiuseppe\ndiiorio\ndike\ndikeman\ndimare\ndimatteo\ndimauro\ndime\ndimension\ndimeo\ndiminution\ndimunition\ndin\ndine\ndineen\ndingee\ndinneen\ndinotopia\ndinse\ndiode\ndione\ndionisio\ndionne\ndiorite\ndipiero\ndipierro\ndire\ndirienzo\ndisabuse\ndise\ndisease\ndisengage\ndisharoon\ndisimone\ndisorientation\ndisseminate\ndissemination\ndissension\ndissipate\ndissipation\ndissuade\ndisunion\ndisuse\ndittemore\nditto\ndo\ndoan\ndoane\ndoanna\ndobbie\ndobbin\ndobie\ndoe\ndoeden\ndoege\ndoge\ndoggie\ndoggone\ndoke\ndomain\ndomaine\ndoman\ndomangue\ndome\ndominate\ndomination\ndomine\ndominee\ndomingue\ndomini\ndominion\ndommie\ndonahoe\ndonahoo\ndonahue\ndonate\ndonation\ndonde\ndone\ndonegan\ndonehoo\ndonigan\ndonizetti\ndonn\ndonna\ndonnan\ndonne\ndonnie\ndonoho\ndonohoe\ndonohoo\ndonohue\ndonze\ndoo\ndoogie\ndoonan\ndoose\ndopamine\ndope\ndore\ndorea\ndoreen\ndorena\ndorene\ndorette\ndorie\ndorine\ndorise\ndorrie\ndosage\ndose\ndosie\ndote\ndottie\ndouche\ndougan\ndougie\ndoupe\ndouse\ndoyen\ndoyenne\ndoyon\ndoze\nduan\nduane\ndube\ndubeau\ndubie\nduboise\ndubose\ndubuisson\nduchaine\nduchemin\nduchene\nduchenne\ndude\ndue\nduffee\nduffie\nduhaime\nduhe\ndui\nduke\ndukeman\ndumaine\ndunahoo\ndundee\ndundore\ndune\ndunegan\ndunfee\ndungeon\ndunite\ndunne\ndunshee\nduo\ndupe\ndupee\ndupin\ndurakon\nduran\ndurango\ndurante\nduration\nduree\ndurene\ndurette\ndurie\ndushane\ndusseau\ndyan\ndyana\ndyane\ndyansen\ndyazide\neachan\neade\neadie\neagan\neagen\neagon\neaken\neakin\neamon\neappen\nease\neason\neaten\neaton\neau\nechemende\necho\nedan\neddie\nede\nedema\nedi\nedie\nedinboro\nedition\nedizione\nee\neeo\neerie\neffeminate\neffete\neffie\negan\nege\negge\nego\negon\neiben\neichen\neide\neigen\neike\nein\neinon\neirena\neisai\neisaman\neiseman\neisemann\neisen\neisenman\neisenmann\neisin\neison\neke\nemanate\nemanation\nemeraude\nemerine\neminase\nemirate\nemission\nemme\nemmie\nemogene\nemotion\nempie\nempire\nemu\nende\nendure\nenea\nengage\nenge\nengeman\nengine\nenke\nennea\nennosuke\nenrage\nenroute\nensue\nensure\nentebbe\nentire\nentourage\nenumerate\nenumeration\nenzon\neon\nepa\nepisode\nepitome\nepitomize\nepitope\nerase\nero\nerode\neron\nerosion\nerudite\nerudition\nesau\nessie\netienne\neton\nettie\neu\neuan\neudora\neudosia\neugene\neugenia\neugenie\neugenio\neurasia\neurasian\neure\neuro\neurodebenture\neurofima\neuronote\neurope\neuropean\neuropeenne\neuroyen\neusebio\newan\neye\neyeshade\neyesore\nezoe\nfabian\nfabien\nfade\nfaden\nfae\nfagan\nfagin\nfain\nfaire\nfaison\nfake\nfame\nfamine\nfane\nfanfare\nfannie\nfantasia\nfantasize\nfao\nfarabee\nfarabundo\nfaraone\nfare\nfarese\nfaridoun\nfaro\nfaron\nfarone\nfarren\nfarron\nfarruggia\nfarrugia\nfashion\nfasone\nfate\nfatigue\nfauna\nfaure\nfayanjuu\nfayanne\nfaye\nfayette\nfaze\nfeagan\nfeagin\nfearon\nfeature\nfede\nfederate\nfederation\nfedewa\nfedora\nfee\nfeehan\nfeese\nfeige\nfeigen\nfeigin\nfeinman\nfekete\nfemia\nfeminine\nfemme\nfenian\nfenimore\nfennema\nfennimore\nfeodora\nferebee\nferrandino\nferrante\nferrara\nferrari\nferrario\nferraro\nferre\nferrebee\nferree\nferreiro\nferrentino\nferreri\nferretti\nferrie\nferriera\nferrini\nferrite\nferrone\nfete\nfette\nfeyen\nfide\nfido\nfie\nfiene\nfiero\nfierro\nfife\nfigge\nfiggie\nfigone\nfigueira\nfigueiredo\nfigueredo\nfigueroa\nfiguration\nfigure\nfigurine\nfiji\nfike\nfinanziaria\nfinanziario\nfine\nfinegan\nfineman\nfineran\nfinesse\nfinetune\nfinite\nfinke\nfinne\nfinneran\nfinnie\nfiore\nfire\nfirebase\nfirehouse\nfireman\nfiremen\nfireside\nfisette\nfission\nfissure\nfite\nfoe\nfoia\nfoie\nfondiaria\nfondue\nfone\nfontaine\nfonte\nfontenette\nfonzie\nfoo\nfoodarama\nfoodie\nfoose\nfooshee\nfootage\nfoote\nforage\nforamen\nfore\nforebode\nforee\nforego\nforegone\nforeman\nforemen\nforero\nforesee\nforeseen\nforewoman\nforewomen\nforie\nfoshee\nfosia\nfosse\nfossen\nfouche\nfougere\nfoundation\nfountain\nfountaine\nfouse\nfoushee\nfoye\nfuente\nfugate\nfuge\nfugere\nfugue\nfuke\nfume\nfumigate\nfumigation\nfun\nfungi\nfunke\nfuntime\nfuruta\nfuse\nfusion\nfuture\ngabe\ngabie\ngaddie\ngade\ngae\ngaea\ngaede\ngaeta\ngaetano\ngaffe\ngagan\ngage\ngai\ngaige\ngain\ngamache\ngamage\ngambone\ngame\ngamete\ngammage\ngamunde\ngandee\ngange\nganoe\ngantenbein\ngape\ngarabedian\ngarage\ngaramendi\ngare\ngareau\ngarin\ngarone\ngaroutte\ngarramone\ngarrette\ngarrison\ngase\ngassee\ngate\ngateau\ngatien\ngatorade\ngau\ngauche\ngaudette\ngaudin\ngaudino\ngaudio\ngaudioso\ngauge\ngauguin\ngauna\ngause\ngauze\ngawain\ngaye\ngaze\ngazebo\ngazette\ngeagea\ngean\ngearan\ngearin\ngebbie\ngeddie\ngedeon\ngee\ngeena\ngeenen\ngeesaman\ngeese\ngeeze\ngeiken\ngeiman\ngeise\ngeisen\ngeminate\ngemini\ngemma\ngemme\ngene\ngeneen\ngenera\ngenerate\ngeneration\ngenero\ngenesee\ngenetization\ngenie\ngeniere\ngeno\ngenoese\ngenome\ngenre\ngentian\ngenuine\ngeon\ngere\ngeremia\ngeren\ngerena\ngerome\ngerrie\ngeurin\ngiaimo\ngiammarino\ngiampa\ngiampapa\ngianini\ngianino\ngiannattasio\ngiannetti\ngiannetto\ngiannini\ngiannone\ngiannotti\ngianotti\ngiarratano\ngiarrusso\ngibe\ngibeau\ngide\ngideon\ngiere\ngiese\ngieseke\ngiesen\ngiessen\ngigante\ngiguere\ngimme\ngin\nginnie\ngioia\ngipe\ngiraffe\ngire\ngironde\ngiunta\ngiuseppe\ngo\ngoan\ngoatee\ngobain\ngoben\ngobie\ngoddeau\ngodden\ngodette\ngodine\ngoe\ngoedde\ngoede\ngoeden\ngoeke\ngoeken\ngoeman\ngoen\ngoetabanken\ngoette\ngoffin\ngoggin\ngoheen\ngoizueta\ngonda\ngone\ngongaware\ngonna\ngoo\ngooda\ngoode\ngooden\ngoodie\ngoodin\ngoodine\ngoodison\ngooge\ngoogin\ngookin\ngoon\ngoonan\ngoose\ngoosen\ngoossen\ngootee\ngore\ngoree\ngose\ngoshen\ngossage\ngosse\ngotcha\ngotti\ngouache\ngoude\ngoudeau\ngoudie\ngouge\ngougeon\ngouin\ngousha\ngowan\ngoyette\nguanine\nguano\nguantanamo\nguarani\nguarantee\nguarin\nguarini\nguarino\nguayabera\ngude\nguderian\ngue\nguenette\nguenna\nguerette\nguerin\nguerino\nguerra\nguerre\nguerrera\nguerrero\nguerrette\nguerrieri\nguerriero\nguerrini\ngui\nguiana\nguida\nguide\nguidera\nguidi\nguido\nguidone\nguidotti\nguin\nguinan\nguinarou\nguindon\nguinea\nguinn\nguinta\nguinto\nguion\nguire\nguise\nguitarro\ngumbo\ngun\ngunfire\ngunman\ngunnoe\ngurria\nguru\nguse\nguseman\ngussie\nguyana\nguyette\nguyon\ngyosai\nhaagen\nhaagenson\nhaake\nhaakenson\nhaan\nhaase\nhabibie\nhabitation\nhabyarimana\nhachette\nhade\nhaden\nhadoya\nhaen\nhaese\nhafeman\nhagan\nhage\nhagee\nhageman\nhagemann\nhagen\nhagge\nhague\nhaidee\nhain\nhainan\nhaire\nhaitian\nhaitien\nhake\nhaman\nhamme\nhampe\nhanan\nhane\nhanemann\nhanisee\nhanke\nhanneken\nhanneman\nhannemann\nhannie\nhao\nhapeman\nhappe\nhara\nharangue\nharare\nhare\nharen\nharima\nharo\nharre\nharriette\nharrigan\nharriman\nharrison\nharroun\nharyana\nhasan\nhase\nhaseman\nhashemite\nhate\nhattie\nhaugan\nhauge\nhauke\nhaun\nhauppauge\nhause\nhaute\nhawaiian\nhaye\nhayen\nhayenga\nhazan\nhaze\nhazen\nhe\nheadache\nheaden\nheape\nhearin\nhearon\nhearron\nheaton\nhebe\nhebei\nhedeen\nhee\nheeke\nheekin\nheenan\nheeren\nheese\nhefferan\nhefferon\nhege\nhegeman\nhegge\nheggie\nheide\nheideman\nheidemann\nheiden\nheidi\nheiken\nheikkinen\nheiman\nheimann\nhein\nheine\nheineken\nheineman\nheinemann\nheinen\nheini\nheinke\nheino\nheinonen\nheinze\nheinzen\nheise\nheman\nhematite\nhemme\nhenao\nhenbane\nhendee\nhenehan\nhenhouse\nhenie\nhenion\nhenke\nhenne\nhenneke\nhenneman\nhennepin\nhennessee\nhenrie\nhenriette\nhense\nhenze\nheon\nheppe\nhera\nheradia\nhere\nheredia\nherein\nherendeen\nheretofore\nheritage\nhero\nheroin\nheroine\nheroize\nherre\nherrera\nherriage\nherronimo\nheryana\nhesitate\nhesitation\nhesse\nhessian\nhession\nhessite\nhettie\nhetu\nheuman\nheumann\nheun\nheusen\nheye\nheyen\nhi\nhiaa\nhiaasen\nhide\nhiguera\nhike\nhinde\nhine\nhineman\nhinge\nhinote\nhinze\nhippe\nhippie\nhirabayashi\nhire\nhise\nhite\nhittite\nhoagie\nhoare\nhobbie\nhoben\nhodde\nhoe\nhoen\nhoene\nhoganson\nhogen\nhogenson\nhoggan\nhogge\nhogue\nhohensee\nhokanson\nhoke\nhokenson\nhokkaido\nhokuriku\nhomage\nhome\nhomemade\nhomepage\nhomerun\nhomme\nhomogenization\nhomogenize\nhomosapien\nhonasan\nhondo\nhonduran\nhone\nhonea\nhonn\nhonoraria\nhonore\nhonoree\nhonoria\nhonse\nhonshu\nhoo\nhoochie\nhooge\nhooke\nhoon\nhoopoe\nhoose\nhooten\nhootie\nhooton\nhope\nhoppa\nhoppe\nhoratia\nhoratian\nhoratio\nhorine\nhorizon\nhose\nhosie\nhosoka\nhossain\nhote\nhouchen\nhouchin\nhoude\nhoudini\nhouge\nhougen\nhourigan\nhourihan\nhouse\nhouseman\nhousen\nhouseware\nhouten\nhouze\nhoye\nhuairou\nhuan\nhube\nhuchison\nhuddie\nhue\nhuette\nhuffine\nhuge\nhugette\nhuie\nhuizenga\nhuizinga\nhuman\nhumane\nhumanitarian\nhumanize\nhume\nhunchine\nhundai\nhuneke\nhungarian\nhungate\nhunke\nhunte\nhuntoon\nhupe\nhuron\nhurri\nhuse\nhuseman\nhussain\nhussite\nhutcheon\nhutcheson\nhyakutake\nhyundae\niain\niannone\nibaraki\niberia\niberian\nibogaine\nichiro\nida\nidaho\nide\nidea\nideation\niden\nidenta\nidette\nieee\nige\nigene\nigoe\nigon\nigou\niguana\niie\nikeuchi\nikie\nikon\nimage\nimagination\nimagine\niman\nimbera\nimbibe\nimbue\nimitate\nimitation\nimmature\nimmediate\nimmense\nimmune\nimmunization\nimmunize\nimo\nimogene\nimpasse\nimpassion\nimpede\nimperato\nimperia\nimpinge\nimpose\nimposition\nimpure\nimputation\nimpute\ninane\ninanimate\ninattention\ninaugurate\ninauguration\ninbio\nincheon\ninchoate\nindefinite\nindentation\nindenture\nindie\nindigo\nindite\nindochina\nindochinese\nindonesian\ninfatuate\ninfatuation\ninfinite\ninfuriate\ninfuse\ninfusion\ninge\ningenue\ninhabitation\ninhibition\ninhofe\ninhouse\ninhuman\ninhumane\ninitiate\ninitiation\ninjure\ninmate\ninnate\ninnominate\ninnuendo\ninouye\ninsane\ninseminate\ninsemination\ninshore\ninside\ninsinuate\ninsinuation\ninsure\nintake\nintegon\nintemperate\nintense\nintention\ninteroperate\ninterrante\ninterrogate\ninterrogation\nintimate\nintimation\nintimidate\nintimidation\ninto\nintonation\nintone\nintuition\ninundate\ninundation\ninure\niodide\niodine\niomega\nion\nione\nionization\nionize\niosue\niota\niou\niowa\niowan\nira\nirangate\nirate\nire\nireene\nirene\nireson\nireton\nirette\nirian\nirianese\nirimajiri\niron\nironize\nironside\nironton\nirradiate\nirradiation\nirrigate\nirrigation\nirritate\nirritation\nise\niseman\nisensee\nisetan\nishee\nisidore\nisotope\nissie\nissue\nita\nitemize\niten\niteration\niwai\niwate\niwosaki\nizaguirre\njaan\njade\njadeite\njae\njaffe\njaffee\njahanian\njaime\njaimie\njake\njakie\njameson\njami\njamie\njamieson\njamison\njane\njaneane\njaneiro\njanette\njanie\njaniero\njanine\njanke\njannotta\njapanese\njapanimation\njarema\njarreau\njason\njauregui\njaya\njaye\njazeera\nje\njean\njeana\njeane\njeanerette\njeanette\njeanie\njeanine\njeanne\njeannette\njeannie\njeanpierre\njeansonne\njee\njeeze\njeffe\njejune\njemie\njemmie\njena\njenne\njennette\njennie\njenrette\njeppesen\njere\njeremia\njerome\njerrie\njessamine\njesse\njessee\njessie\njette\njettison\njibe\njie\njimmie\njoakima\njoan\njoanie\njoanne\njoanou\njoao\njobe\njobete\njodie\njoe\njoette\njoffe\njohannesen\njohannessen\njoie\njoke\njonassen\njone\njonn\njonson\njonsson\njoo\njoon\njosette\njosie\njoye\njoyoni\njuan\njuana\njude\njudea\njudie\njudishe\njue\njuenemann\njuge\njujube\njuke\njumbo\njuneau\njunette\njunge\njunine\njunkie\njunta\njuppe\njure\njute\nkade\nkaden\nkagan\nkageyama\nkagin\nkaine\nkairamo\nkaisha\nkakuei\nkaman\nkamikaze\nkampe\nkane\nkangaroo\nkanipe\nkankakee\nkanne\nkanode\nkarajan\nkaran\nkaribu\nkarino\nkaron\nkaroun\nkase\nkaseman\nkasese\nkashoggi\nkate\nkaten\nkati\nkatie\nkaunda\nkauppi\nkawamura\nkayapo\nkaye\nkazarian\nkazee\nkazin\nkazoo\nkea\nkeagan\nkean\nkeane\nkeaton\nkee\nkeefe\nkeeffe\nkeegan\nkeehan\nkeen\nkeena\nkeenan\nkeene\nkeeran\nkeese\nkeesee\nkeeton\nkehoe\nkeidanren\nkeiretsu\nkeisei\nkeisuke\nkeizai\nkempe\nkenai\nkenan\nkenmare\nkenmore\nkennemore\nkeno\nkenosha\nkenzie\nkeo\nkeohane\nkerosene\nkeshishian\nketchie\nketone\nketou\nkeune\nkewaunee\nkeye\nkibbe\nkibbee\nkidde\nkiddie\nkienan\nkiene\nkieran\nkikatte\nkime\nkinase\nkineta\nkinion\nkinkade\nkinne\nkinnie\nkinzie\nkisamore\nkise\nkishore\nkissane\nkissee\nkissimmee\nkitchen\nkitchenette\nkitchenware\nkite\nkittiwake\nkobe\nkochan\nkoeki\nkoen\nkoeneman\nkoenen\nkoeppe\nkoeppen\nkoike\nkoke\nkokusai\nkondo\nkonen\nkonishiroku\nkonzen\nkonzi\nkoo\nkooi\nkooiman\nkooken\nkoon\nkoone\nkope\nkopera\nkoppe\nkoppen\nkoranda\nkorea\nkoreagate\nkorean\nkorona\nkosanke\nkote\nkouba\nkourou\nkouyate\nkowabunga\nkuan\nkube\nkubena\nkuennen\nkuiken\nkumbaya\nkume\nkumouri\nkunde\nkunze\nkuroda\nkuse\nkuwaiti\nkyoshi\nkyoto\nmaassen\nmabe\nmabee\nmabie\nmabon\nmachain\nmache\nmachete\nmachination\nmachine\nmachinea\nmachinegun\nmadame\nmadan\nmaddie\nmade\nmadeira\nmaden\nmadere\nmae\nmaeda\nmaekawa\nmaese\nmaffei\nmaffeo\nmagan\nmagarian\nmagazine\nmagee\nmagenta\nmaggie\nmagie\nmagiera\nmagoon\nmaguire\nmahan\nmahe\nmahen\nmaheu\nmahon\nmahone\nmahurin\nmaida\nmaiden\nmaidie\nmaimone\nmain\nmaine\nmaino\nmaintain\nmaio\nmaione\nmaire\nmaisano\nmaisie\nmaison\nmaiti\nmaize\nmaiziere\nmajette\nmajeure\nmajoritarian\nmake\nmamie\nmamone\nmanage\nmanagua\nmanasion\nmanatee\nmandarine\nmandate\nmandie\nmane\nmanette\nmanganese\nmange\nmangiapane\nmangieri\nmangine\nmangione\nmangone\nmangueira\nmania\nmanion\nmanke\nmanmade\nmanne\nmannie\nmannion\nmanoogian\nmanseau\nmansion\nmansueto\nmantei\nmantia\nmantione\nmanumission\nmanure\nmanwarren\nmanzione\nmaori\nmarabou\nmaranon\nmarantette\nmare\nmarean\nmarette\nmarian\nmariana\nmarianne\nmariano\nmarien\nmarienbonn\nmarietta\nmariette\nmarijuana\nmarina\nmarinade\nmarinate\nmarine\nmarineau\nmarion\nmaritime\nmarogen\nmarone\nmaronite\nmaroon\nmarose\nmarotta\nmarotte\nmarriage\nmarron\nmarrone\nmarrou\nmaruyu\nmaryann\nmaryanne\nmason\nmasone\nmasonite\nmassage\nmasse\nmassie\nmassieu\nmatabane\nmatarese\nmate\nmatewan\nmatinee\nmation\nmatisse\nmatte\nmattea\nmattei\nmatterease\nmatteson\nmattie\nmattoon\nmaturation\nmature\nmaude\nmaue\nmaugeri\nmaumee\nmauna\nmaune\nmaupin\nmaura\nmaureen\nmaurie\nmaurin\nmaurine\nmaurita\nmauritania\nmaurizio\nmauro\nmaute\nmayan\nmaye\nmayeda\nmayo\nmayon\nmayonnaise\nmayotte\nmaze\nmazeika\nmazie\nmazone\nmazzeo\nmazzie\nmazzone\nmazzorana\nmba\nmbira\nme\nmea\nmeade\nmeakin\nmean\nmeantime\nmeara\nmease\nmeasure\nmebane\nmechanization\nmechanize\nmeche\nmedea\nmedia\nmedian\nmediate\nmediation\nmedimmune\nmeditate\nmeditation\nmediterranean\nmedusa\nmee\nmeegan\nmeehan\nmeenan\nmeese\nmegahouse\nmegee\nmein\nmeine\nmeineke\nmeinen\nmeinke\nmeise\nmeishan\nmeme\nmemorize\nmena\nmenagerie\nmende\nmendieta\nmendonsa\nmenefee\nmenge\nmenhaden\nmenia\nmenifee\nmenke\nmenne\nmennenga\nmennonite\nmenopause\nmenoyo\nmente\nmention\nmenu\nmenze\nmenzie\nmenzione\nmeo\nmeranda\nmere\nmerendino\nmerengue\nmeridian\nmeridien\nmerino\nmerrie\nmeson\nmesopotamia\nmesopotamian\nmessage\nmessamore\nmessiaen\nmessina\nmessineo\nmetagogue\nmetairie\nmete\nmeteorite\nmette\nmeuse\nmezzanine\nmiami\nmiara\nmichie\nmichigan\nmiedema\nmien\nmieno\nmiera\nmiesse\nmike\nmime\nmimosa\nminasian\nminassian\nminatome\nmindanao\nminden\nmine\nminea\nmineau\nminehan\nmineo\nminette\nminge\nminiature\nminiaturization\nminiaturize\nminimize\nminion\nminke\nminnesota\nminnetonka\nminnie\nminogue\nminorite\nmintage\nminute\nminuteman\nminutemen\nminutiae\nmione\nmirage\nmire\nmiseration\nmishawaka\nmishoe\nmissie\nmission\nmississauga\nmissouri\nmissourian\nmisuse\nmite\nmitigate\nmitigation\nmize\nmizen\nmme\nmoami\nmoan\nmobe\nmode\nmoderate\nmoderation\nmodine\nmodisette\nmoede\nmoen\nmoesha\nmoffa\nmogensen\nmoise\nmoishe\nmoke\nmokoena\nmombasa\nmomma\nmonagene\nmonahan\nmonda\nmondadori\nmonde\nmondeo\nmondo\nmone\nmonetize\nmonette\nmongan\nmonge\nmongeau\nmongeon\nmongoose\nmongosutu\nmonieson\nmonje\nmonkee\nmonn\nmonnin\nmononokai\nmonosaccharide\nmonotone\nmonro\nmonroe\nmonsanto\nmonsen\nmonson\nmonsoon\nmontage\nmontagu\nmontague\nmontana\nmontanan\nmontante\nmontazeri\nmonte\nmonteagudo\nmontedison\nmontee\nmontefiore\nmontego\nmonteiro\nmontejano\nmontemarano\nmontemurro\nmontero\nmontessori\nmontezuma\nmonti\nmontie\nmontien\nmontone\nmontoya\nmonzo\nmonzonite\nmoo\nmoodie\nmoon\nmoone\nmoonie\nmoonshine\nmooradian\nmoore\nmoorehouse\nmoosa\nmoose\nmope\nmorain\nmoraine\nmorante\nmore\nmorea\nmoreau\nmoree\nmoreen\nmorehouse\nmoreira\nmorejon\nmoreman\nmoreton\nmorine\nmorisette\nmorissette\nmoroni\nmorose\nmorrie\nmorrisette\nmorrissette\nmorrone\nmose\nmoseman\nmosie\nmosinee\nmote\nmotion\nmotoren\nmotorize\nmotte\nmoua\nmoue\nmountain\nmountainside\nmouradian\nmouse\nmoussa\nmoussaka\nmousse\nmousseau\nmouton\nmouzon\nmoya\nmoye\nmozee\nmozena\nmuegge\nmuenchen\nmuffin\nmuise\nmujahadeen\nmujahedeen\nmujahideen\nmumme\nmunchausen\nmundane\nmundie\nmungia\nmunition\nmunroe\nmuntean\nmuoio\nmurai\nmuranaga\nmurano\nmurase\nmurayama\nmurine\nmurree\nmurren\nmurrie\nmurrieta\nmurrin\nmusante\nmuse\nmusee\nmutate\nmutation\nmute\nmutton\nmyopia\nmyosin\nnaan\nnadeau\nnadein\nnaderite\nnadia\nnadine\nnagin\nnaidoo\nnaiman\nnaira\nnajarian\nnakasone\nname\nnamesake\nnandaime\nnanette\nnapea\nnaramore\nnarayanan\nnarita\nnarramore\nnarrate\nnarration\nnase\nnassau\nnatan\nnate\nnation\nnattie\nnature\nnau\nnausea\nnauseate\nnazarian\nnba\nndau\nnease\nnedeau\nnee\nneeman\nneenan\nneese\nneeson\nnegate\nnegation\nnegotiate\nnegotiation\nneiman\nnein\nneira\nneisen\nnekoosa\nnematode\nnemean\nneon\nneonazi\nnepa\nnerine\nnerone\nnessen\nnessie\nnettie\nneu\nneue\nneuman\nneumann\nneupogen\nneuro\nneuron\nngema\nngo\nngueppe\nniagara\nnibbe\nniche\nnie\nnieman\nniemann\nniemi\nniese\nniesen\nnifedipine\nnigeria\nnigerian\nnihon\nnike\nnikou\nnine\nnineteen\nninette\nninneman\nnintendo\nniobite\nnipon\nnippondenso\nnite\nno\nnoaa\nnoami\nnobbe\nnode\nnodine\nnoe\nnoise\nnome\nnominate\nnomination\nnominee\nnondefense\nnone\nnonhuman\nnonie\nnonroman\nnonsense\nnonunion\nnoon\nnoonan\nnoone\nnoontime\nnoose\nnope\nnoreen\nnorrie\nnose\nnotation\nnote\nnoteware\nnotion\nnottage\nnotte\nnoun\nnpu\nnude\nnuke\nnumerate\nnumia\nnun\nnunsense\nnurre\nnute\nnutone\noakite\noana\nobanion\nobenchain\nobenshain\nobese\nobie\noboe\nodaiko\nodden\node\nodea\nodette\nodiaun\nodonohue\noeien\noffense\noh\nohanesian\nohanian\nohare\nohio\nohioan\nohmae\noie\noien\nokane\nokasan\nokeechobee\nokeefe\nokeeffe\noken\nokeson\nokie\nomeara\nomission\nonate\none\noneida\nonetime\nonion\nonken\nonnen\nonni\nonno\nonomatopeia\nonondaga\nonshore\nonsite\nontario\nonto\nooh\noona\noooh\nooten\nooze\nopen\nopenai\nopera\noperan\noperandi\noperate\noperation\nopere\noperetta\nopiate\nopie\nopine\nopinion\nopinionate\noppose\nopposite\nopposition\norange\norangutan\norasure\noration\nore\norea\norientation\norigin\noriginate\norigination\norinda\nosage\nosaka\nosake\nose\noseguera\noshea\nosika\nossa\nossetia\nossetian\notaiba\notiose\nottawa\notte\notten\nottesen\notteson\notto\nottoman\nottosen\nottoson\nou\nouaga\nouagadougou\noui\nouimette\nouseba\noutage\nouten\noutokumpu\noutta\nouttake\noutten\noye\noyen\nozanne\nozone\nozzie\npaape\npaden\npae\npaean\npagan\npage\npagette\npagination\npaige\npain\npaino\npaiute\npake\npamperin\npanache\npanamanian\npane\npaniagua\npanmure\npannone\npanozzo\npantomime\npao\npaone\npaparazzi\npapaya\npapazian\npape\npapineau\npappadio\nparachute\nparade\nparadee\nparadise\nparaffin\nparagon\nparaguayan\nparamore\nparanoia\nparasite\nparatore\nparazoa\npare\nparentage\nparente\nparenteau\npareti\nparetti\npariagua\nparise\npariseau\nparisian\nparisienne\nparizeau\nparramore\npasion\npassafiume\npassage\npassante\npasse\npassion\npassionate\npatane\npatasse\npate\npatenaude\npatese\npatio\npattee\npatteson\npattie\npause\npayan\npaye\npayee\npayette\npea\npeaden\npeake\npease\npebereau\npeddie\npee\npeedin\npeerage\npeete\npeggie\npeguero\npeine\npekin\npenguin\npenikese\npennie\npennsauken\npenrose\npense\npension\npentamidine\npentane\npeon\npeoria\npepitone\npepperoni\npera\nperagine\nperaino\nperaza\nperazzo\npere\nperea\npereda\npereira\nperera\nperetti\nperigo\nperiman\nperin\nperine\nperini\nperino\nperon\nperona\nperone\nperotti\nperra\nperreira\nperren\nperretta\nperretti\nperri\nperrigo\nperrine\nperrino\nperro\nperrodin\nperrone\nperrotta\nperrotti\nperrotto\nperu\nperugia\nperugini\nperuse\nperusse\nperuzzi\npetain\npete\npetie\npetite\npetition\npeto\npettee\npettie\npettine\npettitte\npeyote\npi\npiche\npichette\npie\npiechota\npienta\npierette\npieri\npierie\npierini\npiero\npieroni\npierotti\npierre\npierro\npierron\npiette\npigeon\npiggee\npigue\npike\npine\npineau\npineiro\npineo\npinette\npingitore\npinheiro\npinion\npinkie\npinneo\npion\npipe\npipette\npipitone\npiraino\npirate\npirie\npirone\npirouette\npirozzi\npirrone\npizza\npizzeria\npoage\npoche\npoe\npoggi\npogue\npoinsettia\npointe\npointenoire\npoise\npoison\npoke\npombo\npomerania\npomeranian\npomodoro\npompa\npompano\npompeo\npompidou\npompon\nponchan\nponderosa\npondimin\nponte\nponti\nponto\nponton\npontoon\nponzetti\nponzi\nponzio\nponzo\npoo\npooh\npookie\npoon\npoore\npope\npopeye\npoppa\npoppe\npoppea\npoppen\npore\npose\nposition\nposse\npossession\npotage\npotato\npotatoe\npote\npoteete\npotentate\npotion\npottage\npou\npoundage\npoussin\npousson\npozzi\npuche\npuente\npuipoe\npuke\npuma\npun\npure\npuree\npuritan\npute\nraabe\nrabbi\nrabe\nrabideau\nrabine\nradde\nraden\nradiate\nradiation\nradio\nradioman\nradon\nrae\nrafe\nrafuse\nragain\nragan\nrage\nragone\nragonese\nrague\nrahe\nraia\nraiche\nraiko\nraimo\nraimondi\nraimondo\nrain\nraina\nraine\nraineri\nrainie\nrainman\nrainone\nraise\nraisin\nraison\nraissa\nrake\nramage\nrambeau\nramen\nramo\nramonda\nramone\nrampage\nrandomize\nranee\nrange\nrangoon\nranke\nrankine\nransome\nransone\nrao\nrape\nrappe\nrare\nraritan\nrase\nrasorite\nrate\nratieni\nratio\nration\nratte\nratterree\nraun\nraya\nraye\nrayon\nraze\nre\nrea\nreade\nreagan\nreaganite\nreagen\nrearrange\nrease\nreason\nreassume\nreassure\nreatta\nreaume\nreawaken\nreba\nrebate\nrebbe\nrebeka\nrebekka\nrebo\nrebuke\nredefine\nredefinition\nredeposition\nredeye\nrediffusion\nredo\nredondo\nredone\nree\nreeche\nreen\nreese\nreferee\nreferenda\nrefine\nrefuge\nrefugee\nrefuse\nrefutation\nrefute\nregain\nregan\nregenerate\nregeneration\nregeneron\nreggae\nreggaeton\nreggie\nregie\nregime\nregimen\nregimentation\nregina\nregion\nreha\nrehire\nreiche\nreiman\nreimann\nreimpose\nreimposition\nreine\nreineke\nreinke\nreinsure\nreise\nreisen\nreissue\nreitan\nreiten\nreitera\nreiterate\nreiteration\nrejoin\nremade\nremain\nremake\nremarriage\nremediate\nremediation\nremigio\nremission\nremme\nremote\nrempe\nremunerate\nremuneration\nrename\nrende\nrendition\nreneau\nrenee\nrenegade\nrenege\nrenegotiate\nrenegotiation\nrenehan\nrenin\nrenne\nrennie\nrenominate\nrenomination\nreo\nreopen\nreorientate\nreparation\nrepetition\nrepo\nreponse\nrepose\nreposition\nrepossession\nrepudiate\nrepudiation\nreputation\nrepute\nreroute\nrerun\nresende\nreshape\nreside\nresidue\nresin\nreso\nresonate\nresseguie\nresume\nretain\nretake\nretaken\nretention\nretina\nretinue\nretire\nretiree\nreuben\nreunion\nreunite\nreuse\nribaudo\nribbon\nribeiro\nriche\nrichesin\nricheson\nrichie\nride\nrideau\nriden\nriebe\nrieben\nriede\nriege\nrieke\nrieken\nrieman\nriemann\nriendeau\nriepe\nriese\nriesen\nrife\nriffe\nriha\nrike\nrime\nrinaudo\nrine\nringe\nringeisen\nringuette\nrinke\nrinse\nripe\nripen\nrippe\nrippee\nrippeon\nrippetoe\nrise\nrisen\nrisin\nrisse\nritchie\nrite\nrittenhouse\nriunite\nroache\nroadie\nroan\nroane\nroanna\nroanoke\nrobaina\nrobbe\nrobbie\nrobbin\nrobe\nrobeson\nrobideau\nrobie\nrobinette\nrobinson\nrobison\nroche\nrochette\nrochon\nrodden\nroddie\nrode\nrodeo\nrodime\nrodine\nroe\nroehi\nroese\nroffe\nrogaine\nrogge\nroggio\nrogue\nrohe\nromain\nromaine\nromanian\nromanone\nrome\nromine\nronda\nrondeau\nrondon\nrondonia\nrone\nronko\nronna\nronne\nronnie\nronson\nroode\nrooke\nrookie\nroome\nroommate\nroone\nroope\nroosa\nroose\nrope\nrorie\nrosanne\nrose\nroseanne\nroseate\nroseboro\nroseman\nrosemarie\nrosenau\nrosene\nrosenshine\nrosete\nrosette\nrosie\nrosin\nrosine\nrosse\nrossie\nrossin\nrosson\nrotate\nrotation\nrote\nrotea\nrotisserie\nrotunda\nrouge\nrougeau\nroukema\nroupe\nrouse\nrousse\nrousseau\nroussin\nroute\nroutine\nrouton\nrowaine\nroye\nrozema\nrozen\nrozzi\nruane\nrubberize\nrube\nrubie\nrude\nrudeen\nrudie\nrue\nrufe\nruge\nruggieri\nruggiero\nruhe\nruin\nrumage\nrumania\nrumanian\nruminate\nrumination\nrummage\nrumore\nrun\nrunde\nrune\nrunge\nrunion\nrunnion\nrunte\nrupe\nrupee\nruppe\nruritania\nruse\nrusse\nrussia\nrussian\nrussomanno\nrutabaga\nryan\nryanodine\nryon\nsaari\nsaarinen\nsaatchi\nsaban\nsabatine\nsabaudia\nsabena\nsabin\nsabine\nsabotage\nsabourin\nsaccharin\nsaccharine\nsadao\nsadie\nsado\nsaechao\nsaehan\nsafe\nsafehouse\nsafian\nsafire\nsagan\nsage\nsaggese\nsago\nsaguaro\nsahagian\nsahara\nsaia\nsaidan\nsaigon\nsaiki\nsain\nsainato\nsaindon\nsaine\nsaipan\nsaison\nsaito\nsaitta\nsakigake\nsamaniego\nsamaria\nsamaritan\nsame\nsammie\nsampere\nsandage\nsande\nsandeen\nsandie\nsandose\nsane\nsanguine\nsanguinetti\nsanitation\nsanitize\nsankei\nsanko\nsansone\nsantayana\nsanterre\nsantia\nsantone\nsantore\nsanyo\nsanzone\nsao\nsaone\nsaouma\nsapien\nsapienza\nsapone\nsarabia\nsarafian\nsarage\nsarandon\nsarasin\nsarasota\nsaratoga\nsarazen\nsare\nsarene\nsarette\nsarine\nsarokin\nsasseen\nsassone\nsassoon\nsassou\nsassounguesso\nsate\nsatin\nsatire\nsatirize\nsaturate\nsaturation\nsaudiization\nsauna\nsauro\nsausage\nsause\nsaute\nsawaya\nsaye\nsea\nseabee\nseaga\nseagate\nseago\nseaman\nseamen\nseamon\nsean\nsease\nseashore\nseaside\nseason\nseato\nseaton\nsedate\nsedation\nsedimentation\nsedition\nsedore\nsee\nseehusen\nseema\nseeman\nseemann\nseen\nseepage\nseese\nseetin\nseeton\nsege\nsego\nsegue\nseguin\nseide\nseiden\nseife\nseige\nsein\nseine\nseiyu\nseize\nseizure\nsema\nseman\nsemen\nsemien\nseminarian\nseminario\nsemite\nsenate\nsenatore\nsenese\nsenne\nsenora\nsensation\nsense\nsensitize\nseparate\nseparation\nsepe\nsepia\nserafina\nserafine\nserafini\nserafino\nseratonin\nsere\nserenade\nserene\nserino\nserio\nserono\nserota\nserotonin\nserrano\nserranto\nserrao\nserrate\nserrato\nserratore\nsesame\nsese\nsession\nseton\nsette\nsewage\nshade\nshadoan\nshaheen\nshaiken\nshain\nshaine\nshake\nshaken\nshaman\nshame\nshampine\nshampoo\nshane\nshao\nshape\nshapero\nsharaa\nshare\nshareware\nshashoua\nshaun\nshauna\nshe\nshea\nsheahan\nshean\nshearin\nshearon\nshearouse\nsheba\nsheehan\nsheen\nsheena\nsheeran\nsheerin\nshehane\nshein\nshema\nshemona\nshena\nsheneman\nshere\nsheree\nsherrie\nshigekuni\nshiite\nshimone\nshinbein\nshinbone\nshine\nshipe\nshippee\nshire\nshirone\nshobe\nshoe\nshoemake\nshoemate\nshoen\nshoeshine\nshon\nshone\nshonka\nshoo\nshooshan\nshope\nshoppe\nshore\nshoshone\nshoun\nshoupe\nshouse\nshue\nshumake\nshumate\nshun\nshupe\nshure\nshute\nsiamese\nsibbie\nsiberia\nsiberian\nsichuan\nside\nsideman\nsidon\nsie\nsiebe\nsieben\nsiegan\nsiege\nsieja\nsiemon\nsiese\nsikkema\nsimenson\nsimeon\nsimeone\nsimien\nsimion\nsimione\nsimone\nsimoneau\nsimonette\nsimonsson\nsimonton\nsinai\nsingapore\nsingaporean\nsinge\nsinise\nsino\nsipe\nsire\nsiren\nsirohi\nsirrine\nsisemore\nsissie\nsite\nsituate\nsituation\nsize\nsizemore\nso\nsodomize\nsoerensen\nsofie\nsohio\nsoiree\nsome\nsomeone\nsometime\nsomma\nsomme\nsonia\nsonn\nsonne\nsonnen\nsonrise\nsoo\nsoohoo\nsoon\nsope\nsore\nsorensen\nsorento\nsosebee\nsousa\nsouto\nsouza\nsoya\nsuasion\nsuazo\nsudan\nsudanese\nsudden\nsue\nsuede\nsuen\nsuffuse\nsuire\nsuisse\nsuite\nsumeria\nsummarize\nsummation\nsummon\nsun\nsundae\nsunde\nsundeen\nsunfire\nsunken\nsunobe\nsunrise\nsunshine\nsuntan\nsupabase\nsuperimpose\nsupine\nsuppose\nsupposition\nsure\nsurette\nsuriname\nsurrette\nsurrogate\nsurrogation\nsusanne\nsusette\nsusie\nsuture\nsuzanne\nsuzette\nsuzie\ntaaffe\ntabone\ntaboo\ntaddei\ntaddeo\ntaegu\ntaewoo\ntaffe\ntafoya\ntagge\ntague\ntahoe\ntaibi\ntaiko\ntaite\ntaiwanese\ntake\ntaken\ntakeshima\ntaketomi\ntambourine\ntame\ntammie\ntandoori\ntange\ntangeman\ntangerine\ntania\ntanke\ntanzanian\ntape\ntapeie\ntapie\ntappe\ntassone\ntattoo\ntaube\ntauke\ntaunton\ntea\nteague\nteahan\nteammate\nteare\ntease\nteason\nteate\ntebbe\ntebeau\ntechie\nteddie\ntee\nteehan\nteen\nteena\nteenage\nteenie\ntegge\nteheran\nteherani\nteige\nteigen\ntejera\ntejon\ntemme\ntempe\ntempera\ntemperate\ntemperature\ntempore\ntemporize\ntennessean\ntennessee\ntenore\ntense\ntension\ntenure\nteodoro\ntepe\nterada\nterentia\nteresa\nterese\nteresi\nteresita\nteressa\ntereza\nterra\nterrain\nterrana\nterrano\nterrasi\nterrebonne\nterrie\nterrito\nterrorize\ntese\ntesoriero\ntessie\ntessitore\ntete\nteton\ntian\ntiananmen\ntiara\ntibbie\ntiberia\ntiberio\ntiberon\ntide\ntie\ntiede\ntiedeman\ntiedemann\ntiein\ntieken\ntieman\ntiemann\ntien\ntienanmen\ntieu\ntigue\ntijuana\ntike\ntiman\ntime\ntimeshare\ntimezone\ntimme\ntimmie\ntimon\ntimorese\ntimpe\ntimpone\ntin\ntine\ntinge\ntippie\ntirade\ntirane\ntire\ntiresome\ntirone\ntissue\ntitan\ntitanate\ntitania\ntitian\ntitone\nto\ntobago\ntobe\ntobiason\ntobie\ntodo\ntoe\ntoffee\ntoken\ntokkin\ntokuo\ntokyo\ntomasine\ntomatino\ntomato\ntomatoe\ntome\ntomei\ntomeo\ntommie\ntompane\ntonawanda\ntonda\ntone\ntonegawa\ntonge\ntongue\ntonie\ntonite\ntonka\ntonkin\ntonn\ntonnage\ntonne\ntonnesen\ntonti\ntonto\ntonya\ntoo\ntoobin\ntooke\ntooman\ntoon\ntoone\ntoote\ntope\ntopeka\ntopekan\ntopete\ntoppin\ntorain\ntore\ntorie\ntoronto\ntorosian\ntorre\ntorrejon\ntorreon\ntote\ntotten\ntotton\ntouche\ntouchette\ntoupee\ntoupin\ntourangeau\ntourette\ntouro\ntoussie\ntoya\ntoye\ntoyoo\ntozzi\ntsuneo\ntuba\ntube\ntude\ntue\ntuite\ntuition\ntuna\ntunde\ntune\ntungate\ntunisia\ntuomi\nture\nturenne\nturrentine\ntyo\nubuntu\nude\nuemura\nufo\nui\nukase\numpire\nun\nunaware\nunbeaten\nunbutton\nunderage\nunderinsure\nunderrate\nunderuse\nundine\nundo\nundone\nundue\nunease\nuneo\nunforeseen\nunhinge\nunimate\nunimation\nunimedia\nunion\nunionization\nunionize\nunison\nunitarian\nunite\nunmade\nunmanage\nunrein\nunrue\nunsafe\nunseen\nunshaken\nunsure\nuntie\nunto\nupon\nuranga\nure\nurea\nuremia\nuren\nurena\nuri\nurian\nuribe\nurie\nurinate\nurine\nurokinase\nurrea\nurrutia\nuruguayan\nusafe\nusage\nuse\nuterine\nutero\nutopia\nutopian\nuyeda\nuyeno\nwaage\nwaara\nwaddie\nwade\nwage\nwageman\nwahine\nwahoo\nwaide\nwain\nwainio\nwainman\nwaite\nwake\nwakeman\nwaken\nwandie\nwane\nwangerin\nwanke\nwanna\nwannabe\nwannabee\nwantage\nwanton\nware\nwarehime\nwarehouse\nwaren\nwarren\nwaseda\nwashoe\nwasson\nwattage\nwattie\nwatton\nwaugaman\nwaukegan\nwaukesha\nwausau\nwaye\nwobbe\nwobegon\nwodehouse\nwoe\nwoebegone\nwoke\nwoken\nwoman\nwomanize\nwomen\nwon\nwonda\nwoo\nwooden\nwoodie\nwoodin\nwoogie\nwootan\nwooten\nwooton\nwootten\nwootton\nwore\nworrisome\nwotton\nyabbadabbadoo\nyaden\nyaffe\nyahoo\nyake\nyamanouchi\nyanke\nyankee\nyannone\nyao\nyaohan\nyaron\nyau\nyaun\nyaupon\nyazoo\nyazzie\nyea\nyeadon\nyeaman\nyearago\nyeaton\nyee\nyemen\nyene\nyeo\nyeoman\nyerena\nyerian\nyo\nyobbo\nyoe\nyoffie\nyoke\nyomiuri\nyon\nyoneyama\nyongue\nyonke\nyoo\nyoon\nyore\nyorio\nyou\nyouman\nyoun\nyounan\nyounge\nyounkin\nyouree\nyouri\nyouse\nyoutube\nyuppie\nzaibatsu\nzain\nzaino\nzaire\nzairean\nzairian\nzakarian\nzaman\nzamboanga\nzane\nzanoyan\nzapien\nzappone\nzarate\nzarre\nzaun\nzazueta\nzea\nzee\nzeeman\nzeese\nzeien\nzeke\nzeman\nzemin\nzena\nzenaida\nzenon\nzeringue\nzero\nziahe\nzieba\nziegenbein\nzieman\nziemann\nziemba\nziemian\nzifferero\nzike\nzine\nzinke\nzisa\nzoe\nzoete\nzombie\nzone\nzoo\nzooropa\nzorine\nzoucha\nzube\nzucchini\nzue\nzuege\nzurita";

// src/runtime/latin-reading.ts
var excludeSet = null;
function romajiExcluded(word) {
  excludeSet ??= new Set(ROMAJI_EXCLUDE.split("\n"));
  return excludeSet.has(word.toLowerCase());
}
var VOWEL = { a: "\u3042", i: "\u3044", u: "\u3046", e: "\u3048", o: "\u304A" };
var SYLLABLE = (() => {
  const t = {};
  const row = (c, kana) => {
    [..."aiueo"].forEach((v, i) => {
      const k = kana[i];
      if (k && k !== "\u30FB") t[c + v] = k;
    });
  };
  row("k", "\u304B\u304D\u304F\u3051\u3053");
  row("g", "\u304C\u304E\u3050\u3052\u3054");
  row("s", "\u3055\u3057\u3059\u305B\u305D");
  row("z", "\u3056\u3058\u305A\u305C\u305E");
  row("t", "\u305F\u3061\u3064\u3066\u3068");
  row("d", "\u3060\u3062\u3065\u3067\u3069");
  row("n", "\u306A\u306B\u306C\u306D\u306E");
  row("h", "\u306F\u3072\u3075\u3078\u307B");
  row("b", "\u3070\u3073\u3076\u3079\u307C");
  row("p", "\u3071\u3074\u3077\u307A\u307D");
  row("m", "\u307E\u307F\u3080\u3081\u3082");
  row("r", "\u3089\u308A\u308B\u308C\u308D");
  row("y", "\u3084\u30FB\u3086\u30FB\u3088");
  row("w", "\u308F\u30FB\u30FB\u30FB\u3092");
  const yoon = (c, i) => {
    t[c + "ya"] = i + "\u3083";
    t[c + "yu"] = i + "\u3085";
    t[c + "yo"] = i + "\u3087";
  };
  yoon("k", "\u304D");
  yoon("g", "\u304E");
  yoon("s", "\u3057");
  yoon("z", "\u3058");
  yoon("t", "\u3061");
  yoon("d", "\u3062");
  yoon("n", "\u306B");
  yoon("h", "\u3072");
  yoon("b", "\u3073");
  yoon("p", "\u3074");
  yoon("m", "\u307F");
  yoon("r", "\u308A");
  yoon("j", "\u3058");
  Object.assign(t, {
    shi: "\u3057",
    sha: "\u3057\u3083",
    shu: "\u3057\u3085",
    she: "\u3057\u3047",
    sho: "\u3057\u3087",
    chi: "\u3061",
    cha: "\u3061\u3083",
    chu: "\u3061\u3085",
    che: "\u3061\u3047",
    cho: "\u3061\u3087",
    tsu: "\u3064",
    fu: "\u3075",
    fa: "\u3075\u3041",
    fi: "\u3075\u3043",
    fe: "\u3075\u3047",
    fo: "\u3075\u3049",
    ji: "\u3058",
    ja: "\u3058\u3083",
    ju: "\u3058\u3085",
    je: "\u3058\u3047",
    jo: "\u3058\u3087",
    ye: "\u3044\u3047"
  });
  return t;
})();
var SPELLINGS = Object.keys(SYLLABLE).sort((a, b) => b.length - a.length);
var CONSONANT = /^[bcdfghjkmnprstwyz]$/;
function romajiToHiragana(word) {
  const w = word.toLowerCase();
  if (w.length < 2 || !/^[a-z']+$/.test(w)) return void 0;
  let out = "";
  let i = 0;
  while (i < w.length) {
    const c = w[i];
    const next = w[i + 1] ?? "";
    if (c === "'") {
      i++;
      continue;
    }
    if (VOWEL[c]) {
      if (c === "o" && next === "h" && !VOWEL[w[i + 2] ?? ""] && w[i + 2] !== "y") {
        out += "\u304A\u304A";
        i += 2;
        continue;
      }
      out += VOWEL[c];
      i++;
      continue;
    }
    if (c === "n" && (next === "" || next === "'" || CONSONANT.test(next) && next !== "y")) {
      out += "\u3093";
      i += next === "n" && !VOWEL[w[i + 2] ?? ""] && w[i + 2] !== "y" ? 2 : 1;
      continue;
    }
    if (c === "m" && (next === "b" || next === "p" || next === "m")) {
      out += "\u3093";
      i++;
      continue;
    }
    if (c === "t" && next === "c" && w[i + 2] === "h") {
      out += "\u3063";
      i++;
      continue;
    }
    if (c === next && CONSONANT.test(c) && c !== "n") {
      out += "\u3063";
      i++;
      continue;
    }
    const s = SPELLINGS.find((x) => w.startsWith(x, i));
    if (!s) return void 0;
    out += SYLLABLE[s];
    i += s.length;
  }
  return out;
}
var LETTER_NAME = {
  a: "\u30A8\u30FC",
  b: "\u30D3\u30FC",
  c: "\u30B7\u30FC",
  d: "\u30C7\u30A3\u30FC",
  e: "\u30A4\u30FC",
  f: "\u30A8\u30D5",
  g: "\u30B8\u30FC",
  h: "\u30A8\u30A4\u30C1",
  i: "\u30A2\u30A4",
  j: "\u30B8\u30A7\u30FC",
  k: "\u30B1\u30FC",
  l: "\u30A8\u30EB",
  m: "\u30A8\u30E0",
  n: "\u30A8\u30CC",
  o: "\u30AA\u30FC",
  p: "\u30D4\u30FC",
  q: "\u30AD\u30E5\u30FC",
  r: "\u30A2\u30FC\u30EB",
  s: "\u30A8\u30B9",
  t: "\u30C6\u30A3\u30FC",
  u: "\u30E6\u30FC",
  v: "\u30D6\u30A4",
  w: "\u30C0\u30D6\u30EA\u30E5\u30FC",
  x: "\u30A8\u30C3\u30AF\u30B9",
  y: "\u30EF\u30A4",
  z: "\u30BC\u30C3\u30C8"
};
function spellLetters(run) {
  return [...run.toLowerCase()].map((c) => LETTER_NAME[c] ?? "").join("");
}
function readLatinRun(run) {
  if (!/[a-z]/.test(run) && run.replace(/[-']/g, "").length <= 3) return { text: spellLetters(run), kind: "acronym" };
  const plain = !/[A-Z]/.test(run.slice(1)) || !/[a-z]/.test(run);
  if (plain && !run.includes("-") && !romajiExcluded(run)) {
    const r = romajiToHiragana(run);
    if (r) return { text: r, kind: "romaji" };
  }
  return { text: run.toLowerCase(), kind: "english" };
}
var RUN = /[A-Za-z]+(?:[-'][A-Za-z]+)*/g;
var LETTER = /[A-Za-z]/;
var ADDRESS = /[.@/:_\\#=&%+~]/;
var NAME_CHAR = /[A-Za-z0-9]/;
function readLatin(text) {
  if (!LETTER.test(text)) return text;
  return text.replace(RUN, (run, at) => {
    const b1 = text[at - 1] ?? "", b2 = text[at - 2] ?? "";
    const a1 = text[at + run.length] ?? "", a2 = text[at + run.length + 1] ?? "";
    if (ADDRESS.test(b1) && NAME_CHAR.test(b2) || ADDRESS.test(a1) && NAME_CHAR.test(a2)) return run;
    if (b1 === "/" || a1 === "/" || b1 === "@" || a1 === "@" || a1 === ":" && a2 === "/") return run;
    return readLatinRun(run).text;
  });
}
function foldLongVowels(text) {
  return text.replace(/[āâáàīîíìūûúùēêéèōôóòĀÂÁÀĪÎÍÌŪÛÚÙĒÊÉÈŌÔÓÒ]/g, (ch, at) => {
    const [base = "", mark = ""] = ch.normalize("NFD");
    const lower = base.toLowerCase();
    if (!"\u0304\u0302".includes(mark) || mark === "") return base;
    const long = lower === "o" ? "u" : lower;
    const word = /[\p{L}]+/u.exec(text.slice(Math.max(0, text.slice(0, at).search(/\p{L}*$/u))))?.[0] ?? ch;
    return base + (base !== lower && word === word.toUpperCase() && word.length > 1 ? long.toUpperCase() : long);
  });
}

// src/runtime/ja-text-normalize.ts
var DIGIT_NAMES = ["\u96F6", "\u4E00", "\u4E8C", "\u4E09", "\u56DB", "\u4E94", "\u516D", "\u4E03", "\u516B", "\u4E5D"];
var GROUP_UNITS = ["", "\u4E07", "\u5104", "\u5146", "\u4EAC", "\u5793", "\u79ED", "\u7A63", "\u6E9D", "\u6F97", "\u6B63", "\u8F09", "\u6975"];
var PLACE_UNITS = ["\u5343", "\u767E", "\u5341", ""];
var CURRENCY_UNIT = { "$": "\u30C9\u30EB", "\xA3": "\u30DD\u30F3\u30C9", "\xA5": "\u5186", "\u20AC": "\u30E6\u30FC\u30ED" };
var TO_APOSTROPHE = /* @__PURE__ */ new Set([...`'"()[]`, "\u2018", "\u2019", "\u201C", "\u201D", "\u300C", "\u300D", "\u300A", "\u300B", "\u3010", "\u3011"]);
var TO_COMMA = /* @__PURE__ */ new Set(["\u3001", "\u30FB", "\xB7"]);
var TO_HYPHEN = /* @__PURE__ */ new Set([
  "\u2010",
  "\u2012",
  "\u2013",
  "\u2014",
  "\u2015",
  "\u2043",
  "\u2212",
  "\u2500",
  "\u2501",
  "\u02D7",
  "\u23AF",
  "\u23E4",
  "\u2E3A",
  "\u2E3B"
]);
var TO_LONG_MARK = /* @__PURE__ */ new Set(["~", "\u301C"]);
function isAllowed(cp) {
  if (cp >= 65 && cp <= 90 || cp >= 97 && cp <= 122) return true;
  if (cp === 33 || cp === 63 || cp === 39 || cp === 44 || cp === 45 || cp === 46) return true;
  if (cp >= 880 && cp <= 1023 || cp >= 7936 && cp <= 8191) return true;
  if (cp >= 12352 && cp <= 12440 || cp === 12445 || cp === 12446) return true;
  if (cp === 12293) return true;
  if (cp >= 12448 && cp <= 12538 || cp >= 12540 && cp <= 12542) return true;
  return cp >= 13312 && cp <= 19903 || cp >= 19968 && cp <= 40959;
}
function readGroup(group) {
  const padded = group.padStart(4, "0");
  let out = "";
  for (let p = 0; p < 4; p++) {
    const d = padded.charCodeAt(p) - 48;
    if (d === 0) continue;
    const unit = PLACE_UNITS[p] ?? "";
    out += (d === 1 && unit !== "" ? "" : DIGIT_NAMES[d]) + unit;
  }
  return out;
}
function readInteger(digits) {
  const s = digits.replace(/^0+/, "");
  if (s === "") return DIGIT_NAMES[0];
  const groupCount = Math.ceil(s.length / 4);
  if (groupCount > GROUP_UNITS.length) return null;
  const head = s.length - (groupCount - 1) * 4;
  let out = "";
  for (let g = 0; g < groupCount; g++) {
    const part = g === 0 ? s.slice(0, head) : s.slice(head + (g - 1) * 4, head + g * 4);
    if (/^0+$/.test(part)) continue;
    const unit = GROUP_UNITS[groupCount - 1 - g] ?? "";
    out += (part.replace(/^0+/, "") === "1" && unit !== "" ? "\u4E00" : readGroup(part)) + unit;
  }
  return out;
}
var NUMERAL = /^([0-9]+)(?:\.([0-9]+))?$/;
function numberToKanji(s) {
  const m = NUMERAL.exec(s);
  if (!m) throw new Error(`not a numeral: ${s}`);
  const whole = readInteger(m[1] ?? "");
  const frac = (m[2] ?? "").replace(/0+$/, "");
  if (whole === null) return m[2] === void 0 ? "" : ".";
  if (frac === "") return whole;
  let out = whole + "\u70B9";
  for (const ch of frac) out += DIGIT_NAMES[ch.charCodeAt(0) - 48];
  return out;
}
var DIGIT_KANA = ["\u30BC\u30ED", "\u30A4\u30C1", "\u30CB\u30FC", "\u30B5\u30F3", "\u30E8\u30F3", "\u30B4\u30FC", "\u30ED\u30AF", "\u30CA\u30CA", "\u30CF\u30C1", "\u30AD\u30E5\u30FC"];
var NUM_HYPHEN = "[-\u2010\u2011\u2012\u2013\u2014\u2212\u30FC]";
var HYPHEN_GROUPS = new RegExp(`(?<![0-9A-Za-z.\\-])[0-9]+(?:${NUM_HYPHEN}[0-9]+)+(?![0-9A-Za-z]|\\.[0-9])`, "g");
var KANJI = /[\u3400-\u4dbf\u4e00-\u9fff]/;
var POSTAL_MARK = new RegExp(`\u3012\\s*([0-9]{3})(?:${NUM_HYPHEN})?([0-9]{4})(?![0-9])`, "g");
var digitsToKana = (groups) => groups.map((g) => [...g].map((d) => DIGIT_KANA[d.charCodeAt(0) - 48]).join("")).join("\u3001");
function isHyphenDate(groups) {
  const [y, m, d] = groups;
  if (groups.length < 2 || groups.length > 3 || y?.length !== 4 || !m || m.length > 2) return false;
  const mm = Number(m);
  if (mm < 1 || mm > 12) return false;
  if (d === void 0) return true;
  const dd = Number(d);
  return d.length <= 2 && dd >= 1 && dd <= 31;
}
function readsDigitByDigit(groups) {
  if (isHyphenDate(groups)) return false;
  const total = groups.reduce((n, g) => n + g.length, 0);
  if (groups[0].startsWith("0") && total >= 6) return true;
  if (groups.length === 2 && groups[0].length === 3 && groups[1].length === 4) return true;
  return total >= 10;
}
function readDigitNumbers(s) {
  s = s.replace(POSTAL_MARK, (_m, a, b) => digitsToKana([a, b]));
  return s.replace(HYPHEN_GROUPS, (run, at, all) => {
    const groups = run.split(new RegExp(NUM_HYPHEN));
    if (!run.startsWith("0") && KANJI.test(all[at + run.length] ?? "")) return run;
    return readsDigitByDigit(groups) ? digitsToKana(groups) : run;
  });
}
var AMOUNT_UNIT = "\u5146\u5104\u4E07\u5343\u767E";
var CURRENCY_WORD = "(?:\u5186|\u30C9\u30EB|\u30E6\u30FC\u30ED|\u30A6\u30A9\u30F3|\u5143|\u30DD\u30F3\u30C9|\u30BB\u30F3\u30C8|\u30EB\u30D4\u30FC|\u30D0\u30FC\u30C4|\u30DA\u30BD|\u30D5\u30E9\u30F3)";
var AMOUNT = new RegExp(`(?<![0-9A-Za-z.]|[0-9A-Za-z]-)(-?)([0-9]+(?:[${AMOUNT_UNIT}][0-9]+)*[${AMOUNT_UNIT}]?)(?![0-9]|\\.[0-9])(?=(${CURRENCY_WORD})?)`, "g");
function readAmounts(s) {
  return s.replace(AMOUNT, (whole, minus, chain, currency, at, all) => {
    if (currency === void 0 && !/[兆億万]/.test(chain)) return whole;
    if (minus && /[0-9A-Za-z]/.test(all[at - 1] ?? "")) return whole;
    if (/^0+$/.test(chain)) return whole;
    if (!LONG_RUN.test(chain)) return whole;
    const kanji = chain.replace(/[0-9]+/g, (d) => numberToKanji(d));
    return (minus ? "\u30DE\u30A4\u30CA\u30B9" : "") + kanji;
  });
}
var LONG_RUN = /[0-9]{5}/;
var KANA_DIGIT = ["", "\u30A4\u30C1", "\u30CB", "\u30B5\u30F3", "\u30E8\u30F3", "\u30B4", "\u30ED\u30AF", "\u30CA\u30CA", "\u30CF\u30C1", "\u30AD\u30E5\u30A6"];
var KANA_GROUP_UNIT = ["", "\u30DE\u30F3", "\u30AA\u30AF", "\u30C1\u30E7\u30A6"];
var CURRENCY_KANA = { "\u5186": "\u30A8\u30F3", "\u30C9\u30EB": "\u30C9\u30EB", "\u30E6\u30FC\u30ED": "\u30E6\u30FC\u30ED", "\u30A6\u30A9\u30F3": "\u30A6\u30A9\u30F3", "\u5143": "\u30B2\u30F3", "\u30DD\u30F3\u30C9": "\u30DD\u30F3\u30C9" };
var KANJI_UNIT_VALUE = { "\u5146": 10n ** 12n, "\u5104": 10n ** 8n, "\u4E07": 10n ** 4n, "\u5343": 1000n, "\u767E": 100n };
var CURRENCY_AMOUNT = /(?<![0-9A-Za-z.]|[0-9A-Za-z]-)(-?)([0-9]+(?:[兆億万千百][0-9]*)*)(円|ドル|ユーロ|ウォン|元(?![\u3400-\u9fff])|ポンド)(?![0-9])/g;
var AMOUNT_RANGE_HEAD = /(?<![0-9A-Za-z.]|[0-9A-Za-z]-)([0-9]+(?:[兆億万千百][0-9]*)*)(?=\s*(?:[〜~～]|から)\s*[0-9]+(?:[兆億万千百][0-9]*)*(?:円|ドル|ユーロ|ウォン|元|ポンド))/g;
function kanaGroup(n, unit) {
  const th = Math.floor(n / 1e3), hu = Math.floor(n / 100) % 10, te = Math.floor(n / 10) % 10, on = n % 10;
  let out = "";
  if (th) out += th === 1 ? unit !== "" && hu + te + on === 0 ? "\u30A4\u30C3\u30BB\u30F3" : "\u30BB\u30F3" : th === 3 ? "\u30B5\u30F3\u30BC\u30F3" : th === 8 ? "\u30CF\u30C3\u30BB\u30F3" : KANA_DIGIT[th] + "\u30BB\u30F3";
  if (hu) out += hu === 1 ? "\u30D2\u30E3\u30AF" : hu === 3 ? "\u30B5\u30F3\u30D3\u30E3\u30AF" : hu === 6 ? "\u30ED\u30C3\u30D4\u30E3\u30AF" : hu === 8 ? "\u30CF\u30C3\u30D4\u30E3\u30AF" : KANA_DIGIT[hu] + "\u30D2\u30E3\u30AF";
  const chou = unit === "\u30C1\u30E7\u30A6";
  if (te) out += (te === 1 ? "" : KANA_DIGIT[te]) + (chou && !on ? "\u30B8\u30E5\u30C3" : "\u30B8\u30E5\u30A6");
  if (on) out += chou && (on === 1 || on === 8) ? on === 1 ? "\u30A4\u30C3" : "\u30CF\u30C3" : KANA_DIGIT[on];
  return out + unit;
}
function amountKana(v) {
  if (v <= 0n || v >= 10n ** 16n) return null;
  const s = v.toString();
  const groups = [];
  for (let e = s.length; e > 0; e -= 4) groups.unshift(Number(s.slice(Math.max(0, e - 4), e)));
  let out = "";
  groups.forEach((g, i) => {
    if (g) out += kanaGroup(g, KANA_GROUP_UNIT[groups.length - 1 - i] ?? "");
  });
  return out;
}
function chainValue(chain) {
  let total = 0n, section = 0n, lastBig = 10n ** 16n, lastSmall = 10000n;
  for (const m of chain.matchAll(/([0-9]*)([兆億万千百]?)/g)) {
    if (m[0] === "") continue;
    const digits = m[1] ? BigInt(m[1]) : null;
    const u = m[2] ? KANJI_UNIT_VALUE[m[2]] : 1n;
    if (u >= 10000n) {
      if (u >= lastBig) return null;
      const part = section + (digits ?? 0n);
      total += (part === 0n ? 1n : part) * u;
      section = 0n;
      lastBig = u;
      lastSmall = 10000n;
    } else if (u > 1n) {
      if (u >= lastSmall) return null;
      section += (digits ?? 1n) * u;
      lastSmall = u;
    } else {
      section += digits ?? 0n;
      lastSmall = 1n;
    }
  }
  return total + section;
}
function readCurrencyAmounts(s) {
  s = s.replace(AMOUNT_RANGE_HEAD, (whole, chain, at, all) => {
    const tail = /^\s*(?:から)\s*([0-9]+(?:[兆億万千百][0-9]*)*)/.exec(all.slice(at + chain.length));
    if (!LONG_RUN.test(chain) && !(tail && LONG_RUN.test(tail[1] ?? ""))) return whole;
    const v = chainValue(chain);
    return v === null ? whole : (v === 0n ? "\u30BC\u30ED" : amountKana(v)) ?? whole;
  });
  return s.replace(CURRENCY_AMOUNT, (whole, minus, chain, cur, at, all) => {
    if (minus && /[0-9A-Za-z]/.test(all[at - 1] ?? "")) return whole;
    if (!LONG_RUN.test(chain)) return whole;
    const v = chainValue(chain);
    if (v === null) return whole;
    let k = v === 0n ? "\u30BC\u30ED" : amountKana(v);
    if (k === null) return whole;
    if (cur === "\u5186" && v % 10n === 4n) k = k.replace(/ヨン$/, "\u30E8");
    return (minus ? "\u30DE\u30A4\u30CA\u30B9" : "") + k + (CURRENCY_KANA[cur] ?? cur);
  });
}
var UNIT_RULES = {
  "\u30E1\u30FC\u30C8\u30EB": { cls: "none", base: "\u30E1\u30FC\u30C8\u30EB" },
  "\u30AD\u30ED\u30E1\u30FC\u30C8\u30EB": { cls: "k", base: "\u30AD\u30ED\u30E1\u30FC\u30C8\u30EB" },
  "\u30AD\u30ED": { cls: "k", base: "\u30AD\u30ED" },
  "\u30AD\u30ED\u30B0\u30E9\u30E0": { cls: "k", base: "\u30AD\u30ED\u30B0\u30E9\u30E0" },
  "\u30BB\u30F3\u30C1": { cls: "k", base: "\u30BB\u30F3\u30C1" },
  "\u30BB\u30F3\u30C1\u30E1\u30FC\u30C8\u30EB": { cls: "k", base: "\u30BB\u30F3\u30C1\u30E1\u30FC\u30C8\u30EB" },
  "\u30DF\u30EA": { cls: "none", base: "\u30DF\u30EA" },
  "\u30DF\u30EA\u30E1\u30FC\u30C8\u30EB": { cls: "none", base: "\u30DF\u30EA\u30E1\u30FC\u30C8\u30EB" },
  "\u30B0\u30E9\u30E0": { cls: "none", base: "\u30B0\u30E9\u30E0" },
  "\u30EA\u30C3\u30C8\u30EB": { cls: "none", base: "\u30EA\u30C3\u30C8\u30EB" },
  "\u30D1\u30FC\u30BB\u30F3\u30C8": { cls: "k", base: "\u30D1\u30FC\u30BB\u30F3\u30C8", keep: "1,6,8,100" },
  "\u5EA6": { cls: "none", base: "\u30C9" },
  "\u79D2": { cls: "none", base: "\u30D3\u30E7\u30A6" },
  "\u30DA\u30FC\u30B8": { cls: "k", base: "\u30DA\u30FC\u30B8" },
  "\u500B": { cls: "k", base: "\u30B3" },
  "\u56DE": { cls: "k", base: "\u30AB\u30A4" },
  "\u6B73": { cls: "k", base: "\u30B5\u30A4", keep: "6,100" },
  "\u624D": { cls: "k", base: "\u30B5\u30A4", keep: "6,100" },
  "\u679A": { cls: "none", base: "\u30DE\u30A4" },
  "\u672C": { cls: "h", base: "\u30DB\u30F3", p: "\u30DD\u30F3", b: "\u30DC\u30F3" },
  "\u676F": { cls: "h", base: "\u30CF\u30A4", p: "\u30D1\u30A4", b: "\u30D0\u30A4" },
  "\u5339": { cls: "h", base: "\u30D2\u30AD", p: "\u30D4\u30AD", b: "\u30D3\u30AD" },
  "\u53F0": { cls: "none", base: "\u30C0\u30A4" },
  "\u4EF6": { cls: "k", base: "\u30B1\u30F3" },
  "\u70B9": { cls: "k", base: "\u30C6\u30F3", keep: "6,100" },
  "\u4F4D": { cls: "none", base: "\u30A4" },
  "\u756A": { cls: "none", base: "\u30D0\u30F3" }
};
var UNIT_ALT = Object.keys(UNIT_RULES).sort((a, b) => b.length - a.length).join("|");
var LONG_BEFORE_UNIT = new RegExp(`(?<![0-9A-Za-z.]|[0-9A-Za-z]-)([0-9]{5,16})(${UNIT_ALT})(?![0-9])`, "g");
function unitKana(v, unit) {
  const r = UNIT_RULES[unit];
  const k = amountKana(v);
  if (!r || k === null) return null;
  if (r.cls === "none") return k + r.base;
  const keep = new Set((r.keep ?? "").split(","));
  const p = r.p ?? r.base, b = r.b ?? r.base;
  const lastTwo = Number(v % 100n), lastThree = Number(v % 1000n);
  if (/イチ$/.test(k) && !keep.has("1")) return k.slice(0, -2) + "\u30A4\u30C3" + p;
  if (/ロク$/.test(k) && !keep.has("6")) return k.slice(0, -2) + "\u30ED\u30C3" + p;
  if (/ハチ$/.test(k) && !keep.has("8")) return k.slice(0, -2) + "\u30CF\u30C3" + p;
  if (/ジュウ$/.test(k) && lastTwo % 10 === 0) return k.slice(0, -3) + "\u30B8\u30E5\u30C3" + p;
  if (/ャク$/.test(k) && lastThree % 100 === 0 && !keep.has("100")) return k.slice(0, -1) + "\u30C3" + p;
  if (r.cls === "h" && (/サン$/.test(k) || /[セゼ]ン$|マン$/.test(k))) return k + b;
  return k + r.base;
}
function readLongUnitNumbers(s) {
  return s.replace(LONG_BEFORE_UNIT, (whole, digits, unit) => unitKana(BigInt(digits), unit) ?? whole);
}
function numbersToAmounts(n) {
  if (n === void 0 || n === "rule") return "kana";
  if (n === "model") return false;
  throw new RangeError(`zen-tts: numbers must be 'rule' or 'model' (got ${String(n)})`);
}
function normalizeOwnText(text, o = {}) {
  let s = o.latin === false ? text.normalize("NFKC") : readLatin(foldLongVowels(text.normalize("NFKC")));
  s = readDigitNumbers(s);
  s = s.replace(/(?<=[0-9]),(?=[0-9]{3})/g, "");
  s = s.replace(/([$£¥€])([0-9][0-9.]*)/g, (_m, sign, run) => run + (CURRENCY_UNIT[sign] ?? ""));
  s = s.replace(/(?<=[0-9])\s*[〜~～]\s*(?=[0-9])/g, "\u304B\u3089");
  s = s.replace(/%/g, "\u30D1\u30FC\u30BB\u30F3\u30C8");
  if (o.amounts === "kanji") s = readAmounts(s);
  else if (o.amounts === "kana") s = readLongUnitNumbers(readCurrencyAmounts(s));
  s = s.replace(/(?<=[0-9])\.(?=[0-9])/g, "\u70B9");
  s = s.replace(/・・・/g, "...");
  let out = "";
  for (const ch of s) {
    if (TO_APOSTROPHE.has(ch)) out += "'";
    else if (ch === "\u3002" || ch === "$" || ch === "\n") out += ".";
    else if (TO_COMMA.has(ch)) out += ",";
    else if (TO_HYPHEN.has(ch)) out += "-";
    else if (TO_LONG_MARK.has(ch)) out += "\u30FC";
    else if (isAllowed(ch.codePointAt(0) ?? 0) || ch >= "0" && ch <= "9") out += ch;
  }
  return out;
}

// src/runtime/speak-rate.ts
var SPEED_MIN = 0.5;
var SPEED_MAX = 1.5;
var PITCH_MIN = -6;
var PITCH_MAX = 12;
function checkSpeedPitch(speed, pitch) {
  if (speed !== void 0 && !(Number.isFinite(speed) && speed >= SPEED_MIN && speed <= SPEED_MAX)) {
    throw new RangeError(`speed must be ${SPEED_MIN}..${SPEED_MAX} (got ${speed})`);
  }
  if (pitch !== void 0 && !(Number.isFinite(pitch) && pitch >= PITCH_MIN && pitch <= PITCH_MAX)) {
    throw new RangeError(`pitch must be ${PITCH_MIN}..${PITCH_MAX} semitones (got ${pitch})`);
  }
}
function scaleDurations(dur, speed) {
  if (speed === 1) return [...dur];
  const out = [];
  let exact = 0;
  let emitted = 0;
  for (const d of dur) {
    exact += d / speed;
    const n = Math.max(1, Math.round(exact - emitted));
    out.push(n);
    emitted += n;
  }
  return out;
}
function shiftF0(f0, pitch) {
  return pitch === 0 ? [...f0] : f0.map((v) => v + pitch);
}
function applySpeedPitch(f0, dur, speed, pitch) {
  checkSpeedPitch(speed, pitch);
  return {
    f0: pitch === void 0 || pitch === 0 ? f0 : shiftF0(f0, pitch),
    dur: speed === void 0 || speed === 1 ? dur : scaleDurations(dur, speed)
  };
}
function streamMaxChars(speed, base = 120) {
  return speed !== void 0 && speed < 1 ? Math.max(20, Math.floor(base * speed)) : base;
}

// src/runtime/kana-phones.ts
var LONG_VOWEL_MARK = "\u30FC";
function hiraganaToKatakana(s) {
  let out = "";
  for (const ch of s) {
    const cp = ch.codePointAt(0) ?? 0;
    out += cp >= 12353 && cp <= 12438 || cp === 12445 || cp === 12446 ? String.fromCodePoint(cp + 96) : ch;
  }
  return out;
}
function kanaToPhones(reading, kana) {
  const units = [...hiraganaToKatakana(reading)];
  const phones = [];
  for (let pos = 0; pos < units.length; ) {
    const one = units[pos] ?? "";
    if (one === LONG_VOWEL_MARK) {
      const last = phones[phones.length - 1];
      if (last !== void 0) phones.push(last);
      pos += 1;
      continue;
    }
    const pair = one + (units[pos + 1] ?? "");
    const key = pos + 1 < units.length && pair in kana ? pair : one in kana ? one : null;
    if (key === null) throw new Error(`\u8AAD\u307F\u306B\u4F7F\u3048\u306A\u3044\u6587\u5B57\u3067\u3059\uFF1A${one}`);
    const [consonant, vowel] = kana[key] ?? ["", ""];
    if (consonant !== "") phones.push(consonant);
    phones.push(vowel);
    pos += key.length;
  }
  return phones;
}

// src/runtime/tts-own-prosody.ts
var MARK = { none: 0, rise: 1, fall: 2, phrase: 3, pause: 4 };
var MORA_END = /* @__PURE__ */ new Set(["a", "i", "u", "e", "o", "N", "a:", "i:", "u:", "e:", "o:", "q"]);
var DEFAULT_OWN_DICT_SETTINGS = { accentHeight: 4.5 };
var DEFAULT_PITCH_RANGE = [7.52, 8.38, 5.77, 7.48, 6.36];
function voiceDictSettings(settings, meta) {
  const s = settings ?? DEFAULT_OWN_DICT_SETTINGS;
  return s.pitchRange || !meta.pitchRange ? s : { ...s, pitchRange: meta.pitchRange };
}
function pitchRangeOf(blend, range = DEFAULT_PITCH_RANGE) {
  const sum = emotionNames.reduce((s, k) => s + Math.max(0, blend[k]), 0);
  if (sum <= 0) return range[0];
  return emotionNames.reduce((s, k, i) => s + Math.max(0, blend[k]) * range[i], 0) / sum;
}
function contourF0(f0, phones, a, b, values, range) {
  const out = [...f0];
  const groups = [];
  let from = a;
  for (let i = a; i < b; i++) if (MORA_END.has(phones[i])) {
    groups.push([from, i + 1]);
    from = i + 1;
  }
  if (!groups.length || !values.length) return out;
  const mean = ([s, e]) => {
    let m = 0;
    for (let i = s; i < e; i++) m += f0[i];
    return m / (e - s);
  };
  const means = groups.map(mean);
  const level = means.reduce((x, y) => x + y, 0) / means.length;
  groups.slice(0, values.length).forEach(([s, e], k) => {
    const shift = level + values[k] * range - means[k];
    for (let i = s; i < e; i++) out[i] = f0[i] + shift;
  });
  return out;
}
function roundHalfEven(v) {
  const r = Math.round(v);
  return Math.abs(v - Math.trunc(v)) === 0.5 && r % 2 !== 0 ? r - 1 : r;
}
function slotsToPhones(slots, meta, nSlots) {
  const phones = [];
  const marks = [];
  const spans = [];
  for (const s of slots) {
    const a = phones.length;
    for (let k = 0; k < nSlots; k++) {
      if (s[k]) {
        phones.push(meta.phoneClasses[s[k]]);
        marks.push(s[nSlots + k]);
      }
    }
    spans.push([a, phones.length]);
  }
  return { phones, marks, spans };
}
function withEndMark(text, punct) {
  const last = text[text.length - 1];
  if (last === void 0 || punct.has(last)) return { text, added: false };
  return { text: text + ".", added: true };
}
function dropEndMark(g) {
  const spans = g.spans.slice(0, -1);
  const end = spans.length ? spans[spans.length - 1][1] : 0;
  return { phones: g.phones.slice(0, end), marks: g.marks.slice(0, end), spans };
}
function tonesFromMarks(phones, marks, punct) {
  const tones = new Array(phones.length).fill(0);
  let phrase = [];
  let cur = 0;
  const close = () => {
    const vals = new Set(phrase.map(([, t]) => t));
    const only = (...ok) => [...vals].every((v) => ok.includes(v));
    if (vals.size === 2 && vals.has(-1) && vals.has(0)) for (const [i, t] of phrase) tones[i] = t + 1;
    else if (only(0, 1)) for (const [i, t] of phrase) tones[i] = t;
    else {
      const top = Math.max(...vals);
      for (const [i, t] of phrase) tones[i] = t === top ? 1 : 0;
    }
    phrase = [];
  };
  phones.forEach((p, i) => {
    if (punct.has(p)) return;
    phrase.push([i, cur]);
    const m = marks[i];
    if (m === MARK.rise) cur++;
    else if (m === MARK.fall) cur--;
    else if (m === MARK.phrase || m === MARK.pause) {
      close();
      cur = 0;
    }
  });
  close();
  return tones;
}
function accentFeatures(phones, marks, punct) {
  const n = phones.length;
  const tone = tonesFromMarks(phones, marks, punct);
  const nucleus = marks.map((m) => m === MARK.fall ? 1 : 0);
  const boundary = new Array(n).fill(0);
  const pos = new Array(n).fill(0);
  const groups = [];
  let cur = [];
  let start = true;
  phones.forEach((p, i) => {
    if (punct.has(p)) return;
    if (start) {
      boundary[i] = 1;
      start = false;
    }
    cur.push(i);
    if (marks[i] === MARK.phrase || marks[i] === MARK.pause) {
      groups.push(cur);
      cur = [];
      start = true;
    }
  });
  if (cur.length) groups.push(cur);
  for (const g of groups) g.forEach((i, k) => {
    pos[i] = k / Math.max(1, g.length - 1);
  });
  return { tone, nucleus, boundary, pos };
}
function templateParams(meta, blend) {
  const dot = (v) => emotionNames.reduce((s, k, i) => s + blend[k] * v[i], 0);
  return { B: dot(meta.template.B), H: dot(meta.template.H), D: dot(meta.template.D) };
}
function predictorInput(phones, marks, punct) {
  const ph = ["_", ...phones, "_"];
  const mk = [0, ...marks, 0];
  return { phones: ph, marks: mk, acc: accentFeatures(ph, mk, punct) };
}
function prosodyFromHead(input, head, meta, blend, strength = 1) {
  const { B, H, D } = templateParams(meta, blend);
  const P = input.phones.length;
  const dur = [];
  const template = [];
  const dev = [];
  const f0 = [];
  const energy = [];
  const voiced = [];
  for (let i = 0; i < P; i++) {
    dur.push(Math.max(1, roundHalfEven(Math.exp(head[i * 4]) - 1)));
    const t = B + H * input.acc.tone[i] - D * input.acc.pos[i];
    template.push(t);
    dev.push(head[i * 4 + 1]);
    f0.push(t + strength * head[i * 4 + 1]);
    energy.push(head[i * 4 + 2]);
    voiced.push(1 / (1 + Math.exp(-head[i * 4 + 3])));
  }
  return { ...input, dur, template, dev, f0, energy, voiced };
}
function frameRows(pr) {
  const F = pr.dur.reduce((s, d) => s + d, 0);
  const idx = new Uint32Array(F);
  const extra = new Float32Array(F * 4);
  const start = [];
  const centre = [];
  let f = 0;
  pr.dur.forEach((d, p) => {
    start.push(f);
    centre.push(f + d / 2);
    for (let k = 0; k < d; k++) idx[f++] = p;
  });
  let j = 0;
  for (let t = 0; t < F; t++) {
    const x = t + 0.5;
    while (j < centre.length - 1 && centre[j + 1] <= x) j++;
    let v;
    if (x <= centre[0]) v = pr.f0[0];
    else if (x >= centre[centre.length - 1]) v = pr.f0[centre.length - 1];
    else v = pr.f0[j] + (pr.f0[j + 1] - pr.f0[j]) * (x - centre[j]) / (centre[j + 1] - centre[j]);
    const p = idx[t];
    extra[t * 4] = v / 12;
    extra[t * 4 + 1] = pr.energy[p];
    extra[t * 4 + 2] = (x - start[p]) / pr.dur[p];
    extra[t * 4 + 3] = pr.voiced[p];
  }
  return { idx, extra };
}
function moraEnds(phones) {
  const out = [];
  phones.forEach((p, i) => {
    if (MORA_END.has(p)) out.push(i);
  });
  return out;
}
function setAccent(phones, marks, a, b, typ) {
  const mk = [...marks];
  for (let i = a; i < b; i++) if (mk[i] === MARK.rise || mk[i] === MARK.fall) mk[i] = 0;
  const ends = moraEnds(phones.slice(a, b)).map((i) => i + a);
  if (!ends.length) return mk;
  if (typ === 1) {
    if (mk[ends[0]] === 0) mk[ends[0]] = MARK.fall;
    return mk;
  }
  if (mk[ends[0]] === 0) mk[ends[0]] = MARK.rise;
  const n = ends[Math.min(typ, ends.length) - 1];
  if (typ > 1 && n !== void 0 && mk[n] === 0) mk[n] = MARK.fall;
  return mk;
}
function phraseEnd(marks, b) {
  let i = b - 1;
  while (i < marks.length - 1 && marks[i] !== MARK.phrase && marks[i] !== MARK.pause) i++;
  return i + 1;
}
function dictPhraseF0(base, edited, a, e, meta, blend, height, strength = 0, dev) {
  const { B, D } = templateParams(meta, blend);
  const tone = edited.acc.tone;
  const pos = edited.acc.pos;
  const at = (i) => B + height * tone[i] - D * pos[i];
  const i0 = a + 1;
  const i1 = e + 1;
  const lv0 = base.f0[i0 - 1] - at(i0 - 1);
  const lv1 = i1 < tone.length ? base.f0[i1] - at(i1) : lv0;
  const f0 = [...base.f0];
  const n = i1 - i0;
  for (let k = 0; k < n; k++) {
    const t = (k + 1) / (n + 1);
    const i = i0 + k;
    f0[i] = at(i) + (1 - t) * lv0 + t * lv1 + (dev ? strength * dev[i] : 0);
  }
  return f0;
}
function applyOwnDict(norm, entries, latin = true) {
  if (!entries.length) return { text: norm, matches: [] };
  const sorted = entries.map((e) => ({ e, s: normalizeOwnText(e.surface, { latin }).replace(/[.]$/, "") })).filter((x) => x.s !== "").sort((x, y) => y.s.length - x.s.length);
  let text = "";
  const matches = [];
  let i = 0;
  outer: while (i < norm.length) {
    for (const { e, s } of sorted) {
      if (norm.startsWith(s, i)) {
        const r = hiraganaToKatakana(e.reading);
        matches.push({ entry: e, start: text.length, end: text.length + r.length });
        text += r;
        i += s.length;
        continue outer;
      }
    }
    text += norm[i];
    i++;
  }
  return { text, matches };
}
function dictLabels(g2p, matches, kana) {
  const phones = [];
  const marks = [];
  const words = [];
  let aligned = true;
  let next = 0;
  for (const m of matches) {
    const a0 = g2p.spans[m.start][0];
    const b0 = g2p.spans[m.end - 1][1];
    for (let i = next; i < a0; i++) {
      phones.push(g2p.phones[i]);
      marks.push(g2p.marks[i]);
    }
    next = b0;
    const a = phones.length;
    if (m.entry.accent === void 0) {
      for (let i = a0; i < b0; i++) {
        phones.push(g2p.phones[i]);
        marks.push(g2p.marks[i]);
      }
      words.push({ entry: m.entry, a, b: phones.length });
      continue;
    }
    const ph = kanaToPhones(m.entry.reading, kana);
    if (ph.length !== b0 - a0 || ph.some((p, k) => p !== g2p.phones[a0 + k])) aligned = false;
    const last = g2p.marks[b0 - 1];
    for (const p of ph) {
      phones.push(p);
      marks.push(0);
    }
    if (last === MARK.phrase || last === MARK.pause) marks[marks.length - 1] = last;
    if ((m.entry.phrase ?? "split") === "split" && a > 0 && marks[a - 1] === 0) marks[a - 1] = MARK.phrase;
    words.push({ entry: m.entry, a, b: phones.length });
  }
  for (let i = next; i < g2p.phones.length; i++) {
    phones.push(g2p.phones[i]);
    marks.push(g2p.marks[i]);
  }
  let mk = marks;
  for (const w of words) {
    if (w.entry.accent === void 0) continue;
    mk = setAccent(phones, mk, w.a, w.b, w.entry.accent);
    const e = phraseEnd(mk, w.b);
    for (let i = w.b; i < e; i++) if (mk[i] === MARK.rise || mk[i] === MARK.fall) mk[i] = 0;
  }
  return { phones, marks: mk, words, aligned };
}
function dictProsody(base, dict, words, meta, blend, settings) {
  let f0 = [...base.f0];
  const dur = [...base.dur];
  for (const w of words) {
    const e = w.entry;
    if (e.accent !== void 0) {
      const end = phraseEnd(dict.marks.slice(1, -1), w.b);
      f0 = dictPhraseF0({ f0 }, dict, w.a, end, meta, blend, settings.accentHeight, e.strength ?? 0, dict.dev);
    }
    if (e.contour?.length) f0 = contourF0(f0, dict.phones, w.a + 1, w.b + 1, e.contour, pitchRangeOf(blend, settings.pitchRange));
    const ends = moraEnds(dict.phones.slice(w.a + 1, w.b + 1)).map((i) => i + w.a + 1);
    let from = w.a + 1;
    ends.forEach((end, k) => {
      for (let i = from; i <= end; i++) {
        if (e.pitch?.[k]) f0[i] = f0[i] + e.pitch[k];
        if (e.length?.[k] !== void 0 && e.length[k] !== 1) dur[i] = Math.max(1, roundHalfEven(dur[i] * e.length[k]));
      }
      from = end + 1;
    });
  }
  return { f0, dur };
}

// src/runtime/tts-own-device.ts
var MAX_CHARS = 256;
var MAX_PHONES2 = 512;
var MAX_FRAMES = 2048;
var DEC_MAX = 1024;
var DEC_CTX = 32;
var FRAME_IN = `
struct P { F: u32, D: u32 }
@group(0) @binding(0) var<uniform> p: P;
@group(0) @binding(1) var<storage, read> idx: array<u32>;
@group(0) @binding(2) var<storage, read> h: array<f32>;
@group(0) @binding(3) var<storage, read> extra: array<f32>;
@group(0) @binding(4) var<storage, read_write> y: array<f32>;
@compute @workgroup_size(${WG}) fn main(@builtin(global_invocation_id) g: vec3<u32>) {
  let n = g.x + g.y * 65535u * ${WG}u;
  let C = p.D + 4u;
  if (n >= p.F * C) { return; }
  let f = n / C;
  let c = n % C;
  if (c < p.D) { y[n] = h[idx[f] * p.D + c]; } else { y[n] = extra[f * 4u + c - p.D]; }
}`;
var CURVE_ANCHORS = 9;
var WgslOwnTts = class _WgslOwnTts {
  constructor(device, meta, bin) {
    this.device = device;
    this.meta = meta;
    this.bin = bin;
    meta.vocab.forEach((ch, i) => this.cid.set(ch, i + 2));
    meta.symbols.forEach((s, i) => this.symbolId.set(s, i));
    this.punct = new Set(meta.punctuation);
  }
  pipelines = {};
  buffers = [];
  g2pSteps = [];
  predSteps = [];
  genSteps = [];
  N = 0;
  P = 0;
  F = 0;
  cid = /* @__PURE__ */ new Map();
  punct;
  symbolId = /* @__PURE__ */ new Map();
  g2pIn;
  g2pLogits;
  g2pRead;
  predIn;
  predHead;
  predRead;
  predHidden;
  frameIdx;
  frameExtra;
  /** gen.inp's [scale | bias] buffer and its bias (the style blend is added to it per utterance) */
  genSb;
  z;
  decoder;
  bytes = 0;
  weightBytes = 0;
  /** Loads <modelsUrl>/<set>/own.{json,bin} and the NSF decoder <modelsUrl>/<decoderSet>/nsf.{json,bin}. */
  static async load(device, set, decoderSet, streaming = false, modelsUrl = "models") {
    const base = modelsUrl.replace(/\/$/, "");
    const [mr, br, dec] = await Promise.all([modelFetch(`${base}/${set}/own.json`), modelFetch(`${base}/${set}/own.bin`), loadNsfWeights(`${base}/${decoderSet}/nsf`)]);
    if (!mr.ok || !br.ok) throw new Error(`tts weights ${set}: ${mr.status} / ${br.status}`);
    return _WgslOwnTts.fromData(device, await mr.json(), await br.arrayBuffer(), dec, streaming);
  }
  /** The same from weights already in memory (own.json / own.bin as one, the decoder's converted weights and its nsf.json). */
  static async fromData(device, meta, bin, dec, streaming = false) {
    const m = new _WgslOwnTts(device, meta, bin);
    const codes = { lin8: linear("int8"), lin16: linear("fp16"), im2col: IM2COL, dwNorm: DW_NORM, vattn: VITS_ATTN, frameIn: FRAME_IN };
    for (const [name, code] of Object.entries(codes)) {
      m.pipelines[name] = await device.createComputePipelineAsync({ layout: "auto", compute: { module: device.createShaderModule({ code }), entryPoint: "main" } });
    }
    m.build();
    m.decoder = await WgslNsfDecoder.create(device, dec.weights, streaming ? MAX_FRAMES : DEC_MAX, void 0, nsfF0Norm(dec.meta), nsfOutputGain(dec.meta));
    m.bytes += m.decoder.bytes;
    m.weightBytes += m.decoder.weightBytes;
    return m;
  }
  tensor(name) {
    const t = this.meta.tensors.find((x) => x.name === name);
    if (!t) throw new Error(`own tts tensor ${name} missing`);
    return t;
  }
  f32(name) {
    const t = this.tensor(name);
    if (t.dtype !== "f32") throw new Error(`own tts tensor ${name}: ${t.dtype}`);
    return new Float32Array(this.bin, t.offset, t.bytes / 4);
  }
  buffer(size, usage) {
    const s = Math.ceil(size / 16) * 16;
    this.bytes += s;
    const b = this.device.createBuffer({ size: s, usage });
    this.buffers.push(b);
    return b;
  }
  upload(data) {
    const b = this.buffer(data.byteLength, STORAGE | COPY_DST);
    this.weightBytes += data.byteLength;
    this.device.queue.writeBuffer(b, 0, data.buffer, data.byteOffset, data.byteLength);
    return b;
  }
  step(name, buffers, params, groups) {
    const pipeline = this.pipelines[name];
    const uniform = this.buffer(32, UNIFORM | COPY_DST);
    const bind = this.device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [uniform, ...buffers].map((buffer, binding) => ({ binding, resource: { buffer } }))
    });
    return { pipeline, bind, uniform, params, groups };
  }
  /** y (+)= act(x W + b): int8 (`.q` [I, O4 * 4], `.s`, `.b`) or fp16 (`.w` [I, O], `.b`). act 1 GELU, 2 ReLU; res 1 adds. */
  lin(T, name, x, I, O, y, act, res, keepSb = false) {
    const O4 = Math.ceil(O / 4);
    const sb = new Float32Array(O4 * 8).fill(1, 0, O4 * 4);
    sb.set(this.f32(`${name}.b`), O4 * 4);
    let w;
    let kind;
    const q = this.meta.tensors.find((t) => t.name === `${name}.q`);
    if (q) {
      if (q.shape[0] !== I || q.shape[1] !== O4 * 4) throw new Error(`own tts ${name}.q shape ${q.shape}`);
      w = new Uint32Array(this.bin, q.offset, q.bytes / 4);
      sb.set(this.f32(`${name}.s`).subarray(0, O4 * 4));
      kind = "lin8";
    } else {
      const t = this.tensor(`${name}.w`);
      if (t.dtype !== "f16" || t.shape[0] !== I || t.shape[1] !== O) throw new Error(`own tts ${name}.w shape ${t.shape}`);
      const src = new Uint16Array(this.bin, t.offset, I * O);
      const h = new Uint16Array(I * O4 * 4);
      for (let i = 0; i < I; i++) h.set(src.subarray(i * O, (i + 1) * O), i * O4 * 4);
      w = new Uint32Array(h.buffer);
      kind = "lin16";
    }
    const sbb = this.upload(sb);
    if (keepSb) this.genSb = { buf: sbb, base: sb, O4 };
    return this.step(kind, [x, this.upload(w), sbb, y], () => uniformData([T(), I, O4, act, res]), () => O4 * Math.ceil(T() / ROWS));
  }
  norm(T, name, x, D, y, K = 0) {
    return this.step("dwNorm", [x, this.upload(this.f32(name)), y], () => uniformData([T(), D, K, K > 0 ? 1 : 0, { f: this.meta.shape.lnEps }]), T);
  }
  build() {
    const S = this.meta.shape;
    const W = S.window;
    const f32 = (rows, cols, usage = STORAGE) => this.buffer(rows * cols * 4, usage);
    const attn = (T, name, qkv, D, H, o) => this.step("vattn", [qkv, this.upload(this.f32(`${name}.relk`)), this.upload(this.f32(`${name}.relv`)), o], () => uniformData([T(), H, D / H, W]), () => H * T());
    const im2col = (T, x, C, K, col) => this.step("im2col", [x, col], () => uniformData([T(), C, K]), () => Math.ceil(T() * K * C / WG));
    const N = () => this.N;
    const P = () => this.P;
    const F = () => this.F;
    {
      const g = S.g2p;
      const D = g.dim;
      this.g2pIn = f32(MAX_CHARS, D, STORAGE | COPY_DST);
      const x = f32(MAX_CHARS, D);
      const x2 = f32(MAX_CHARS, D);
      const qkv = f32(MAX_CHARS, 3 * D);
      const att = f32(MAX_CHARS, D);
      const ff = f32(MAX_CHARS, g.ff);
      const s = [this.norm(N, "g2p.ln", this.g2pIn, D, x)];
      for (let l = 0; l < g.layers; l++) {
        const n = `g2p.l${l}`;
        s.push(this.lin(N, `${n}.qkv`, x, D, 3 * D, qkv, 0, 0), attn(N, n, qkv, D, g.heads, att), this.lin(N, `${n}.o`, att, D, D, x, 0, 1), this.norm(N, `${n}.ln1`, x, D, x2));
        s.push(this.lin(N, `${n}.ff1`, x2, D, g.ff, ff, 1, 0), this.lin(N, `${n}.ff2`, ff, g.ff, D, x2, 0, 1), this.norm(N, `${n}.ln2`, x2, D, x));
      }
      const O = g.slots * (g.phoneClasses + g.marks);
      this.g2pLogits = f32(MAX_CHARS, Math.ceil(O / 4) * 4, STORAGE | COPY_SRC);
      this.g2pRead = f32(MAX_CHARS, Math.ceil(O / 4) * 4, MAP_READ | COPY_DST);
      s.push(this.lin(N, "g2p.head", x, D, O, this.g2pLogits, 0, 0));
      this.g2pSteps = s;
    }
    {
      const p = S.pred;
      const D = p.dim;
      const K = p.kernel;
      this.predIn = f32(MAX_PHONES2, D, STORAGE | COPY_DST);
      const x = f32(MAX_PHONES2, D);
      const x2 = f32(MAX_PHONES2, D);
      const qkv = f32(MAX_PHONES2, 3 * D);
      const att = f32(MAX_PHONES2, D);
      const ff = f32(MAX_PHONES2, p.ff);
      const col = f32(MAX_PHONES2, K * Math.max(D, p.ff));
      const s = [this.norm(P, "pred.ln", this.predIn, D, x)];
      for (let l = 0; l < p.layers; l++) {
        const n = `pred.l${l}`;
        s.push(this.lin(P, `${n}.qkv`, x, D, 3 * D, qkv, 0, 0), attn(P, n, qkv, D, p.heads, att), this.lin(P, `${n}.o`, att, D, D, x, 0, 1), this.norm(P, `${n}.ln1`, x, D, x2));
        s.push(im2col(P, x2, D, K, col), this.lin(P, `${n}.ff1`, col, K * D, p.ff, ff, 2, 0));
        s.push(im2col(P, ff, p.ff, K, col), this.lin(P, `${n}.ff2`, col, K * p.ff, D, x2, 0, 1), this.norm(P, `${n}.ln2`, x2, D, x));
      }
      this.predHidden = x;
      this.predHead = f32(MAX_PHONES2, 4, STORAGE | COPY_SRC);
      this.predRead = f32(MAX_PHONES2, 4, MAP_READ | COPY_DST);
      s.push(this.lin(P, "pred.head", x, D, 4, this.predHead, 0, 0));
      this.predSteps = s;
    }
    {
      const n = S.gen;
      const Dp = S.pred.dim;
      this.frameIdx = this.buffer(MAX_FRAMES * 4, STORAGE | COPY_DST);
      this.frameExtra = f32(MAX_FRAMES, n.extra, STORAGE | COPY_DST);
      const gin = f32(MAX_FRAMES, Dp + n.extra);
      const gx = f32(MAX_FRAMES, n.dim);
      const gh = f32(MAX_FRAMES, n.dim);
      const ga = f32(MAX_FRAMES, n.ff);
      const s = [this.step("frameIn", [this.frameIdx, this.predHidden, this.frameExtra, gin], () => uniformData([F(), Dp]), () => Math.ceil(F() * (Dp + n.extra) / WG))];
      s.push(this.lin(F, "gen.inp", gin, Dp + n.extra, n.dim, gx, 0, 0, true));
      for (let l = 0; l < n.layers; l++) {
        s.push(this.norm(F, `gen.l${l}.dw`, gx, n.dim, gh, n.kernel), this.lin(F, `gen.l${l}.pw1`, gh, n.dim, n.ff, ga, 1, 0), this.lin(F, `gen.l${l}.pw2`, ga, n.ff, n.dim, gx, 0, 1));
      }
      s.push(this.norm(F, "gen.norm", gx, n.dim, gh));
      this.z = f32(MAX_FRAMES, n.z, STORAGE | COPY_SRC);
      s.push(this.lin(F, "gen.out", gh, n.dim, n.z, this.z, 0, 0));
      this.genSteps = s;
    }
  }
  submit(steps, after) {
    for (const st of steps) this.device.queue.writeBuffer(st.uniform, 0, st.params());
    const enc = this.device.createCommandEncoder();
    const pass = enc.beginComputePass();
    for (const st of steps) {
      const groups = st.groups();
      pass.setPipeline(st.pipeline);
      pass.setBindGroup(0, st.bind);
      pass.dispatchWorkgroups(Math.min(groups, 65535), Math.ceil(groups / 65535));
    }
    pass.end();
    after?.(enc);
    this.device.queue.submit([enc.finish()]);
  }
  async read(src, dst, bytes, steps) {
    this.submit(steps, (enc) => enc.copyBufferToBuffer(src, 0, dst, 0, bytes));
    await dst.mapAsync(1, 0, bytes);
    const r = new Float32Array(dst.getMappedRange(0, bytes).slice(0));
    dst.unmap();
    return r;
  }
  /** Char ids of normalized text (vocab index + 2; 1 = UNK). */
  charIds(norm) {
    const ids = [];
    const unknown = [];
    for (const ch of norm) {
      const id = this.cid.get(ch);
      if (id === void 0) unknown.push(ch);
      ids.push(id ?? this.meta.charUnk);
    }
    return { ids, unknown };
  }
  /** G2P on char ids: logits [N, slots * (classes + marks)] and the argmax per slot [phones x slots | marks x slots]. */
  async g2p(ids) {
    const g = this.meta.shape.g2p;
    const N = ids.length;
    if (N < 1 || N > MAX_CHARS) throw new Error(`own tts: ${N} chars (max ${MAX_CHARS})`);
    this.N = N;
    const D = g.dim;
    const q = this.tensor("g2p.emb.q");
    const emb = new Int8Array(this.bin, q.offset, q.bytes);
    const sc = this.f32("g2p.emb.s");
    const x = new Float32Array(N * D);
    ids.forEach((id, i) => {
      for (let c = 0; c < D; c++) x[i * D + c] = id === this.meta.charPad ? 0 : emb[id * D + c] * sc[id];
    });
    this.device.queue.writeBuffer(this.g2pIn, 0, x.buffer, 0, x.byteLength);
    const O = g.slots * (g.phoneClasses + g.marks);
    const O4 = Math.ceil(O / 4) * 4;
    const raw = await this.read(this.g2pLogits, this.g2pRead, N * O4 * 4, this.g2pSteps);
    const logits = new Float32Array(N * O);
    for (let i = 0; i < N; i++) logits.set(raw.subarray(i * O4, i * O4 + O), i * O);
    const nP = g.slots * g.phoneClasses;
    const argmax = (o, n) => {
      let b = 0;
      for (let k = 1; k < n; k++) if (logits[o + k] > logits[o + b]) b = k;
      return b;
    };
    const slots = ids.map((_, i) => {
      const r = [];
      for (let k = 0; k < g.slots; k++) r.push(argmax(i * O + k * g.phoneClasses, g.phoneClasses));
      for (let k = 0; k < g.slots; k++) r.push(argmax(i * O + nP + k * g.marks, g.marks));
      return r;
    });
    return { logits, slots };
  }
  /** Predictor on [_ phones _]: hidden stays on the GPU for the generator; returns the head [P, 4]. */
  async predict(input, blend, blendAt) {
    const Dp = this.meta.shape.pred.dim;
    const P = input.phones.length;
    if (P > MAX_PHONES2) throw new Error(`own tts: ${P} phones (max ${MAX_PHONES2})`);
    this.P = P;
    const emb = this.f32("pred.emb");
    const acc = this.f32("pred.accent");
    const sty = this.f32("pred.style");
    const style = new Float32Array(Dp);
    emotionNames.forEach((k, i) => {
      const w = blend[k];
      if (w) for (let c = 0; c < Dp; c++) style[c] = style[c] + w * sty[i * Dp + c];
    });
    const x = new Float32Array(P * Dp);
    for (let p = 0; p < P; p++) {
      const id = this.symbolId.get(input.phones[p]);
      if (id === void 0) throw new Error(`own tts: phone ${input.phones[p]} not in the symbols`);
      const a = [input.acc.tone[p], input.acc.nucleus[p], input.acc.boundary[p], input.acc.pos[p]];
      if (blendAt) {
        const b = blendAt(P > 1 ? p / (P - 1) : 0);
        style.fill(0);
        emotionNames.forEach((k, i) => {
          const w = b[k];
          if (w) for (let c = 0; c < Dp; c++) style[c] = style[c] + w * sty[i * Dp + c];
        });
      }
      for (let c = 0; c < Dp; c++) x[p * Dp + c] = emb[id * Dp + c] + a[0] * acc[c] + a[1] * acc[Dp + c] + a[2] * acc[2 * Dp + c] + a[3] * acc[3 * Dp + c] + style[c];
    }
    this.device.queue.writeBuffer(this.predIn, 0, x.buffer, 0, x.byteLength);
    return this.read(this.predHead, this.predRead, P * 16, this.predSteps);
  }
  /** Generator + decoder on frame rows (the predictor's hidden of the last predict()). */
  async synth(pr, blend, stream, blendAt) {
    const t0 = performance.now();
    const { idx, extra } = frameRows(pr);
    const F = idx.length;
    if (F > MAX_FRAMES) throw new Error(`own tts: ${F} frames (max ${MAX_FRAMES})`);
    this.F = F;
    const q = this.device.queue;
    q.writeBuffer(this.frameIdx, 0, idx.buffer, 0, idx.byteLength);
    q.writeBuffer(this.frameExtra, 0, extra.buffer, 0, extra.byteLength);
    const Dg = this.meta.shape.gen.dim;
    const gs = this.f32("gen.style");
    const runGen = (b) => {
      const sb = this.genSb.base.slice();
      emotionNames.forEach((k, i) => {
        const w = b[k];
        if (w) for (let c = 0; c < Dg; c++) sb[this.genSb.O4 * 4 + c] = sb[this.genSb.O4 * 4 + c] + w * gs[i * Dg + c];
      });
      q.writeBuffer(this.genSb.buf, 0, sb.buffer, 0, sb.byteLength);
      this.submit(this.genSteps);
    };
    if (!blendAt) {
      runGen(blend);
      await q.onSubmittedWorkDone();
    } else {
      const Dz = this.meta.shape.gen.z;
      const zs = [];
      for (let k = 0; k < CURVE_ANCHORS; k++) {
        runGen(blendAt(k / (CURVE_ANCHORS - 1)));
        zs.push(await this.readZ());
      }
      const z = new Float32Array(F * Dz);
      for (let t = 0; t < F; t++) {
        const u = (F > 1 ? t / (F - 1) : 0) * (CURVE_ANCHORS - 1);
        const k = Math.min(CURVE_ANCHORS - 2, Math.floor(u));
        const h = u - k;
        const za = zs[k], zb = zs[k + 1];
        for (let c = 0; c < Dz; c++) z[t * Dz + c] = (1 - h) * za[t * Dz + c] + h * zb[t * Dz + c];
      }
      q.writeBuffer(this.z, 0, z.buffer, 0, z.byteLength);
    }
    const t1 = performance.now();
    let audio;
    if (stream) {
      const T = Math.max(3, F);
      if (T > F) await this.padZ(F, T);
      audio = new Float32Array(F * NSF.hop);
      for await (const c of this.decoder.streamFromBuffer(this.z, T, stream.blockFrames ?? 128)) {
        const pcm = c.audio.subarray(0, Math.max(0, Math.min(c.audio.length, audio.length - c.sampleStart)));
        audio.set(pcm, c.sampleStart);
        await stream.onChunk({ ...c, audio: pcm, genMs: t1 - t0 });
      }
    } else if (F <= DEC_MAX) {
      const T = Math.max(3, F);
      if (T > F) await this.padZ(F, T);
      const { audio: y } = await this.decoder.runFromBuffer(this.z, 0, T);
      audio = T > F ? y.slice(0, F * NSF.hop) : y;
    } else {
      const hop = NSF.hop;
      const core = DEC_MAX - 2 * DEC_CTX;
      audio = new Float32Array(F * hop);
      for (let a = 0; a < F; a += core) {
        const from = Math.max(0, a - DEC_CTX);
        const to = Math.min(F, a + core + DEC_CTX);
        const { audio: y } = await this.decoder.runFromBuffer(this.z, from, to - from);
        audio.set(y.subarray((a - from) * hop, (Math.min(F, a + core) - from) * hop), a * hop);
      }
    }
    return { audio, genMs: t1 - t0, decoderMs: performance.now() - t1, frames: F };
  }
  /** z rows F..T-1 = row F-1 (only for chunks under 3 frames). */
  async padZ(F, T) {
    const D = this.meta.shape.gen.z;
    const z = await this.readZ();
    const pad = new Float32Array((T - F) * D);
    for (let f = 0; f < T - F; f++) pad.set(z.subarray((F - 1) * D, F * D), f * D);
    this.device.queue.writeBuffer(this.z, F * D * 4, pad.buffer, 0, pad.byteLength);
  }
  /** z [F, 192] of the last synth. */
  async readZ() {
    const bytes = this.F * this.meta.shape.gen.z * 4;
    const dst = this.device.createBuffer({ size: bytes, usage: MAP_READ | COPY_DST });
    const enc = this.device.createCommandEncoder();
    enc.copyBufferToBuffer(this.z, 0, dst, 0, bytes);
    this.device.queue.submit([enc.finish()]);
    await dst.mapAsync(1, 0, bytes);
    const r = new Float32Array(dst.getMappedRange(0, bytes).slice(0));
    dst.destroy();
    return r;
  }
  /** G2P labels of text (normalized, after dictionary L1): for showing / editing the readings and accents. */
  async analyze(text, dict = [], latin = true, numbers = "rule") {
    const norm = normalizeOwnText(text, { latin, amounts: numbersToAmounts(numbers) });
    const d0 = applyOwnDict(norm, dict, latin);
    const d = d0;
    const inp = withEndMark(d.text, this.punct);
    const { ids, unknown } = this.charIds(inp.text);
    const { slots } = await this.g2p(ids);
    const g0 = slotsToPhones(slots, this.meta, this.meta.shape.g2p.slots);
    const g = inp.added ? dropEndMark(g0) : g0;
    const L = dictLabels(g, d.matches, this.meta.kana);
    return { norm, g2pText: d.text, unknown, g2p: g, ...L };
  }
  /** One sentence to audio (44.1 kHz). */
  async speak(text, o) {
    const t0 = performance.now();
    const settings = voiceDictSettings(o.settings, this.meta);
    const a = await this.analyze(text, o.dict ?? [], o.latin ?? true, o.numbers ?? "rule");
    const t1 = performance.now();
    const phones = o.labels?.phones ?? a.phones;
    const marks = o.labels?.marks ?? a.marks;
    const words = o.labels ? a.words.filter((w) => w.b <= phones.length) : a.words;
    const strength = o.strength ?? 1;
    const typed = words.some((w) => w.entry.accent !== void 0);
    let base = null;
    if (typed && a.aligned && !o.labels) {
      const inB = predictorInput(a.g2p.phones, a.g2p.marks, this.punct);
      base = prosodyFromHead(inB, await this.predict(inB, o.blend), this.meta, o.blend, strength);
    }
    const inp = predictorInput(phones, marks, this.punct);
    const pr = prosodyFromHead(inp, await this.predict(inp, o.blend, o.blendAt), this.meta, o.blend, strength);
    if (o.blendAt) {
      const P = pr.phones.length;
      pr.phones.forEach((_, i) => {
        const { B, H, D } = templateParams(this.meta, o.blendAt(P > 1 ? i / (P - 1) : 0));
        pr.template[i] = B + H * pr.acc.tone[i] - D * pr.acc.pos[i];
        pr.f0[i] = pr.template[i] + strength * pr.dev[i];
      });
    }
    let { f0, dur } = { f0: pr.f0, dur: pr.dur };
    if (words.length) ({ f0, dur } = dictProsody(base ?? pr, pr, words, this.meta, o.blend, settings));
    if (o.f0Add) f0 = f0.map((v, i) => v + (i > 0 && i <= o.f0Add.length ? o.f0Add[i - 1] : 0));
    if (o.durScale) dur = dur.map((v, i) => i > 0 && i <= o.durScale.length ? Math.max(1, Math.round(v * o.durScale[i - 1])) : v);
    ({ f0, dur } = applySpeedPitch(f0, dur, o.speed, o.pitch));
    const t2 = performance.now();
    if (o.blendAt && o.stream) throw new Error("own tts: blendAt is not combined with stream");
    const s = await this.synth({ dur, f0, energy: pr.energy, voiced: pr.voiced }, o.blend, o.stream, o.blendAt);
    let nan = 0;
    for (const v of s.audio) if (!Number.isFinite(v)) nan++;
    const r = (v) => +v.toFixed(1);
    return {
      norm: a.norm,
      unknown: a.unknown,
      g2p: { phones: a.g2p.phones, marks: a.g2p.marks },
      phones,
      marks,
      words,
      prosody: pr,
      f0,
      dur,
      audio: s.audio,
      timing: { g2pMs: r(t1 - t0), predMs: r(t2 - t1), genMs: r(s.genMs), decoderMs: r(s.decoderMs), totalMs: r(performance.now() - t0), frames: s.frames, nan }
    };
  }
  destroy() {
    this.decoder.destroy();
    for (const b of this.buffers) b.destroy();
    this.buffers.length = 0;
  }
};

// src/runtime/emotion-curve.ts
var SWITCH_STEEPNESS = 18;
var WAVE_HALF_CYCLES = 5;
function ttsDemoCurveShape(curve, u) {
  const t = Math.min(1, Math.max(0, u));
  switch (curve) {
    case "linear":
      return t;
    case "ease":
      return t * t * (3 - 2 * t);
    case "fast-start":
      return 1 - (1 - t) ** 3;
    case "late-surge":
      return t ** 3;
    case "switch": {
      const f = (x) => 1 / (1 + Math.exp(-SWITCH_STEEPNESS * (x - 0.5)));
      return (f(t) - f(0)) / (f(1) - f(0));
    }
    case "steps":
      return t < 1 / 3 ? 0 : t < 2 / 3 ? 0.5 : 1;
    case "hill":
      return Math.sin(Math.PI * t);
    case "valley":
      return 1 - Math.sin(Math.PI * t);
    case "wave":
      return (1 - Math.cos(WAVE_HALF_CYCLES * Math.PI * t)) / 2;
  }
}
function ttsDemoCurveBlend(start, end, curve, from, to) {
  const a = Math.min(from, to), b = Math.max(from, to);
  return (x) => {
    const u = b <= a ? x < a ? 0 : 1 : (x - a) / (b - a);
    const h = ttsDemoCurveShape(curve, u);
    return blendFrom(emotionNames.map((k) => (1 - h) * start[k] + h * end[k]));
  };
}

// src/runtime/speak-options.ts
function emotionBlend(amounts) {
  if (!amounts) return neutralBlend;
  const v = emotionNames.map((k) => {
    const x = amounts[k] ?? 0;
    return Number.isFinite(x) && x > 0 ? x : 0;
  });
  return v.some((x) => x > 0) ? blendFrom(v) : neutralBlend;
}
function engineOptionsOf(o) {
  const blend = emotionBlend(o.emotion);
  const opts = { blend };
  if (o.strength !== void 0) opts.strength = o.strength;
  if (o.dict) opts.dict = o.dict;
  if (o.settings) opts.settings = o.settings;
  if (o.latin !== void 0) opts.latin = o.latin;
  if (o.numbers !== void 0) {
    numbersToAmounts(o.numbers);
    opts.numbers = o.numbers;
  }
  checkSpeedPitch(o.speed, o.pitch);
  if (o.speed !== void 0) opts.speed = o.speed;
  if (o.pitch !== void 0) opts.pitch = o.pitch;
  if (o.change) {
    const c = o.change;
    opts.blendAt = ttsDemoCurveBlend(blend, emotionBlend(c.to), c.curve ?? "ease", c.from ?? 0, c.until ?? 1);
  }
  return opts;
}
var CURVE_POINTS = 129;
function curvePoints(blendAt) {
  return Array.from({ length: CURVE_POINTS }, (_, i) => blendAt(i / (CURVE_POINTS - 1)));
}
function splitSentences(text, maxChars = 120) {
  const out = [];
  for (const line of text.split(/\r?\n+/)) {
    for (const m of line.matchAll(/[^。！？!?]+[。！？!?]*|[。！？!?]+/gu)) {
      let s = m[0].trim();
      while (s.length > maxChars) {
        const head = s.slice(0, maxChars);
        const cut = Math.max(head.lastIndexOf("\u3001"), head.lastIndexOf("\uFF0C"), head.lastIndexOf(","), head.lastIndexOf(" "));
        const at = cut > 0 ? cut + 1 : maxChars;
        out.push(s.slice(0, at).trim());
        s = s.slice(at).trim();
      }
      if (s && /[^\s。！？!?、，,]/u.test(s)) out.push(s);
    }
  }
  return out;
}

// src/runtime/cpu-client.ts
var CpuTts = class _CpuTts {
  constructor(worker, meta) {
    this.worker = worker;
    this.meta = meta;
    worker.onmessage = (e) => {
      const w = this.waiting.get(e.data.id);
      if (!w) return;
      this.waiting.delete(e.data.id);
      if (e.data.type === "error") w.reject(new Error(e.data.message));
      else w.resolve(e.data);
    };
    worker.onerror = (e) => {
      for (const w of this.waiting.values()) w.reject(new Error(`cpu tts worker: ${e.message}`));
      this.waiting.clear();
    };
  }
  seq = 0;
  waiting = /* @__PURE__ */ new Map();
  ask(m, transfer = []) {
    return new Promise((resolve, reject) => {
      this.waiting.set(m.id, { resolve, reject });
      this.worker.postMessage(m, transfer);
    });
  }
  /** wasmUrl: cpu/tts-cpu.wasm; modelsUrl: the directory with <set>/own.* and <decoderSet>/nsf.*. */
  static async load(wasmUrl, modelsUrl, set, decoderSet) {
    const base = modelsUrl.replace(/\/$/, "");
    const got = async (r, what) => {
      const x = await r;
      if (!x.ok) throw new Error(`cpu tts ${what}: ${x.status}`);
      return x;
    };
    const [wasm, meta, bin, nsfMeta, nsfBin] = await Promise.all([
      got(fetch(wasmUrl), "tts-cpu.wasm").then((r) => r.arrayBuffer()),
      got(modelFetch(`${base}/${set}/own.json`), "own.json").then((r) => r.json()),
      got(modelFetch(`${base}/${set}/own.bin`), "own.bin").then((r) => r.arrayBuffer()),
      got(modelFetch(`${base}/${decoderSet}/nsf.json`), "nsf.json").then((r) => r.json()),
      got(modelFetch(`${base}/${decoderSet}/nsf.bin`), "nsf.bin").then((r) => r.arrayBuffer())
    ]);
    return _CpuTts.fromData(wasm, meta, bin, nsfMeta, nsfBin);
  }
  /** The same from files already in memory (tts-cpu.wasm, own.json / own.bin, nsf.json / nsf.bin); the buffers are transferred. */
  static async fromData(wasm, meta, bin, nsfMeta, nsfBin) {
    const c = new _CpuTts(new Worker(new URL("./cpu-worker.js", import.meta.url), { type: "module" }), meta);
    try {
      await c.ask({ type: "load", id: ++c.seq, wasm, meta, bin, nsfMeta, nsfBin }, [wasm, bin, nsfBin]);
    } catch (err) {
      c.destroy();
      throw err;
    }
    return c;
  }
  async speak(text, o) {
    const { blendAt, ...rest } = o;
    const options = blendAt ? { ...rest, curve: curvePoints(blendAt) } : rest;
    const r = await this.ask({ type: "speak", id: ++this.seq, text, options });
    if (r.type !== "spoken") throw new Error("cpu tts: unexpected reply");
    return r.result;
  }
  async analyze(text, dict = [], _latin = true, numbers) {
    const r = await this.ask({ type: "analyze", id: ++this.seq, text, dict: [...dict], ...numbers ? { numbers } : {} });
    if (r.type !== "analyzed") throw new Error("cpu tts: unexpected reply");
    return r.result;
  }
  destroy() {
    this.worker.terminate();
  }
};

// src/runtime/builtin-dict.ts
var BUILTIN_DICT = [];
function withBuiltinDict(user = []) {
  const own = new Set(user.map((e) => e.surface));
  return [...BUILTIN_DICT.filter((e) => !own.has(e.surface)), ...user];
}

// src/runtime/ztm.ts
var ZTM_MAGIC = "ZTM1";
var ZTM_VERSION = 1;
var ZTM_ALIGN = 64;
var G2P_META_KEYS = ["vocab", "charPad", "charUnk", "phoneClasses", "marks", "punctuation", "kana"];
var bad = (m) => new Error(`ztm: ${m}`);
function isZtm(file) {
  if (file.byteLength < 8) return false;
  const b = new Uint8Array(file, 0, 4);
  return String.fromCharCode(...b) === ZTM_MAGIC;
}
function parseZtm(file) {
  if (!isZtm(file)) throw bad("not a .ztm file (no ZTM1 magic)");
  const h = new DataView(file).getUint32(4, true);
  if (8 + h > file.byteLength) throw bad(`header length ${h} past the end of the file`);
  let header;
  try {
    header = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 8, h)));
  } catch (e) {
    throw bad(`header is not JSON (${e instanceof Error ? e.message : String(e)})`);
  }
  if (header.format !== "zen-tts-model") throw bad(`format ${String(header.format)}`);
  if (header.version !== ZTM_VERSION) throw bad(`version ${String(header.version)} (this runtime reads ${ZTM_VERSION})`);
  if (!header.voice?.id) throw bad("voice.id missing");
  for (const name of ["acoustic", "vocoder"]) {
    const s = header.sections?.[name];
    if (!s) throw bad(`section ${name} missing`);
    if (s.offset % ZTM_ALIGN !== 0 || s.offset < 8 + h || s.offset + s.bytes > file.byteLength) throw bad(`section ${name} out of bounds or not aligned`);
    const list = name === "acoustic" ? header.acoustic.tensors : header.vocoder.tensors;
    for (const t of list) if (t.offset < 0 || t.offset + t.bytes > s.bytes) throw bad(`tensor ${t.name} outside section ${name}`);
  }
  if (header.styles && (header.styles.length !== emotionNames.length || header.styles.some((s, i) => s !== emotionNames[i]))) {
    throw bad(`voice ${header.voice.id} has the styles [${header.styles.join(", ")}]; this runtime only plays [${emotionNames.join(", ")}]`);
  }
  return { header, file };
}
function ztmSection(z, name) {
  const s = z.header.sections[name];
  return new Uint8Array(z.file, s.offset, s.bytes);
}
function g2pMismatch(z, g2p) {
  if (z.header.g2p.sha256 === g2p.sha256) return void 0;
  return `zen-tts: voice "${z.header.voice.id}" was built with G2P ${z.header.g2p.sha256.slice(0, 12)}, this runtime has ${g2p.sha256.slice(0, 12)}: readings can differ from the voice's checks`;
}
function ownFromZtm(z, g2p, g2pBin) {
  if (g2pBin.byteLength !== g2p.bytes) throw bad(`g2p.bin is ${g2pBin.byteLength} bytes, g2p.json says ${g2p.bytes}`);
  if (g2p.bytes % ZTM_ALIGN !== 0) throw bad("g2p.bin length must be a multiple of 64");
  const acoustic = ztmSection(z, "acoustic");
  const out = new Uint8Array(g2p.bytes + acoustic.byteLength);
  out.set(new Uint8Array(g2pBin), 0);
  out.set(acoustic, g2p.bytes);
  const { shape, ...rest } = z.header.acoustic.meta;
  const tables = Object.fromEntries(G2P_META_KEYS.map((k) => [k, g2p[k]]));
  const meta = {
    ...rest,
    ...tables,
    shape: { g2p: g2p.shape, ...shape },
    tensors: [...g2p.tensors, ...z.header.acoustic.tensors.map((t) => ({ ...t, offset: t.offset + g2p.bytes }))]
  };
  return { meta, bin: out.buffer };
}
function vocoderFromZtm(z) {
  const base = z.header.sections.vocoder.offset;
  const meta = { ...z.header.vocoder.meta, tensors: z.header.vocoder.tensors.map((t) => ({ ...t, offset: t.offset + base })) };
  return { meta, bin: z.file };
}

// src/version.ts
var VOICE = { id: "marine", name: { ja: "\u5168\u529B \u30DE\u30EA\u30F3", en: "Zenryoku Marine" }, model: "marine-1.2" };
var VOICES = {
  marine: VOICE,
  hashiro: { id: "hashiro", name: { ja: "\u5168\u529B \u30CF\u30B7\u30ED\u30A6", en: "Zenryoku Hashiro" }, model: "hashiro-1.1" },
  kai: { id: "kai", name: { ja: "\u5168\u529B \u30AB\u30A4", en: "Zenryoku Kai" }, model: "kai-1.1" },
  kikka: { id: "kikka", name: { ja: "\u5168\u529B \u30AD\u30C3\u30AB", en: "Zenryoku Kikka" }, model: "kikka-1.1" }
};
function voiceDirs(voice = "marine") {
  if (!Object.prototype.hasOwnProperty.call(VOICES, voice)) throw new Error(`unknown voice "${String(voice)}" (${Object.keys(VOICES).join(", ")})`);
  return voice === "marine" ? { tts: "tts", decoder: "decoder" } : { tts: `voices/${voice}/tts`, decoder: `voices/${voice}/decoder` };
}
var ZTM_BASE_URL = "https://tts-models.zenryoku.work/v1.3.0/";
function ztmUrl(voice = "marine") {
  voiceDirs(voice);
  return `${ZTM_BASE_URL}${voice}.ztm`;
}

// src/index.ts
var SAMPLE_RATE = 44100;
async function webgpuDevice() {
  const gpu = globalThis.navigator?.gpu;
  if (!gpu) return void 0;
  const adapter = await gpu.requestAdapter();
  return adapter ? adapter.requestDevice() : void 0;
}
var ZenTts = class _ZenTts {
  constructor(engine, backend, voice, header) {
    this.engine = engine;
    this.backend = backend;
    this.voice = voice;
    this.header = header;
  }
  /** How long amounts and numbers before a unit are read when a call does not say (LoadOptions.numbers). */
  numbers = "rule";
  static async load(o = {}) {
    numbersToAmounts(o.numbers);
    const t = await _ZenTts.loadEngine(o);
    if (o.numbers !== void 0) t.numbers = o.numbers;
    return t;
  }
  static async loadEngine(o) {
    if (o.model !== void 0) return _ZenTts.loadZtm(o.model, o);
    const want = o.backend ?? "auto";
    const modelsUrl = o.modelsUrl ?? "./models";
    const dirs = voiceDirs(o.voice);
    if (want !== "cpu") {
      const device = o.device ?? await webgpuDevice();
      if (device) return new _ZenTts(await WgslOwnTts.load(device, dirs.tts, dirs.decoder, false, modelsUrl), "webgpu", o.voice ?? "marine");
      if (want === "webgpu") throw new Error("WebGPU is not available in this browser");
    }
    return new _ZenTts(await CpuTts.load(o.cpuWasmUrl ?? "./cpu/tts-cpu.wasm", modelsUrl, dirs.tts, dirs.decoder), "cpu", o.voice ?? "marine");
  }
  /** A .ztm voice: one fetch of the file, plus the runtime's G2P under modelsUrl. */
  static async loadZtm(url, o) {
    const base = (o.modelsUrl ?? "./models").replace(/\/$/, "");
    const got = async (p) => {
      const r = await modelFetch(p);
      if (!r.ok) throw new Error(`zen-tts: ${p}: ${r.status}`);
      return r;
    };
    const [file, g2p, g2pBin] = await Promise.all([
      got(url).then((r) => r.arrayBuffer()),
      got(`${base}/g2p/g2p.json`).then((r) => r.json()),
      got(`${base}/g2p/g2p.bin`).then((r) => r.arrayBuffer())
    ]);
    const z = parseZtm(file);
    const warn = g2pMismatch(z, g2p);
    if (warn) console.warn(warn);
    const own = ownFromZtm(z, g2p, g2pBin);
    const voc = vocoderFromZtm(z);
    const want = o.backend ?? "auto";
    if (want !== "cpu") {
      const device = o.device ?? await webgpuDevice();
      if (device) return new _ZenTts(await WgslOwnTts.fromData(device, own.meta, own.bin, { weights: nsfExportToWeights(voc.meta, voc.bin), meta: voc.meta }), "webgpu", z.header.voice.id, z.header);
      if (want === "webgpu") throw new Error("WebGPU is not available in this browser");
    }
    const wasm = await (await got(o.cpuWasmUrl ?? "./cpu/tts-cpu.wasm")).arrayBuffer();
    const s = z.header.sections.vocoder;
    const vocMeta = { ...z.header.vocoder.meta, tensors: z.header.vocoder.tensors };
    return new _ZenTts(await CpuTts.fromData(wasm, own.meta, own.bin, vocMeta, file.slice(s.offset, s.offset + s.bytes)), "cpu", z.header.voice.id, z.header);
  }
  /** The model's tables (kana, punctuation, ...) for showing the readings. */
  get meta() {
    return this.engine.meta;
  }
  /** One sentence (up to about 11 s of speech) to 44.1 kHz mono audio. */
  async speak(text, o = {}) {
    return this.speakWith(text, engineOptionsOf({ numbers: this.numbers, ...o }));
  }
  /**
   * A text of any length, one sentence at a time (splitSentences): yields each sentence's audio as soon as it is made,
   * for playing (or lip-syncing) while the next is synthesised. Same options as speak().
   */
  async *speakStream(text, o = {}) {
    const opts = engineOptionsOf({ numbers: this.numbers, ...o });
    let index = 0;
    for (const sentence of splitSentences(text, streamMaxChars(o.speed))) {
      const r = await this.speakWith(sentence, opts);
      yield { index: index++, text: sentence, pcm: r.audio, sampleRate: SAMPLE_RATE, timing: r.timing };
    }
  }
  /** speak() with the engine's options as they are: a blend (or blendAt curve), and edits from an intonation UI
   *  (labels: accent marks, f0Add: semitones per phone, durScale: length per phone). */
  async speakWith(text, o) {
    if (o.stream) throw new Error("stream is not supported here");
    const r = await this.engine.speak(text, { numbers: this.numbers, ...o, dict: withBuiltinDict(o.dict) });
    return { ...r, sampleRate: SAMPLE_RATE };
  }
  /** Readings and accent marks the model would use (after the dictionary), for checking / editing. */
  analyze(text, dict = [], o = {}) {
    const numbers = o.numbers ?? this.numbers;
    numbersToAmounts(numbers);
    return this.engine.analyze(text, withBuiltinDict(dict), true, numbers);
  }
  destroy() {
    this.engine.destroy();
  }
};
function wavBlob(audio, sampleRate = SAMPLE_RATE) {
  const n = audio.length;
  const buf = new ArrayBuffer(44 + n * 2);
  const v = new DataView(buf);
  const s = (o, t) => {
    for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i));
  };
  s(0, "RIFF");
  v.setUint32(4, 36 + n * 2, true);
  s(8, "WAVE");
  s(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  s(36, "data");
  v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, audio[i])) * 32767, true);
  return new Blob([buf], { type: "audio/wav" });
}

// ls-zen-wrapper.ts
var root = "https://raw.githubusercontent.com/zenryokukikai/zen-tts/16b12ff6a3eec71ab0bcc7054b5901f5ff3b25cc/";
var voices = /* @__PURE__ */ new Set(["marine", "hashiro", "kai", "kikka"]);
var models = /* @__PURE__ */ new Map();
var active = false;
var EMOTIONS = ["neutral", "happy", "sad", "angry", "apologetic"];
function validateEmotion(value) {
  if (value === void 0) return { neutral: 100, happy: 0, sad: 0, angry: 0, apologetic: 0 };
  if (!value || typeof value !== "object" || Array.isArray(value)) throw Error("ZEN-TTS\u611F\u60C5\u914D\u5408\u306E\u5F62\u5F0F\u304C\u4E0D\u6B63\u3067\u3059\u3002");
  const obj = value;
  if (Object.keys(obj).some((k) => !EMOTIONS.includes(k))) throw Error("\u672A\u5BFE\u5FDC\u306EZEN-TTS\u611F\u60C5\u3067\u3059\u3002");
  const result = {};
  let total = 0;
  for (const k of EMOTIONS) {
    const n = Object.prototype.hasOwnProperty.call(obj, k) ? obj[k] : 0;
    if (typeof n !== "number" || !Number.isFinite(n) || n < 0 || n > 100) throw Error("ZEN-TTS\u611F\u60C5\u306E\u5272\u5408\u306F0\uFF5E100\u3067\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    result[k] = n;
    total += n;
  }
  if (total <= 0) throw Error("ZEN-TTS\u611F\u60C5\u306E\u5272\u5408\u306E\u5408\u8A08\u30920\u3088\u308A\u5927\u304D\u304F\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
  return result;
}

function validateZenOptions(m) {
  const pitch=m.pitch===undefined?0:m.pitch;
  if(!Number.isFinite(pitch)||pitch<PITCH_MIN||pitch>PITCH_MAX)throw Error("ZEN-TTSの高さは-6～+12半音です。");
  const dict=m.dict===undefined?[]:m.dict;
  if(!Array.isArray(dict)||dict.length>100)throw Error("ZEN-TTS辞書の形式が不正です。");
  const safe=dict.map(e=>{
    if(!e||typeof e.surface!=="string"||!e.surface.trim()||e.surface.length>60||typeof e.reading!=="string"||!e.reading.trim()||e.reading.length>80||!/^[ぁ-ゖァ-ヺー]+$/.test(e.reading))throw Error("ZEN-TTS辞書の表記・読みを確認してください。");
    if(e.accent!==undefined&&(!Number.isInteger(e.accent)||e.accent<0||e.accent>e.reading.length))throw Error("ZEN-TTS辞書のアクセント型が不正です。");
    if(e.pitch!==undefined&&(!Array.isArray(e.pitch)||e.pitch.length>e.reading.length||e.pitch.some(v=>!Number.isFinite(v)||v<-6||v>6)))throw Error("ZEN-TTS辞書の拍の高さは-6～+6半音です。");
    return {surface:e.surface,reading:e.reading,...(e.accent===undefined?{}:{accent:e.accent}),...(e.pitch===undefined?{}:{pitch:e.pitch})};
  });
  return {pitch,dict:safe};
}

// Listening Studio's independent graph adapter; the ZEN-TTS runtime is unchanged.
function lsSentenceParts(text,speed){
  const max=speed<1?Math.max(20,Math.floor(120*speed)):120;
  const out=[];
  for(const line of text.split(/\r?\n+/))for(const match of line.matchAll(/[^。！？!?]+[。！？!?]*|[。！？!?]+/gu)){
    let rest=match[0].trim();
    while(rest.length>max){const head=rest.slice(0,max),cut=Math.max(...['、','，',',',' '].map(c=>head.lastIndexOf(c)));const i=cut>0?cut+1:max;out.push(rest.slice(0,i).trim());rest=rest.slice(i).trim();}
    if(rest&&/[^\s。！？!?、，,]/u.test(rest))out.push(rest);
  }return out;
}
function lsGraph(model,result){
  const ph=Array.from(result.phones),marks=Array.from(result.marks),f0=Array.from(result.f0),dur=Array.from(result.dur);
  if(!ph.length||ph.length!==marks.length||f0.length!==ph.length+2||dur.length!==ph.length+2)throw Error('ZEN-TTSの音声解析結果が一致しません。');
  const reverse=new Map();
  for(const [kana,pair] of Object.entries(model.meta.kana||{})){const key=pair.filter(Boolean).join(' ');if(!reverse.has(key)||kana.length<reverse.get(key).length)reverse.set(key,kana);}
  const ends=new Set(['a','i','u','e','o','N','a:','i:','u:','e:','o:','q']);
  const groups=[];let start=0;
  function push(end,punctuation=false){
    if(end<start)return;
    const sounds=ph.slice(start,end+1),key=sounds.join(' '),last=sounds.at(-1);
    const label=punctuation?({'.':'。',',':'、','?':'？','!':'！','-':'―'}[last]||last):reverse.get(key)||({N:'ン',q:'ッ','a:':'アー','i:':'イー','u:':'ウー','e:':'エー','o:':'オー'}[last])||key;
    const tone=result.prosody.acc.tone[end+1];const mark=marks[end];const frames=dur.slice(start+1,end+2).reduce((x,y)=>x+y,0);
    groups.push({label,start,end,punctuation,tone,mark,f0:f0[end+1],frames,phones:sounds});start=end+1;
  }
  for(let i=0;i<ph.length;i++){
    if(ends.has(ph[i]))push(i);
    else if((Array.isArray(model.meta.punctuation)&&model.meta.punctuation.includes(ph[i]))||['.',',','?','!','-','、','。','？','！','_'].includes(ph[i])){
      if(i>start)push(i-1);push(i,true);
    }
  }if(start<ph.length)push(ph.length-1);
  if(groups.some(g=>!Number.isFinite(g.f0)||!Number.isFinite(g.frames)))throw Error('音高・長さの解析値が不正です。');
  return {phones:ph,marks,groups,frameMs:512000/44100};
}
function lsValidateEdits(value){
  if(value===undefined)return [];
  if(!Array.isArray(value)||value.length>100)throw Error('音高編集の形式が不正です。');
  return value.map(e=>{
    if(!e||typeof e.text!=='string'||!e.text.trim()||e.text.length>160||!Array.isArray(e.phones)||!e.phones.length||e.phones.length>512||e.phones.some(p=>typeof p!=='string')||!Array.isArray(e.marks)||e.marks.length!==e.phones.length||e.marks.some(m=>!Number.isInteger(m)||m<0||m>4)||!Array.isArray(e.f0Add)||!Array.isArray(e.durScale)||e.f0Add.length!==e.phones.length||e.durScale.length!==e.phones.length||e.f0Add.some(x=>!Number.isFinite(x)||x<-6||x>6)||e.durScale.some(x=>!Number.isFinite(x)||x<.5||x>2))throw Error('音高・長さの編集値が不正です。');
    return e;
  });
}
async function lsEditedSpeech(model,text,opts,emotion,edit){
  if(!edit)return model.speak(text,{...opts,emotion});
  const a=await model.analyze(text,opts.dict);
  if(JSON.stringify(Array.from(a.phones))!==JSON.stringify(edit.phones)||JSON.stringify(Array.from(a.marks))!==JSON.stringify(edit.marks))throw Error('音の並びが変化しました。文章の読みと高さを再解析してください。');
  const sum=Object.values(emotion).reduce((a,b)=>a+b,0);
  const blend=Object.fromEntries(Object.entries(emotion).map(([k,v])=>[k,v/sum]));
  return model.speakWith(text,{...opts,blend,f0Add:edit.f0Add,durScale:edit.durScale});
}

var scope = self;
var notify = (text) => scope.postMessage({ type: "progress", text });
async function loadVoice(id) {
  if (models.has(id)) {
    const t2 = models.get(id);
    models.delete(id);
    models.set(id, t2);
    return t2;
  }
  while (models.size >= 2) {
    const first = models.keys().next().value;
    models.get(first).destroy();
    models.delete(first);
  }
  notify("ZEN-TTS \u65E5\u672C\u8A9E\u30E2\u30C7\u30EB\u3092\u8AAD\u307F\u8FBC\u307F\u4E2D: " + id);
  const t = await ZenTts.load({ backend: "cpu", model: ztmUrl(id), modelsUrl: root + "models", cpuWasmUrl: root + "cpu/tts-cpu.wasm" });
  if (t.voice !== id) {
    t.destroy();
    throw Error("\u65E5\u672C\u8A9E\u97F3\u58F0\u30E2\u30C7\u30EB\u304C\u6307\u5B9A\u3068\u4E00\u81F4\u3057\u307E\u305B\u3093\u3002");
  }
  models.set(id, t);
  return t;
}
scope.onmessage = async ({ data: m }) => {
  if (active || !["load", "generate", "inspect"].includes(m?.type)) return;
  active = true;
  try {
    const id = String(m.voice || "").replace(/^ja_JP-zen-/, "");
    if (!voices.has(id) || m.voice !== "ja_JP-zen-" + id) throw Error("\u672A\u5BFE\u5FDC\u306EZEN-TTS\u97F3\u58F0\u3067\u3059\u3002");
    if (m.type !== "load" && (typeof m.text !== "string" || !m.text.trim() || m.text.length > 2500 || !Number.isFinite(m.speed) || m.speed < SPEED_MIN || m.speed > SPEED_MAX)) throw Error("\u539F\u7A3F\u3001\u307E\u305F\u306FZEN-TTS\u306E\u901F\u5EA6\uFF080.5\uFF5E1.5\uFF09\u3092\u78BA\u8A8D\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const emotion = m.type !== "load" ? validateEmotion(m.emotion) : void 0;
    const model = await loadVoice(id);
    if (m.type === "load") {
      scope.postMessage({ type: "loaded", id: m.id, voice: m.voice });
      return;
    }
    notify("ZEN-TTS \u65E5\u672C\u8A9E\u97F3\u58F0\u3092\u5408\u6210\u4E2D: " + id);
    const opts={speed:m.speed,...validateZenOptions(m)};
    const edits=lsValidateEdits(m.graphEdits);
    if(m.type==='inspect'){
      const parts=lsSentenceParts(m.text,m.speed);
      if(parts.length!==1||parts[0]!==m.text.trim())throw Error('グラフ編集は1回に1文です。短い文を選択してください。');
      const result=await model.speak(parts[0],{...opts,emotion});
      scope.postMessage({type:'inspected',id:m.id,graph:lsGraph(model,result)});
      return;
    }
    const chunks = [];
    let total = 0;
    async function* stream(){
      if(!edits.length){yield* model.speakStream(m.text,{...opts,emotion});return;}
      for(const sentence of lsSentenceParts(m.text,m.speed)){
        const out=await lsEditedSpeech(model,sentence,opts,emotion,edits.find(e=>e.text===sentence));
        yield {pcm:out.audio,sampleRate:out.sampleRate};
      }
    }
    for await (const result of stream()) {
      if (result.sampleRate !== SAMPLE_RATE) throw Error("ZEN-TTS\u97F3\u58F0\u306E\u30B5\u30F3\u30D7\u30EB\u30EC\u30FC\u30C8\u304C\u7570\u306A\u308A\u307E\u3059\u3002");
      if (result.pcm.length === 0) throw Error("ZEN-TTS\u306E\u751F\u6210\u97F3\u58F0\u304C\u7A7A\u3067\u3059\u3002");
      for (const sample of result.pcm) {
        if (!Number.isFinite(sample)) throw Error("ZEN-TTS\u306B\u4E0D\u6B63\u306A\u97F3\u58F0\u30B5\u30F3\u30D7\u30EB\u304C\u3042\u308A\u307E\u3059\u3002");
      }
      chunks.push(result.pcm);
      total += result.pcm.length;
    }
    if (!total) throw Error("ZEN-TTS\u306E\u751F\u6210\u97F3\u58F0\u304C\u7A7A\u3067\u3059\u3002");
    const pcm = new Float32Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      pcm.set(chunk, offset);
      offset += chunk.length;
    }
    const buffer = await wavBlob(pcm, SAMPLE_RATE).arrayBuffer();
    scope.postMessage({ type: "done", id: m.id, buffer }, [buffer]);
  } catch (e) {
    scope.postMessage({ type: "error", id: m.id, message: e instanceof Error ? e.message : String(e) });
  } finally {
    active = false;
  }
};
