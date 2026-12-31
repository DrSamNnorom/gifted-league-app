window.GLStage = function(canvas) {
  "use strict";
  var T = window.THREE;
  if (!T) return null;
  var RM = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  var renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  } catch (e) {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  var scene = new T.Scene();
  var camera = new T.PerspectiveCamera(30, 1, 0.1, 100);
  (function() {
    var pm = new T.PMREMGenerator(renderer), es = new T.Scene();
    es.background = new T.Color(10468607);
    function panel(col, x, y, z, w, h, rx, ry) {
      var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: col, side: T.DoubleSide }));
      m.position.set(x, y, z);
      m.rotation.set(rx || 0, ry || 0, 0);
      es.add(m);
    }
    panel(16777215, 0, 9, 0, 16, 16, Math.PI / 2);
    panel(16777215, -9, 3, 4, 8, 10, 0, Math.PI / 2.4);
    panel(16769702, 9, 2, 2, 6, 8, 0, -Math.PI / 2.4);
    panel(4157429, 0, -6, 0, 20, 20, Math.PI / 2);
    scene.environment = pm.fromScene(es, 0.03).texture;
    pm.dispose();
  })();
  var key = new T.DirectionalLight(16777215, 2.3);
  key.position.set(-4.5, 8, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 6;
  key.shadow.bias = -4e-4;
  var sc = key.shadow.camera;
  sc.left = -5;
  sc.right = 5;
  sc.top = 6;
  sc.bottom = -2;
  sc.near = 1;
  sc.far = 24;
  scene.add(key);
  var rim = new T.DirectionalLight(16766346, 1.1);
  rim.position.set(6, 4, -4);
  scene.add(rim);
  scene.add(new T.HemisphereLight(14674687, 2772944, 0.55));
  function mat(col, rough, extra) {
    var o = { color: col, roughness: rough == null ? 0.42 : rough, metalness: 0, envMapIntensity: 0.9 };
    if (extra) for (var k in extra) o[k] = extra[k];
    return new T.MeshStandardMaterial(o);
  }
  function mesh(geo, m, shadow) {
    var x = new T.Mesh(geo, m);
    x.castShadow = shadow !== false;
    x.receiveShadow = true;
    return x;
  }
  function cape(color) {
    var g = new T.PlaneGeometry(1.5, 1.35, 10, 12);
    g.translate(0, -0.675, 0);
    var p0 = g.attributes.position;
    for (var i2 = 0; i2 < p0.count; i2++) {
      var d0 = -p0.getY(i2) / 1.35, x0 = p0.getX(i2);
      p0.setX(i2, x0 * (0.46 + 0.54 * d0));
      p0.setY(i2, p0.getY(i2) + Math.abs(x0) / 0.75 * (Math.abs(x0) / 0.75) * 0.14 * d0);
    }
    var m = new T.Mesh(g, new T.MeshStandardMaterial({ color, roughness: 0.55, side: T.DoubleSide, envMapIntensity: 0.7 }));
    m.castShadow = true;
    m.userData.base = g.attributes.position.array.slice(0);
    return m;
  }
  function hero(o) {
    var g = new T.Group();
    var skin = mat(o.skin, 0.62), suit = mat(o.suit, 0.4, { envMapIntensity: 0.55 }), dark = mat(1450570, 0.5), white = mat(16777215, 0.35), gold = mat(15771931, 0.32, { metalness: 0.25 }), hair = mat(1774096, 0.85);
    var hips = new T.Group();
    g.add(hips);
    [-1, 1].forEach(function(s) {
      var leg = mesh(new T.CapsuleGeometry(0.155, 0.34, 6, 14), dark);
      leg.position.set(0.2 * s, 0.42, 0);
      hips.add(leg);
      var shoe = mesh(new T.SphereGeometry(0.21, 20, 14), white);
      shoe.scale.set(1, 0.62, 1.45);
      shoe.position.set(0.2 * s, 0.13, 0.09);
      hips.add(shoe);
      var sole = mesh(new T.CylinderGeometry(0.2, 0.2, 0.05, 20), gold);
      sole.scale.set(1, 1, 1.45);
      sole.position.set(0.2 * s, 0.03, 0.09);
      hips.add(sole);
    });
    var body = new T.Group();
    body.position.y = 0.98;
    g.add(body);
    var torso = mesh(new T.CapsuleGeometry(0.43, 0.36, 8, 22), suit);
    torso.scale.set(1, 1, 0.86);
    body.add(torso);
    var belt = mesh(new T.TorusGeometry(0.41, 0.055, 10, 36), o.belt ? mat(o.belt, 0.35) : gold);
    belt.rotation.x = Math.PI / 2;
    belt.scale.set(1, 0.86, 1);
    belt.position.y = -0.2;
    body.add(belt);
    var crest = new T.Group();
    crest.position.set(0, 0.1, 0.385);
    body.add(crest);
    [[-1, 1, 0], [1, 1, 0], [-1, -1, 0], [1, -1, 1]].forEach(function(c) {
      var cell = mesh(new T.BoxGeometry(0.105, 0.105, 0.03), c[2] ? o.crestHi || gold : o.crestLo || white, false);
      cell.position.set(c[0] * 0.065, c[1] * 0.065, 0);
      crest.add(cell);
    });
    var collar = mesh(new T.TorusGeometry(0.2, 0.06, 10, 28), gold);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.5;
    body.add(collar);
    var cp = cape(o.cape);
    cp.position.set(0, 0.52, -0.27);
    cp.rotation.x = 0.16;
    body.add(cp);
    function arm(s) {
      var a3 = new T.Group();
      a3.position.set(0.47 * s, 0.3, 0);
      var up = mesh(new T.CapsuleGeometry(0.115, 0.34, 6, 14), suit);
      up.position.y = -0.24;
      a3.add(up);
      var hand = mesh(new T.SphereGeometry(0.135, 18, 14), skin);
      hand.position.y = -0.52;
      a3.add(hand);
      body.add(a3);
      return a3;
    }
    var armL = arm(-1), armR = arm(1);
    var head = new T.Group();
    head.position.y = 1.02;
    body.add(head);
    var skull = mesh(new T.SphereGeometry(0.56, 40, 30), skin);
    skull.scale.set(1, 0.96, 0.95);
    head.add(skull);
    [-1, 1].forEach(function(s) {
      var ear = mesh(new T.SphereGeometry(0.11, 14, 12), skin);
      ear.position.set(0.55 * s, -0.02, 0);
      ear.scale.set(0.6, 1, 1);
      head.add(ear);
    });
    var capGeo = new T.SphereGeometry(0.585, 40, 22, 0, Math.PI * 2, 0, Math.PI * 0.46);
    var hcap = mesh(capGeo, hair);
    hcap.position.set(0, 0.03, -0.035);
    hcap.rotation.x = -0.3;
    head.add(hcap);
    if (o.puffs) {
      [-1, 1].forEach(function(s) {
        var p = mesh(new T.SphereGeometry(0.3, 24, 18), hair);
        p.position.set(0.5 * s, 0.44, -0.08);
        head.add(p);
        var tie = mesh(new T.TorusGeometry(0.13, 0.04, 8, 20), gold);
        tie.position.set(0.36 * s, 0.3, -0.06);
        tie.rotation.set(0.3, 0, 0.8 * s);
        head.add(tie);
      });
    } else {
      for (var i2 = 0; i2 < 7; i2++) {
        var a2 = i2 / 7 * Math.PI * 2, b = mesh(new T.SphereGeometry(0.17, 14, 10), hair);
        b.position.set(Math.cos(a2) * 0.26, 0.5, Math.sin(a2) * 0.24 - 0.06);
        head.add(b);
      }
      var crown = mesh(new T.SphereGeometry(0.2, 14, 10), hair);
      crown.position.set(0, 0.56, -0.05);
      head.add(crown);
    }
    var eyes = [], pupils = [];
    [-1, 1].forEach(function(s) {
      var e = new T.Group();
      e.position.set(0.2 * s, 0.02, 0.49);
      head.add(e);
      var w = mesh(new T.SphereGeometry(0.118, 24, 18), mat(16777215, 0.2), false);
      w.scale.set(1, 1.12, 0.55);
      e.add(w);
      var p = mesh(new T.SphereGeometry(0.068, 18, 14), mat(1709072, 0.25), false);
      p.position.z = 0.045;
      p.scale.z = 0.5;
      e.add(p);
      var hl = mesh(new T.SphereGeometry(0.022, 10, 8), new T.MeshBasicMaterial({ color: 16777215 }), false);
      hl.position.set(0.025, 0.03, 0.082);
      e.add(hl);
      var brow = mesh(new T.CapsuleGeometry(0.022, 0.13, 4, 8), hair, false);
      brow.rotation.z = Math.PI / 2 + 0.12 * s;
      brow.position.set(0, 0.19, 0.02);
      e.add(brow);
      eyes.push(e);
      pupils.push(p);
    });
    var smile = mesh(new T.TorusGeometry(0.15, 0.028, 8, 24, Math.PI * 0.9), mat(5907480, 0.5), false);
    smile.rotation.z = Math.PI + Math.PI * 0.05;
    smile.position.set(0, -0.14, 0.5);
    smile.rotation.x = -0.12;
    head.add(smile);
    [-1, 1].forEach(function(s) {
      var ch = mesh(new T.SphereGeometry(0.075, 12, 10), mat(o.cheek, 0.7), false);
      ch.scale.set(1, 0.7, 0.3);
      ch.position.set(0.34 * s, -0.12, 0.42);
      head.add(ch);
    });
    g.userData = { body, head, armL, armR, eyes, pupils, cape: cp, phase: o.phase, jump: 0, blink: 2 + Math.random() * 3 };
    g.traverse(function(n) {
      n.userData.hero = g;
    });
    return g;
  }
  var world = new T.Group();
  scene.add(world);
  var R = 2.75;
  var top = mesh(new T.CylinderGeometry(R, R, 0.22, 72), mat(16777215, 0.5));
  top.position.y = -0.11;
  top.castShadow = false;
  world.add(top);
  var skirt = mesh(new T.CylinderGeometry(R, R - 0.2, 0.62, 72), mat(13623551, 0.6));
  skirt.position.y = -0.53;
  skirt.castShadow = false;
  world.add(skirt);
  var ring = mesh(new T.TorusGeometry(R, 0.05, 12, 96), mat(15771931, 0.3, { metalness: 0.35 }));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.01;
  ring.castShadow = false;
  world.add(ring);
  var studs = [], studOn = mat(16762173, 0.3, { metalness: 0.2, emissive: 5913088, emissiveIntensity: 0.25 }), studOff = mat(9414364, 0.6);
  for (var i = 0; i < 7; i++) {
    var a = (i - 3) * 0.23, sgeo = new T.SphereGeometry(0.15, 20, 14);
    var st = mesh(sgeo, studOff, false);
    st.position.set(Math.sin(a) * (R - 0.06), -0.5, Math.cos(a) * (R - 0.06));
    st.scale.set(1, 1, 0.45);
    st.lookAt(Math.sin(a) * 9, -0.5, Math.cos(a) * 9);
    world.add(st);
    studs.push(st);
  }
  var todayRing = mesh(new T.TorusGeometry(0.22, 0.035, 8, 28), mat(16777215, 0.3), false);
  todayRing.visible = false;
  world.add(todayRing);
  function setWeek(days, today) {
    studs.forEach(function(s2, k) {
      s2.material = days[k] ? studOn : studOff;
    });
    if (today >= 0) {
      var s = studs[today];
      todayRing.position.copy(s.position);
      todayRing.quaternion.copy(s.quaternion);
      todayRing.translateZ(0.05);
      todayRing.visible = true;
    }
  }
  var navy = 1450570;
  var DEF = [
    { name: "Webz", skin: 8014382, cheek: 11034437, suit: 15026253, cape: navy, belt: navy, phase: 0.6, mask: true },
    { name: "Dash", skin: 9066038, cheek: 11692620, suit: 16758815, cape: 16777215, belt: 1720238, crestLo: mat(1720238, 0.4), crestHi: mat(16777215, 0.35), phase: 0 },
    { name: "Nova", skin: 10643519, cheek: 13139036, suit: 9063400, cape: 16758815, phase: 1.7, puffs: true },
    { name: "Tank", skin: 7029032, cheek: 10115648, suit: 2074993, cape: 16777215, belt: 16758815, phase: 2.6, big: true },
    { name: "Blaze", skin: 9066038, cheek: 11692620, suit: 15887137, cape: 16762173, belt: 8006144, phase: 3.3 },
    { name: "Shadow", skin: 10643519, cheek: 13139036, suit: 1780298, cape: 4874152, belt: 16762173, phase: 4.1, puffs: true }
  ];
  var heroes = DEF.map(function(o) {
    var h = hero(o);
    h.userData.name = o.name;
    if (o.mask) {
      var m = mesh(new T.TorusGeometry(0.47, 0.085, 10, 40), mat(navy, 0.5), false);
      m.rotation.x = Math.PI / 2;
      m.scale.set(0.93, 0.93, 1);
      m.position.set(0, 0.27, 0);
      h.userData.head.add(m);
    }
    h.userData.base = o.big ? 1.1 : 1;
    if (o.big) h.userData.body.scale.set(1.12, 1, 1.1);
    world.add(h);
    return h;
  });
  var FRONT = { x: 0, z: 1.05, s: 1.12 }, BACK = [{ x: -2.15, z: 0.1, s: 0.7 }, { x: 1.95, z: -0.3, s: 0.7 }, { x: -1.25, z: -1.55, s: 0.7 }, { x: 1.15, z: -1.75, s: 0.7 }, { x: -0.2, z: -2.15, s: 0.7 }];
  var chosen = 1, onChoose = null, owned = [1, 1, 0, 0, 0, 0];
  function seat(snap) {
    var b = 0;
    heroes.forEach(function(h, k) {
      if (!owned[k]) {
        h.visible = false;
        h.userData.t = h.userData.t || BACK[4];
        return;
      }
      var was = h.visible;
      h.visible = true;
      var t2 = k === chosen ? FRONT : BACK[b++ % BACK.length];
      h.userData.t = t2;
      if (!was) {
        h.position.set(t2.x, 0, t2.z);
        h.scale.setScalar(0.01);
      }
      if (snap) {
        h.position.set(t2.x, 0, t2.z);
        h.scale.setScalar(t2.s * h.userData.base);
      }
    });
  }
  seat(true);
  function choose(k, quiet) {
    if (k === chosen) return;
    var old = heroes[chosen];
    chosen = k;
    seat(false);
    hop(heroes[k], 0.55);
    hop(old, 0.2);
    if (onChoose && !quiet) onChoose(k, heroes[k].userData.name);
  }
  function hop(h, amp) {
    if (RM) return;
    h.userData.jump = 1;
    h.userData.amp = amp;
    h.userData.spin = 0;
  }
  function cheer() {
    hop(heroes[chosen], 0.9);
  }
  function spin() {
    if (RM) return;
    var h = heroes[chosen];
    h.userData.jump = 1;
    h.userData.amp = 1.05;
    h.userData.spin = 1;
  }
  function tilt() {
    if (RM) return;
    heroes[chosen].userData.tilt = 1;
  }
  var ptr = { x: 0, y: 0, tx: 0, ty: 0 }, ray = new T.Raycaster(), v2 = new T.Vector2();
  function ndc(e) {
    var r = canvas.getBoundingClientRect();
    v2.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height * 2 - 1));
    return v2;
  }
  window.addEventListener("pointermove", function(e) {
    var r = canvas.getBoundingClientRect();
    if (!r.width) return;
    ptr.tx = T.MathUtils.clamp((e.clientX - r.left) / r.width * 2 - 1, -1.4, 1.4);
    ptr.ty = T.MathUtils.clamp((e.clientY - r.top) / r.height * 2 - 1, -1.4, 1.4);
  }, { passive: true });
  canvas.addEventListener("click", function(e) {
    ray.setFromCamera(ndc(e), camera);
    var hit = ray.intersectObjects(heroes.filter(function(h2) {
      return h2.visible;
    }), true)[0];
    if (!hit) return;
    var h = hit.object.userData.hero, k = heroes.indexOf(h);
    if (k === chosen) cheer();
    else choose(k);
  });
  function frameCam() {
  }
  var room = 0;
  function headroom(v) {
    room = v;
    resize();
  }
  function resize() {
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    var tn = Math.tan(T.MathUtils.degToRad(camera.fov / 2)), yLo = -1.75, yHi = 3.55 + room, d = Math.max(3.2 / (tn * camera.aspect), (yHi - yLo) / 2 / tn), cy = (yHi + yLo) / 2;
    camera.position.set(0, cy + d * 0.13, d);
    camera.lookAt(0, cy, 0);
    camera.updateProjectionMatrix();
    draw();
  }
  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
  function busts(px) {
    var out = [], save = camera.clone();
    renderer.setSize(px, px, false);
    var cam = new T.PerspectiveCamera(26, 1, 0.1, 50);
    cam.position.set(0, 2.05, 4.6);
    cam.lookAt(0, 1.9, 0);
    world.children.forEach(function(c) {
      c.userData._v = c.visible;
      c.visible = false;
    });
    heroes.forEach(function(h) {
      var p = h.position.clone(), s = h.scale.x, ry = h.rotation.y;
      h.visible = true;
      h.position.set(0, 0, 0);
      h.scale.setScalar(h.userData.base);
      h.rotation.y = 0;
      h.userData.head.rotation.set(0, 0, 0);
      renderer.render(scene, cam);
      out.push(canvas.toDataURL("image/png"));
      h.visible = false;
      h.position.copy(p);
      h.scale.setScalar(s);
      h.rotation.y = ry;
    });
    world.children.forEach(function(c) {
      c.visible = c.userData._v;
    });
    resize();
    return out;
  }
  var clock = new T.Clock(), t = 0, paused = false;
  function step(dt) {
    t += dt;
    ptr.x += (ptr.tx - ptr.x) * 0.07;
    ptr.y += (ptr.ty - ptr.y) * 0.07;
    world.rotation.y = ptr.x * 0.1;
    heroes.forEach(function(h, k) {
      var u = h.userData, ph = u.phase, tg = u.t, front = k === chosen;
      h.position.x += (tg.x - h.position.x) * 0.14;
      h.position.z += (tg.z - h.position.z) * 0.14;
      var sc2 = tg.s * u.base;
      h.scale.setScalar(h.scale.x + (sc2 - h.scale.x) * 0.14);
      var j = 0;
      if (u.jump > 0) {
        u.jump -= dt * (u.amp < 0.6 ? 2.4 : 1.6);
        var q = 1 - Math.max(u.jump, 0);
        j = Math.sin(q * Math.PI) * u.amp;
        if (u.spin) h.rotation.y = q * Math.PI * 2;
      } else if (u.spin) {
        h.rotation.y = 0;
        u.spin = 0;
      }
      h.position.y = j;
      if (!u.spin) h.rotation.y += ((front ? 0 : -tg.x * 0.12) - h.rotation.y) * 0.1;
      u.body.position.y = 0.98 + Math.sin(t * 1.6 + ph) * 0.03 * (RM ? 0 : 1);
      var lx = T.MathUtils.clamp(ptr.x * 1.1 - h.position.x * 0.1, -1, 1);
      if (u.tilt > 0) {
        u.tilt -= dt * 1.1;
        u.head.rotation.z = Math.sin(Math.min(1, u.tilt) * Math.PI) * 0.38;
      } else u.head.rotation.z = Math.sin(t * 1.1 + ph) * 0.04;
      u.head.rotation.y += (lx * 0.45 - u.head.rotation.y) * 0.1;
      u.head.rotation.x += (ptr.y * 0.22 - u.head.rotation.x) * 0.1;
      u.pupils.forEach(function(p) {
        p.position.x = lx * 0.022;
        p.position.y = -ptr.y * 0.016;
      });
      u.blink -= dt;
      var sy = 1;
      if (u.blink < 0) {
        sy = Math.max(0.08, Math.abs(Math.cos(u.blink / -0.16 * Math.PI)));
        if (u.blink < -0.16) u.blink = 2.6 + Math.random() * 2.6;
      }
      u.eyes.forEach(function(e) {
        e.scale.y = sy;
      });
      var up = j > 0 ? Math.min(1, j * 2) : 0, wave = front ? Math.sin(t * 5 + ph) * 0.2 : 0;
      u.armR.rotation.z = front ? 2.5 + wave * (1 - up) : 0.26 + up * 2.2;
      u.armL.rotation.z = -0.26 - up * 2.3 + Math.sin(t * 2 + ph) * 0.04;
      var pos = u.cape.geometry.attributes.position, base = u.cape.userData.base;
      for (var i2 = 0; i2 < pos.count; i2++) {
        var x = base[i2 * 3], y = base[i2 * 3 + 1], d = -y / 1.35;
        pos.setZ(i2, -d * d * 0.5 + Math.sin(t * 3.2 + ph + y * 3.2 + x * 1.6) * 0.08 * d * (RM ? 0 : 1) - j * 0.22 * d);
      }
      pos.needsUpdate = true;
      u.cape.geometry.computeVertexNormals();
    });
  }
  function draw() {
    renderer.render(scene, camera);
  }
  function loop() {
    requestAnimationFrame(loop);
    if (paused || document.hidden) {
      clock.getDelta();
      return;
    }
    step(Math.min(clock.getDelta(), 0.05));
    draw();
  }
  resize();
  step(0.016);
  draw();
  if (RM) {
  } else loop();
  return {
    headroom,
    choose: function(k, q) {
      choose(k, q);
      if (RM) {
        seat(true);
        draw();
      }
    },
    cheer,
    spin,
    tilt,
    setWeek: function(d, n) {
      setWeek(d, n);
      if (RM) draw();
    },
    setOwned: function(o) {
      owned = o.slice();
      if (!owned[chosen]) chosen = owned.indexOf(1);
      seat(false);
      if (RM) {
        seat(true);
        draw();
      }
    },
    hop: function(k) {
      hop(heroes[k], 0.7);
    },
    defs: DEF,
    busts,
    names: DEF.map(function(d) {
      return d.name;
    }),
    pause: function(p) {
      paused = p;
    },
    get chosen() {
      return chosen;
    },
    set onChoose(f) {
      onChoose = f;
    },
    resize
  };
};

;window.GLHero = function(canvas) {
  "use strict";
  var T = window.THREE;
  if (!T) return null;
  var RM = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  var renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch (e) {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  var scene = new T.Scene();
  var camera = new T.PerspectiveCamera(28, 1, 0.1, 100);
  camera.position.set(0, 2.5, 11.5);
  camera.lookAt(0, 1.72, 0);
  (function() {
    var pm = new T.PMREMGenerator(renderer), es = new T.Scene();
    es.background = new T.Color(10468607);
    function panel(col, x, y, z, w, h, rx, ry) {
      var m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: col, side: T.DoubleSide }));
      m.position.set(x, y, z);
      m.rotation.set(rx || 0, ry || 0, 0);
      es.add(m);
    }
    panel(16777215, 0, 9, 0, 16, 16, Math.PI / 2);
    panel(16777215, -9, 3, 4, 8, 10, 0, Math.PI / 2.4);
    panel(16769702, 9, 2, 2, 6, 8, 0, -Math.PI / 2.4);
    panel(4157429, 0, -6, 0, 20, 20, Math.PI / 2);
    scene.environment = pm.fromScene(es, 0.03).texture;
    pm.dispose();
  })();
  var key = new T.DirectionalLight(16777215, 2.3);
  key.position.set(-4.5, 8, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 6;
  key.shadow.bias = -4e-4;
  var sc = key.shadow.camera;
  sc.left = -5;
  sc.right = 5;
  sc.top = 6;
  sc.bottom = -2;
  sc.near = 1;
  sc.far = 24;
  scene.add(key);
  var rim = new T.DirectionalLight(16766346, 1.1);
  rim.position.set(6, 4, -4);
  scene.add(rim);
  scene.add(new T.HemisphereLight(14674687, 2772944, 0.55));
  function mat(col, rough, extra) {
    var o = { color: col, roughness: rough == null ? 0.42 : rough, metalness: 0, envMapIntensity: 0.9 };
    if (extra) for (var k in extra) o[k] = extra[k];
    return new T.MeshStandardMaterial(o);
  }
  function mesh(geo, m, shadow) {
    var x = new T.Mesh(geo, m);
    x.castShadow = shadow !== false;
    x.receiveShadow = true;
    return x;
  }
  var world = new T.Group();
  scene.add(world);
  var podium = new T.Group();
  podium.scale.set(0.7, 1, 0.7);
  world.add(podium);
  var top = mesh(new T.CylinderGeometry(3.25, 3.25, 0.22, 72), mat(16777215, 0.5));
  top.position.y = -0.11;
  top.castShadow = false;
  podium.add(top);
  var skirt = mesh(new T.CylinderGeometry(3.25, 3.05, 0.5, 72), mat(13623551, 0.6));
  skirt.position.y = -0.47;
  skirt.castShadow = false;
  podium.add(skirt);
  var ring = mesh(new T.TorusGeometry(3.25, 0.05, 12, 96), mat(15771931, 0.3, { metalness: 0.35 }));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.01;
  ring.castShadow = false;
  podium.add(ring);
  function cape(color) {
    var g = new T.PlaneGeometry(1.5, 1.35, 10, 12);
    g.translate(0, -0.675, 0);
    var p0 = g.attributes.position;
    for (var i = 0; i < p0.count; i++) {
      var d0 = -p0.getY(i) / 1.35, x0 = p0.getX(i);
      p0.setX(i, x0 * (0.46 + 0.54 * d0));
      p0.setY(i, p0.getY(i) + Math.abs(x0) / 0.75 * (Math.abs(x0) / 0.75) * 0.14 * d0);
    }
    var m = new T.Mesh(g, new T.MeshStandardMaterial({ color, roughness: 0.55, side: T.DoubleSide, envMapIntensity: 0.7 }));
    m.castShadow = true;
    m.userData.base = g.attributes.position.array.slice(0);
    return m;
  }
  function hero(o) {
    var g = new T.Group();
    var skin = mat(o.skin, 0.62), suit = mat(o.suit, 0.4, { envMapIntensity: 0.55 }), dark = mat(1450570, 0.5), white = mat(16777215, 0.35), gold = mat(15771931, 0.32, { metalness: 0.25 }), hair = mat(1774096, 0.85);
    var hips = new T.Group();
    g.add(hips);
    [-1, 1].forEach(function(s) {
      var leg = mesh(new T.CapsuleGeometry(0.155, 0.34, 6, 14), dark);
      leg.position.set(0.2 * s, 0.42, 0);
      hips.add(leg);
      var shoe = mesh(new T.SphereGeometry(0.21, 20, 14), white);
      shoe.scale.set(1, 0.62, 1.45);
      shoe.position.set(0.2 * s, 0.13, 0.09);
      hips.add(shoe);
      var sole = mesh(new T.CylinderGeometry(0.2, 0.2, 0.05, 20), gold);
      sole.scale.set(1, 1, 1.45);
      sole.position.set(0.2 * s, 0.03, 0.09);
      hips.add(sole);
    });
    var body = new T.Group();
    body.position.y = 0.98;
    g.add(body);
    var torso = mesh(new T.CapsuleGeometry(0.43, 0.36, 8, 22), suit);
    torso.scale.set(1, 1, 0.86);
    body.add(torso);
    var belt = mesh(new T.TorusGeometry(0.41, 0.055, 10, 36), o.belt ? mat(o.belt, 0.35) : gold);
    belt.rotation.x = Math.PI / 2;
    belt.scale.set(1, 0.86, 1);
    belt.position.y = -0.2;
    body.add(belt);
    var crest = new T.Group();
    crest.position.set(0, 0.1, 0.385);
    body.add(crest);
    [[-1, 1, 0], [1, 1, 0], [-1, -1, 0], [1, -1, 1]].forEach(function(c) {
      var cell = mesh(new T.BoxGeometry(0.105, 0.105, 0.03), c[2] ? o.crestHi || gold : o.crestLo || white, false);
      cell.position.set(c[0] * 0.065, c[1] * 0.065, 0);
      crest.add(cell);
    });
    var collar = mesh(new T.TorusGeometry(0.2, 0.06, 10, 28), gold);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.5;
    body.add(collar);
    var cp = cape(o.cape);
    cp.position.set(0, 0.52, -0.27);
    cp.rotation.x = 0.16;
    body.add(cp);
    function arm(s) {
      var a2 = new T.Group();
      a2.position.set(0.47 * s, 0.3, 0);
      var up = mesh(new T.CapsuleGeometry(0.115, 0.34, 6, 14), suit);
      up.position.y = -0.24;
      a2.add(up);
      var hand = mesh(new T.SphereGeometry(0.135, 18, 14), skin);
      hand.position.y = -0.52;
      a2.add(hand);
      body.add(a2);
      return a2;
    }
    var armL = arm(-1), armR = arm(1);
    var head = new T.Group();
    head.position.y = 1.02;
    body.add(head);
    var skull = mesh(new T.SphereGeometry(0.56, 40, 30), skin);
    skull.scale.set(1, 0.96, 0.95);
    head.add(skull);
    [-1, 1].forEach(function(s) {
      var ear = mesh(new T.SphereGeometry(0.11, 14, 12), skin);
      ear.position.set(0.55 * s, -0.02, 0);
      ear.scale.set(0.6, 1, 1);
      head.add(ear);
    });
    var capGeo = new T.SphereGeometry(0.585, 40, 22, 0, Math.PI * 2, 0, Math.PI * 0.46);
    var hcap = mesh(capGeo, hair);
    hcap.position.set(0, 0.03, -0.035);
    hcap.rotation.x = -0.3;
    head.add(hcap);
    if (o.puffs) {
      [-1, 1].forEach(function(s) {
        var p = mesh(new T.SphereGeometry(0.3, 24, 18), hair);
        p.position.set(0.5 * s, 0.44, -0.08);
        head.add(p);
        var tie = mesh(new T.TorusGeometry(0.13, 0.04, 8, 20), gold);
        tie.position.set(0.36 * s, 0.3, -0.06);
        tie.rotation.set(0.3, 0, 0.8 * s);
        head.add(tie);
      });
    } else {
      for (var i = 0; i < 7; i++) {
        var a = i / 7 * Math.PI * 2, b = mesh(new T.SphereGeometry(0.17, 14, 10), hair);
        b.position.set(Math.cos(a) * 0.26, 0.5, Math.sin(a) * 0.24 - 0.06);
        head.add(b);
      }
      var crown = mesh(new T.SphereGeometry(0.2, 14, 10), hair);
      crown.position.set(0, 0.56, -0.05);
      head.add(crown);
    }
    var eyes = [], pupils = [];
    [-1, 1].forEach(function(s) {
      var e = new T.Group();
      e.position.set(0.2 * s, 0.02, 0.49);
      head.add(e);
      var w = mesh(new T.SphereGeometry(0.118, 24, 18), mat(16777215, 0.2), false);
      w.scale.set(1, 1.12, 0.55);
      e.add(w);
      var p = mesh(new T.SphereGeometry(0.068, 18, 14), mat(1709072, 0.25), false);
      p.position.z = 0.045;
      p.scale.z = 0.5;
      e.add(p);
      var hl = mesh(new T.SphereGeometry(0.022, 10, 8), new T.MeshBasicMaterial({ color: 16777215 }), false);
      hl.position.set(0.025, 0.03, 0.082);
      e.add(hl);
      var brow = mesh(new T.CapsuleGeometry(0.022, 0.13, 4, 8), hair, false);
      brow.rotation.z = Math.PI / 2 + 0.12 * s;
      brow.position.set(0, 0.19, 0.02);
      e.add(brow);
      eyes.push(e);
      pupils.push(p);
    });
    var smile = mesh(new T.TorusGeometry(0.15, 0.028, 8, 24, Math.PI * 0.9), mat(5907480, 0.5), false);
    smile.rotation.z = Math.PI + Math.PI * 0.05;
    smile.position.set(0, -0.14, 0.5);
    smile.rotation.x = -0.12;
    head.add(smile);
    [-1, 1].forEach(function(s) {
      var ch = mesh(new T.SphereGeometry(0.075, 12, 10), mat(o.cheek, 0.7), false);
      ch.scale.set(1, 0.7, 0.3);
      ch.position.set(0.34 * s, -0.12, 0.42);
      head.add(ch);
    });
    g.userData = { body, head, armL, armR, eyes, pupils, cape: cp, phase: o.phase, jump: 0, blink: 2 + Math.random() * 3 };
    g.traverse(function(n) {
      n.userData.hero = g;
    });
    return g;
  }
  var dash = hero({ skin: 9066038, cheek: 11692620, suit: 16758815, cape: 16777215, belt: 1720238, crestLo: mat(1720238, 0.4), crestHi: mat(16777215, 0.35), phase: 0 });
  var nova = hero({ skin: 10643519, cheek: 13139036, suit: 9063400, cape: 16758815, phase: 1.7, puffs: true });
  dash.position.set(-1, 0, 0.25);
  dash.rotation.y = 0.22;
  dash.scale.setScalar(1.02);
  nova.position.set(1.05, 0, 0.1);
  nova.rotation.y = -0.24;
  nova.scale.setScalar(0.97);
  world.add(dash);
  world.add(nova);
  var heroes = [dash, nova];
  function rounded(w, h, d, r) {
    var s = new T.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    var g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 5, curveSegments: 10 });
    g.center();
    return g;
  }
  function starGeo(R, r, d) {
    var s = new T.Shape();
    for (var i = 0; i < 10; i++) {
      var a = i / 10 * Math.PI * 2 + Math.PI / 2, q = i % 2 ? r : R;
      if (i === 0) s.moveTo(Math.cos(a) * q, Math.sin(a) * q);
      else s.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    }
    s.closePath();
    var g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.07, bevelSegments: 4 });
    g.center();
    return g;
  }
  function triGeo(a, d) {
    var s = new T.Shape(), h = a * 0.866;
    s.moveTo(0, h * 0.62);
    s.lineTo(a / 2, -h * 0.38);
    s.lineTo(-a / 2, -h * 0.38);
    s.closePath();
    var g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.07, bevelSegments: 5 });
    g.center();
    return g;
  }
  var floats = [];
  function floaty(m, x, y, z, spin, amp, ph) {
    amp *= 0.6;
    m.scale.multiplyScalar(0.85);
    m.position.set(x, y, z);
    m.userData.f = { x, y, z, spin, amp, ph, r: null };
    world.add(m);
    floats.push(m);
    return m;
  }
  function tile(shape, col) {
    var g = new T.Group();
    var face = mesh(rounded(1.02, 1.02, 0.16, 0.2), mat(16777215, 0.32));
    g.add(face);
    var ink = mat(col, 0.35), s;
    if (shape === "disc") s = mesh(new T.CylinderGeometry(0.27, 0.27, 0.07, 36), ink, false), s.rotation.x = Math.PI / 2;
    else if (shape === "square") s = mesh(rounded(0.48, 0.48, 0.03, 0.07), ink, false);
    else s = mesh(triGeo(0.58, 0.03), ink, false);
    s.position.z = 0.15;
    g.add(s);
    return g;
  }
  floaty(tile("disc", 2777842), -2.2, 2.95, -1, [0.25, 0.4, 0.1], 0.2, 0).rotation.set(0.2, 0.5, -0.15);
  floaty(tile("square", 2777842), 2.2, 3.05, -1.2, [0.2, -0.35, 0.12], 0.22, 1.3).rotation.set(-0.15, -0.5, 0.18);
  floaty(tile("tri", 2777842), 2.35, 1.25, 0.35, [-0.18, 0.3, 0.1], 0.16, 2.2).rotation.set(0.1, -0.35, 0.1);
  var goldTile = tile("tri", 5913088);
  goldTile.children[0].material = mat(16234291, 0.3, { metalness: 0.15 });
  floaty(goldTile, 0.05, 3.4, -0.7, [0.1, 0.5, 0.06], 0.2, 0.7).rotation.set(0.15, 0.25, 0.05);
  floaty(mesh(starGeo(0.42, 0.19, 0.14), mat(16762173, 0.28, { metalness: 0.3 })), -2.35, 1.1, 0.5, [0.3, 0.7, 0.2], 0.18, 3.1);
  floaty(mesh(starGeo(0.26, 0.12, 0.1), mat(16762173, 0.28, { metalness: 0.3 })), 1.2, 3.6, -1.5, [0.4, 0.6, 0.2], 0.14, 1.9);
  var ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  function onMove(e) {
    var r = canvas.getBoundingClientRect();
    ptr.tx = Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width * 2 - 1));
    ptr.ty = Math.max(-1, Math.min(1, (e.clientY - r.top) / r.height * 2 - 1));
  }
  window.addEventListener("pointermove", onMove, { passive: true });
  var ray = new T.Raycaster(), v2 = new T.Vector2();
  canvas.addEventListener(window.PointerEvent ? "pointerdown" : "click", function(e) {
    var r = canvas.getBoundingClientRect();
    v2.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height * 2 - 1));
    ray.setFromCamera(v2, camera);
    var hit = ray.intersectObjects(heroes, true)[0];
    if (hit && hit.object.userData.hero) cheer(hit.object.userData.hero);
  });
  function cheer(h) {
    if (h.userData.jump <= 0) h.userData.jump = 1;
  }
  function cheerAll() {
    cheer(dash);
    setTimeout(function() {
      cheer(nova);
    }, 140);
  }
  function resize() {
    var w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    var tn = Math.tan(T.MathUtils.degToRad(camera.fov / 2)), yLo = -1.3, yHi = 4.05, halfW = 3.1;
    var d = Math.max(halfW / (tn * camera.aspect), ((yHi - yLo) / 2 + 0.12) / tn), cy = (yHi + yLo) / 2;
    camera.position.set(0, cy + d * 0.07, d);
    camera.lookAt(0, cy, 0);
    camera.updateProjectionMatrix();
    if (RM && ready) renderer.render(scene, camera);
  }
  var ready = false;
  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener("resize", resize);
  resize();
  var clock = new T.Clock(), running = true, visible = true, t = 0;
  function frame() {
    if (!running) return;
    requestAnimationFrame(frame);
    if (!visible) return;
    var dt = Math.min(clock.getDelta(), 0.05);
    t += dt;
    ptr.x += (ptr.tx - ptr.x) * 0.06;
    ptr.y += (ptr.ty - ptr.y) * 0.06;
    world.rotation.y = ptr.x * 0.16;
    world.rotation.x = ptr.y * 0.05;
    heroes.forEach(function(h) {
      var u = h.userData, ph = u.phase;
      var bob = Math.sin(t * 2 + ph) * 0.035;
      var j = 0;
      if (u.jump > 0) {
        u.jump -= dt * 1.55;
        var k = 1 - Math.max(u.jump, 0);
        j = Math.sin(k * Math.PI) * 0.85;
      }
      h.position.y = j;
      u.body.position.y = 0.98 + bob;
      u.body.rotation.z = Math.sin(t * 1.3 + ph) * 0.03;
      var lx = T.MathUtils.clamp(ptr.x * 1.1 - h.position.x * 0.12, -1, 1);
      u.head.rotation.y += (lx * 0.5 - u.head.rotation.y) * 0.1;
      u.head.rotation.x += (ptr.y * 0.28 - u.head.rotation.x) * 0.1;
      u.head.rotation.z = Math.sin(t * 1.1 + ph) * 0.05;
      u.pupils.forEach(function(p) {
        p.position.x = lx * 0.022;
        p.position.y = -ptr.y * 0.018;
      });
      u.blink -= dt;
      var sy = 1;
      if (u.blink < 0) {
        sy = Math.max(0.08, Math.abs(Math.cos(u.blink / -0.16 * Math.PI)));
        if (u.blink < -0.16) u.blink = 2.4 + Math.random() * 3;
      }
      u.eyes.forEach(function(e) {
        e.scale.y = sy;
      });
      var up = j > 0 ? Math.min(1, j * 2.2) : 0;
      var wave = Math.sin(t * 5 + ph) * 0.22;
      if (h === dash) {
        u.armR.rotation.z = 2.55 + wave * (1 - up);
        u.armL.rotation.z = -0.28 - up * 2.3 + Math.sin(t * 2 + ph) * 0.05;
      } else {
        u.armL.rotation.z = -2.5 - wave * (1 - up);
        u.armR.rotation.z = 0.28 + up * 2.3 + Math.sin(t * 2 + ph) * 0.05;
      }
      var pos = u.cape.geometry.attributes.position, base = u.cape.userData.base;
      for (var i = 0; i < pos.count; i++) {
        var x = base[i * 3], y = base[i * 3 + 1], d = -y / 1.35;
        pos.setZ(i, -d * d * 0.5 + Math.sin(t * 3.2 + ph + y * 3.2 + x * 1.6) * 0.09 * d - j * 0.25 * d);
      }
      pos.needsUpdate = true;
      u.cape.geometry.computeVertexNormals();
    });
    floats.forEach(function(m) {
      var f = m.userData.f;
      m.position.y = f.y + Math.sin(t * 1.1 + f.ph) * f.amp;
      m.position.x = f.x + Math.cos(t * 0.7 + f.ph) * f.amp * 0.4;
      if (!f.r) f.r = [m.rotation.x, m.rotation.y, m.rotation.z];
      m.rotation.x = f.r[0] + Math.sin(t * 0.9 + f.ph) * f.spin[0];
      m.rotation.y = f.r[1] + Math.sin(t * 0.7 + f.ph * 1.3) * f.spin[1];
      m.rotation.z = f.r[2] + Math.sin(t * 0.8 + f.ph * 0.7) * f.spin[2];
    });
    renderer.render(scene, camera);
  }
  ready = true;
  if (RM) {
    t = 1.2;
    frame();
    running = false;
  } else frame();
  if (window.IntersectionObserver) new IntersectionObserver(function(en) {
    visible = en[0].isIntersecting;
    if (visible) clock.getDelta();
  }).observe(canvas);
  document.addEventListener("visibilitychange", function() {
    visible = !document.hidden;
    if (visible) clock.getDelta();
  });
  return { cheer: cheerAll };
};

