// LogLens AI — the persistent 3D world.
// One renderer, one scene, one camera rig. Pages/sections are stations in this world.
import * as THREE from '/vendor/three.module.js';

const V3 = THREE.Vector3;

export const INCIDENTS = [
  { id: 'INC-1', sev: 'critical', p: [-4.6, 2.6, -40], w: 0.46 },
  { id: 'INC-2', sev: 'high',     p: [4.4, 4.8, -43],  w: 0.24 },
  { id: 'INC-3', sev: 'medium',   p: [5.4, -3.4, -38.5], w: 0.18 },
  { id: 'INC-4', sev: 'low',      p: [-2.4, -5.4, -45], w: 0.12 },
];
const SEV = { critical: 0xFF5C6C, high: 0xFF8A3D, medium: 0xF2C14E, low: 0x4CC3C9, info: 0x8A93A6 };

// Camera stations. pos/look in world units; shift = horizontal composition offset (fraction of width);
// dolly = how far scroll-depth pushes the camera forward; boundary/beam/bokeh = scene emphasis.
export const STATIONS = {
  hero:      { pos: [0, 3, 84],     look: [0, -4, -30], fov: 44, shift: 0.22, dolly: 30, boundary: 0.10, beam: 1, bokeh: 1 },
  heroSide:  { pos: [76, 8, 54],    look: [0, 18, -24], fov: 40, shift: 0,    dolly: 16, boundary: 0.10, beam: 1, bokeh: 0.5 },
  boundary:  { pos: [300, 190, 540], look: [0, -4, 80], fov: 40, shift: 0.17, dolly: 0,  boundary: 1,    beam: 0.7, bokeh: 0 },
  wall:      { pos: [-24, 6, 150],  look: [6, 0, 30],   fov: 48, shift: 0,    dolly: 0,  boundary: 0.06, beam: 0.5, bokeh: 0.6, fault: 1 },
  vendor:    { pos: [178, 62, 214], look: [128, -4, 22], fov: 44, shift: 0.2,  dolly: 0,  boundary: 0.55, beam: 0.6, bokeh: 0, vendor: 1 },
  standalone:{ pos: [30, 14, -6],   look: [0, 0, -42],  fov: 42, shift: 0.2,  dolly: 0,  boundary: 0.1,  beam: 1.1, bokeh: 0 },
  demo:      { pos: [-22, 3, 46],   look: [4, 0, -10],  fov: 46, shift: 0.24, dolly: 0,  boundary: 0.05, beam: 1, bokeh: 0.4 },
  gate:      { pos: [0, 3, -94],    look: [0, 0, -42],  fov: 40, shift: 0,    dolly: 0,  boundary: 0.05, beam: 0.45, bokeh: 0, speed: 0.12 },
  apexHero:  { pos: [-64, 22, 66],  look: [0, 0, -30],  fov: 40, shift: 0.2,  boundary: 0.1, beam: 1, bokeh: 0.3 },
  store:     { pos: [24, -14, -20], look: [-44, -42, -98], fov: 42, shift: 0.2, boundary: 0.2, beam: 0.4, store: 1 },
  memory:    { pos: [100, 14, -40], look: [50, 0, -100], fov: 40, shift: 0.2,  boundary: 0.1, beam: 0.6, memory: 1 },
  deps:      { pos: [44, 20, -64],  look: [0, 0, -112], fov: 42, shift: 0.18, boundary: 0.1, beam: 0.4, graph: 'deps' },
  integrations: { pos: [10, 12, 190], look: [82, -6, 120], fov: 44, shift: 0.2, boundary: 0.8, beam: 0.6, ports: 1 },
  evidence:  { pos: [16, 9, -14],   look: [0, 1, -42],  fov: 42, shift: 0.22, boundary: 0.05, beam: 1.1 },
  investigation: { pos: [-20, -8, -20], look: [0, 0, -42], fov: 40, shift: 0.22, boundary: 0.05, beam: 0.9 },
  hwOverview:{ pos: [250, 170, 420], look: [70, -4, 70], fov: 40, shift: 0,    boundary: 1, beam: 0.8, vendor: 1 },
  hwSources: { pos: [60, 24, 360],  look: [0, 0, 250],  fov: 44, shift: 0.22, boundary: 0.3 },
  hwEngine:  { pos: [42, 12, 46],   look: [0, 0, 0],    fov: 42, shift: 0.22, boundary: 0.1, beam: 1.2 },
  hwEvidence:{ pos: [30, 10, -6],   look: [0, 0, -30],  fov: 42, shift: 0.22, boundary: 0.1, beam: 1.3 },
  hwIncident:{ pos: [12, 6, -14],   look: [0, 2, -42],  fov: 42, shift: 0.22, boundary: 0.05 },
  hwVendor:  { pos: [178, 62, 214], look: [128, -4, 22], fov: 44, shift: 0.22, boundary: 0.7, vendor: 1 },
  pricing:   { pos: [0, -40, 110],  look: [0, 12, 0],   fov: 40, shift: 0,    boundary: 0.15, beam: 1 },
  about:     { pos: [-10, 2, 92],   look: [0, 0, 0],    fov: 34, shift: 0.2,  boundary: 0.08, beam: 1, bokeh: 1 },
  stack:     { pos: [0, 150, 150],  look: [0, 118, 40], fov: 42, shift: 0,    boundary: 0.5, beam: 0.6, graph: 'stack' },
  academy:   { pos: [0, 2, 320],    look: [0, 0, 0],    fov: 18, shift: 0,    boundary: 0.1, beam: 1 },
  compare:   { pos: [150, 90, 300], look: [110, -4, 40], fov: 42, shift: 0,   boundary: 0.9, vendor: 1 },
  reviews:   { pos: [0, 0, 56],     look: [0, 0, 0],    fov: 46, shift: -0.2,    boundary: 0.05, beam: 1.1 },
  reviewsDone: { pos: [0, 4, -96],  look: [0, 0, -30],  fov: 44, shift: 0,    boundary: 0.05, beam: 1.4 },
  audit:     { pos: [300, 190, 540], look: [0, -4, 80], fov: 40, shift: -0.17, boundary: 1, beam: 0.7 },
  docs:      { pos: [-230, 60, 260], look: [0, 0, 80],  fov: 36, shift: 0,    boundary: 0.6 },
  outro:     { pos: [0, 0, 150],    look: [0, 0, 0],    fov: 28, shift: 0,    dolly: 0,  boundary: 0.15, beam: 0.9, bokeh: 0 },
  selfheal:  { pos: [-36, 12, -80], look: [0, 0, -40],  fov: 44, shift: 0,    dolly: 0,  boundary: 0.05, beam: 0.8, bokeh: 0 },
};
export const ANCHORS = { stream: [0, 24, 70], lens: [0, 17.5, 0], incidents: [3, 10, -42], vendor: [236, 16, 30], port: [82, 4, 30] };
export const BOX = { x: 82, y: 56, z0: -150, z1: 330 };

export function detectTier() {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const q = new URLSearchParams(location.search).get('tier');
  if (q) return { tier: q, reducedMotion };
  let gl, renderer = '';
  try {
    const c = document.createElement('canvas');
    gl = c.getContext('webgl2') || c.getContext('webgl');
    if (gl) {
      const e = gl.getExtension('WEBGL_debug_renderer_info');
      renderer = e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
      const lose = gl.getExtension('WEBGL_lose_context'); lose && lose.loseContext();
    }
  } catch (e) {}
  if (!gl) return { tier: 'none', reducedMotion };
  const conn = navigator.connection || {};
  if (conn.saveData || /2g/.test(conn.effectiveType || '')) return { tier: 'static', reducedMotion, renderer };
  if (/swiftshader|llvmpipe|software|basic render/i.test(renderer)) return { tier: 'static', reducedMotion, renderer };
  const mem = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 8;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const small = Math.min(screen.width, screen.height) < 500;
  let tier = 'full';
  if (mem <= 4 || cores <= 4 || (coarse && small)) tier = 'reduced';
  if (coarse && small && (mem <= 2 || cores <= 2)) tier = 'static';
  return { tier, reducedMotion, renderer };
}

