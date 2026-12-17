/* The duck: a low-poly rubber duck that floats, paddles and gets on with its day. */
(function () {
  'use strict';
  if (!window.THREE) return;
  var T = THREE, PW = window.PW;
  var clamp = PW.clamp, lerp = PW.lerp, damp = PW.damp;

  var COL = { body: 0xffe70a, beak: 0xff7d1a, eye: 0x101010 };
  var HIP = 0, RADIUS = 0.62;
  var Y_AXIS = new T.Vector3(0, 1, 0);

  PW.POSE0 = { py: 0, pitch: 0, roll: 0, spin: 0, hy: 0, hp: 0, hr: 0, beak: 0, eyes: 1, sq: 0 };
  var KEYS = Object.keys(PW.POSE0);

  function ell(rx, ry, rz, ws, hs) { return PW.ellipsoid(rx, ry, rz, ws || 22, hs || 16); }

  function ptSeg(px, pz, x0, z0, x1, z1) {
    var dx = x1 - x0, dz = z1 - z0, l2 = dx * dx + dz * dz;
    var t = l2 > 0 ? clamp(((px - x0) * dx + (pz - z0) * dz) / l2, 0, 1) : 0;
    return Math.hypot(px - (x0 + dx * t), pz - (z0 + dz * t));
  }
  function segDist(ax, az, bx, bz, cx, cz, dx, dz) {
    var rx = bx - ax, rz = bz - az, sx = dx - cx, sz = dz - cz, den = rx * sz - rz * sx;
    if (Math.abs(den) > 1e-9) {
      var t = ((cx - ax) * sz - (cz - az) * sx) / den, u = ((cx - ax) * rz - (cz - az) * rx) / den;
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return 0;
    }
    return Math.min(ptSeg(ax, az, cx, cz, dx, dz), ptSeg(bx, bz, cx, cz, dx, dz), ptSeg(cx, cz, ax, az, bx, bz), ptSeg(dx, dz, ax, az, bx, bz));
  }
  /* is the straight walk from a to b blocked by water or by something solid? */
  function blocked(env, ax, az, bx, bz) {
    var len = Math.hypot(bx - ax, bz - az), n = Math.ceil(len / 0.35), i;
    for (i = 1; i < n; i++) {
      var k = i / n;
      if (!env.canWalk(ax + (bx - ax) * k, az + (bz - az) * k)) return true;
    }
    for (i = 0; i < env.colliders.length; i++) {
      var c = env.colliders[i];
      if (segDist(ax, az, bx, bz, c.ax, c.az, c.bx, c.bz) < c.r + RADIUS * 0.8) return true;
    }
    return false;
  }
  PW.blocked = blocked;

  PW.Pog = function () {
    var self = this;
    var M = {
      body: PW.makePoly({ color: COL.body, shine: 34, spec: 0x55552a }),
      beak: PW.makePoly({ color: COL.beak, shine: 30, spec: 0x553a22 }),

      eye: new T.MeshPhongMaterial({ color: COL.eye, shininess: 90, specular: 0x888888, flatShading: true })
    };
    M.body.emissive = new T.Color(0x3a3200); M.beak.emissive = new T.Color(0x2e1300);
    function part(geo, mat, parent, x, y, z) {
      var m = new T.Mesh(geo, mat);
      m.position.set(x || 0, y || 0, z || 0);
      m.castShadow = true; m.receiveShadow = true;
      parent.add(m);
      return m;
    }
    function group(parent, x, y, z) { var g = new T.Group(); g.position.set(x || 0, y || 0, z || 0); parent.add(g); return g; }

    var root = (this.root = new T.Group());
    root.name = 'duck';
    var pivot = (this.pivot = group(root, 0, HIP, 0));       // sits on the waterline
    var spin = (this.spinner = group(pivot));

    // body: a squashed ball with a chest out front and a tail tipped up behind
    var bg = new T.IcosahedronGeometry(1, 1), bp = bg.attributes.position, i;
    for (i = 0; i < bp.count; i++) {
      var x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i);
      var back = Math.max(0, -z - 0.25), front = Math.max(0, z - 0.2);
      y = y * (1 - back * 0.35) + back * back * 1.25 + front * 0.12;
      x = x * (1 - back * 0.42);
      if (y < -0.45) y = -0.45 - (-0.45 - y) * 0.45;           // a flatter bottom, like a bath toy
      bp.setXYZ(i, x * 0.58, y * 0.46, z * 0.72 - back * 0.1);
    }
    bg.computeVertexNormals();
    this.body = part(bg, M.body, spin, 0, 0.2, -0.04);
    [-1, 1].forEach(function (s) {
      var wg = new T.IcosahedronGeometry(1, 0), wp = wg.attributes.position;
      for (var k = 0; k < wp.count; k++) if (wp.getZ(k) < -0.2) wp.setY(k, wp.getY(k) + 0.35);
      wg.computeVertexNormals();
      var w = part(wg, M.body, spin, s * 0.47, 0.27, -0.1); w.scale.set(0.12, 0.2, 0.36); w.rotation.set(0.15, 0, s * -0.25);
    });

    // head on a short neck, turned and tipped from where it meets the body
    var neck = (this.head = group(spin, 0, 0.46, 0.26));
    var hg = new T.IcosahedronGeometry(1, 1); hg.scale(0.37, 0.35, 0.37);
    part(hg, M.body, neck, 0, 0.3, 0.04);
    var ug = new T.BoxGeometry(0.3, 0.085, 0.34), up = ug.attributes.position;
    for (i = 0; i < up.count; i++) if (up.getZ(i) > 0) { up.setX(i, up.getX(i) * 0.82); up.setY(i, up.getY(i) * 0.55 - 0.035); }
    ug.computeVertexNormals();
    part(ug, M.beak, neck, 0, 0.245, 0.47).rotation.x = 0.1;
    this.jaw = group(neck, 0, 0.2, 0.34);
    var lg = new T.BoxGeometry(0.23, 0.05, 0.25), lp = lg.attributes.position;
    for (i = 0; i < lp.count; i++) if (lp.getZ(i) > 0) lp.setX(i, lp.getX(i) * 0.7);
    lg.computeVertexNormals();
    part(lg, M.beak, this.jaw, 0, -0.02, 0.12);
    this.eyes = [-1, 1].map(function (s) {
      var e = part(new T.IcosahedronGeometry(1, 1), M.eye, neck, s * 0.215, 0.42, 0.3);
      e.scale.set(0.038, 0.062, 0.058); e.rotation.set(-0.2, s * 0.62, 0); e.castShadow = false;
      var gl = new T.Mesh(new T.IcosahedronGeometry(1, 0), new T.MeshBasicMaterial({ color: 0xffffff })); gl.position.set(s * 0.6, 0.35, 0.35); gl.scale.set(0.3, 0.22, 0.26); e.add(gl);
      return e;
    });

    // two orange feet: under water when it floats, doing the walking when it comes ashore
    this.feet = [-1, 1].map(function (s) {
      var fg = new T.BoxGeometry(0.2, 0.05, 0.3), fp = fg.attributes.position;
      for (var k = 0; k < fp.count; k++) if (fp.getZ(k) > 0) fp.setX(k, fp.getX(k) * 1.35);
      fg.computeVertexNormals();
      var f = part(fg, M.beak, root, s * 0.17, 0.03, 0.08); f.userData.s = s; return f;
    });
    this.landK = 0;

    this.fuzz = [];

    // ---- state
    this.x = 0; this.z = 0; this.yaw = 0;
    this.state = 'free';          // free | enter | in | exit
    this.w = 0;                   // how far into an activity it is (0..1)
    this.spot = null; this.goal = null; this.path = []; this.target = null; this.targetSpeed = 3;
    this.input = { x: 0, z: 0 };
    this.phase = 0; this.speedSm = 0; this.idleT = 0; this.stuckT = 0;
    this.userMoved = false; this.sitIdle = false;
    this.wanderWait = 1.5;
    this.ax = 0; this.az = 0; this.ayaw = 0;
    this.hopT = 0;
    this.blinkAt = 2; this.blinkT = 0;
    this.cur = Object.assign({}, PW.POSE0);
    this.tp = Object.assign({}, PW.POSE0);
    this.rnd = PW.rng(4242);
    this.moved = 0; this.wy = 0; this.sx = 0; this.sz = 0;
  };

  var P = PW.Pog.prototype;

  P.setShells = function (n) { this.fuzz.forEach(function (f) { f.count = n; }); };

  P.place = function (x, z, yaw) { this.x = x; this.z = z; if (yaw !== undefined) this.yaw = yaw; };

  /* shortest clear route to (tx, tz) over the island's waypoints (Dijkstra on a small visibility graph) */
  P.plan = function (tx, tz) {
    var env = this.env, free = this.state === 'free';
    var sx = free ? this.x : this.ax, sz = free ? this.z : this.az;
    if (!env || !blocked(env, sx, sz, tx, tz)) return [];
    var nodes = [{ x: sx, z: sz }].concat(env.nav, [{ x: tx, z: tz }]);
    var n = nodes.length, dist = [], prev = [], done = [], i, j;
    for (i = 0; i < n; i++) { dist.push(i === 0 ? 0 : 1e9); prev.push(-1); done.push(false); }
    for (;;) {
      var u = -1, best = 1e9;
      for (i = 0; i < n; i++) if (!done[i] && dist[i] < best) { best = dist[i]; u = i; }
      if (u < 0 || u === n - 1) break;
      done[u] = true;
      for (j = 1; j < n; j++) {
        if (done[j]) continue;
        var d = dist[u] + Math.hypot(nodes[j].x - nodes[u].x, nodes[j].z - nodes[u].z);
        if (d < dist[j] && !blocked(env, nodes[u].x, nodes[u].z, nodes[j].x, nodes[j].z)) { dist[j] = d; prev[j] = u; }
      }
    }
    var path = [];
    if (prev[n - 1] < 0) return path;
    for (i = prev[n - 1]; i > 0; i = prev[i]) path.unshift(nodes[i]);
    return path;
  };

  P.goToSpot = function (spot) {
    if (!spot) { this.release(); return; }
    if (this.spot === spot && (this.state === 'in' || this.state === 'enter')) { this.goal = spot; return; }
    this.goal = spot;
    this.target = null;
    this.sitIdle = false;
    this.userMoved = false;
    this.path = this.plan(spot.approach.x, spot.approach.z);
  };

  P.walkTo = function (x, z, speed) {
    this.goal = null;
    this.target = { x: x, z: z };
    this.targetSpeed = speed || 3.3;
    this.userMoved = !speed;
    this.sitIdle = false;
    this.path = this.plan(x, z);
  };

  P.release = function () { this.goal = null; this.path = []; this.userMoved = false; };

  /* drop him straight into an activity (used when the page opens mid-scroll) */
  P.snapInto = function (spot) {
    this.goal = spot; this.spot = spot; this.state = 'in'; this.w = 1;
    this.ax = spot.approach.x; this.az = spot.approach.z; this.ayaw = spot.approachYaw || 0;
    this.x = this.ax; this.z = this.az; this.yaw = this.ayaw;
    this.target = null; this.path = [];
  };

  /* put him down somewhere else entirely, standing and free */
  P.warp = function (x, z, yaw) {
    this.goal = null; this.spot = null; this.state = 'free'; this.w = 0;
    this.x = x; this.z = z; if (yaw !== undefined) this.yaw = yaw;
    this.target = null; this.path = []; this.userMoved = false; this.sitIdle = false; this.idleT = 0;
  };

  P.poke = function () { if (this.hopT <= 0) { this.hopT = this.hopDur = 0.5; this.hopH = 0.32; } };
  P.jump = function () { if (this.hopT <= 0 && this.state === 'free') { this.hopT = this.hopDur = 0.62; this.hopH = 0.85; } };

  P._collide = function (px, pz, env) {
    var cs = env.colliders;
    for (var i = 0; i < cs.length; i++) {
      var c = cs[i];
      var abx = c.bx - c.ax, abz = c.bz - c.az, l2 = abx * abx + abz * abz;
      var tt = l2 > 0 ? clamp(((px - c.ax) * abx + (pz - c.az) * abz) / l2, 0, 1) : 0;
      var cx = c.ax + abx * tt, cz = c.az + abz * tt;
      var dx = px - cx, dz = pz - cz, d = Math.hypot(dx, dz), R = c.r + RADIUS;
      if (d < R) {
        if (d < 1e-4) { dx = 1; dz = 0; d = 1; }
        px = cx + (dx / d) * R; pz = cz + (dz / d) * R;
      }
    }
    return [px, pz];
  };

  P._move = function (dx, dz, speed, dt, env) {
    speed *= 1 - 0.38 * (this.landK || 0);                          // it is quicker afloat than on foot
    var nx = this.x + dx * speed * dt, nz = this.z + dz * speed * dt;
    var r = this._collide(nx, nz, env);
    nx = r[0]; nz = r[1];
    if (!env.canWalk(nx, nz)) {
      if (env.canWalk(nx, this.z)) nz = this.z;
      else if (env.canWalk(this.x, nz)) nx = this.x;
      else { nx = this.x; nz = this.z; }
    }
    var dist = Math.hypot(nx - this.x, nz - this.z);
    this.x = nx; this.z = nz;
    this.phase += dist * 3.4;
    this.moved = dist;
    this.yaw = PW.dampAngle(this.yaw, Math.atan2(dx, dz), 11, dt);
    return dist;
  };

  P._beginEnter = function (spot) {
    this.spot = spot; this.state = 'enter'; this.w = 0;
    this.ax = this.x; this.az = this.z; this.ayaw = this.yaw;
    this.sitIdle = false;
  };

  P._think = function (dt, t, env) {
    var inp = this.input, mag = Math.hypot(inp.x, inp.z);
    var user = mag > 0.08;
    this.moved = 0;

    if (this.state === 'free') {
      if (user) {
        this.goal = null; this.path = []; this.target = null;
        this._move(inp.x / mag, inp.z / mag, 3.1 * Math.min(1, mag) * (this.boost || 1), dt, env);
        this.idleT = 0; this.userMoved = true; this.sitIdle = false;
        return;
      }
      var tgt = null, speed = this.stroll ? 2.9 : 4.0, way = this.path.length > 0;
      if (this.goal) tgt = way ? this.path[0] : this.goal.approach;
      else if (this.target) { tgt = way ? this.path[0] : this.target; speed = this.targetSpeed; }
      if (tgt) {
        var dx = tgt.x - this.x, dz = tgt.z - this.z, d = Math.hypot(dx, dz);
        if (d < (way ? 0.4 : 0.14)) {
          if (way) this.path.shift();
          else if (this.goal) this._beginEnter(this.goal);
          else this.target = null;
        } else {
          if (this.goal && !this.stroll) {              // hurry a little when it is a long way
            var far = Math.hypot(this.goal.approach.x - this.x, this.goal.approach.z - this.z);
            speed += clamp((far - 7) / 7, 0, 1) * 2.4;
          }
          var sp = speed * (way ? 1 : Math.min(1, 0.3 + d * 0.9));
          var got = this._move(dx / d, dz / d, sp, dt, env);
          if (got < sp * dt * 0.25) {
            this.stuckT += dt;
            if (this.stuckT > 0.7) {
              this.stuckT = 0;
              this.stuckN = (this.stuckN || 0) + 1;
              var fin = this.goal ? this.goal.approach : this.target;
              if (this.stuckN === 1) this.path = this.plan(fin.x, fin.z);       // look for another way round
              else if (this.goal) {                                              // squeeze past
                var side = this.rnd() < 0.5 ? 1 : -1;
                var sx = this.x + (-dz / d) * 0.6 * side, sz = this.z + (dx / d) * 0.6 * side;
                if (env.canWalk(sx, sz)) { this.x = sx; this.z = sz; }
              } else { this.target = null; this.path = []; }
            }
          } else { this.stuckT = 0; this.stuckN = 0; }
          this.idleT = 0;
        }
        return;
      }
      // standing about
      this.idleT += dt;
      if (this.userMoved && this.idleT > 0.55) {
        this.userMoved = false;
        var best = null, bd = 1e9;
        for (var i = 0; i < env.spots.length; i++) {
          var s = env.spots[i];
          var ds = Math.hypot(s.approach.x - this.x, s.approach.z - this.z);
          if (ds < (s.radius || 1.25) && ds < bd) { bd = ds; best = s; }
        }
        if (best) { this.goToSpot(best); return; }
      }
      if (env.wander) {
        if (this.idleT > this.wanderWait) {
          var a = this.rnd() * Math.PI * 2, rr = 0.6 + this.rnd() * 2.6;
          this.walkTo(env.wanderC.x + Math.cos(a) * rr, env.wanderC.z + Math.sin(a) * rr, 1.45);
          this.wanderWait = 2.2 + this.rnd() * 4;
        }
      } else if (env.chapterSpot && this.idleT > 11) {
        this.goToSpot(env.chapterSpot);
      } else if (this.idleT > 3.5) {
        this.sitIdle = true;
      }
      return;
    }

    if (user) { this.goal = null; this.userMoved = true; }
    var leaving = this.goal !== this.spot || !!this.target;
    if (this.state === 'enter') {
      this.w = Math.min(1, this.w + dt / 0.95);
      if (leaving) this.state = 'exit';
      else if (this.w >= 1) this.state = 'in';
    } else if (this.state === 'in') {
      if (leaving) this.state = 'exit';
    } else if (this.state === 'exit') {
      this.w = Math.max(0, this.w - dt / 0.62);
      if (this.w <= 0) {
        this.x = this.ax; this.z = this.az; this.yaw = this.ayaw;
        this.spot = null; this.state = 'free'; this.idleT = 0;
      }
    }
  };


  var _sp = new T.Vector3(), _sq = new T.Quaternion(), _ap = new T.Vector3(), _aq = new T.Quaternion();

  P.update = function (dt, t) {
    var env = this.env;
    this._think(dt, t, env);

    // ---- where it is
    var root = this.root, hop = 0;
    if (this.hopT > 0) { this.hopT -= dt; hop = Math.sin(Math.PI * clamp(1 - this.hopT / (this.hopDur || 0.5), 0, 1)) * (this.hopH || 0.32); }
    var land = -2;
    if (this.state === 'free') {
      land = env.landY ? env.landY(this.x, this.z) : -2;
      if (this.gy === undefined || Math.abs(land - this.gy) > 1.5) this.gy = land;
      this.gy = damp(this.gy, land, 16, dt);
      root.position.set(this.x, hop, this.z);
      root.quaternion.setFromAxisAngle(Y_AXIS, this.yaw);
    } else {
      var e = PW.smoother(this.w), sp = this.spot;
      sp.settle(_sp, _sq, t);
      _ap.set(this.ax, Math.max(0, env.landY ? env.landY(this.ax, this.az) : 0), this.az);
      _aq.setFromAxisAngle(Y_AXIS, this.ayaw);
      root.position.lerpVectors(_ap, _sp, e);
      root.position.y += hop;
      root.quaternion.slerpQuaternions(_aq, _sq, e);
      this.x = root.position.x; this.z = root.position.z;
    }
    // ---- afloat: it rides the same swells the water does, and tips with their slope
    this.landK = damp(this.landK, this.state === 'free' ? clamp((land + 0.24) / 0.2, 0, 1) : 0, 10, dt);
    var onLand = this.landK, afloat = clamp(1 - root.position.y / 0.5, 0, 1) * (1 - onLand), d = 0.55;
    var wy = PW.waveY(this.x, this.z, t);
    var sx = (PW.waveY(this.x + d, this.z, t) - PW.waveY(this.x - d, this.z, t)) / (2 * d), sz = (PW.waveY(this.x, this.z + d, t) - PW.waveY(this.x, this.z - d, t)) / (2 * d);
    root.position.y += wy * 0.9 * afloat + Math.max(0, this.gy === undefined ? 0 : this.gy) * onLand;
    var yawNow = Math.atan2(2 * (root.quaternion.w * root.quaternion.y), 1 - 2 * root.quaternion.y * root.quaternion.y);
    var fx = Math.sin(yawNow), fz = Math.cos(yawNow);
    var slopeF = sx * fx + sz * fz, slopeR = sx * fz - sz * fx;

    // ---- pose
    var speed = dt > 0 ? this.moved / dt : 0;
    this.speedSm = damp(this.speedSm, speed, 8, dt);
    var tp = this.tp, k, i;
    for (i = 0; i < KEYS.length; i++) tp[KEYS[i]] = PW.POSE0[KEYS[i]];
    var quick = 8;

    if (this.state !== 'free' && this.w > 0.22) {
      this.spot.pose(tp, t, this);
    } else if (this.speedSm > 0.25 && onLand > 0.5) {               // ashore: a waddle, rocking from foot to foot
      k = clamp(this.speedSm / 2.0, 0.4, 1.2);
      var ws = Math.sin(this.phase * 2.6);
      tp.roll = ws * 0.17 * k; tp.py = Math.abs(ws) * 0.05 * k; tp.pitch = 0.04; tp.hy = -ws * 0.1 * k; tp.hp = 0.03;
      quick = 16;
    } else if (this.speedSm > 0.25) {                               // paddling: bow up, a waggle with every stroke
      k = clamp(this.speedSm / 3.0, 0.3, 1.3);
      var s = Math.sin(this.phase * 1.6);
      tp.pitch = -0.1 * k; tp.roll = s * 0.07 * k; tp.hp = 0.06 * k + Math.abs(s) * 0.03; tp.hy = -s * 0.05 * k; tp.py = 0.02 * k;
      quick = 14;
    } else if (this.poseFn) {
      this.poseFn(tp, t);
    } else {                                                         // idling: a look about, now and then a shake of the tail
      tp.hy = Math.sin(t * 0.41) * 0.5 + Math.sin(t * 0.17 + 1.3) * 0.3;
      tp.hp = Math.sin(t * 0.6) * 0.05;
      var wag = Math.max(0, Math.sin(t * 0.37 + 0.6) - 0.93) * 14;
      tp.roll = Math.sin(t * 17) * 0.09 * wag;
      tp.beak = Math.max(0, Math.sin(t * 0.23 + 2.0) - 0.965) * 28 * (0.5 + 0.5 * Math.sin(t * 13));
    }
    if (this.hopT > 0) { tp.pitch = -0.35; tp.sq = -0.12; tp.beak = 0.7; }

    if (t > this.blinkAt) { this.blinkT = 0.12; this.blinkAt = t + 2.2 + this.rnd() * 4.5; }
    if (this.blinkT > 0) { this.blinkT -= dt; tp.eyes = Math.min(tp.eyes, 0.08); }

    var cur = this.cur;
    for (i = 0; i < KEYS.length; i++) { var key = KEYS[i]; cur[key] = damp(cur[key], tp[key], key === 'eyes' ? 30 : quick, dt); }

    this.pivot.position.y = HIP + cur.py + Math.sin(t * 1.7) * 0.012 * (1 - onLand) + 0.17 * onLand;
    var stepK = onLand * clamp(this.speedSm / 1.2, 0, 1), sp2 = Math.sin(this.phase * 2.6);
    for (i = 0; i < 2; i++) {
      var ft = this.feet[i], sg = ft.userData.s;
      ft.position.y = 0.03 + Math.max(0, sg * sp2) * 0.09 * stepK;
      ft.position.z = 0.08 + sg * Math.cos(this.phase * 2.6) * 0.09 * stepK;
      ft.rotation.x = -Math.max(0, sg * sp2) * 0.5 * stepK;
    }
    this.pivot.rotation.set(cur.pitch - Math.atan(slopeF) * 0.75 * afloat, 0, cur.roll + Math.atan(slopeR) * 0.75 * afloat);
    this.spinner.rotation.y = cur.spin;
    this.spinner.scale.set(1 + cur.sq * 0.5, 1 - cur.sq, 1 + cur.sq * 0.5);
    this.head.rotation.set(cur.hp, cur.hy, cur.hr);
    this.jaw.rotation.x = clamp(cur.beak, 0, 1) * 0.5;
    for (i = 0; i < 2; i++) this.eyes[i].scale.y = 0.062 * clamp(cur.eyes, 0.08, 1.2);
  };

  PW.POG_SCALE = 1;
})();