;window.GLRace = function(canvas, hero) {
  "use strict";
  var T = window.THREE;
  if (!T) return null;
  var RM = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  var renderer;
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  } catch (e) {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  var scene = new T.Scene();
  scene.fog = new T.Fog(11126015, 38, 120);
  var camera = new T.PerspectiveCamera(55, 1, 0.1, 200);
  scene.add(new T.HemisphereLight(15397375, 7311328, 1.25));
  var sun = new T.DirectionalLight(16773590, 2.1);
  sun.position.set(-6, 12, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  var sc = sun.shadow.camera;
  sc.left = -10;
  sc.right = 10;
  sc.top = 12;
  sc.bottom = -30;
  sc.near = 1;
  sc.far = 60;
  sun.shadow.bias = -5e-4;
  scene.add(sun);
  function mat(c, r, x) {
    var m = new T.MeshStandardMaterial({ color: c, roughness: r == null ? 0.5 : r });
    if (x) for (var k in x) m[k] = x[k];
    return m;
  }
  function mesh(g, m, sh) {
    var x = new T.Mesh(g, m);
    x.castShadow = sh !== false;
    x.receiveShadow = true;
    return x;
  }
  var LANE = 2.4, ROADW = LANE * 5 + 0.6, SPAN = 150;
  var ground = mesh(new T.PlaneGeometry(400, 400), mat(14477567, 0.9), false);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  scene.add(ground);
  var road = mesh(new T.PlaneGeometry(ROADW, 400), mat(2503002, 0.85), false);
  road.rotation.x = -Math.PI / 2;
  scene.add(road);
  var scroll = [];
  function strip(o, z) {
    o.position.z = z;
    o.userData.wrap = SPAN;
    scene.add(o);
    scroll.push(o);
    return o;
  }
  var dashG = new T.BoxGeometry(0.22, 0.03, 2.4), dashM = mat(16777215, 0.6), kG = new T.BoxGeometry(0.55, 0.16, 3), kA = mat(16762173, 0.5), kB = mat(16777215, 0.5);
  for (var i = 0; i < SPAN / 6; i++) {
    [-1.5, -0.5, 0.5, 1.5].forEach(function(s) {
      var d = mesh(dashG, dashM, false);
      d.position.set(s * LANE, 0.02, 0);
      strip(d, -i * 6 + 8);
    });
  }
  for (i = 0; i < SPAN / 3; i++) {
    [-1, 1].forEach(function(s) {
      var k = mesh(kG, i % 2 ? kA : kB, false);
      k.position.set(s * (ROADW / 2 + 0.28), 0.06, 0);
      strip(k, -i * 3 + 8);
    });
  }
  var blue = mat(2777842, 0.45), white = mat(16777215, 0.4), gold = mat(15771931, 0.32, { metalness: 0.25 }), violet = mat(9063400, 0.45), navy = mat(1450570, 0.5);
  function starGeo() {
    var s = new T.Shape(), p2 = 5;
    for (var a = 0; a < p2 * 2; a++) {
      var r = a % 2 ? 0.32 : 0.75, an = a / (p2 * 2) * Math.PI * 2 - Math.PI / 2;
      if (a) s.lineTo(Math.cos(an) * r, -Math.sin(an) * r);
      else s.moveTo(Math.cos(an) * r, -Math.sin(an) * r);
    }
    return new T.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 });
  }
  var SG = starGeo();
  function prop(kind) {
    var g = new T.Group(), m;
    if (kind === 0) {
      m = mesh(new T.CylinderGeometry(1.2, 1.2, 2.4, 28), white);
      m.position.y = 1.2;
      g.add(m);
      var c = mesh(new T.ConeGeometry(1.35, 1.8, 28), blue);
      c.position.y = 3.3;
      g.add(c);
    } else if (kind === 1) {
      m = mesh(new T.BoxGeometry(2.2, 2.2, 2.2), blue);
      m.position.y = 1.1;
      m.rotation.y = 0.4;
      g.add(m);
      var b2 = mesh(new T.BoxGeometry(1.5, 1.5, 1.5), gold);
      b2.position.y = 2.95;
      b2.rotation.y = 0.9;
      g.add(b2);
    } else if (kind === 2) {
      m = mesh(new T.CylinderGeometry(0.09, 0.09, 3.2, 10), white);
      m.position.y = 1.6;
      g.add(m);
      var s = mesh(SG, gold);
      s.position.set(0, 3.7, -0.11);
      g.add(s);
      g.userData.spin = s;
    } else {
      m = mesh(new T.SphereGeometry(1.5, 28, 20), violet);
      m.position.y = 1.1;
      m.scale.y = 0.8;
      g.add(m);
      var t2 = mesh(new T.SphereGeometry(0.9, 24, 16), white);
      t2.position.set(1.1, 0.6, 0.6);
      g.add(t2);
    }
    return g;
  }
  for (i = 0; i < 16; i++) {
    var p = prop(i % 4), side = i % 2 ? 1 : -1;
    p.position.x = side * (ROADW / 2 + 3.2 + i * 37 % 5);
    strip(p, -i * (SPAN / 16) + 6);
  }
  var hillM = mat(8364789, 0.95);
  [[-46, -95, 26], [40, -105, 32], [-12, -118, 22], [70, -90, 18], [-80, -100, 24]].forEach(function(h2) {
    var m = mesh(new T.SphereGeometry(h2[2], 32, 20), hillM, false);
    m.scale.y = 0.42;
    m.position.set(h2[0], -2, h2[1]);
    m.material.fog = true;
    scene.add(m);
  });
  var arch = new T.Group();
  arch.visible = false;
  scene.add(arch);
  (function() {
    var postG = new T.CylinderGeometry(0.35, 0.35, 6.5, 18);
    [-1, 1].forEach(function(s) {
      var po = mesh(postG, white);
      po.position.set(s * (ROADW / 2 + 0.9), 3.25, 0);
      arch.add(po);
    });
    var cv = document.createElement("canvas");
    cv.width = 512;
    cv.height = 64;
    var cx = cv.getContext("2d");
    for (var y = 0; y < 2; y++) for (var x = 0; x < 16; x++) {
      cx.fillStyle = (x + y) % 2 ? "#14224A" : "#ffffff";
      cx.fillRect(x * 32, y * 32, 32, 32);
    }
    var tx = new T.CanvasTexture(cv);
    tx.colorSpace = T.SRGBColorSpace;
    var ban = mesh(new T.BoxGeometry(ROADW + 2.6, 1.5, 0.3), new T.MeshStandardMaterial({ map: tx, roughness: 0.6 }));
    ban.position.y = 6.1;
    arch.add(ban);
    var ln = mesh(new T.PlaneGeometry(ROADW, 1.6), new T.MeshStandardMaterial({ map: tx, roughness: 0.8 }), false);
    ln.rotation.x = -Math.PI / 2;
    ln.position.y = 0.03;
    arch.add(ln);
  })();
  function car(o) {
    var g = new T.Group(), body = mat(o.body, 0.35, { envMapIntensity: 0.6 });
    var hull = mesh(new T.CapsuleGeometry(0.62, 1.5, 8, 20), body);
    hull.rotation.x = Math.PI / 2;
    hull.scale.set(1.25, 1, 0.62);
    hull.position.y = 0.62;
    g.add(hull);
    var nose = mesh(new T.SphereGeometry(0.5, 20, 14), mat(o.trim, 0.4));
    nose.scale.set(1.3, 0.5, 1);
    nose.position.set(0, 0.6, -1.25);
    g.add(nose);
    var cock = mesh(new T.CylinderGeometry(0.5, 0.56, 0.2, 24), navy);
    cock.position.set(0, 0.98, 0.12);
    g.add(cock);
    [[-1, -0.85], [1, -0.85], [-1, 0.8], [1, 0.8]].forEach(function(w) {
      var wh = mesh(new T.CylinderGeometry(0.42, 0.42, 0.34, 22), navy);
      wh.rotation.z = Math.PI / 2;
      wh.position.set(w[0] * 0.86, 0.42, w[1]);
      g.add(wh);
      var hub = mesh(new T.CylinderGeometry(0.18, 0.18, 0.36, 14), white, false);
      hub.rotation.z = Math.PI / 2;
      hub.position.copy(wh.position);
      g.add(hub);
      (g.userData.wheels = g.userData.wheels || []).push(wh);
    });
    var wing = mesh(new T.BoxGeometry(1.9, 0.1, 0.42), mat(o.trim, 0.4));
    wing.position.set(0, 1.18, 1.2);
    g.add(wing);
    [-0.7, 0.7].forEach(function(x) {
      var st = mesh(new T.BoxGeometry(0.1, 0.5, 0.3), navy);
      st.position.set(x, 0.95, 1.2);
      g.add(st);
    });
    var head = mesh(new T.SphereGeometry(0.44, 28, 20), mat(o.skin, 0.62));
    head.position.set(0, 1.5, 0.12);
    g.add(head);
    if (o.helmet) {
      var hm = mesh(new T.SphereGeometry(0.48, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.62), mat(o.helmet, 0.35));
      hm.position.copy(head.position);
      g.add(hm);
    } else {
      var hair = mesh(new T.SphereGeometry(0.47, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.47), mat(1774096, 0.85));
      hair.position.copy(head.position);
      hair.rotation.x = -0.12;
      [-1, 1].forEach(function(s) {
        var ear = mesh(new T.SphereGeometry(0.1, 12, 10), mat(o.skin, 0.62));
        ear.position.set(s * 0.44, 1.46, 0.12);
        g.add(ear);
      });
      g.add(hair);
      if (o.puffs) [-1, 1].forEach(function(s) {
        var pf = mesh(new T.SphereGeometry(0.24, 18, 14), mat(1774096, 0.85));
        pf.position.set(s * 0.42, 1.86, 0.2);
        g.add(pf);
      });
    }
    if (o.cape != null) {
      var cg = new T.PlaneGeometry(0.9, 1.1, 6, 8), cp = mesh(cg, new T.MeshStandardMaterial({ color: o.cape, roughness: 0.6, side: T.DoubleSide }));
      cp.position.set(0, 1.15, 0.55);
      cp.rotation.x = -1.15;
      g.add(cp);
      g.userData.cape = cp;
      cp.userData.base = cg.attributes.position.array.slice();
    }
    var fl = mesh(new T.ConeGeometry(0.3, 1.5, 16), new T.MeshBasicMaterial({ color: 16762173 }), false);
    fl.rotation.x = -Math.PI / 2;
    fl.position.set(0, 0.6, 2.25);
    fl.visible = false;
    g.add(fl);
    g.userData.flame = fl;
    scene.add(g);
    return g;
  }
  var h = hero || { skin: 9066038, suit: 16758815, cape: 16777215 };
  var cars = [
    car({ body: h.suit, trim: 16777215, skin: h.skin, cape: h.cape, puffs: h.puffs }),
    car({ body: 15026253, trim: 16777215, skin: 10643519, helmet: 16777215 }),
    car({ body: 2274675, trim: 16777215, skin: 9066038, helmet: 16762173 })
  ];
  cars.push(car({ body: 9063400, trim: 16762173, skin: 7029032, helmet: 1319498 }));
  var laneX = [0, -LANE, LANE, 2 * LANE];
  cars.forEach(function(c, k) {
    c.position.x = laneX[k];
  });
  var S = { d: [0, 0, 0, 0], vis: [1, 1, 1, 0], boost: 0, speed: 0, finish: null, run: false, slow: 1 }, onFrame = null;
  var UNIT = 0.42, t = 0, paused = true, clock = new T.Clock(), fov = 55;
  function resize() {
    var w = canvas.clientWidth, hh = canvas.clientHeight;
    if (!w || !hh) return;
    renderer.setSize(w, hh, false);
    camera.aspect = w / hh;
    camera.updateProjectionMatrix();
    draw();
  }
  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
  function place() {
    var wide = camera.aspect > 1.2;
    cars.forEach(function(c, k) {
      c.visible = !!S.vis[k];
      c.position.z = -(S.d[k] - S.d[0]) * UNIT;
      c.position.y = k === 0 && !RM ? Math.sin(t * 22) * 0.012 * (1 + S.boost * 2) : 0;
      c.userData.flame.visible = k === 0 && S.boost > 0.08 && !RM;
      if (k === 0) c.userData.flame.scale.set(1, 0.6 + S.boost * 0.9 + Math.sin(t * 40) * 0.12, 1);
      c.userData.wheels.forEach(function(w) {
        w.rotation.x -= S.speed * 0.02;
      });
      var cp = c.userData.cape;
      if (cp) {
        var pos = cp.geometry.attributes.position, base = cp.userData.base;
        for (var i2 = 0; i2 < pos.count; i2++) {
          var y = base[i2 * 3 + 1], dd = (0.55 - y) / 1.1;
          pos.setZ(i2, Math.sin(t * (9 + S.boost * 8) + y * 5 + base[i2 * 3] * 2) * 0.07 * dd * (RM ? 0 : 1));
        }
        pos.needsUpdate = true;
      }
    });
    if (S.finish != null) {
      arch.visible = true;
      arch.position.z = -(S.finish - S.d[0]) * UNIT;
    } else arch.visible = false;
    var tf = RM ? 52 : 55 + S.boost * 11;
    fov += (tf - fov) * 0.12;
    camera.fov = fov;
    if (RM) {
      camera.position.set(0, 8.5, 11.5);
      camera.lookAt(0, wide ? -1.6 : 0.4, -9);
    } else {
      camera.position.set(Math.sin(t * 0.6) * 0.25, (wide ? 3.5 : 3.6) + S.boost * 0.25, (wide ? 7.6 : 8.2) + S.boost * 0.9);
      camera.lookAt(0, wide ? -1.3 : 1.1, -9);
    }
    camera.updateProjectionMatrix();
  }
  function draw() {
    place();
    renderer.render(scene, camera);
  }
  function loop() {
    requestAnimationFrame(loop);
    if (paused || document.hidden) {
      clock.getDelta();
      return;
    }
    var dt = Math.min(clock.getDelta(), 0.05) * S.slow;
    t += dt;
    if (onFrame) onFrame(dt);
    var mv = RM ? 0 : S.speed * dt * UNIT;
    scroll.forEach(function(o) {
      o.position.z += mv;
      if (o.position.z > 10) o.position.z -= o.userData.wrap;
      if (o.userData.spin) o.userData.spin.rotation.y += dt * 1.5;
    });
    draw();
  }
  resize();
  loop();
  return {
    state: S,
    pause: function(p2) {
      paused = p2;
      if (!p2) {
        clock.getDelta();
        resize();
      }
    },
    set onFrame(f) {
      onFrame = f;
    },
    resize,
    draw,
    setTheme: function(i2) {
      var th = [
        { fog: 11126015, ground: 14477567, road: 2503002, kA: 16762173, kB: 16777215, hill: 8364789, p1: 2777842, p2: 9063400 },
        { fog: 16769955, ground: 16243859, road: 4864546, kA: 2777842, kB: 16777215, hill: 15316048, p1: 15042106, p2: 2777842 },
        { fog: 12906201, ground: 12577483, road: 2048048, kA: 16762173, kB: 16777215, hill: 4045696, p1: 2074993, p2: 16762173 },
        { fog: 7030988, ground: 4926374, road: 1773888, kA: 16762173, kB: 16777215, hill: 5975472, p1: 9063400, p2: 2777842 }
      ][i2 % 4];
      scene.fog.color.setHex(th.fog);
      ground.material.color.setHex(th.ground);
      road.material.color.setHex(th.road);
      kA.color.setHex(th.kA);
      kB.color.setHex(th.kB);
      hillM.color.setHex(th.hill);
      blue.color.setHex(th.p1);
      violet.color.setHex(th.p2);
    },
    setHero: function(o) {
      var c = cars[0];
      scene.remove(c);
      cars[0] = car({ body: o.suit, trim: 16777215, skin: o.skin, cape: o.cape, puffs: o.puffs });
      cars[0].position.x = 0;
    }
  };
};

