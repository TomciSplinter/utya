/* Low-poly toy look: flat-shaded facets, bright plastic colours, no fuzz. Loaded after core.js. */
(function () {
  'use strict';
  if (!window.THREE) return;
  var T = THREE, PW = window.PW;

  PW.U.uTexOn.value = 1;        // nothing to wait for: there are no textures in this world


  /* surface detail painted in the shader, so facets stay flat but sand has grain, grass has blades, rock has strata,
     timber has grain, roofs have courses and painted walls have boards. Which one is read off each vertex. */
  var DETAIL_GLSL = [
    'float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }',
    'float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }',
    'vec3 polyDetail(vec3 c, vec3 p, float m) {',
    '  vec3 n = abs(normalize(cross(dFdx(p), dFdy(p))));',
    '  vec2 uv = n.y > 0.62 ? p.xz : (n.x > n.z ? p.zy : p.xy);',
    '  float k = 1.0;',
    '  if (m < 0.5) return c;',
    '  if (m < 1.5) {',                                       // sand: grain, wind ripples, the odd pebble and shell
    '    k = 0.93 + 0.11 * h21(floor(uv * 26.0)) + 0.045 * sin(uv.x * 2.4 + vn(uv * 0.6) * 5.0 + uv.y * 0.9);',
    '    float pb = h21(floor(uv * 6.0)); k -= 0.2 * step(0.975, pb); c = mix(c, vec3(1.0, 0.82, 0.8), step(0.994, pb));',
    '  } else if (m < 2.5) {',                                // grass: blades, mown patches, daisies
    '    k = 0.86 + 0.22 * h21(floor(uv * vec2(17.0, 34.0))) + 0.12 * (vn(uv * 0.45) - 0.5);',
    '    float fl = h21(floor(uv * 4.5)); c = mix(c, vec3(1.0, 0.97, 0.75), step(0.985, fl) * step(length(fract(uv * 4.5) - 0.5), 0.2));',
    '  } else if (m < 3.5) {',                                // rock: strata and speckle
    '    float st = sin(p.y * 6.5 + vn(p.xz * 0.7) * 6.0);',
    '    k = 0.93 + 0.07 * step(0.2, st) - 0.06 * step(0.92, st) + 0.08 * (h21(floor(uv * 11.0)) - 0.5);',
    '    k -= 0.16 * step(0.965, vn(uv * 1.6 + 11.0)) ;',
    '  } else if (m < 4.5) {',                                // timber: grain along the board, gaps between boards
    '    k = 0.88 + 0.2 * vn(vec2(uv.x * 22.0, uv.y * 1.6)) - 0.1 * step(0.93, fract(uv.x * 2.2));',
    '  } else if (m < 5.5) {',                                // roofs: courses of thatch or tile
    '    k = 0.86 + 0.2 * vn(vec2(uv.x * 9.0, p.y * 2.0)) - 0.16 * step(0.82, fract(p.y * 3.4 + 0.15 * sin(uv.x * 9.0)));',
    '  } else if (m < 6.5) {',                                // leaves
    '    k = 0.9 + 0.2 * h21(floor(uv * 7.0)) * h21(floor(uv * 3.0 + 9.0));',
    '  } else {',                                             // painted boards
    '    k = 1.0 - 0.13 * step(0.9, fract(p.y * 3.1)) + 0.05 * (vn(uv * vec2(1.0, 14.0)) - 0.5);',
    '  }',
    '  return c * k;',
    '}'
  ].join('\n');
  var MATS = [[0xf3df9f, 1], [0xd8c486, 1], [0x9fcdb4, 1], [0x6fc24b, 2], [0x5aa93f, 2], [0x86cf55, 2], [0x938d83, 3], [0x7c766e, 3], [0xa8957a, 3], [0x55494a, 3], [0x463d40, 3],
    [0xb5814d, 4], [0x8a5d36, 4], [0x9a6b42, 4], [0xa5744a, 4], [0x8a5f3b, 4], [0xcfa95c, 5], [0xdb4332, 5], [0x3d7fd9, 5], [0x3fae4a, 6], [0x2f9440, 6], [0x4cb848, 6], [0x2f8a55, 6], [0x27774a, 6],
    [0xf5f2ea, 7], [0x2fb6b0, 7], [0xf6d743, 7], [0xf07fa0, 7], [0x3c4046, 0], [0xffffff, 0], [0x7fdcec, 0], [0x9be7f2, 0], [0xdff7fb, 0], [0xbdeef6, 0]].map(function (q) { return [new T.Color(q[0]), q[1]]; });
  PW.matFor = function (col) {
    var best = 0, bd = 1e9;
    for (var i = 0; i < MATS.length; i++) { var m = MATS[i][0], d = (m.r - col.r) * (m.r - col.r) + (m.g - col.g) * (m.g - col.g) + (m.b - col.b) * (m.b - col.b); if (d < bd) { bd = d; best = MATS[i][1]; } }
    return bd < 0.02 ? best : 0;
  };

  /* one faceted plastic material; with `attr` the merged scenery sways where it has been told to */
  PW.makePoly = function (o) {
    o = o || {};
    var m = new T.MeshPhongMaterial({
      color: o.color === undefined ? 0xffffff : o.color,
      vertexColors: !!o.vertexColors,
      flatShading: true,
      shininess: o.shine === undefined ? 26 : o.shine,
      specular: new T.Color(o.spec === undefined ? 0x2a2a26 : o.spec),
      side: o.side === undefined ? T.FrontSide : o.side
    });
    if (o.attr) {
      m.onBeforeCompile = function (sh) {
        sh.uniforms.uTime = PW.U.uTime;
        sh.uniforms.uWind = PW.U.uWind;
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uWind;\nattribute float aSway;\nattribute float aMat;\nvarying float vMat;\nvarying vec3 vWp;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\n' +
            'vMat = aMat; vWp = position;\n' +
            'float swT = uTime * 1.5 + position.x * 0.35 + position.z * 0.27;\n' +
            'transformed.x += sin(swT) * aSway * 0.22 * uWind;\n' +
            'transformed.z += cos(swT * 0.83) * aSway * 0.16 * uWind;\n' +
            'transformed.y += sin(swT * 1.3) * aSway * 0.05 * uWind;');
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying float vMat;\nvarying vec3 vWp;\n' + DETAIL_GLSL)
          .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = polyDetail(diffuseColor.rgb, vWp, floor(vMat + 0.5));');
      };
      m.customProgramCacheKey = function () { return 'polysway'; };
    }
    return m;
  };
  PW.makeFelt = PW.makePoly;
  PW.addFuzz = function () { return { count: 0 }; };
  PW.makeSwayDepth = function () {
    var m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uTime = PW.U.uTime;
      sh.uniforms.uWind = PW.U.uWind;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uWind;\nattribute float aSway;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n' +
          'float swT = uTime * 1.5 + position.x * 0.35 + position.z * 0.27;\n' +
          'transformed.x += sin(swT) * aSway * 0.22 * uWind;\n' +
          'transformed.z += cos(swT * 0.83) * aSway * 0.16 * uWind;');
    };
    m.customProgramCacheKey = function () { return 'polydepth'; };
    return m;
  };

  /* geometry: everything is built from a few coarse solids */
  var cache = {};
  PW.ico = function (detail) { var k = 'i' + (detail || 0); return cache[k] || (cache[k] = new T.IcosahedronGeometry(1, detail || 0)); };
  PW.cyl = function (rt, rb, h, sides) { return new T.CylinderGeometry(rt, rb, h, sides || 6, 1); };
  PW.cone = function (r, h, sides) { return new T.ConeGeometry(r, h, sides || 6, 1); };

  function hash3(x, y, z) { var s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }
  /* push every vertex about a little; vertices that share a position move together, so the solid stays closed */
  PW.jitter = function (geo, amt, seed) {
    var g = geo.clone(), p = g.attributes.position, sd = seed || 0;
    for (var i = 0; i < p.count; i++) {
      var x = p.getX(i), y = p.getY(i), z = p.getZ(i), qx = Math.round(x * 50), qy = Math.round(y * 50), qz = Math.round(z * 50);
      p.setXYZ(i, x + (hash3(qx + sd, qy, qz) - 0.5) * 2 * amt, y + (hash3(qx, qy + sd, qz + 7) - 0.5) * 2 * amt, z + (hash3(qx + 3, qy, qz + sd) - 0.5) * 2 * amt);
    }
    g.computeVertexNormals();
    return g;
  };
  PW.hash3 = hash3;

  /* the sea: three small swells. The water's shader repeats exactly this, so anything afloat rides the same waves */
  var WAVES = [[0.19, 0.60, 0.90, 0.44, 1.20], [0.12, 1.05, -0.55, 0.84, 1.85], [0.06, 1.95, 0.30, -0.95, 2.70]];
  PW.WAVES = WAVES;
  PW.waveY = function (x, z, t) {
    var h = 0;
    for (var i = 0; i < 3; i++) { var w = WAVES[i]; h += w[0] * Math.sin(w[1] * (x * w[2] + z * w[3]) + w[4] * t); }
    return h;
  };
  /* where an island's shore lies in a given direction: a circle with a slow wobble, the same in the shader */
  PW.coastR = function (isle, th) { return isle.r * (1 + 0.07 * Math.sin(3 * th + isle.ph) + 0.05 * Math.sin(5 * th + 1.7 * isle.ph)); };
})();
