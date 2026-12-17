/* The old one: a marble man ten metres tall, bare to the waist, in heavy trousers with pockets. Weathered, veined, lichen on the shoulders.
   He is modelled the way a sculptor would rough him out: lumps of clay pressed together until they run into one another, then skinned. */
(function () {
  'use strict';
  if (!window.THREE) return;
  var T = THREE, PW = window.PW;

  PW.buildStatue = function (height, headCell, bodyCell) {
    var SH = PW.SH, BODY = [], CLOTH = [], G = BODY;
    var _e = new T.Euler(), _m4 = new T.Matrix4();
    function rot(ax, ay, az) { if (!ax && !ay && !az) return null; var e = _m4.makeRotationFromEuler(_e.set(ax || 0, ay || 0, az || 0)).elements; return [e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10]]; }   // rows of the inverse
    function push(p, k, sub, x0, x1, y0, y1, z0, z1) { var pad = k + 0.03; p.k = Math.max(k, 1e-4); p.sub = !!sub; p.b = [x0 - pad, x1 + pad, y0 - pad, y1 + pad, z0 - pad, z1 + pad]; G.push(p); }
    function ell(x, y, z, rx, ry, rz, k, ax, ay, az, sub) { var m = Math.max(rx, ry, rz); push({ t: 0, x: x, y: y, z: z, rx: rx, ry: ry, rz: rz, R: rot(ax, ay, az) }, k, sub, x - m, x + m, y - m, y + m, z - m, z + m); }
    function cone(a, b, r0, r1, k, sub) { var m = Math.max(r0, r1); push({ t: 1, a: a, d: [b[0] - a[0], b[1] - a[1], b[2] - a[2]], r0: r0, r1: r1 }, k, sub, Math.min(a[0], b[0]) - m, Math.max(a[0], b[0]) + m, Math.min(a[1], b[1]) - m, Math.max(a[1], b[1]) + m, Math.min(a[2], b[2]) - m, Math.max(a[2], b[2]) + m); }
    function box(x, y, z, hx, hy, hz, rd, k, ax, ay, az) { var m = Math.hypot(hx, hy, hz) + rd; push({ t: 2, x: x, y: y, z: z, hx: hx, hy: hy, hz: hz, rd: rd, R: rot(ax, ay, az) }, k, false, x - m, x + m, y - m, y + m, z - m, z + m); }
    function ring(x, y, z, rx, rz, tube, k) { push({ t: 3, x: x, y: y, z: z, rx: rx, rz: rz, tube: tube }, k, false, x - rx - tube, x + rx + tube, y - tube, y + tube, z - rz - tube, z + rz + tube); }
    function both(fn) { fn(-1); fn(1); }

    // ---- the body ----------------------------------------------------------------------------------------------------
    G = BODY;
    ell(0, 1.05, 0.0, 0.15, 0.12, 0.098, 0.05); ell(0, 1.17, 0.006, 0.142, 0.13, 0.098, 0.05); ell(0, 1.34, 0.008, 0.188, 0.16, 0.114, 0.05); ell(0, 1.45, 0.0, 0.232, 0.1, 0.11, 0.05);
    cone([0, 1.52, -0.008], [0, 1.69, 0.01], 0.068, 0.057, 0.03);                                                    // neck
    ell(0, 1.6, 0.058, 0.016, 0.022, 0.012, 0.012);
    both(function (sd) {
      ell(sd * 0.104, 1.402, 0.08, 0.116, 0.082, 0.066, 0.018, 0.1, sd * 0.2, sd * 0.1);                                // chest
      ell(sd * 0.19, 1.345, -0.035, 0.062, 0.13, 0.085, 0.045, 0, 0, sd * -0.2);                                         // the wide muscle of the back
      cone([sd * 0.03, 1.6, -0.022], [sd * 0.2, 1.525, -0.02], 0.05, 0.046, 0.04);                                    // neck down to shoulder
      [[1.285, 0.106], [1.222, 0.094], [1.158, 0.094], [1.094, 0.08]].forEach(function (q, n) { ell(sd * (0.046 - n * 0.002), q[0], q[1], 0.044, 0.031, 0.02, 0.014); });   // the belly, four rows
      [1.31, 1.262, 1.214].forEach(function (y, n) { ell(sd * (0.152 - n * 0.012), y, 0.07 - n * 0.004, 0.028, 0.017, 0.028, 0.014, 0, 0, sd * 0.5); });                        // ribs
      ell(sd * 0.122, 1.1, 0.03, 0.04, 0.085, 0.07, 0.03, 0, 0, sd * 0.1);
      ell(sd * 0.264, 1.475, -0.004, 0.08, 0.098, 0.086, 0.035, 0, 0, sd * 0.22);                                     // shoulder
      var s = [sd * 0.29, 1.44, 0.0], e = [sd * 0.378, 1.165, -0.03], w = [sd * 0.428, 0.915, 0.07];
      cone(s, e, 0.058, 0.046, 0.03);
      ell(sd * 0.327, 1.33, 0.022, 0.044, 0.092, 0.048, 0.02, 0.08, 0, sd * 0.28); ell(sd * 0.342, 1.32, -0.042, 0.04, 0.1, 0.04, 0.02, 0, 0, sd * 0.28);       // front and back of the arm
      cone(e, w, 0.049, 0.031, 0.025);
      ell(sd * 0.39, 1.105, 0.0, 0.04, 0.078, 0.046, 0.022, 0.3, 0, sd * 0.2);
      ell(sd * 0.438, 0.852, 0.092, 0.023, 0.052, 0.041, 0.012, 0.3, 0, sd * 0.08);                                   // hand, open
      for (var f = 0; f < 4; f++) cone([sd * 0.441, 0.812, 0.066 + f * 0.021], [sd * (0.44 - 0.006 * f), 0.728 + Math.abs(f - 1.3) * 0.009, 0.082 + f * 0.026], 0.0125, 0.0095, 0.004);
      cone([sd * 0.43, 0.86, 0.125], [sd * 0.404, 0.795, 0.152], 0.015, 0.011, 0.006);
    });
    cone([0, 1.065, 0.128], [0, 1.33, 0.142], 0.012, 0.014, 0.014, true);                                             // the line down the middle
    cone([0, 1.36, 0.16], [0, 1.47, 0.135], 0.022, 0.014, 0.02, true);
    ell(0, 1.076, 0.098, 0.011, 0.013, 0.012, 0.006, 0, 0, 0, true);                                                  // navel
    ring(0.4255, 0.93, 0.064, 0.036, 0.034, 0.0065, 0.003);                                                           // a cord at the right wrist

    // ---- the head. The skull and jaw are pressed clay like the rest; the face is then carved into the front of it as relief, and the hair laid on.
    var FACE = [];
    G = FACE;
    cone([0, 1.585, -0.008], [0, 1.69, 0.008], 0.064, 0.057, 0.02);                                                   // neck
    ell(0, 1.612, 0.05, 0.013, 0.018, 0.012, 0.012);
    ell(0, 1.79, -0.012, 0.072, 0.09, 0.097, 0.03);                                                                   // skull
    ell(0, 1.735, 0.02, 0.056, 0.088, 0.072, 0.03);                                                                   // the mask of the face
    ell(0, 1.692, 0.02, 0.047, 0.042, 0.066, 0.02);                                                                    // jaw
    ell(0, 1.666, 0.06, 0.022, 0.018, 0.022, 0.016);                                                                  // chin
    both(function (sd) {
      ell(sd * 0.043, 1.69, -0.012, 0.02, 0.03, 0.03, 0.02);                                                          // angle of the jaw
      ell(sd * 0.05, 1.742, 0.035, 0.02, 0.018, 0.03, 0.02);                                                          // the width at the cheekbones
      ell(sd * 0.074, 1.752, -0.016, 0.0065, 0.027, 0.016, 0.004, 0, sd * 0.25, sd * -0.1);                             // ear
      ell(sd * 0.0795, 1.755, -0.012, 0.004, 0.016, 0.008, 0.003, 0, sd * 0.25, 0, true);
      ell(sd * 0.0715, 1.73, -0.011, 0.005, 0.008, 0.007, 0.004);
    });
    function gs(a) { return Math.exp(-a * a); }
    function sm(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
    /* the face, as how far each point of it stands proud of the mask (metres): a straight nose, deep-set eyes under level brows drawn together, a firm mouth, a short full beard */
    function faceD(x, y) {
      var ax = Math.abs(x), D = 0, t;
      // nose
      if (y < 1.78 && y > 1.706 && ax < 0.032) {
        t = (1.774 - y) / (1.774 - 1.7235);
        if (t >= 0 && t <= 1) D += (0.0035 + 0.0225 * Math.pow(t, 1.2)) * Math.exp(-Math.pow(ax / (0.0052 + 0.0042 * t), 2.3));
        else if (t > 1) D += 0.026 * Math.exp(-Math.pow(ax / 0.0094, 2.3)) * (1 - sm((1.7235 - y) / 0.0085));
        D += 0.003 * gs(ax / 0.0075) * gs((y - 1.7245) / 0.0065);
        D += 0.0085 * gs((ax - 0.0118) / 0.0052) * gs((y - 1.7195) / 0.0058);
        D -= 0.007 * gs((ax - 0.0062) / 0.003) * gs((y - 1.7146) / 0.0024);
      }
      // eyes
      var ex = ax - 0.0312, ey = y - 1.7622;
      if (ey > -0.03 && ey < 0.03 && ax < 0.075) {
        D -= 0.0125 * Math.exp(-Math.pow(ex / 0.021, 2) - Math.pow((ey - 0.0008) / 0.0125, 2));
        D -= 0.0045 * gs((ax - 0.0165) / 0.0075) * gs((ey - 0.002) / 0.009);
        var q = ex / 0.0142, open = 1 - q * q;
        if (open > 0) {
          var tilt = ex * 0.06, yU = 0.0047 * Math.pow(open, 0.75) + tilt, yL = -0.0034 * Math.pow(open, 0.9) + tilt, ends = sm(open * 4);
          var inEye = sm((yU - ey) / 0.0012) * sm((ey - yL) / 0.0012);
          D += 0.0085 * Math.sqrt(Math.max(0, 1 - (ex * ex + ey * ey) / (0.0165 * 0.0165))) * inEye;
          var ri = Math.hypot(ex + 0.0006, ey - 0.0006);
          D -= (0.0011 * gs((ri - 0.0039) / 0.0007) + 0.0022 * gs(ri / 0.0017)) * inEye;
          D += 0.0085 * gs((ey - yU - 0.0024) / 0.0026) * ends;
          D += 0.0052 * gs((ey - yL + 0.0018) / 0.0022) * ends;
          D -= 0.0028 * gs((ey - yU - 0.0078) / 0.0018) * sm(open * 3);
        }
      }
      // brows: the bone, then the hair on it, lower toward the middle
      var yB = 1.7772 + 0.0042 * sm((ax - 0.012) / 0.022) - 0.0036 * sm((ax - 0.04) / 0.02);
      D += 0.0052 * gs((y - 1.7795) / 0.0085) * sm((ax - 0.004) / 0.012) * (1 - sm((ax - 0.05) / 0.016));
      D += (0.0026 + 0.0007 * Math.sin(ax * 1300 + y * 700)) * gs((y - yB) / (0.0036 - 0.0012 * sm((ax - 0.03) / 0.02))) * sm((ax - 0.0105) / 0.004) * (1 - sm((ax - 0.047) / 0.007));
      D += 0.0028 * gs(x / 0.011) * gs((y - 1.7785) / 0.0085);
      D -= 0.0016 * gs((ax - 0.0056) / 0.0011) * gs((y - 1.7815) / 0.0075);
      D -= 0.0006 * gs((y - 1.8035) / 0.0011) * gs(x / 0.03) + 0.0005 * gs((y - 1.8145) / 0.0011) * gs(x / 0.026);
      // cheeks
      D += 0.0055 * gs((ax - 0.046) / 0.016) * gs((y - 1.741) / 0.0115);
      D -= 0.0048 * gs((ax - 0.041) / 0.014) * gs((y - 1.711) / 0.016);
      // mouth
      var yT = 1.7022;
      if (y < 1.716 && y > 1.672 && ax < 0.04) {
        D += 0.0042 * gs(x / 0.023) * gs((y - 1.6975) / 0.0135);
        var lx = ax / 0.0205, lw = 1 - lx * lx, lw2 = 1 - (ax / 0.0175) * (ax / 0.0175);
        if (lw > 0) {
          var yM = 1.6962 - 0.0011 * lx * lx, yLo = yM - 0.0074 * Math.pow(Math.max(0, lw2), 0.8);
          yT = yM + 0.0056 * Math.pow(lw, 0.7) * (1 - 0.22 * gs(x / 0.0035));
          if (y > yM && y < yT) D += 0.0042 * Math.sin(Math.PI * Math.pow((y - yM) / (yT - yM), 0.7));
          if (y < yM && y > yLo) D += 0.0056 * Math.sin(Math.PI * Math.pow((yM - y) / (yM - yLo), 0.75));
          D -= 0.0034 * gs((y - yM) / 0.0011) * sm(lw * 5);
        }
        D -= 0.0019 * gs(x / 0.0028) * gs((y - 1.7085) / 0.0045);
        D -= 0.0036 * gs(x / 0.013) * gs((y - 1.6815) / 0.0038);
      }
      D += 0.0052 * gs(x / 0.017) * gs((y - 1.6645) / 0.0105);
      // beard and moustache: a few millimetres of close curls from the ear down round the jaw and across the lip
      var cheekLine = 1.693 + 0.052 * sm((ax - 0.024) / 0.032);
      var bm = sm((cheekLine - y + 0.003 * Math.sin(ax * 300 + y * 120)) / 0.009) * sm((y - 1.642) / 0.006);
      bm *= 1 - sm((0.0215 - ax) / 0.003) * sm((y - 1.6865) / 0.002) * sm((1.7028 - y) / 0.002);
      var ms = sm((0.027 - ax) / 0.004) * sm((y - (1.7022 - 0.009 * sm((ax - 0.012) / 0.012))) / 0.002) * sm((1.7142 - y) / 0.003) * (1 - 0.45 * gs(x / 0.0026));
      var hairy = Math.max(bm, ms);
      if (hairy > 0) D += hairy * (0.0021 + 0.0016 * ms + 0.0008 * Math.sin(ax * 430 + y * 210 + 2.4 * Math.sin(y * 150 + ax * 90)) + 0.0006 * Math.sin(y * 640 - ax * 260 + 2 * Math.sin(ax * 310)));
      return D;
    }
    /* the hair: thick and lifted off the forehead, swept back in locks; short at the sides */
    function hairD(x, y, z) {
      if (y < 1.7) return 0;
      var yH = 1.8335 - 3.6 * x * x + 0.0015 * Math.sin(x * 260);
      yH += (1.748 - yH) * sm((0.045 - z) / 0.02); yH += (1.781 - yH) * sm(-z / 0.012); yH += (1.705 - yH) * sm((-0.03 - z) / 0.02);
      var m = sm((y - yH) / 0.005);
      if (m <= 0) return 0;
      var sK = sm((1.838 - y) / 0.04), rise = 0.22 + 0.78 * sm((y - yH) / 0.02);
      var top = (0.013 + 0.02 * gs((z - 0.042) / 0.045) * gs((x - 0.006) / 0.06) + 0.005 * gs((z + 0.03) / 0.05)) * rise;
      var c = x + 0.011 * Math.sin(z * 31 + 0.8) + 0.005 * Math.sin(z * 67 + x * 40);                                // the sweep: back, and a little to one side
      var locks = 0.0036 * Math.sin(c * 140 + 2.5 * Math.sin(z * 37 + x * 50)) * (0.6 + 0.4 * Math.sin(z * 23 + x * 61))
        + 0.0018 * Math.sin(c * 420 + 3 * Math.sin(z * 70 + x * 90)) + 0.0008 * Math.sin(c * 900 + z * 130);
      var side = 0.0009 * Math.sin((y + 0.004 * Math.sin(z * 60)) * 620) + 0.0005 * Math.sin(y * 1300 + z * 300);
      return m * (top + (0.0045 - top) * sK + (locks * (1 - sK) * rise + side * sK) * m);
    }

    // ---- trousers: heavy cloth low on the hips, a pocket on each thigh, a wrap across the front ----------------------------
    G = CLOTH;
    ell(0, 0.9, 0.004, 0.198, 0.15, 0.138, 0.04);
    ring(0, 1.024, 0.004, 0.17, 0.114, 0.02, 0.012);
    both(function (sd) {
      cone([sd * 0.105, 0.86, 0.0], [sd * 0.142, 0.5, 0.02], 0.125, 0.108, 0.04); cone([sd * 0.142, 0.5, 0.02], [sd * 0.18, 0.1, 0.015], 0.108, 0.114, 0.03);
      box(sd * 0.236, 0.6, 0.03, 0.02, 0.082, 0.068, 0.012, 0.006, 0, 0, sd * -0.09); box(sd * 0.244, 0.672, 0.03, 0.024, 0.026, 0.074, 0.01, 0.004, 0, 0, sd * -0.09);
      ell(sd * 0.272, 0.66, 0.03, 0.008, 0.011, 0.011, 0.002);
      ell(sd * 0.186, 0.04, 0.066, 0.07, 0.046, 0.125, 0.012);
    });
    box(0.03, 0.81, 0.128, 0.13, 0.095, 0.012, 0.012, 0.012, 0.08, 0, -0.5); box(-0.06, 0.71, 0.13, 0.1, 0.075, 0.011, 0.012, 0.012, 0.05, 0, -0.42);

    // ---- press the clay together --------------------------------------------------------------------------------------
    function dist(p, x, y, z) {
      var dx, dy, dz, qx, qy, qz, R = p.R;
      if (p.t === 1) {
        var a = p.a, d = p.d; dx = x - a[0]; dy = y - a[1]; dz = z - a[2];
        var t = (dx * d[0] + dy * d[1] + dz * d[2]) / (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]); t = t < 0 ? 0 : t > 1 ? 1 : t;
        dx -= d[0] * t; dy -= d[1] * t; dz -= d[2] * t;
        return Math.sqrt(dx * dx + dy * dy + dz * dz) - (p.r0 + (p.r1 - p.r0) * t);
      }
      dx = x - p.x; dy = y - p.y; dz = z - p.z;
      if (p.t === 3) { var qr = (Math.hypot(dx / p.rx, dz / p.rz) - 1) * Math.min(p.rx, p.rz); return Math.sqrt(qr * qr + dy * dy) - p.tube; }
      if (R) { qx = R[0] * dx + R[1] * dy + R[2] * dz; qy = R[3] * dx + R[4] * dy + R[5] * dz; qz = R[6] * dx + R[7] * dy + R[8] * dz; } else { qx = dx; qy = dy; qz = dz; }
      if (p.t === 0) {
        var ex = qx / p.rx, ey = qy / p.ry, ez = qz / p.rz, k0 = Math.sqrt(ex * ex + ey * ey + ez * ez);
        if (k0 < 1e-5) return -Math.min(p.rx, p.ry, p.rz);
        ex /= p.rx; ey /= p.ry; ez /= p.rz;
        return k0 * (k0 - 1) / Math.sqrt(ex * ex + ey * ey + ez * ez);
      }
      qx = Math.abs(qx) - p.hx; qy = Math.abs(qy) - p.hy; qz = Math.abs(qz) - p.hz;
      var ox = qx > 0 ? qx : 0, oy = qy > 0 ? qy : 0, oz = qz > 0 ? qz : 0;
      return Math.sqrt(ox * ox + oy * oy + oz * oz) + Math.min(Math.max(qx, qy, qz), 0) - p.rd;
    }
    function group(list, x, y, z) {
      var d = 1e9;
      for (var n = 0; n < list.length; n++) {
        var p = list[n], b = p.b;
        if (x < b[0] || x > b[1] || z < b[4] || z > b[5]) continue;
        var di = dist(p, x, y, z), k = p.k, h;
        if (p.sub) { h = 0.5 - 0.5 * (d + di) / k; h = h < 0 ? 0 : h > 1 ? 1 : h; d = d + (-di - d) * h + k * h * (1 - h); }
        else { h = 0.5 + 0.5 * (d - di) / k; h = h < 0 ? 0 : h > 1 ? 1 : h; d = d + (di - d) * h - k * h * (1 - h); }
      }
      return d;
    }
    function smin(a, b, k) { var h = 0.5 + 0.5 * (b - a) / k; h = h < 0 ? 0 : h > 1 ? 1 : h; return b + (a - b) * h - k * h * (1 - h); }
    var P = [], N = [], I = [], count = 0;
    var EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    /* fill a block of space with the distance to the clay, then skin it: one vertex in every cell the surface passes through, joined to its neighbours */
    function skin(X0, X1, Y0, Y1, Z0, Z1, CELL, field, passes, lam) {
      var nx = Math.ceil((X1 - X0) / CELL) + 1, ny = Math.ceil((Y1 - Y0) / CELL) + 1, nz = Math.ceil((Z1 - Z0) / CELL) + 1;
      var F = new Float32Array(nx * ny * nz), i, j, k, base = count, ibase = I.length;
      for (j = 0; j < ny; j++) { var row = field(Y0 + j * CELL); for (k = 0; k < nz; k++) for (i = 0; i < nx; i++) F[i + nx * (j + ny * k)] = row(X0 + i * CELL, Z0 + k * CELL); }
      var cidx = new Int32Array(nx * ny * nz).fill(-1), c = new Float32Array(8);
      function quad(a, b, cc, dd) {
        if (a < 0 || b < 0 || cc < 0 || dd < 0) return;
        var ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2], ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az, vx = P[cc * 3] - ax, vy = P[cc * 3 + 1] - ay, vz = P[cc * 3 + 2] - az;
        var fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
        if (fx * N[a * 3] + fy * N[a * 3 + 1] + fz * N[a * 3 + 2] >= 0) I.push(a, b, cc, a, cc, dd); else I.push(a, cc, b, a, dd, cc);
      }
      for (k = 0; k < nz - 1; k++) for (j = 0; j < ny - 1; j++) for (i = 0; i < nx - 1; i++) {
        var o = i + nx * (j + ny * k), mask = 0, q;
        for (q = 0; q < 8; q++) { c[q] = F[o + (q & 1) + nx * (((q >> 1) & 1) + ny * (q >> 2))]; if (c[q] < 0) mask |= 1 << q; }
        if (mask === 0 || mask === 255) continue;
        var sx = 0, sy = 0, sz = 0, cn = 0;
        for (q = 0; q < 12; q++) {
          var ea = EDGES[q][0], eb = EDGES[q][1];
          if ((c[ea] < 0) === (c[eb] < 0)) continue;
          var t = c[ea] / (c[ea] - c[eb]);
          sx += (ea & 1) + t * ((eb & 1) - (ea & 1)); sy += ((ea >> 1) & 1) + t * (((eb >> 1) & 1) - ((ea >> 1) & 1)); sz += (ea >> 2) + t * ((eb >> 2) - (ea >> 2)); cn++;
        }
        P.push(X0 + (i + sx / cn) * CELL, Y0 + (j + sy / cn) * CELL, Z0 + (k + sz / cn) * CELL);
        var gx = c[1] + c[3] + c[5] + c[7] - c[0] - c[2] - c[4] - c[6], gy = c[2] + c[3] + c[6] + c[7] - c[0] - c[1] - c[4] - c[5], gz = c[4] + c[5] + c[6] + c[7] - c[0] - c[1] - c[2] - c[3], gl = 1 / (Math.hypot(gx, gy, gz) || 1);
        N.push(gx * gl, gy * gl, gz * gl);
        cidx[o] = count++;
        if (j > 0 && k > 0 && (c[0] < 0) !== (c[1] < 0)) quad(cidx[o], cidx[o - nx], cidx[o - nx - nx * ny], cidx[o - nx * ny]);
        if (i > 0 && k > 0 && (c[0] < 0) !== (c[2] < 0)) quad(cidx[o], cidx[o - nx * ny], cidx[o - 1 - nx * ny], cidx[o - 1]);
        if (i > 0 && j > 0 && (c[0] < 0) !== (c[4] < 0)) quad(cidx[o], cidx[o - 1], cidx[o - 1 - nx], cidx[o - nx]);
      }
      // run a thumb over it, lightly, then take the normals from the smoothed skin itself
      var nv = count - base, nb = new Float32Array(nv * 3), deg = new Uint16Array(nv), it, n, a, b, c2;
      for (it = 0; it < passes; it++) {
        nb.fill(0); deg.fill(0);
        for (n = ibase; n < I.length; n += 3) for (var e2 = 0; e2 < 3; e2++) { a = I[n + e2] - base; b = I[n + (e2 + 1) % 3]; nb[a * 3] += P[b * 3]; nb[a * 3 + 1] += P[b * 3 + 1]; nb[a * 3 + 2] += P[b * 3 + 2]; deg[a]++; }
        for (n = 0; n < nv; n++) if (deg[n]) { a = (n + base) * 3; P[a] += (nb[n * 3] / deg[n] - P[a]) * lam; P[a + 1] += (nb[n * 3 + 1] / deg[n] - P[a + 1]) * lam; P[a + 2] += (nb[n * 3 + 2] / deg[n] - P[a + 2]) * lam; }
      }
      for (n = base * 3; n < count * 3; n++) N[n] = 0;
      for (n = ibase; n < I.length; n += 3) {
        a = I[n] * 3; b = I[n + 1] * 3; c2 = I[n + 2] * 3;
        var ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c2] - P[a], vy = P[c2 + 1] - P[a + 1], vz = P[c2 + 2] - P[a + 2];
        var fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
        N[a] += fx; N[a + 1] += fy; N[a + 2] += fz; N[b] += fx; N[b + 1] += fy; N[b + 2] += fz; N[c2] += fx; N[c2 + 1] += fy; N[c2 + 2] += fz;
      }
      for (n = base; n < count; n++) { var l = 1 / (Math.hypot(N[n * 3], N[n * 3 + 1], N[n * 3 + 2]) || 1); N[n * 3] *= l; N[n * 3 + 1] *= l; N[n * 3 + 2] *= l; }
    }
    function slab(list, y) { return list.filter(function (p) { return y >= p.b[2] && y <= p.b[3]; }); }
    // the body and the cloth, a centimetre at a time
    skin(-0.53, 0.53, -0.02, 1.7, -0.2, 0.22, bodyCell || 0.011, function (y) {
      var lb = slab(BODY, y), lc = slab(CLOTH, y);
      return function (x, z) {
        var d = lb.length ? group(lb, x, y, z) : 1e9;
        if (lc.length) {
          var dc = group(lc, x, y, z);
          if (dc < 0.05) {
            var low = 1 - Math.min(1, Math.max(0, (y - 0.1) / 0.3)), ang = Math.atan2(z / 0.114, x / 0.17);
            dc += 0.0045 * Math.sin(y * 44 + 2.4 * Math.sin(x * 19 + z * 15)) * (0.5 + low)                           // folds across the leg, stacking toward the ankle
              + 0.003 * Math.sin((Math.abs(x) * 1.2 + y * 0.6 + z * 0.5) * 60) * (1 - low)                          // long folds hanging from the hip
              + (Math.abs(y - 1.024) < 0.035 ? 0.0022 * Math.sin(ang * 40) : 0);                                   // gathers in the waistband
            d = smin(d, dc, 0.006);
          }
        }
        return d;
      };
    }, 1, 0.55);
    // the head, two and a half millimetres at a time: this is where people look
    skin(-0.108, 0.108, 1.585, 1.945, -0.135, 0.15, headCell || 0.0025, function (y) {
      var lb = slab(FACE, y);
      return function (x, z) {
        var d = lb.length ? group(lb, x, y, z) : 1e9;
        if (d < 0.07 && d > -0.07) {
          var w = z > 0.025 ? 1 : sm((z + 0.005) / 0.03);
          if (w > 0) d -= w * faceD(x, y);
          d -= hairD(x, y, z);
        }
        return d;
      };
    }, 1, 0.25);
    // the block he stands on
    var _v = new T.Vector3(), BOXG = new T.BoxGeometry(1, 1, 1);
    [[0, -0.1, 0.02, 0.76, 0.22, 0.54], [0, -0.32, 0.02, 0.88, 0.26, 0.64]].forEach(function (b) {
      var gp = BOXG.attributes.position, gn = BOXG.attributes.normal, gi = BOXG.index, n;
      for (n = 0; n < gp.count; n++) { _v.fromBufferAttribute(gp, n); P.push(b[0] + _v.x * b[3], b[1] + _v.y * b[4], b[2] + _v.z * b[5]); _v.fromBufferAttribute(gn, n); N.push(_v.x, _v.y, _v.z); }
      for (n = 0; n < gi.count; n++) I.push(gi.getX(n) + count);
      count += gp.count;
    });

    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I);
    var mat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, metalness: 0 });
    mat.onBeforeCompile = function (sh) {
      Object.assign(sh.uniforms, { uNoise: SH.NOISE }, SH.FOG);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', 'varying vec3 vMp; varying vec3 vWp2; varying vec3 vNw2;\n#include <common>')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMp = position; vWp2 = (modelMatrix * vec4(position, 1.0)).xyz; vNw2 = normalize(mat3(modelMatrix) * normal);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', 'uniform sampler2D uNoise; varying vec3 vMp; varying vec3 vWp2; varying vec3 vNw2;\n' + SH.AERIAL + '\n#include <common>')
        .replace('#include <color_fragment>', [
          'vec3 mNw = normalize(vNw2);',
          'vec2 qa = vec2(vMp.x + vMp.z * 0.6, vMp.y), qb = vec2(vMp.z - vMp.x * 0.5, vMp.y * 1.1);',
          'float m1 = texture2D(uNoise, qa * 0.42).r, m2 = texture2D(uNoise, qb * 1.1 + 0.4).r;',
          'vec4 m3 = texture2D(uNoise, qa * 2.6 + vMp.z);',
          'float vein = 1.0 - smoothstep(0.0, 0.028, abs(m1 - 0.5 + (m2 - 0.5) * 0.3));',
          'float vein2 = 1.0 - smoothstep(0.0, 0.016, abs(m2 - 0.46));',
          'vec3 alb = mix(vec3(0.5, 0.47, 0.43), vec3(0.72, 0.70, 0.66), m3.a * 0.6 + m3.r * 0.4);',
          'alb = mix(alb, vec3(0.2, 0.17, 0.145), clamp(vein * 0.6 + vein2 * 0.38, 0.0, 0.75));',
          'alb *= 0.8 + 0.34 * texture2D(uNoise, qb * 0.21 + 0.2).r;',
          'alb *= 0.84 + 0.26 * texture2D(uNoise, vec2((vMp.x + vMp.z) * 1.6, vMp.y * 0.09)).r;',                                  // rain streaks
          'alb *= 0.62 + 0.38 * smoothstep(-0.7, 0.25, mNw.y);',                                                                    // grime under every overhang
          'alb = mix(alb, vec3(0.3, 0.3, 0.12), smoothstep(0.5, 0.92, mNw.y) * smoothstep(0.45, 0.7, m2) * 0.55);',                 // lichen on what faces the sky
          'diffuseColor.rgb = alb;'
        ].join('\n'))
        .replace('#include <normal_fragment_maps>', 'normal = normalize(normal + vec3(m3.gb - 0.5, 0.0) * 0.3 + vec3(texture2D(uNoise, qb * 7.0).gb - 0.5, 0.0) * 0.14);')
        .replace('#include <fog_fragment>', 'gl_FragColor.rgb = aerial(gl_FragColor.rgb, vWp2);');
    };
    var mesh = new T.Mesh(g, mat);
    mesh.castShadow = true; mesh.receiveShadow = true;
    var grp = new T.Group(); grp.add(mesh);
    grp.scale.setScalar((height || 10) / 1.9);
    grp.userData.tris = I.length / 3;
    return grp;
  };
})();
