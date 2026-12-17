/* What stands on the shore, floats on the lake and hangs in the sky, and what the duck does at each.
   The mountains are painted to look real; everything in this file is plainly made: faceted stone, chrome, soap. */
(function () {
  'use strict';
  if (!window.THREE) return;
  var T = THREE, PW = window.PW;
  var clamp = PW.clamp, lerp = PW.lerp, smooth = PW.smooth, damp = PW.damp, M = PW.mat;
  var PI = Math.PI, UP = new T.Vector3(0, 1, 0);
  var K = { rock: 0x938d83, rock2: 0x7c766e, dark: 0x55494a, wood: 0xb5814d, woodDark: 0x8a5d36, white: 0xf5f2ea, gold: 0xf6d743, red: 0xdb4332, blue: 0x3d7fd9, green: 0x3fae4a, ice: 0xdff7fb, ice2: 0xbdeef6, ice3: 0x9be7f2 };

  PW.buildPlaces = function (c) {
    var B = c.B, GL = c.GL, rnd = c.rnd, scene = c.scene, pog = c.pog, H = c.H, SH = PW.SH;
    var out = {}, floaters = [], dyn = [], i, k;
    var BOX = new T.BoxGeometry(1, 1, 1);
    function yawTo(x, z, tx, tz) { return Math.atan2(tx - x, tz - z); }

    // ================================================================= stones along the shore
    for (i = 0; i < 64; i++) {
      var th = rnd() * 6.283, off = i < 12 ? -(1 + rnd() * 5) : Math.pow(rnd(), 1.6) * 46 + 0.5, sp = PW.shoreAt(th, off);
      if (PW.glacierAt(sp.x, sp.z) > 0.05) continue;
      var s = (i % 9 === 0 ? 1.5 + rnd() * 1.4 : 0.3 + rnd() * 0.75), y = H(sp.x, sp.z);
      B.add(PW.jitter(PW.ico(1), 0.2, i * 3 + 1), M(sp.x, y + s * 0.22, sp.z, rnd() * 0.5, rnd() * 6, rnd() * 0.5, s * (0.9 + rnd() * 0.5), s * (0.55 + rnd() * 0.3), s), rnd() < 0.5 ? K.rock : K.rock2);
      if (s > 1.2) { c.col(sp.x, sp.z, s * 0.85); c.blk({ x: sp.x, z: sp.z, r: s * 0.9, h: y + s }); }
    }

    // ================================================================= the chorten and its flags, south-east shore
    var TF = 0.95, SITE = PW.shoreAt(TF, 11), sy = H(SITE.x, SITE.z);
    (function () {
      var x = SITE.x, z = SITE.z, yw = -TF + 0.3;
      [[4.2, 0.5], [3.4, 0.45], [2.6, 0.45]].forEach(function (q, n) { B.add(BOX, M(x, sy + 0.2 + n * 0.45, z, 0, yw, 0, q[0], q[1], q[0]), K.white); });
      B.add(PW.ico(2), M(x, sy + 2.25, z, 0, 0, 0, 1.25, 1.15, 1.25), K.white);
      B.add(BOX, M(x, sy + 3.45, z, 0, yw, 0, 0.7, 0.5, 0.7), K.gold);
      for (var n = 0; n < 7; n++) B.add(PW.cyl(0.3 - n * 0.035, 0.34 - n * 0.035, 0.16, 10), M(x, sy + 3.8 + n * 0.17, z), n % 2 ? K.gold : K.red);
      B.add(PW.ico(1), M(x, sy + 5.15, z, 0, 0, 0, 0.16, 0.2, 0.16), K.gold);
      c.col(x, z, 2.7); c.blk({ x: x, z: z, r: 2.6, h: sy + 5.3 });
      // flag lines from the spire out to poles; five colours, over and over
      var FC = [K.blue, K.white, K.red, K.green, K.gold];
      [[0.4, 15], [2.3, 13], [4.3, 14], [5.5, 11]].forEach(function (q, li) {
        var px = x + Math.cos(q[0]) * q[1], pz = z + Math.sin(q[0]) * q[1], py = H(px, pz);
        if (py < 0.1) return;
        B.add(PW.cyl(0.05, 0.07, 3.4, 5), M(px, py + 1.7, pz, 0.03, 0, 0.04), K.woodDark);
        var n2 = Math.round(q[1] * 2.1), ya = sy + 4.9, yb = py + 3.3, ang = Math.atan2(px - x, pz - z);
        for (var f = 1; f < n2; f++) {
          var u = f / n2, fx = lerp(x, px, u), fz = lerp(z, pz, u), fy = lerp(ya, yb, u) - Math.sin(u * PI) * 1.1;
          B.add(BOX, M(fx, fy - 0.19, fz, 0, ang + PI / 2, 0, 0.02, 0.34, 0.3), FC[(f + li) % 5], { sway: 0.5, mat: 0 });
        }
        for (f = 0; f < 10; f++) { var u0 = (f + 0.5) / 10; B.add(BOX, M(lerp(x, px, u0), lerp(ya, yb, u0) - Math.sin(u0 * PI) * 1.1, lerp(z, pz, u0), Math.atan2((yb - ya) / q[1] - Math.cos(u0 * PI) * 1.1 * PI / q[1], 1) * -1, ang, 0, 0.02, 0.02, q[1] / 10 * 1.04), K.dark, { mat: 0 }); }
      });
      // a cairn of flat stones, and a few carved ones leaning on it
      var cx = x - 5.5, cz = z + 4.5, cy = H(cx, cz);
      for (n = 0; n < 9; n++) B.add(PW.jitter(PW.ico(1), 0.16, 300 + n), M(cx + (rnd() - 0.5) * 0.25, cy + 0.14 + n * 0.21, cz + (rnd() - 0.5) * 0.25, 0, rnd() * 6, 0, 0.75 - n * 0.065, 0.13, 0.62 - n * 0.05), n % 2 ? K.rock : K.rock2);
      c.col(cx, cz, 0.8);
    })();

    // ================================================================= a jetty and a boat, south shore
    var JT = PI / 2 + 0.16, J0 = PW.shoreAt(JT, 2), J1 = PW.shoreAt(JT, -10), jyaw = yawTo(J0.x, J0.z, J1.x, J1.z);
    (function () {
      for (var n = 0; n < 13; n++) { var u = n / 12, px = lerp(J0.x, J1.x, u), pz = lerp(J0.z, J1.z, u); B.add(BOX, M(px, 0.42 + (rnd() - 0.5) * 0.03, pz, 0, jyaw + (rnd() - 0.5) * 0.05, 0, 1.5, 0.07, 0.86), n % 3 ? K.wood : K.woodDark); }
      for (n = 0; n < 4; n++) for (var sd = -1; sd <= 1; sd += 2) { var u2 = 0.12 + n * 0.28, qx = lerp(J0.x, J1.x, u2) + Math.cos(jyaw) * 0.68 * sd, qz = lerp(J0.z, J1.z, u2) - Math.sin(jyaw) * 0.68 * sd; B.add(PW.cyl(0.08, 0.09, 1.9, 6), M(qx, -0.25, qz), K.woodDark); }
      c.col(J0.x, J0.z, 0.75, J1.x, J1.z);
      var bb = new PW.Builder(), bx = J1.x + Math.cos(jyaw) * 2.1, bz = J1.z - Math.sin(jyaw) * 2.1;
      bb.add(BOX, M(0, 0.1, 0, 0, 0, 0, 0.95, 0.12, 2.6), K.woodDark);
      [-1, 1].forEach(function (sd2) { bb.add(BOX, M(sd2 * 0.52, 0.3, 0, 0, 0, sd2 * -0.25, 0.08, 0.46, 2.7), K.red); });
      bb.add(BOX, M(0, 0.3, 1.36, 0.2, 0, 0, 1.0, 0.46, 0.08), K.red); bb.add(BOX, M(0, 0.3, -1.36, -0.2, 0, 0, 1.0, 0.46, 0.08), K.red);
      bb.add(BOX, M(0, 0.36, 0.2, 0, 0, 0, 0.98, 0.05, 0.3), K.wood);
      var boat = c.propMesh(bb); scene.add(boat);
      floaters.push({ m: boat, x: bx, z: bz, y: -0.02, yaw: jyaw + 0.2, k: 1, drift: 1.3 });
      c.col(bx, bz, 1.2);
    })();

    // ================================================================= ice off the glacier's foot
    var ICE = { x: PW.GL.x0 + 4, z: PW.GL.z0 + 34 };
    for (i = 0; i < 11; i++) {
      var ia = rnd() * 6.283, ir = 9 + rnd() * 28, ix = ICE.x + Math.cos(ia) * ir * 1.5, iz = ICE.z - 6 + Math.sin(ia) * ir * 0.75, is = 0.5 + rnd() * rnd() * 1.9;
      if (H(ix, iz) > -0.6) continue;
      var ib = new PW.Builder();
      ib.add(PW.jitter(PW.ico(1), 0.24, 500 + i), M(0, 0, 0, rnd() * 0.3, rnd() * 6, rnd() * 0.3, is * 1.2, is * (0.32 + rnd() * 0.3), is), [K.ice, K.ice2, K.ice3][i % 3]);
      var im = c.propMesh(ib, { shine: 60 }); scene.add(im);
      floaters.push({ m: im, x: ix, z: iz, y: is * 0.05, yaw: rnd() * 6, k: 1, drift: i * 1.7, tip: 0.5 });
      if (is > 1.6) c.col(ix, iz, is * 0.9);
    }

    // ================================================================= chrome: the thing in the sky, and the ball on the rock
    var chromeU = function (o) { return Object.assign({ uTint: { value: new T.Color(o.tint || 0xe9eef5) }, uPanels: { value: new T.Vector2(o.px || 0, o.py || 0) }, uLamps: { value: 0 }, uLampCol: { value: new T.Color(o.lamp || 0xffd9a0) } }, SH.ENVU, SH.FOG); };
    function chrome(o) {
      return new T.ShaderMaterial({
        uniforms: chromeU(o), fog: false,
        vertexShader: 'varying vec3 vWp; varying vec3 vN; varying vec2 vUv; void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vWp = wp.xyz; vN = normalize(mat3(modelMatrix) * normal); vUv = uv; gl_Position = projectionMatrix * viewMatrix * wp; }',
        fragmentShader: [
          'uniform vec3 uTint; uniform vec2 uPanels; uniform float uLamps; uniform vec3 uLampCol; varying vec3 vWp; varying vec3 vN; varying vec2 vUv;', SH.AERIAL, SH.ENVCOL,
          'void main() {',
          '  vec3 N = normalize(vN), V = normalize(cameraPosition - vWp), R = reflect(-V, N);',
          '  float fr = pow(1.0 - max(dot(N, V), 0.0), 4.0);',
          '  vec3 c = envCol(R) * mix(uTint, vec3(1.0), fr);',
          '  if (uPanels.x > 0.0) {',
          '    vec2 f = fract(vUv * uPanels);',
          '    float seam = max(step(0.975, f.x), step(0.94, f.y));',
          '    c *= 1.0 - 0.4 * seam;',
          '    c *= 0.9 + 0.1 * step(0.5, fract(sin(dot(floor(vUv * uPanels), vec2(12.9898, 78.233))) * 43758.5453));',
          '    float lamp = step(0.5, fract(vUv.x * uPanels.x * 0.25)) * smoothstep(0.2, 0.0, abs(f.x - 0.5)) * smoothstep(0.12, 0.0, abs(f.y - 0.5)) * step(abs(vUv.y - 0.5), 0.5 / uPanels.y);',
          '    c += uLampCol * lamp * uLamps * 7.0;',
          '  }',
          '  gl_FragColor = vec4(aerial(c, vWp), 1.0);',
          '}'].join('\n')
      });
    }
    // three rings one inside another and a ball at the heart, hung above the pass: nobody remembers by whom
    var SKY = { x: -1330, y: 1500, z: -4090, R: 380 };
    var mega = new T.Group(); mega.position.set(SKY.x, SKY.y, SKY.z); mega.lookAt(0, 260, 0); scene.add(mega);
    var megaMat = chrome({ px: 120, py: 6, tint: 0xdfe6ee });
    var r1 = new T.Mesh(new T.TorusGeometry(SKY.R, 25, 18, 220), megaMat); mega.add(r1);
    var r2 = new T.Mesh(new T.TorusGeometry(SKY.R * 0.72, 14, 12, 160), megaMat); mega.add(r2);
    var r3 = new T.Mesh(new T.TorusGeometry(SKY.R * 0.46, 9, 10, 120), megaMat); mega.add(r3);
    var core = new T.Mesh(new T.SphereGeometry(42, 40, 24), chrome({ tint: 0xf2f5fa })); mega.add(core);
    [r1, r2, r3, core].forEach(function (m) { m.frustumCulled = false; });
    // the mirror ball on its rock, out off the west shore
    var BALL = PW.shoreAt(PI + 0.12, -17), ballR = 2.7;
    (function () {
      for (var n = 0; n < 9; n++) { var a = n / 9 * 6.283, rr = n < 3 ? 0.6 : 2.3 + rnd() * 1.1, s = n < 3 ? 1.9 : 0.8 + rnd() * 0.9; B.add(PW.jitter(PW.ico(1), 0.2, 700 + n), M(BALL.x + Math.cos(a) * rr, n < 3 ? -0.1 : -0.3, BALL.z + Math.sin(a) * rr, rnd() * 0.4, rnd() * 6, 0, s * 1.2, s * 0.6, s), n % 2 ? K.rock : K.rock2); }
      var ball = new T.Mesh(new T.SphereGeometry(ballR, 48, 32), chrome({ tint: 0xf4f7fb })); ball.position.set(BALL.x, 0.75 + ballR, BALL.z); ball.castShadow = true; scene.add(ball);
      c.col(BALL.x, BALL.z, 4.1); c.blk({ x: BALL.x, z: BALL.z, r: 3.4, h: 6.6 });
    })();

    // ================================================================= the old one: ten metres of marble on the north-west shore, looking out over the water
    var TS = -2.07, STAT = PW.shoreAt(TS, 7.5), SD = PW.shoreAt(TS, -4), statY = H(STAT.x, STAT.z);
    (function () {
      var st = PW.buildStatue(10, c.coarse ? 0.003 : 0.0025);
      st.position.set(STAT.x, statY + 0.9, STAT.z); st.rotation.y = yawTo(STAT.x, STAT.z, SD.x + 6, SD.z + 14); scene.add(st);
      for (var n = 0; n < 7; n++) { var a = n / 7 * 6.283 + 0.4, rr = 3.2 + rnd() * 1.6, s = 0.7 + rnd() * 1.1, px = STAT.x + Math.cos(a) * rr, pz = STAT.z + Math.sin(a) * rr; B.add(PW.jitter(PW.ico(1), 0.2, 900 + n), M(px, H(px, pz) + s * 0.2, pz, rnd() * 0.4, rnd() * 6, 0, s * 1.2, s * 0.6, s), n % 2 ? K.rock : K.rock2); }
      c.col(STAT.x, STAT.z, 3.4); c.blk({ x: STAT.x, z: STAT.z, r: 2.4, h: statY + 11 });
    })();

    // ================================================================= the way in: a river running down its valley to the lake, forest either side, herders' huts, a footbridge
    var river;
    (function () {
      var F = PW.FLY, gH = c.gridH, n, L;
      var rp = [], ru = [], ri = [], rows = 0, ry = [], HB = new PW.Builder();
      for (L = F.Ls + 4; L <= 3960; L += 10) { var w0 = 16 + 5 * Math.sin(L / 300) * Math.sin(L / 300), a5 = F.at(L, -w0), b5 = F.at(L, w0), c5 = F.at(L, 0); ry.push(Math.max(gH(a5.x, a5.z), gH(b5.x, b5.z), gH(c5.x, c5.z))); }
      function riverY(L) { var k0 = clamp(Math.round((L - F.Ls - 4) / 10), 2, ry.length - 3); return (ry[k0 - 2] + ry[k0 - 1] + ry[k0] + ry[k0 + 1] + ry[k0 + 2]) / 5 + 0.9; }    // laid over the ground as it is, smoothed along its length
      for (L = F.Ls + 4; L <= 3960; L += 10) {
        var w = 16 + 5 * Math.sin(L / 300) * Math.sin(L / 300), a = F.at(L, -w), b = F.at(L, w), y = riverY(L);
        rp.push(a.x, y, a.z, b.x, y, b.z); ru.push(0, L / 40, 1, L / 40);
        if (rows) { var o = rows * 2; ri.push(o - 2, o, o - 1, o, o + 1, o - 1); }
        rows++;
      }
      var rg = new T.BufferGeometry();
      rg.setAttribute('position', new T.Float32BufferAttribute(rp, 3)); rg.setAttribute('uv', new T.Float32BufferAttribute(ru, 2)); rg.setIndex(ri);
      river = new T.Mesh(rg, new T.ShaderMaterial({
        uniforms: Object.assign({ uTime: PW.U.uTime, uNoise: SH.NOISE, uBright: { value: new T.Color(1, 1, 1) }, uL0: { value: (F.Ls + 4) / 40 } }, SH.ENVU, SH.FOG), transparent: true, side: T.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
        vertexShader: 'varying vec3 vWp; varying vec2 vUv; void main() { vWp = position; vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
        fragmentShader: [
          'uniform float uTime; uniform float uL0; uniform sampler2D uNoise; uniform vec3 uBright; varying vec3 vWp; varying vec2 vUv;', SH.AERIAL, SH.ENVCOL,
          'void main() {',
          '  vec4 nz = texture2D(uNoise, vWp.xz / 60.0);',
          '  float e = abs(vUv.x - 0.5) * 2.0, water = 1.0 - smoothstep(0.5, 0.62, e + (nz.r - 0.5) * 0.5);',                 // braided: water down the middle, pale gravel bars either side
          '  vec2 g = texture2D(uNoise, vec2(vUv.x * 0.6, vUv.y * 1.6 + uTime * 0.11)).gb - 0.5;',
          '  vec3 N = normalize(vec3(g.x * 0.5, 1.0, g.y * 0.5)), V = normalize(cameraPosition - vWp);',
          '  float F = 0.03 + 0.97 * pow(1.0 - max(dot(N, V), 0.0), 5.0);',
          '  vec3 c = mix(uWaterC * 1.15, envCol(reflect(-V, N)), F) + uSunCol * pow(max(dot(N, normalize(uSunDir + V)), 0.0), 300.0) * 1.5;',
          '  c += uBright * 0.07 * smoothstep(0.55, 0.8, texture2D(uNoise, vec2(vUv.x * 1.6, vUv.y * 0.3 + uTime * 0.2)).r);',    // long pale streaks of faster water
          '  vec3 gravel = mix(vec3(0.15, 0.145, 0.135), vec3(0.3, 0.29, 0.27), nz.a) * (uBright * 0.9 + 0.05);',
          '  c = mix(gravel, c, water);',
          '  gl_FragColor = vec4(aerial(c, vWp), (1.0 - smoothstep(0.82, 1.0, e + (nz.a - 0.5) * 0.3)) * smoothstep(uL0, uL0 + 0.9, vUv.y));',
          '}'].join('\n')
      }));
      river.frustumCulled = false; river.renderOrder = 0.5; scene.add(river);

      // forest: thousands of dark firs in drifts up both sides of the valley, a few larches gone gold among them
      var tp = [], tn = [];
      [[0.36, 0.8, 0.04], [0.23, 0.72, 0.56]].forEach(function (q) {                 // two tiers, six faces each: a fir from any distance
        for (n = 0; n < 6; n++) {
          var a0 = n / 6 * 6.283, a1 = (n + 1) / 6 * 6.283, am = (a0 + a1) / 2, sl = Math.atan2(q[0], q[1]), ny = Math.sin(sl), nh = Math.cos(sl);
          tp.push(0, q[2] + q[1], 0, Math.sin(a1) * q[0], q[2], Math.cos(a1) * q[0], Math.sin(a0) * q[0], q[2], Math.cos(a0) * q[0]);
          for (var v3 = 0; v3 < 3; v3++) tn.push(Math.sin(am) * nh, ny, Math.cos(am) * nh);
        }
      });
      var tg = new T.BufferGeometry(); tg.setAttribute('position', new T.Float32BufferAttribute(tp, 3)); tg.setAttribute('normal', new T.Float32BufferAttribute(tn, 3));
      var NT = c.coarse ? 2000 : 3600, trees = new T.InstancedMesh(tg, new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide }), NT), placed = 0, tries = 0;
      var tm = new T.Matrix4(), tq = new T.Quaternion(), tv = new T.Vector3(), ts = new T.Vector3(), tc = new T.Color(), UPV = new T.Vector3(0, 1, 0);
      while (placed < NT && tries++ < NT * 14) {
        L = 300 + Math.pow(rnd(), 0.85) * 3000;
        var lat = (rnd() < 0.5 ? -1 : 1) * (30 + rnd() * rnd() * 900), p = F.at(L, lat);
        if (Math.sin(p.x / 71) * Math.sin(p.z / 57) + 0.6 * Math.sin(p.x / 23 + p.z / 31) < -0.25 + (Math.abs(lat) < 120 ? 0.5 : 0)) continue;      // drifts and clearings; thinner on the valley floor
        var ty = gH(p.x, p.z);
        if (ty < 2 || ty > 520 || Math.hypot(p.x, p.z) < 300) continue;
        if (Math.hypot(gH(p.x + 6, p.z) - ty, gH(p.x, p.z + 6) - ty) / 6 > 0.62) continue;
        var th2 = 8 + rnd() * 9, gold = rnd() < 0.045;
        trees.setMatrixAt(placed, tm.compose(tv.set(p.x, ty - 0.3, p.z), tq.setFromAxisAngle(UPV, rnd() * 6.283), ts.set(th2 * (0.85 + rnd() * 0.3), th2, th2 * (0.85 + rnd() * 0.3))));
        trees.setColorAt(placed, gold ? tc.setRGB(0.27 + rnd() * 0.06, 0.17, 0.025) : tc.setRGB(0.024 + rnd() * 0.022, 0.066 + rnd() * 0.045, 0.03 + rnd() * 0.016));
        placed++;
      }
      trees.count = placed; trees.instanceMatrix.needsUpdate = true; if (trees.instanceColor) trees.instanceColor.needsUpdate = true;
      trees.frustumCulled = false; scene.add(trees);
      out.trees = placed;

      // three hamlets of flat-roofed stone huts on the valley floor, each with a walled yard; and a footbridge
      [[760, 95], [1650, -105], [2550, 110]].forEach(function (hm, hi) {
        for (n = 0; n < 5; n++) {
          var hp = F.at(hm[0] + (n % 3) * 17 - 14 + rnd() * 5, hm[1] + (n > 2 ? 16 : 0) + rnd() * 5 + (hm[1] > 0 ? 1 : -1) * n * 3), hy = gH(hp.x, hp.z), yaw = Math.atan2(F.hx, F.hz) + (rnd() - 0.5) * 0.4, sx = 6 + rnd() * 3, sz = 4.5 + rnd() * 2;
          HB.add(BOX, M(hp.x, hy + 1.3, hp.z, 0, yaw, 0, sx, 3.2, sz), n % 2 ? K.rock : K.rock2);
          HB.add(BOX, M(hp.x, hy + 3.0, hp.z, 0, yaw, 0, sx + 0.7, 0.32, sz + 0.7), K.dark);
          HB.add(BOX, M(hp.x + Math.sin(yaw) * (sz / 2 + 0.02), hy + 0.95, hp.z + Math.cos(yaw) * (sz / 2 + 0.02), 0, yaw, 0, 1.0, 1.9, 0.1), K.woodDark);
          HB.add(BOX, M(hp.x - Math.cos(yaw) * (sx / 2 + 0.8), hy + 0.6, hp.z + Math.sin(yaw) * (sx / 2 + 0.8), 0, yaw, 0, 1.2, 1.2, sz * 0.7), K.wood);       // firewood against the wall
        }
        var yc = F.at(hm[0], hm[1] + (hm[1] > 0 ? 34 : -34)), yy = gH(yc.x, yc.z), yw = Math.atan2(F.hx, F.hz);
        [[0, 11, 24, 0.7], [0, -11, 24, 0.7], [12, 0, 0.7, 22], [-12, 0, 0.7, 22]].forEach(function (q) { HB.add(BOX, M(yc.x + Math.sin(yw) * q[1] + Math.cos(yw) * q[0], yy + 0.5, yc.z + Math.cos(yw) * q[1] - Math.sin(yw) * q[0], 0, yw, 0, q[2], 1.1, q[3]), K.rock2); });
        HB.add(PW.cyl(0.07, 0.09, 6, 5), M(yc.x, yy + 3, yc.z), K.woodDark);
        [K.blue, K.white, K.red, K.green, K.gold].forEach(function (col2, k2) { HB.add(BOX, M(yc.x + 0.35, yy + 5.6 - k2 * 0.55, yc.z, 0, yw, 0, 0.6, 0.42, 0.03), col2, { sway: 0.5, mat: 0 }); });
      });
      var br = F.at(800, 0), by = riverY(800) + 1.6, byaw = Math.atan2(-F.nz, F.nx);
      HB.add(BOX, M(br.x, by, br.z, 0, byaw, 0, 46, 0.3, 2.4), K.wood);
      [-15, 0, 15].forEach(function (q) { HB.add(BOX, M(br.x + F.nx * q, by - 1.3, br.z + F.nz * q, 0, byaw, 0, 1.4, 2.6, 2.0), K.rock2); });
      [-1, 1].forEach(function (sd) { HB.add(BOX, M(br.x + F.hx * 1.1 * sd, by + 0.6, br.z + F.hz * 1.1 * sd, 0, byaw, 0, 46, 0.08, 0.08), K.woodDark); });
      var huts = c.propMesh(HB, { attr: true }); huts.frustumCulled = false; scene.add(huts);
      out.introOnly = [trees, river, huts];
    })();

    // ================================================================= bubbles
    var NB = 22, bub = [], bubSeed = new Float32Array(NB * 2);
    var BUB = { x: -36, z: -8 };
    for (i = 0; i < NB; i++) {
      var hero = i < 5, br = hero ? [2.6, 1.5, 3.4, 1.1, 2.0][i] : 0.45 + rnd() * rnd() * 1.9, ba = rnd() * 6.283, bd = Math.sqrt(rnd()) * 27;
      var hx = [[-7.5, 33], [7, 30], [13, 52], [-4, 12], [-16, 46]][i] || [BUB.x + Math.cos(ba) * bd, BUB.z + Math.sin(ba) * bd];
      bub.push({ x: hx[0], z: hx[1], y: hero ? br + 0.8 + i * 0.9 : br * 0.92 + (i % 3 === 0 ? 0 : rnd() * 7), r: br, ph: rnd() * 40, s: 1, a: 1, state: 0, t: 0 });
      bubSeed[i * 2] = rnd(); bubSeed[i * 2 + 1] = 1;
    }
    var bubGeo = new T.SphereGeometry(1, 30, 20);
    bubGeo.setAttribute('aSeed', new T.InstancedBufferAttribute(bubSeed, 2));
    var bubU = Object.assign({ uTime: PW.U.uTime, uNoise: SH.NOISE, uBright: { value: new T.Color(1, 1, 1) } }, SH.ENVU, SH.FOG);
    var bubbles = new T.InstancedMesh(bubGeo, new T.ShaderMaterial({
      uniforms: bubU, transparent: true, depthWrite: false, side: T.DoubleSide, fog: false,
      vertexShader: [
        'attribute vec2 aSeed; varying vec3 vWp; varying vec3 vN; varying vec3 vL; varying vec2 vS;',
        'void main() { vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0); vWp = wp.xyz; vN = normalize(mat3(instanceMatrix) * normal); vL = normal; vS = aSeed; gl_Position = projectionMatrix * viewMatrix * wp; }'].join('\n'),
      fragmentShader: [
        'uniform float uTime; uniform sampler2D uNoise; uniform vec3 uBright; varying vec3 vWp; varying vec3 vN; varying vec3 vL; varying vec2 vS;', SH.AERIAL, SH.ENVCOL,
        'void main() {',
        '  vec3 N = normalize(vN), V = normalize(cameraPosition - vWp); if (!gl_FrontFacing) N = -N;',
        '  float nv = max(dot(N, V), 0.0), fr = pow(1.0 - nv, 2.2);',
        '  vec3 R = reflect(-V, N);',
        '  float sw = texture2D(uNoise, vL.xy * 0.33 + vec2(uTime * 0.02, vS.x)).r + texture2D(uNoise, vL.zy * 0.27 - vec2(uTime * 0.015, vS.x * 2.0)).r;',
        '  float ph = nv * 1.5 + sw * 1.1 + vS.x * 3.0;',
        '  vec3 irid = 0.5 + 0.5 * cos(6.2832 * (ph + vec3(0.0, 0.33, 0.67)));',
        '  vec3 c = envCol(R) * (0.2 + 0.85 * fr) + irid * uBright * (0.14 + 0.8 * fr);',
        '  float glint = pow(max(dot(R, normalize(uSunDir + vec3(0.0, 0.25, 0.0))), 0.0), 60.0);',
        '  c += uSunCol * glint * 0.9;',
        '  float a = (0.06 + 0.92 * fr + glint * 0.6) * vS.y * (gl_FrontFacing ? 1.0 : 0.4);',
        '  gl_FragColor = vec4(aerial(c, vWp), clamp(a, 0.0, 1.0));',
        '}'].join('\n')
    }), NB);
    bubbles.frustumCulled = false; bubbles.renderOrder = 3; scene.add(bubbles);
    var _m4 = new T.Matrix4(), _p3 = new T.Vector3(), _q4 = new T.Quaternion(), _s3 = new T.Vector3(), popNext = 2;
    // ================================================================= glass paper aeroplanes, circling
    var planes = [], NP = 16, planeMesh, signMesh, leadMesh, leadT = 0, planeSeed = new Float32Array(NP), statYaw = yawTo(STAT.x, STAT.z, SD.x + 6, SD.z + 14);
    (function () {
      function slab(pts, depth) {
        var sh = new T.Shape(); sh.moveTo(pts[0][0], pts[0][1]); for (var n = 1; n < pts.length; n++) sh.lineTo(pts[n][0], pts[n][1]); sh.closePath();
        var g = new T.ExtrudeGeometry(sh, { depth: depth, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 3, curveSegments: 1 });
        g.translate(0, 0, -depth / 2);
        return g.index ? g.toNonIndexed() : g;
      }
      // a dart, folded the way everyone folds one: two wings off a centre crease, and the keel you hold it by
      var wr = slab([[0.03, -0.9], [0.82, -0.9], [0.03, 1.1]], 0.05), wl = slab([[-0.03, -0.9], [-0.03, 1.1], [-0.82, -0.9]], 0.05), keel = slab([[1.1, 0.0], [-0.9, 0.0], [-0.9, -0.4]], 0.05);
      wr.rotateX(Math.PI / 2); wr.rotateZ(0.24); wl.rotateX(Math.PI / 2); wl.rotateZ(-0.24); keel.rotateY(-Math.PI / 2);
      /* round every edge off: one normal per point, shared by all the faces that meet there, so the glass looks poured */
      function pillow(parts) {
        var P = [], n, key, fa = new T.Vector3(), fb = new T.Vector3(), fc = new T.Vector3(), map = {};
        parts.forEach(function (g) { var a = g.attributes.position.array; for (n = 0; n < a.length; n++) P.push(a[n]); });
        var N = new Float32Array(P.length);
        for (n = 0; n < P.length; n += 9) {
          fa.set(P[n], P[n + 1], P[n + 2]); fb.set(P[n + 3], P[n + 4], P[n + 5]).sub(fa); fc.set(P[n + 6], P[n + 7], P[n + 8]).sub(fa); fb.cross(fc);
          for (var v = 0; v < 3; v++) { key = Math.round(P[n + v * 3] * 500) + '_' + Math.round(P[n + v * 3 + 1] * 500) + '_' + Math.round(P[n + v * 3 + 2] * 500); var m = map[key] || (map[key] = [0, 0, 0]); m[0] += fb.x; m[1] += fb.y; m[2] += fb.z; }
        }
        for (n = 0; n < P.length; n += 3) { key = Math.round(P[n] * 500) + '_' + Math.round(P[n + 1] * 500) + '_' + Math.round(P[n + 2] * 500); var q = map[key], l = 1 / (Math.hypot(q[0], q[1], q[2]) || 1); N[n] = q[0] * l; N[n + 1] = q[1] * l; N[n + 2] = q[2] * l; }
        var g2 = new T.BufferGeometry();
        g2.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g2.setAttribute('normal', new T.BufferAttribute(N, 3));
        return g2;
      }
      var pg = pillow([wr, wl, keel]), n;
      for (n = 0; n < NP; n++) {
        var near = n < 6, far = n >= 12;
        planes.push({ cx: near ? (rnd() - 0.5) * 120 : (rnd() - 0.5) * 1800, cz: near ? (rnd() - 0.5) * 160 - 20 : -600 - rnd() * 2600, r: near ? 60 + rnd() * 110 : 300 + rnd() * 700, h: near ? 22 + rnd() * 70 : 260 + rnd() * 900,
          w: (rnd() < 0.5 ? -1 : 1) * (near ? 0.05 + rnd() * 0.04 : 0.012 + rnd() * 0.02), ph: rnd() * 6.283, s: near ? 5 + rnd() * 9 : far ? 80 + rnd() * 90 : 26 + rnd() * 36 });
        planeSeed[n] = rnd();
      }
      pg.setAttribute('aSeed', new T.InstancedBufferAttribute(planeSeed, 1));
      planeMesh = new T.InstancedMesh(pg, new T.ShaderMaterial({
        uniforms: Object.assign({ uTime: PW.U.uTime, uNoise: SH.NOISE, uBright: bubU.uBright, uLamp: { value: 0 } }, SH.ENVU, SH.FOG), transparent: true, fog: false,
        vertexShader: [
          'attribute float aSeed; varying vec3 vWp; varying vec3 vN; varying vec3 vL; varying float vS;',
          'void main() { vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0); vWp = wp.xyz; vN = normalize(mat3(modelMatrix) * (mat3(instanceMatrix) * normal)); vL = position; vS = aSeed; gl_Position = projectionMatrix * viewMatrix * wp; }'].join('\n'),
        fragmentShader: [
          'uniform float uTime; uniform float uLamp; uniform sampler2D uNoise; uniform vec3 uBright; varying vec3 vWp; varying vec3 vN; varying vec3 vL; varying float vS;', SH.AERIAL, SH.ENVCOL,
          'void main() {',
          '  vec3 N = normalize(vN), V = normalize(cameraPosition - vWp);',
          '  float nv = abs(dot(N, V)), fr = pow(1.0 - nv, 2.6);',
          '  vec3 R = reflect(-V, N);',
          '  float sw = texture2D(uNoise, vL.xz * 0.4 + vec2(uTime * 0.012, vS)).r;',
          '  vec3 irid = 0.5 + 0.5 * cos(6.2832 * (nv * 1.1 + sw * 1.3 + vS * 2.0 + vec3(0.0, 0.33, 0.67)));',
          '  vec3 deep = vec3(0.02, 0.16, 0.9), pale = vec3(0.22, 0.6, 1.0);',                                           // blue glass, paler where it is thin
          '  vec3 c = mix(deep, pale, clamp(0.25 + 0.75 * N.y * 0.5 + 0.5 * sw, 0.0, 1.0)) * (uBright * 0.75 + 0.12);',
          '  c = mix(c, envCol(R), 0.1 + 0.5 * fr);',
          '  c += irid * uBright * (0.1 + 0.42 * fr) * vec3(0.9, 1.0, 1.15);',
          '  c += uSunCol * (pow(max(dot(R, uSunDir), 0.0), 90.0) * 1.4 + pow(max(dot(R, uSunDir), 0.0), 9.0) * 0.06);',
          '  c += vec3(0.75, 0.9, 1.0) * uBright * pow(fr, 1.5) * 0.5;',                                                    // the bright rim glass has
          '  c += vec3(0.12, 0.42, 1.0) * uLamp * (0.22 + 0.6 * fr);',                                                        // at night the glass holds a little light of its own
          '  gl_FragColor = vec4(aerial(c, vWp), 0.93 + 0.07 * fr);',
          '}'].join('\n')
      }), NP);
      planeMesh.frustumCulled = false; planeMesh.renderOrder = 2.5; scene.add(planeMesh);
      // the name over the statue, in the same glass: five fat letters, each a slab with its corners poured round
      var LET = {
        P: { w: 0.73, d: function (sh) { sh.moveTo(0, 0); sh.lineTo(0.24, 0); sh.lineTo(0.24, 0.34); sh.lineTo(0.4, 0.34); sh.absarc(0.4, 0.67, 0.33, -Math.PI / 2, Math.PI / 2, false); sh.lineTo(0, 1); sh.closePath();
          var h = new T.Path(); h.moveTo(0.24, 0.56); h.lineTo(0.4, 0.56); h.absarc(0.4, 0.67, 0.11, -Math.PI / 2, Math.PI / 2, false); h.lineTo(0.24, 0.78); h.closePath(); sh.holes.push(h); } },
        A: { w: 0.94, d: function (sh) { [[0, 0], [0.26, 0], [0.33, 0.22], [0.61, 0.22], [0.68, 0], [0.94, 0], [0.6, 1], [0.34, 1]].forEach(function (q, k) { if (k) sh.lineTo(q[0], q[1]); else sh.moveTo(q[0], q[1]); }); sh.closePath();
          var h = new T.Path(); h.moveTo(0.395, 0.44); h.lineTo(0.545, 0.44); h.lineTo(0.47, 0.7); h.closePath(); sh.holes.push(h); } },
        V: { w: 0.94, d: function (sh) { [[0, 1], [0.34, 0], [0.6, 0], [0.94, 1], [0.68, 1], [0.47, 0.32], [0.26, 1]].forEach(function (q, k) { if (k) sh.lineTo(q[0], q[1]); else sh.moveTo(q[0], q[1]); }); sh.closePath(); } },
        E: { w: 0.66, d: function (sh) { [[0, 0], [0.66, 0], [0.66, 0.22], [0.24, 0.22], [0.24, 0.39], [0.58, 0.39], [0.58, 0.61], [0.24, 0.61], [0.24, 0.78], [0.66, 0.78], [0.66, 1], [0, 1]].forEach(function (q, k) { if (k) sh.lineTo(q[0], q[1]); else sh.moveTo(q[0], q[1]); }); sh.closePath(); } },
        L: { w: 0.62, d: function (sh) { [[0, 0], [0.62, 0], [0.62, 0.22], [0.24, 0.22], [0.24, 1], [0, 1]].forEach(function (q, k) { if (k) sh.lineTo(q[0], q[1]); else sh.moveTo(q[0], q[1]); }); sh.closePath(); } }
      };
      var word = 'PAVEL', gap = [0.1, -0.1, 0.1, 0.1], total = 0, x0 = 0, parts2 = [];
      word.split('').forEach(function (ch, k) { total += LET[ch].w + (k < 4 ? gap[k] : 0); });
      word.split('').forEach(function (ch, k) {
        var sh = new T.Shape(); LET[ch].d(sh);
        var g = new T.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.055, bevelSize: 0.05, bevelSegments: 3, curveSegments: 10 });
        g.translate(x0 - total / 2, 0, -0.1); x0 += LET[ch].w + (k < 4 ? gap[k] : 0);
        parts2.push(g.index ? g.toNonIndexed() : g);
      });
      var sg = pillow(parts2);
      sg.setAttribute('aSeed', new T.InstancedBufferAttribute(new Float32Array([0.37]), 1));
      signMesh = new T.InstancedMesh(sg, planeMesh.material, 1);
      signMesh.frustumCulled = false; signMesh.renderOrder = 2.6; scene.add(signMesh);
      // and one that leads the way in: it flies just ahead of the lens all the way up the valley, then pulls up and away over the lake
      leadMesh = new T.InstancedMesh(pg, planeMesh.material, 1);
      leadMesh.setMatrixAt(0, new T.Matrix4()); leadMesh.frustumCulled = false; leadMesh.renderOrder = 2.7; leadMesh.visible = false; leadMesh.rotation.order = 'YXZ'; scene.add(leadMesh); out.lead = leadMesh;
    })();
    var _pe = new T.Euler(), planeIn = 0;


    out.pops = 0;
    function pop(b) { if (b.state === 0) { b.state = 1; b.t = 0; out.pops++; if (out.onPop) out.onPop(b); } }

    // sparkles on the water, because the year is 2000 somewhere
    (function () {
      for (var n = 0; n < 7; n++) { var s = new T.Sprite(new T.SpriteMaterial({ map: c.starTex, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false })); s.renderOrder = 4; scene.add(s); dyn.push({ kind: 'twinkle', m: s, ph: n / 7, k: n }); }
    })();

    // ================================================================= what the duck does where
    function qYaw(y) { return new T.Quaternion().setFromAxisAngle(UP, y); }
    function simple(id, x, z, yaw, ax, az, o) {
      var pS = new T.Vector3(x, 0, z), qS = qYaw(yaw);
      return Object.assign({ id: id, approach: { x: ax, z: az }, approachYaw: yaw, focus: { x: x, z: z, r: 1.8 }, radius: 1.5, hop: 0, wS: 0,
        settle: function (p, q) { p.copy(pS); q.copy(qS); }, update: function (dt, t, w) { this.wS = damp(this.wS, w, 4, dt); } }, o);
    }
    function quack(p, t, every, at2) { var cyc = (t + at2) % every; if (cyc < 0.5) p.beak = 0.5 + 0.5 * Math.sin(cyc * 38); }

    var HOME = PW.shoreAt(TS, -17.5);                             // the duck lives at the statue's feet now
    var home = simple('home', HOME.x, HOME.z, yawTo(HOME.x, HOME.z, STAT.x, STAT.z) + 0.5, HOME.x + 2, HOME.z + 3, {
      pose: function (p, t) {                                    // alone in the middle of all this, and fine about it
        p.hy = Math.sin(t * 0.4) * 0.6 + Math.sin(t * 0.19 + 1) * 0.25; p.hp = Math.sin(t * 0.7) * 0.05 - 0.04;
        var wag = Math.max(0, Math.sin(t * 0.5) - 0.9) * 10; p.roll = Math.sin(t * 18) * 0.08 * wag;
        quack(p, t, 8, 3);
      }
    });
    var FL = PW.shoreAt(TF, -4.5);
    var flags = simple('flags', FL.x, FL.z, yawTo(FL.x, FL.z, SITE.x, SITE.z), FL.x - 3, FL.z - 2, {
      pose: function (p, t) {                                    // in the shallows, head going side to side after the flags
        p.hp = -0.3 + Math.sin(t * 0.5) * 0.05; p.hy = Math.sin(t * 0.9) * 0.3; p.py = 0.02;
        quack(p, t, 6.5, 1);
      }
    });
    var BS = { x: BUB.x + 3, z: BUB.z + 5 };
    var bubS = simple('bubbles', BS.x, BS.z, yawTo(BS.x, BS.z, BUB.x - 6, BUB.z - 8), BS.x + 3, BS.z + 3, {
      radius: 2.4,
      pose: function (p, t) {                                    // jumping at them, one after another
        var u = (t * 0.55) % 1, up = u < 0.45 ? Math.sin(u / 0.45 * PI) : 0;
        p.py = up * 1.05; p.pitch = -0.3 * up + (u > 0.45 && u < 0.6 ? 0.12 : 0); p.hp = -0.35 * up; p.sq = u > 0.45 && u < 0.62 ? -0.1 : 0.05 * up;
        if (up > 0.6) p.beak = 0.7;
      }
    });
    var MS = { x: BALL.x + 6.2, z: BALL.z + 2.2 };
    var mirror = simple('mirror', MS.x, MS.z, yawTo(MS.x, MS.z, BALL.x, BALL.z), MS.x + 3, MS.z + 2, {
      pose: function (p, t) {                                    // looking for itself in the ball: one side of the head, then the other
        var s = Math.sin(t * 0.55); p.hr = smooth(Math.abs(s) * 2.2) * 0.38 * (s > 0 ? 1 : -1); p.hp = -0.3; p.hy = Math.sin(t * 0.3) * 0.1;
        quack(p, t, 7, 2);
      }
    });
    var statS = simple('statue', SD.x, SD.z, yawTo(SD.x, SD.z, STAT.x, STAT.z), SD.x + 3, SD.z + 4, {
      pose: function (p, t) {                                    // a very small duck looking a very long way up
        p.hp = -0.62 + Math.sin(t * 0.35) * 0.03; p.pitch = -0.16; p.hy = Math.sin(t * 0.2) * 0.08; p.sq = 0.03;
        quack(p, t, 9, 4);
      }
    });
    var RS = { x: 14, z: -52 };
    var ring = simple('ring', RS.x, RS.z, yawTo(RS.x, RS.z, SKY.x, SKY.z), RS.x + 2, RS.z + 5, {
      pose: function (p, t) { p.hp = -0.55 + Math.sin(t * 0.4) * 0.04; p.pitch = -0.12; p.hy = Math.sin(t * 0.23) * 0.12; p.beak = 0.25 + 0.2 * smooth(Math.sin(t * 0.6) * 2); }   // beak open at the sky
    });
    var GS = { x: ICE.x - 12, z: ICE.z + 6 };
    var ice = simple('glacier', GS.x, GS.z, yawTo(GS.x, GS.z, PW.GL.x0 + 6, PW.GL.z0 - 60), GS.x - 2, GS.z + 5, {
      pose: function (p, t) {                                    // cold: fluffed up, a shiver now and then
        var sh = smooth(Math.sin(t * 0.9) * 4 - 2.6); p.sq = 0.06; p.hp = -0.16; p.roll = Math.sin(t * 26) * 0.045 * sh; p.hy = Math.sin(t * 26 + 1) * 0.08 * sh + Math.sin(t * 0.35) * 0.2; p.py = -0.02;
      }
    });
    var nightS = simple('night', HOME.x + 5, HOME.z + 7, 2.4, HOME.x + 7, HOME.z + 9, {
      pose: function (p, t) { p.eyes = 0.06; p.hp = 0.26; p.hy = 0.5; p.sq = Math.sin(t * 1.1) * 0.035; p.py = -0.03; }
    });
    out.spots = [home, flags, bubS, mirror, statS, ring, ice, nightS];
    out.SKY = SKY;
    out.startAz = Math.atan2(HOME.x - STAT.x, -(HOME.z - STAT.z)) / PW.D2R - 4;    // behind the duck, looking past it up at the statue

    // zzz over the sleeping duck
    var zs = [];
    (function () {
      var cv = document.createElement('canvas'); cv.width = cv.height = 64; var g = cv.getContext('2d');
      g.font = '900 54px "Bagel Fat One", "Arial Black", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.fillText('z', 32, 30);
      var tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace;
      for (var n = 0; n < 3; n++) { var s = new T.Sprite(new T.SpriteMaterial({ map: tx, transparent: true, opacity: 0, depthWrite: false, fog: false })); s.renderOrder = 5; scene.add(s); zs.push(s); }
    })();

    // waypoints over open water, so a way round the ice and the rock can always be found
    out.nav = [];
    for (var gx = -150; gx <= 150; gx += 22) for (var gz = -190; gz <= 190; gz += 22) if (H(gx, gz) < -0.7 && PW.glacierAt(gx, gz) < 0.01) out.nav.push([gx, gz]);
    out.spots.forEach(function (s2) { out.nav.push([s2.approach.x, s2.approach.z]); });

    var _c = new T.Color();
    out.setEnv = function (e) {
      megaMat.uniforms.uLamps.value = e.lamps; planeMesh.material.uniforms.uLamp.value = e.lamps;
      river.material.uniforms.uBright.value.copy(bubU.uBright.value);
      bubU.uBright.value.copy(e.hemiS).multiplyScalar(e.hemiI * 0.55).add(_c.copy(e.sunCol).multiplyScalar(e.sunI * 0.22));
    };
    out.update = function (dt, t, st) {
      var n, f, d;
      for (n = 0; n < floaters.length; n++) {
        f = floaters[n];
        var x = f.x + Math.sin(t * 0.11 + f.drift) * 0.6, z = f.z + Math.cos(t * 0.09 + f.drift * 1.3) * 0.6;
        var wy = PW.waveY(x, z, t), sx = (PW.waveY(x + 0.6, z, t) - PW.waveY(x - 0.6, z, t)) / 1.2, sz = (PW.waveY(x, z + 0.6, t) - PW.waveY(x, z - 0.6, t)) / 1.2;
        f.m.position.set(x, f.y + wy * f.k, z);
        f.m.rotation.set(sz * 0.6 * (f.tip || 1), f.yaw + Math.sin(t * 0.07 + f.drift) * 0.15, -sx * 0.6 * (f.tip || 1));
      }
      r2.rotation.set(0.9, t * 0.05, 0); r3.rotation.set(-0.7 + Math.sin(t * 0.03) * 0.3, 0, t * 0.08, 'ZXY');
      // bubbles: drift, burst on the duck, come back
      var p = pog.root.position, near = null, nd = 1e9, playing = bubS.wS > 0.6;
      for (n = 0; n < NB; n++) {
        var b = bub[n];
        var bx = b.x + Math.sin(t * 0.13 + b.ph) * 2.2 + Math.sin(t * 0.31 + b.ph * 2) * 0.5, bz = b.z + Math.cos(t * 0.11 + b.ph * 1.4) * 2.2, by = b.y + Math.sin(t * 0.37 + b.ph) * 0.35 * Math.min(1, b.r);
        if (b.state === 0) {
          b.s = Math.min(1, b.s + dt / 1.3); b.a = 1;
          d = Math.hypot(bx - p.x, by - (p.y + 0.6), bz - p.z);
          if (d < b.r + 0.75) pop(b);
          else if (d < nd && b.r < 2.2) { nd = d; near = b; }
        } else if (b.state === 1) { b.t += dt; b.s = 1 + b.t * 1.4; b.a = 1 - b.t / 0.16; if (b.t > 0.16) { b.state = 2; b.t = 2.5 + (b.ph % 3); b.a = 0; } }
        else { b.t -= dt; if (b.t <= 0) { b.state = 0; b.s = 0.02; } }
        var wob = 1 + Math.sin(t * 2.1 + b.ph) * 0.025 * b.s;
        _m4.compose(_p3.set(bx, by, bz), _q4.identity(), _s3.set(b.r * b.s * wob, b.r * b.s / wob, b.r * b.s * wob));
        bubbles.setMatrixAt(n, _m4); bubSeed[n * 2 + 1] = b.a * smooth(b.s * 3);
      }
      if (playing) { popNext -= dt; if (popNext <= 0 && near && nd < 9) { pop(near); popNext = 1.82; } }
      bubbles.instanceMatrix.needsUpdate = true; bubGeo.attributes.aSeed.needsUpdate = true;
      // nothing flies at the lens while it is coming in: the planes keep well clear of it, and only settle into the sky over the lake once it has arrived
      var arriving = st.intro !== undefined && st.intro < 1, cp = st.camera.position;
      planeIn = arriving ? 0 : Math.min(1, planeIn + dt / 5);
      // the one that led the way in is flown from main.js while the lens is travelling; after that it simply carries on up and away
      if (arriving) leadT = 0;
      else if (leadMesh.visible) {
        leadT += dt; leadMesh.translateZ(46 * dt); leadMesh.position.y += 7 * dt;
        leadMesh.scale.setScalar(4.2 * (1 - smooth((leadT - 7) / 8)) + 1e-4);
        if (leadT > 15) leadMesh.visible = false;
      }
      var grown = smooth(planeIn);
      for (n = 0; n < NP; n++) {
        var pl = planes[n], pa = pl.ph + t * pl.w, dir = pl.w > 0 ? 1 : -1;
        _p3.set(pl.cx + Math.cos(pa) * pl.r, pl.h + Math.sin(t * 0.23 + pl.ph * 3) * pl.s * 0.5, pl.cz + Math.sin(pa) * pl.r);
        _q4.setFromEuler(_pe.set(-0.06 + Math.cos(t * 0.23 + pl.ph * 3) * 0.1, Math.atan2(-Math.sin(pa) * dir, Math.cos(pa) * dir), dir * 0.42, 'YXZ'));
        var away = Math.hypot(_p3.x - cp.x, _p3.y - cp.y, _p3.z - cp.z), ps = pl.s * Math.max(grown, smooth((away - 500 - pl.s * 4) / 400)) + 1e-4;
        planeMesh.setMatrixAt(n, _m4.compose(_p3, _q4, _s3.set(ps, ps, ps)));
      }
      planeMesh.instanceMatrix.needsUpdate = true;
      _p3.set(STAT.x, statY + 13.6 + Math.sin(t * 0.6) * 0.35, STAT.z);
      _q4.setFromEuler(_pe.set(Math.sin(t * 0.4) * 0.04, statYaw + Math.sin(t * 0.22) * 0.14, 0, 'YXZ'));
      signMesh.setMatrixAt(0, _m4.compose(_p3, _q4, _s3.set(5.4, 5.4, 5.4))); signMesh.instanceMatrix.needsUpdate = true;
      for (n = 0; n < dyn.length; n++) {
        d = dyn[n];
        var slot = Math.floor(t * 0.4 + d.ph * 7), tu = (t * 0.4 + d.ph * 7) % 1, tg = st.target || p;
        var hx2 = PW.hash3(slot, d.k, 1.7), hz2 = PW.hash3(d.k, slot, 4.1), tr = 3 + hx2 * 16, ta = hz2 * 6.283, tx2 = tg.x + Math.cos(ta) * tr, tz2 = tg.z + Math.sin(ta) * tr;
        var wet = H(tx2, tz2) < -0.1 ? 1 : 0;
        d.m.position.set(tx2, 0.2, tz2); d.m.scale.setScalar((0.35 + hx2 * 0.7) * Math.sin(tu * PI)); d.m.material.opacity = Math.sin(tu * PI) * wet * (1 - (st.night || 0) * 0.6) * 0.9; d.m.material.rotation = tu * 1.2;
      }
      var asleep = nightS.wS;
      for (n = 0; n < zs.length; n++) {
        var zu = (t * 0.28 + n / 3) % 1;
        zs[n].position.set(p.x + 0.45 + zu * 0.7 + Math.sin(zu * 6) * 0.12, p.y + 1.05 + zu * 1.5, p.z + 0.1);
        zs[n].scale.setScalar(0.32 + zu * 0.4); zs[n].material.opacity = asleep * Math.sin(zu * PI) * 0.95;
      }
    };
    return out;
  };
})();
