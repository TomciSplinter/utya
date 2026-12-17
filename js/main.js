/* Scroll-driven camera and daylight, input, and the frame loop. */
(function () {
  'use strict';
  if (!window.THREE) return;
  var T = THREE, PW = window.PW;
  var clamp = PW.clamp, lerp = PW.lerp, damp = PW.damp, smooth = PW.smooth;

  var TEST = !!window.__POG_TEST;
  var stage = document.getElementById('stage');
  var scroller = document.getElementById('scroller');
  var canvas = document.getElementById('world');
  var elClock = document.getElementById('clock');
  var elLoading = document.getElementById('loading');
  var elNoGl = document.getElementById('nogl');
  var elHint = document.getElementById('hint-move');
  var stick = document.getElementById('stick'), knob = document.getElementById('knob');
  var btnSound = document.getElementById('sound'), btnAgain = document.getElementById('again');
  var elCue = document.getElementById('cue'), elShi = document.getElementById('shi');
  var railBtns = Array.prototype.slice.call(document.querySelectorAll('#rail button'));
  var SHICHEN = '子丑寅卯辰巳午未申酉戌亥';
  var mq = function (q) { return !!(window.matchMedia && window.matchMedia(q).matches); };
  var reduce = mq('(prefers-reduced-motion: reduce)');
  var coarse = mq('(pointer: coarse)');

  function fail() {
    elLoading.hidden = true;
    elNoGl.hidden = false;
    document.documentElement.classList.add('no-gl');
  }

  var renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas: canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  } catch (err) { fail(); return; }
  if (!renderer.capabilities.isWebGL2) { fail(); return; }
  PW.texOK = true;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.NoToneMapping;
  renderer.shadowMap.autoUpdate = false;        // refreshed every other frame; nothing here moves fast
  canvas.addEventListener('webglcontextlost', function (ev) { ev.preventDefault(); });
  canvas.addEventListener('webglcontextrestored', function () { applySize(); });

  var scene = new T.Scene();
  var camera = new T.PerspectiveCamera(36, 1, 0.5, 32000);
  var pog = new PW.Pog();
  scene.add(pog.root);
  var world = new PW.World(scene, pog, { shadowSize: coarse ? 1536 : 2048, grid: coarse ? 320 : 400, reflEvery: coarse ? 2 : 1, coarse: coarse });
  var fx = new PW.Fx(renderer);
  fx.u.uGrain.value = 0.02; fx.u.uVig.value = 0.2; fx.u.uSoft.value = 0;       // clean and bright: this is a toy, not a film
  var penv = pog.env = { landY: world.landY, groundY: world.groundY, canWalk: world.canWalk, colliders: world.colliders, spots: world.spotList, nav: world.nav, wander: false, wanderC: world.wanderC, chapterSpot: null };
  var audio = PW.Audio ? new PW.Audio() : null;

  if (coarse) document.documentElement.classList.add('touch');
  if (elHint) elHint.textContent = coarse ? 'Drag sideways to look around. Tap the water or use the stick to steer the duck.' : 'Drag to look around. Click the water or use the arrow keys to steer the duck.';

  // -------------------------------------------------------------- chapters
  /* cam: az/el are where the camera sits relative to its target (compass degrees), o = target offset from
     the place Pog settles, pm = how much further back the camera stands on a tall phone screen.
     env: one lighting keyframe; colours are hex, *I keys scale them into HDR. */
  var CH = [
    { id: 'home', spot: 'home', clock: 460,
      cam: { az: 170, el: -3, dist: 8.5, fov: 44, o: [0, 1.9, 0], pm: 1.3, follow: 1, dofK: 0.04 },
      env: { top: '#0c50c4', hor: '#c3e2f6', fog: '#b9d8f2', fogD: 0.00005, sunAz: 112, sunEl: 24, sunCol: '#ffe9c4', sunI: 3.3, hemiS: '#cfe4ff', hemiG: '#6f7d70', hemiI: 1.05, glowCol: '#ffe7c0', glowI: 0.7, discCol: '#fff6dc', discI: 9, discCos: 0.9989, stars: 0, night: 0, lamps: 0, deep: '#0b5266', shallow: '#3fc5b9', glit: 1.2, fire: 0, mist: 0, snow: 0, exposure: 1.0, glow: 0.5, haze: 0.0, sat: 1.06, lift: '#03070b', warm: '#fffaf0', alpen: '#000000', alpenI: 0 } },
    { id: 'flags', spot: 'flags', clock: 580,
      cam: { az: 328, el: 5, dist: 11, fov: 40, o: [1.2, 1.6, 2.6], pm: 1.3, follow: 1, dofK: 0.04 },
      env: { top: '#0f5ecb', hor: '#bfe0f6', fog: '#b5d6f1', fogD: 0.00005, sunAz: 128, sunEl: 40, sunCol: '#fff1d6', sunI: 3.4, hemiS: '#cfe4ff', hemiG: '#6f7d70', hemiI: 1.05, glowCol: '#ffe7c0', glowI: 0.7, discCol: '#fff6dc', discI: 9, discCos: 0.9989, stars: 0, night: 0, lamps: 0, deep: '#0b5266', shallow: '#3fc5b9', glit: 1.2, fire: 0, mist: 0, snow: 0, exposure: 1.0, glow: 0.5, haze: 0.0, sat: 1.06, lift: '#03070b', warm: '#fffaf0', alpen: '#000000', alpenI: 0 } },
    { id: 'bubbles', spot: 'bubbles', clock: 710,
      cam: { az: 148, el: 4, dist: 9.5, fov: 42, o: [-1.5, 1.8, -2], pm: 1.3, follow: 1, dofK: 0.04 },
      env: { top: '#0b57c6', hor: '#b9dcf5', fog: '#b1d3f0', fogD: 0.00005, sunAz: 168, sunEl: 58, sunCol: '#fff8ea', sunI: 3.5, hemiS: '#cfe4ff', hemiG: '#6f7d70', hemiI: 1.12, glowCol: '#ffe7c0', glowI: 0.7, discCol: '#fff6dc', discI: 9, discCos: 0.9989, stars: 0, night: 0, lamps: 0, deep: '#0b5266', shallow: '#3fc5b9', glit: 1.5, fire: 0, mist: 0, snow: 0, exposure: 1.0, glow: 0.5, haze: 0.0, sat: 1.06, lift: '#03070b', warm: '#fffaf0', alpen: '#000000', alpenI: 0 } },
    { id: 'mirror', spot: 'mirror', clock: 850,
      cam: { az: 98, el: 4, dist: 11.5, fov: 40, o: [-3.0, 1.5, -1], pm: 1.3, follow: 1, dofK: 0.04 },
      env: { top: '#0d5ac8', hor: '#bcdef5', fog: '#b3d4f0', fogD: 0.00005, sunAz: 214, sunEl: 50, sunCol: '#fff3da', sunI: 3.4, hemiS: '#cfe4ff', hemiG: '#6f7d70', hemiI: 1.05, glowCol: '#ffe7c0', glowI: 0.7, discCol: '#fff6dc', discI: 9, discCos: 0.9989, stars: 0, night: 0, lamps: 0, deep: '#0b5266', shallow: '#3fc5b9', glit: 1.4, fire: 0, mist: 0, snow: 0, exposure: 1.0, glow: 0.5, haze: 0.0, sat: 1.06, lift: '#03070b', warm: '#fffaf0', alpen: '#000000', alpenI: 0 } },
    { id: 'statue', spot: 'statue', clock: 925,
      cam: { az: 160, el: -13, dist: 8, fov: 50, o: [-2.1, 2.9, -2.4], pm: 1.3, follow: 1, dofK: 0.04 },
      env: { top: '#0d5ac8', hor: '#bcdef5', fog: '#b3d4f0', fogD: 0.00005, sunAz: 205, sunEl: 44, sunCol: '#fff3da', sunI: 3.4, hemiS: '#cfe4ff', hemiG: '#6f7d70', hemiI: 1.05, glowCol: '#ffe7c0', glowI: 0.7, discCol: '#fff6dc', discI: 9, discCos: 0.9989, stars: 0, night: 0, lamps: 0, deep: '#0b5266', shallow: '#3fc5b9', glit: 1.4, fire: 0, mist: 0, snow: 0, exposure: 1.0, glow: 0.5, haze: 0.0, sat: 1.06, lift: '#03070b', warm: '#fffaf0', alpen: '#000000', alpenI: 0 } },
    { id: 'ring', spot: 'ring', clock: 990,
      cam: { az: 163, el: -8, dist: 9, fov: 50, o: [-0.5, 2.3, -2], pm: 1.25, follow: 1, dofK: 0.04 },
      env: { top: '#1257b8', hor: '#e3d9cf', fog: '#d3cdd2', fogD: 0.00005, sunAz: 246, sunEl: 27, sunCol: '#ffd6a0', sunI: 3.3, hemiS: '#c3d6f5', hemiG: '#6f7d70', hemiI: 0.95, glowCol: '#ffcf96', glowI: 0.9, discCol: '#ffe9c0', discI: 9, discCos: 0.9989, stars: 0, night: 0, lamps: 0, deep: '#0b5266', shallow: '#3fc5b9', glit: 1.6, fire: 0, mist: 0, snow: 0, exposure: 1.0, glow: 0.5, haze: 0.0, sat: 1.06, lift: '#03070b', warm: '#fff3e0', alpen: '#ff9a50', alpenI: 0.12 } },
    { id: 'glacier', spot: 'glacier', clock: 1095,
      cam: { az: 196, el: 3, dist: 10, fov: 46, o: [1.5, 1.9, -3], pm: 1.3, follow: 1, dofK: 0.04 },
      env: { top: '#24418f', hor: '#f0b596', fog: '#c49aa2', fogD: 9e-05, sunAz: 262, sunEl: 6.5, sunCol: '#ff9566', sunI: 2.6, hemiS: '#9fb2e6', hemiG: '#4a4c5c', hemiI: 1.1, glowCol: '#ff9a66', glowI: 1.0, discCol: '#ffb27a', discI: 7, discCos: 0.9989, stars: 0, night: 0, lamps: 0, deep: '#0a3f58', shallow: '#2f8f9a', glit: 1.0, fire: 0, mist: 0, snow: 0, exposure: 1.06, glow: 0.5, haze: 0.0, sat: 1.08, lift: '#03070b', warm: '#ffeedd', alpen: '#ff4a30', alpenI: 0.55 } },
    { id: 'night', spot: 'night', clock: 1350,
      cam: { az: 170, el: -2, dist: 9, fov: 44, o: [0, 2.2, 0], pm: 1.3, follow: 1, dofK: 0.04 },
      env: { top: '#030820', hor: '#14244d', fog: '#0e1936', fogD: 0.00005, sunAz: 250, sunEl: 44, sunCol: '#9fb6ff', sunI: 0.7, hemiS: '#2b3d78', hemiG: '#0f131f', hemiI: 0.6, glowCol: '#30407a', glowI: 0.3, discCol: '#e6edff', discI: 3.5, discCos: 0.99965, stars: 1, night: 1, lamps: 1, deep: '#041c2a', shallow: '#0c4450', glit: 0.8, fire: 0, mist: 0, snow: 0, exposure: 1.08, glow: 0.5, haze: 0.0, sat: 0.98, lift: '#02040a', warm: '#eef2ff', alpen: '#000000', alpenI: 0 } }
  ];
  var COLOR_KEYS = ['top', 'hor', 'fog', 'sunCol', 'hemiS', 'hemiG', 'glowCol', 'discCol', 'deep', 'shallow', 'lift', 'warm', 'alpen'];
  var NUM_KEYS = ['fogD', 'sunAz', 'sunEl', 'sunI', 'hemiI', 'discCos', 'stars', 'night', 'lamps', 'glit', 'exposure', 'glow', 'haze', 'sat', 'fire', 'mist', 'snow', 'alpenI'];
  var _p = new T.Vector3(), _q = new T.Quaternion();
  CH.forEach(function (c, i) {
    COLOR_KEYS.forEach(function (k) { c.env[k] = new T.Color(c.env[k]); });
    c.env.glowCol.multiplyScalar(c.env.glowI);
    c.env.discCol.multiplyScalar(c.env.discI);
    c.spotObj = c.spot ? world.spots[c.spot] : null;
    if (c.spotObj) { c.spotObj.settle(_p, _q, 0); c.home = _p.clone(); }
    else c.home = new T.Vector3(world.wanderC.x, 0, world.wanderC.z);
    c.target = c.home.clone().add(new T.Vector3(c.cam.o[0], c.cam.o[1], c.cam.o[2]));
    c.azU = i === 0 ? c.cam.az : CH[i - 1].azU + PW.wrapAngle((c.cam.az - CH[i - 1].azU) * PW.D2R) / PW.D2R;
  });
  var N = CH.length;
  var env = {};
  COLOR_KEYS.forEach(function (k) { env[k] = new T.Color(); });

  // ---------------------------------------------------------------- sizing
  var W = 1, H = 1, aspect = 1;
  var Q = { cap: coarse ? 1.5 : 1.75, scale: 1 };
  function applySize() {
    W = Math.max(1, stage.clientWidth); H = Math.max(1, stage.clientHeight);
    aspect = W / H;
    var pr = Math.min(window.devicePixelRatio || 1, Q.cap) * Q.scale;
    renderer.setPixelRatio(pr);
    renderer.setSize(W, H, false);
    fx.setSize(W * pr, H * pr);
    world.setSize(Math.round(W * pr), Math.round(H * pr));
    fx.u.uGrainSize.value = Math.max(1, pr * 1.25);
    camera.aspect = aspect;
    measure();
  }
  var tops = [];
  function measure() {
    tops = Array.prototype.map.call(scroller.querySelectorAll('.chapter'), function (el) { return el.offsetTop; });
    // if the opening text cannot fit above the scroll cue, drop the cue: the line above it already says to scroll
    var hero = document.getElementById('morning'), hint = hero && hero.querySelector('.hints');
    if (hint && elCue) {
      document.documentElement.classList.remove('tight');
      var hb = hint.getBoundingClientRect(), cb = elCue.getBoundingClientRect(), sb = scroller.getBoundingClientRect();
      var atTop = hb.bottom - (hero.getBoundingClientRect().top - sb.top);
      document.documentElement.classList.toggle('tight', !coarse && cb.height > 0 && atTop > cb.top - 6);
    }
  }

  // ---------------------------------------------------------------- scroll
  /* there is no scrolling any more: the day simply passes, morning to night and round again */
  var DAY_T = 330, dayS = 0, dayHold = null;
  function readScroll() { return dayHold !== null ? dayHold : dayS; }

  // ----------------------------------------------------------------- input
  var keys = {}, joy = { x: 0, y: 0, on: false };
  var movedOnce = false;
  function markMoved() { if (!movedOnce) { movedOnce = true; document.documentElement.classList.add('moved'); } }
  var MOVE_KEYS = { ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, w: 1, a: 1, s: 1, d: 1 };
  window.addEventListener('keydown', function (ev) {
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    var k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
    if (MOVE_KEYS[k]) { keys[k] = true; markMoved(); if (ev.key.indexOf('Arrow') === 0) ev.preventDefault(); }
    else if (k === 'Shift' || k === 'q' || k === 'e') keys[k] = true;
    else if (k === ' ' && !(ev.target.closest && ev.target.closest('button, a'))) { if (intro >= 1) pog.jump(); ev.preventDefault(); }
    else if (k === '=' || k === '+') zoomBy(0.87);
    else if (k === '-' || k === '_') zoomBy(1.15);
    else if (k === 'Escape') setRoam(false);
  });
  window.addEventListener('keyup', function (ev) {
    var k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
    delete keys[k];
  });
  window.addEventListener('blur', function () { keys = {}; });

  // ------------------------------------------------- looking around, exploring
  var orb = { az: 0, el: 0, zoom: 1, idle: 99 };
  var roam = true, roamAz = world.startAz === undefined ? 172 : world.startAz, roamEl = -9, roamDist = 8.5, rewrap = false, lift = 0;
  document.documentElement.classList.add('roam');
  var btnRoam = document.getElementById('roam'), btnJump = document.getElementById('jump'), elTip = document.getElementById('tip');
  function zoomBy(f) {
    if (roam) roamDist = clamp(roamDist * f, 3.2, 32);
    else { orb.zoom = clamp(orb.zoom * f, 0.5, 2.4); orb.idle = 0; }
  }
  function setRoam(on) {
    if (on === roam) return;
    roam = on;
    document.documentElement.classList.toggle('roam', on);
    if (btnRoam) { btnRoam.setAttribute('aria-pressed', on ? 'true' : 'false'); btnRoam.textContent = on ? 'Back' : 'Explore'; }
    if (on) {
      roamAz = sm.az + orb.az; roamEl = clamp(sm.el + orb.el + lift, 8, 38); roamDist = clamp(sm.dist * orb.zoom, 6.5, 12);
      orb.az = orb.el = 0; orb.zoom = 1;
      pog.goal = null;
    } else {
      orb.idle = 99; rewrap = true;
      if (active >= 0) setChapter(active, false);
    }
  }
  if (btnRoam) btnRoam.addEventListener('click', function () { setRoam(!roam); });
  if (btnJump) btnJump.addEventListener('click', function () { pog.jump(); });
  if (elTip) elTip.textContent = coarse ? 'Drag to look around, pinch to zoom, use the stick to walk. Push it all the way to run.'
    : 'Drag to look around, scroll to zoom. WASD or arrows to walk, Shift to run, Space to hop.';
  var ptrs = {}, nPtr = 0, dragged = false, pinch0 = 1, zoom0 = 1;
  function ptrList() { return Object.keys(ptrs).map(function (k) { return ptrs[k]; }); }
  scroller.addEventListener('pointerdown', function (ev) {
    if (ev.target.closest && ev.target.closest('button, a')) return;
    ptrs[ev.pointerId] = { x: ev.clientX, y: ev.clientY, sx: ev.clientX, sy: ev.clientY, mouse: ev.pointerType === 'mouse' };
    var l = ptrList(); nPtr = l.length;
    if (nPtr === 1) dragged = false;
    if (nPtr === 2) { pinch0 = Math.max(20, Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y)); zoom0 = roam ? roamDist : orb.zoom; dragged = true; }
  });
  window.addEventListener('pointermove', function (ev) {
    var p = ptrs[ev.pointerId];
    if (!p) return;
    var dx = ev.clientX - p.x, dy = ev.clientY - p.y;
    p.x = ev.clientX; p.y = ev.clientY;
    if (nPtr >= 2) {
      var l = ptrList(), f = pinch0 / Math.max(20, Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y));
      if (roam) roamDist = clamp(zoom0 * f, 3.2, 32); else { orb.zoom = clamp(zoom0 * f, 0.5, 2.4); orb.idle = 0; }
      return;
    }
    var free = p.mouse || roam;
    if (!dragged) {
      var mx = Math.abs(ev.clientX - p.sx), my = Math.abs(ev.clientY - p.sy);
      if (Math.max(mx, my) < 7) return;
      if (!free && my > mx) { delete ptrs[ev.pointerId]; nPtr = ptrList().length; return; }   // a vertical swipe scrolls the day
      dragged = true;
    }
    if (roam) { roamAz += dx * 0.3; roamEl = clamp(roamEl + dy * 0.22, -13, 72); }
    else { orb.az += dx * 0.3; if (free) orb.el = clamp(orb.el + dy * 0.2, -30, 60); orb.idle = 0; }
  });
  function ptrEnd(ev) { if (ptrs[ev.pointerId]) { delete ptrs[ev.pointerId]; nPtr = ptrList().length; } }
  window.addEventListener('pointerup', ptrEnd);
  window.addEventListener('pointercancel', ptrEnd);
  // One turn of the wheel, or one swipe, moves exactly one scene on: nobody scrolls past a place by accident.
  var wLocked = false, wLast = 0, wAcc = 0, wUntil = 0;
  if (!TEST) document.documentElement.classList.add('snap');
  scroller.addEventListener('wheel', function (ev) {
    if (roam) { zoomBy(Math.exp(ev.deltaY * 0.0012)); ev.preventDefault(); return; }
    if (ev.ctrlKey) return;                                  // leave pinch-zoom of the page alone
    ev.preventDefault();
    if (intro < 1) return;
    var now = ev.timeStamp || performance.now(), gap = now - wLast; wLast = now;    // the event's own time, so a slow frame cannot split one gesture in two
    if (wLocked) { if (gap < 170 || now < wUntil) return; wLocked = false; }      // the same gesture, or its momentum
    if (gap > 260) wAcc = 0;
    wAcc += ev.deltaY * (ev.deltaMode === 1 ? 32 : ev.deltaMode === 2 ? 400 : 1);
    if (Math.abs(wAcc) >= 30) { goTo(Math.round(readScroll()) + (wAcc > 0 ? 1 : -1)); wAcc = 0; wLocked = true; wUntil = now + 900; }
  }, { passive: false });

  function stickMove(ev) {
    var r = stick.getBoundingClientRect();
    var dx = ev.clientX - (r.left + r.width / 2), dy = ev.clientY - (r.top + r.height / 2);
    var max = r.width / 2 - 14, d = Math.hypot(dx, dy);
    if (d > max) { dx *= max / d; dy *= max / d; }
    joy.x = dx / max; joy.y = -dy / max;
    knob.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
  }
  function stickEnd() {
    joy.on = false; joy.x = joy.y = 0;
    knob.style.transform = '';
    stick.classList.remove('held');
  }
  stick.addEventListener('pointerdown', function (ev) {
    joy.on = true;
    stick.classList.add('held');
    try { stick.setPointerCapture(ev.pointerId); } catch (e) { /* older browsers */ }
    stickMove(ev);
    ev.preventDefault();
  });
  stick.addEventListener('pointermove', function (ev) { if (joy.on) stickMove(ev); });
  stick.addEventListener('pointerup', stickEnd);
  stick.addEventListener('pointercancel', stickEnd);

  // tap the world: walk there, or start whatever lives at that spot
  var ray = new T.Raycaster(), ndc = new T.Vector2(), _hit = new T.Vector3(), _c = new T.Vector3();
  var groundPlane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  var mgeo = new T.RingGeometry(0.17, 0.24, 28);
  mgeo.rotateX(-Math.PI / 2);
  var marker = new T.Mesh(mgeo, new T.MeshBasicMaterial({ color: 0xfff1cf, transparent: true, opacity: 0, depthWrite: false }));
  marker.visible = false;
  scene.add(marker);
  var markT = 0;
  function tap(clientX, clientY) {
    var r = stage.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    _c.copy(pog.root.position); _c.y += 0.65;
    if (ray.ray.distanceSqToPoint(_c) < 0.62 * 0.62) { pog.poke(); return; }
    var hits = ray.intersectObject(world.ground, false);
    if (hits.length) _hit.copy(hits[0].point);
    else if (!ray.ray.intersectPlane(groundPlane, _hit)) return;
    for (var i = 0; i < world.spotList.length; i++) {
      var s = world.spotList[i];
      if (Math.hypot(_hit.x - s.focus.x, _hit.z - s.focus.z) < s.focus.r) {
        pog.goToSpot(s);
        pog.userMoved = false;
        showMarker(s.approach.x, s.approach.z);
        return;
      }
    }
    if (intro < 1) return;
    markMoved();
    var x = _hit.x, z = _hit.z, guard = 0;
    while (!world.canWalk(x, z) && guard++ < 200) { x *= 0.97; z *= 0.97; }
    pog.walkTo(x, z);
    showMarker(x, z);
  }
  function showMarker(x, z) {
    marker.position.set(x, world.groundY(x, z) + 0.04, z);
    marker.visible = true;
    markT = 0.8;
  }
  scroller.addEventListener('click', function (ev) {
    if (ev.target.closest && ev.target.closest('button, a')) return;
    if (dragged) { dragged = false; return; }
    tap(ev.clientX, ev.clientY);
  });

  function goTo(i) {
    i = clamp(i, 0, N - 1);
    scroller.scrollTo({ top: tops[i] || 0, behavior: reduce ? 'auto' : 'smooth' });
  }
  if (btnAgain) btnAgain.addEventListener('click', function () { goTo(0); });
  if (elCue) elCue.addEventListener('click', function () { goTo(Math.floor(readScroll() + 0.02) + 1); });
  railBtns.forEach(function (b) { b.addEventListener('click', function () { setRoam(false); goTo(parseInt(b.getAttribute('data-i'), 10)); }); });
  if (btnSound) btnSound.addEventListener('click', function () {
    if (!audio) return;
    var on = audio.toggle();
    btnSound.setAttribute('aria-pressed', on ? 'true' : 'false');
    btnSound.textContent = on ? 'Sound on' : 'Sound off';
  });

  // ---------------------------------------------------------------- state
  var time = 0, first = true;
  var sm = { target: new T.Vector3(), az: 0, el: 0, dist: 10, fov: 36, follow: new T.Vector3(), focus: 10, dofK: 8 };
  var active = -1, pending = -1, pendingT = 0;
  var _f = new T.Vector3(), _r = new T.Vector3(), _t = new T.Vector3(), _dir = new T.Vector3(), _off = new T.Vector3(), _home = new T.Vector3();
  var st = { night: 0, camera: camera, px: 600 };
  var _vel = new T.Vector3(), _prev = new T.Vector3();
  var lastClock = '', railAt = 0;

  var camHigh = 0;
  var blink = 0, blinkTo = null;        // a short dip to black while he is carried somewhere far away
  function arrive(c) {
    if (c.spotObj) pog.snapInto(c.spotObj);
    else { pog.warp(world.wanderC.x, world.wanderC.z, 2.2); pog.release(); }
  }
  function setChapter(i, instant) {
    active = i;
    var c = CH[i];
    orb.idle = 99;
    if (roam && !instant) return;
    var far = Math.hypot(pog.root.position.x - c.home.x, pog.root.position.z - c.home.z) > 9;
    if (instant) { arrive(c); blinkTo = null; }
    else if (far) { if (camHigh > 16) arrive(c); else blinkTo = c; }
    else if (c.spotObj) pog.goToSpot(c.spotObj);
    else pog.release();
  }

  function clockText(min) {
    min = Math.round(min) % 1440;
    var h = Math.floor(min / 60), m = min % 60, ap = h >= 12 ? 'pm' : 'am';
    h = h % 12; if (h === 0) h = 12;
    return h + ':' + (m < 10 ? '0' : '') + m + ' ' + ap;
  }

  var _cp = new T.Vector3();
  function liftFor(t, az, el, dist, line) {
    for (var k = 0; k <= 14; k++) {
      var e2 = Math.min(86, el + k * 6);
      PW.dirFromAzEl(az, e2, _dir);
      _cp.copy(_dir).multiplyScalar(dist).add(t);
      if (world.sightClear(t.x, t.y, t.z, _cp.x, _cp.y, _cp.z, line)) return e2 - el;
      if (e2 >= 86) break;
    }
    return 86 - el;
  }

  // in explore mode the camera first tries stepping closer, then rising
  var CANDS = [[0, 1], [8, 1], [0, 0.75], [8, 0.75], [16, 1], [16, 0.75], [0, 0.55], [8, 0.55], [26, 0.75], [16, 0.55], [26, 0.55], [0, 0.4], [10, 0.4], [40, 0.7], [40, 0.5], [60, 0.6], [80, 0.6]];
  var squeeze = 1, needSq = 1, azNudge = 0;
  function fitRoam(t, az, el, dist) {
    for (var k = 0; k < CANDS.length; k++) {
      var e2 = Math.min(86, el + CANDS[k][0]);
      PW.dirFromAzEl(az, e2, _dir);
      _cp.copy(_dir).multiplyScalar(dist * CANDS[k][1]).add(t);
      if (world.sightClear(t.x, t.y, t.z, _cp.x, _cp.y, _cp.z, true)) { needSq = CANDS[k][1]; return e2 - el; }
    }
    needSq = 0.6;
    return 86 - el;
  }
  // boxed in (an alley, a wall behind him): look for an open side and swing round to it
  function openSide(t, az, el, dist) {
    var offs = [35, -35, 70, -70, 110, -110, 150, -150];
    for (var k = 0; k < offs.length; k++) {
      PW.dirFromAzEl(az + offs[k], Math.min(86, el + 8), _dir);
      _cp.copy(_dir).multiplyScalar(dist * 0.75).add(t);
      if (world.sightClear(t.x, t.y, t.z, _cp.x, _cp.y, _cp.z, true)) return offs[k];
    }
    return 0;
  }

  // the opening: the whole archipelago from high up, then down to one small duck
  /* The way in. One heading all the way: down the valley behind a glass plane, dropping until by the middle of the lake both are
     skimming the water, on to the duck by the statue. The plane does not stop: it pulls up and goes over the statue's head. */
  var _fp = new T.Vector3(), _fl = new T.Vector3(), _pl = new T.Vector3(), _pl2 = new T.Vector3();
  function drop(L) { return 0.19 * (Math.sqrt((L - 160) * (L - 160) + 3600) + (L - 160)) / 2 - 1.03; }     // height above the last stretch: nothing until mid-lake, then a steady climb back down the valley
  function planeAt(L, hx, hz, out) {
    var up = 1.25 + drop(Math.max(L, 0)) + 27 * smooth((25 - L) / 60) + 0.45 * Math.max(0, -L - 35);
    return out.set(_fp.x + hx * L, up, _fp.z + hz * L);
  }
  function flyIn(k, look) {
    _fp.copy(camera.position);                                            // where the lens will come to rest
    var hx = _fp.x - look.x, hz = _fp.z - look.z, hl = Math.hypot(hx, hz) || 1; hx /= hl; hz /= hl;
    var L = Math.exp(lerp(Math.log(3414), Math.log(14), k)) - 14;
    var x = _fp.x + hx * L, z = _fp.z + hz * L, y = _fp.y + drop(L) + (2.9 + 4.5 * smooth((L - 160) / 600)) * smooth(L / 50);      // a little above the plane, so its back shows
    y = Math.max(y, world.groundY(x, z) + 1.6);
    var lead = 26 + 114 * smooth((k - 0.6) / 0.4), Lp = L - lead;
    planeAt(Lp, hx, hz, _pl); planeAt(Lp - 1.5, hx, hz, _pl2);
    _pl.y = Math.max(_pl.y, world.groundY(_pl.x, _pl.z) + 1.25);
    var sway = Math.sin(time * 0.8);
    if (world.lead) {
      var m = world.lead;
      m.visible = true;
      m.position.set(_pl.x - hz * sway * 1.1, _pl.y + Math.sin(time * 1.3) * 0.12, _pl.z + hx * sway * 1.1);
      m.rotation.set(-Math.atan2(_pl2.y - _pl.y, 1.5) - 0.13, Math.atan2(-hx, -hz), 0.16 + Math.cos(time * 0.8) * 0.2, 'YXZ');
      m.scale.setScalar(lerp(5.0, 4.2, smooth(1 - L / 400)));
    }
    var w = smooth((k - 0.66) / 0.3);
    _fl.set(lerp(_pl.x, look.x, w), lerp(_pl.y + 0.6, look.y, w), lerp(_pl.z, look.z, w));
    camera.position.set(x, y, z);
    camera.lookAt(_fl);
  }
  var INTRO_T = 9.5, intro = (reduce || window.__POG_TEST) ? 1 : 0, introHold = 0.5, introFast = false;
  if (intro < 1) document.documentElement.classList.add('intro');
  ['wheel', 'pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { window.addEventListener(ev, function () { if (intro < 1 && intro > 0.04) introFast = true; }, { passive: true }); });

  function step(dt) {
    time += dt;
    PW.U.uTime.value = time;
    PW.U.uWind.value = reduce ? 0.35 : 1;

    // where we are in the day
    var s = readScroll();
    if (dayHold === null && intro >= 1) dayS = (dayS + dt * N / DAY_T) % N;
    var i = Math.min(N - 1, Math.floor(s)), f = s - i;
    var e = PW.smooth(clamp((f - 0.27) / 0.46, 0, 1));
    var a = CH[i], b = CH[(i + 1) % N];
    var near = 0;
    if (first) setChapter(near, true);
    else if (near !== active) {
      if (near !== pending) { pending = near; pendingT = 0; }
      pendingT += dt;
      if (pendingT > 0.22) setChapter(near, false);
    } else pending = -1;

    // light
    COLOR_KEYS.forEach(function (k) { env[k].copy(a.env[k]).lerp(b.env[k], e); });
    NUM_KEYS.forEach(function (k) { env[k] = lerp(a.env[k], b.env[k], e); });
    var ik = 1;
    if (intro < 1) {
      if (introHold > 0) introHold -= dt; else intro = Math.min(1, intro + dt * (introFast ? 3.5 : 1) / INTRO_T);
      ik = PW.smoother(intro);
      if (intro > 0.8) document.documentElement.classList.remove('intro');
      if (intro >= 1) rewrap = true;
      env.fogD *= lerp(0.6, 1, ik);
    }
    world.setEnv(env);
    st.night = env.night; st.intro = intro;
    var mins = lerp(a.clock, b.clock < a.clock ? b.clock + 1440 : b.clock, e) % 1440;
    var ct = clockText(mins);
    if (ct !== lastClock) {
      elClock.textContent = ct; lastClock = ct;
      if (elShi) elShi.textContent = SHICHEN.charAt(Math.floor(((Math.round(mins) + 60) % 1440) / 120));
    }
    if (elCue) elCue.classList.toggle('gone', s > 0.3);
    if (near !== railAt) {
      railAt = near;
      railBtns.forEach(function (b, k) { if (k === near) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    }

    // input, relative to where the camera is looking
    var ix = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0) + joy.x;
    var iy = (keys.ArrowUp || keys.w ? 1 : 0) - (keys.ArrowDown || keys.s ? 1 : 0) + joy.y;
    camera.getWorldDirection(_f); _f.y = 0;
    if (_f.lengthSq() < 1e-6) _f.set(0, 0, -1);
    _f.normalize(); _r.set(-_f.z, 0, _f.x);
    if (intro < 1) ix = iy = 0;
    pog.input.x = _r.x * ix + _f.x * iy;
    pog.input.z = _r.z * ix + _f.z * iy;

    if (blinkTo) {
      blink = Math.min(1, blink + dt / (reduce ? 0.01 : 0.16));
      if (blink >= 1) { if (blinkTo === CH[active]) arrive(blinkTo); blinkTo = null; }
    } else blink = Math.max(0, blink - dt / 0.3);
    var cur = CH[active];
    penv.chapterSpot = roam ? null : cur.spotObj;
    penv.wander = !roam && !cur.spotObj;
    pog.boost = (roam ? 1.4 : 1) * ((keys.Shift || Math.hypot(joy.x, joy.y) > 0.93) ? 1.65 : 1);
    var rot = (keys.e ? 1 : 0) - (keys.q ? 1 : 0);
    if (rot) { if (roam) roamAz += rot * 85 * dt; else { orb.az += rot * 85 * dt; orb.idle = 0; } }
    // steering: while the duck is under way the camera swings round to sit behind the way it is heading
    if (intro >= 1 && pog.state === 'free' && pog.speedSm > 0.6 && nPtr === 0 && !rot) {
      var baseAz = roam ? roamAz : sm.az + orb.az, behind = -pog.yaw / PW.D2R;
      var turn = PW.wrapAngle((behind - baseAz) * PW.D2R) / PW.D2R;                    // 0 = already behind it, 180 = it is coming straight at us
      var keen = smooth((155 - Math.abs(turn)) / 50) * clamp(pog.speedSm / 2.5, 0, 1);  // leave the shot alone when it swims towards the camera
      var swing = turn * (1 - Math.exp(-1.7 * keen * dt));
      if (roam) roamAz += swing; else { orb.az += swing; orb.idle = Math.min(orb.idle, 1.5); }
    }
    orb.idle += dt;
    if (!roam && orb.idle > 3.5 && nPtr === 0) {          // the shot drifts back to where the story wants it
      if (Math.abs(orb.az) > 180) orb.az = PW.wrapAngle(orb.az * PW.D2R) / PW.D2R;
      var kd = reduce ? 30 : 1.5;
      orb.az = damp(orb.az, 0, kd, dt); orb.el = damp(orb.el, 0, kd, dt); orb.zoom = damp(orb.zoom, 1, kd, dt);
    }
    st.px = renderer.domElement.height / (2 * Math.tan(camera.fov * PW.D2R / 2));
    world.update(dt, time, st);
    pog.update(dt, time);

    // camera: blended shot, nudged to keep Pog in frame when he is away from his spot
    var portrait = clamp((1 - aspect) / 0.55, 0, 1);
    var ca = a.cam, cb = b.cam;
    var span = a.home.distanceTo(b.home), longHop = smooth((span - 8) / 5);
    _t.copy(a.target).lerp(b.target, lerp(e, smooth((e - 0.2) / 0.6), longHop));
    _home.copy(cur.home);
    var follow = lerp(ca.follow, cb.follow, e);
    var settled = (pog.spot && pog.spot === cur.spotObj) ? PW.smoother(pog.w) : 0;
    var track = cur.spotObj && cur.spotObj.track ? 1 : 0;
    // only chase him while the shot is (nearly) on his chapter
    var onCh = cur === a ? 1 - e : (cur === b ? e : 0);
    var chase = span > 14 ? smooth((onCh - 0.55) / 0.4) : 1;
    _off.copy(pog.root.position).sub(_home).multiplyScalar(follow * (1 - settled * (1 - track)) * chase);
    if (_off.lengthSq() > 900) _off.setLength(30);
    if (dt > 0) {                      // lead a fast-moving subject so the shot does not trail behind him
      _vel.copy(pog.root.position).sub(_prev).multiplyScalar(1 / dt);
      if (track && !reduce && _vel.lengthSq() < 144) _off.addScaledVector(_vel, settled / 7);
    }
    _prev.copy(pog.root.position);
    _off.y *= track ? 1 : 0.5;
    var az = lerp(a.azU, b.azU, e), el = lerp(ca.el, cb.el, e);
    var dist = lerp(ca.dist, cb.dist, e) * lerp(1, lerp(ca.pm, cb.pm, e), portrait);
    // while he is out and about, crane up and back so the shot clears the furniture
    var dHome = Math.hypot(pog.root.position.x - _home.x, pog.root.position.z - _home.z);
    var away = smooth((dHome - 0.6) / 3.5) * (1 - settled) * clamp((follow - 0.3) / 0.7, 0, 1);
    el += away * lerp(ca.ce === undefined ? 20 : ca.ce, cb.ce === undefined ? 20 : cb.ce, e);
    dist += away * lerp(ca.cd === undefined ? 4.5 : ca.cd, cb.cd === undefined ? 4.5 : cb.cd, e);
    // long hops between places: rise and pull back so the valley passes underneath
    // Between far-apart places the camera climbs clear of every roof and tower, crosses high, and comes down
    // on the far side. It does the same when a flick of the scroll leaves it a long way from where it should be.
    var farT = first ? 0 : Math.hypot(sm.target.x - _t.x, sm.target.z - _t.z);
    var hop = (roam || intro < 1) ? 0 : Math.max(Math.pow(Math.sin(Math.PI * e), 0.45) * longHop, smooth((farT - 5) / 6));
    var reach = Math.max(farT, span * Math.sin(Math.PI * e) * longHop);
    el = lerp(el, 60, hop); dist = lerp(dist, clamp(30 + reach * 0.55, 34, 115), hop);
    var fov = lerp(ca.fov, cb.fov, e) + portrait * 5;
    var dofK = lerp(lerp(ca.dofK, cb.dofK, e), 40, hop);
    if (rewrap) { sm.az = az + PW.wrapAngle((sm.az - az) * PW.D2R) / PW.D2R; rewrap = false; }
    if (roam) {                                           // third-person: the camera simply stays with him
      _t.copy(pog.root.position); _t.y += 1.9; _off.set(0, 0, 0);                    // look over the duck's head: the sky is half of this place
      az = roamAz; el = roamEl; dist = roamDist * (1 + 0.2 * portrait); fov = 46 + portrait * 5; dofK = 0.04; hop = 0;
    }
    if (intro < 1) {
      // one straight line, from far down the valley to the duck: the same heading and the same angle all the way
      _off.multiplyScalar(ik); dofK = lerp(0, dofK, ik); hop = 0;                  // where the lens ends up is worked out as usual; how it gets there is flown below
    }
    var lam = reduce ? 30 : (roam ? 9 : 3.6), lf = reduce ? 30 : (track || roam ? 7 : 2.6);
    if (first || intro < 1) {
      sm.target.copy(_t); sm.follow.copy(_off); sm.az = az; sm.el = el; sm.dist = dist; sm.fov = fov; sm.dofK = dofK;
    } else {
      var camH = sm.dist * Math.sin(clamp(sm.el, 0, 89) * PW.D2R), high = roam ? 0 : smooth((camH - 5) / 7);
      var gate = lerp(1, clamp((camH - 10) / 12, 0.02, 1), smooth((farT - 5) / 6) * (roam ? 0 : 1));       // no crossing the town until it is above the roofs
      camHigh = camH;
      sm.target.x = damp(sm.target.x, _t.x, lam * gate, dt); sm.target.y = damp(sm.target.y, _t.y, lam, dt); sm.target.z = damp(sm.target.z, _t.z, lam * gate, dt);
      sm.follow.x = damp(sm.follow.x, _off.x, lf, dt); sm.follow.y = damp(sm.follow.y, _off.y, lf, dt); sm.follow.z = damp(sm.follow.z, _off.z, lf, dt);
      sm.az = damp(sm.az, az, lam * gate, dt); sm.el = damp(sm.el, el, lerp(lam, el > sm.el ? 6.5 : 2.4, high), dt);
      sm.dist = damp(sm.dist, dist, lerp(lam, dist > sm.dist ? 2.6 : 5.5, high), dt); sm.fov = damp(sm.fov, fov, lam, dt); sm.dofK = damp(sm.dofK, dofK, lam, dt);
    }
    if ((world.fade || 0) > 0.9 || blink > 0.9) sm.follow.copy(_off);
    _t.copy(sm.target).add(sm.follow);
    var azF = sm.az + (roam ? 0 : orb.az), elF = clamp(sm.el + (roam ? 0 : orb.el), -14, 80), distF = sm.dist * (roam ? 1 : orb.zoom);
    // never look through a wall, a tree or a hillside: rise until the view of him is clear
    needSq = 1;
    var need = intro < 1 ? 0 : roam ? fitRoam(_t, azF, elF, distF) : liftFor(_t, azF, elF, distF, span <= 14 || onCh > 0.92);
    azNudge = (roam && need > 20) ? openSide(_t, azF, elF, distF) : 0;
    if (azNudge) roamAz += clamp(azNudge, -1, 1) * 110 * dt;
    squeeze = (first || needSq < squeeze) ? lerp(squeeze, needSq, first ? 1 : 0.45) : damp(squeeze, needSq, 1.4, dt);
    distF *= squeeze;
    lift = (first || need > lift) ? lerp(lift, need, first ? 1 : 0.45) : damp(lift, need, 1.4, dt);
    PW.dirFromAzEl(azF, Math.min(86, elF + lift), _dir);
    camera.position.copy(_dir).multiplyScalar(distF).add(_t);
    var floor = Math.max(world.groundY(camera.position.x, camera.position.z), world.WATER_Y) + 0.35;
    if (camera.position.y < floor) camera.position.y = floor;
    camera.lookAt(_t);
    if (intro < 1) flyIn(ik, _t);
    if (Math.abs(camera.fov - sm.fov) > 0.01) { camera.fov = sm.fov; }
    camera.updateProjectionMatrix();
    st.target = _t;
    world.shadowAt(_t.x, 0, _t.z, clamp(sm.dist * 1.6, 26, 70));

    // film
    var u = fx.u;
    _c.copy(pog.root.position); _c.y += 0.6;
    var fd = camera.position.distanceTo(_c);
    sm.focus = (first || intro < 1) ? fd : damp(sm.focus, fd, 4, dt);
    u.uFocus.value = sm.focus;
    u.uDofK.value = sm.dofK;
    u.uExposure.value = env.exposure * (1 - Math.max(smooth(blink), world.fade || 0));
    u.uGlow.value = env.glow;
    u.uHaze.value = env.haze;
    u.uSat.value = env.sat;
    u.uLift.value.copy(env.lift).multiplyScalar(1.0);
    u.uWarm.value.copy(env.warm);
    if (reduce) { u.uSeed.value.set(3.1, 7.7); u.uFlick.value = 1; u.uWeave.value.set(0, 0); }
    else {
      var tick = Math.floor(time * 24);
      u.uSeed.value.set((tick * 12.9898) % 289, (tick * 78.233) % 173);
      u.uFlick.value = 1 + Math.sin(tick * 91.7) * 0.012;
      u.uWeave.value.set(Math.sin(time * 5.3) * 0.00035, Math.sin(time * 4.1 + 1.3) * 0.00045);
    }

    if (markT > 0) {
      markT -= dt;
      var k = 1 - markT / 0.8;
      marker.scale.setScalar(0.7 + k * 1.3);
      marker.material.opacity = (1 - k) * 0.75;
      if (markT <= 0) marker.visible = false;
    }
    if (audio) audio.update(dt, { night: env.night, dock: 1, film: 0, lamps: env.lamps });
    first = false;
  }

  var tick = 0;
  function render() {
    if (TEST || (tick++ & 1) === 0) renderer.shadowMap.needsUpdate = true;
    fx.ao = false;
    world.preRender(renderer, camera);
    fx.render(scene, camera);
  }

  // ---------------------------------------------------------- frame loop
  var last = 0, slowT = 0, frames = 0, acc = 0, shown = false;
  function frame(now) {
    requestAnimationFrame(frame);
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    var raw = last ? (now - last) / 1000 : 0.016;
    last = now;
    step(dt);
    render();
    if (!shown) { shown = true; elLoading.hidden = true; document.documentElement.classList.add('ready'); }
    // ease the resolution down if this device is struggling
    frames++; acc += Math.min(raw, 0.1);
    if (frames >= 45) {
      var avg = acc / frames;
      frames = 0; acc = 0;
      if (avg > 0.026 && time > 2) {
        slowT++;
        if (slowT >= 2 && Q.scale > 0.56) {
          Q.scale = Math.max(0.55, Q.scale * 0.84);
          if (Q.scale < 0.75) { pog.setShells(5); world.setShadowSize(1024); tick = 0; }
          if (Q.scale < 0.6) pog.setShells(3);
          applySize();
          slowT = 0;
        }
      } else slowT = 0;
    }
  }

  if (window.ResizeObserver) new ResizeObserver(applySize).observe(stage);
  window.addEventListener('resize', applySize);
  applySize();

  if (TEST) {
    window.__pog = {
      introAt: function (k) { intro = k; introHold = 0; document.documentElement.classList.toggle('intro', k < 0.8); },
      introState: function () { return 'intro ' + intro.toFixed(2) + ' duck ' + pog.x.toFixed(1) + ',' + pog.z.toFixed(1) + ' ' + pog.state; },
      orb: orb, setRoam: setRoam, lift: function () { return lift; }, roam: function () { return { on: roam, az: roamAz, el: roamEl, dist: roamDist }; },
      step: function (n, dt) { for (var i = 0; i < n; i++) step(dt || 1 / 30); },
      render: function () { render(); elLoading.hidden = true; document.documentElement.classList.add('ready'); },
      scrollTo: function (s) { dayHold = s; },
      roamCam: function (az, el, dist) { roamAz = az; roamEl = el; roamDist = dist; },
      snap: function () { first = true; },
      project: function (x, y, z) { var v = new T.Vector3(x, y, z).project(camera); return [(v.x + 1) / 2, (1 - v.y) / 2]; },
      tap: tap, joy: joy, keys: keys, pog: pog, world: world, camera: camera, fx: fx, scene: scene, renderer: renderer, CH: CH, sm: sm, Q: Q, applySize: applySize,
      info: function () { return JSON.stringify(fx.sceneInfo) + ' progs:' + renderer.info.programs.length; }
    };
  } else {
    requestAnimationFrame(frame);
  }
})();
