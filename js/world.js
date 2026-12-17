/* The valley: real-looking mountains round a glacial lake, the sky, clouds, light and the water with its reflection.
   Everything the duck does not touch is here; the things on the shore and in the air are in valley.js. */
(function () {
  'use strict';
  if (!window.THREE) return;
  var T = THREE, PW = window.PW, clamp = PW.clamp, lerp = PW.lerp, smooth = PW.smooth;

  // ------------------------------------------------------------------ noise (CPU)
  function hsh(x, z) { var n = (Math.imul(x, 374761393) + Math.imul(z, 668265263)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
  function vn(x, z) {
    var ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
    fx = fx * fx * fx * (fx * (fx * 6 - 15) + 10); fz = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
    var a = hsh(ix, iz), b = hsh(ix + 1, iz), c = hsh(ix, iz + 1), d = hsh(ix + 1, iz + 1);
    return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
  }
  function fbm(x, z, o) { var s = 0, a = 0.5, n = 0; for (var i = 0; i < o; i++) { s += a * vn(x, z); n += a; var t = x * 1.6 + z * 1.2; z = z * 1.6 - x * 1.2; x = t; a *= 0.5; } return s / n; }
  function ridged(x, z, o) {
    var s = 0, a = 0.5, n = 0, w = 1;
    for (var i = 0; i < o; i++) { var r = 1 - Math.abs(2 * vn(x, z) - 1); r *= r; s += a * r * w; n += a; w = clamp(r * 1.6, 0.25, 1); var t = x * 1.62 + z * 1.18 + 7.3; z = z * 1.62 - x * 1.18 - 3.1; x = t; a *= 0.5; }
    return s / n;
  }

  // ------------------------------------------------------------------ the shape of the land
  var LAKE = { rx: 116, rz: 150 };
  function lakeR(th) { return 1 + 0.15 * Math.sin(2 * th + 1.1) + 0.09 * Math.sin(3 * th - 0.4) + 0.05 * Math.sin(5 * th + 2.0) + 0.025 * Math.sin(9 * th + 0.7); }
  /* metres inland from the water's edge (negative out on the lake) */
  function shoreD(x, z) {
    var ex = x / LAKE.rx, ez = z / LAKE.rz, r = Math.hypot(ex, ez), th = Math.atan2(ez, ex);
    var sc = Math.hypot(Math.cos(th) * LAKE.rx, Math.sin(th) * LAKE.rz);
    return (r - lakeR(th)) * sc;
  }
  PW.shoreD = shoreD;
  PW.shoreAt = function (th, off) { var R = lakeR(th), sc = Math.hypot(Math.cos(th) * LAKE.rx, Math.sin(th) * LAKE.rz), k = R + (off || 0) / sc; return { x: Math.cos(th) * LAKE.rx * k, z: Math.sin(th) * LAKE.rz * k }; };

  /* the line the lens flies in along: up the south-east valley to the duck by the statue. A river runs down that valley to the lake, and mountains stand either side of it. */
  PW.STATUE = { ts: -2.07, inland: 7.5, duck: -17.5 };
  var FLY = (function () {
    var st = PW.shoreAt(PW.STATUE.ts, PW.STATUE.inland), hm = PW.shoreAt(PW.STATUE.ts, PW.STATUE.duck);
    var az = Math.atan2(hm.x - st.x, -(hm.z - st.z)) - 4 * Math.PI / 180, hx = Math.sin(az), hz = -Math.cos(az);
    var f = { az: az * 180 / Math.PI, hx: hx, hz: hz, fx: hm.x + hx * 8.4, fz: hm.z + hz * 8.4, nx: hz, nz: -hx, Ls: 0 };
    for (var L = 20; L < 900; L += 2) if (shoreD(f.fx + hx * L, f.fz + hz * L) > 0) { f.Ls = L; break; }
    f.at = function (L, lat) { var m = meander(L) + (lat || 0); return { x: f.fx + hx * L + f.nx * m, z: f.fz + hz * L + f.nz * m }; };
    return f;
  })();
  function meander(L) { return 45 * Math.sin(L / 230) + 22 * Math.sin(L / 97 + 1.3); }
  PW.FLY = FLY;
  /* six mountains that stand either side of that valley only while the lens is flying up it */
  var FLANKS = [[2600, 1700, 1500, 1700], [2600, -1700, 1400, 1700], [1500, 1500, 1250, 1500], [1500, -1500, 1150, 1500], [3500, 2300, 1750, 2150], [3600, -2300, 1650, 2150]].map(function (q) {
    return [FLY.fx + FLY.hx * q[0] + FLY.nx * q[1], FLY.fz + FLY.hz * q[0] + FLY.nz * q[1], q[2], q[3]];
  });
  // name, x, z, height, reach
  var PEAKS = [[400, -6200, 2000, 5200], [-3500, -4900, 2050, 3900], [3900, -4500, 2150, 3700], [4700, 300, 1500, 3500], [-4800, 900, 1650, 3700],
    [-3200, 4900, 1050, 3200], [3400, 5400, 1150, 3300], [300, 9600, 1700, 4600], [-8200, -1800, 2300, 4600], [8300, -900, 2200, 4300],
    [-1500, -10200, 2900, 5000], [5200, -9300, 2600, 4600], [-7200, 6300, 1700, 4100], [7500, 6800, 1800, 4100], [-6800, -8200, 2500, 4400]];
  var GL = { x0: 30, z0: -130, len: 3500 };                       // the glacier comes down from the big peak to the north shore
  function glX(s) { return GL.x0 + 260 * s + 120 * Math.sin(s * 5.2); }
  function glW(s) { return 30 + 130 * s; }
  function mountains(x, z) {
    var wx = x + 520 * (vn(x / 2100 + 3.1, z / 2100 - 1.7) - 0.5), wz = z + 520 * (vn(x / 2100 - 8.2, z / 2100 + 5.5) - 0.5);
    var m4 = 0;
    for (var i = 0; i < PEAKS.length; i++) {
      var p = PEAKS[i], d = Math.hypot(wx - p[0], wz - p[1]) / p[3];
      if (d < 1) { var k = 1 - d, h = p[2] * (0.5 * Math.pow(k, 1.6) + 0.5 * k * k * k * k); m4 += h * h * h * h; }
    }
    var m = Math.pow(m4, 0.25);
    var r = ridged(wx / 2700, wz / 2700, 6), r2 = ridged(wx / 640 + 7.7, wz / 640 - 3.3, 5);
    var rad = Math.hypot(x, z), gate = smooth((z - 300) / 1700) * Math.exp(-(x * x) / (1000 * 1000));           // the valley opens to the south
    var base = 300 * smooth((rad - 420) / 2900) * (1 - 0.92 * gate) + 520 * smooth((rad - 5200) / 6000);
    return base + m * (0.52 + 0.95 * r) + (120 + 0.22 * m) * (r2 - 0.42) * smooth((rad - 300) / 1200) + 240 * (r - 0.3) * smooth((rad - 900) / 2500);
  }
  function H0(x, z) {
    var d = shoreD(x, z), h;
    if (d < 0) { var u = -d; h = -(0.11 * Math.min(u, 9) + 17 * smooth((u - 6) / 58)); }
    else {
      h = 0.1 * Math.min(d, 9) + 0.034 * Math.max(0, d - 9) * (1 - 0.5 * smooth((d - 100) / 300));
      h += (fbm(x / 23 + 4.4, z / 23 - 9.1, 3) - 0.5) * 2.4 * smooth((d - 6) / 34) + (fbm(x / 5.2, z / 5.2, 2) - 0.5) * 0.3 * smooth((d - 1.5) / 6);
      var w = smooth((d - 70) / 760); w *= Math.sqrt(w);
      if (w > 0) h += w * Math.max(0, mountains(x, z));
    }
    return h;
  }
  /* the glacier lies in a trough it has cut for itself: ground carved away along its line, ice filling the bottom, the old ground left standing as moraine either side */
  var _gl = [0, 0];
  function glEval(x, z, h) {
    _gl[0] = h; _gl[1] = 0;
    var s = (GL.z0 - z) / GL.len;
    if (s < -0.005 || s > 0.66) return _gl;
    var sc = clamp(s, 0, 1), cx = glX(sc), dxn = Math.abs(x - cx) / glW(sc);
    if (dxn > 2.4) return _gl;
    var ends = smooth((s + 0.005) / 0.007) * (1 - smooth((s - 0.5) / 0.16)), depth = (12 + 120 * sc) * ends;
    var hc = h - depth * (1 - smooth(dxn / 2.4));
    var top = H0(cx, z) - 0.45 * depth + (7.5 - 5.5 * dxn * dxn) * ends + (ridged(x / 22, z / 40, 3) - 0.4) * (2 + 12 * sc) * ends + (ridged(x / 6.5, z / 6.5, 2) - 0.45) * 2.4 * (1 - smooth(sc * 12)) * ends;
    _gl[1] = smooth((top - hc) / 2.5);
    _gl[0] = Math.max(hc, top);
    return _gl;
  }
  function H(x, z) { return glEval(x, z, H0(x, z))[0]; }
  function glacier(x, z) { return glEval(x, z, H0(x, z))[1]; }
  PW.landH = H; PW.glacierAt = glacier; PW.GL = GL; PW.glX = glX; PW.LAKE = LAKE;
  /* the lake is a lake: a breath of wind on it, nothing more */
  PW.waveY = function (x, z, t) { return 0.022 * Math.sin(x * 0.9 + t * 1.3) + 0.018 * Math.sin(z * 1.3 - t * 1.1 + x * 0.35) + 0.012 * Math.sin((x + z) * 2.1 + t * 2.0); };

  // ------------------------------------------------------------------ shared shader pieces
  var FOG = {
    uFogCol: { value: new T.Color() }, uFogSun: { value: new T.Color() }, uFogD: { value: 0.00006 }, uSunDir: { value: new T.Vector3(0.4, 0.8, 0.3) }
  };
  var AERIAL = [
    'uniform vec3 uFogCol; uniform vec3 uFogSun; uniform float uFogD; uniform vec3 uSunDir;',
    'vec3 aerial(vec3 c, vec3 wp) {',
    '  vec3 v = wp - cameraPosition; float d = length(v); v /= max(d, 0.001);',
    '  float h0 = max(cameraPosition.y, 0.0), h1 = max(wp.y, 0.0), dh = h1 - h0;',
    '  float avg = abs(dh) < 2.0 ? exp(-h0 / 1500.0) : 1500.0 * (exp(-h0 / 1500.0) - exp(-h1 / 1500.0)) / dh;',
    '  float f = 1.0 - exp(-d * uFogD * avg);',
    '  return mix(c, uFogCol + uFogSun * pow(max(dot(v, uSunDir), 0.0), 5.0), f);',
    '}'
  ].join('\n');
  var ENVU = { uTop: { value: new T.Color() }, uHor: { value: new T.Color() }, uGnd: { value: new T.Color() }, uSunCol: { value: new T.Color() }, uWaterC: { value: new T.Color() } };
  /* what a mirror sees here: sky above, a pale band of peaks at the horizon, dark land and water below */
  var ENVCOL = [
    'uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uGnd; uniform vec3 uSunCol; uniform vec3 uWaterC;',
    'vec3 envCol(vec3 r) {',
    '  vec3 sky = mix(uHor, uTop, pow(clamp(r.y, 0.0, 1.0), 0.45));',
    '  float ridge = 0.05 + 0.05 * sin(r.x * 9.0 + r.z * 5.0) + 0.03 * sin(r.z * 23.0 - r.x * 14.0);',
    '  vec3 peaks = mix(uGnd * 1.5, uHor * 1.05, smoothstep(-0.02, ridge, r.y));',
    '  vec3 low = mix(uGnd, mix(uWaterC, mix(uHor, uTop, pow(clamp(-r.y, 0.0, 1.0), 0.45)), 0.45), smoothstep(-0.04, -0.13, r.y));',
    '  vec3 c = mix(low, peaks, smoothstep(-0.05, 0.0, r.y));',
    '  c = mix(c, sky, smoothstep(ridge - 0.01, ridge + 0.015, r.y));',
    '  return c + uSunCol * pow(max(dot(r, uSunDir), 0.0), 260.0) * 6.0;',
    '}'
  ].join('\n');
  PW.SH = { FOG: FOG, AERIAL: AERIAL, ENVU: ENVU, ENVCOL: ENVCOL };

  /* one tiling texture of noise does the work of a dozen: R soft clouds of value, G/B the slope of a craggy field, A the crags themselves */
  function noiseTex() {
    var S = 512, d = new Uint8Array(S * S * 4), f = new Float32Array(S * S), g = new Float32Array(S * S);
    function pn(x, z, P) {
      var ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz; fx = fx * fx * (3 - 2 * fx); fz = fz * fz * (3 - 2 * fz);
      var x0 = ((ix % P) + P) % P, z0 = ((iz % P) + P) % P, x1 = (x0 + 1) % P, z1 = (z0 + 1) % P;
      var a = hsh(x0 + P * 31, z0), b = hsh(x1 + P * 31, z0), c = hsh(x0 + P * 31, z1), e = hsh(x1 + P * 31, z1);
      return a + (b - a) * fx + (c - a) * fz + (a - b - c + e) * fx * fz;
    }
    var x, z, i, o;
    for (z = 0; z < S; z++) for (x = 0; x < S; x++) {
      var u = x / S, v = z / S, s = 0, r = 0, a = 0.5, n = 0, P = 6;
      for (o = 0; o < 6; o++) { s += a * pn(u * P, v * P, P); var q = 1 - Math.abs(2 * pn(u * P + 0.5, v * P + 0.5, P) - 1); r += a * q * q; n += a; a *= 0.52; P *= 2; }
      f[z * S + x] = s / n; g[z * S + x] = r / n;
    }
    for (z = 0; z < S; z++) for (x = 0; x < S; x++) {
      i = z * S + x;
      var gx = g[z * S + (x + 1) % S] - g[z * S + (x + S - 1) % S], gz = g[((z + 1) % S) * S + x] - g[((z + S - 1) % S) * S + x];
      d[i * 4] = clamp((f[i] - 0.5) * 1.9 + 0.5, 0, 1) * 255; d[i * 4 + 1] = clamp(0.5 + gx * 9, 0, 1) * 255; d[i * 4 + 2] = clamp(0.5 + gz * 9, 0, 1) * 255; d[i * 4 + 3] = clamp(g[i] * 1.5, 0, 1) * 255;
    }
    var tx = new T.DataTexture(d, S, S, T.RGBAFormat);
    tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.generateMipmaps = true; tx.minFilter = T.LinearMipmapLinearFilter; tx.magFilter = T.LinearFilter; tx.anisotropy = 4; tx.needsUpdate = true;
    return tx;
  }

  PW.World = function (scene, pog, opts) {
    opts = opts || {};
    var self = this, i, j;
    var rnd = PW.rng(20261217);
    this.scene = scene;
    this.WATER_Y = 0;
    this.wanderC = { x: 0, z: 30 };
    this.colliders = [];
    this.blockers = [];
    this.spots = {}; this.spotList = [];
    var noise = noiseTex();
    var NOISE = { value: noise };
    PW.SH.NOISE = NOISE;

    // ------------------------------------------------------------------ sky
    var skyU = Object.assign({ uSun: { value: FOG.uSunDir.value }, uDisc: { value: new T.Color() }, uGlow: { value: new T.Color() }, uCos: { value: 0.999 }, uNoise: NOISE,
      uTime: PW.U.uTime, uCirrus: { value: 0.5 }, uCloud: { value: new T.Color() }, uStars: { value: 0 } }, { uTop: ENVU.uTop, uHor: ENVU.uHor });
    var sky = new T.Mesh(new T.SphereGeometry(1400, 32, 16), new T.ShaderMaterial({
      uniforms: skyU, side: T.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vD; void main() { vD = normalize(position); vec4 p = modelViewMatrix * vec4(position, 0.0); gl_Position = (projectionMatrix * vec4(p.xyz, 1.0)).xyww; }',
      fragmentShader: [
        'uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uSun; uniform vec3 uDisc; uniform vec3 uGlow; uniform vec3 uCloud; uniform float uCos; uniform float uTime; uniform float uCirrus; uniform float uStars; uniform sampler2D uNoise; varying vec3 vD;',
        'void main() {',
        '  vec3 d = normalize(vD); float h = d.y;',
        '  vec3 c = mix(uHor, uTop, pow(clamp(h, 0.0, 1.0), 0.42));',
        '  c = mix(c, uHor * 0.82, clamp(-h * 5.0, 0.0, 1.0));',
        '  float sd = max(dot(d, uSun), 0.0);',
        '  c += uGlow * (pow(sd, 7.0) * 0.3 + pow(sd, 80.0) * 0.55);',
        '  if (h > 0.01) {',
        '    vec2 q = d.xz / (h + 0.14);',
        '    float ci = texture2D(uNoise, q * vec2(0.05, 0.16) + vec2(uTime * 0.0006, 0.0)).r * 0.65 + texture2D(uNoise, q * 0.31 + 0.3).a * 0.35;',
        '    ci = smoothstep(0.53, 0.86, ci) * smoothstep(0.01, 0.22, h) * uCirrus;',
        '    c = mix(c, uCloud, ci * 0.8);',
        '    float band = exp(-pow((d.x * 0.5 + d.z * 0.3 - d.y * 0.62) * 3.2, 2.0));',
        '    c += vec3(0.45, 0.5, 0.7) * band * (0.35 + texture2D(uNoise, q * 0.2).r) * uStars * 0.16 * (1.0 - ci);',
        '  }',
        '  c += uDisc * smoothstep(uCos, uCos + 0.0006, dot(d, uSun));',
        '  gl_FragColor = vec4(c, 1.0);',
        '}'
      ].join('\n')
    }));
    sky.frustumCulled = false; sky.renderOrder = -10;
    scene.add(sky);

    var flare = (function () {
      var cv = document.createElement('canvas'); cv.width = cv.height = 256; var g = cv.getContext('2d');
      g.translate(128, 128);
      var rg = g.createRadialGradient(0, 0, 0, 0, 0, 120); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.12, 'rgba(255,255,255,0.5)'); rg.addColorStop(0.45, 'rgba(255,255,255,0.07)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = rg; g.fillRect(-128, -128, 256, 256);
      g.fillStyle = 'rgba(255,255,255,0.9)';
      for (var k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, -5); g.quadraticCurveTo(26, 0, 126, 0); g.quadraticCurveTo(26, 0, 0, 5); g.fill(); }
      var tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace;
      var s = new T.Sprite(new T.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
      s.frustumCulled = false; s.renderOrder = -5; scene.add(s);
      return s;
    })();
    self.starTex = flare.material.map;
    var starGeo = new T.BufferGeometry(), sp = [];
    for (i = 0; i < 900; i++) { var sa = rnd() * 6.283, se = Math.asin(0.03 + rnd() * 0.96); sp.push(Math.cos(se) * Math.cos(sa) * 1200, Math.sin(se) * 1200, Math.cos(se) * Math.sin(sa) * 1200); }
    starGeo.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
    var stars = new T.Points(starGeo, new T.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false }));
    stars.frustumCulled = false; stars.renderOrder = -9; scene.add(stars);
    stars.scale.setScalar(22);

    // ---------------------------------------------------------------- light
    scene.fog = new T.FogExp2(0xffffff, 0.0001);
    var hemi = new T.HemisphereLight(0xffffff, 0x88aaaa, 1);
    scene.add(hemi);
    var sun = new T.DirectionalLight(0xffffff, 3);
    sun.castShadow = true;
    sun.shadow.mapSize.set(opts.shadowSize || 2048, opts.shadowSize || 2048);
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
    scene.add(sun); scene.add(sun.target);
    var sunDir = FOG.uSunDir.value;
    this.setShadowSize = function (n) { sun.shadow.mapSize.set(n, n); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } };
    this.shadowAt = function (x, y, z, size) {
      var cam = sun.shadow.camera;
      sun.target.position.set(x, y, z);
      sun.position.set(x + sunDir.x * 160, y + sunDir.y * 160, z + sunDir.z * 160);
      cam.left = -size; cam.right = size; cam.top = size; cam.bottom = -size; cam.near = 20; cam.far = 330;
      cam.updateProjectionMatrix();
      sun.target.updateMatrixWorld();
    };

    // -------------------------------------------------------------- terrain
    var N = opts.grid || 384, SPAN = 13500, WA = 0.02, WP = 2.6;
    function warp(u) { var a = Math.abs(u); return SPAN * (u < 0 ? -1 : 1) * (WA * a + (1 - WA) * Math.pow(a, WP)); }
    var inv = new Float32Array(2049);                                    // world distance -> grid coordinate
    (function () { var k = 0; for (var q = 0; q <= 2048; q++) { var x = q / 2048 * SPAN; while (k < 4096 && warp((k + 1) / 4096) < x) k++; var x0 = warp(k / 4096), x1 = warp((k + 1) / 4096); inv[q] = (k + clamp((x - x0) / Math.max(1e-6, x1 - x0), 0, 1)) / 4096; } })();
    function unwarp(x) { var a = Math.min(Math.abs(x) / SPAN, 0.99999) * 2048, q = Math.floor(a), u = inv[q] + (inv[q + 1] - inv[q]) * (a - q); return x < 0 ? -u : u; }
    var V = N + 1, hs = new Float32Array(V * V), xs = new Float32Array(V);
    for (i = 0; i < V; i++) xs[i] = warp(i / N * 2 - 1);
    for (j = 0; j < V; j++) for (i = 0; i < V; i++) hs[j * V + i] = H(xs[i], xs[j]);
    function gridH(x, z) {                                               // the built mesh, read back
      var gu = clamp((unwarp(x) + 1) * 0.5 * N, 0, N - 0.001), gv = clamp((unwarp(z) + 1) * 0.5 * N, 0, N - 0.001), iu = Math.floor(gu), iv = Math.floor(gv), fu = gu - iu, fv = gv - iv, k = iv * V + iu;
      return lerp(lerp(hs[k], hs[k + 1], fu), lerp(hs[k + V], hs[k + V + 1], fu), fv);
    }
    var pos = new Float32Array(V * V * 3), nor = new Float32Array(V * V * 3), bake = new Float32Array(V * V * 4);
    var AZA = 112, AZB = 250, dA = PW.dirFromAzEl(AZA, 0, new T.Vector3()), dB = PW.dirFromAzEl(AZB, 0, new T.Vector3());
    function horizon(x, z, h, dx, dz) {                                  // how high the land stands in that direction: the sun must clear it
      var m = -1, dist = 30;
      for (var s = 0; s < 21; s++) { var px = x + dx * dist, pz = z + dz * dist; if (Math.abs(px) > SPAN || Math.abs(pz) > SPAN) break; var t = (gridH(px, pz) - h) / dist; if (t > m) m = t; dist *= 1.36; }
      return Math.max(m, -0.2);
    }
    for (j = 0; j < V; j++) for (i = 0; i < V; i++) {
      var k = j * V + i, x = xs[i], z = xs[j], h = hs[k];
      pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z;
      var il = Math.max(0, i - 1), ir = Math.min(N, i + 1), jl = Math.max(0, j - 1), jr = Math.min(N, j + 1);
      var nx = -(hs[j * V + ir] - hs[j * V + il]) / (xs[ir] - xs[il]), nz = -(hs[jr * V + i] - hs[jl * V + i]) / (xs[jr] - xs[jl]), nl = 1 / Math.hypot(nx, 1, nz);
      nor[k * 3] = nx * nl; nor[k * 3 + 1] = nl; nor[k * 3 + 2] = nz * nl;
      var i3 = clamp(i, 3, N - 3), j3 = clamp(j, 3, N - 3), rad = (xs[i3 + 3] - xs[i3 - 3]) * 0.5;
      var mean = (hs[j3 * V + i3 - 3] + hs[j3 * V + i3 + 3] + hs[(j3 - 3) * V + i3] + hs[(j3 + 3) * V + i3] + hs[(j3 - 2) * V + i3 - 2] + hs[(j3 - 2) * V + i3 + 2] + hs[(j3 + 2) * V + i3 - 2] + hs[(j3 + 2) * V + i3 + 2]) / 8;
      bake[k * 4] = horizon(x, z, h, dA.x, dA.z); bake[k * 4 + 1] = horizon(x, z, h, dB.x, dB.z);
      bake[k * 4 + 2] = clamp(1 - 1.5 * Math.max(0, mean - h) / rad, 0.45, 1);
      bake[k * 4 + 3] = glacier(x, z);
    }
    var idx = new Uint32Array(N * N * 6), q = 0;
    for (j = 0; j < N; j++) for (i = 0; i < N; i++) { var a0 = j * V + i, b0 = a0 + 1, c0 = a0 + V, d0 = c0 + 1; idx[q++] = a0; idx[q++] = c0; idx[q++] = b0; idx[q++] = b0; idx[q++] = c0; idx[q++] = d0; }
    var tg = new T.BufferGeometry();
    tg.setAttribute('position', new T.BufferAttribute(pos, 3)); tg.setAttribute('normal', new T.BufferAttribute(nor, 3)); tg.setAttribute('aBake', new T.BufferAttribute(bake, 4));
    tg.setIndex(new T.BufferAttribute(idx, 1));
    var terU = { uNoise: NOISE, uSnow: { value: 560 }, uShMix: { value: 0 }, uTanEl: { value: 1 }, uDuckSh: { value: new T.Vector4(0, 0, 0, 0) }, uAlpen: { value: new T.Color(0, 0, 0) } };
    var terMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
    terMat.onBeforeCompile = function (sh) {
      Object.assign(sh.uniforms, terU, FOG);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', 'attribute vec4 aBake; varying vec4 vBake; varying vec3 vWp; varying vec3 vNw;\n#include <common>')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBake = aBake; vWp = position; vNw = normal;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', [
        'uniform sampler2D uNoise; uniform float uSnow; uniform float uShMix; uniform float uTanEl; uniform vec4 uDuckSh; uniform vec3 uAlpen;',
        'varying vec4 vBake; varying vec3 vWp; varying vec3 vNw;', AERIAL, '#include <common>'].join('\n'))
        .replace('#include <color_fragment>', [
          'vec3 Nw = normalize(vNw); vec2 tp = vWp.xz; float th = vWp.y; float tdist = length(vWp - cameraPosition);',
          'vec4 nA = texture2D(uNoise, tp / 2300.0), nB = texture2D(uNoise, tp / 340.0 + 0.37), nC = texture2D(uNoise, tp / 47.0 + 0.11), nD = texture2D(uNoise, tp / 6.3);',
          'float slope = 1.0 - Nw.y;',
          // rock: bedded, banded with rust, lighter where it has broken fresh
          'float strata = texture2D(uNoise, vec2((tp.x + tp.y) / 1100.0 + nA.r * 0.2, th / 120.0 + nA.r * 0.7)).r;',
          'vec3 rock = mix(vec3(0.105, 0.097, 0.092), vec3(0.30, 0.275, 0.25), nB.a * 0.55 + nC.r * 0.45) * (0.7 + 0.62 * strata);',
          'rock = mix(rock, rock * vec3(1.22, 0.98, 0.78), smoothstep(0.45, 0.8, nA.a));',
          'vec3 scree = mix(vec3(0.17, 0.16, 0.15), vec3(0.34, 0.325, 0.30), nC.a * 0.6 + nD.r * 0.4);',
          'vec3 turf = mix(vec3(0.17, 0.125, 0.04), vec3(0.27, 0.215, 0.07), nB.r);',
          'turf = mix(turf, vec3(0.085, 0.13, 0.035), (1.0 - smoothstep(3.0, 110.0, th)) * (0.35 + 0.65 * nC.r));',
          'turf = mix(turf, vec3(0.30, 0.115, 0.035), smoothstep(0.6, 0.82, nC.a) * 0.55);',
          'turf *= 0.75 + 0.5 * nD.r;',
          'vec3 forest = mix(vec3(0.012, 0.03, 0.016), vec3(0.04, 0.075, 0.03), nC.a) * (0.4 + 1.2 * nC.r) * (0.6 + 0.8 * nD.a);',
          'float rockK = smoothstep(0.27, 0.5, slope + (nB.a - 0.5) * 0.24 + (nC.r - 0.5) * 0.1);',
          'float turfK = (1.0 - smoothstep(330.0, 760.0, th + (nB.r - 0.5) * 320.0)) * smoothstep(0.3, 0.62, nB.r * 0.6 + nC.r * 0.4 + (1.0 - smoothstep(20.0, 300.0, th)) * 0.5);',
          'float forestK = smoothstep(0.40, 0.56, nA.a * 0.6 + nB.r * 0.5) * (1.0 - smoothstep(260.0, 470.0, th + nB.r * 150.0)) * smoothstep(380.0, 900.0, length(tp)) * (1.0 - smoothstep(0.3, 0.55, slope));',
          'vec3 alb = mix(scree, turf, turfK);',
          'alb = mix(alb, forest, forestK);',
          'alb = mix(alb, rock, rockK);',
          'float shoreK = 1.0 - smoothstep(0.15, 1.5 + nC.r * 1.2, th);',
          'alb = mix(alb, mix(vec3(0.20, 0.195, 0.19), vec3(0.42, 0.41, 0.39), nD.a) * (0.8 + 0.3 * nD.r), shoreK * (1.0 - smoothstep(600.0, 800.0, length(tp))));',
          'float wet = (1.0 - smoothstep(0.0, 0.3, th)) * (1.0 - smoothstep(600.0, 800.0, length(tp)));',
          'alb *= 1.0 - 0.45 * wet;',
          'float snowLine = uSnow + (nA.r - 0.5) * 560.0 + (nB.r - 0.5) * 170.0;',
          'float snow = smoothstep(snowLine - 70.0, snowLine + 130.0, th) * (1.0 - smoothstep(0.52, 0.76, slope + (nC.r - 0.5) * 0.3 - smoothstep(900.0, 1900.0, th) * 0.16));',
          'snow = max(snow, smoothstep(snowLine - 330.0, snowLine - 60.0, th) * smoothstep(0.62, 0.8, nB.r + nC.a * 0.3) * (1.0 - rockK) * 0.85);',
          'alb = mix(alb, vec3(0.86, 0.89, 0.93), snow);',
          'float ice = smoothstep(0.3, 0.62, vBake.w + (nC.r - 0.5) * 0.28);',
          'vec3 iceC = mix(vec3(0.5, 0.66, 0.74), vec3(0.86, 0.91, 0.95), nC.r * 0.6 + nD.r * 0.4);',
          'iceC = mix(iceC, vec3(0.13, 0.125, 0.12), smoothstep(0.56, 0.8, nB.a) * 0.5 * (1.0 - smoothstep(200.0, 700.0, th)));',
          'iceC = mix(iceC, vec3(0.10, 0.30, 0.42), smoothstep(0.66, 0.9, nC.a) * 0.7);',
          'alb = mix(alb, iceC, ice);',
          // the small shapes the mesh cannot carry
          'float bumpK = mix(mix(0.55, 1.0, rockK), 0.3, snow) * (1.0 + ice * 0.5);',
          'vec2 tg2 = (nA.gb - 0.5) * 1.1 + (nB.gb - 0.5) * 1.15 + (nC.gb - 0.5) * 0.85 * (1.0 - smoothstep(400.0, 3200.0, tdist)) + (nD.gb - 0.5) * 0.7 * (1.0 - smoothstep(40.0, 420.0, tdist));',
          'vec3 tN = normalize(Nw + vec3(-tg2.x, 0.0, -tg2.y) * bumpK * 1.5);',
          'float tRough = mix(mix(0.96, 0.62, snow), 0.38, max(ice * 0.8, wet));',
          'float hz = mix(vBake.x, vBake.y, uShMix);',
          'float tSun = smoothstep(hz - 0.03, hz + 0.055, uTanEl);',
          'tSun = mix(tSun, 1.0, ice * 0.45);',
          'vec2 dsh = (tp - uDuckSh.xy) / uDuckSh.z; tSun *= 1.0 - uDuckSh.w * exp(-dot(dsh, dsh));',
          'float tAO = vBake.z * (0.82 + 0.3 * nC.r);',
          'diffuseColor.rgb = alb;'
        ].join('\n'))
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = tRough;')
        .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(tN, 0.0)).xyz);')
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse *= tSun; reflectedLight.directSpecular *= tSun; reflectedLight.indirectDiffuse *= tAO;\nreflectedLight.directDiffuse += alb * uAlpen * tSun * max(dot(tN, uSunDir), 0.0) * smoothstep(500.0, 1700.0, th);')
        .replace('#include <fog_fragment>', 'gl_FragColor.rgb = aerial(gl_FragColor.rgb, vWp);');
    };
    var terrain = new T.Mesh(tg, terMat);
    terrain.frustumCulled = false; terrain.receiveShadow = true; terrain.matrixAutoUpdate = false;
    scene.add(terrain);
    this.ground = terrain;
    var introOnly = [];
    FLANKS.forEach(function (pk, pi) {
      var RN = 52, SN = 96, fp = [], fb = [], fi = [], r, sg;
      for (r = 0; r <= RN; r++) for (sg = 0; sg < SN; sg++) {
        var rr = Math.pow(r / RN, 1.15) * pk[3], an = sg / SN * 6.2832, fxp = pk[0] + Math.cos(an) * rr, fzp = pk[1] + Math.sin(an) * rr, kq = 1 - rr / pk[3];
        var wx = fxp + 420 * (vn(fxp / 1700 + 3.1 + pi, fzp / 1700 - 1.7) - 0.5), wz = fzp + 420 * (vn(fxp / 1700 - 8.2, fzp / 1700 + 5.5 + pi) - 0.5);
        var kw = Math.max(0, 1 - Math.hypot(wx - pk[0], wz - pk[1]) / pk[3]), m = pk[2] * (0.5 * Math.pow(kw, 1.6) + 0.5 * kw * kw * kw * kw);
        var ht = gridH(fxp, fzp) + m * (0.55 + 0.95 * ridged(wx / 1500, wz / 1500, 6)) + 0.24 * m * (ridged(wx / 420 + 7.7, wz / 420 - 3.3, 5) - 0.42) - 9 * (1 - smooth(kq * 9));
        fp.push(fxp, ht, fzp); fb.push(-0.2, -0.2, 0.92, 0);
      }
      for (r = 0; r < RN; r++) for (sg = 0; sg < SN; sg++) { var a0 = r * SN + sg, a1 = r * SN + (sg + 1) % SN, b0 = a0 + SN, b1 = a1 + SN; fi.push(a0, a1, b0, a1, b1, b0); }
      var fg = new T.BufferGeometry();
      fg.setAttribute('position', new T.Float32BufferAttribute(fp, 3)); fg.setAttribute('aBake', new T.Float32BufferAttribute(fb, 4)); fg.setIndex(fi); fg.computeVertexNormals();
      var fm = new T.Mesh(fg, terMat); fm.frustumCulled = false; fm.matrixAutoUpdate = false; fm.visible = false; scene.add(fm); introOnly.push(fm);
    });
    this.gridH = gridH;

    // ----------------------------------------------------------------- lake
    var LW = 330, DS = 256, dd = new Uint8Array(DS * DS * 4);
    for (j = 0; j < DS; j++) for (i = 0; i < DS; i++) { var lh = H((i + 0.5) / DS * LW * 2 - LW, (j + 0.5) / DS * LW * 2 - LW), o4 = (j * DS + i) * 4; dd[o4] = Math.sqrt(clamp(-lh / 30, 0, 1)) * 255; dd[o4 + 1] = clamp(lh / 4, 0, 1) * 255; dd[o4 + 3] = 255; }
    var depthTex = new T.DataTexture(dd, DS, DS, T.RGBAFormat); depthTex.minFilter = depthTex.magFilter = T.LinearFilter; depthTex.needsUpdate = true;
    var reflRT = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: true, stencilBuffer: false });
    var lakeU = Object.assign({
      uTime: PW.U.uTime, uNoise: NOISE, uDepth: { value: depthTex }, uRefl: { value: reflRT.texture }, uRes: { value: new T.Vector2(1, 1) }, uLW: { value: LW },
      uDeep: { value: new T.Color() }, uShallow: { value: new T.Color() }, uAmb: { value: new T.Color() }, uSunLit: { value: new T.Color() }, uGlit: { value: 1 }, uRip: { value: [] }, uSunCol: ENVU.uSunCol
    }, FOG);
    for (i = 0; i < 6; i++) lakeU.uRip.value.push(new T.Vector3(0, 0, 1));
    var ripI = 0, ripT = 0;
    var lakeGeo = new T.PlaneGeometry(LW * 2, LW * 2, 1, 1); lakeGeo.rotateX(-Math.PI / 2);
    var lake = new T.Mesh(lakeGeo, new T.ShaderMaterial({
      uniforms: lakeU, transparent: true, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vWp; void main() { vWp = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vWp, 1.0); }',
      fragmentShader: [
        'uniform float uTime; uniform sampler2D uNoise; uniform sampler2D uDepth; uniform sampler2D uRefl; uniform vec2 uRes; uniform float uLW; uniform float uGlit;',
        'uniform vec3 uDeep; uniform vec3 uShallow; uniform vec3 uAmb; uniform vec3 uSunLit; uniform vec3 uSunCol; uniform vec3 uRip[6]; varying vec3 vWp;', AERIAL,
        'void main() {',
        '  vec2 p = vWp.xz; float dist = length(vWp - cameraPosition); vec3 V = normalize(cameraPosition - vWp);',
        '  float dep = texture2D(uDepth, p / (uLW * 2.0) + 0.5).r; dep = dep * dep * 30.0;',
        '  if (dep <= 0.0) discard;',
        // wind: ruffled patches wander over sheets of calm
        '  float gust = smoothstep(0.42, 0.72, texture2D(uNoise, p / 380.0 + vec2(uTime * 0.004, uTime * 0.002)).r);',
        '  vec2 g1 = texture2D(uNoise, p / 8.3 + vec2(uTime * 0.03, uTime * 0.018)).gb - 0.5;',
        '  vec2 g2 = texture2D(uNoise, p / 2.9 - vec2(uTime * 0.045, -uTime * 0.027)).gb - 0.5;',
        '  vec2 g3 = texture2D(uNoise, p / 37.0 + vec2(-uTime * 0.011, uTime * 0.016)).gb - 0.5;',
        '  vec2 gr = (g1 + g2 * 0.6) * (0.03 + 0.3 * gust) + g3 * 0.05;',
        '  float ring = 0.0;',
        '  for (int i = 0; i < 6; i++) { vec3 r = uRip[i]; vec2 dv = p - r.xy; float d = length(dv); float w = exp(-pow((d - r.z * 6.5 - 0.5) / 0.3, 2.0)) * (1.0 - r.z) * (1.0 - r.z); gr += dv / max(d, 0.01) * w * 0.7; ring += w; }',
        '  vec3 N = normalize(vec3(-gr.x, 1.0, -gr.y));',
        '  float F = 0.02 + 0.98 * pow(1.0 - max(dot(N, V), 0.0), 5.0);',
        '  vec2 uv = gl_FragCoord.xy / uRes; uv.y = 1.0 - uv.y; uv += gr * vec2(0.12, 0.3);',
        '  vec3 refl = texture2D(uRefl, clamp(uv, 0.002, 0.998)).rgb;',
        '  vec3 body = mix(uShallow, uDeep, 1.0 - exp(-dep * 0.2)) * (uAmb + uSunLit);',
        '  vec3 c = mix(body, refl, F);',
        '  vec3 Hh = normalize(uSunDir + V);',
        '  c += uSunCol * (pow(max(dot(N, Hh), 0.0), 900.0) * 2.5 + pow(max(dot(N, Hh), 0.0), 90.0) * 0.05) * uGlit;',
        '  c += ring * 0.05 * (uAmb + uSunLit);',
        '  c = aerial(c, vWp);',
        '  gl_FragColor = vec4(c, smoothstep(0.0, 0.32, dep));',
        '}'
      ].join('\n')
    }));
    lake.frustumCulled = false; lake.renderOrder = 1; lake.matrixAutoUpdate = false;
    scene.add(lake);

    /* the mountains in the water: the world drawn once more from under the surface, looking up */
    var reflCam = new T.PerspectiveCamera(), _d = new T.Vector3(), clip = [new T.Plane(new T.Vector3(0, 1, 0), 0.05)], noClip = [];
    this.setSize = function (w, h) {
      lakeU.uRes.value.set(w, h);
      var rw = Math.min(1024, Math.max(64, Math.round(w * 0.5))), rh = Math.max(64, Math.round(rw * h / w));
      reflRT.setSize(rw, rh);
    };
    var reflN = 0, reflEvery = opts.reflEvery || 1;
    this.preRender = function (renderer, camera) {
      if (camera.position.y < 0.05 || (reflN++ % reflEvery) !== 0) return;
      reflCam.fov = camera.fov; reflCam.aspect = camera.aspect; reflCam.near = camera.near; reflCam.far = camera.far; reflCam.updateProjectionMatrix();
      camera.getWorldDirection(_d);
      reflCam.position.set(camera.position.x, -camera.position.y, camera.position.z);
      reflCam.up.set(0, 1, 0);
      reflCam.lookAt(reflCam.position.x + _d.x, reflCam.position.y - _d.y, reflCam.position.z + _d.z);
      reflCam.updateMatrixWorld();
      var auto = renderer.shadowMap.autoUpdate, prev = renderer.getRenderTarget();
      renderer.shadowMap.autoUpdate = false; lake.visible = false; flare.visible = false;
      var nr = introShown ? introOnly : [], q2; for (q2 = 0; q2 < nr.length; q2++) nr[q2].visible = false;
      renderer.clippingPlanes = clip;
      renderer.setRenderTarget(reflRT); renderer.clear(); renderer.render(scene, reflCam);
      renderer.setRenderTarget(prev);
      renderer.clippingPlanes = noClip;
      renderer.shadowMap.autoUpdate = auto; lake.visible = true; flare.visible = true;
      for (q2 = 0; q2 < nr.length; q2++) nr[q2].visible = true;
    };

    // --------------------------------------------------------------- clouds
    var puff = (function () {
      var cv = document.createElement('canvas'); cv.width = cv.height = 256; var g = cv.getContext('2d'), r2 = PW.rng(77);
      for (var k = 0; k < 46; k++) {
        var a = r2() * 6.283, rr = Math.pow(r2(), 0.7) * 74, cx = 128 + Math.cos(a) * rr * 1.25, cy = 138 + Math.sin(a) * rr * 0.6 - (1 - rr / 74) * 26, rad = 22 + r2() * 34 * (1 - rr / 110);
        var rg = g.createRadialGradient(cx, cy, 0, cx, cy, rad); rg.addColorStop(0, 'rgba(255,255,255,0.34)'); rg.addColorStop(0.5, 'rgba(255,255,255,0.16)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = rg; g.fillRect(0, 0, 256, 256);
      }
      var tx = new T.CanvasTexture(cv); tx.generateMipmaps = true; tx.minFilter = T.LinearMipmapLinearFilter;
      return tx;
    })();
    // x, y, z, spread x/y/z, puffs, size
    var BANKS = [[900, 1350, -5200, 1500, 220, 900, 9, 1500], [-2600, 1050, -4600, 1300, 260, 900, 9, 1300], [3500, 1250, -4300, 1200, 200, 900, 7, 1250], [-1500, 700, -3300, 900, 120, 500, 6, 800],
      [4300, 820, -300, 700, 160, 1400, 6, 1100], [-4500, 900, 600, 700, 160, 1500, 6, 1150], [0, 210, 3600, 1100, 50, 1500, 8, 1000], [-2800, 620, 4300, 900, 120, 800, 5, 1000],
      [3000, 660, 4800, 900, 120, 800, 5, 1000], [2300, 1900, -6600, 1600, 200, 600, 5, 1700], [-600, 430, -2300, 500, 60, 420, 4, 520]];
    var cPos = [], cSize = [], cSeed = [], cl = [];
    BANKS.forEach(function (b) { for (var k = 0; k < b[6]; k++) { var s = b[7] * (0.65 + rnd() * 0.7), ly = rnd() * 2 - 1; cl.push([b[0] + (rnd() * 2 - 1) * b[3], b[1] + ly * b[4], b[2] + (rnd() * 2 - 1) * b[5], s, s * (0.42 + rnd() * 0.16), rnd(), ly * 0.5 + 0.5]); } });
    cl.sort(function (a, b) { return (b[0] * b[0] + b[2] * b[2]) - (a[0] * a[0] + a[2] * a[2]); });
    cl.forEach(function (c) { cPos.push(c[0], c[1], c[2]); cSize.push(c[3], c[4]); cSeed.push(c[5], c[6]); });
    var cg = new T.InstancedBufferGeometry(), pq = new T.PlaneGeometry(1, 1);
    cg.index = pq.index; cg.setAttribute('position', pq.attributes.position); cg.setAttribute('uv', pq.attributes.uv);
    cg.setAttribute('iPos', new T.InstancedBufferAttribute(new Float32Array(cPos), 3)); cg.setAttribute('iSize', new T.InstancedBufferAttribute(new Float32Array(cSize), 2)); cg.setAttribute('iSeed', new T.InstancedBufferAttribute(new Float32Array(cSeed), 2));
    cg.instanceCount = cl.length;
    var cloudU = Object.assign({ uMap: { value: puff }, uTime: PW.U.uTime, uLit: { value: new T.Color() }, uShade: { value: new T.Color() }, uAlpha: { value: 1 } }, FOG);
    var clouds = new T.Mesh(cg, new T.ShaderMaterial({
      uniforms: cloudU, transparent: true, depthWrite: false, fog: false,
      vertexShader: [
        'attribute vec3 iPos; attribute vec2 iSize; attribute vec2 iSeed; uniform float uTime; varying vec2 vUv; varying vec3 vC; varying vec2 vS;',
        'void main() {',
        '  vec3 c = iPos + vec3(uTime * 3.0, sin(uTime * 0.05 + iSeed.x * 40.0) * 12.0, uTime * 1.2);',
        '  vec3 right = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]));',
        '  vec3 wp = c + right * position.x * iSize.x + vec3(0.0, position.y * iSize.y, 0.0);',
        '  vUv = iSeed.x > 0.5 ? vec2(1.0 - uv.x, uv.y) : uv; vC = c; vS = iSeed;',
        '  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);',
        '}'].join('\n'),
      fragmentShader: [
        'uniform sampler2D uMap; uniform vec3 uLit; uniform vec3 uShade; uniform float uAlpha; varying vec2 vUv; varying vec3 vC; varying vec2 vS;', AERIAL,
        'void main() {',
        '  float a = texture2D(uMap, vUv).a; a = smoothstep(0.04, 0.9, a);',
        '  float lit = clamp(vUv.y * 0.75 + vS.y * 0.45 - 0.1, 0.0, 1.0);',
        '  vec3 c = mix(uShade, uLit, lit);',
        '  c = aerial(c, vC);',
        '  float near = smoothstep(150.0, 900.0, length(vC - cameraPosition));',
        '  gl_FragColor = vec4(c, a * uAlpha * near);',
        '}'].join('\n')
    }));
    clouds.frustumCulled = false; clouds.renderOrder = 2;
    scene.add(clouds);

    // ---------------------------------------------------------------- props
    var B = new PW.Builder(), TB = new PW.Builder(), GLB = new PW.Builder(), LV = new PW.Builder();      // scenery, spare, things lit at night, things that always glow
    function propMesh(b, o) {
      var m = new T.Mesh(b.build(), PW.makePoly(Object.assign({ vertexColors: true }, o || {})));
      m.castShadow = true; m.receiveShadow = true;
      return m;
    }
    function blk(o) { self.blockers.push(o); }
    function col(x, z, r, x2, z2) { self.colliders.push({ ax: x, az: z, bx: x2 === undefined ? x : x2, bz: z2 === undefined ? z : z2, r: r }); }
    function waveNow(x, z) { return PW.waveY(x, z, PW.U.uTime.value); }
    var places = PW.buildPlaces({ starTex: self.starTex, B: B, TB: TB, GL: GLB, LV: LV, rnd: rnd, scene: scene, pog: pog, blk: blk, col: col, propMesh: propMesh, colliders: this.colliders, H: H, gridH: gridH, noise: noise, coarse: !!opts.coarse });
    var land = propMesh(B, { attr: true });
    land.frustumCulled = false; scene.add(land);
    var lampMat = new T.MeshBasicMaterial({ vertexColors: true, fog: true }), lavaMat = new T.MeshBasicMaterial({ vertexColors: true, fog: true });
    if (GLB.count) { var glm = new T.Mesh(GLB.build(), lampMat); glm.frustumCulled = false; scene.add(glm); }
    if (LV.count) { var lv = new T.Mesh(LV.build(), lavaMat); lv.frustumCulled = false; scene.add(lv); }
    places.spots.forEach(function (s) { self.spots[s.id] = s; self.spotList.push(s); });
    this.lead = places.lead; this.startAz = places.startAz;
    (places.introOnly || []).forEach(function (m) { introOnly.push(m); });
    var introShown = null;
    this.nav = places.nav.map(function (n) { return { x: n[0], z: n[1] }; });

    // ---------------------------------------------------------------- rules
    var PLAY = 235;                                                      // how far from the middle of the lake the duck may wander
    function landY(x, z) { return H(x, z); }
    this.landY = landY;
    this.groundY = function (x, z) { return Math.max(0, H(x, z)); };
    this.waveY = waveNow;
    this.canWalk = function (x, z) {
      if (x * x + z * z > PLAY * PLAY) return false;
      var h = H(x, z);
      if (h < -0.2) return true;
      if (glacier(x, z) > 0.25) return false;                            // nobody waddles up a glacier
      var e = 0.6, gx = H(x + e, z) - H(x - e, z), gz = H(x, z + e) - H(x, z - e);
      return Math.hypot(gx, gz) / (2 * e) < 0.75;
    };
    /* is the straight line from a point to the camera clear of the hills and of everything built? */
    this.sightClear = function (tx, ty, tz, cx2, cy2, cz2, line) {
      var bl = self.blockers, steps = 8;
      for (var s = line ? 1 : steps; s <= steps; s++) {
        var f = s / steps, x = lerp(tx, cx2, f), y = lerp(ty, cy2, f), z = lerp(tz, cz2, f);
        if (y < H(x, z) + 0.35) return false;
        for (var k = 0; k < bl.length; k++) {
          var b = bl[k]; if (y > b.h + 0.5) continue;
          var d = Math.hypot(x - b.x, z - b.z), tdist = Math.hypot(tx - b.x, tz - b.z);
          if (tdist < b.r - 0.2) continue;
          if (d < b.r + 0.6) return false;
        }
      }
      return true;
    };

    // ------------------------------------------------------------------ env
    var _c = new T.Color(), _c2 = new T.Color();
    this.setEnv = function (e) {
      ENVU.uTop.value.copy(e.top); ENVU.uHor.value.copy(e.hor); skyU.uDisc.value.copy(e.discCol); skyU.uGlow.value.copy(e.glowCol); skyU.uCos.value = e.discCos;
      PW.dirFromAzEl(e.sunAz, e.sunEl, sunDir);
      scene.fog.color.copy(e.fog); scene.fog.density = e.fogD;
      FOG.uFogCol.value.copy(e.fog); FOG.uFogD.value = e.fogD; FOG.uFogSun.value.copy(e.glowCol).multiplyScalar(0.5);
      sun.color.copy(e.sunCol); sun.intensity = e.sunI;
      hemi.color.copy(e.hemiS); hemi.groundColor.copy(e.hemiG); hemi.intensity = e.hemiI;
      ENVU.uSunCol.value.copy(e.sunCol).multiplyScalar(e.sunI * 0.33);
      ENVU.uWaterC.value.copy(e.shallow).lerp(e.deep, 0.55).multiplyScalar(e.hemiI * 0.3 + e.sunI * 0.2 * Math.max(0.05, sunDir.y));
      ENVU.uGnd.value.copy(e.hemiG).multiplyScalar(0.3 * e.hemiI).lerp(_c.copy(e.sunCol).multiplyScalar(e.sunI * 0.05), 0.5);
      terU.uShMix.value = smooth((e.sunAz - AZA) / (AZB - AZA)); terU.uTanEl.value = Math.tan(clamp(e.sunEl, 0.5, 85) * PW.D2R);
      terU.uAlpen.value.copy(e.alpen || _c.set(0)).multiplyScalar(e.alpenI || 0);
      lakeU.uDeep.value.copy(e.deep); lakeU.uShallow.value.copy(e.shallow); lakeU.uGlit.value = e.glit;
      lakeU.uAmb.value.copy(e.hemiS).multiplyScalar(e.hemiI * 0.3);
      lakeU.uSunLit.value.copy(e.sunCol).multiplyScalar(e.sunI * 0.2 * Math.max(0.05, sunDir.y));
      stars.material.opacity = e.stars; skyU.uStars.value = e.stars;
      flare.material.color.copy(e.discCol).multiplyScalar(0.08); flare.material.opacity = 1;
      skyU.uCloud.value.copy(e.hemiS).multiplyScalar(e.hemiI * 0.5).add(_c.copy(e.sunCol).multiplyScalar(e.sunI * 0.2));
      cloudU.uLit.value.copy(e.hemiS).multiplyScalar(e.hemiI * 0.42).add(_c.copy(e.sunCol).multiplyScalar(e.sunI * 0.34)).add(_c2.copy(e.alpen || _c2.set(0)).multiplyScalar((e.alpenI || 0) * 0.5));
      cloudU.uShade.value.copy(e.hemiS).multiplyScalar(e.hemiI * 0.4).lerp(_c.copy(e.hor), 0.35);
      lampMat.color.setScalar(0.2 + e.lamps * 1.5);
      if (places.setEnv) places.setEnv(e);
    };

    this.update = function (dt, t, st) {
      var showIntro = st.intro !== undefined && st.intro < 1;          // the valley's extra scenery is there for the flight in, and gone once the lens has landed
      if (showIntro !== introShown) { introShown = showIntro; introOnly.forEach(function (m) { m.visible = showIntro; }); }
      sky.position.copy(st.camera.position); stars.position.copy(st.camera.position);
      flare.position.copy(st.camera.position).addScaledVector(sunDir, 26000); flare.scale.setScalar(7400 + Math.sin(t * 1.3) * 450);
      var p = pog.root.position, onLand = pog.landK || 0, gy = Math.max(0, H(p.x, p.z));
      terU.uDuckSh.value.set(p.x, p.z, 0.8, 0.55 * onLand * clamp(1 - (p.y - gy) * 0.5, 0, 1));
      var rp = lakeU.uRip.value, moving = pog.speedSm > 0.5;
      for (var r = 0; r < 6; r++) rp[r].z = Math.min(1, rp[r].z + dt / (moving ? 1.5 : 2.8));
      ripT -= dt;
      if (ripT <= 0 && p.y < 0.45 && onLand < 0.3 && pog.root.visible) { rp[ripI].set(p.x, p.z, 0); ripI = (ripI + 1) % 6; ripT = moving ? 0.34 : 1.7; }
      for (var k = 0; k < self.spotList.length; k++) { var s = self.spotList[k]; if (s.update) s.update(dt, t, pog.spot === s ? pog.w : 0, st); }
      if (places.update) places.update(dt, t, st);
    };
  };
})();