function rng(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.12, 'rgba(255,255,255,0.6)');
  gr.addColorStop(0.4, 'rgba(255,255,255,0.12)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const STREAM_VS = `
uniform float uTime; uniform float uFault; uniform float uIntro; uniform vec2 uField;
attribute float aEnd; attribute vec2 aXY; attribute vec4 aM; attribute vec3 aF; attribute vec4 aC;
varying vec3 vC; varying float vA;
const float Z0 = 320.0; const float Z1 = -60.0; const float AP = 12.4; const float FUN = 84.0;
vec3 P(float t){
  float z = mix(Z0, Z1, t);
  float w = z*0.028 + aM.x*6.2831;
  vec2 xy = aXY*uField + vec2(sin(w), cos(w*1.37))*aM.w;
  float f = 1.0 - smoothstep(0.0, FUN, z); f = f*f;
  xy = mix(xy, aXY*AP, f);
  float c = 1.0 - smoothstep(-32.0, -2.0, z);
  xy = mix(xy, aF.xy, c);
  return vec3(xy, z);
}
void main(){
  float t = fract(aM.x + uTime*aM.y);
  float tt = t - aEnd*aM.z/(Z0 - Z1);
  vec3 p = P(tt);
  vec4 mv = modelViewMatrix*vec4(p, 1.0);
  gl_Position = projectionMatrix*mv;
  float d = -mv.z;
  float a = aC.w;
  a *= smoothstep(0.0, 0.05, t);
  a *= smoothstep(-48.0, -34.0, p.z);
  a *= 1.0 - smoothstep(220.0, 1200.0, d)*0.85;
  a *= smoothstep(2.0, 12.0, d);
  float f = 1.0 - smoothstep(0.0, FUN, p.z);
  a *= 1.0 + f*0.35;
  a *= mix(1.0, 0.2, aEnd);
  float e = step(0.5, aF.z)*step(aF.z, 1.5) + step(1.5, aF.z)*uFault;
  vC = mix(aC.rgb, vec3(1.0, 0.36, 0.42), e);
  vA = a*(1.0 + e*1.4)*uIntro;
}`;
const STREAM_FS = `varying vec3 vC; varying float vA; void main(){ gl_FragColor = vec4(vC, vA); }`;

const BOKEH_VS = `
attribute vec4 aB; uniform float uTime; uniform float uPix; uniform float uA; varying float vA;
void main(){
  float z = mod(aB.z - uTime*5.0, 96.0) + 24.0;
  vec4 mv = modelViewMatrix*vec4(aB.x, aB.y, z, 1.0);
  gl_Position = projectionMatrix*mv;
  float d = max(-mv.z, 0.1);
  gl_PointSize = min(aB.w*uPix/d, 220.0);
  vA = uA*smoothstep(3.0, 9.0, d)*(1.0 - smoothstep(26.0, 80.0, d));
}`;
const BOKEH_FS = `varying float vA;
void main(){
  float r = length(gl_PointCoord - 0.5)*2.0;
  float disc = 1.0 - smoothstep(0.82, 1.0, r);
  float rim = smoothstep(0.55, 0.92, r)*disc;
  gl_FragColor = vec4(vec3(0.42, 0.68, 1.0), vA*(disc*0.35 + rim*0.65));
}`;

const LENS_VS = `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
const LENS_FS = `
varying vec2 vP; uniform float uTime; uniform float uIntro;
void main(){
  float r = length(vP)/14.2;
  float grooves = pow(abs(sin(r*120.0)), 26.0)*0.05*smoothstep(0.12, 1.0, r);
  float rimW = smoothstep(0.935, 0.982, r)*(1.0 - smoothstep(0.982, 1.0, r));
  float rimB = smoothstep(0.90, 0.962, r)*(1.0 - smoothstep(0.962, 0.985, r));
  float ang = atan(vP.y, vP.x);
  float sweep = pow(max(0.0, cos(ang - uTime*0.12)), 22.0)*smoothstep(0.35, 1.0, r)*0.07;
  vec3 col = vec3(0.30, 0.64, 1.0)*(grooves + sweep)
           + vec3(1.0, 0.72, 0.52)*rimW*0.12
           + vec3(0.32, 0.62, 1.0)*rimB*0.30
           + vec3(0.30, 0.60, 1.0)*0.03*(1.0 - r);
  gl_FragColor = vec4(col*uIntro, 1.0);
}`;

const BEAM_VS = `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main(){ vUv = uv; vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`;
const BEAM_FS = `varying vec2 vUv; varying vec3 vN; varying vec3 vV; uniform float uI;
void main(){
  float facing = abs(dot(vN, vV));
  float a = (0.3 + 0.7*pow(1.0 - vUv.y, 2.0))*pow(facing, 1.6)*0.085*uI;
  gl_FragColor = vec4(vec3(0.45, 0.72, 1.0), a);
}`;

export function createWorld(canvas, opts = {}) {
  const env = opts.tier && opts.tier !== 'auto'
    ? { tier: opts.tier, reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches }
    : detectTier();
  if (env.tier === 'none') return null;
  const tier = env.tier;
  const full = tier === 'full';
  const still = tier === 'static' || env.reducedMotion;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: full || tier === 'static', powerPreference: 'high-performance', preserveDrawingBuffer: true });
  } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, tier === 'reduced' ? 1.25 : 2));
  renderer.setClearColor(0x0B0D12, 1);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(44, 1, 0.5, 3000);
  const R = rng(20260101);
  const glow = glowTexture();

  // ---------- Log stream field ----------
  const N = full || tier === 'static' ? 24000 : 8000;
  const g = new THREE.BufferGeometry();
  const V = N * 2;
  const pos = new Float32Array(V * 3), aEnd = new Float32Array(V), aXY = new Float32Array(V * 2),
        aM = new Float32Array(V * 4), aF = new Float32Array(V * 3), aC = new Float32Array(V * 4);
  const cum = []; let acc = 0; INCIDENTS.forEach(i => { acc += i.w; cum.push(acc); });
  for (let i = 0; i < N; i++) {
    const r = Math.sqrt(R()), th = R() * Math.PI * 2;
    const x = r * Math.cos(th), y = r * Math.sin(th);
    const ph = R(), spd = 0.02 + R() * 0.05, len = 2.5 + Math.pow(R(), 2) * 16, wob = 0.4 + R() * 4.2;
    const er = R(); const err = er < 0.012 ? 1 : er < 0.10 ? 2 : 0;
    let k = 0; const pick = R() * acc; while (cum[k] < pick) k++;
    if (err) k = 0;
    const fx = INCIDENTS[k].p[0] + (R() - 0.5) * 0.7, fy = INCIDENTS[k].p[1] + (R() - 0.5) * 0.7;
    const blue = R() < 0.3;
    const col = blue ? [0.30, 0.64, 1.0] : [0.72, 0.80, 0.94];
    const bri = 0.045 + Math.pow(R(), 3) * 0.42;
    for (let e = 0; e < 2; e++) {
      const v = i * 2 + e;
      aEnd[v] = e;
      aXY[v * 2] = x; aXY[v * 2 + 1] = y;
      aM[v * 4] = ph; aM[v * 4 + 1] = spd; aM[v * 4 + 2] = len; aM[v * 4 + 3] = wob;
      aF[v * 3] = fx; aF[v * 3 + 1] = fy; aF[v * 3 + 2] = err;
      aC[v * 4] = col[0]; aC[v * 4 + 1] = col[1]; aC[v * 4 + 2] = col[2]; aC[v * 4 + 3] = bri;
    }
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aEnd', new THREE.BufferAttribute(aEnd, 1));
  g.setAttribute('aXY', new THREE.BufferAttribute(aXY, 2));
  g.setAttribute('aM', new THREE.BufferAttribute(aM, 4));
  g.setAttribute('aF', new THREE.BufferAttribute(aF, 3));
  g.setAttribute('aC', new THREE.BufferAttribute(aC, 4));
  const streamU = { uTime: { value: 0 }, uFault: { value: 0 }, uIntro: { value: 0 }, uField: { value: new THREE.Vector2(70, 46) } };
  const stream = new THREE.LineSegments(g, new THREE.ShaderMaterial({
    uniforms: streamU, vertexShader: STREAM_VS, fragmentShader: STREAM_FS,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  stream.frustumCulled = false;
  scene.add(stream);

  // ---------- Foreground bokeh (depth of field, FULL only) ----------
  const bokehU = { uTime: { value: 0 }, uPix: { value: renderer.getPixelRatio() }, uA: { value: 0 } };
  if (full) {
    const B = 260, bg = new THREE.BufferGeometry(), ab = new Float32Array(B * 4);
    for (let i = 0; i < B; i++) {
      ab[i * 4] = (R() - 0.5) * 90; ab[i * 4 + 1] = (R() - 0.5) * 56; ab[i * 4 + 2] = R() * 96; ab[i * 4 + 3] = 260 + R() * 700;
    }
    bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(B * 3), 3));
    bg.setAttribute('aB', new THREE.BufferAttribute(ab, 4));
    const bokeh = new THREE.Points(bg, new THREE.ShaderMaterial({ uniforms: bokehU, vertexShader: BOKEH_VS, fragmentShader: BOKEH_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    bokeh.frustumCulled = false; scene.add(bokeh);
  }

  // ---------- Dust ----------
  {
    const D = full ? 3500 : 1200, dp = new Float32Array(D * 3);
    for (let i = 0; i < D; i++) {
      dp[i * 3] = (R() - 0.5) * BOX.x * 2; dp[i * 3 + 1] = (R() - 0.5) * BOX.y * 2; dp[i * 3 + 2] = BOX.z0 + R() * (BOX.z1 - BOX.z0);
    }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
    scene.add(new THREE.Points(dg, new THREE.PointsMaterial({ color: 0x6f8fc4, size: 1.3, sizeAttenuation: false, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending })));
  }

  // ---------- The lens ----------
  const lens = new THREE.Group(); scene.add(lens);
  const lensParts = [];
  const lensU = { uTime: { value: 0 }, uIntro: { value: 0 } };
  const disc = new THREE.Mesh(new THREE.CircleGeometry(14.2, 160), new THREE.ShaderMaterial({
    uniforms: lensU, vertexShader: LENS_VS, fragmentShader: LENS_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  }));
  lens.add(disc);

  // environment for the metal bezel
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene(); envScene.background = new THREE.Color(0x030508);
  const panel = (w, h, c, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); envScene.add(m);
  };
  panel(14, 3, new THREE.Color(5, 5.4, 6), 0, 9, 6);
  panel(4, 12, new THREE.Color(0.8, 1.6, 3.2), -10, 0, 4);
  panel(3, 10, new THREE.Color(1.2, 1.3, 1.5), 11, -2, -3);
  panel(20, 2, new THREE.Color(0.3, 0.6, 1.4), 0, -8, -6);
  const envTex = pmrem.fromScene(envScene, 0.03).texture;

  const metal = (rough, color) => new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: rough, envMap: envTex, transparent: true });
  const addRing = (r, tube, mat, delay, base) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 10, 320), mat);
    m.userData = { delay, base }; lens.add(m); lensParts.push(m); return m;
  };
  const emissive = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending });
  addRing(14.35, 0.06, emissive(0x9cc8ff, 0.9), 0.0, 0.9);
  addRing(15.25, 0.52, metal(0.3, 0x9aa4b8), 0.15, 1);
  addRing(15.95, 0.11, metal(0.18, 0xc4ccda), 0.25, 1);
  addRing(17.1, 0.03, emissive(0x4DA3FF, 0.55), 0.38, 0.55);
  addRing(20.6, 0.022, emissive(0x4DA3FF, 0.28), 0.5, 0.28);
  addRing(26.5, 0.018, emissive(0x4DA3FF, 0.14), 0.62, 0.14);
  // instrument ticks
  let ticksRef = null;
  {
    const T = 180, tp = [];
    for (let i = 0; i < T; i++) {
      const a = (i / T) * Math.PI * 2, major = i % 15 === 0, r0 = 17.6, r1 = r0 + (major ? 1.5 : 0.55);
      tp.push(Math.cos(a) * r0, Math.sin(a) * r0, 0, Math.cos(a) * r1, Math.sin(a) * r1, 0);
    }
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3));
    const ticks = new THREE.LineSegments(tg, new THREE.LineBasicMaterial({ color: 0x4DA3FF, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
    ticks.userData = { delay: 0.45, base: 0.5 }; lens.add(ticks); lensParts.push(ticks); ticksRef = ticks;
  }
  // converging light behind the lens
  const beamU = { uI: { value: 1 } };
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(12.6, 0.9, 38, 96, 1, true), new THREE.ShaderMaterial({
    uniforms: beamU, vertexShader: BEAM_VS, fragmentShader: BEAM_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  }));
  beam.rotation.x = Math.PI / 2; beam.position.z = -19; scene.add(beam);

  // ---------- Incidents (constellation seed) ----------
  const incGroup = new THREE.Group(); scene.add(incGroup);
  const incSprites = [];
  INCIDENTS.forEach((inc, i) => {
    const c = new THREE.Color(SEV[inc.sev]);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: c, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
    const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: c.clone().lerp(new THREE.Color(1, 1, 1), 0.55), transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending }));
    const s = 6 + inc.w * 14;
    halo.scale.set(s, s, 1); core.scale.set(2.2, 2.2, 1);
    halo.position.set(...inc.p); core.position.set(...inc.p);
    incGroup.add(halo, core); incSprites.push({ halo, core, s, i });
  });
  {
    const ep = [];
    const pairs = [[0, 1], [0, 2], [0, 3], [1, 2]];
    pairs.forEach(([a, b]) => ep.push(...INCIDENTS[a].p, ...INCIDENTS[b].p));
    const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.Float32BufferAttribute(ep, 3));
    incGroup.add(new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ color: 0xc9d8f2, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending })));
  }

  // ---------- The boundary (air gap) ----------
  const bound = new THREE.Group(); scene.add(bound);
  const boxGeo = new THREE.BoxGeometry(BOX.x * 2, BOX.y * 2, BOX.z1 - BOX.z0);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(boxGeo), new THREE.LineBasicMaterial({ color: 0x4DA3FF, transparent: true, opacity: 0.1, depthWrite: false }));
  edges.position.z = (BOX.z0 + BOX.z1) / 2; bound.add(edges);
  const gridLines = (y) => {
    const gp = [];
    for (let x = -BOX.x; x <= BOX.x + 0.01; x += 20.5) gp.push(x, y, BOX.z0, x, y, BOX.z1);
    for (let z = BOX.z0; z <= BOX.z1 + 0.01; z += 24) gp.push(-BOX.x, y, z, BOX.x, y, z);
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); return gg;
  };
  const gridMat = new THREE.LineBasicMaterial({ color: 0x3a5a8c, transparent: true, opacity: 0.08, depthWrite: false });
  bound.add(new THREE.LineSegments(gridLines(-BOX.y), gridMat));
  const ceilMat = gridMat.clone(); bound.add(new THREE.LineSegments(gridLines(BOX.y), ceilMat));
  // corner brackets
  {
    const cp = [], L = 9;
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [0, 1]) {
      const x = sx * BOX.x, y = sy * BOX.y, z = sz ? BOX.z1 : BOX.z0, dz = sz ? -1 : 1;
      cp.push(x, y, z, x - sx * L, y, z, x, y, z, x, y - sy * L, z, x, y, z, x, y, z + dz * L);
    }
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3));
    bound.add(new THREE.LineSegments(cg, new THREE.LineBasicMaterial({ color: 0x9cc8ff, transparent: true, opacity: 0.6, depthWrite: false })));
  }

  // ---------- Forwarding to the customer's existing vendor ----------
  const vendU = { uTime: { value: 0 }, uForward: { value: 1 }, uVis: { value: 0 } };
  {
    const VN = full || tier === 'static' ? 2600 : 1000, VV = VN * 2;
    const vg = new THREE.BufferGeometry();
    const av = new Float32Array(VV * 4), ae = new Float32Array(VV), ar = new Float32Array(VV);
    for (let i = 0; i < VN; i++) {
      const ph = R(), sp = 0.08 + R() * 0.1, a = R() * Math.PI * 2, r = Math.sqrt(R()), rr = R();
      for (let e = 0; e < 2; e++) {
        const v = i * 2 + e;
        av[v * 4] = ph; av[v * 4 + 1] = sp; av[v * 4 + 2] = Math.cos(a) * r; av[v * 4 + 3] = Math.sin(a) * r; ae[v] = e; ar[v] = rr;
      }
    }
    vg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(VV * 3), 3));
    vg.setAttribute('aV', new THREE.BufferAttribute(av, 4));
    vg.setAttribute('aEnd', new THREE.BufferAttribute(ae, 1));
    vg.setAttribute('aR', new THREE.BufferAttribute(ar, 1));
    const vs = new THREE.LineSegments(vg, new THREE.ShaderMaterial({
      uniforms: vendU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `uniform float uTime; uniform float uForward; uniform float uVis;
        attribute vec4 aV; attribute float aEnd; attribute float aR; varying float vA;
        const vec3 A = vec3(82.0, -4.0, 30.0); const vec3 B = vec3(236.0, 2.0, 30.0);
        void main(){
          float t = fract(aV.x + uTime*aV.y);
          float tt = clamp(t - aEnd*0.04, 0.0, 1.0);
          vec3 p = mix(A, B, tt);
          float sp = sin(tt*3.14159);
          float w = 1.5 + 6.5*uForward;
          p.y += aV.z*sp*w; p.z += aV.w*sp*w;
          gl_Position = projectionMatrix*modelViewMatrix*vec4(p, 1.0);
          vA = 0.5*step(aR, uForward)*uVis*smoothstep(0.0, 0.06, t)*(1.0 - smoothstep(0.9, 1.0, t))*mix(1.0, 0.2, aEnd);
        }`,
      fragmentShader: `varying float vA; void main(){ gl_FragColor = vec4(0.72, 0.80, 0.94, vA); }`,
    }));
    vs.frustumCulled = false; scene.add(vs);
  }
  const port = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.12, 8, 96), new THREE.MeshBasicMaterial({ color: 0x4DA3FF, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  port.position.set(BOX.x, -4, 30); port.rotation.y = Math.PI / 2; scene.add(port);
  const vendorNode = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(12, 1)), new THREE.LineBasicMaterial({ color: 0x8A93A6, transparent: true, opacity: 0, depthWrite: false }));
  vendorNode.position.set(236, 2, 30); scene.add(vendorNode);

  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const sm = (k) => k * k * (3 - 2 * k);
  let lastDt = 1 / 60, dial = 0.5, burst = 0, paused = false;

  // ---------- Apex log store: logs compacting into encrypted blocks ----------
  const ST = { cols: 5, rows: 4, layers: 6, s: 5.8, x: -44, z: -96, y: -BOX.y };
  const SN = ST.cols * ST.rows * ST.layers;
  const storeU = { uVis: { value: 0 } };
  const storeGeo = new THREE.BoxGeometry(5.1, 2.7, 5.1);
  const aEnc = new THREE.InstancedBufferAttribute(new Float32Array(SN), 1);
  const aSA = new THREE.InstancedBufferAttribute(new Float32Array(SN), 1);
  storeGeo.setAttribute('aEnc', aEnc); storeGeo.setAttribute('aSA', aSA);
  const store = new THREE.InstancedMesh(storeGeo, new THREE.ShaderMaterial({
    uniforms: storeU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `attribute float aEnc; attribute float aSA; varying vec2 vUv; varying float vE; varying float vA;
      void main(){ vUv = uv; vE = aEnc; vA = aSA; gl_Position = projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0); }`,
    fragmentShader: `uniform float uVis; varying vec2 vUv; varying float vE; varying float vA;
      void main(){
        float d = min(min(vUv.x, 1.0-vUv.x), min(vUv.y, 1.0-vUv.y));
        float edge = 1.0 - smoothstep(0.0, 0.05, d);
        float row = floor(vUv.y*7.0);
        float len = 0.35 + 0.5*fract(sin(row*12.9898)*43758.5);
        float txt = step(0.45, fract(vUv.y*7.0))*step(0.12, vUv.x)*step(vUv.x, len);
        float n = fract(sin(dot(floor(vUv*9.0), vec2(12.9898,78.233)))*43758.5453);
        vec3 plain = vec3(0.72,0.80,0.94); vec3 blue = vec3(0.30,0.64,1.0);
        vec3 col = mix(plain*txt*0.22, blue*step(0.55,n)*0.32, vE) + mix(plain, blue, vE)*edge*0.85;
        gl_FragColor = vec4(col, (0.25 + edge*0.75)*vA*uVis);
      }`,
  }), SN);
  store.frustumCulled = false; store.visible = false; scene.add(store);
  const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p3 = new V3(), _s3 = new V3();
  let storeP = 0, storeShown = 0;
  function updateStore() {
    store.visible = rig.store > 0.01; if (!store.visible) return;
    storeShown += (storeP - storeShown) * (still ? 1 : 1 - Math.exp(-lastDt * 5));
    const build = clamp01(storeShown / 0.6), encP = clamp01((storeShown - 0.62) / 0.32);
    for (let i = 0; i < SN; i++) {
      const layer = Math.floor(i / (ST.cols * ST.rows)), r = i % (ST.cols * ST.rows), row = Math.floor(r / ST.cols), col = r % ST.cols;
      const k = clamp01((build * (SN + 12) - i) / 12), e = sm(k);
      const enc = clamp01((encP * (SN + 16) - i) / 16);
      _p3.set(ST.x + (col - 2) * ST.s, ST.y + 1.5 + layer * 3.1 + (1 - e) * 26, ST.z + (row - 1.5) * ST.s);
      _s3.set(1.9 - 0.9 * e, 0.12 + 0.88 * e, 1.9 - 0.9 * e);
      _m4.compose(_p3, _q, _s3); store.setMatrixAt(i, _m4);
      aEnc.array[i] = enc; aSA.array[i] = k;
    }
    store.instanceMatrix.needsUpdate = true; aEnc.needsUpdate = true; aSA.needsUpdate = true;
  }

  // ---------- Apex memory: versioned snapshots ----------
  const mem = new THREE.Group(); mem.position.set(50, 0, -100); scene.add(mem);
  const memRings = [];
  for (let i = 0; i < 7; i++) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(8, 0.07, 8, 160), new THREE.MeshBasicMaterial({ color: 0x4DA3FF, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.rotation.x = Math.PI / 2; m.position.y = -18 + i * 6; mem.add(m); memRings.push(m);
  }
  const memGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0x4DA3FF, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  memGlow.scale.set(22, 22, 1); mem.add(memGlow);
  const memSpine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(0, -22, 0), new V3(0, 22, 0)]), new THREE.LineBasicMaterial({ color: 0x9cc8ff, transparent: true, opacity: 0, depthWrite: false }));
  mem.add(memSpine);
  let memCur = 6, memPos = 6;
  function updateMemory() {
    mem.visible = rig.memory > 0.01; if (!mem.visible) return;
    memPos += (memCur - memPos) * (still ? 1 : 1 - Math.exp(-lastDt * 3));
    memRings.forEach((m, i) => {
      const d = Math.max(0, 1 - Math.abs(i - memPos));
      m.material.opacity = rig.memory * ((i <= memCur ? 0.22 : 0.06) + 0.75 * d);
      m.scale.setScalar(1 + 0.14 * d);
    });
    memGlow.position.y = -18 + memPos * 6; memGlow.material.opacity = rig.memory * 0.55;
    memSpine.material.opacity = rig.memory * 0.25;
  }

  // ---------- Integration ports on the boundary wall ----------
  const ports = [];
  for (let i = 0; i < 5; i++) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(3, 0.1, 8, 96), new THREE.MeshBasicMaterial({ color: 0x9cc8ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.position.set(BOX.x, -6, 96 + i * 16); m.rotation.y = Math.PI / 2; scene.add(m); ports.push(m);
  }

  // ---------- Graphs (dependency graph, founder stack) ----------
  const graphs = {};
  const WHITE = new THREE.Color(1, 1, 1);
  const GC = { fail: new THREE.Color(SEV.critical), down: new THREE.Color(SEV.high), origin: new THREE.Color(SEV.critical), hl: new THREE.Color(0x4DA3FF) };
  function defineGraph(name, spec) {
    if (graphs[name]) return graphs[name];
    const g = new THREE.Group(); g.position.set(...spec.center); scene.add(g);
    const inner = new THREE.Group(); g.add(inner);
    const nodes = spec.nodes.map((n) => {
      const col = new THREE.Color(n.color || 0xb8cdf0);
      const mk = () => new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: col.clone(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
      const halo = mk(), core = mk();
      halo.position.set(...n.p); core.position.set(...n.p); core.scale.set(1.8, 1.8, 1);
      inner.add(halo, core);
      return { id: n.id, p: new V3(...n.p), base: col, halo, core, cur: col.clone(), state: null, size: n.size || 1 };
    });
    const idx = Object.fromEntries(nodes.map((n, i) => [n.id, i]));
    const E = spec.edges.map(([a, b]) => [idx[a], idx[b]]).filter(([a, b]) => a !== undefined && b !== undefined);
    const ep = new Float32Array(E.length * 6), ec = new Float32Array(E.length * 6);
    E.forEach(([a, b], i) => { nodes[a].p.toArray(ep, i * 6); nodes[b].p.toArray(ep, i * 6 + 3); });
    const eg = new THREE.BufferGeometry();
    eg.setAttribute('position', new THREE.BufferAttribute(ep, 3)); eg.setAttribute('color', new THREE.BufferAttribute(ec, 3));
    const edges = new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending }));
    inner.add(edges);
    const G = { name, g, inner, nodes, E, edges, ec, vis: 0, hl: null, spin: spec.spin ?? 0.05 };
    g.visible = false; graphs[name] = G; return G;
  }
  function updateGraphs() {
    const dt = still ? 10 : lastDt;
    for (const k in graphs) {
      const G = graphs[k];
      const tv = (STATIONS[station] || {}).graph === k ? 1 : 0;
      G.vis += (tv - G.vis) * (1 - Math.exp(-dt * 2.4));
      G.g.visible = G.vis > 0.01; if (!G.g.visible) continue;
      if (!still) G.inner.rotation.y += dt * G.spin;
      const near = new Set();
      if (G.hl !== null) G.E.forEach(([a, b]) => { if (G.nodes[a].id === G.hl) near.add(b); if (G.nodes[b].id === G.hl) near.add(a); });
      G.nodes.forEach((n, i) => {
        const target = n.state ? GC[n.state] : (G.hl === n.id ? GC.hl : n.base);
        n.cur.lerp(target, 1 - Math.exp(-dt * 6));
        const dim = G.hl !== null && G.hl !== n.id && !near.has(i) ? 0.3 : 1;
        const pul = n.state === 'origin' ? 1 + 0.3 * Math.sin(time * 5) : 1;
        const big = (G.hl === n.id ? 1.45 : 1) * (n.state === 'origin' ? 1.6 : 1) * n.size;
        n.halo.material.color.copy(n.cur); n.core.material.color.copy(n.cur).lerp(WHITE, 0.5);
        n.halo.material.opacity = 0.6 * G.vis * dim; n.core.material.opacity = G.vis * dim;
        const s = 11 * big * pul; n.halo.scale.set(s, s, 1); n.core.scale.set(2.8 * big, 2.8 * big, 1);
      });
      G.E.forEach(([a, b], i) => {
        const A = G.nodes[a], B = G.nodes[b];
        let c = [0.34, 0.44, 0.6];
        if (A.state && B.state) c = [0.9, 0.3, 0.34];
        else if (G.hl !== null && (A.id === G.hl || B.id === G.hl)) c = [0.35, 0.68, 1.0];
        else if (G.hl !== null) c = [0.08, 0.1, 0.14];
        for (let j = 0; j < 2; j++) { G.ec[i * 6 + j * 3] = c[0]; G.ec[i * 6 + j * 3 + 1] = c[1]; G.ec[i * 6 + j * 3 + 2] = c[2]; }
      });
      G.edges.geometry.attributes.color.needsUpdate = true;
      G.edges.material.opacity = G.vis;
    }
  }

  // ---------- Docs: command constellation ----------
  const consG = new THREE.Group(); consG.position.set(0, -220, 0); consG.visible = false; scene.add(consG);
  let cons = null;
  const CC = { oss: new THREE.Color(0xc2dcff), apex: new THREE.Color(0x6f8fbf), learned: new THREE.Color(0x4DA3FF) };
  function defineConstellation(spec) {
    while (consG.children.length) { const c = consG.children.pop(); c.geometry && c.geometry.dispose(); }
    const mk = (col, o) => new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: col.clone(), transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending }));
    const nodes = spec.nodes.map((n) => {
      const apex = n.layer === 'apex';
      const p = new V3(...n.p);
      if (apex) p.z -= 8; // preview plane sits behind the live layer
      const size = n.kind === 'engine' ? 3.4 : n.kind === 'cmd' ? 1.35 : 0.55;
      const col = (apex ? CC.apex : CC.oss).clone();
      const halo = mk(col, 0), core = mk(col.clone().lerp(WHITE, apex ? 0.2 : 0.6), 0), ring = mk(CC.learned, 0);
      halo.position.copy(p); core.position.copy(p); ring.position.copy(p);
      consG.add(halo, core, ring);
      let wire = null;
      if (apex && n.kind !== 'flag') {
        wire = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.OctahedronGeometry(size * 1.25, n.kind === 'engine' ? 1 : 0)), new THREE.LineBasicMaterial({ color: 0x8fb3e0, transparent: true, opacity: 0, depthWrite: false }));
        wire.position.copy(p); consG.add(wire);
      }
      let orbitRing = null;
      if (n.kind === 'engine') {
        orbitRing = new THREE.Mesh(new THREE.TorusGeometry(6.5, 0.06, 6, 120), new THREE.MeshBasicMaterial({ color: apex ? 0x6f8fbf : 0x4DA3FF, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
        orbitRing.position.copy(p); orbitRing.rotation.x = Math.PI / 2.3; consG.add(orbitRing);
      }
      return { id: n.id, kind: n.kind, apex, p, cur: p.clone(), size, col, halo, core, ring, wire, orbitRing, m: 1, tm: 1, learned: false, sel: false, a: 0 };
    });
    const idx = new Map(nodes.map((n, i) => [n.id, i]));
    const E = spec.edges.map(([a, b, k]) => [idx.get(a), idx.get(b), k]).filter(([a, b]) => a !== undefined && b !== undefined);
    const eg = new THREE.BufferGeometry();
    eg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(E.length * 6), 3));
    eg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(E.length * 6), 3));
    const lines = new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending }));
    lines.frustumCulled = false; consG.add(lines);
    cons = { nodes, idx, E, eg, vis: 0 };
  }
  const _cl = new V3(), _dir = new V3();
  function updateCons() {
    if (!cons) { consG.visible = false; return; }
    const dt = still ? 10 : lastDt;
    cons.vis += (rig.cons - cons.vis) * (1 - Math.exp(-dt * 3));
    consG.visible = cons.vis > 0.01; if (!consG.visible) return;
    _cl.copy(camera.position).sub(consG.position);
    const k = 1 - Math.exp(-dt * 5);
    cons.nodes.forEach((n) => {
      n.m += (n.tm - n.m) * k;
      _dir.subVectors(_cl, n.p).normalize();
      n.cur.copy(n.p).addScaledVector(_dir, Math.max(0, n.m - 1) * 7);
      const dist = _cl.distanceTo(n.cur);
      const near = n.kind === 'flag' ? 1 - sm(clamp01((dist - 34) / 46)) : 1; // flags appear as the camera approaches
      const lvl = n.m < 1 ? 0.1 + 0.9 * n.m : 1;
      n.a = cons.vis * near * lvl;
      const big = (n.sel ? 1.7 : 1) * (n.m > 1 ? 1 + 0.35 * (n.m - 1) : 1);
      const tint = n.learned ? CC.learned : n.col;
      n.halo.material.color.lerp(tint, k); n.halo.position.copy(n.cur); n.core.position.copy(n.cur); n.ring.position.copy(n.cur);
      n.halo.material.opacity = n.a * (n.apex ? 0.35 : 0.6);
      n.core.material.opacity = n.a * (n.apex ? 0.45 : 1);
      const hs = n.size * 6.5 * big; n.halo.scale.set(hs, hs, 1);
      const cs = n.size * 1.5 * big; n.core.scale.set(cs, cs, 1);
      const rs = n.size * 11 * big; n.ring.scale.set(rs, rs, 1);
      n.ring.material.opacity = n.learned ? n.a * 0.28 : 0;
      if (n.wire) { n.wire.position.copy(n.cur); n.wire.material.opacity = n.a * 0.75; n.wire.rotation.y = time * 0.25; n.wire.rotation.x = time * 0.12; }
      if (n.orbitRing) { n.orbitRing.material.opacity = n.a * 0.4; n.orbitRing.rotation.z = time * 0.05; }
    });
    const pos = cons.eg.attributes.position.array, col = cons.eg.attributes.color.array;
    cons.E.forEach(([a, b, kind], i) => {
      const A = cons.nodes[a], B = cons.nodes[b];
      A.cur.toArray(pos, i * 6); B.cur.toArray(pos, i * 6 + 3);
      const w = Math.min(A.a, B.a) * (kind === 'rel' ? 0.7 : kind === 'orbit' ? 0.22 : 0.35) * (A.apex || B.apex ? 0.55 : 1);
      const hl = A.sel || B.sel ? 1.8 : 1;
      const c = A.apex && B.apex ? [0.45, 0.58, 0.8] : [0.45, 0.68, 1];
      for (let j = 0; j < 2; j++) { col[i * 6 + j * 3] = c[0] * w * hl; col[i * 6 + j * 3 + 1] = c[1] * w * hl; col[i * 6 + j * 3 + 2] = c[2] * w * hl; }
    });
    cons.eg.attributes.position.needsUpdate = true; cons.eg.attributes.color.needsUpdate = true;
  }

  // ---------- Docs: pipeline corridor ----------
  const corG = new THREE.Group(); corG.position.set(260, -220, 0); corG.visible = false; scene.add(corG);
  let cor = null;
  const CORZ = (i) => 120 - i * 34;
  function defineCorridor(stages) {
    while (corG.children.length) { const c = corG.children.pop(); c.geometry && c.geometry.dispose(); }
    const rings = stages.map((s, i) => {
      const outer = new THREE.Mesh(new THREE.TorusGeometry(10, 0.09, 8, 160), new THREE.MeshBasicMaterial({ color: s.apex ? 0x6f8fbf : 0x9cc8ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
      const inner = new THREE.Mesh(new THREE.TorusGeometry(7.4, 0.04, 6, 120), outer.material.clone());
      outer.position.z = inner.position.z = CORZ(i);
      corG.add(outer, inner);
      let wire = null;
      if (s.apex) { wire = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.TorusGeometry(10, 0.6, 4, 24)), new THREE.LineBasicMaterial({ color: 0x8fb3e0, transparent: true, opacity: 0, depthWrite: false })); wire.position.z = CORZ(i); corG.add(wire); }
      return { id: s.id, outer, inner, wire, apex: !!s.apex, h: 0, th: 0 };
    });
    const spine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(0, -11, CORZ(0) + 20), new V3(0, -11, CORZ(stages.length - 1) - 20)]), new THREE.LineBasicMaterial({ color: 0x3a5a8c, transparent: true, opacity: 0, depthWrite: false }));
    corG.add(spine);
    const lp = [];
    [-6, -2, 2, 6].forEach((x) => lp.push(x, 0, CORZ(1) + 6, x, 0, CORZ(3) - 6));
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
    const lanes = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x4DA3FF, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    corG.add(lanes);
    const PN = 360, pp = new Float32Array(PN * 3), seed = new Float32Array(PN * 3);
    for (let i = 0; i < PN; i++) { seed[i * 3] = Math.random(); seed[i * 3 + 1] = (Math.random() - 0.5) * 12; seed[i * 3 + 2] = (Math.random() - 0.5) * 12; }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
    const parts = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xb8cdf0, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    parts.frustumCulled = false; corG.add(parts);
    cor = { rings, spine, lanes, tLanes: 0, laneV: 0, parts, seed, n: stages.length, vis: 0 };
  }
  function updateCor() {
    if (!cor) { corG.visible = false; return; }
    const dt = still ? 10 : lastDt;
    cor.vis += (rig.corridor - cor.vis) * (1 - Math.exp(-dt * 3));
    corG.visible = cor.vis > 0.01; if (!corG.visible) return;
    const k = 1 - Math.exp(-dt * 5);
    cor.rings.forEach((r) => {
      r.h += (r.th - r.h) * k;
      const base = r.apex ? 0.22 : 0.4;
      r.outer.material.opacity = cor.vis * (base + 0.6 * r.h);
      r.inner.material.opacity = cor.vis * (0.12 + 0.5 * r.h);
      r.outer.material.color.setHex(r.h > 0.5 ? 0x4DA3FF : r.apex ? 0x6f8fbf : 0x9cc8ff);
      const s = 1 + 0.12 * r.h; r.outer.scale.set(s, s, 1);
      r.outer.rotation.z = time * 0.1;
      if (r.wire) r.wire.material.opacity = cor.vis * (0.15 + 0.4 * r.h);
    });
    cor.spine.material.opacity = cor.vis * 0.4;
    cor.laneV += (cor.tLanes - cor.laneV) * k;
    cor.lanes.material.opacity = cor.vis * cor.laneV * 0.9;
    const len = CORZ(0) - CORZ(cor.n - 1) + 40, arr = cor.parts.geometry.attributes.position.array;
    for (let i = 0; i < arr.length / 3; i++) {
      const t = (cor.seed[i * 3] + time * 0.03 * (1 + cor.laneV)) % 1;
      arr[i * 3] = cor.seed[i * 3 + 1] * (0.4 + 0.6 * Math.abs(Math.sin(t * 9)));
      arr[i * 3 + 1] = cor.seed[i * 3 + 2] * (0.4 + 0.6 * Math.abs(Math.cos(t * 7)));
      arr[i * 3 + 2] = CORZ(0) + 20 - t * len;
    }
    cor.parts.geometry.attributes.position.needsUpdate = true;
    cor.parts.material.opacity = cor.vis * 0.55;
  }

  // ---------- Camera rig ----------
  const rig = {
    pos: new V3(), look: new V3(), vPos: new V3(), vLook: new V3(),
    tPos: new V3(), tLook: new V3(),
    fov: 44, vFov: 0, tFov: 44, shift: 0, vShift: 0, tShift: 0,
    dolly: 0, tDolly: 0, depth: 0, tDepth: 0,
    boundary: 0.1, tBoundary: 0.1, beam: 1, tBeam: 1, bokeh: 1, tBokeh: 1,
    fault: 0, tFault: 0, speed: 1, tSpeed: 1, vendor: 0, tVendor: 0, forward: 1, tForward: 1,
    oYaw: 0, tOYaw: 0, oPitch: 0, tOPitch: 0, zoom: 1, tZoom: 1, store: 0, tStore: 0, memory: 0, tMemory: 0, ports: 0, tPorts: 0,
    cons: 0, tCons: 0, corridor: 0, tCorridor: 0,
    ptr: new THREE.Vector2(), tPtr: new THREE.Vector2(),
  };
  let station = null;
  const W = 1.9; // spring frequency — eased in and out, never linear
  const springV = (p, v, t, dt) => {
    v.x += (W * W * (t.x - p.x) - 2 * W * v.x) * dt; v.y += (W * W * (t.y - p.y) - 2 * W * v.y) * dt; v.z += (W * W * (t.z - p.z) - 2 * W * v.z) * dt;
    p.addScaledVector(v, dt);
  };
  const springS = (k, dt) => { rig['v' + k[0].toUpperCase() + k.slice(1)] += (W * W * (rig['t' + k[0].toUpperCase() + k.slice(1)] - rig[k]) - 2 * W * rig['v' + k[0].toUpperCase() + k.slice(1)]) * dt; rig[k] += rig['v' + k[0].toUpperCase() + k.slice(1)] * dt; };
  const ease = (a, b, dt, k) => a + (b - a) * (1 - Math.exp(-dt * k));

  function snap() {
    rig.pos.copy(rig.tPos); rig.look.copy(rig.tLook); rig.vPos.set(0, 0, 0); rig.vLook.set(0, 0, 0);
    rig.fov = rig.tFov; rig.shift = rig.tShift; rig.vFov = rig.vShift = 0;
    rig.dolly = rig.tDolly; rig.depth = rig.tDepth; rig.boundary = rig.tBoundary; rig.beam = rig.tBeam; rig.bokeh = rig.tBokeh;
    rig.fault = rig.tFault; rig.speed = rig.tSpeed; rig.vendor = rig.tVendor; rig.forward = rig.tForward;
    rig.oYaw = rig.tOYaw; rig.oPitch = rig.tOPitch; rig.zoom = rig.tZoom; rig.store = rig.tStore; rig.memory = rig.tMemory; rig.ports = rig.tPorts;
    rig.cons = rig.tCons; rig.corridor = rig.tCorridor;
  }

  let vw = 1, vh = 1;
  const _f = new V3(), _r = new V3(), _u = new V3(), UP = new V3(0, 1, 0);
  const _off = new V3(), _base = new V3(), _ax = new V3();
  function compose() {
    _off.subVectors(rig.pos, rig.look).applyAxisAngle(UP, rig.oYaw);
    _ax.crossVectors(UP, _off).normalize();
    _off.applyAxisAngle(_ax, rig.oPitch).multiplyScalar(rig.zoom);
    _base.copy(rig.look).add(_off);
    _f.subVectors(rig.look, _base).normalize();
    _r.crossVectors(_f, UP).normalize();
    _u.crossVectors(_r, _f);
    const par = still ? 0 : 2.6;
    camera.position.copy(_base).addScaledVector(_f, rig.depth * rig.dolly)
      .addScaledVector(_r, rig.ptr.x * par).addScaledVector(_u, rig.ptr.y * par * 0.6);
    camera.lookAt(rig.look);
    const asp = vw / vh;
    let fov = rig.fov;
    if (asp < 1.25) fov = Math.min(2 * Math.atan(Math.tan(fov * Math.PI / 360) * 1.25 / asp) * 180 / Math.PI, 82);
    camera.fov = fov; camera.aspect = asp;
    const sh = vw < 900 ? 0 : rig.shift;
    if (Math.abs(sh) > 0.0005) camera.setViewOffset(vw, vh, -sh * vw, 0, vw, vh); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }

  function applyEmphasis() {
    edges.material.opacity = 0.06 + rig.boundary * 0.5;
    gridMat.opacity = 0.05 + rig.boundary * 0.1;
    ceilMat.opacity = rig.boundary * 0.08;
    beamU.uI.value = rig.beam * (0.75 + dial * 0.5) + burst * 1.6;
    if (ticksRef) ticksRef.rotation.z = (dial - 0.5) * 0.9 + burst * 0.4;
    storeU.uVis.value = rig.store;
    ports.forEach((m, i) => { m.material.opacity = rig.ports * (0.5 + 0.4 * Math.sin(time * 2 + i)); });
    bokehU.uA.value = rig.bokeh * 0.12;
    streamU.uFault.value = rig.fault;
    vendU.uVis.value = rig.vendor; vendU.uForward.value = rig.forward;
    port.material.opacity = rig.vendor * 0.9;
    vendorNode.material.opacity = rig.vendor * 0.5;
    vendorNode.rotation.y = time * 0.08; vendorNode.rotation.x = time * 0.05;
  }

  // ---------- Loop ----------
  let time = still ? 46 : 0, intro = still ? 1 : 0, speed = 1, raf = 0, last = 0, alive = true, hidden = document.hidden;
  const frameCbs = new Set();
  const pulse = (t) => {
    incSprites.forEach(({ halo, s, i }) => { const k = 1 + Math.sin(t * 1.6 + i * 1.7) * 0.08; halo.scale.set(s * k, s * k, 1); });
  };
  function step(dt) {
    rig.speed = ease(rig.speed, rig.tSpeed, dt, 1.4);
    rig.fault = ease(rig.fault, rig.tFault, dt, 2.5);
    rig.vendor = ease(rig.vendor, rig.tVendor, dt, 2);
    rig.forward = ease(rig.forward, rig.tForward, dt, 3);
    rig.oYaw = ease(rig.oYaw, rig.tOYaw, dt, 5); rig.oPitch = ease(rig.oPitch, rig.tOPitch, dt, 5); rig.zoom = ease(rig.zoom, rig.tZoom, dt, 5);
    rig.store = ease(rig.store, rig.tStore, dt, 2); rig.memory = ease(rig.memory, rig.tMemory, dt, 2); rig.ports = ease(rig.ports, rig.tPorts, dt, 2);
    rig.cons = ease(rig.cons, rig.tCons, dt, 2.5); rig.corridor = ease(rig.corridor, rig.tCorridor, dt, 2.5);
    burst *= Math.exp(-dt * 1.6);
    time += dt * speed * rig.speed;
    intro = Math.min(1, intro + dt / 2.8);
    springV(rig.pos, rig.vPos, rig.tPos, dt);
    springV(rig.look, rig.vLook, rig.tLook, dt);
    springS('fov', dt); springS('shift', dt);
    rig.dolly = ease(rig.dolly, rig.tDolly, dt, 3);
    rig.depth = ease(rig.depth, rig.tDepth, dt, 4);
    rig.boundary = ease(rig.boundary, rig.tBoundary, dt, 1.6);
    rig.beam = ease(rig.beam, rig.tBeam, dt, 2);
    rig.bokeh = ease(rig.bokeh, rig.tBokeh, dt, 2);
    rig.ptr.x = ease(rig.ptr.x, rig.tPtr.x, dt, 2.5); rig.ptr.y = ease(rig.ptr.y, rig.tPtr.y, dt, 2.5);
  }
  function updateUniforms() {
    const e = (x) => x * x * (3 - 2 * x);
    streamU.uTime.value = time; bokehU.uTime.value = time; lensU.uTime.value = time; vendU.uTime.value = time;
    streamU.uIntro.value = e(Math.min(1, intro * 1.4));
    lensU.uIntro.value = e(Math.min(1, intro * 1.8));
    lensParts.forEach((m) => {
      const k = e(Math.max(0, Math.min(1, (intro * 2.2 - m.userData.delay * 2) / 1.1)));
      m.scale.setScalar(0.86 + 0.14 * k);
      m.material.opacity = m.userData.base * k;
    });
    pulse(time);
    applyEmphasis();
    updateStore(); updateMemory(); updateGraphs(); updateCons(); updateCor();
  }
  function render() {
    updateUniforms(); compose();
    renderer.render(scene, camera);
    frameCbs.forEach((cb) => cb());
  }
  function loop(now) {
    if (!alive) return;
    raf = requestAnimationFrame(loop);
    if (hidden || paused) { last = now; return; }
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    lastDt = dt; step(dt); render();
  }

  function resize() {
    const r = canvas.getBoundingClientRect();
    vw = Math.max(1, r.width); vh = Math.max(1, r.height);
    renderer.setSize(vw, vh, false);
    bokehU.uPix.value = renderer.getPixelRatio();
    if (still) render();
  }
  const ro = new ResizeObserver(resize); ro.observe(canvas);
  const onVis = () => { hidden = document.hidden; };
  document.addEventListener('visibilitychange', onVis);
  const onPtr = (e) => { if (e.pointerType === 'touch') return; rig.tPtr.set((e.clientX / innerWidth) * 2 - 1, -((e.clientY / innerHeight) * 2 - 1)); };
  addEventListener('pointermove', onPtr, { passive: true });

  function goTo(name, o = {}) {
    const s = STATIONS[name]; if (!s || (name === station && !o.force)) return;
    const first = station === null; station = name;
    rig.tPos.set(...s.pos); rig.tLook.set(...s.look); rig.tFov = s.fov; rig.tShift = s.shift || 0;
    rig.tDolly = s.dolly || 0; rig.tBoundary = s.boundary ?? 0.1; rig.tBeam = s.beam ?? 1; rig.tBokeh = s.bokeh ?? 0;
    rig.tFault = s.fault ?? 0; rig.tSpeed = s.speed ?? 1; rig.tVendor = s.vendor ?? 0;
    rig.tStore = s.store ?? 0; rig.tMemory = s.memory ?? 0; rig.tPorts = s.ports ?? 0;
    rig.tCons = s.cons ?? 0; rig.tCorridor = s.corridor ?? 0;
    if (!o.keepOrbit) { rig.tOYaw = 0; rig.tOPitch = 0; rig.tZoom = 1; }
    if (first || o.instant) { snap(); if (still) render(); return; }
    if (still) {
      // reduced motion / static tier: no camera travel, opacity crossfade only
      canvas.style.transition = 'opacity .45s ease';
      canvas.style.opacity = '0';
      setTimeout(() => { snap(); render(); canvas.style.opacity = '1'; }, 460);
    }
  }

  resize();
  goTo(opts.station || 'hero');
  render();
  if (still) render(); else raf = requestAnimationFrame(loop);

  return {
    tier, still, stations: STATIONS, anchors: ANCHORS,
    get station() { return station; },
    goTo,
    setDepth(v) { rig.tDepth = Math.max(0, Math.min(1, v)); if (still) { rig.depth = rig.tDepth; } },
    setFault(v) { rig.tFault = v; if (still) { rig.fault = v; render(); } },
    setForward(v) { rig.tForward = v; if (still) { rig.forward = v; render(); } },
    renderNow(n = 1) { for (let i = 0; i < n; i++) { time += 1 / 60; lastDt = 1 / 60; step(1 / 60); updateUniforms(); } render(); },
    setQuiet(v) { rig.tSpeed = v ? 0.12 : 1; },
    orbit(dx, dy) { rig.tOYaw -= dx * 0.006; rig.tOPitch = Math.max(-0.8, Math.min(0.8, rig.tOPitch + dy * 0.004)); if (still) { rig.oYaw = rig.tOYaw; rig.oPitch = rig.tOPitch; render(); } },
    zoomBy(f) { rig.tZoom = Math.max(0.45, Math.min(1.8, rig.tZoom * f)); if (still) { rig.zoom = rig.tZoom; render(); } },
    resetOrbit() { rig.tOYaw = 0; rig.tOPitch = 0; rig.tZoom = 1; if (still) { snap(); render(); } },
    setStore(p) { storeP = clamp01(p); if (still) render(); },
    setMemory(i) { memCur = Math.max(0, Math.min(6, i)); if (still) render(); },
    setDial(v) { dial = clamp01(v); if (still) render(); },
    burst() { burst = 1; },
    defineGraph(name, spec) { defineGraph(name, spec); if (still) render(); },
    setPaused(v) { paused = !!v; if (!v) last = 0; },
    defineConstellation(spec) { defineConstellation(spec); if (still) render(); },
    consState({ match, learned, sel } = {}) {
      if (!cons) return;
      cons.nodes.forEach((n) => {
        if (match !== undefined) n.tm = match === null ? 1 : (match[n.id] ?? (n.kind === 'flag' ? 1 : 0));
        if (learned) n.learned = learned.has(n.id);
        if (sel !== undefined) n.sel = n.id === sel;
      });
      if (still) { cons.nodes.forEach((n) => { n.m = n.tm; }); render(); }
    },
    consProject() {
      if (!cons || !consG.visible) return [];
      consG.updateMatrixWorld(true);
      return cons.nodes.map((n) => { const v = n.cur.clone().add(consG.position).project(camera); return { id: n.id, kind: n.kind, apex: n.apex, a: n.a, x: (v.x * 0.5 + 0.5) * vw, y: (-v.y * 0.5 + 0.5) * vh, visible: v.z < 1 && v.z > -1 && n.a > 0.15 }; });
    },
    consNode(id) { if (!cons) return null; const n = cons.nodes[cons.idx.get(id)]; return n ? n.p.clone().add(consG.position).toArray() : null; },
    defineCorridor(stages) { defineCorridor(stages); if (still) render(); },
    corridorHighlight(ids, lanes) { if (!cor) return; const s = new Set(ids || []); cor.rings.forEach((r) => { r.th = s.has(r.id) ? 1 : 0; if (still) r.h = r.th; }); cor.tLanes = lanes ? 1 : 0; if (still) { cor.laneV = cor.tLanes; render(); } },
    corridorView(i) {
      const z = i === null || i === undefined ? null : CORZ(i);
      const c = corG.position;
      if (z === null) this.flyTo({ pos: [c.x + 92, c.y + 46, c.z + 130], look: [c.x, c.y, c.z - 10], fov: 44, shift: 0.18, corridor: 1 });
      else this.flyTo({ pos: [c.x + 22, c.y + 10, c.z + z + 34], look: [c.x, c.y, c.z + z - 8], fov: 50, shift: 0.22, corridor: 1 });
    },
    flyTo(o) {
      station = 'custom:' + Math.random();
      rig.tPos.set(...o.pos); rig.tLook.set(...o.look); rig.tFov = o.fov || 44; rig.tShift = o.shift || 0; rig.tDolly = 0;
      rig.tBoundary = o.boundary ?? 0.04; rig.tBeam = o.beam ?? 0.3; rig.tBokeh = 0; rig.tFault = 0; rig.tSpeed = 1; rig.tVendor = 0; rig.tStore = 0; rig.tMemory = 0; rig.tPorts = 0;
      rig.tCons = o.cons ?? 0; rig.tCorridor = o.corridor ?? 0;
      if (!o.keepOrbit) { rig.tOYaw = 0; rig.tOPitch = 0; rig.tZoom = 1; }
      if (o.instant || still) { snap(); render(); }
    },
    graphProject(name) {
      const G = graphs[name]; if (!G) return [];
      G.g.updateMatrixWorld(true);
      return G.nodes.map((n) => { const v = n.p.clone().applyMatrix4(G.inner.matrixWorld).project(camera); return { id: n.id, x: (v.x * 0.5 + 0.5) * vw, y: (-v.y * 0.5 + 0.5) * vh, z: v.z, visible: v.z < 1 && v.z > -1 && G.vis > 0.4 }; });
    },
    graphHighlight(name, id) { const G = graphs[name]; if (G) { G.hl = id; if (still) render(); } },
    graphState(name, states) { const G = graphs[name]; if (!G) return; G.nodes.forEach((n) => { n.state = states[n.id] || null; }); if (still) render(); },
    setSpeed(v) { speed = v; },
    project(p) {
      const v = new V3(...p).project(camera);
      return { x: (v.x * 0.5 + 0.5) * vw, y: (-v.y * 0.5 + 0.5) * vh, visible: v.z < 1 && v.z > -1 };
    },
    onFrame(cb) { frameCbs.add(cb); if (still) cb(); return () => frameCbs.delete(cb); },
    dispose() {
      alive = false; cancelAnimationFrame(raf); ro.disconnect();
      document.removeEventListener('visibilitychange', onVis); removeEventListener('pointermove', onPtr);
      renderer.dispose();
    },
  };
}