;(function() {
  "use strict";
  var $ = function(i) {
    return document.getElementById(i);
  }, phone = $("phone");
  var RM = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  var FORCE = document.documentElement.getAttribute("data-force") || "";
  function device() {
    var u = navigator.userAgent, t = navigator.maxTouchPoints || 0;
    if (/iPhone|iPod/.test(u) || /Android/.test(u) && /Mobile/.test(u)) return "phone";
    if (/iPad/.test(u) || /Macintosh/.test(u) && t > 1 || /Android|Silk|Tablet/.test(u)) return "tablet";
    return "desktop";
  }
  var KIND = FORCE || device();
  function fit() {
    var w = innerWidth, h = innerHeight, r = w / h, f = KIND, W2, H, up = false;
    if (FORCE) {
      W2 = { phone: 390, tablet: 1180, desktop: 1280 }[f];
      H = { phone: 844, tablet: 820, desktop: 800 }[f];
    } else if (f === "phone" || w < 560) {
      f = "phone";
      H = 844;
      W2 = w > h ? 390 : Math.round(Math.max(390, Math.min(620, 844 * r)));
      up = W2 > 400;
    } else if (r < 1.12) {
      up = true;
      H = 844;
      W2 = Math.round(Math.max(480, Math.min(720, 844 * r)));
    } else if (f === "tablet") {
      H = 820;
      W2 = Math.round(Math.max(1093, Math.min(1420, 820 * r)));
    } else {
      H = 800;
      W2 = Math.round(Math.max(1200, Math.min(1560, 800 * r)));
    }
    var framed = !!FORCE && f !== "desktop" && w > W2 * 0.75 + 60 && w >= 600, pad = framed ? 40 : 0, s = Math.min(w / W2, (h - pad) / H, FORCE && f === "phone" ? 1.5 : f === "phone" ? 1.5 : 3);
    phone.dataset.form = f === "phone" || up ? "phone" : "wide";
    phone.dataset.device = up ? "upright" : f;
    phone.classList.toggle("framed", framed);
    phone.style.setProperty("--W", W2 + "px");
    phone.style.setProperty("--H", H + "px");
    phone.style.transform = "scale(" + s + ")";
    var typing = /INPUT/.test((document.activeElement || {}).tagName || "");
    $("turn").hidden = !(KIND === "phone" && !FORCE && w > h && !typing);
    if (window.__stageResize) window.__stageResize();
    if (window.__placeQ) window.__placeQ();
  }
  function refit() {
    fit();
    [120, 350, 800].forEach(function(ms) {
      setTimeout(fit, ms);
    });
  }
  addEventListener("resize", refit);
  addEventListener("orientationchange", refit);
  addEventListener("pageshow", refit);
  if (window.visualViewport && visualViewport.addEventListener) visualViewport.addEventListener("resize", refit);
  document.addEventListener("focusout", function() {
    setTimeout(function() {
      if (!/INPUT|SELECT/.test((document.activeElement || {}).tagName || "")) {
        scrollTo(0, 0);
        fit();
      }
    }, 80);
  });
  fit();
  function rnd(a, b) {
    return a + Math.floor(Math.random() * (b - a + 1));
  }
  function pick(a) {
    return a[Math.floor(Math.random() * a.length)];
  }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }
  var RANKS = [["Rookie", 0], ["Sidekick", 150], ["Hero", 400], ["Super Hero", 800], ["Mega Hero", 1400], ["Legend", 2200]];
  var CLASSES = { K: "Rocket Cadets", 1: "Blue Bolts", 2: "Storm Rangers", 3: "Night Panthers", 4: "Quantum Knights", 5: "Galaxy Commanders" };
  var GRADE = { K: "Kindergarten", 1: "First grade", 2: "Second grade", 3: "Third grade", 4: "Fourth grade", 5: "Fifth grade" };
  var HEROES = [["Webz", 0], ["Dash", 0], ["Nova", 60], ["Tank", 100], ["Blaze", 150], ["Shadow", 250]];
  var PRAISE = ["You got it.", "That took real thinking.", "You worked that one out.", "Nice checking.", "You stuck with it.", "That was careful work."];
  var ENCOURAGE = ["Not this one. Look for the check mark.", "Almost. Here is the right one.", "Good try. Let’s look at the answer together.", "Tricky one. The one with the check mark is right."];
  var BURST = ["POW!", "ZAP!", "WOW!", "BAM!", "YES!", "BOOM!"];
  var PLANS = {
    free: { name: "League Free", price: "$0", blurb: "Ten focused minutes of full training every day. All six grades, streaks, the daily chest and the Grand Prix." },
    pro: { name: "League Pro", price: "$8.99 a month", alt: "or $79 a year", blurb: "Unlimited daily training, or a daily limit you set. Mock test day, deeper progress reports, up to four students on a device and a group progress report." },
    advanced: { name: "League Advanced", price: "$12.99 a month", alt: "or $109 a year", blurb: "Everything in Pro, plus printable practice packs, weekly coaching plans, a separate weekend limit, up to six students, and early access to Code Cove, our newest world." },
    enterprise: { name: "League Enterprise", price: "$3.50 per student a year", alt: "$299 minimum", blurb: "Schools, districts, cities and counties. Licensed by organization email domain: every student with that address is in." }
  };
  var PAT = '<svg viewBox="0 0 34 34"><circle cx="9" cy="9" r="6" fill="#fff"/><rect x="19" y="3" width="12" height="12" rx="2.5" fill="#fff"/><path d="M9 20 L15.5 31 H2.5 Z" fill="#fff"/><circle cx="25" cy="25" r="6" fill="#FFC53D"/></svg>';
  var BOOK = '<svg viewBox="0 0 34 34"><path d="M17 8 C13 5 7 5 3 6.5 V27 C7 25.5 13 25.5 17 28.5 C21 25.5 27 25.5 31 27 V6.5 C27 5 21 5 17 8 Z" fill="#fff"/><path d="M17 8 V28" stroke="#8A4BE8" stroke-width="2"/></svg>';
  var WORLDS = [
    { id: "num", name: "Number City", k: "m", art: "123" },
    { id: "ops", name: "Add and Subtract", k: "m", art: "+ −" },
    { id: "pat", name: "Pattern Planet", k: "m", art: PAT },
    { id: "shp", name: "Shape Station", k: "m", art: '<svg viewBox="0 0 34 34"><path d="M17 4 L31 29 H3 Z" fill="#fff"/></svg>' },
    { id: "mea", name: "Measure Marsh", k: "m", art: "cm" },
    { id: "snd", name: "Sound Cave", k: "r", art: "at" },
    { id: "phn", name: "Phonics Forest", k: "r", art: "sh" },
    { id: "sgt", name: "Sight Word Speedway", k: "r", art: "the" },
    { id: "voc", name: "Vocab Valley", k: "r", art: "A-Z" },
    { id: "sto", name: "Story Stadium", k: "r", art: BOOK },
    { id: "cod", name: "Code Cove", k: "m", art: "🔐" },
    { id: "mix", name: "Super Mix", k: "m", art: "1+2" }
  ];
  var SEASON = { id: "cod", name: "Season 1", open: "2027-06-01", goal: 50 };
  function seasonOpen() {
    var d = /* @__PURE__ */ new Date();
    return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2) >= SEASON.open;
  }
  function vis(w) {
    return w.id !== SEASON.id || S.plan === "advanced" || seasonOpen();
  }
  function seasonDate() {
    return (/* @__PURE__ */ new Date(SEASON.open + "T12:00:00")).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  }
  function W(id) {
    return WORLDS.filter(function(w) {
      return w.id === id;
    })[0];
  }
  var S = {
    season: 0,
    name: "",
    grade: 1,
    coins: 0,
    xp: 0,
    streak: 0,
    owned: [1, 1, 0, 0, 0, 0],
    hero: 1,
    cards: {},
    medals: {},
    crowns: {},
    hist: {},
    muted: false,
    day: "",
    lastPlay: "",
    missions: [{ w: "pat", done: false, stars: 0 }, { w: "sto", done: false, stars: 0 }, { w: "mix", done: false, stars: 0 }],
    chest: false,
    raced: false,
    limitWk: 0,
    ws: { cod: 0, num: 0, ops: 0, pat: 0, shp: 0, mea: 0, snd: 0, phn: 0, sgt: 0, voc: 0, sto: 0, mix: 0 },
    rounds: 0,
    answered: 0,
    correct: 0,
    secs: 0,
    plan: "free",
    limit: 0,
    rested: false
  };
  function rankOf(xp) {
    var r = 0;
    RANKS.forEach(function(x, i) {
      if (xp >= x[1]) r = i;
    });
    return r;
  }
  function limitMin() {
    if (S.plan === "free") return 10;
    var d = (/* @__PURE__ */ new Date()).getDay();
    return S.plan === "advanced" && (d === 0 || d === 6) ? S.limitWk : S.limit;
  }
  function gridPips() {
    return Math.min(3, 1 + S.missions.filter(function(m) {
      return m.stars >= 2;
    }).length);
  }
  function LV() {
    return S.grade === "K" ? 0 : Math.min(3, +S.grade);
  }
  function timeUp() {
    var m = limitMin();
    return m > 0 && S.secs >= m * 60;
  }
  var busts = [], stage = window.GLStage ? GLStage($("stage")) : null;
  if (stage) {
    stage.setWeek([1, 1, 0, 1, 0, 0, 0], 3);
    busts = stage.busts(224);
    stage.setOwned(S.owned);
    window.__stageResize = function() {
      setTimeout(stage.resize, 30);
    };
    stage.onChoose = function(k, name) {
      S.hero = k;
      tag(name);
      speak(name);
      paint();
    };
  }
  var VOICE = null;
  function pickVoice() {
    try {
      let score = function(v) {
        var n = v.name, x = 0;
        if (/en[-_]US/i.test(v.lang)) x += 3;
        if (/premium|enhanced|natural|neural|siri/i.test(n)) x += 6;
        if (/\b(Samantha|Ava|Allison|Zoe|Nicky|Jenny|Aria|Ana|Zira|Emma|Michelle|Joelle|Noelle|Susan|Victoria|Karen|Moira|Tessa|Serena|Kate|Martha|Fiona|Hazel|Catherine|Linda|Heera|Sonia|Libby|Google US English)\b|(^|[^a-z])female/i.test(n)) x += 4;
        if (/\b(David|Mark|Guy|Daniel|Alex|Tom|Aaron|Arthur|George|James|Ryan|Evan|Nathan|Lee|Rishi|Gordon|Oliver|Christopher|Eric|Roger|Steffan|Andrew|Brian|Ravi|Richard)\b|(^|[^a-z])male/i.test(n)) x -= 9;
        if (/compact|eloquence|Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Fred|Junior|Ralph|Kathy|Good News/i.test(n)) x -= 12;
        return x;
      };
      var vs = speechSynthesis.getVoices().filter(function(v) {
        return /^en/i.test(v.lang);
      });
      if (!vs.length) return;
      var own = vs.filter(function(v) {
        return v.localService !== false;
      });
      if (own.length) vs = own;
      VOICE = vs.sort(function(a, b) {
        return score(b) - score(a);
      })[0];
    } catch (e) {
    }
  }
  try {
    if ("speechSynthesis" in window) {
      pickVoice();
      speechSynthesis.onvoiceschanged = pickVoice;
    }
  } catch (e) {
  }
  function sayable(t) {
    return String(t).replace(/grown-ups/gi, "grownups").replace(/\bDr\./g, "Doctor").replace(/\bWebz\b/g, "Webs").replace(/\bXP\b/g, "points").replace(/\bK-5\b/g, "kindergarten to fifth grade").replace(/\s=\s\?/g, " equals what").replace(/\s\+\s/g, " plus ").replace(/\s[\u2212-]\s(?=\d)/g, " take away ").replace(/\s\u00d7\s/g, " times ").replace(/\s=\s/g, " equals ").replace(/_{2,}/g, "blank").replace(/\b1\u00a2/g, "1 cent").replace(/(\d+)\u00a2/g, "$1 cents").replace(/\b1st\b/g, "first").replace(/\b2nd\b/g, "second").replace(/\b3rd\b/g, "third").replace(/\bNOT\b/g, "not").replace(/\s:\s/g, " is to ").replace(/\u2019/g, "'");
  }
  var TAPE = null;
  function unlockTape() {
    if (TAPE) return;
    try {
      TAPE = new Audio();
      TAPE.src = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=";
      var p = TAPE.play();
      if (p && p.catch) p.catch(function() {
      });
    } catch (e) {
    }
  }
  document.addEventListener("pointerup", unlockTape, true);
  document.addEventListener("click", unlockTape, true);
  var speakTok = 0, curAudio = null, HOST = window.webkit && window.webkit.messageHandlers || {}, NATIVE = HOST.glVoice || null;
  var BOX = HOST.glSave ? { getItem: function(k) {
    var m = window.__glSaved || {};
    return m[k] === void 0 ? null : m[k];
  }, setItem: function(k, v) {
    (window.__glSaved = window.__glSaved || {})[k] = v;
    HOST.glSave.postMessage({ cmd: "set", key: k, value: v });
  }, removeItem: function(k) {
    if (window.__glSaved) delete window.__glSaved[k];
    HOST.glSave.postMessage({ cmd: "remove", key: k });
  } } : window.localStorage;
  window.__glVoiceDone = function(id) {
    if (id === speakTok) musicDuck(false);
  };
  function clipKey(t) {
    return t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  }
  function fnv(t, seed) {
    var h = seed >>> 0;
    for (var i = 0; i < t.length; i++) {
      h ^= t.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return ("0000000" + h.toString(16)).slice(-8);
  }
  function clipFile(t) {
    var k = clipKey(t);
    return fnv(k, 2166136261) + fnv(k, 84696351);
  }
  function deviceSay(part, cb) {
    try {
      if (!("speechSynthesis" in window)) return cb();
      if (!VOICE) pickVoice();
      var u = new SpeechSynthesisUtterance(part), done = false, fin = function() {
        if (!done) {
          done = true;
          cb();
        }
      };
      if (VOICE) {
        u.voice = VOICE;
        u.lang = VOICE.lang;
      }
      u.rate = 0.94;
      u.pitch = 1.04;
      u.onend = fin;
      u.onerror = fin;
      speechSynthesis.speak(u);
      setTimeout(fin, 9e3);
    } catch (e) {
      cb();
    }
  }
  function speak(text) {
    if (!text) return;
    var tok = ++speakTok;
    musicDuck(true);
    try {
      if (curAudio) {
        curAudio.pause();
        curAudio = null;
      }
      if ("speechSynthesis" in window) speechSynthesis.cancel();
    } catch (e) {
    }
    if (NATIVE) {
      var said = (Array.isArray(text) ? text : [text]).filter(Boolean).map(sayable).join(" ");
      window.__spoken = window.__spoken || [];
      window.__spoken.push(["native", said]);
      NATIVE.postMessage({ cmd: "speak", id: tok, text: said });
      return;
    }
    var parts = [], i = 0, clips = window.__CLIPS;
    (Array.isArray(text) ? text : [text]).forEach(function(seg) {
      if (!seg) return;
      var ps = (sayable(seg).match(/[^.!?]+[.!?]*/g) || []).map(function(x) {
        return x.trim();
      }).filter(Boolean);
      var all = !!clips && ps.length > 0 && ps.every(function(p) {
        return clips[clipFile(p)];
      });
      ps.forEach(function(p) {
        parts.push([p, all]);
      });
    });
    window.__spoken = window.__spoken || [];
    function next() {
      if (tok !== speakTok) return;
      if (i >= parts.length) {
        musicDuck(false);
        return;
      }
      var pr0 = parts[i++], part = pr0[0], f = pr0[1] ? clipFile(part) : "";
      if (f && clips[f]) {
        window.__spoken.push(["clip", part]);
        var a = TAPE || new Audio(), done = false;
        a.src = typeof clips[f] === "string" ? clips[f] : "audio/" + f + ".mp3";
        var fall = function() {
          if (done) return;
          done = true;
          if (tok === speakTok) deviceSay(part, next);
        };
        curAudio = a;
        a.onended = function() {
          if (done) return;
          done = true;
          next();
        };
        a.onerror = fall;
        try {
          var pr = a.play();
          if (pr && pr.catch) pr.catch(fall);
        } catch (e) {
          fall();
        }
      } else {
        window.__spoken.push(["device", part]);
        deviceSay(part, next);
      }
    }
    next();
  }
  window.__sayable = sayable;
  var ac = null;
  function actx() {
    if (!ac) {
      try {
        ac = new (window.AudioContext || window.webkitAudioContext)();
      } catch (e) {
      }
    }
    if (ac && ac.state === "suspended") {
      try {
        ac.resume();
      } catch (e) {
      }
    }
    return ac;
  }
  function tone(freq, t0, dur, type, vol) {
    var c = actx();
    if (!c || S.muted) return;
    try {
      var o = c.createOscillator(), g = c.createGain();
      o.type = type || "sine";
      o.frequency.value = freq;
      g.gain.setValueAtTime(0, c.currentTime + t0);
      g.gain.linearRampToValueAtTime(vol || 0.18, c.currentTime + t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(1e-4, c.currentTime + t0 + dur);
      o.connect(g);
      g.connect(c.destination);
      o.start(c.currentTime + t0);
      o.stop(c.currentTime + t0 + dur + 0.05);
    } catch (e) {
    }
  }
  function seq(fs, gap, dur, type, vol) {
    fs.forEach(function(f, i) {
      tone(f, i * gap, dur, type, vol);
    });
  }
  var sfx = {
    tap: function() {
      tone(660, 0, 0.06, "sine", 0.08);
    },
    correct: function() {
      seq([523, 659, 784, 1047], 0.09, 0.16, "sine", 0.16);
    },
    wrong: function() {
      tone(196, 0, 0.25, "sine", 0.12);
    },
    star: function(i) {
      tone(784 + i * 130, 0, 0.2, "sine", 0.16);
    },
    fanfare: function() {
      seq([523, 659, 784, 659, 784, 1047], 0.11, 0.18, "triangle", 0.15);
    },
    chest: function() {
      seq([392, 523, 659, 784], 0.07, 0.12, "triangle", 0.14);
    },
    hit: function() {
      tone(220, 0, 0.1, "square", 0.1);
      tone(110, 0.02, 0.15, "sine", 0.12);
    },
    levelup: function() {
      seq([523, 659, 784, 1047, 1319], 0.08, 0.15, "sine", 0.15);
    },
    beep: function(f) {
      tone(f || 440, 0, 0.16, "square", 0.14);
    },
    dings: function() {
      seq([1047, 1319, 1568, 2093, 2637], 0.11, 0.34, "sine", 0.18);
    },
    megaFanfare: function() {
      seq([523, 659, 784, 1047, 784, 1047, 1319, 1568, 2093], 0.13, 0.22, "triangle", 0.17);
    },
    crowd: function() {
      var c = actx();
      if (!c || S.muted) return;
      [0, -4, 7].forEach(function(dt) {
        try {
          var o = c.createOscillator(), g = c.createGain();
          o.type = "sine";
          o.frequency.setValueAtTime(220 + dt * 6, c.currentTime);
          o.frequency.exponentialRampToValueAtTime(520 + dt * 8, c.currentTime + 0.85);
          g.gain.setValueAtTime(1e-4, c.currentTime);
          g.gain.exponentialRampToValueAtTime(0.12, c.currentTime + 0.3);
          g.gain.exponentialRampToValueAtTime(1e-4, c.currentTime + 1.2);
          o.connect(g);
          g.connect(c.destination);
          o.start();
          o.stop(c.currentTime + 1.3);
        } catch (e) {
        }
      });
    }
  };
  function chime() {
    sfx.correct();
  }
  var music = { playing: false, timer: null, gain: null, step: 0 }, ducked = false;
  function mNote(dest, f, t, dur, type, vol) {
    var c = ac;
    try {
      var o = c.createOscillator(), g = c.createGain();
      o.type = type;
      o.frequency.value = f;
      g.gain.setValueAtTime(1e-4, t);
      g.gain.exponentialRampToValueAtTime(Math.max(vol, 1e-3), t + 0.02);
      g.gain.exponentialRampToValueAtTime(1e-4, t + dur);
      o.connect(g);
      g.connect(dest);
      o.start(t);
      o.stop(t + dur + 0.05);
    } catch (e) {
    }
  }
  function mHat(dest, t, vol) {
    var c = ac;
    try {
      var len = Math.floor(c.sampleRate * 0.05), b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = c.createBufferSource();
      src.buffer = b;
      var f = c.createBiquadFilter();
      f.type = "highpass";
      f.frequency.value = 6500;
      var g = c.createGain();
      g.gain.value = vol;
      src.connect(f);
      f.connect(g);
      g.connect(dest);
      src.start(t);
    } catch (e) {
    }
  }
  function musicStop() {
    music.playing = false;
    clearInterval(music.timer);
    music.timer = null;
    if (music.gain) {
      try {
        music.gain.disconnect();
      } catch (e) {
      }
      music.gain = null;
    }
  }
  function musicDuck(on) {
    ducked = on;
    if (music.gain) music.gain.gain.value = on ? 0.024 : 0.08;
  }
  function musicStart(lap) {
    var c = actx();
    musicStop();
    if (!c || S.muted || window.matchMedia && window.matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    var g = c.createGain();
    g.gain.value = ducked ? 0.024 : 0.08;
    g.connect(c.destination);
    music.gain = g;
    music.playing = true;
    music.step = 0;
    var bpm = [112, 118, 124, 130][lap] || 118, stepMs = 60 / bpm / 2 * 1e3;
    var bass = [[110, 110, 131, 98], [110, 131, 147, 110], [131, 156, 175, 196], [147, 175, 196, 220]][lap] || [110, 110, 131, 98], arp = [[220, 262, 330, 262], [220, 277, 330, 415], [262, 330, 415, 523], [330, 415, 523, 659]][lap] || [220, 262, 330, 262];
    music.timer = setInterval(function() {
      if (!music.playing || !music.gain) return;
      var t = c.currentTime, s8 = music.step % 8;
      if (s8 % 2 === 0) mNote(g, bass[Math.floor(music.step / 2) % 4], t, stepMs / 1e3 * 1.7, "triangle", 0.5);
      mNote(g, arp[music.step % 4], t, stepMs / 1e3 * 0.85, "square", 0.2);
      if (lap >= 1 && s8 % 2 === 1) mHat(g, t, 0.07);
      if (lap >= 2 && s8 === 7) mNote(g, arp[3] * 2, t, stepMs / 1e3 * 0.8, "sine", 0.13);
      music.step++;
    }, stepMs);
  }
  var tagT;
  function tag(name) {
    var n = $("nameTag");
    n.textContent = name;
    n.classList.add("on");
    clearTimeout(tagT);
    tagT = setTimeout(function() {
      n.classList.remove("on");
    }, 1500);
  }
  var toastT;
  var SAYTOAST = { "Finish your first mission to open the worlds.": 1, "All the worlds are open. Tap Worlds to explore.": 1, "Mind Gym is open. Look beside your hero.": 1, "Finish all three missions to open the daily chest.": 1, "Open the daily chest to start the Grand Prix.": 1, "Tap a hero to choose who trains with you.": 1, "The daily chest is open. Come back tomorrow.": 1, "You raced today. A new Grand Prix opens tomorrow.": 1 };
  function toast(msg) {
    if (SAYTOAST[msg]) setTimeout(function() {
      speak(msg);
    }, msg.indexOf("Tap a hero") === 0 ? 2600 : 0);
    var t = $("toast"), pl = $("play");
    t.style.bottom = phone.dataset.s === "home" && phone.dataset.form === "phone" ? phone.offsetHeight - pl.offsetTop + 10 + "px" : "";
    t.textContent = msg;
    t.classList.add("on");
    clearTimeout(toastT);
    toastT = setTimeout(function() {
      t.classList.remove("on");
    }, 2400);
  }
  var STAGED = { home: 1, done: 1, "break": 1, recharge: 1 }, frontGL = null;
  try {
    var fh = window.GLHero ? window.GLHero($("frontScene")) : null;
    if (fh) {
      frontGL = { pause: function() {
      } };
      requestAnimationFrame(function() {
        requestAnimationFrame(function() {
          phone.classList.add("live");
        });
      });
    } else phone.querySelector(".s-front").classList.add("flat");
  } catch (e) {
    phone.querySelector(".s-front").classList.add("flat");
  }
  if (stage) stage.pause(true);
  function go(s) {
    if (s !== phone.dataset.s) $("toast").classList.remove("on");
    phone.dataset.s = s;
    closeSheets();
    if (s !== "race") musicStop();
    [].forEach.call(document.querySelectorAll(".tab[data-go]"), function(t) {
      if (t.dataset.go === s) t.setAttribute("aria-current", "page");
      else t.removeAttribute("aria-current");
    });
    if (stage) {
      stage.pause(!STAGED[s]);
      if (STAGED[s]) stage.headroom(s === "home" ? 0 : 1.15);
    }
    if (s === "home") armNudge();
    if (s === "name") speak("Every hero has a name. Who is training today?");
    if (s === "grade") speak("Every hero trains with a class. What grade are you in?");
    if (s === "break") speak("Wiggle break. Stand up, stretch tall and shake it out.");
    if (s === "recharge") speak("You trained hard today. Rest makes heroes stronger. See you tomorrow.");
    if (frontGL) frontGL.pause(s !== "front");
    if (raceGL) raceGL.pause(s !== "race");
    paint();
  }
  [].forEach.call(document.querySelectorAll(".tab[data-go]"), function(t) {
    t.addEventListener("click", function() {
      if (t.dataset.go === "worlds" && opened() < 1) {
        toast("Finish your first mission to open the worlds.");
        return;
      }
      go(t.dataset.go);
    });
  });
  var SHEETS = ["sheetWorld", "sheetPack", "sheetChest", "sheetBuy", "sheetWho"];
  function openSheet(id) {
    $("scrim").classList.add("on");
    $(id).classList.add("on");
  }
  function closeSheets() {
    $("scrim").classList.remove("on");
    SHEETS.forEach(function(i) {
      $(i).classList.remove("on");
    });
  }
  $("scrim").addEventListener("click", function() {
    if (!$("sheetPack").classList.contains("on")) closeSheets();
  });
  function hold(b, done, tapped) {
    var t = null, opened2 = false, P = !!window.PointerEvent;
    b.addEventListener(P ? "pointerdown" : "touchstart", function() {
      opened2 = false;
      b.classList.add("holding");
      t = setTimeout(function() {
        opened2 = true;
        b.classList.remove("holding");
        done();
      }, 2e3);
    });
    b.addEventListener(P ? "pointerup" : "touchend", function() {
      clearTimeout(t);
      b.classList.remove("holding");
      if (!opened2 && tapped) tapped();
    });
    ["pointerleave", "pointercancel", "touchcancel"].forEach(function(n) {
      b.addEventListener(n, function() {
        clearTimeout(t);
        b.classList.remove("holding");
      });
    });
    b.addEventListener("contextmenu", function(e) {
      e.preventDefault();
    });
    b.addEventListener("keydown", function(e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        done();
      }
    });
  }
  hold($("grown"), function() {
    openGrown("progress");
  }, function() {
    toast("Grown-ups: press and hold");
    speak("This part is for grown-ups. Press and hold.");
  });
  hold($("holdKeep"), function() {
    openGrown("plans");
  });
  var STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#star"/></svg>';
  var TICK = '<span class="tick"><svg viewBox="0 0 20 20" fill="none" stroke="#3A2600" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 10.5l3.5 3.5 7.5-8"/></svg></span>';
  var CHEST = '<svg class="chest" viewBox="0 0 72 64" aria-hidden="true"><path class="lid" d="M8 26 C8 12 20 6 36 6 C52 6 64 12 64 26 Z"/><rect class="box" x="8" y="28" width="56" height="30" rx="5"/><rect class="band" x="8" y="24" width="56" height="7"/><rect class="lock" x="30" y="22" width="12" height="15" rx="3"/></svg>';
  var FLAG = '<svg viewBox="0 0 34 34"><path d="M8 4v27" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M9 5h18l-4 6 4 6H9z" fill="#fff"/><path d="M9 5h6v6H9zM15 11h6v6h-6z" fill="#14224A"/></svg>';
  var SPK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.500-4H4z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6"/></svg>';
  var OK = '<span class="mark ok"><svg viewBox="0 0 20 20" fill="none" stroke="#22B573" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 10.5l3.5 3.5 7.5-8"/></svg></span>';
  var NO = '<span class="mark no"><svg viewBox="0 0 20 20" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"><path d="M5.500 5.500l9 9M14.500 5.500l-9 9"/></svg></span>';
  function starRow(n) {
    var h = "";
    for (var i = 0; i < 3; i++) h += '<svg viewBox="0 0 24 24" class="' + (i < n ? "" : "off") + '"><use href="#star"/></svg>';
    return h;
  }
  S.full = false;
  function opened() {
    return S.full || S.rounds >= 3 ? 2 : S.rounds >= 1 ? 1 : 0;
  }
  function allDone() {
    return S.missions.every(function(m) {
      return m.done;
    });
  }
  function nextMission() {
    for (var i = 0; i < S.missions.length; i++) if (!S.missions[i].done) return i;
    return -1;
  }
  var wasNm = "", wasOpen = -1;
  function paint() {
    save();
    var op = opened();
    $("gym").style.display = op < 2 ? "none" : "";
    document.querySelector('.tab[data-go="worlds"]').classList.toggle("later", op < 1);
    if (phone.dataset.s === "home" && wasOpen >= 0 && op > wasOpen && wasNm === S.name) {
      var news = op === 1 ? "All the worlds are open. Tap Worlds to explore." : "Mind Gym is open. Look beside your hero.";
      setTimeout(function() {
        if (phone.dataset.s === "home") toast(news);
      }, 700);
    }
    if (phone.dataset.s === "home" || wasOpen < 0 || wasNm !== S.name) {
      wasOpen = op;
      wasNm = S.name;
    }
    var r = rankOf(S.xp), nx = RANKS[r + 1];
    $("clsName").textContent = CLASSES[S.grade] + ", " + GRADE[S.grade].toLowerCase();
    $("rankHome").textContent = RANKS[r][0];
    $("coinsHome").textContent = S.coins;
    $("coinsStuff").textContent = S.coins;
    $("streakHome").textContent = S.streak;
    $("hello").textContent = S.rested ? "See you tomorrow, " + (S.name || "hero") + "." : "Ready to train, " + (S.name || "hero") + "?";
    $("playLabel").textContent = allDone() && !S.chest ? "Open the daily chest" : "Play";
    $("play").classList.toggle("long", allDone() && !S.chest);
    if (busts[S.hero]) $("bustImg").src = busts[S.hero];
    var el = $("trailHome");
    el.innerHTML = "";
    S.missions.forEach(function(m, i) {
      var w = W(m.w), b = document.createElement("button");
      b.type = "button";
      b.className = "stop" + (m.done ? " done" : "");
      b.innerHTML = '<span class="med' + (w.k === "r" ? " r" : "") + '">' + w.art + TICK + "</span>" + w.name;
      b.addEventListener("click", function() {
        startRound(m.w, i);
      });
      el.appendChild(b);
    });
    var c = document.createElement("button");
    var rw = $("rewards");
    rw.innerHTML = "";
    var chestOpen = allDone() && !S.chest;
    c.type = "button";
    c.className = "rw" + (chestOpen ? " ready" : "") + (S.chest ? " done" : "");
    c.innerHTML = CHEST + "<span><b>Daily chest</b><small>" + (S.chest ? "Opened today" : chestOpen ? "Tap to open" : "Finish all three missions") + "</small></span>";
    rw.appendChild(c);
    if (allDone() && !S.chest) c.querySelector(".chest").classList.add("open");
    if (S.chest) c.querySelector(".chest").style.opacity = 0.55;
    c.addEventListener("click", function() {
      if (allDone() && !S.chest) openChest();
      else toast(S.chest ? "The daily chest is open. Come back tomorrow." : "Finish all three missions to open the daily chest.");
    });
    var gp = document.createElement("button"), pips = gridPips(), ph = "";
    gp.type = "button";
    gp.className = "rw gpx" + (S.chest && !S.raced ? " ready" : "") + (S.raced && !(S.plan !== "free" && !S.rematch) ? " done" : "");
    for (var pi = 0; pi < 3; pi++) ph += '<i class="' + (pi < pips ? "on" : "") + '"></i>';
    gp.innerHTML = '<span class="med flag">' + FLAG + "</span><span><b>Grand Prix</b><small>" + (S.raced ? S.plan !== "free" && !S.rematch ? "Tap for a rematch" : "Raced today" : S.chest ? "Tap to race" : "Opens after the chest") + '</small><span class="pips" aria-label="Starting grid ' + pips + ' of 3">' + ph + "</span></span>";
    if (op >= 2) rw.appendChild(gp);
    gp.addEventListener("click", function() {
      if (S.chest && !S.raced) startRace();
      else if (S.raced && S.plan !== "free" && !S.rematch) startRace(true);
      else toast(S.raced ? "You raced today. A new Grand Prix opens tomorrow." : "Open the daily chest to start the Grand Prix.");
    });
    $("colM").innerHTML = "";
    $("colR").innerHTML = "";
    var curW = nextMission() >= 0 ? S.missions[nextMission()].w : "";
    WORLDS.forEach(function(w) {
      if (w.id === "mix" || w.id === SEASON.id) return;
      var b = document.createElement("button");
      b.type = "button";
      var cur = w.id === curW;
      b.className = "world" + (w.k === "r" ? " r" : "") + (cur ? " cur" : "");
      b.innerHTML = '<span class="stars">' + starRow(S.ws[w.id]) + '</span><span class="wm">' + (S.crowns[w.id] ? '<svg class="crown" viewBox="0 0 30 22"><path d="M2 20 L1 6 L9 12 L15 2 L21 12 L29 6 L28 20 Z" fill="#FFC53D" stroke="#C98A00" stroke-width="1.5" stroke-linejoin="round"/></svg>' : "") + w.art + (cur && busts[S.hero] ? '<img alt="" src="' + busts[S.hero] + '">' : "") + "</span>" + w.name;
      b.addEventListener("click", function() {
        worldSheet(w);
      });
      (w.k === "m" ? $("colM") : $("colR")).appendChild(b);
    });
    $("mixStars").innerHTML = starRow(S.ws.mix);
    $("covb").hidden = !vis(W("cod"));
    $("mixrow").classList.toggle("two", vis(W("cod")));
    $("covStars").innerHTML = starRow(S.ws.cod || 0);
    $("rankName").textContent = RANKS[r][0];
    var base = RANKS[r][1], top = nx ? nx[1] : S.xp;
    $("xpFill").style.width = (nx ? Math.round((S.xp - base) / (top - base) * 100) : 100) + "%";
    $("xpNow").textContent = S.xp + " XP";
    $("xpNext").textContent = nx ? nx[0] + " at " + nx[1] + " XP" : "Top rank";
    var sh = $("shop");
    sh.innerHTML = "";
    HEROES.forEach(function(h, i) {
      var own = S.owned[i], b = document.createElement("button");
      b.type = "button";
      b.className = "hcard" + (own ? "" : " locked") + (S.hero === i ? " on" : "");
      b.innerHTML = (busts[i] ? '<img alt="" src="' + busts[i] + '">' : "") + h[0] + '<span class="tag">' + (S.hero === i ? "Chosen" : own ? "Choose" : '<i class="ci"></i>' + h[1]) + "</span>";
      b.addEventListener("click", function() {
        heroTap(i);
      });
      sh.appendChild(b);
    });
    var al = $("album");
    al.innerHTML = "";
    var have = 0;
    CARDS.forEach(function(cd) {
      var n = S.cards[cd.id] || 0;
      if (n) have++;
      al.appendChild(cardEl(cd, !n, n));
    });
    $("albumH").textContent = "Card album, " + have + " of " + CARDS.length;
    var md = $("medals");
    md.innerHTML = "";
    MEDALS.forEach(function(m) {
      if (!vis(W(m[0].slice(2)))) return;
      var d = document.createElement("div");
      d.className = "medal" + (S.medals[m[0]] ? "" : " off");
      d.innerHTML = "<i>" + STAR + "</i>" + m[1];
      md.appendChild(d);
    });
  }
  $("covb").addEventListener("click", function() {
    worldSheet(W("cod"));
  });
  $("mixb").addEventListener("click", function() {
    worldSheet(W("mix"));
  });
  function worldSheet(w) {
    $("swH").textContent = w.name;
    $("swSeason").textContent = w.id === SEASON.id ? SEASON.name + ": " + (S.season >= SEASON.goal ? "all " + SEASON.goal + " codes cracked!" : Math.min(S.season, SEASON.goal) + " of " + SEASON.goal + " codes cracked") : "";
    $("swSeason").hidden = w.id !== SEASON.id;
    var box = $("swSteps");
    box.innerHTML = "";
    [1, 2, 3].forEach(function(n) {
      var s = document.createElement("button");
      s.type = "button";
      s.className = "stepb";
      s.innerHTML = "Step " + n + '<span class="stars">' + starRow(n <= S.ws[w.id] ? 3 : 0) + "</span>";
      s.addEventListener("click", function() {
        closeSheets();
        startRound(w.id, -1, n);
      });
      box.appendChild(s);
    });
    if (w.id !== "mix" && S.ws[w.id] === 3) {
      var bb = document.createElement("button");
      bb.type = "button";
      bb.className = "stepb bossb";
      bb.innerHTML = S.crowns[w.id] ? "Boss beaten. Battle again" : "Boss challenge";
      bb.addEventListener("click", function() {
        closeSheets();
        startRound(w.id, -1, 0, true);
      });
      box.appendChild(bb);
    }
    $("swP").textContent = w.id !== "mix" && S.ws[w.id] === 3 && !S.crowns[w.id] ? "Three stars here. The boss is waiting, or pick a step." : "Pick a step.";
    openSheet("sheetWorld");
  }
  var RAR = ["common", "rare", "epic", "legendary"], TIER_COIN = { common: 5, rare: 10, epic: 20, legendary: 40 };
  var CARDS = [{ "id": "c1", "name": "Soccer Star", "emo": "⚽", "rar": "common" }, { "id": "c2", "name": "Hoops Ace", "emo": "🏀", "rar": "common" }, { "id": "c3", "name": "Home Run", "emo": "⚾", "rar": "common" }, { "id": "c4", "name": "Touchdown", "emo": "🏈", "rar": "common" }, { "id": "c5", "name": "Speedy Skates", "emo": "🛼", "rar": "common" }, { "id": "c6", "name": "Race Kart", "emo": "🏎️", "rar": "common" }, { "id": "c7", "name": "Skate Trick", "emo": "🛹", "rar": "common" }, { "id": "c8", "name": "Goal Keeper", "emo": "🥅", "rar": "common" }, { "id": "c9", "name": "Trusty Pup", "emo": "🐶", "rar": "common" }, { "id": "c10", "name": "Clever Cat", "emo": "🐱", "rar": "common" }, { "id": "c11", "name": "Turtle Tank", "emo": "🐢", "rar": "common" }, { "id": "c12", "name": "Busy Bee", "emo": "🐝", "rar": "common" }, { "id": "c13", "name": "Camp Fire", "emo": "🏕️", "rar": "common" }, { "id": "c14", "name": "Treasure Map", "emo": "🗺️", "rar": "common" }, { "id": "c15", "name": "Trophy Day", "emo": "🏆", "rar": "common" }, { "id": "c16", "name": "Big Wave", "emo": "🌊", "rar": "common" }, { "id": "c17", "name": "Rocket Fuel", "emo": "🛸", "rar": "common" }, { "id": "c18", "name": "Robot Pal", "emo": "🤖", "rar": "common" }, { "id": "c19", "name": "Magnet Power", "emo": "🧲", "rar": "common" }, { "id": "c20", "name": "Super Snack", "emo": "🍉", "rar": "common" }, { "id": "r1", "name": "Night Falcon", "emo": "🦅", "rar": "rare" }, { "id": "r2", "name": "Thunder Paws", "emo": "🐆", "rar": "rare" }, { "id": "r3", "name": "Ice Dragon", "emo": "🐉", "rar": "rare" }, { "id": "r4", "name": "Mega Gorilla", "emo": "🦍", "rar": "rare" }, { "id": "r5", "name": "Shadow Wolf", "emo": "🐺", "rar": "rare" }, { "id": "r6", "name": "Rhino Charge", "emo": "🦏", "rar": "rare" }, { "id": "r7", "name": "Cosmic Comet", "emo": "☄️", "rar": "rare" }, { "id": "r8", "name": "Volcano Blast", "emo": "🌋", "rar": "rare" }, { "id": "r9", "name": "Ninja Move", "emo": "🥷", "rar": "rare" }, { "id": "r10", "name": "Knight Shield", "emo": "🛡️", "rar": "rare" }, { "id": "r11", "name": "Wizard Spark", "emo": "🪄", "rar": "rare" }, { "id": "r12", "name": "Pirate Gold", "emo": "🏴‍☠️", "rar": "rare" }, { "id": "e1", "name": "Galaxy Rider", "emo": "🌌", "rar": "epic" }, { "id": "e2", "name": "Phoenix Wing", "emo": "🔥", "rar": "epic" }, { "id": "e3", "name": "Crystal Crown", "emo": "👑", "rar": "epic" }, { "id": "e4", "name": "Storm Titan", "emo": "🌪️", "rar": "epic" }, { "id": "e5", "name": "Star Champion", "emo": "🌟", "rar": "epic" }, { "id": "e6", "name": "Deep Sea King", "emo": "🦈", "rar": "epic" }, { "id": "l1", "name": "Golden Legend", "emo": "🏅", "rar": "legendary" }, { "id": "l2", "name": "Diamond Hero", "emo": "💎", "rar": "legendary" }];
  var MEDALS = WORLDS.filter(function(w) {
    return w.id !== "mix";
  }).map(function(w) {
    return ["w-" + w.id, w.name];
  });
  WORLDS.forEach(function(w) {
    if (S.ws[w.id] === 3) S.medals["w-" + w.id] = 1;
  });
  function cardEl(cd, missing, n) {
    var d = document.createElement("div");
    d.className = "cardc " + (missing ? "none" : cd.rar);
    d.innerHTML = '<span class="cemo" aria-hidden="true">' + cd.emo + "</span>" + cd.name + "<small>" + cd.rar + (n > 1 ? " ×" + n : "") + "</small>";
    return d;
  }
  function drawCard(min) {
    var roll = Math.random() * 100, tier2 = roll < 2 ? "legendary" : roll < 10 ? "epic" : roll < 30 ? "rare" : "common";
    if (min && RAR.indexOf(tier2) < RAR.indexOf(min)) tier2 = min;
    return pick(CARDS.filter(function(c) {
      return c.rar === tier2;
    }));
  }
  function giveCard(c, row2) {
    var dup = (S.cards[c.id] || 0) > 0;
    S.cards[c.id] = (S.cards[c.id] || 0) + 1;
    if (dup) S.coins += TIER_COIN[c.rar];
    if (row2) {
      var el = cardEl(c, false, 1);
      if (dup) {
        var again = document.createElement("em");
        again.textContent = "again, +" + TIER_COIN[c.rar] + " coins";
        el.appendChild(again);
      }
      row2.appendChild(el);
    }
    return dup;
  }
  function heroTap(i) {
    var h = HEROES[i];
    if (S.owned[i]) {
      S.hero = i;
      if (stage) stage.choose(i, true);
      tag(h[0]);
      paint();
      return;
    }
    var can = S.coins >= h[1];
    $("buyH").textContent = h[0];
    $("buyP").textContent = can ? h[0] + " costs " + h[1] + " coins. You have " + S.coins + "." : h[0] + " costs " + h[1] + " coins. You have " + S.coins + ". Keep training to earn more.";
    var b = $("buyGo");
    b.textContent = can ? "Get " + h[0] : "Keep training";
    b.onclick = function() {
      closeSheets();
      if (!can) return;
      S.coins -= h[1];
      S.owned[i] = 1;
      S.hero = i;
      if (stage) {
        stage.setOwned(S.owned);
        stage.choose(i, true);
      }
      chime();
      paint();
      go("home");
      tag(h[0]);
      if (stage) setTimeout(function() {
        stage.cheer();
      }, 500);
    };
    openSheet("sheetBuy");
  }
  $("buyNo").addEventListener("click", closeSheets);
  var BLUE = "#2A62F2";
  function shp(kind, c, rot, sc) {
    c = c || BLUE;
    var g = {
      circle: '<circle cx="50" cy="50" r="34" fill="' + c + '"/>',
      square: '<rect x="18" y="18" width="64" height="64" rx="8" fill="' + c + '"/>',
      triangle: '<path d="M50 16 L88 82 L12 82 Z" fill="' + c + '" stroke="' + c + '" stroke-width="6" stroke-linejoin="round"/>',
      rectangle: '<rect x="8" y="30" width="84" height="40" rx="7" fill="' + c + '"/>',
      oval: '<ellipse cx="50" cy="50" rx="42" ry="26" fill="' + c + '"/>',
      hexagon: '<path d="M27 12 H73 L95 50 L73 88 H27 L5 50 Z" fill="' + c + '"/>',
      pentagon: '<path d="M50 8 L92 39 L76 88 H24 L8 39 Z" fill="' + c + '"/>',
      star: '<path d="M50 6 L62 37 L95 39 L69 60 L78 92 L50 74 L22 92 L31 60 L5 39 L38 37 Z" fill="' + c + '"/>'
    }[kind];
    return '<svg viewBox="0 0 100 100"><g transform="translate(50 50) scale(' + (sc || 1) + ") rotate(" + (rot || 0) + ') translate(-50 -50)">' + g + "</g></svg>";
  }
  function row(items) {
    return '<div style="display:flex;gap:8px;align-items:center;justify-content:center">' + items.map(function(h) {
      return '<span style="width:' + Math.min(52, Math.floor(300 / items.length) - 8) + 'px;display:block">' + h + "</span>";
    }).join("") + "</div>";
  }
  var QM = '<svg viewBox="0 0 100 100"><rect x="8" y="8" width="84" height="84" rx="16" fill="#fff" stroke="#C98A00" stroke-width="5" stroke-dasharray="11 9"/><text x="50" y="70" text-anchor="middle" font-family="GL Bricolage, Arial Black" font-weight="800" font-size="56" fill="#C98A00">?</text></svg>';
  function words(t) {
    return '<div class="words">' + t + "</div>";
  }
  function small(t) {
    return '<div class="small">' + t + "</div>";
  }
  function bar(w) {
    return '<svg viewBox="0 0 100 100" style="width:120px;height:76px"><rect x="' + (50 - w / 2) + '" y="38" width="' + w + '" height="24" rx="8" fill="' + BLUE + '"/></svg>';
  }
  function clock(h) {
    var a = h % 12 * 30 - 90, x = 50 + 22 * Math.cos(a * Math.PI / 180), y = 50 + 22 * Math.sin(a * Math.PI / 180), t = "";
    for (var i = 0; i < 12; i++) {
      var b = i * 30 * Math.PI / 180;
      t += i % 3 ? '<circle cx="' + (50 + 36 * Math.sin(b)) + '" cy="' + (50 - 36 * Math.cos(b)) + '" r="1.6" fill="#14224A"/>' : '<text x="' + (50 + 34 * Math.sin(b)) + '" y="' + (54.5 - 34 * Math.cos(b)) + '" text-anchor="middle" font-family="GL Atkinson" font-weight="700" font-size="12" fill="#14224A">' + (i || 12) + "</text>";
    }
    return '<svg viewBox="0 0 100 100" style="width:160px;height:160px"><circle cx="50" cy="50" r="44" fill="#fff" stroke="#14224A" stroke-width="4"/>' + t + '<path d="M50 50 L50 23" stroke="#14224A" stroke-width="3.500" stroke-linecap="round"/><path d="M50 50 L' + x + " " + y + '" stroke="' + BLUE + '" stroke-width="5.500" stroke-linecap="round"/><circle cx="50" cy="50" r="4" fill="#14224A"/></svg>';
  }
  function chart(v) {
    var n = ["Red", "Blue", "Green"], c = ["#E5484D", BLUE, "#22B573"], h = "";
    v.forEach(function(x, i) {
      h += '<rect x="' + (40 + i * 80) + '" y="' + (130 - x * 14) + '" width="48" height="' + x * 14 + '" rx="6" fill="' + c[i] + '"/><text x="' + (64 + i * 80) + '" y="150" text-anchor="middle" font-family="GL Atkinson" font-weight="700" font-size="15" fill="#14224A">' + n[i] + '</text><text x="' + (64 + i * 80) + '" y="' + (122 - x * 14) + '" text-anchor="middle" font-family="GL Atkinson" font-weight="700" font-size="15" fill="#14224A">' + x + "</text>";
    });
    return '<svg viewBox="0 0 310 160" style="width:310px;height:160px"><path d="M24 130 H290" stroke="#14224A" stroke-width="2"/>' + h + "</svg>";
  }
  function cap(t) {
    return t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
  }
  function art(k) {
    return (/^[aeiou]/i.test(k) ? "an " : "a ") + k;
  }
  function mk(p, stem, right, wrongs, why, fmt, sayf, read) {
    var seen = {}, opts = [right].concat(wrongs).filter(function(o) {
      var k = String(o);
      if (seen[k]) return false;
      seen[k] = 1;
      return true;
    });
    opts = shuffle(opts);
    return { p: cap(p), stem, ch: opts.map(function(o, i) {
      return fmt ? fmt(o, i) : String(o);
    }), say: opts.map(function(o, i) {
      return sayf ? sayf(o, i) : String(o);
    }), a: opts.indexOf(right), why: cap(why), text: !fmt, read: read || cap(p) };
  }
  function nums(right, cands) {
    var out = [];
    cands.concat([right + 2, right + 3, right + 5, right - 2]).forEach(function(c) {
      if (c !== right && c >= 0 && out.indexOf(c) < 0 && out.length < 3) out.push(c);
    });
    return out;
  }
  var NAMES = ["Maya", "Leo", "Ada", "Ben"], THINGS = ["stickers", "marbles", "apples", "crayons"], DIRS = ["pointing up", "pointing right", "pointing down", "pointing left"];
  var G = {
    num: function() {
      var t = rnd(0, 4), n, a;
      if (t === 0) {
        n = rnd(5, 18);
        return mk("Count backward. What comes next?", words(n + ", " + (n - 1) + ", ?"), n - 2, nums(n - 2, [n, n - 3, n + 1]), "Counting backward goes down by one. After " + (n - 1) + " comes " + (n - 2) + ".", null, null, "Count backward. " + n + ", " + (n - 1) + ". What comes next?");
      }
      if (t === 1) {
        a = rnd(3, 27);
        return mk("What number is between " + a + " and " + (a + 2) + "?", words(a + ", ?, " + (a + 2)), a + 1, nums(a + 1, [a + 3, a - 1, a + 4]), a + 1 + " comes after " + a + " and before " + (a + 2) + ".");
      }
      if (t === 2) {
        n = rnd(2, 19);
        var ev = n % 2 === 0;
        return mk("Is " + n + " even or odd?", words(n), ev ? "even" : "odd", [ev ? "odd" : "even"], ev ? n + " makes pairs with none left over, so it is even." : n + " has one left over when you make pairs, so it is odd.");
      }
      if (t === 3) {
        n = rnd(4, 60);
        return mk("What is 10 more than " + n + "?", words(n + " + 10"), n + 10, nums(n + 10, [n + 1, n + 11, n + 20]), "Ten more is one more ten. " + n + " and ten more is " + (n + 10) + ".");
      }
      var st = pick([2, 5, 10]), s = st * rnd(1, 4), nm = { 2: "twos", 5: "fives", 10: "tens" }[st];
      return mk("Count by " + nm + ". What comes next?", words(s + ", " + (s + st) + ", " + (s + 2 * st) + ", ?"), s + 3 * st, nums(s + 3 * st, [s + 2 * st + 1, s + 4 * st, s + 3 * st + 1]), "Each number is " + st + " more. Next is " + (s + 3 * st) + ".", null, null, "Count by " + nm + ". " + s + ", " + (s + st) + ", " + (s + 2 * st) + ". What comes next?");
    },
    ops: function() {
      var t = rnd(0, 4), a, b, c;
      if (t === 0) {
        var mx = [4, 9, 12, 19][LV()];
        a = rnd(1, mx);
        b = rnd(1, mx);
        return mk("What is " + a + " + " + b + "?", words(a + " + " + b + " = ?"), a + b, nums(a + b, [a + b + 1, a + b - 1, a + b + 2]), a + " and " + b + " make " + (a + b) + ".", null, null, "What is " + a + " plus " + b + "?");
      }
      if (t === 1) {
        a = rnd(6, 15);
        b = rnd(1, 5);
        return mk("What is " + a + " − " + b + "?", words(a + " − " + b + " = ?"), a - b, nums(a - b, [a - b + 1, a - b - 1, a + b]), "Start at " + a + " and take away " + b + ". That leaves " + (a - b) + ".", null, null, "What is " + a + " take away " + b + "?");
      }
      if (t === 2) {
        a = rnd(2, 9);
        return mk("How many more to make 10?", words(a + " + ? = 10"), 10 - a, nums(10 - a, [10 - a + 1, 10 - a - 1, a]), a + " and " + (10 - a) + " make 10.", null, null, a + " and how many more make 10?");
      }
      if (t === 3) {
        a = rnd(2, 8);
        b = rnd(2, 8);
        c = a + b;
        return mk("What number is missing?", words(a + " + ? = " + c), b, nums(b, [b + 1, b - 1, c]), a + " and " + b + " make " + c + ".", null, null, a + " plus what number makes " + c + "?");
      }
      a = rnd(2, 7);
      b = rnd(1, 6);
      var nm = pick(NAMES), th = pick(THINGS), st0 = nm + " has " + a + " " + th + " and gets " + b + " more.";
      return mk("How many " + th + " now?", small(st0), a + b, nums(a + b, [a + b + 1, a + b - 1, a]), a + " and " + b + " make " + (a + b) + ".", null, null, st0 + " How many " + th + " now?");
    },
    pat: function() {
      var t = rnd(0, 3);
      if (t === 0) {
        var ks = shuffle(["circle", "square", "triangle", "star"]), unit = pick([[0, 1], [0, 1, 1], [0, 1, 2]]), len = pick([5, 6, 7]), seq2 = [], i;
        for (i = 0; i < len; i++) seq2.push(ks[unit[i % unit.length]]);
        var nx = ks[unit[len % unit.length]];
        return mk("Which one comes next?", row(seq2.map(function(k) {
          return shp(k);
        }).concat([QM])), nx, ks.filter(function(k) {
          return k !== nx;
        }), "The pattern repeats. Next comes the " + nx + ".", function(k) {
          return shp(k);
        }, art, "Look at the pattern. Which shape comes next?");
      }
      if (t === 1) {
        var add = rnd(2, 5), x = rnd(1, 6), y = rnd(2, 9), ms = "The machine adds " + add + ". Put in " + x + ". You get " + (x + add) + ". Now put in " + y + ".";
        return mk("What do you get?", small(ms), y + add, nums(y + add, [y, y + add + 1, y + add - 1]), "The machine adds " + add + ". " + y + " and " + add + " make " + (y + add) + ".", null, null, ms + " What do you get?");
      }
      if (t === 2) {
        var st = pick([1, 2, 5]), s = rnd(1, 6) * st;
        return mk("What number is missing?", words(s + ", " + (s + st) + ", ?, " + (s + 3 * st)), s + 2 * st, nums(s + 2 * st, [s + 2 * st + 1, s + 3 * st + st, s + st]), "The numbers go up by " + st + ". The missing one is " + (s + 2 * st) + ".", null, null, s + ", " + (s + st) + ", something, " + (s + 3 * st) + ". What number is missing?");
      }
      var r0 = pick([0, 90, 180, 270]), ra = (r0 + 270) % 360;
      return mk("Which one comes next?", row([shp("triangle", BLUE, r0), shp("triangle", BLUE, r0 + 90), shp("triangle", BLUE, r0 + 180), QM]), ra, [r0 % 360, (r0 + 90) % 360, (r0 + 180) % 360], "It turns a quarter turn each time. Next it is " + DIRS[ra / 90] + ".", function(r) {
        return shp("triangle", BLUE, r);
      }, function(r) {
        return DIRS[r / 90];
      }, "Look at the triangle turning. Which one comes next?");
    },
    shp: function() {
      var t = rnd(0, 2), ks = ["circle", "square", "triangle", "rectangle", "hexagon", "pentagon", "star"];
      if (t === 0) {
        var four = shuffle(ks).slice(0, 4), tk = four[0];
        return mk("Tap the " + tk + ".", words(tk), tk, four.slice(1), "This shape is the " + tk + ".", function(k2) {
          return shp(k2);
        }, art);
      }
      if (t === 1) {
        var sd = { triangle: 3, square: 4, rectangle: 4, pentagon: 5, hexagon: 6 }, k = pick(Object.keys(sd));
        return mk("How many sides?", '<div style="width:130px">' + shp(k) + "</div>", sd[k], nums(sd[k], [sd[k] + 1, sd[k] - 1, sd[k] + 2]), cap(art(k)) + " has " + sd[k] + " sides. Count each straight edge.", null, null, "How many sides does this shape have?");
      }
      var odd = pick(["square", "triangle", "rectangle"]), lab = { circle: "a big circle", oval: "an oval", circleS: "a small circle" };
      return mk("Which one is not round?", words("Three are round."), odd, ["circle", "oval", "circleS"], "The " + odd + " has straight sides and corners.", function(k2) {
        return k2 === "circleS" ? shp("circle", BLUE, 0, 0.6) : shp(k2);
      }, function(k2) {
        return lab[k2] || art(k2);
      }, "Three of these are round. Which one is not round?");
    },
    mea: function() {
      var t = rnd(0, 3);
      if (t === 0) {
        var ws = shuffle([30, 48, 66, 86]);
        return mk("Which bar is the longest?", words("Look at each bar."), 86, ws.filter(function(w) {
          return w !== 86;
        }), "The longest bar reaches the farthest from end to end.", bar, function(w, i) {
          return ["the first bar", "the second bar", "the third bar", "the fourth bar"][i];
        });
      }
      if (t === 1) {
        var h = rnd(1, 12), f = function(x) {
          return (x - 1 + 12) % 12 + 1;
        }, oc = function(x) {
          return x + " o’clock";
        };
        return mk("What time is it?", clock(h), h, [f(h + 1), f(h - 1), f(h + 6)], "The short hand points to " + h + " and the long hand points to 12. It is " + h + " o’clock.", oc, oc, "Look at the clock. What time is it?");
      }
      if (t === 2) {
        var v = shuffle([2, 4, 6, 3, 5, 7]).slice(0, 3), mx = Math.max.apply(null, v), nm = ["Red", "Blue", "Green"];
        return mk("Which team got the most votes?", chart(v), nm[v.indexOf(mx)], nm.filter(function(n, i) {
          return i !== v.indexOf(mx);
        }), nm[v.indexOf(mx)] + " has the tallest bar, with " + mx + " votes.", null, null, "Look at the bars. Which team got the most votes?");
      }
      var co = pick([["penny", 1], ["nickel", 5], ["dime", 10], ["quarter", 25]]);
      return mk("How many cents is a " + co[0] + "?", words("1 " + co[0]), co[1], [1, 5, 10, 25].filter(function(x) {
        return x !== co[1];
      }), "A " + co[0] + " is worth " + co[1] + " cent" + (co[1] > 1 ? "s" : "") + ".", function(x) {
        return x + "¢";
      }, function(x) {
        return x === 1 ? "1 cent" : x + " cents";
      });
    },
    snd: function() {
      var fam = [["cat", ["hat", "bat", "mat", "rat"]], ["dog", ["log", "frog", "hog"]], ["sun", ["fun", "run", "bun"]], ["red", ["led", "sled"]], ["pig", ["wig", "big", "dig"]], ["pen", ["ten", "men"]], ["rake", ["lake", "bake", "snake"]], ["bell", ["well", "shell", "tell"]]];
      if (rnd(0, 1)) {
        var i = rnd(0, fam.length - 1), f = fam[i], r = pick(f[1]), wr = shuffle(fam.filter(function(_, j) {
          return j !== i;
        })).slice(0, 3).map(function(x) {
          return x[0];
        });
        return mk("Which word rhymes with " + f[0] + "?", words(f[0]), r, wr, f[0] + " and " + r + " rhyme.");
      }
      var bs = [["ball", ["bat", "bus"], ["sun", "cat", "leg"]], ["sock", ["sun", "six"], ["map", "dog", "pen"]], ["moon", ["map", "milk"], ["top", "fan", "leg"]], ["fish", ["fan", "fox"], ["leg", "hat", "cup"]], ["top", ["ten", "tub"], ["pig", "sun", "web"]], ["duck", ["dog", "door"], ["pan", "lid", "rug"]]], b = pick(bs), rr = pick(b[1]);
      return mk("Which word starts like " + b[0] + "?", words(b[0]), rr, b[2], b[0] + " and " + rr + " start with the same sound.");
    },
    phn: function() {
      var s = pick([["starts", "sh", "ship", ["chip", "sip", "trip"], "shoe"], ["ends", "sh", "fish", ["fist", "fit", "fizz"], "wish"], ["starts", "st", "stop", ["sip", "top", "shop"], "star"], ["starts", "ch", "chin", ["shin", "thin", "tin"], "cheese"], ["starts", "th", "thumb", ["sum", "drum", "chum"], "think"], ["starts", "bl", "black", ["back", "lack", "brick"], "blue"], ["starts", "tr", "trip", ["tip", "rip", "drip"], "train"], ["ends", "ch", "lunch", ["lung", "luck", "lump"], "bench"]]);
      var bl = /^(bl|st|tr)$/.test(s[1]), how = bl ? "starts with the same two sounds as " : s[0] + " with the same sound as ";
      var q = mk("Which word " + s[0] + " with " + s[1] + "?", words(s[1]), s[2], s[3], "Say it slowly. " + (bl ? s[2] + " " + how + s[4] + "." : s[2] + " and " + s[4] + (s[0] === "starts" ? " start" : " end") + " with the same sound."), null, null, "Which word " + how + s[4] + "?");
      q.silent = true;
      return q;
    },
    sgt: function() {
      var s = pick([["I ___ a red hat.", "have", ["the", "and", "to"]], ["We go ___ the park.", "to", ["of", "is", "it"]], ["___ dog is big.", "The", ["And", "Was", "See"]], ["She ___ my friend.", "is", ["in", "it", "at"]], ["Come ___ me.", "with", ["what", "were", "when"]], ["Look ___ the bird.", "at", ["an", "as", "am"]], ["I ___ see you.", "can", ["car", "cat", "cap"]], ["This is ___ book.", "my", ["me", "by", "am"]]]);
      var q = mk("Which word fits?", small(s[0]), s[1], s[2], "Listen. " + s[0].replace("___", s[1]), null, null, "Listen for the missing word. " + s[0].replace("___", "blank") + " Which word fits?");
      q.silent = true;
      return q;
    },
    voc: function() {
      var s = pick([["Which word means the same as big?", "big", "large", ["small", "thin", "quiet"]], ["Which word is the opposite of hot?", "hot", "cold", ["warm", "sunny", "dry"]], ["Which word means the same as happy?", "happy", "glad", ["sad", "tired", "angry"]], ["Which word is the opposite of fast?", "fast", "slow", ["quick", "loud", "new"]], ["Which word means the same as begin?", "begin", "start", ["finish", "wait", "close"]], ["Which word means the same as small?", "small", "little", ["large", "tall", "wide"]], ["Which word is the opposite of up?", "up", "down", ["over", "top", "high"]], ["Which word means the same as jump?", "jump", "hop", ["stop", "sleep", "walk"]]]);
      return mk(s[0], words(s[1]), s[2], s[3], s[1] + " and " + s[2] + (s[0].indexOf("opposite") > 0 ? " are opposites." : " mean the same thing."));
    },
    sto: function() {
      var s = pick([
        ["Mia put on her boots and took her umbrella. She jumped in every puddle.", "What was the weather like?", "rainy", ["sunny", "snowy", "foggy"], "Boots, an umbrella and puddles tell us it was rainy."],
        ["Max fed the cat, then the dog, then the fish.", "Who did Max feed last?", "the fish", ["the cat", "the dog", "the bird"], "The story says the fish came after the cat and the dog."],
        ["Leo could not find his shoe. He looked under the bed. There it was, next to the ball.", "Where was the shoe?", "under the bed", ["in the car", "on the chair", "by the door"], "Leo looked under the bed and found it there."],
        ["Kim and Jo built a tall tower of blocks. The dog ran by, and the tower fell down.", "Why did the tower fall?", "the dog ran by", ["it was raining", "Kim was sad", "the blocks were wet"], "The tower fell right after the dog ran by."],
        ["The seed was small. Ana gave it water and sun. Soon a green leaf came up.", "What helped the seed grow?", "water and sun", ["snow and wind", "a big rock", "a red hat"], "Ana gave the seed water and sun, and then it grew."],
        ["Ben was yawning. He put on his pajamas and brushed his teeth.", "What will Ben do next?", "go to bed", ["go to school", "eat lunch", "play outside"], "Yawning, pajamas and brushing teeth all come before bed."]
      ]);
      return mk(s[1], '<div class="story">' + s[0] + "</div>", s[2], s[3], s[4], null, null, s[0] + " " + s[1]);
    },
    gym: function() {
      var t = rnd(0, 3);
      if (t === 0) return G.pat();
      if (t === 1) {
        var ks = shuffle(["circle", "square", "triangle", "hexagon"]), same = ks[0], odd = ks[1], sz = { L: [1, "a big "], M: [0.76, "a middle-sized "], S: [0.52, "a small "] };
        return mk("Which one does not belong?", words("Three are the same shape."), odd, ["L", "M", "S"], "Three are " + same + "s. The " + odd + " is a different shape.", function(k) {
          return sz[k] ? shp(same, BLUE, 0, sz[k][0]) : shp(k);
        }, function(k) {
          return sz[k] ? sz[k][1] + same : art(k);
        }, "Three of these are the same shape. Which one does not belong?");
      }
      if (t === 2) {
        var an = pick([["bird", "nest", "spider", "web", ["leg", "bug", "fly"]], ["hand", "glove", "foot", "sock", ["hat", "toe", "leg"]], ["day", "sun", "night", "moon", ["lamp", "rug", "rain"]], ["puppy", "dog", "kitten", "cat", ["mouse", "tail", "milk"]]]);
        return mk(an[0] + " is to " + an[1] + " as " + an[2] + " is to what?", words(an[0] + " : " + an[1] + "<br>" + an[2] + " : ?"), an[3], an[4], "They go together the same way: " + an[0] + " and " + an[1] + ", " + an[2] + " and " + an[3] + ".", null, null, cap(an[0]) + " is to " + an[1] + ", as " + an[2] + " is to what?");
      }
      var st = pick([2, 3, 5]), s = rnd(1, 5);
      return mk("Which number comes next?", words(s + ", " + (s + st) + ", " + (s + 2 * st) + ", ?"), s + 3 * st, nums(s + 3 * st, [s + 3 * st + 1, s + 2 * st + 1, s + 4 * st]), "The numbers go up by " + st + ". Next is " + (s + 3 * st) + ".", null, null, s + ", " + (s + st) + ", " + (s + 2 * st) + ". Which number comes next?");
    },
    mix: function() {
      return G[pick(["num", "ops", "pat", "shp", "mea", "snd", "phn", "voc"])]();
    }
  };
  [phone].concat([].slice.call(document.querySelectorAll(".screen"))).forEach(function(el) {
    el.addEventListener("scroll", function() {
      var oy = getComputedStyle(el).overflowY;
      if (oy === "auto" || oy === "scroll") {
        if (el.scrollLeft) el.scrollLeft = 0;
        return;
      }
      if (el.scrollTop || el.scrollLeft) {
        el.scrollTop = 0;
        el.scrollLeft = 0;
      }
    });
  });
  var D = window.DSA || null, SEENKEY = "giftedLeagueSeenV1", saveT = null;
  function gnum() {
    return S.grade === "K" ? 0 : +S.grade;
  }
  function seenKey(id) {
    return SEENKEY + "_" + (id || ROOT.cur || "first");
  }
  function loadSeenFor(id) {
    var k = [];
    try {
      var o = JSON.parse(BOX.getItem(seenKey(id)) || "null");
      if (o && o.keys) k = o.keys;
    } catch (e) {
    }
    D.loadSeen(k);
  }
  function persistSeen() {
    var key = seenKey();
    clearTimeout(saveT);
    saveT = setTimeout(function() {
      try {
        BOX.setItem(key, JSON.stringify({ keys: D.seenKeys() }));
      } catch (e) {
      }
    }, 1200);
  }
  function plain(h) {
    var d = document.createElement("div");
    d.innerHTML = String(h);
    return d.textContent.replace(/\s+/g, " ").trim();
  }
  if (D) D.WORLDS.forEach(function(w) {
    var m = W(w.id);
    if (m) m.name = w.name.replace(" & ", " and ");
  });
  MEDALS.forEach(function(m) {
    m[1] = W(m[0].slice(2)).name;
  });
  function engineWorld(id) {
    return id === "cod" ? D.wide.cove : D.WORLDS.filter(function(x) {
      return x.id === id;
    })[0];
  }
  function adapt(Q, wid, gym) {
    var a = gym ? Q.key : -1, any = false, mx = 0;
    var ch = Q.choices.map(function(c, i) {
      if (c.correct) a = i;
      if (c.html) any = true;
      else mx = Math.max(mx, String(c.label).length);
      return c.html ? String(c.label) : D.esc(c.label);
    });
    return {
      kind: gym ? { mx: "Picture matrices", vb: "Word reasoning puzzles", num: "Number puzzles", ser: "Picture series", odd: "Odd one out", fold: "Paper folding" }[Q.ty] || "" : Q.kind || "",
      p: Q.text,
      stem: Q.visual || "",
      ch,
      html: any,
      say: Q.choices.map(function(c, i) {
        return plain(c.say || c.label) || "picture " + (i + 1);
      }),
      a,
      why: Q.explain || Q.why || "",
      read: gym ? D.cleanSpoken(Q.say || Q.text) : D.dictate(Q),
      silent: gym || !D.optAudioAllowed(Q, wid),
      wid,
      long: mx > 13,
      numeric: !any && Q.choices.every(function(c) {
        return /\d/.test(String(c.label));
      })
    };
  }
  function drawQ(wid, L, grade) {
    D.S.grade = grade == null ? gnum() : grade;
    var w = wid === "mix" ? pick(D.WORLDS) : engineWorld(wid);
    var Q = D.freshQ(function(l) {
      return w.gen(l);
    }, L, function() {
      return D.genOps(1);
    });
    D.markSeen(D.qKey(Q));
    persistSeen();
    var q = adapt(Q, w.id);
    q.L = L;
    q.raw = Q;
    D.S.grade = gnum();
    return q;
  }
  S.lv = {};
  function lvl(wid) {
    return S.lv[wid] || 1;
  }
  var STATEKEY = "giftedLeagueStateV1", stT = null, loaded = false, ROOT = { cur: "", order: [], students: {} }, FRESH = null;
  var STU = ["season", "name", "grade", "coins", "xp", "streak", "owned", "hero", "cards", "medals", "crowns", "ws", "lv", "mocks", "cup", "cupRaces", "win", "bestStars", "hist", "day", "lastPlay", "missions", "chest", "raced", "rematch", "secs", "answered", "correct", "rounds", "rested", "full"], FAM = ["plan", "limit", "limitWk", "muted", "tmode"];
  function clone(x) {
    return JSON.parse(JSON.stringify(x));
  }
  function snap() {
    var o = {};
    STU.forEach(function(k) {
      o[k] = S[k];
    });
    return o;
  }
  function maxStudents() {
    return S.plan === "advanced" ? 6 : S.plan === "pro" ? 4 : 1;
  }
  function usable() {
    return ROOT.order.slice(0, maxStudents());
  }
  function dstr(d) {
    return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  }
  function today() {
    return dstr(/* @__PURE__ */ new Date());
  }
  function lastDays(n) {
    var out = [];
    for (var i = 0; i < n; i++) out.push(dstr(new Date(Date.now() - i * 864e5)));
    return out;
  }
  function hday() {
    var t = today();
    return S.hist[t] || (S.hist[t] = { a: 0, r: 0, s: 0, w: {} });
  }
  function stash() {
    if (!ROOT.cur && S.name) {
      ROOT.cur = "s" + Date.now().toString(36);
      ROOT.order.push(ROOT.cur);
    }
    if (ROOT.cur) ROOT.students[ROOT.cur] = snap();
  }
  function writeNow() {
    clearTimeout(stT);
    try {
      stash();
      var fam = {};
      FAM.forEach(function(k) {
        fam[k] = S[k];
      });
      BOX.setItem(STATEKEY, JSON.stringify({ v: 2, cur: ROOT.cur, order: ROOT.order, students: ROOT.students, family: fam }));
    } catch (e) {
    }
  }
  function save() {
    if (!loaded) return;
    clearTimeout(stT);
    stT = setTimeout(writeNow, 700);
  }
  function useStudent(id) {
    var st = ROOT.students[id];
    if (!st) return;
    if (st.full === void 0) st.full = true;
    ROOT.cur = id;
    STU.forEach(function(k) {
      S[k] = clone(st[k] !== void 0 && st[k] !== null ? st[k] : FRESH[k]);
    });
    if (S.ws.cod === void 0) S.ws.cod = 0;
    if (S.day !== today()) newDay();
    MEDALS.forEach(function(m) {
      if (S.ws[m[0].slice(2)] === 3) S.medals[m[0]] = 1;
    });
    loadSeenFor(id);
    if (D) D.S.grade = gnum();
    if (stage) {
      stage.setOwned(S.owned);
      stage.choose(S.hero, true);
    }
  }
  function switchStudent(id) {
    if (id === ROOT.cur || !ROOT.students[id]) return;
    writeNow();
    useStudent(id);
    paint();
    writeNow();
  }
  function addStudent(name, grade) {
    name = String(name || "").trim().replace(/[<>&]/g, "").slice(0, 20);
    if (!name || ROOT.order.length >= maxStudents()) return null;
    writeNow();
    var id = "s" + Date.now().toString(36) + ROOT.order.length, st = clone(FRESH);
    st.name = name;
    st.grade = grade;
    ROOT.students[id] = st;
    ROOT.order.push(id);
    useStudent(id);
    paint();
    writeNow();
    return id;
  }
  function removeStudent(id) {
    if (ROOT.order.length < 2) return;
    var k = ROOT.order.indexOf(id);
    if (k < 0) return;
    ROOT.order.splice(k, 1);
    delete ROOT.students[id];
    try {
      BOX.removeItem(seenKey(id));
    } catch (e) {
    }
    if (ROOT.cur === id) {
      ROOT.cur = "";
      useStudent(ROOT.order[0]);
      paint();
    }
    writeNow();
  }
  function backupText() {
    writeNow();
    var seen = {};
    ROOT.order.forEach(function(id) {
      try {
        var v = BOX.getItem(seenKey(id));
        if (v) seen[id] = v;
      } catch (e) {
      }
    });
    return JSON.stringify({ app: "gifted-league-progress", v: 1, saved: (/* @__PURE__ */ new Date()).toISOString(), order: ROOT.order, students: ROOT.students, seen });
  }
  function cleanCopy(x, depth) {
    if (depth > 8) return null;
    if (typeof x === "number") return isFinite(x) ? Math.max(-1e7, Math.min(1e7, x)) : 0;
    if (typeof x === "boolean" || x === null) return x;
    if (typeof x === "string") return x.replace(/[<>&"'`]/g, "").slice(0, 80);
    if (Array.isArray(x)) return x.slice(0, 400).map(function(y) {
      return cleanCopy(y, depth + 1);
    });
    if (typeof x !== "object") return null;
    var o = {};
    Object.keys(x).slice(0, 400).forEach(function(k) {
      if (/^(__proto__|constructor|prototype)$/.test(k)) return;
      o[k.replace(/[<>&"'`]/g, "").slice(0, 60)] = cleanCopy(x[k], depth + 1);
    });
    return o;
  }
  function sameShape(v, f) {
    return Array.isArray(f) ? Array.isArray(v) : f === null || v === null ? true : typeof f === "object" ? typeof v === "object" && !Array.isArray(v) : typeof v === typeof f;
  }
  function readBackup(text) {
    var o;
    try {
      o = JSON.parse(text);
    } catch (e) {
      return null;
    }
    if (!o || o.app !== "gifted-league-progress" || !o.students || !Array.isArray(o.order)) return null;
    var out = [];
    o.order.slice(0, 12).forEach(function(id) {
      if (!/^s[a-z0-9]{1,20}$/.test(String(id)) || !o.students[id]) return;
      var c = cleanCopy(o.students[id], 0), s = {};
      if (!c || typeof c.name !== "string" || !c.name.trim() || GRADE[c.grade] === void 0) return;
      STU.forEach(function(k) {
        if (c[k] === void 0) return;
        if (k === "grade" || k === "full" || k === "lastPlay" || sameShape(c[k], FRESH[k])) s[k] = c[k];
      });
      s.name = c.name.trim().slice(0, 20);
      var seen = o.seen && typeof o.seen[id] === "string" && o.seen[id].length < 2e6 ? o.seen[id] : null;
      try {
        if (seen) JSON.parse(seen);
      } catch (e) {
        seen = null;
      }
      out.push({ id, st: s, seen });
    });
    return out.length ? { saved: String(o.saved || "").slice(0, 10), list: out } : null;
  }
  function restoreBackup(bk) {
    writeNow();
    var ids = bk.list.map(function(x) {
      return x.id;
    }), was = { cur: ROOT.cur, order: ROOT.order.slice(), students: clone(ROOT.students) };
    try {
      ROOT.order = ids.concat(ROOT.order.filter(function(id) {
        return ids.indexOf(id) < 0;
      }));
      bk.list.forEach(function(x) {
        ROOT.students[x.id] = x.st;
      });
      ROOT.cur = "";
      useStudent(ids[0]);
      paint();
      weekStats();
      progressStats();
      progressCard();
      coachPlan();
      groupHTML();
    } catch (e) {
      ROOT = was;
      useStudent(ROOT.cur || ROOT.order[0]);
      paint();
      writeNow();
      return false;
    }
    bk.list.forEach(function(x) {
      try {
        if (x.seen) BOX.setItem(seenKey(x.id), x.seen);
      } catch (e) {
      }
    });
    loadSeenFor(ids[0]);
    writeNow();
    return true;
  }
  function newDay() {
    var t = today(), n = parseInt(t.replace(/-/g, ""), 10), M = ["num", "ops", "pat", "shp", "mea"], R = ["snd", "phn", "sgt", "voc", "sto"];
    S.missions = [{ w: M[(n + 4) % 5], done: false, stars: 0 }, { w: R[(n + 1) % 5], done: false, stars: 0 }, { w: "mix", done: false, stars: 0 }];
    S.chest = false;
    S.raced = false;
    S.rematch = false;
    S.secs = 0;
    S.answered = 0;
    S.correct = 0;
    S.rested = false;
    S.day = t;
    if (S.lastPlay && S.lastPlay !== t && S.lastPlay !== dstr(new Date(Date.now() - 864e5))) S.streak = 0;
    var keep = lastDays(60), h = {};
    keep.forEach(function(k) {
      if (S.hist[k]) h[k] = S.hist[k];
    });
    S.hist = h;
  }
  function loadState() {
    var had = false;
    FRESH = clone(snap());
    try {
      var o = JSON.parse(BOX.getItem(STATEKEY) || "null");
      if (o && o.v === 2 && o.students) {
        ROOT = { cur: o.cur, order: (o.order || []).filter(function(id) {
          return o.students[id];
        }), students: o.students };
        FAM.forEach(function(k) {
          if (o.family && o.family[k] !== void 0 && o.family[k] !== null) S[k] = o.family[k];
        });
      } else if (o && o.name) {
        var st = {};
        STU.forEach(function(k) {
          if (o[k] !== void 0) st[k] = o[k];
        });
        ROOT = { cur: "s1", order: ["s1"], students: { s1: st } };
        FAM.forEach(function(k) {
          if (o[k] !== void 0 && o[k] !== null) S[k] = o[k];
        });
      }
    } catch (e) {
    }
    loaded = true;
    if (ROOT.order.length) {
      if (usable().indexOf(ROOT.cur) < 0) ROOT.cur = ROOT.order[0];
      useStudent(ROOT.cur);
      had = true;
    } else {
      loadSeenFor("first");
      newDay();
    }
    return had;
  }
  function logAnswer(wid, ok, kind) {
    var h = hday(), t = today();
    h.a++;
    if (ok) h.r++;
    if (kind) {
      h.k = h.k || {};
      var kk = h.k[kind] || (h.k[kind] = [0, 0]);
      kk[0]++;
      if (ok) kk[1]++;
    }
    if (wid === "cod" && ok) {
      S.season = (S.season || 0) + 1;
      if (S.season === SEASON.goal) {
        S.coins += 25;
        setTimeout(function() {
          toast(SEASON.name + " goal reached! 25 coins.");
        }, 900);
      }
    }
    var w = h.w[wid] || (h.w[wid] = [0, 0]);
    w[0]++;
    if (ok) w[1]++;
    if (S.lastPlay !== t) {
      S.streak = S.lastPlay === dstr(new Date(Date.now() - 864e5)) ? S.streak + 1 : 1;
      S.lastPlay = t;
    }
    save();
  }
  function weekStats(st) {
    st = st || S;
    var days = lastDays(7), out = { days: 0, mins: 0, a: 0, r: 0, w: {} };
    days.forEach(function(k) {
      var h = (st.hist || {})[k];
      if (!h) return;
      if (h.a || h.s) out.days++;
      out.mins += Math.round((h.s || 0) / 60);
      out.a += h.a || 0;
      out.r += h.r || 0;
      Object.keys(h.w || {}).forEach(function(id) {
        var x = out.w[id] || (out.w[id] = [0, 0]);
        x[0] += h.w[id][0];
        x[1] += h.w[id][1];
      });
    });
    out.pct = out.a ? Math.round(out.r / out.a * 100) : 0;
    out.mocks = (st.mocks || []).filter(function(m) {
      return days.indexOf(m.d) >= 0;
    });
    out.rank = Object.keys(out.w).filter(function(id) {
      return out.w[id][0] >= 8 && W(id);
    }).map(function(id) {
      return { id, a: out.w[id][0], pct: Math.round(out.w[id][1] / out.w[id][0] * 100) };
    }).sort(function(x, y) {
      return y.pct - x.pct;
    });
    return out;
  }
  function weekNarrative(w) {
    var nm = (S.name || "Your hero").replace(/[<>&]/g, "");
    if (!w.days) return nm + " has not trained this week. A ten minute session tomorrow restarts the habit, and the streak forgives one missed week.";
    var t = nm + " trained on " + w.days + " of the last 7 days, " + w.mins + " minutes in all, and answered " + w.a + " questions at " + w.pct + " percent.";
    if (w.pct >= 85) t += " That accuracy at this volume is the pattern of a child who finds the work easy; the ladder will keep reaching higher to stay interesting.";
    else if (w.pct >= 70) t += " That is the healthy working range: hard enough to grow, comfortable enough to come back tomorrow.";
    else if (w.a > 0) t += " Accuracy below seventy usually means the ladder is running a step hot, which is fine for short bursts and worth watching over a month.";
    if (w.rank.length >= 2) t += " Strongest area this week: " + W(w.rank[0].id).name + " at " + w.rank[0].pct + " percent. The one to feed: " + W(w.rank[w.rank.length - 1].id).name + " at " + w.rank[w.rank.length - 1].pct + " percent.";
    if (w.mocks.length) t += " " + (w.mocks.length === 1 ? "One rehearsal" : w.mocks.length + " rehearsals") + " this week, most recently " + w.mocks[w.mocks.length - 1].pct + " percent.";
    return t;
  }
  function pwHead(title) {
    return "<header><b>THE GIFTED LEAGUE</b><h1>" + title + "</h1><p>" + (S.name || "Student").replace(/[<>&]/g, "") + " · " + CLASSES[S.grade] + ", " + GRADE[S.grade].toLowerCase() + " · week ending " + (/* @__PURE__ */ new Date()).toLocaleDateString() + "</p></header>";
  }
  function printNow(html) {
    $("printArea").innerHTML = html;
    setTimeout(function() {
      try {
        if (HOST.glPrint) HOST.glPrint.postMessage({});
        else window.print();
      } catch (e) {
      }
    }, 80);
  }
  function weeklyHTML() {
    var w = weekStats();
    return pwHead("Weekly hero report") + '<table class="pwtab"><tbody>' + [["Days trained", w.days + " of 7"], ["Minutes", w.mins], ["Questions answered", w.a], ["Answered right", w.pct + "%"], ["Current day streak", S.streak], ["Rehearsals this week", w.mocks.length]].map(function(r) {
      return "<tr><th>" + r[0] + "</th><td>" + r[1] + "</td></tr>";
    }).join("") + "</tbody></table><p>" + weekNarrative(w) + "</p>" + (w.rank.length ? '<table class="pwtab"><tbody>' + w.rank.map(function(x) {
      return "<tr><th>" + W(x.id).name + "</th><td>" + x.pct + "% of " + x.a + " questions</td></tr>";
    }).join("") + "</tbody></table>" : "") + '<p class="pwlegal">All figures counted on this device only and never transmitted. No app can guarantee a gifted placement; what daily training moves is the achievement side of every gifted pathway.</p>';
  }
  function sumDays(st, from, to) {
    var o = { a: 0, r: 0, s: 0, d: 0, w: {}, k: {} };
    for (var i = from; i < to; i++) {
      var h = (st.hist || {})[dstr(new Date(Date.now() - i * 864e5))];
      if (!h) continue;
      if (h.a || h.s) o.d++;
      o.a += h.a || 0;
      o.r += h.r || 0;
      o.s += h.s || 0;
      ["w", "k"].forEach(function(p) {
        Object.keys(h[p] || {}).forEach(function(id) {
          var x = o[p][id] || (o[p][id] = [0, 0]);
          x[0] += h[p][id][0];
          x[1] += h[p][id][1];
        });
      });
    }
    return o;
  }
  function pct(x) {
    return Math.round(x[1] / x[0] * 100);
  }
  function progressStats() {
    var weeks = [];
    for (var i = 7; i >= 0; i--) {
      var w = sumDays(S, i * 7, i * 7 + 7);
      weeks.push({ ago: i, a: w.a, pct: w.a ? pct([w.a, w.r]) : null, days: w.d });
    }
    var now = sumDays(S, 0, 28), old = sumDays(S, 28, 56), all = sumDays(S, 0, 56);
    var worlds = WORLDS.filter(function(w2) {
      return w2.id !== "mix" && vis(w2);
    }).map(function(w2) {
      var n = now.w[w2.id], o = old.w[w2.id];
      return { name: w2.name, step: lvl(w2.id), a: n ? n[0] : 0, pct: n && n[0] >= 5 ? pct(n) : null, was: o && o[0] >= 5 ? pct(o) : null };
    });
    var kinds = Object.keys(all.k).filter(function(k) {
      return all.k[k][0] >= 5;
    }).map(function(k) {
      return { name: k, a: all.k[k][0], pct: pct(all.k[k]) };
    }).sort(function(x, y) {
      return y.pct - x.pct || y.a - x.a;
    });
    var strong = kinds.filter(function(k) {
      return k.pct >= 80;
    }).slice(0, 5), work = kinds.filter(function(k) {
      return k.pct < 80;
    }).slice(-5).reverse();
    return { weeks, worlds, strong, work, kinds, total: all };
  }
  function weekChart(p) {
    var top = Math.max.apply(null, p.weeks.map(function(w) {
      return w.a;
    })) || 1, bw = 34, gap = 8, H = 86, h = "";
    p.weeks.forEach(function(w, i) {
      var x = i * (bw + gap) + 2, bh = w.a ? Math.max(3, Math.round(w.a / top * H)) : 0, y = H + 16 - bh;
      h += (bh ? '<rect x="' + x + '" y="' + y + '" width="' + bw + '" height="' + bh + '" rx="4" fill="#2A62F2"/>' : "") + '<text x="' + (x + bw / 2) + '" y="' + (y - 4) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#14224A">' + w.a + '</text><text x="' + (x + bw / 2) + '" y="' + (H + 31) + '" text-anchor="middle" font-size="11" fill="#4A5A80">' + (w.pct === null ? "–" : w.pct + "%") + '</text><text x="' + (x + bw / 2) + '" y="' + (H + 46) + '" text-anchor="middle" font-size="10" fill="#4A5A80">' + (w.ago === 0 ? "now" : w.ago + " wk") + "</text>";
    });
    return '<svg class="wkchart" viewBox="0 0 ' + (8 * (bw + gap) - gap + 4) + " " + (H + 50) + '" role="img" aria-label="Questions answered in each of the last eight weeks, oldest first: ' + p.weeks.map(function(w) {
      return w.a;
    }).join(", ") + '"><line x1="0" x2="' + (8 * (bw + gap) - gap + 4) + '" y1="' + (H + 16.5) + '" y2="' + (H + 16.5) + '" stroke="#C3D0EA"/>' + h + "</svg>";
  }
  function kindList(list) {
    return list.map(function(k) {
      return "<li><b>" + k.name + "</b> " + k.pct + "% of " + k.a + "</li>";
    }).join("");
  }
  function progressCard() {
    var p = progressStats();
    if (!p.total.a) return '<p class="prnote">The report fills in after the first round of training.</p>';
    return '<div class="prcard"><p class="prcap">Questions each week, with the share answered right</p>' + weekChart(p) + (p.kinds.length ? (p.strong.length ? "<h3>Strongest question types</h3><ul>" + kindList(p.strong) + "</ul>" : "") + (p.work.length ? "<h3>Worth practicing</h3><ul>" + kindList(p.work) + "</ul>" : "") : '<p class="prnote">Question types appear once a type has been asked five times.</p>') + "</div>";
  }
  function progressHTML() {
    var p = progressStats();
    return pwHead("Progress report").replace("week ending", "") + "<h2>Practice, last eight weeks</h2>" + weekChart(p) + '<p class="pwhow">Bars show questions answered each week. The percentage is the share answered right on the first try.</p><h2>By world</h2><table class="pwtab pwgrp"><thead><tr><th>World</th><th>Step now</th><th>Last 4 weeks</th><th>4 weeks before</th><th>Questions</th></tr></thead><tbody>' + p.worlds.map(function(w) {
      return "<tr><td>" + w.name + "</td><td>" + w.step + " of 3</td><td>" + (w.pct === null ? "Too few" : w.pct + "%") + "</td><td>" + (w.was === null ? "Too few" : w.was + "%") + "</td><td>" + w.a + "</td></tr>";
    }).join("") + "</tbody></table><h2>By type of question</h2>" + (p.kinds.length ? '<table class="pwtab pwgrp"><thead><tr><th>Type</th><th>Right</th><th>Asked</th></tr></thead><tbody>' + p.kinds.map(function(k) {
      return "<tr><td>" + k.name + "</td><td>" + k.pct + "%</td><td>" + k.a + "</td></tr>";
    }).join("") + "</tbody></table>" : "<p>No type has been asked five times yet.</p>") + (p.work.length ? "<p>Worth practicing next: " + p.work.slice(0, 3).map(function(k) {
      return k.name.toLowerCase();
    }).join(", ") + ".</p>" : "") + '<p class="pwlegal">A step going up can lower accuracy for a while, because the questions get harder. All figures were counted on this device and never transmitted. No app can guarantee a gifted placement.</p>';
  }
  function groupHTML() {
    stash();
    var rows = usable().map(function(id) {
      var st = ROOT.students[id], w = weekStats(st), a = 0, r = 0, sec = 0, days = 0;
      Object.keys(st.hist || {}).forEach(function(k) {
        var h = st.hist[k];
        a += h.a || 0;
        r += h.r || 0;
        sec += h.s || 0;
        if (h.a || h.s) days++;
      });
      return { nm: String(st.name).replace(/[<>&]/g, ""), grade: GRADE[st.grade], days, mins: Math.round(sec / 60), a, r, pct: a ? Math.round(r / a * 100) : 0, wk: w.days + (w.days === 1 ? " day, " : " days, ") + w.mins + " min", mocks: (st.mocks || []).length };
    }).sort(function(x, y) {
      return x.nm.localeCompare(y.nm);
    });
    var tot = rows.reduce(function(o, x) {
      return { a: o.a + x.a, r: o.r + x.r, mins: o.mins + x.mins };
    }, { a: 0, r: 0, mins: 0 });
    return "<header><b>THE GIFTED LEAGUE</b><h1>Group progress report</h1><p>" + rows.length + " student" + (rows.length === 1 ? "" : "s") + " · " + (/* @__PURE__ */ new Date()).toLocaleDateString() + '</p></header><table class="pwtab pwgrp"><thead><tr>' + ["Student", "Grade", "Days", "Minutes", "Questions", "Right", "This week", "Rehearsals"].map(function(h) {
      return "<th>" + h + "</th>";
    }).join("") + "</tr></thead><tbody>" + rows.map(function(x) {
      return "<tr>" + [x.nm, x.grade, x.days, x.mins, x.a, x.pct + "%", x.wk, x.mocks].map(function(c) {
        return "<td>" + c + "</td>";
      }).join("") + "</tr>";
    }).join("") + "</tbody><tfoot><tr>" + ["Group total", "", "", tot.mins, tot.a, (tot.a ? Math.round(tot.r / tot.a * 100) : 0) + "%", "", ""].map(function(c) {
      return "<td>" + c + "</td>";
    }).join("") + '</tr></tfoot></table><p class="pwlegal"><b>Scope of this report:</b> it covers every student profile saved on this device. It is complete for a shared classroom tablet and for a family. It is not a district rollup: aggregating across many devices needs the licensed accounts service, and this report does not claim that coverage. No student data leaves the device; this page was generated locally.</p>';
  }
  function coachPlan() {
    var w = weekStats(), low = w.rank.slice().reverse(), ids = low.map(function(x) {
      return x.id;
    }), paid = S.plan !== "free";
    var fill = WORLDS.filter(function(x) {
      return x.id !== "mix" && x.id !== "cod" && ids.indexOf(x.id) < 0;
    }).sort(function(a2, b2) {
      return S.ws[a2.id] - S.ws[b2.id] || (w.w[a2.id] || [0])[0] - (w.w[b2.id] || [0])[0];
    });
    function slot(n) {
      if (low[n]) return { id: low[n].id, why: (low.length > 1 && n === 0 ? "Lowest accuracy this week: " : n === 1 ? "Second lowest this week: " : "This week: ") + low[n].pct + " percent over " + low[n].a + " questions.", pct: low[n].pct };
      var f = fill[n - low.length];
      return { id: f.id, why: "Little practice here this week, so it is the place with the most room to grow.", pct: 0 };
    }
    var a = slot(0), b = slot(1);
    if (low.length === 1) {
      b = { id: fill[0].id, why: "Little practice here this week, so it is the place with the most room to grow.", pct: 0 };
    }
    var strong = w.rank.length && w.rank[0].id !== a.id && w.rank[0].id !== b.id ? w.rank[0].id : WORLDS.filter(function(x) {
      return x.id !== "mix" && x.id !== "cod" && x.id !== a.id && x.id !== b.id;
    }).sort(function(x, y) {
      return S.ws[y.id] - S.ws[x.id];
    })[0].id;
    return [
      ["Day 1", W(a.id).name + ", two rounds at step " + lvl(a.id), a.why],
      ["Day 2", W(b.id).name + ", two rounds at step " + lvl(b.id), b.why],
      ["Day 3", "Mind Gym, one set, then one round of " + W(strong).name, "Reasoning puzzles keep the test formats familiar, and a strong world ends the day on a win."],
      ["Day 4", W(a.id).name + " again, two rounds" + (a.pct >= 70 && lvl(a.id) < 3 ? " at step " + (lvl(a.id) + 1) : " at the same step"), "A second visit in the same week is what makes new work stick."],
      ["Day 5", paid ? "Super Mix, then the Grand Prix" : "Super Mix, then the Grand Prix sprint", "Mixed questions check that the week carried over, and the race is the reward."]
    ];
  }
  function coachHTML() {
    return pwHead("Weekly coaching plan") + '<p class="pwhow">Five short sessions of about ten minutes each. Built from this week’s answers on this device.</p><table class="pwtab"><tbody>' + coachPlan().map(function(r) {
      return "<tr><th>" + r[0] + "</th><td><b>" + r[1] + "</b><br>" + r[2] + "</td></tr>";
    }).join("") + '</tbody></table><p class="pwlegal">The Gifted League is independent. It has no affiliation with any test publisher, school or school district.</p>';
  }
  var MOCK_SETS = {
    all: [
      { n: "Word Reasoning", k: ["vb", "vb", "read"], c: 4, say: "Part one: word reasoning. Listen to each one, then pick the best answer." },
      { n: "Number Reasoning", k: ["num", "num", "math"], c: 4, say: "Part two: number reasoning. Take your time and think it through." },
      { n: "Picture Reasoning", k: ["mx", "ser", "odd", "fold"], c: 5, say: "Part three: picture reasoning. Look carefully at every picture." },
      { n: "What You Know", k: ["math", "read"], c: 3, say: "Last part: what you know. These are the questions you train on every day." }
    ],
    cogat: [{ n: "Verbal Battery", k: ["vb", "vb", "read"], c: 5, say: "Verbal battery. Listen to each one, then pick the best answer." }, { n: "Quantitative Battery", k: ["num", "num", "math"], c: 5, say: "Quantitative battery. Take your time and think it through." }, { n: "Nonverbal Battery", k: ["mx", "ser", "odd", "fold"], c: 6, say: "Nonverbal battery. Look carefully at every picture." }],
    olsat: [{ n: "Verbal Reasoning", k: ["vb", "vb", "vb", "read"], c: 6, say: "Verbal reasoning. Listen closely, then pick the best answer." }, { n: "Figural Reasoning", k: ["mx", "ser", "odd"], c: 5, say: "Figural reasoning. Find the rule the pictures follow." }, { n: "Quantitative Reasoning", k: ["num", "num", "math"], c: 5, say: "Quantitative reasoning. Think about how the numbers change." }],
    nnat: [{ n: "Pattern Completion", k: ["mx", "odd"], c: 6, say: "Pattern completion. Find the piece that finishes the pattern." }, { n: "Serial Reasoning", k: ["ser"], c: 5, say: "Serial reasoning. Work out what comes next." }, { n: "Spatial Visualization", k: ["fold", "fold", "mx"], c: 5, say: "Spatial visualization. Picture the paper opening back up." }]
  };
  var MARKS = "CogAT®, OLSAT® and NNAT® are trademarks of their owners, who do not sponsor, endorse or take part in this app.";
  var mock = null;
  S.mocks = [];
  S.tmode = "all";
  function tmode() {
    return D.TEST_MODES[S.tmode] ? S.tmode : "all";
  }
  function subQ(sub, bump) {
    var w = pick(D.WORLDS.filter(function(x) {
      return x.sub === sub;
    }));
    return drawQ(w.id, Math.max(1, Math.min(3, lvl(w.id) + (bump || 0))));
  }
  function mockTotal() {
    return mock.plan.reduce(function(a, p) {
      return a + p.n;
    }, 0);
  }
  function mockPanel(title, html, label, fn) {
    var sq = $("sq");
    sq.classList.remove("golden", "answered");
    $("fb").classList.remove("on");
    round.cur = null;
    $("prompt").innerHTML = title;
    $("stem").innerHTML = html;
    $("stem").style.display = html ? "" : "none";
    $("hint").style.display = "none";
    $("qscroll").scrollTop = 0;
    var box = $("choices");
    box.className = "choices onecol mkact";
    box.innerHTML = "";
    var b = document.createElement("button");
    b.type = "button";
    b.className = "btn";
    b.textContent = label;
    b.addEventListener("click", fn);
    box.appendChild(b);
  }
  function mockStart() {
    var plan = MOCK_SETS[tmode()].map(function(sec) {
      var draw = [];
      for (var i = 0; i < sec.c; i++) draw.push(sec.k[i % sec.k.length]);
      return { name: sec.n, n: sec.c, say: sec.say, draw: shuffle(draw) };
    });
    mock = { s: 0, i: 0, n: 0, t0: Date.now(), plan, scores: plan.map(function() {
      return 0;
    }), mode: tmode() };
    round = { mock: true, w: "mock", mission: -1, n: 1, i: 0, right: 0, coins: 0, xp: 0, cur: null };
    go("q");
    $("sq").classList.add("mock");
    $("mkCount").textContent = "Mock test day";
    $("mkSection").textContent = plain(D.TEST_MODES[mock.mode].name) + " rehearsal";
    $("mkClock").textContent = "0:00";
    mock.tick = setInterval(function() {
      if (!mock) return;
      var t = Math.floor((Date.now() - mock.t0) / 1e3);
      $("mkClock").textContent = Math.floor(t / 60) + ":" + ("0" + t % 60).slice(-2);
    }, 1e3);
    var msg = "This is a practice run of test day. There are " + mockTotal() + " questions in " + plan.length + " parts. I will read each one to you. Nobody tells you the answers until the very end, just like the real test. There is no rush, and no timer can run out. If you are not sure, pick your best guess and keep going.";
    mockPanel("Take one big breath in, and let it out slowly.", '<p class="mknote">' + msg + "</p>", "I'm ready", function() {
      mock.t0 = Date.now();
      mockSection();
    });
    speak("Mock test day. Take one big breath in, and let it out slowly. " + msg.replace("This is a practice run of test day. ", ""));
  }
  function mockSection() {
    var p = mock.plan[mock.s];
    $("mkCount").textContent = "Question " + (mock.n + 1) + " of " + mockTotal();
    $("mkSection").textContent = p.name;
    mockPanel(p.name, "", "Start " + p.name.toLowerCase(), mockNext);
    speak(p.say);
  }
  function mockNext() {
    var p = mock.plan[mock.s];
    if (mock.i >= p.n) {
      mock.s++;
      mock.i = 0;
      if (mock.s >= mock.plan.length) return mockFinish();
      return mockSection();
    }
    $("mkCount").textContent = "Question " + (mock.n + 1) + " of " + mockTotal();
    $("mkSection").textContent = p.name;
    showQ();
  }
  function mockQ() {
    var p = mock.plan[mock.s], late = mock.i >= p.n - 2 ? 1 : 0, ty = p.draw[mock.i % p.draw.length], g = gnum();
    return ty === "read" ? subQ("read", late) : ty === "math" ? subQ("math", late) : adapt(D.mgMake(ty, Math.min(5, g + late)), "gym", true);
  }
  function mockPick(k) {
    var q = round.cur, els = [].slice.call($("choices").children);
    $("choices").classList.add("locked");
    els[k].classList.add("picked");
    if (k === q.a) mock.scores[mock.s]++;
    mock.i++;
    mock.n++;
    setTimeout(function() {
      if (mock) mockNext();
    }, 280);
  }
  function mockEnd() {
    if (mock) clearInterval(mock.tick);
    mock = null;
    $("sq").classList.remove("mock");
  }
  function mockFinish() {
    clearInterval(mock.tick);
    var mins = Math.max(1, Math.round((Date.now() - mock.t0) / 6e4)), got = mock.scores.reduce(function(a, b) {
      return a + b;
    }, 0), tot = mockTotal(), pct2 = Math.round(got / tot * 100);
    S.mocks = S.mocks.concat([{ pct: pct2, got, tot, mins, mode: mock.mode, d: today(), when: (/* @__PURE__ */ new Date()).toLocaleDateString() }]).slice(-10);
    save();
    var note = pct2 >= 85 ? "Sitting comfortably above the range most gifted screeners use for the achievement criterion. Keep the habit, and keep test day boring." : pct2 >= 70 ? "A strong rehearsal. The formats are familiar; steady daily training is what moves the last stretch." : pct2 >= 50 ? "A solid working rehearsal. Look at the weakest part above and spend the next two weeks there." : "Early days, and that is useful information rather than bad news. Short daily sessions in the weakest part above, and rehearse again in two weeks.";
    $("mkCount").textContent = "Rehearsal complete";
    $("mkClock").textContent = "";
    $("mkSection").textContent = "How it went";
    mockPanel("You finished all " + tot + " questions: <b>" + got + " right</b>.", '<dl class="mkrows">' + mock.plan.map(function(p, i) {
      return "<div><dt>" + p.name + "</dt><dd>" + mock.scores[i] + " of " + p.n + "</dd></div>";
    }).join("") + "<div><dt>Time taken</dt><dd>" + mins + ' min</dd></div></dl><p class="mknote"><b>For grown-ups:</b> ' + note + " No app can promise a placement, and this rehearsal does not predict one. What it does show is how your child handles a full sitting.</p>", "Back to home", function() {
      mockEnd();
      go("home");
    });
    speak("Rehearsal complete. You finished all " + tot + " questions.");
    if (pct2 >= 70) chime();
  }
  var PACKS = { gym: "Mind Gym practice pack", math: "Math practice pack", read: "Reading practice pack", mix: "Mixed practice pack" };
  function packItems(kind) {
    var mix = D.TEST_MODES[tmode()].mix, g = gnum(), out = [];
    for (var i = 0; i < 12; i++) {
      var q = null;
      try {
        q = kind === "gym" ? adapt(D.mgMake(mix[i % mix.length], g), "gym", true) : kind === "math" ? subQ("math") : kind === "read" ? subQ("read") : i % 3 === 0 ? adapt(D.mgMake(mix[i % mix.length], g), "gym", true) : subQ(i % 3 === 1 ? "math" : "read");
      } catch (e) {
      }
      if (q) out.push(q);
    }
    return out;
  }
  function packHTML(kind) {
    var items = packItems(kind), L = "ABCD", who = (S.name || "Student").replace(/[<>&]/g, "");
    var h = "<header><b>THE GIFTED LEAGUE</b><h1>" + PACKS[kind] + "</h1><p>" + who + " · " + GRADE[S.grade] + " · " + (/* @__PURE__ */ new Date()).toLocaleDateString() + " · " + items.length + " questions" + (kind === "gym" ? " · " + plain(D.TEST_MODES[tmode()].name) : "") + '</p></header><p class="pwhow">Work through these with a pencil. Answers are on the last page.</p>';
    items.forEach(function(q, i) {
      h += '<section class="pwq"><p><b>' + (i + 1) + ".</b> " + q.p + "</p>" + (q.stem ? '<div class="pwvis">' + q.stem + "</div>" : "") + "<ol>" + q.ch.map(function(c, j) {
        return "<li><b>" + L[j] + ".</b> " + c + "</li>";
      }).join("") + "</ol></section>";
    });
    h += '<section class="pwkey"><h2>Answer key</h2><ol>' + items.map(function(q, i) {
      return "<li><b>" + (i + 1) + ". " + L[q.a] + "</b> " + plain(q.why) + "</li>";
    }).join("") + '</ol><p class="pwlegal">' + (kind === "gym" && tmode() !== "all" ? MARKS + " " : "") + "The Gifted League is independent. It has no affiliation with any test publisher, school or school district.</p></section>";
    return h;
  }
  function printPack(kind) {
    printNow(packHTML(kind));
  }
  var round = null, lockUntil = 0, idle = null, raceGL = null;
  var BOSSES = { cod: "🦀", num: "🤖", ops: "🦖", pat: "👾", shp: "🐙", mea: "🦂", snd: "🦇", phn: "🐍", sgt: "🐢", voc: "🦉", sto: "🐉" };
  function startRound(w, mission, step, boss) {
    mockEnd();
    if (timeUp() && !(mission >= 0 && !S.missions[mission].done)) {
      go("recharge");
      return;
    }
    round = { w, mission: mission >= 0 ? mission : -1, n: 8, i: 0, hi: 0, right: 0, hits: 0, boss: !!boss, coins: 0, xp: 0, step: step || 0, cur: null, types: w === "gym" ? shuffle(D.TEST_MODES.all.mix.slice()) : null };
    S.rested = false;
    $("sq").classList.toggle("boss", !!boss);
    go("q");
    showQ();
  }
  function nextQ() {
    var q;
    if (round.mock) return mockQ();
    if (round.w === "gym") {
      var gt = round.types[round.i % round.types.length], gq = D.mgMake(gt, gnum());
      gq.ty = gt;
      q = adapt(gq, "gym", true);
    } else {
      var wid = round.w === "mix" ? pick(D.WORLDS).id : round.w, base = lvl(wid), L = round.boss ? Math.min(3, base + 1) : round.step || (rnd(1, 5) <= 2 ? Math.min(3, base + 1) : base);
      q = drawQ(wid, L);
    }
    q.gold = !round.boss && Math.random() < 0.12;
    return q;
  }
  $("play").addEventListener("click", function() {
    if (allDone() && !S.chest) {
      openChest();
      return;
    }
    var n = nextMission();
    if (n >= 0) startRound(S.missions[n].w, n);
    else startRound("mix", -1);
  });
  $("gym").addEventListener("click", function() {
    startRound("gym", -1);
  });
  $("quit").addEventListener("click", function() {
    clearTimeout(idle);
    mockEnd();
    $("sq").classList.remove("boss");
    go("home");
  });
  function usableQ(q) {
    return !!q && q.a >= 0 && q.a < q.ch.length && q.ch.length > 1 && q.ch.every(function(c) {
      return /<(svg|img)/i.test(c) || String(c).replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim() !== "";
    });
  }
  function safeQ() {
    for (var i = 0; i < 10; i++) {
      try {
        var q = nextQ();
        if (round.mock || usableQ(q)) return q;
      } catch (e) {
        if (round.mock) throw e;
      }
    }
    round.w = "ops";
    return nextQ();
  }
  function placeQ() {
    var sc = $("qscroll"), sq = $("sq");
    if (!round || !round.cur || phone.dataset.s !== "q") return;
    if (sq.classList.contains("answered")) return;
    sq.classList.remove("roomy");
    sc.style.paddingTop = "";
    var kids = [].slice.call(sc.children), base = parseFloat(getComputedStyle(sc).paddingTop) || 0;
    function free() {
      var end = 0;
      kids.forEach(function(e) {
        if (e.offsetHeight) end = Math.max(end, e.offsetTop - sc.offsetTop + e.offsetHeight);
      });
      return sc.clientHeight - end - base;
    }
    if (free() > 170) sq.classList.add("roomy");
    var f = free();
    if (f > 40) sc.style.paddingTop = Math.round(base + f * (phone.dataset.form === "wide" ? 0.36 : 0.3)) + "px";
  }
  window.__placeQ = placeQ;
  function showQ() {
    var q = round.cur = safeQ(), box = $("choices");
    round.again = false;
    $("hint").classList.remove("retry");
    $("hint").textContent = "Tap the speaker on a choice to hear it.";
    $("fb").classList.remove("on");
    box.classList.remove("locked");
    $("sq").classList.toggle("golden", !!q.gold || !!round.boss);
    $("sq").classList.remove("answered");
    $("goldTxt").textContent = round.boss ? W(round.w).name + " boss battle " + (BOSSES[round.w] || "") : "Golden question! Triple coins.";
    $("bossHp").innerHTML = round.boss ? [0, 1, 2, 3, 4].map(function(h) {
      return '<i class="' + (h < round.hits ? "gone" : "") + '"></i>';
    }).join("") : "";
    $("prompt").innerHTML = q.p;
    $("stem").innerHTML = q.stem;
    $("stem").style.display = q.stem ? "" : "none";
    box.innerHTML = "";
    $("qCoins").textContent = S.coins;
    $("qscroll").style.paddingBottom = "";
    $("qscroll").scrollTop = 0;
    $("pips").innerHTML = Array.apply(null, Array(round.n)).map(function(_, k) {
      return '<i class="' + (k < round.i ? "did" : k === round.i ? "now" : "") + '"></i>';
    }).join("");
    var wordy = !q.html && !q.numeric && !q.silent && !round.mock;
    box.className = "choices" + (q.long ? " onecol" : "") + (q.html ? " pics" : "");
    $("hint").style.display = wordy && q.ch.length > 2 ? "" : "none";
    q.ch.forEach(function(c, k) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "ch";
      b.innerHTML = '<span class="lab">' + c + "</span>" + OK + NO;
      b.setAttribute("aria-label", "Choice " + (k + 1) + ": " + q.say[k]);
      b.addEventListener("click", function() {
        answer(k);
      });
      if (wordy) {
        var s = document.createElement("span");
        s.className = "spk";
        s.innerHTML = SPK;
        s.setAttribute("role", "button");
        s.setAttribute("aria-label", "Hear " + q.say[k]);
        s.addEventListener("click", function(e) {
          e.stopPropagation();
          speak(q.say[k]);
        });
        b.appendChild(s);
        b.classList.add("hasspk");
      }
      box.appendChild(b);
    });
    placeQ();
    var qi = round.i;
    setTimeout(function() {
      if (phone.dataset.s === "q" && round && round.i === qi && !$("fb").classList.contains("on")) speak(q.read);
    }, 450);
    clearTimeout(idle);
    idle = setTimeout(function() {
      var s = $("say");
      s.classList.remove("nudge");
      void s.offsetWidth;
      s.classList.add("nudge");
    }, 7e3);
  }
  $("say").addEventListener("click", function() {
    speak(round.cur.read);
  });
  $("sayWhy").addEventListener("click", function() {
    speak([$("fbH").textContent, $("fbP").textContent]);
  });
  function answer(k) {
    var now = Date.now();
    if (now < lockUntil) return;
    lockUntil = now + 400;
    clearTimeout(idle);
    if (round.mock) return mockPick(k);
    var q = round.cur, els = [].slice.call($("choices").children), bust = $("bust");
    if (els[k].disabled) return;
    if (round.again) return secondTry(k, q, els, bust);
    $("choices").classList.add("locked");
    $("hint").style.display = "none";
    bust.classList.remove("yay", "hm");
    void bust.offsetWidth;
    S.answered++;
    logAnswer(q.wid, k === q.a, q.kind);
    if (q.wid !== "gym" && !round.boss) {
      var mv = D.ladderRecord(q.wid, k === q.a);
      if (mv === "up") S.lv[q.wid] = Math.min(3, lvl(q.wid) + 1);
      else if (mv === "down") S.lv[q.wid] = Math.max(1, lvl(q.wid) - 1);
    }
    if (k === q.a) {
      var c = q.gold ? 3 : 1, xg = round.boss ? 15 : 10;
      round.right++;
      if ((q.L || 1) >= 2) round.hi++;
      round.coins += c;
      round.xp += xg;
      S.correct++;
      S.coins += c;
      S.xp += xg;
      if (round.boss) {
        round.hits++;
        sfx.hit();
        var hp = $("bossHp").children[round.hits - 1];
        if (hp) hp.className = "gone";
      }
      els.forEach(function(e, j) {
        e.classList.add(j === k ? "right" : "dim");
      });
      bust.classList.add("yay");
      chime();
      fly(els[k]);
      burst(els[k]);
      $("fbH").textContent = pick(PRAISE);
      $("next").textContent = "Next";
    } else if (els.length > 2) {
      sfx.wrong();
      round.again = true;
      els[k].classList.add("wrong");
      els[k].disabled = true;
      bust.classList.add("hm");
      $("hint").textContent = "Not that one. Try once more.";
      $("hint").classList.add("retry");
      $("hint").style.display = "";
      speak("Not that one. Try once more.");
      setTimeout(function() {
        if (round && round.cur === q && round.again) $("choices").classList.remove("locked");
      }, 650);
      return;
    } else {
      sfx.wrong();
      els[k].classList.add("wrong");
      els[q.a].classList.add("show");
      els.forEach(function(e, j) {
        if (j !== k && j !== q.a) e.classList.add("dim");
      });
      bust.classList.add("hm");
      $("fbH").textContent = pick(ENCOURAGE);
      $("next").textContent = "Got it";
    }
    explain(q, els, k === q.a);
  }
  function secondTry(k, q, els, bust) {
    $("choices").classList.add("locked");
    round.again = false;
    $("hint").style.display = "none";
    bust.classList.remove("yay", "hm");
    void bust.offsetWidth;
    if (k === q.a) {
      S.xp += 3;
      round.xp += 3;
      els.forEach(function(e, j) {
        e.classList.add(j === k ? "right" : "dim");
      });
      els.forEach(function(e) {
        if (e.disabled) e.classList.remove("dim");
      });
      bust.classList.add("yay");
      chime();
      burst(els[k]);
      $("fbH").textContent = "You fixed it!";
      $("next").textContent = "Next";
    } else {
      sfx.wrong();
      els[k].classList.add("wrong");
      els[q.a].classList.add("show");
      els.forEach(function(e, j) {
        if (j !== k && j !== q.a && !e.disabled) e.classList.add("dim");
      });
      bust.classList.add("hm");
      $("fbH").textContent = pick(ENCOURAGE);
      $("next").textContent = "Got it";
    }
    save();
    explain(q, els, k === q.a);
  }
  function explain(q, els, ok) {
    $("fbP").textContent = plain(q.why);
    $("fbP").style.display = q.why ? "" : "none";
    setTimeout(function() {
      $("fb").classList.add("on");
      $("sq").classList.add("answered");
      speak([$("fbH").textContent, plain(q.why)]);
      setTimeout(function() {
        var sc = $("qscroll");
        sc.style.paddingBottom = $("fb").offsetHeight + 80 + "px";
        var k2 = phone.getBoundingClientRect().width / phone.offsetWidth, r = els[q.a].getBoundingClientRect(), o = sc.getBoundingClientRect(), top = (r.top - o.top) / k2 + sc.scrollTop, fbEl = $("fb"), gap = Math.max(0, parseFloat(getComputedStyle(fbEl).bottom) || 0), vis2 = sc.clientHeight - fbEl.offsetHeight - gap, hgt = r.height / k2;
        if (top >= sc.scrollTop && top + hgt + 8 <= sc.scrollTop + vis2) return;
        sc.scrollTop = Math.max(0, top - Math.max(8, (vis2 - hgt) / 2));
      }, 280);
    }, ok ? 560 : 420);
  }
  function rel(el) {
    var a = el.getBoundingClientRect(), p = phone.getBoundingClientRect(), sc = p.width / phone.offsetWidth;
    return { x: (a.left + a.width / 2 - p.left) / sc, y: (a.top + a.height / 2 - p.top) / sc };
  }
  function fly(from) {
    if (RM) {
      $("qCoins").textContent = S.coins;
      return;
    }
    var a = rel(from), b = rel($("qCoins"));
    var s = document.createElement("i");
    s.className = "ci fly";
    s.style.cssText = "position:absolute;width:30px;height:30px;left:" + (a.x - 15) + "px;top:" + (a.y - 15) + "px";
    phone.appendChild(s);
    s.animate([{ transform: "translate(0,0) scale(.4)", opacity: 0 }, { transform: "translate(0,-30px) scale(1.4)", opacity: 1, offset: 0.3 }, { transform: "translate(" + (b.x - a.x) + "px," + (b.y - a.y) + "px) scale(.7)", opacity: 1 }], { duration: 500, easing: "cubic-bezier(.45,0,.3,1)" }).finished.then(function() {
      s.remove();
      $("qCoins").textContent = S.coins;
    });
  }
  function burst(from) {
    if (RM) return;
    var a = rel(from), s = document.createElement("div");
    s.className = "burst";
    s.textContent = pick(BURST);
    s.style.left = a.x - 50 + "px";
    s.style.top = Math.max(8, a.y - 70) + "px";
    phone.appendChild(s);
    s.animate([{ transform: "scale(.3) rotate(-8deg)", opacity: 0 }, { transform: "scale(1.15) rotate(-8deg)", opacity: 1, offset: 0.35 }, { transform: "scale(1) rotate(-8deg)", opacity: 1, offset: 0.75 }, { transform: "scale(1) translateY(-14px) rotate(-8deg)", opacity: 0 }], { duration: 900, easing: "cubic-bezier(.2,.8,.2,1)" }).finished.then(function() {
      s.remove();
    });
  }
  $("next").addEventListener("click", function() {
    round.i++;
    if (round.i < round.n && !(round.boss && round.hits >= 5)) showQ();
    else finish();
  });
  function finish() {
    var n = round.n, got = round.right >= 7 ? 3 : round.right >= 5 ? 2 : round.right >= 3 ? 1 : 0, before = rankOf(S.xp - round.xp);
    var won = round.boss && round.hits >= 5;
    if (round.boss) got = 0;
    if (got === 3 && round.w !== "gym" && round.hi < 5) got = 2;
    if (round.right >= 6 && !round.boss) {
      S.coins += 5;
      round.coins += 5;
    }
    if (got === 3 && round.w !== "gym" && round.w !== "mix") S.medals["w-" + round.w] = 1;
    round.pack = round.boss ? won : got >= 1 || Math.random() < 0.2;
    round.packMin = won ? "epic" : null;
    if (won) S.crowns[round.w] = 1;
    $("sq").classList.remove("boss");
    $("donePack").textContent = round.pack ? "Open your card pack" : "Keep going";
    if (!round.boss) {
      S.xp += 20;
      round.xp += 20;
    }
    S.rounds++;
    if (round.w !== "gym") S.ws[round.w] = Math.max(S.ws[round.w], got);
    var pb = gridPips();
    if (round.mission >= 0) {
      var mm = S.missions[round.mission];
      mm.done = true;
      mm.stars = Math.max(mm.stars, got);
    }
    var r = rankOf(S.xp), nx = RANKS[r + 1];
    $("doneH").textContent = round.boss ? won ? "Boss beaten!" : "The boss got away" : r > before ? "New rank: " + RANKS[r][0] + "!" : round.mission >= 0 ? "Mission complete!" : "Round complete!";
    if (r > before) setTimeout(sfx.levelup, 1500);
    else if (won || got === 3) setTimeout(sfx.fanfare, 1500);
    $("gainCoins").textContent = "+" + round.coins;
    $("gainXp").textContent = "+" + round.xp + " XP";
    $("doneRank").textContent = RANKS[r][0];
    $("doneNextRank").textContent = nx ? nx[1] - S.xp + " XP to " + nx[0] : "Top rank";
    var pn = gridPips(), gh = "";
    for (var gi = 0; gi < 3; gi++) gh += '<i class="' + (gi < pn ? "on" : "") + (gi >= pb && gi < pn ? " new" : "") + '"></i>';
    $("gainGrid").innerHTML = FLAG.replace(/#fff/g, "#14224A").replace('fill="#14224A"/></svg>', 'fill="#FFC53D"/></svg>') + gh;
    $("gainGrid").setAttribute("aria-label", "Grand Prix starting grid " + pn + " of 3");
    $("doneFill").style.width = "0%";
    var sl = $("slots");
    sl.innerHTML = starRow(0);
    sl.style.visibility = round.boss ? "hidden" : "";
    go("done");
    if (stage) setTimeout(function() {
      stage.spin();
    }, 250);
    setTimeout(function() {
      $("doneFill").style.width = (nx ? Math.round((S.xp - RANKS[r][1]) / (nx[1] - RANKS[r][1]) * 100) : 100) + "%";
    }, 400);
    [].forEach.call(sl.children, function(sv, i) {
      if (i < got) setTimeout(function() {
        sv.setAttribute("class", "on");
        sfx.star(i);
      }, 500 + i * 300);
    });
    speak(round.boss ? [$("doneH").textContent, won ? "You earned the crown for this world." : "No harm done. Train a little more and try again."] : [$("doneH").textContent, ["Good practicing.", "One star earned.", "Two stars. Solid work.", "All three stars."][got] + " " + round.right + " out of " + n + " right." + (round.right >= 6 ? " Power surge, 5 extra coins." : "")]);
  }
  function dealPack(title, min, rowEl) {
    var row2 = rowEl || $("packRow");
    row2.innerHTML = "";
    sfx.chest();
    if (!rowEl) {
      $("packH").textContent = title || "Three cards for your album";
      speak("Three cards for your album.");
    }
    for (var i = 0; i < 3; i++) giveCard(drawCard(i === 0 ? min : null), row2);
    paint();
  }
  $("donePack").addEventListener("click", function() {
    if (round && !round.pack) return onward();
    dealPack(null, round && round.packMin);
    $("packNext").textContent = allDone() && !S.chest ? "Open the daily chest" : "Keep going";
    openSheet("sheetPack");
  });
  function onward() {
    closeSheets();
    if (allDone() && !S.chest) {
      go("home");
      openChest();
      return;
    }
    if (S.rounds % 3 === 0) {
      go("break");
      if (stage) setTimeout(function() {
        stage.cheer();
      }, 300);
      return;
    }
    keepGoing();
  }
  function keepGoing() {
    var n = nextMission();
    if (n >= 0) startRound(S.missions[n].w, n);
    else if (timeUp()) go("recharge");
    else startRound(round ? round.w : "mix", -1);
  }
  $("packNext").addEventListener("click", onward);
  $("packHome").addEventListener("click", function() {
    go("home");
  });
  $("doneHome").addEventListener("click", function() {
    go("home");
  });
  $("stretched").addEventListener("click", keepGoing);
  $("doneToday").addEventListener("click", function() {
    S.rested = true;
    go("home");
  });
  function openChest() {
    S.chest = true;
    dealPack(null, "rare", $("chestRow"));
    var gp3 = gridPips();
    $("chestP").textContent = "You finished today’s three. Here are three cards, one of them rare or better, and the Grand Prix is ready. You start " + ["third", "second", "first, with a rocket start"][gp3 - 1] + ".";
    paint();
    openSheet("sheetChest");
    sfx.chest();
    speak("The daily chest is open! " + $("chestP").textContent);
    if (stage) stage.cheer();
  }
  $("chestGo").addEventListener("click", function() {
    closeSheets();
    startRace();
  });
  $("chestHome").addEventListener("click", closeSheets);
  var race = null, raceIv = null, CRUISE = 12, BOOST_S = 2.6, FULL = 36, HALF = 18;
  var CUPS = ["Bronze", "Silver", "Gold", "Star"], THEMES = ["Cobalt Circuit", "Gold Dunes", "Emerald Grove", "Violet Starway"], RIVAL = ["", "Rex", "Ivy", "Nitro"];
  var SKY = ["linear-gradient(180deg,#3A70F7 0%,#8FB1FF 34%,#DCE8FF 56%)", "linear-gradient(180deg,#F2A93B 0%,#FFD98A 34%,#FBE7B5 56%)", "linear-gradient(180deg,#149A63 0%,#8FE0BB 34%,#CFF3E0 56%)", "linear-gradient(180deg,#24105E 0%,#5B2DB0 34%,#7A52D6 56%)"];
  S.cup = 0;
  S.cupRaces = 0;
  S.win = [];
  S.seen = {};
  S.bestStars = 0;
  S.rematch = false;
  function tier() {
    return S.plan === "advanced" ? 2 : S.plan === "pro" ? 1 : 0;
  }
  function ord(n) {
    return ["1st", "2nd", "3rd", "4th"][n - 1];
  }
  function opts3(r, n, extra) {
    var w = [], c = (extra || []).concat([r + 1, r - 1, r + 2, r - 2, r + 10, r - 10, r + 3]);
    c = shuffle(c.slice(0, (extra || []).length + 4)).concat(c);
    c.forEach(function(x) {
      if (x >= 0 && x !== r && w.indexOf(x) < 0 && w.length < n - 1) w.push(x);
    });
    return shuffle([r].concat(w));
  }
  function I(p, say, right, sig, n, extra) {
    return { p, say, right, opts: opts3(right, n, extra), sig };
  }
  var RQ = {
    flu: function(b, L, n) {
      var a, c, r, o;
      if (b === 0) {
        if (L === 0) {
          a = rnd(1, 4);
          c = rnd(1, 5 - a);
          return I(a + " + " + c + " = ?", "What is " + a + " plus " + c + "?", a + c, "add:" + [a, c].sort(), n);
        }
        if (L === 1) {
          if (rnd(0, 1)) {
            a = rnd(2, 5);
            c = rnd(1, a - 1);
            return I(a + " − " + c + " = ?", "What is " + a + " take away " + c + "?", a - c, "sub:" + a + "," + c, n);
          }
          a = rnd(1, 4);
          c = rnd(1, 5 - a);
          return I(a + " + " + c + " = ?", "What is " + a + " plus " + c + "?", a + c, "add:" + [a, c].sort(), n);
        }
        if (L === 2) {
          a = rnd(2, 8);
          c = rnd(1, 10 - a);
          return I(a + " + " + c + " = ?", "What is " + a + " plus " + c + "?", a + c, "add:" + [a, c].sort(), n);
        }
        c = rnd(4, 10);
        a = rnd(1, c - 1);
        return I("? + " + a + " = " + c, "What number plus " + a + " makes " + c + "?", c - a, "mad:" + a + "," + c, n);
      }
      if (b === 1) {
        if (L === 0) {
          if (rnd(0, 1)) {
            a = rnd(2, 8);
            c = rnd(1, 10 - a);
            return I(a + " + " + c + " = ?", "What is " + a + " plus " + c + "?", a + c, "add:" + [a, c].sort(), n);
          }
          a = rnd(4, 10);
          c = rnd(1, a - 1);
          return I(a + " − " + c + " = ?", "What is " + a + " take away " + c + "?", a - c, "sub:" + a + "," + c, n);
        }
        if (L === 1) {
          if (rnd(0, 1)) {
            a = rnd(11, 15);
            c = rnd(1, 19 - a);
            return I(a + " + " + c + " = ?", "What is " + a + " plus " + c + "?", a + c, "add:" + [a, c].sort(), n);
          }
          a = rnd(13, 19);
          c = rnd(1, a - 11);
          return I(a + " − " + c + " = ?", "What is " + a + " take away " + c + "?", a - c, "sub:" + a + "," + c, n);
        }
        if (L === 2) {
          if (rnd(0, 1)) {
            a = rnd(6, 9);
            c = rnd(11 - a > 2 ? 11 - a : 3, 9);
            return I(a + " + " + c + " = ?", "What is " + a + " plus " + c + "?", a + c, "add:" + [a, c].sort(), n);
          }
          a = rnd(11, 17);
          c = rnd(a - 9, 9);
          return I(a + " − " + c + " = ?", "What is " + a + " take away " + c + "?", a - c, "sub:" + a + "," + c, n);
        }
        a = rnd(13, 68);
        c = rnd(3, 9);
        return I(a + " + " + c + " = ?", "What is " + a + " plus " + c + "?", a + c, "add:" + [a, c].sort(), n);
      }
      if (b === 2) {
        if (L === 0) {
          if (rnd(0, 1)) {
            a = rnd(6, 12);
            c = rnd(3, 20 - a);
            return I(a + " + " + c + " = ?", "What is " + a + " plus " + c + "?", a + c, "add:" + [a, c].sort(), n);
          }
          a = rnd(11, 20);
          c = rnd(2, 9);
          return I(a + " − " + c + " = ?", "What is " + a + " take away " + c + "?", a - c, "sub:" + a + "," + c, n);
        }
        if (L === 1) {
          if (rnd(0, 1)) {
            a = 10 * rnd(2, 5) + rnd(1, 4);
            c = 10 * rnd(1, 3) + rnd(1, 5);
            return I(a + " + " + c + " = ?", "What is " + a + " plus " + c + "?", a + c, "add:" + [a, c].sort(), n);
          }
          a = 10 * rnd(5, 9) + rnd(5, 9);
          c = 10 * rnd(1, 3) + rnd(1, 4);
          return I(a + " − " + c + " = ?", "What is " + a + " take away " + c + "?", a - c, "sub:" + a + "," + c, n);
        }
        if (L === 2) {
          if (rnd(0, 1)) {
            a = 10 * rnd(2, 5) + rnd(5, 9);
            c = 10 * rnd(1, 3) + rnd(5, 9);
            return I(a + " + " + c + " = ?", "What is " + a + " plus " + c + "?", a + c, "add:" + [a, c].sort(), n);
          }
          a = 10 * rnd(5, 9) + rnd(1, 4);
          c = 10 * rnd(1, 3) + rnd(5, 9);
          return I(a + " − " + c + " = ?", "What is " + a + " take away " + c + "?", a - c, "sub:" + a + "," + c, n);
        }
        return RQ.bal(b, L, n);
      }
      if (L === 0) {
        a = pick([2, 3, 4, 5, 10]);
        c = rnd(2, 10);
        return I(a + " × " + c + " = ?", "What is " + a + " times " + c + "?", a * c, "mul:" + [a, c].sort(), n, [a * (c + 1), a * (c - 1)]);
      }
      if (L === 1) {
        a = rnd(3, 10);
        c = rnd(3, 10);
        if (rnd(0, 2)) return I(a + " × " + c + " = ?", "What is " + a + " times " + c + "?", a * c, "mul:" + [a, c].sort(), n, [a * (c + 1), a * (c - 1)]);
        return I(a * c + " ÷ " + a + " = ?", "What is " + a * c + " divided by " + a + "?", c, "div:" + a * c + "," + a, n);
      }
      if (L === 2) {
        a = rnd(6, 12);
        c = rnd(6, 12);
        if (rnd(0, 1)) return I(a + " × " + c + " = ?", "What is " + a + " times " + c + "?", a * c, "mul:" + [a, c].sort(), n, [a * (c + 1), a * (c - 1)]);
        return I("? × " + a + " = " + a * c, "What number times " + a + " makes " + a * c + "?", c, "mfa:" + a + "," + c, n);
      }
      a = rnd(3, 9);
      c = rnd(3, 9);
      o = rnd(2, 9);
      return I(a + " × " + c + " + " + o + " = ?", "What is " + a + " times " + c + ", plus " + o + "?", a * c + o, "mpl:" + [a, c].sort() + "," + o, n, [a * c, a * (c + 1) + o]);
    },
    cmp: function(b, L) {
      var x, y, ex, ey;
      if (b === 0) {
        var v = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, 3), mx = Math.max.apply(null, v);
        return { p: "Which is the biggest?", say: "Which number is the biggest?", right: mx, opts: v, sig: "cmp:" + v.slice().sort() };
      }
      var f = function() {
        var a, c;
        if (b === 3) {
          a = rnd(3, 9);
          c = rnd(3, 9);
          return [a + " × " + c, a * c, a + " times " + c];
        }
        var m = [0, 9, 25][b] + L * 4;
        a = rnd(3, m);
        c = rnd(2, Math.max(3, m - 2));
        return [a + " + " + c, a + c, a + " plus " + c];
      };
      x = f();
      y = f();
      while (x[0] === y[0]) y = f();
      var r = x[1] === y[1] ? "Same" : x[1] > y[1] ? x[0] : y[0];
      return { p: "Which is bigger?", say: "Which is bigger? " + x[2] + ". " + y[2] + ". Or are they the same?", right: r, opts: [x[0], y[0], "Same"], sig: "cmp:" + [x[0], y[0]].sort() };
    },
    pat: function(b, L, n) {
      var st = pick([[1, 2], [2, 5, 10], [2, 3, 5, 10], [3, 4, 6, 7, 9]][b]), up = !(L >= 2 && rnd(0, 1)), s = up ? st * rnd(1, 5) + (L >= 1 && b > 0 ? rnd(0, st - 1) : 0) : st * rnd(5, 9), seq2 = [s, up ? s + st : s - st, up ? s + 2 * st : s - 2 * st], r = up ? s + 3 * st : s - 3 * st;
      return I(seq2.join(", ") + ", ?", seq2.join(", ") + ". What comes next?", r, "pat:" + s + "," + (up ? st : -st), n, [r + st, r - 1]);
    },
    mis: function(b, L, n) {
      var a, c;
      if (b === 3) {
        a = rnd(3, 6 + L * 2);
        c = rnd(3, 9);
        return I("? × " + a + " = " + a * c, "What number times " + a + " makes " + a * c + "?", c, "mfa:" + a + "," + c, n);
      }
      if (b === 2 && L >= 1) {
        a = rnd(5, 9);
        c = rnd(8, 20);
        return I("? − " + a + " = " + c, "What number take away " + a + " leaves " + c + "?", a + c, "msu:" + a + "," + c, n);
      }
      c = rnd(4, [5, 10, 20][b] + L * 2);
      a = rnd(1, c - 1);
      return I("? + " + a + " = " + c, "What number plus " + a + " makes " + c + "?", c - a, "mad:" + a + "," + c, n);
    },
    fig: function(b, L, n) {
      var DR = ["pointing up", "pointing right", "pointing down", "pointing left"];
      if (rnd(0, 1)) {
        var r0 = pick([0, 90, 180, 270]), ra = (r0 + 270) % 360, o = shuffle([0, 90, 180, 270]).filter(function(x) {
          return x !== ra;
        }).slice(0, n - 1);
        o = shuffle([ra].concat(o));
        return { p: '<span class="rstem">' + [r0, r0 + 90, r0 + 180].map(function(r) {
          return shp("triangle", BLUE, r);
        }).join("") + "</span> next?", say: "Look at the triangle turning. Which one comes next?", right: ra, opts: o, html: function(r) {
          return shp("triangle", BLUE, r);
        }, lab: function(r) {
          return DR[r / 90];
        }, sig: "fig:rot" + r0 };
      }
      var ks = shuffle(["circle", "square", "triangle", "star"]), unit = pick([[0, 1], [0, 1, 1], [0, 0, 1]]), len = pick([4, 5]), seq2 = [], i;
      for (i = 0; i < len; i++) seq2.push(ks[unit[i % unit.length]]);
      var nx = ks[unit[len % unit.length]], oo = shuffle([nx].concat(ks.filter(function(k) {
        return k !== nx;
      }).slice(0, n - 1)));
      return { p: '<span class="rstem">' + seq2.map(function(k) {
        return shp(k);
      }).join("") + "</span> next?", say: "Look at the pattern. Which shape comes next?", right: nx, opts: oo, html: function(k) {
        return shp(k);
      }, lab: art, sig: "fig:rep" + ks.join("") + unit.join("") + len };
    },
    cls: function(b, L, n) {
      var ks = shuffle(["circle", "square", "triangle", "hexagon", "star"]), same = ks[0], odd = ks[1], sz = { L: 1, M: 0.74, S: 0.5 }, nm = { L: "a big ", M: "a middle-sized ", S: "a small " }, o = shuffle([odd].concat(["L", "M", "S"].slice(0, n - 1)));
      return { p: "Which one does not belong?", say: "Which one does not belong?", right: odd, opts: o, html: function(k) {
        return sz[k] ? shp(same, BLUE, 0, sz[k]) : shp(k);
      }, lab: function(k) {
        return sz[k] ? nm[k] + same : art(k);
      }, sig: "cls:" + same + odd };
    },
    wrd: function(b, L, n) {
      var a, c, t = pick(["ducks", "frogs", "birds", "kites"]);
      if (b === 3) {
        a = rnd(3, 6);
        c = rnd(3, 8);
        return I(a + " bags, " + c + " in each. How many?", a + " bags with " + c + " apples in each bag. How many apples in all?", a * c, "wrd:m" + [a, c].sort(), n, [a + c]);
      }
      if (rnd(0, 1)) {
        a = rnd(2, [3, 6, 14][b] + L * 2);
        c = rnd(1, [2, 4, 9][b] + L);
        return I(a + " " + t + ", " + c + " more. How many?", a + " " + t + ". " + c + (c === 1 ? " more comes" : " more come") + ". How many " + t + " now?", a + c, "wrd:a" + [a, c].sort(), n, [Math.abs(a - c)]);
      }
      a = rnd(4, [5, 10, 20][b] + L * 2);
      c = rnd(1, a - 1);
      return I(a + " " + t + ", " + c + (c === 1 ? " goes" : " go") + ". How many?", a + " " + t + ". " + c + (c === 1 ? " goes" : " go") + " away. How many are left?", a - c, "wrd:s" + a + "," + c, n, [a + c]);
    },
    ana: function(b, L, n) {
      var mul = b >= 2 && (L >= 2 || b === 3), k = mul ? rnd(2, b === 3 ? 4 : 2) : rnd(1, [2, 3, 5, 9][b]), v = shuffle(mul ? [2, 3, 4, 5, 6, 7, 8, 9] : [1, 2, 3, 4, 5, 6, 7, 8, 9]), x = Math.min(v[0], v[1]), z = Math.max(v[0], v[1]), y = v[2], f = function(q) {
        return mul ? q * k : q + k;
      };
      return I('<span class="rana">' + x + " → " + f(x) + " &nbsp; " + z + " → " + f(z) + " &nbsp; " + y + " → ?</span>", x + " turns into " + f(x) + ". " + z + " turns into " + f(z) + ". What does " + y + " turn into?", f(y), "ana:" + (mul ? "m" : "a") + k + "," + x + "," + z + "," + y, n, mul ? [y + k, f(y) + k] : [y * 2, f(y) + 1]);
    },
    fan: function(b, L, n) {
      var ks = shuffle(["circle", "square", "triangle", "star", "hexagon"]), x = ks[0], y = ks[1], o = shuffle(["YL", "YS", "XL"].concat(n > 3 ? ["XS"] : []));
      var h = function(k) {
        return shp(k[0] === "Y" ? y : x, BLUE, 0, k[1] === "L" ? 1 : 0.5);
      }, l = function(k) {
        return (k[1] === "L" ? "a big " : "a small ") + (k[0] === "Y" ? y : x);
      };
      return { p: '<span class="rstem">' + shp(x, BLUE, 0, 0.5) + "<i>is to</i>" + shp(x) + "<i>as</i>" + shp(y, BLUE, 0, 0.5) + "<i>is to ?</i></span>", say: "A small " + x + " is to a big " + x + ", as a small " + y + " is to what?", right: "YL", opts: o, html: h, lab: l, sig: "fan:" + x + y };
    },
    bal: function(b, L, n) {
      var a, c, d, r;
      if (b === 3) {
        c = pick([2, 3]);
        r = rnd(2, 5);
        a = rnd(2, 5);
        var m = a * c;
        return I(m + " × " + r + " = ? × " + r * c, m + " times " + r + ". What number times " + r * c + " makes the same?", a, "bal:m" + m + "," + r + "," + c, n, [m, r]);
      }
      var mx = [4, 9, 15][b];
      a = rnd(2, mx);
      c = rnd(1, mx);
      d = rnd(1, a + c - 1);
      r = a + c - d;
      return I(a + " + " + c + " = ? + " + d, a + " plus " + c + ". What number plus " + d + " makes the same?", r, "bal:" + a + "," + c + "," + d, n, [a + c, a + c + d]);
    }
  };
  function sprintItem() {
    var lv = LV(), a, b, r, p, sp, sig;
    if (lv === 0) {
      a = rnd(1, 4);
      b = rnd(1, 3);
      r = a + b;
      p = a + " + " + b;
      sp = a + " plus " + b;
      sig = "add:" + [a, b].sort();
    } else if (lv === 1) {
      if (rnd(0, 1)) {
        a = rnd(2, 8);
        b = rnd(1, 9 - a > 1 ? 9 - a : 2);
        r = a + b;
        p = a + " + " + b;
        sp = a + " plus " + b;
        sig = "add:" + [a, b].sort();
      } else {
        a = rnd(5, 10);
        b = rnd(1, 4);
        r = a - b;
        p = a + " − " + b;
        sp = a + " take away " + b;
        sig = "sub:" + a + "," + b;
      }
    } else if (lv === 2) {
      if (rnd(0, 1)) {
        a = rnd(6, 14);
        b = rnd(3, 9);
        r = a + b;
        p = a + " + " + b;
        sp = a + " plus " + b;
        sig = "add:" + [a, b].sort();
      } else {
        a = rnd(11, 20);
        b = rnd(2, 9);
        r = a - b;
        p = a + " − " + b;
        sp = a + " take away " + b;
        sig = "sub:" + a + "," + b;
      }
    } else {
      a = rnd(2, 9);
      b = rnd(2, 5 + S.grade - 3);
      r = a * b;
      p = a + " × " + b;
      sp = a + " times " + b;
      sig = "mul:" + [a, b].sort();
    }
    return { p: p + " = ?", say: "What is " + sp + "?", right: r, opts: opts3(r, 3), sig };
  }
  var LAPS = [null, [["flu", "flu", "flu", "cmp"], ["flu", "pat", "mis", "flu"], ["flu", "fig", "cls", "wrd"]], [["flu", "flu", "flu", "cmp"], ["flu", "pat", "mis", "flu"], ["flu", "fig", "cls", "wrd"], ["ana", "fan", "bal", "flu"]]];
  function compactQ(Q) {
    var t = plain(Q.text);
    return t.length <= 92 && !/passage/.test(Q.text) && Q.choices.length <= 4 && (Q.visual || "").length < 2600 && Q.choices.every(function(c) {
      return c.html ? String(c.label).length < 1800 : String(c.label).length <= 14;
    });
  }
  function raceLevel() {
    var t = race.tier, cup = S.cup || 0;
    if (!t) return [1, 1, 2, 2, 2, 3][race.qi] || 2;
    var base = [1, 2, 3, 3][race.lap] || 3;
    return Math.min(3, base + (cup >= 2 && race.lap < 2 ? 1 : 0));
  }
  function nextItem() {
    var L = raceLevel(), last = race.lap === race.laps - 1, g = gnum(), stretch = race.tier === 2 && last && g < 5 && (race.qi >= 2 || (S.cup || 0) >= 3) ? g + 1 : g, q = null;
    for (var tries = 0; tries < 40 && !q; tries++) {
      var sub = race.asked % 2 === 0 ? "math" : "read", pool = D.WORLDS.filter(function(w2) {
        return w2.sub === sub && w2.id !== "sto";
      }), w = pick(pool), Q;
      D.S.grade = stretch;
      try {
        Q = w.gen(L);
      } catch (e) {
        Q = null;
      }
      D.S.grade = g;
      if (!Q || !compactQ(Q) || D.seenToday(D.qKey(Q))) continue;
      q = adapt(Q, w.id);
      q.raw = Q;
    }
    if (!q) {
      q = adapt(D.genOps(1), "ops");
    }
    D.markSeen(D.qKey(q.raw || { text: q.p, choices: [] }));
    persistSeen();
    q.L = L;
    q.say = q.read;
    q.right = q.a;
    return q;
  }
  function raceSay(q) {
    return q.say;
  }
  function startRace(rematch) {
    if (!raceGL && window.GLRace) raceGL = GLRace($("raceCanvas"), stage ? stage.defs[S.hero] : null);
    else if (raceGL && stage) raceGL.setHero(stage.defs[S.hero]);
    var t = tier(), laps = t ? LAPS[t].length : 1, perLap = t ? 4 : 6, ncar = t === 1 ? 4 : 3, pips = gridPips(), slots = ncar === 4 ? [12, 8, 4, 0] : [10, 5, 0], mine = pips === 3 ? 0 : pips === 2 ? 1 : ncar - 1;
    var rest = [];
    for (var i = 0; i < ncar; i++) if (i !== mine) rest.push(i);
    var d = [slots[mine], 0, 0, 0];
    rest.forEach(function(sl, k) {
      d[k + 1] = slots[sl];
    });
    race = {
      tier: t,
      laps,
      perLap,
      total: laps * perLap,
      lap: 0,
      qi: 0,
      asked: 0,
      d,
      vis: [1, 1, 1, ncar === 4 ? 1 : 0],
      b: [null, null, null, null],
      gains: t === 1 ? [32, 26, 15] : t === 2 ? [32, 17, 27] : [27, 14, 0],
      cur: null,
      tried: false,
      first: 0,
      second: 0,
      phase: "count",
      finish: null,
      slow: 1,
      pips,
      fx: 0,
      over: false,
      sigs: {},
      rematch: !!rematch,
      speed: 0,
      themes: t === 2 ? [0, 1, 2, 3] : t === 1 ? [0, 1, 2, 3].map(function(x) {
        return (x + (/* @__PURE__ */ new Date()).getDate()) % 4;
      }).slice(0, 3) : [0]
    };
    $("confetti").innerHTML = "";
    $("raceOver").classList.remove("on");
    $("raceQ").classList.remove("asking");
    $("racePrompt").textContent = "Get ready";
    $("raceCh").innerHTML = "";
    $("raceVis").innerHTML = "";
    $("raceVis").style.display = "none";
    $("raceStars").textContent = "0";
    phone.querySelector(".s-race").classList.toggle("nogl", !raceGL);
    phone.querySelector(".s-race").classList.toggle("multi", laps > 1);
    setTheme(0);
    go("race");
    pushState();
    if (raceGL) raceGL.pause(false);
    clearInterval(raceIv);
    var last = Date.now();
    raceIv = setInterval(function() {
      var now = Date.now(), dt = Math.min(0.1, (now - last) / 1e3);
      last = now;
      if (phone.dataset.s !== "race") {
        clearInterval(raceIv);
        return;
      }
      tick(dt);
    }, 33);
    lights();
  }
  function setTheme(lap) {
    var th = race.themes[lap];
    phone.querySelector(".s-race").style.background = SKY[th];
    if (raceGL) raceGL.setTheme(th);
    $("lapLab").textContent = race.laps > 1 ? "Lap " + (lap + 1) + " of " + race.laps : "";
  }
  function lights() {
    var n = 3, sub = race.tier ? "<p>" + CUPS[S.cup] + " Cup, " + race.laps + " laps</p>" : "";
    function show() {
      $("raceOverIn").innerHTML = '<div class="lights">' + [3, 2, 1].map(function(k) {
        return '<i class="' + (k >= n ? "on" : "") + '"></i>';
      }).join("") + '</div><div class="big">' + (n > 0 ? n : "Go!") + "</div>" + sub;
    }
    $("raceOver").className = "rover on count";
    show();
    speak("Three");
    sfx.beep(440);
    var iv = setInterval(function() {
      n--;
      show();
      speak(["Go!", "One", "Two"][n] || "");
      sfx.beep(n <= 0 ? 880 : 440);
      if (n <= 0) {
        clearInterval(iv);
        musicStart(0);
        setTimeout(function() {
          $("raceOver").className = "rover";
        }, 500);
        race.phase = "run";
        if (race.pips === 3) boost(0, 12, 1.4);
        $("racePrompt").textContent = race.pips === 3 ? "Rocket start!" : "Go!";
        setTimeout(ask, 1700);
      }
    }, RM ? 900 : 1e3);
  }
  function boost(k, gain, dur) {
    race.b[k] = { left: dur || BOOST_S, rate: gain / (dur || BOOST_S) };
  }
  function ask() {
    if (!race || race.over || phone.dataset.s !== "race") return;
    race.tried = false;
    race.asked++;
    race.duel = race.tier > 0 && race.lap === 1 && race.qi === 0;
    var q, box = $("raceCh"), lim = phone.dataset.form === "wide" ? 400 : 440;
    for (var n = 0; n < 7; n++) {
      q = nextItem();
      $("racePrompt").innerHTML = (race.duel ? '<em class="duel">Duel with ' + RIVAL[1] + "! Double boost</em>" : "") + q.p;
      $("raceVis").innerHTML = q.stem;
      $("raceVis").style.display = q.stem ? "" : "none";
      var short = q.html || q.ch.every(function(c) {
        return plain(c).length <= 5;
      });
      box.innerHTML = "";
      box.className = "rch n" + q.ch.length + (short ? " row" : " grid") + (q.html ? " pics" : "");
      q.ch.forEach(function(c, k) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "ch";
        b.innerHTML = c;
        b.setAttribute("aria-label", q.say[k]);
        b._v = k;
        b.addEventListener("click", function() {
          raceAnswer(b, k);
        });
        box.appendChild(b);
      });
      $("raceQ").classList.add("asking");
      if ($("raceQ").offsetHeight <= lim) break;
    }
    race.cur = q;
    speak([race.duel ? "Duel with " + RIVAL[1] + "!" : "", q.say]);
  }
  $("raceSay").addEventListener("click", function() {
    if (race && race.cur) speak(race.cur.say);
  });
  $("raceQuit").addEventListener("click", function() {
    clearInterval(raceIv);
    go("home");
  });
  function raceAnswer(btn, o) {
    var q = race.cur;
    if (!q) return;
    S.answered++;
    if (o !== q.right) {
      if (!race.tried) {
        S.win.push(0);
        if (S.win.length > 20) S.win.shift();
      }
      race.tried = true;
      btn.classList.add("dim");
      btn.disabled = true;
      [].forEach.call($("raceCh").children, function(b) {
        if (b._v === q.right) b.classList.add("pulse");
      });
      return;
    }
    race.cur = null;
    if (race.tried) race.second++;
    else {
      race.first++;
      S.correct++;
      S.win.push(1);
      if (S.win.length > 20) S.win.shift();
      $("raceStars").textContent = race.first;
    }
    D.ladderRecord(q.wid, !race.tried);
    logAnswer(q.wid, !race.tried, q.kind);
    btn.classList.add("right");
    chime();
    try {
      if (navigator.vibrate) navigator.vibrate(race.tried ? 8 : [10, 30, 10]);
    } catch (e) {
    }
    var dbl = race.duel && !race.tried;
    boost(0, race.tried ? HALF : dbl ? FULL * 2 : FULL);
    setTimeout(function() {
      if (!race) return;
      [1, 2, 3].forEach(function(k) {
        if (!race.vis[k]) return;
        var g = race.gains[k - 1];
        if (race.d[k] - race.d[0] > 36) g *= 0.6;
        boost(k, g);
      });
    }, 450);
    $("racePrompt").textContent = dbl ? "Double boost!" : race.tried ? "Boost!" : pick(["Full boost!", "Turbo!", "Zoom!"]);
    setTimeout(function() {
      $("raceQ").classList.remove("asking");
      $("raceCh").innerHTML = "";
      $("raceVis").innerHTML = "";
      $("raceVis").style.display = "none";
    }, 500);
    race.qi++;
    var lapDone = race.qi >= race.perLap, raceDone = lapDone && race.lap >= race.laps - 1;
    setTimeout(function() {
      if (!race || race.over) return;
      if (raceDone) {
        race.phase = "sprint";
        race.finish = Math.max.apply(null, race.d.filter(function(_, k) {
          return race.vis[k];
        })) + 70;
        $("racePrompt").textContent = "Final stretch!";
      } else if (lapDone) tunnel();
      else ask();
    }, 3300);
  }
  function tunnel() {
    race.lap++;
    race.qi = 0;
    musicStart(race.lap);
    var last = race.lap === race.laps - 1, boss = race.tier === 2 && race.lap === 3;
    $("raceOverIn").innerHTML = "<p>" + (last ? "Final lap" : "Lap " + (race.lap + 1)) + "</p><h2>" + THEMES[race.themes[race.lap]] + "</h2>" + (boss ? "<p>" + RIVAL[3] + " joins the race!</p>" : "");
    $("raceOver").className = "rover on tunnel";
    speak((last ? "Final lap! " : "Lap " + (race.lap + 1) + ". ") + THEMES[race.themes[race.lap]] + "." + (boss ? " " + RIVAL[3] + " joins the race!" : ""));
    setTimeout(function() {
      if (!race) return;
      setTheme(race.lap);
      if (boss) {
        race.vis[3] = 1;
        race.d[3] = race.d[0] + 14;
      }
    }, RM ? 100 : 600);
    setTimeout(function() {
      if (!race) return;
      $("raceOver").className = "rover";
      $("racePrompt").textContent = last ? "Final lap!" : "Go!";
      setTimeout(ask, 700);
    }, RM ? 1200 : 2e3);
  }
  function tick(dt) {
    if (!race || race.phase === "count" || race.over) {
      pushState();
      return;
    }
    dt *= race.slow;
    var cr = CRUISE * (1 + race.lap * 0.08);
    race.d.forEach(function(_, k) {
      if (!race.vis[k]) return;
      var v = cr + (race.phase === "sprint" ? 9 : 0), b = race.b[k];
      if (b) {
        v += b.rate;
        b.left -= dt;
        if (b.left <= 0) race.b[k] = null;
      }
      if (k === 0) race.speed = v;
      race.d[k] += v * dt;
    });
    race.fx += ((race.b[0] ? Math.min(1, race.b[0].rate / 14) : 0) - race.fx) * 0.15;
    if (race.finish != null) {
      var lead = Math.max.apply(null, race.d.filter(function(_, k) {
        return race.vis[k];
      }));
      if (lead >= race.finish - 10 && race.slow === 1 && !RM) {
        race.slow = 0.35;
        setTimeout(function() {
          if (race) race.slow = 1;
        }, 1500);
      }
      if (race.d[0] >= race.finish) {
        race.over = true;
        pushState();
        endRace();
        return;
      }
    }
    pushState();
  }
  function placeNow() {
    var p = 1;
    [1, 2, 3].forEach(function(k) {
      if (race.vis[k] && race.d[k] > race.d[0]) p++;
    });
    return p;
  }
  function pushState() {
    if (!race) return;
    var prog = Math.min(1, (race.asked - (race.cur ? 1 : 0) + (race.phase === "sprint" ? 0.6 : 0)) / (race.total + 0.6)), base = 10 + 72 * prog;
    [0, 1, 2, 3].forEach(function(k) {
      var e = $("rd" + k);
      e.style.display = race.vis[k] ? "" : "none";
      e.style.left = Math.max(3, Math.min(race.over && k === 0 ? 92 : 90, base + (race.d[k] - race.d[0]) * 0.3)) + "%";
    });
    $("racePlace").textContent = ord(placeNow());
    $("speedFx").style.opacity = RM ? 0 : race.fx * 0.9;
    if (raceGL) {
      var st = raceGL.state;
      st.d = race.d;
      st.vis = race.vis;
      st.boost = race.fx;
      st.speed = race.speed || 0;
      st.finish = race.finish;
      st.slow = race.slow;
    }
  }
  var NUMW2 = ["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen"];
  function endRace() {
    clearInterval(raceIv);
    musicStop();
    var t = race.tier, place = placeNow(), prize = race.rematch ? 0 : race.first + [5, 10, 15, 15].slice(0, race.laps).reduce(function(a, b) {
      return a + b;
    }, 0) + (place === 1 ? 25 : 0), n = race.first, extra = "";
    S.coins += prize;
    S.raced = true;
    if (race.rematch) S.rematch = true;
    try {
      if (navigator.vibrate) navigator.vibrate(40);
    } catch (e) {
    }
    if (place === 1 && !race.rematch) {
      var cd = drawCard("epic"), dupc = giveCard(cd);
      extra += "<span>" + (dupc ? "Card again: " : "New card: ") + cd.name + ", " + cd.rar + (dupc ? ", +" + TIER_COIN[cd.rar] + " coins" : "") + "</span>";
    }
    if (t === 2 && n > S.bestStars) {
      S.bestStars = n;
      extra += "<span>Best yet: " + n + " stars</span>";
    }
    var promo = "";
    if (t) {
      S.cupRaces++;
      var hits = S.win.reduce(function(a, b) {
        return a + b;
      }, 0), maxCup = t === 2 ? 3 : 2;
      if (S.win.length >= 20 && hits >= 18 && S.cupRaces >= 2 && S.cup < maxCup) {
        S.cup++;
        S.cupRaces = 0;
        S.win = [];
        promo = '<p class="promo">New trophy! You moved up to the ' + CUPS[S.cup] + " Cup.</p>";
        S.medals["cup" + S.cup] = 1;
      } else if (S.win.length >= 20 && hits <= 13 && S.cup > 0) {
        S.cup--;
        S.cupRaces = 0;
        S.win = [];
      }
    }
    var cf = $("confetti"), cols = ["#FFC53D", "#ffffff", "#2A62F2", "#8A4BE8", "#22B573"];
    cf.innerHTML = "";
    for (var i = 0; i < (RM ? 14 : 60); i++) {
      var p = document.createElement("i");
      p.style.cssText = "left:" + rnd(2, 96) + "%;background:" + pick(cols) + ";animation-delay:" + (Math.random() * 1.2).toFixed(2) + "s;animation-duration:" + (2 + Math.random() * 1.4).toFixed(2) + "s;transform:rotate(" + rnd(0, 180) + "deg);" + (RM ? "top:" + rnd(6, 60) + "%" : "");
      cf.appendChild(p);
    }
    var line = n === race.total ? "Every answer right on the first try." : n === 0 ? "You found every answer and kept going." : n === 1 ? "You got one on your first try, and you finished the race." : "You got " + NUMW2[n].toLowerCase() + " right on the first try.";
    var word = ["First", "Second", "Third", "Fourth"][place - 1] + " place!";
    paint();
    setTimeout(function() {
      sfx.crowd();
      if (place === 1) sfx.megaFanfare();
      speak(word + " " + line + (promo ? " New trophy! You moved up to the " + CUPS[S.cup] + " Cup." : ""));
      $("raceOverIn").innerHTML = '<div class="trophy">' + (busts[S.hero] ? '<img alt="" src="' + busts[S.hero] + '">' : "") + "<b>" + ord(place) + "</b></div><h2>" + word + "</h2><p>" + line + "</p>" + promo + '<div class="prizes">' + (prize ? '<span><i class="ci"></i>+' + prize + "</span>" : "") + "<span>" + STAR + n + " of " + race.total + "</span>" + extra + '</div><button class="btn" id="raceHome" type="button">Back to home</button>';
      $("raceOver").className = "rover on end";
      $("raceHome").addEventListener("click", function() {
        $("raceOver").className = "rover";
        go("home");
        if (stage) setTimeout(function() {
          stage.spin();
        }, 300);
      });
    }, RM ? 300 : 1300);
  }
  var gateOK = false, gateDigits = "";
  var NUMW = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
  function openGrown(tab) {
    testOver();
    go("grown");
    phone.querySelector(".s-grown").scrollTop = 0;
    gateOK = false;
    newGate();
    gTab(tab);
  }
  function newGate() {
    gateDigits = "" + rnd(1, 9) + rnd(0, 9) + rnd(1, 9);
    $("gateWords").textContent = gateDigits.split("").map(function(d) {
      return NUMW[+d];
    }).join(", ");
    $("gateIn").value = "";
    $("gateBad").textContent = "";
    $("planGate").hidden = false;
    $("grownBody").hidden = true;
  }
  $("gateIn").addEventListener("input", function() {
    var v = this.value.replace(/\D/g, "");
    if (v.length < 3) {
      $("gateBad").textContent = "";
      return;
    }
    if (v === gateDigits) {
      gateOK = true;
      $("planGate").hidden = true;
      $("grownBody").hidden = false;
      drawGrown();
    } else {
      $("gateBad").textContent = "Those digits do not match. Try again.";
      this.value = "";
    }
  });
  function gTab(t) {
    [].forEach.call(document.querySelectorAll(".seg button"), function(b) {
      b.setAttribute("aria-selected", b.dataset.gp === t ? "true" : "false");
    });
    ["progress", "plans", "students"].forEach(function(p) {
      $("gp-" + p).classList.toggle("on", p === t);
    });
    drawGrown();
  }
  [].forEach.call(document.querySelectorAll(".seg button"), function(b) {
    b.addEventListener("click", function() {
      gTab(b.dataset.gp);
    });
  });
  $("gClose").addEventListener("click", function() {
    go(timeUp() && nextMission() < 0 ? "recharge" : "home");
  });
  function dl(el, rows) {
    el.innerHTML = rows.map(function(r) {
      return "<div><dt>" + r[0] + "</dt><dd>" + r[1] + "</dd></div>";
    }).join("");
  }
  function drawGrown() {
    var m = limitMin(), mins = Math.floor(S.secs / 60), paid = S.plan !== "free", adv = S.plan === "advanced";
    dl($("glance"), [
      ["Plan", PLANS[S.plan].name],
      ["Training today", mins + " min" + (m ? " of " + m : ", no daily limit")],
      ["Questions answered today", S.answered],
      ["Answered correctly", S.answered ? Math.round(S.correct / S.answered * 100) + "%" : "None yet"],
      ["Today’s three", S.missions.filter(function(x) {
        return x.done;
      }).length + " of 3 done"],
      ["Day streak", S.streak + (S.streak === 1 ? " day" : " days")],
      ["Rank", RANKS[rankOf(S.xp)][0] + ", " + S.xp + " XP"]
    ]);
    dl($("gWorlds"), WORLDS.filter(vis).map(function(w) {
      return [w.name, (S.ws[w.id] || 0) + " of 3 stars"];
    }));
    function pill(ok, l) {
      return '<span class="pill' + (ok ? " in" : "") + '">' + (ok ? "Included" : l) + "</span>";
    }
    var wk = weekStats();
    $("gTools").innerHTML = [
      ["Weekly hero report", weekNarrative(wk), pill(true), '<button class="tbtn alt" id="wkPrint" type="button">Print the weekly report</button>'],
      ["Progress report", "Eight weeks of practice, each world now and before, and accuracy by type of question.", pill(paid, "Pro"), paid ? progressCard() + '<button class="tbtn alt" id="prPrint" type="button">Print the full report</button>' : ""],
      ["Early access to Code Cove", seasonOpen() ? W("cod").name + " is open to everyone now." : S.plan === "advanced" ? W("cod").name + " is open for your family now. It opens to every plan on " + seasonDate() + "." : W("cod").name + " is a world of codes, paths and puzzles. League Advanced families can play it now. It opens to every plan on " + seasonDate() + ".", pill(adv, "Advanced")],
      ["Extended Grand Prix", "Three laps with a cup ladder on Pro. Four laps, the Star Cup and a final rival on Advanced.", pill(paid, "Pro")],
      [
        "Mock test day",
        "A full rehearsal in three or four parts. No answers are shown until the end." + (S.mocks.length ? " Last rehearsal: " + S.mocks[S.mocks.length - 1].got + " of " + S.mocks[S.mocks.length - 1].tot + " in " + S.mocks[S.mocks.length - 1].mins + " min." : ""),
        pill(paid, "Pro"),
        paid ? '<label class="tsel">Test format <select id="tmodeSel">' + Object.keys(D.TEST_MODES).map(function(k) {
          return '<option value="' + k + '"' + (k === tmode() ? " selected" : "") + ">" + D.TEST_MODES[k].name + "</option>";
        }).join("") + '</select></label><button class="tbtn" id="mockGo" type="button">Start mock test day</button><small class="tlegal">' + MARKS + " The Gifted League is independent. It has no affiliation with any test publisher, school or school district.</small>" : ""
      ],
      [
        "Printable packs",
        "Twelve questions and an answer key, fresh each time. Opens the print dialog, where you can also save a PDF.",
        pill(adv, "Advanced"),
        adv ? Object.keys(PACKS).map(function(k) {
          return '<button class="tbtn alt" data-pack="' + k + '" type="button">' + PACKS[k].replace(" practice pack", "") + "</button>";
        }).join("") : ""
      ],
      ["Weekly coaching plan", "What to work on this week, in ten-minute steps.", pill(adv, "Advanced"), adv ? '<ol class="coach">' + coachPlan().map(function(r) {
        return "<li><b>" + r[0] + ": " + r[1] + "</b><span>" + r[2] + "</span></li>";
      }).join("") + '</ol><button class="tbtn alt" id="coachPrint" type="button">Print the plan</button>' : ""],
      ["Group progress report", "One table for every student on this device: days, minutes, questions, accuracy and rehearsals.", pill(paid, "Pro"), paid ? '<button class="tbtn alt" id="grpPrint" type="button">Print the group report</button>' : ""],
      ["What the app practices", "Verbal, number and picture reasoning, plus the math and reading taught in kindergarten to fifth grade. Georgia schools look at four areas for gifted programs: mental ability, achievement, creativity and motivation. We practice for the first two. We do not measure creativity or motivation, predict a score or decide a placement. Your school does that with its own tests.", ""],
      ["Card packs", "Children earn packs by practicing. A pack holds three cards picked at random: about 70 in 100 are common, 20 rare, 8 epic and 2 legendary, and some packs promise a rare card or better. A repeat turns into coins. Cards, packs and coins cannot be bought with money.", ""],
      ["Sounds and music", S.muted ? "Sound effects and race music are off. The reading voice still plays." : "Sound effects and race music are on. Music lowers while a question is read.", "", '<button class="tbtn alt" id="muteBtn" type="button">' + (S.muted ? "Turn sounds on" : "Turn sounds off") + "</button>"]
    ].filter(Boolean).map(function(t) {
      return '<div class="tool"><span>' + t[0] + "<small>" + t[1] + "</small></span>" + t[2] + "</div>" + (t[3] ? '<div class="toolact">' + t[3] + "</div>" : "");
    }).join("");
    if ($("prPrint")) $("prPrint").addEventListener("click", function() {
      printNow(progressHTML());
    });
    $("wkPrint").addEventListener("click", function() {
      printNow(weeklyHTML());
    });
    if ($("grpPrint")) $("grpPrint").addEventListener("click", function() {
      printNow(groupHTML());
    });
    if ($("coachPrint")) $("coachPrint").addEventListener("click", function() {
      printNow(coachHTML());
    });
    $("muteBtn").addEventListener("click", function() {
      S.muted = !S.muted;
      if (S.muted) musicStop();
      save();
      drawGrown();
    });
    if ($("mockGo")) {
      $("mockGo").addEventListener("click", mockStart);
      $("tmodeSel").addEventListener("change", function() {
        S.tmode = this.value;
      });
    }
    [].forEach.call($("gTools").querySelectorAll("[data-pack]"), function(b) {
      b.addEventListener("click", function() {
        printPack(b.getAttribute("data-pack"));
      });
    });
    drawStudents();
    if (gateOK) drawPlans();
  }
  var pendingCopy = null;
  function drawStudents() {
    stash();
    var box = $("gStudents"), mx = maxStudents(), h = "";
    ROOT.order.forEach(function(id, k) {
      var st = ROOT.students[id], on = id === ROOT.cur, ok = k < mx;
      h += '<div class="tool"><span>' + String(st.name).replace(/[<>&]/g, "") + "<small>" + CLASSES[st.grade] + ", " + GRADE[st.grade].toLowerCase() + (ok ? "" : ". Saved, and ready again with League Pro.") + "</small></span>" + (on ? '<span class="pill in">Training now</span>' : ok ? '<button class="tbtn alt" data-sw="' + id + '" type="button">Switch</button>' : '<span class="pill">Pro</span>') + "</div>" + (ROOT.order.length > 1 && !on ? '<div class="toolact"><button class="tlink" data-rm="' + id + '" type="button">Remove ' + String(st.name).replace(/[<>&]/g, "") + "</button></div>" : "");
    });
    if (!ROOT.order.length) h += '<div class="tool"><span>No student yet<small>The first student is added on the front door.</small></span></div>';
    else if (ROOT.order.length < mx) h += '<div class="tool"><span>Add a student<small>' + (mx - ROOT.order.length) + " more on " + PLANS[S.plan].name + '. Each student keeps separate stars, cards and question memory.</small></span></div><div class="toolact"><input id="stuName" maxlength="20" placeholder="First name" aria-label="Student first name"><select id="stuGrade" aria-label="Grade">' + ["K", 1, 2, 3, 4, 5].map(function(g) {
      return '<option value="' + g + '">' + GRADE[g] + "</option>";
    }).join("") + '</select><button class="tbtn" id="stuAdd" type="button">Add student</button></div>';
    else h += '<div class="tool"><span>Add a student<small>' + (S.plan === "free" ? "League Free holds one student. League Pro holds up to four, League Advanced up to six." : S.plan === "pro" ? "League Pro holds four students. League Advanced holds up to six." : "League Advanced holds six students.") + "</small></span>" + (S.plan === "advanced" ? "" : '<span class="pill">' + (S.plan === "free" ? "Pro" : "Advanced") + "</span>") + "</div>";
    if (ROOT.cur && opened() < 2) h += '<div class="tool"><span>Open everything now<small>New students start with the three missions. All worlds open after one round. Mind Gym and the Grand Prix open after three.</small></span><button class="tbtn alt" id="openAll" type="button">Open all</button></div>';
    if (!HOST.glSave) {
      h += '<div class="tool"><span>Keep a copy of the progress<small>Progress lives only in this browser. Save a copy now and then, or to move to another device. The file holds first names, grades and progress, so keep it somewhere private.</small></span></div><div class="toolact">' + (ROOT.order.length ? '<button class="tbtn" id="copySave" type="button">Save a copy</button>' : "") + '<label class="tbtn alt filelab">Bring back a copy<input id="copyFile" type="file" accept=".json,application/json"></label></div>';
      if (pendingCopy) h += '<div class="copyask" role="alert"><p><b>Bring back ' + pendingCopy.list.map(function(x) {
        return x.st.name;
      }).join(", ") + "?</b> This copy was saved on " + (pendingCopy.saved || "an unknown date") + "." + (pendingCopy.list.some(function(x) {
        return ROOT.students[x.id];
      }) ? " It replaces the newer progress on this device for the same student." : "") + (pendingCopy.list.length + ROOT.order.filter(function(id) {
        return !pendingCopy.list.some(function(x) {
          return x.id === id;
        });
      }).length > mx ? " Your plan holds " + mx + (mx === 1 ? " student" : " students") + " at a time. The others are kept until the plan changes." : "") + '</p><button class="tbtn" id="copyYes" type="button">Bring it back</button> <button class="tlink calm" id="copyNo" type="button">Cancel</button></div>';
    }
    box.innerHTML = h;
    if ($("openAll")) $("openAll").addEventListener("click", function() {
      S.full = true;
      paint();
      writeNow();
      drawStudents();
      toast("Everything is open for " + S.name + ".");
    });
    if ($("copySave")) $("copySave").addEventListener("click", function() {
      var url = URL.createObjectURL(new Blob([backupText()], { type: "application/json" })), l = document.createElement("a");
      l.href = url;
      l.download = "Gifted-League-progress-" + today() + ".json";
      document.body.appendChild(l);
      l.click();
      setTimeout(function() {
        l.remove();
        URL.revokeObjectURL(url);
      }, 4e3);
      toast("Saved to your downloads.");
    });
    if ($("copyFile")) $("copyFile").addEventListener("change", function() {
      var f = this.files && this.files[0];
      if (!f) return;
      if (f.size > 2e7) {
        toast("That file is too big to be a saved copy.");
        return;
      }
      var r = new FileReader();
      r.onload = function() {
        pendingCopy = readBackup(String(r.result));
        if (!pendingCopy) toast("That file is not a Gifted League copy.");
        drawStudents();
        if ($("copyYes")) $("copyYes").focus();
      };
      r.onerror = function() {
        toast("That file could not be read.");
      };
      r.readAsText(f);
    });
    if ($("copyYes")) {
      $("copyYes").addEventListener("click", function() {
        var k = pendingCopy;
        pendingCopy = null;
        var ok = restoreBackup(k);
        drawGrown();
        toast(ok ? "Progress is back. Now training: " + S.name : "That copy is damaged. Nothing was changed.");
      });
      $("copyNo").addEventListener("click", function() {
        pendingCopy = null;
        drawStudents();
      });
    }
    [].forEach.call(box.querySelectorAll("[data-sw]"), function(b) {
      b.addEventListener("click", function() {
        switchStudent(b.getAttribute("data-sw"));
        drawGrown();
        toast("Now training: " + S.name);
      });
    });
    [].forEach.call(box.querySelectorAll("[data-rm]"), function(b) {
      var armed = 0;
      b.addEventListener("click", function() {
        if (Date.now() - armed > 4e3) {
          armed = Date.now();
          b.textContent = "Tap again to remove for good";
          return;
        }
        removeStudent(b.getAttribute("data-rm"));
        drawGrown();
      });
    });
    if ($("stuAdd")) $("stuAdd").addEventListener("click", function() {
      var g = $("stuGrade").value, id = addStudent($("stuName").value, g === "K" ? "K" : +g);
      if (!id) {
        toast("Type a first name to add a student.");
        return;
      }
      drawGrown();
      toast("Added. Now training: " + S.name);
    });
  }
  function testOpen() {
    return !!window.__glPublic && Date.now() < (window.__glTestUntil || 0);
  }
  function testOver() {
    if (window.__glPublic && !window.__glPay && !testOpen() && S.plan !== "free") setPlan("free");
  }
  function setPlan(id) {
    S.plan = id;
    if (id === "free") {
      S.limit = 0;
      S.limitWk = 0;
    }
    if (ROOT.order.length && usable().indexOf(ROOT.cur) < 0) {
      writeNow();
      useStudent(ROOT.order[0]);
      paint();
    }
    writeNow();
  }
  var SHOP = HOST.glStore || null, shop = { ready: false, busy: "", products: {} };
  if (SHOP) {
    PLANS.pro.blurb = "Unlimited daily training, or a daily limit you set. Mock test day, a progress report by type of question, a longer Grand Prix with cups, up to four students on a device and a group progress report.";
    PLANS.advanced.blurb = "Everything in League Pro, plus printable practice packs, a weekly coaching plan, a separate weekend limit, a four-lap Grand Prix, up to six students, and early access to Code Cove, our newest world.";
  }
  shop.apple = "free";
  shop.web = { on: false, plan: "free" };
  shop.open = "";
  shop.code = "";
  shop.asked = 0;
  window.__glStore = function(m) {
    if (m.products) {
      shop.products = m.products;
      shop.ready = true;
    }
    if (m.apple) shop.apple = m.apple;
    if (m.web) shop.web = m.web;
    if (m.code !== void 0) shop.code = m.code;
    if (m.plan && PLANS[m.plan] && m.plan !== S.plan) {
      setPlan(m.plan);
      paint();
    }
    if (m.card) {
      shop.busy = "";
      payCard(m.card);
    }
    if (m.note !== void 0) {
      shop.busy = "";
      var say = { done: "Thank you. " + PLANS[S.plan].name + " is ready.", cancelled: "", pending: "The purchase is waiting for approval.", failed: "The purchase did not go through. Nothing was changed.", restored: S.plan === "free" ? "No active subscription was found for this Apple Account." : PLANS[S.plan].name + " is active.", offline: "The App Store could not be reached. Try again later.", nolink: "This page is not posted yet.", webfail: "Our website could not be reached. Nothing was charged.", codebad: "That code did not work. Codes last 15 minutes. Get a new one from the first device.", codeok: S.plan === "free" ? "That plan has ended." : PLANS[S.plan].name + " is on." }[m.note] || m.text;
      if (say) toast(say);
    }
    if (phone.dataset.s === "grown") drawGrown();
  };
  function shopBtn(text, cls, fn, label) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = cls;
    b.textContent = text;
    if (label) b.setAttribute("aria-label", label);
    b.addEventListener("click", fn);
    return b;
  }
  function shopSend(busy, msg) {
    if (shop.busy) return;
    shop.busy = busy;
    SHOP.postMessage(msg);
    drawPlans();
  }
  function drawShop(box) {
    var web = shop.web, webHas = web.plan !== "free", appleHas = shop.apple !== "free", d;
    if (Date.now() - shop.asked > 3e4) {
      shop.asked = Date.now();
      SHOP.postMessage({ cmd: "plans" });
    }
    if (webHas && appleHas) {
      d = document.createElement("p");
      d.className = "testnote";
      d.innerHTML = "<b>You are paying for two plans.</b> One is through Apple and one is through our website. Cancel the one you do not want.";
      box.appendChild(d);
    }
    if (web.cardProblem) {
      d = document.createElement("p");
      d.className = "testnote";
      d.innerHTML = "<b>The last website payment did not go through.</b> Open Manage on our website to update the card.";
      box.appendChild(d);
    }
    ["free", "pro", "advanced"].forEach(function(id) {
      var p = PLANS[id], cur = S.plan === id, yr = shop.products[id + "_year"], mo = shop.products[id + "_month"];
      d = document.createElement("div");
      d.className = "plan" + (cur ? " cur" : "");
      d.innerHTML = "<h3>" + p.name + (cur ? "<span>Your plan</span>" : "") + "</h3><p>" + p.blurb + "</p>";
      if (id !== "free" && shop.apple !== id && !webHas) {
        if (!yr && !mo) d.innerHTML += '<p class="legal">' + (shop.ready ? "The App Store has no price for this plan right now." : "Checking the App Store.") + "</p>";
        [[mo, "month"], [yr, "year"]].forEach(function(o) {
          if (!o[0]) return;
          var b = shopBtn(shop.busy === o[0].id ? "One moment" : o[0].price + " a " + o[1], "pb", function() {
            shopSend(o[0].id, { cmd: "buy", id: o[0].id });
          }, "Subscribe to " + p.name + " through Apple for " + o[0].price + " a " + o[1]);
          b.disabled = !!shop.busy;
          d.appendChild(b);
        });
        if (web.on && !appleHas) {
          if (shop.open !== id) d.appendChild(shopBtn("Pay on our website instead", "slink", function() {
            shop.open = id;
            drawPlans();
          }, "Pay for " + p.name + " on our website instead"));
          else {
            var w = document.createElement("div");
            w.className = "webpay";
            w.innerHTML = '<h4>Pay on our website</h4><p class="legal">This opens your browser. You buy from Stripe’s Link service for GoByte LLC, not from Apple. The plan renews at the price shown, plus sales tax where it applies, until you cancel. Full refund within 14 days of your first payment. Apple does not manage or refund this purchase.</p>';
            var row2 = document.createElement("div");
            row2.className = "payrow";
            [[id + "_monthly", p.price], [id + "_yearly", p.alt.replace(/^or /, "")]].forEach(function(o) {
              var b = shopBtn(shop.busy === o[0] ? "One moment" : o[1], "pb q", function() {
                shopSend(o[0], { cmd: "web", choice: o[0] });
              }, "Pay for " + p.name + " on our website, " + o[1]);
              b.disabled = !!shop.busy;
              row2.appendChild(b);
            });
            w.appendChild(row2);
            d.appendChild(w);
          }
        }
      }
      if (web.plan === id && webHas) {
        var e = document.createElement("p");
        e.className = "legal";
        e.textContent = web.ends ? "Bought on our website. It ends on " + new Date(web.ends * 1e3).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) + " and will not renew." : "Bought on our website.";
        d.appendChild(e);
        d.appendChild(shopBtn("Manage on our website", "pb q", function() {
          shopSend("portal", { cmd: "webmanage" });
        }));
        if (shop.code) {
          e = document.createElement("p");
          e.className = "paycode";
          e.setAttribute("role", "status");
          e.textContent = shop.code;
          d.appendChild(e);
          e = document.createElement("p");
          e.className = "legal";
          e.textContent = "Type this on the other device, in Grown-ups, Plans. It works once and lasts 15 minutes.";
          d.appendChild(e);
        } else d.appendChild(shopBtn("Use this plan on another device", "slink", function() {
          shopSend("code", { cmd: "webcode" });
        }));
      }
      box.appendChild(d);
    });
    if (!webHas && !appleHas) {
      d = document.createElement("div");
      d.className = "plan paydev";
      d.innerHTML = '<h3>Already subscribed on our website?</h3><p>On the device that has the plan, open Grown-ups, Plans and tap Get a code. Type it here to sign this device in to the same plan.</p><label class="paylab">Code <input id="shopCode" type="text" maxlength="9" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD-EFGH"></label>';
      d.appendChild(shopBtn("Use this code", "pb q", function() {
        var v = $("shopCode").value;
        if (v.replace(/[^A-Za-z0-9]/g, "").length !== 8) {
          toast("The code has eight letters and numbers.");
          return;
        }
        shopSend("device", { cmd: "webdevice", code: v });
      }));
      box.appendChild(d);
    }
    var f = document.createElement("div");
    f.className = "shopfoot";
    f.innerHTML = '<p class="legal">Plans bought through Apple renew automatically at the price shown until you cancel. Cancel any time in your Apple Account settings, at least a day before the renewal date. Apple handles refunds for Apple purchases.</p>';
    [["restore", "Restore purchases"], ["manage", "Manage Apple subscription"], ["terms", "Terms of use"], ["privacy", "Privacy notice"]].forEach(function(o) {
      f.appendChild(shopBtn(o[1], "slink", function() {
        SHOP.postMessage({ cmd: o[0] });
      }));
    });
    box.appendChild(f);
  }
  if (SHOP) [].forEach.call(document.querySelectorAll(".finelink"), function(l) {
    l.parentNode.removeChild(l);
  });
  var PAY = !SHOP && !!window.__glPay, pay = { plan: "", ends: null, cardProblem: false, known: false, code: "" };
  if (PAY) {
    PLANS.pro.blurb = "Unlimited daily training, or a daily limit you set. Mock test day, a progress report by type of question, a longer Grand Prix with cups, up to four students on a device and a group progress report.";
    PLANS.advanced.blurb = "Everything in League Pro, plus printable practice packs, a weekly coaching plan, a separate weekend limit, a four-lap Grand Prix, up to six students, and early access to Code Cove, our newest world.";
  }
  function payAsk(path, body) {
    return fetch(path, { method: body === void 0 ? "GET" : "POST", credentials: "same-origin", headers: body === void 0 ? {} : { "content-type": "application/json" }, body: body === void 0 ? void 0 : JSON.stringify(body) }).then(function(r) {
      return r.json();
    });
  }
  function payCheck(then) {
    if (!PAY) return;
    payAsk("/api/plan").then(function(r) {
      if (!r || !PLANS[r.plan]) return;
      pay.plan = r.plan;
      pay.ends = r.ends || null;
      pay.cardProblem = !!r.cardProblem;
      pay.known = !!r.known;
      if (r.plan !== S.plan) {
        setPlan(r.plan);
        paint();
      }
      if (phone.dataset.s === "grown" && gateOK) drawPlans();
      if (then) then(r);
    }).catch(function() {
      if (then) then(null);
    });
  }
  function payReturn() {
    var q = location.search;
    if (!PAY || !/[?&](paid=1|pay=error)/.test(q)) return;
    try {
      history.replaceState(null, "", location.pathname);
    } catch (e) {
    }
    if (/pay=error/.test(q)) {
      toast("The payment page could not open. Nothing was charged.");
      return;
    }
    var n = 0, go2 = true;
    payCard("wait");
    (function look() {
      payCheck(function(r) {
        if (!go2) return;
        if (r && r.plan !== "free") {
          go2 = false;
          payCard("done");
          return;
        }
        if (++n < 12) setTimeout(look, 2500);
        else {
          go2 = false;
          payCard("slow");
        }
      });
    })();
  }
  function payCard(state) {
    var o = $("payCard");
    if (state === "close") {
      if (o) o.parentNode.removeChild(o);
      return;
    }
    var T = { wait: ["One moment", "We are confirming the payment."], done: ["Payment received", "Thank you. Everything is ready on this device. Your receipt comes by email. To change or cancel later, open Grown-ups, then Plans."], slow: ["Still confirming", "This is taking longer than usual. Nothing more is needed from you, and you will not be charged twice. Close this and open the app again in a few minutes. If it is still not ready, write to hello@giftedleague.app."] }[state];
    if (!o) {
      o = document.createElement("div");
      o.id = "payCard";
      o.className = "paycard";
      o.setAttribute("role", "dialog");
      o.setAttribute("aria-modal", "true");
      o.setAttribute("aria-labelledby", "payCardT");
      phone.appendChild(o);
      o.addEventListener("keydown", function(e) {
        if (e.key === "Tab") {
          e.preventDefault();
          var b2 = o.querySelector("button");
          if (b2) b2.focus();
        }
      });
    }
    o.innerHTML = '<div class="paybox" tabindex="-1">' + (state === "done" ? '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="#22B573"/><path d="M19 33l9 9 18-20" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>' : "") + '<h2 id="payCardT">' + T[0] + '</h2><p aria-live="polite">' + T[1] + "</p>" + (state === "wait" ? "" : '<button type="button" class="btn">Close</button>') + "</div>";
    var b = o.querySelector("button");
    if (b) {
      b.addEventListener("click", function() {
        o.parentNode.removeChild(o);
      });
      b.focus();
    } else o.firstChild.focus();
  }
  function payForm(path, name, value, text, label, cls) {
    var f = document.createElement("form");
    f.method = "POST";
    f.action = path;
    if (name) {
      var i = document.createElement("input");
      i.type = "hidden";
      i.name = name;
      i.value = value;
      f.appendChild(i);
    }
    var b = document.createElement("button");
    b.type = "submit";
    b.className = cls;
    b.textContent = text;
    if (label) b.setAttribute("aria-label", label);
    f.appendChild(b);
    f.addEventListener("submit", function() {
      setTimeout(function() {
        b.disabled = true;
        b.textContent = "One moment";
      }, 0);
    });
    return f;
  }
  window.addEventListener("pageshow", function(e) {
    if (e.persisted && PAY && phone.dataset.s === "grown" && gateOK) drawPlans();
  });
  function drawPay(box) {
    var paid = S.plan !== "free", d;
    if (pay.cardProblem) {
      d = document.createElement("p");
      d.className = "testnote";
      d.innerHTML = "<b>The last payment did not go through.</b> Open Manage or cancel to update the card.";
      box.appendChild(d);
    }
    if (!paid) {
      d = document.createElement("p");
      d.className = "testnote";
      d.innerHTML = "<b>Before you buy.</b> Plans renew automatically at the price shown, plus sales tax where it applies, until you cancel. Cancel any time and keep the plan until the paid time ends. Full refund within 14 days of your first payment.";
      box.appendChild(d);
    }
    ["free", "pro", "advanced"].forEach(function(id) {
      var p = PLANS[id], cur = S.plan === id, c = document.createElement("div");
      c.className = "plan" + (cur ? " cur" : "");
      c.innerHTML = "<h3>" + p.name + (cur ? "<span>Your plan</span>" : "") + "</h3>" + (id === "free" ? '<div class="price">' + p.price + "</div>" : "") + "<p>" + p.blurb + "</p>";
      if (id !== "free" && !paid) {
        var row2 = document.createElement("div");
        row2.className = "payrow";
        [[id + "_monthly", p.price], [id + "_yearly", p.alt.replace(/^or /, "")]].forEach(function(o) {
          row2.appendChild(payForm("/api/checkout", "choice", o[0], o[1], "Subscribe to " + p.name + " for " + o[1], "pb"));
        });
        c.appendChild(row2);
      }
      if (cur && paid) {
        if (pay.ends) {
          var e = document.createElement("p");
          e.className = "legal";
          e.textContent = "This plan ends on " + new Date(pay.ends * 1e3).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) + " and will not renew.";
          c.appendChild(e);
        }
        c.appendChild(payForm("/api/portal", "", "", "Manage or cancel", "", "pb q"));
      }
      box.appendChild(c);
    });
    var f = document.createElement("div");
    f.className = "shopfoot";
    f.innerHTML = (paid ? '<p class="legal">Manage or cancel opens Stripe, where you can switch plans, change your card, see receipts or cancel.</p>' : '<p class="legal">You pay on Stripe’s page, and the charge on your card statement will start with LINK.COM.</p>') + '<p class="legal"><a href="/terms.html">Terms</a> <a href="/privacy.html">Privacy</a></p>';
    box.appendChild(f);
    var w = document.createElement("div");
    w.className = "plan paydev";
    box.appendChild(w);
    if (paid) {
      w.innerHTML = "<h3>Use this plan on another device</h3><p>Get a code here, then type it in Grown-ups, Plans on the other device.</p>" + (pay.code ? '<p class="paycode" role="status">' + pay.code + '</p><p class="legal">It works once and lasts 15 minutes. Progress does not move between devices.</p>' : "");
      var g = document.createElement("button");
      g.type = "button";
      g.className = "pb q";
      g.textContent = pay.code ? "Get a new code" : "Get a code";
      g.addEventListener("click", function() {
        g.disabled = true;
        payAsk("/api/code", {}).then(function(r) {
          if (r.code) {
            pay.code = r.code;
            drawPlans();
          } else {
            g.disabled = false;
            toast(r.error || "Try again in a moment.");
          }
        }).catch(function() {
          g.disabled = false;
          toast("No connection. Try again in a moment.");
        });
      });
      w.appendChild(g);
    } else {
      w.innerHTML = '<h3>Already have a plan?</h3><p>On the device that has it, open Grown-ups, Plans and tap Get a code. Type the code here.</p><label class="paylab">Code <input id="payCode" type="text" maxlength="9" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD-EFGH"></label>';
      var h = document.createElement("button");
      h.type = "button";
      h.className = "pb q";
      h.textContent = "Use this code";
      h.addEventListener("click", function() {
        h.disabled = true;
        payAsk("/api/device", { code: $("payCode").value }).then(function(r) {
          h.disabled = false;
          if (r.error) {
            toast(r.error);
            return;
          }
          payCheck(function() {
            drawGrown();
            toast(S.plan === "free" ? "That plan has ended." : PLANS[S.plan].name + " is on.");
          });
        }).catch(function() {
          h.disabled = false;
          toast("No connection. Try again in a moment.");
        });
      });
      w.appendChild(h);
      if (pay.known) w.parentNode.insertBefore(payForm("/api/portal", "", "", "See past receipts", "", "pb q"), w);
    }
  }
  function drawPlans() {
    var box = $("planList");
    box.innerHTML = "";
    if (testOpen()) {
      var tn = document.createElement("p");
      tn.className = "testnote";
      tn.innerHTML = "<b>Testing is open through " + window.__glTestDay + ".</b> Switch plans as often as you like. No payment is taken. After that day every device goes back to League Free, and progress is kept.";
      box.appendChild(tn);
    }
    if (SHOP) drawShop(box);
    else if (PAY) drawPay(box);
    else
      ["free", "pro", "advanced", "enterprise"].forEach(function(id) {
        var p = PLANS[id], cur = S.plan === id, d = document.createElement("div");
        d.className = "plan" + (cur ? " cur" : "");
        d.innerHTML = "<h3>" + p.name + (cur ? "<span>Your plan</span>" : "") + '</h3><div class="price">' + p.price + (p.alt ? " <small>" + p.alt + "</small>" : "") + "</div><p>" + p.blurb + "</p>";
        if (!cur && window.__glPublic && (id === "enterprise" || !testOpen())) d.innerHTML += '<p class="legal">' + (id === "enterprise" ? "School plans are not open yet." : "Not on sale yet. It is coming with the iPhone and iPad app.") + "</p>";
        else if (!cur) {
          var b = document.createElement("button");
          b.type = "button";
          b.className = "pb" + (id === "free" || id === "enterprise" ? " q" : "");
          b.textContent = id === "enterprise" ? "Ask about a school license" : id === "free" ? "Switch to League Free" : testOpen() ? "Try " + p.name : "Choose " + p.name;
          b.addEventListener("click", function() {
            if (id === "enterprise") {
              toast("Prototype: this would open the schools page.");
              return;
            }
            setPlan(id);
            drawGrown();
            toast(testOpen() ? p.name + " is on. No payment is taken." : id === "free" ? "Prototype: back on League Free." : "Prototype: the purchase step opens here.");
          });
          d.appendChild(b);
        }
        box.appendChild(d);
      });
    var paid = S.plan !== "free";
    $("limitBox").hidden = !paid;
    var lb = $("limits");
    lb.innerHTML = "";
    var OPTS = [[0, "Unlimited"], [20, "20 min"], [30, "30 min"], [45, "45 min"], [60, "60 min"]];
    OPTS.forEach(function(o) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = o[1];
      b.setAttribute("aria-pressed", S.limit === o[0] ? "true" : "false");
      b.addEventListener("click", function() {
        S.limit = o[0];
        drawGrown();
      });
      lb.appendChild(b);
    });
    $("wkBox").hidden = S.plan !== "advanced";
    var lw = $("limitsWk");
    lw.innerHTML = "";
    OPTS.forEach(function(o) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = o[1];
      b.setAttribute("aria-pressed", S.limitWk === o[0] ? "true" : "false");
      b.addEventListener("click", function() {
        S.limitWk = o[0];
        drawGrown();
      });
      lw.appendChild(b);
    });
  }
  $("testDate").addEventListener("change", function() {
    var d = /* @__PURE__ */ new Date(this.value + "T00:00:00"), n = Math.ceil((d - /* @__PURE__ */ new Date()) / 864e5);
    $("countText").textContent = isNaN(n) ? "Set the test date and the app counts down the days." : n > 0 ? n + (n === 1 ? " day" : " days") + " until the test." : n === 0 ? "The test is today." : "That date has passed.";
  });
  function wipeAll() {
    loaded = false;
    clearTimeout(stT);
    clearTimeout(saveT);
    if (HOST.glSave) {
      HOST.glSave.postMessage({ cmd: "clear" });
      return;
    }
    try {
      Object.keys(BOX).forEach(function(k) {
        if (k.indexOf("giftedLeague") === 0) BOX.removeItem(k);
      });
    } catch (e) {
    }
    loaded = false;
    location.reload();
  }
  var wipeArm = 0;
  $("pWipe").addEventListener("click", function() {
    if (Date.now() - wipeArm > 4e3) {
      wipeArm = Date.now();
      this.textContent = "Tap again to erase everything";
      return;
    }
    wipeAll();
  });
  if ($("pSkip")) $("pSkip").addEventListener("click", function() {
    S.secs = Math.max(S.secs, (limitMin() || 10) * 60);
    drawGrown();
    toast("Today’s free time is used up.");
  });
  if ($("pCoins")) $("pCoins").addEventListener("click", function() {
    S.coins += 100;
    toast("100 coins added.");
  });
  if ($("pChest")) $("pChest").addEventListener("click", function() {
    S.missions.forEach(function(m) {
      m.done = true;
    });
    toast("Today’s three are done.");
  });
  setInterval(function() {
    var s = phone.dataset.s;
    if (s === "q" || s === "race") {
      S.secs++;
      if (!mock) {
        hday().s++;
        if (S.secs % 20 === 0) save();
      }
    }
  }, 1e3);
  var nudgeT;
  function armNudge() {
    clearTimeout(nudgeT);
    nudgeT = setTimeout(function() {
      if (phone.dataset.s === "home") {
        var p = $("play");
        p.classList.remove("nudge");
        void p.offsetWidth;
        p.classList.add("nudge");
        armNudge();
      }
    }, 7e3);
  }
  phone.addEventListener("pointerdown", function() {
    if (phone.dataset.s === "home") armNudge();
  }, true);
  $("frontStart").addEventListener("click", function() {
    actx();
    if (ROOT.order.length) {
      var us = usable();
      if (us.length > 1) {
        var box = $("whoList");
        box.innerHTML = "";
        us.forEach(function(id) {
          var st = ROOT.students[id], b = document.createElement("button");
          b.type = "button";
          b.className = "stepb";
          b.textContent = id === ROOT.cur ? S.name : st.name;
          b.addEventListener("click", function() {
            closeSheets();
            switchStudent(id);
            paint();
            go("home");
          });
          box.appendChild(b);
        });
        speak("Every hero has a name. Who is training today?");
        return openSheet("sheetWho");
      }
      if (stage) {
        stage.setOwned(S.owned);
        stage.choose(S.hero, true);
      }
      paint();
      return go("home");
    }
    go("name");
    setTimeout(function() {
      try {
        $("nameIn").focus({ preventScroll: true });
      } catch (e) {
      }
    }, 200);
  });
  $("nameIn").addEventListener("input", function() {
    $("nameGo").disabled = !this.value.trim();
  });
  $("nameIn").addEventListener("keydown", function(e) {
    if (e.key === "Enter" && this.value.trim()) $("nameGo").click();
  });
  $("nameGo").addEventListener("click", function() {
    S.name = $("nameIn").value.trim().replace(/[<>&]/g, "");
    $("nameIn").blur();
    go("grade");
  });
  $("nameBack").addEventListener("click", function() {
    go("front");
  });
  $("gradeBack").addEventListener("click", function() {
    go("name");
  });
  ["K", 1, 2, 3, 4, 5].forEach(function(g) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "gradeb";
    b.innerHTML = "<b>" + g + "</b><span>" + CLASSES[g] + "<small>" + GRADE[g] + "</small></span>";
    b.setAttribute("aria-label", GRADE[g] + ", " + CLASSES[g]);
    b.addEventListener("click", function() {
      S.grade = g;
      if (stage) {
        stage.setOwned(S.owned);
        stage.choose(S.hero, true);
      }
      go("home");
      speak("Welcome! You are a " + CLASSES[g].replace(/s$/, "") + " now.");
      toast("Tap a hero to choose who trains with you.");
      if (stage) setTimeout(function() {
        stage.cheer();
      }, 400);
    });
    $("grades").appendChild(b);
  });
  addEventListener("keydown", function(e) {
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    var s = phone.dataset.s, n = +e.key;
    if (s === "q") {
      if (n >= 1 && n <= 4 && !$("choices").classList.contains("locked")) {
        var c = $("choices").children[n - 1];
        if (c) c.click();
      } else if (e.key === "Enter" && $("fb").classList.contains("on")) {
        e.preventDefault();
        $("next").click();
      } else if (e.key === "r" || e.key === "R") $("say").click();
    } else if (s === "race" && n >= 1 && n <= 4) {
      var r = $("raceCh").children[n - 1];
      if (r && !r.disabled) r.click();
    }
  });
  var returning = loadState();
  testOver();
  paint();
  armNudge();
  if (SHOP) SHOP.postMessage({ cmd: "load" });
  if (PAY) {
    if (/[?&]paid=1/.test(location.search)) payReturn();
    else {
      payReturn();
      payCheck();
    }
  }
  window.__app = { S, go, start: startRound, openGrown, race: startRace, G, RQ, D, drawQ, mockStart, weekStats, progressStats, progressHTML, SEASON, root: function() {
    return ROOT;
  }, addStudent, switchStudent, groupHTML, musicOn: function() {
    return [music.playing, !!music.gain, ac ? ac.state : "none", ducked];
  }, coachPlan, weeklyHTML, coachHTML, sfx, mockState: function() {
    return mock;
  }, packHTML, printPack, round: function() {
    return round;
  }, raceState: function() {
    return race;
  } };
  if (window.__early) {
    $("frontStart").innerHTML = window.__early;
    window.__early = null;
    $("frontStart").click();
  }
})();
