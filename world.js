// v5 — المرحلة 1: مبنى الورشة + الحمام + المصلى (محراب مجسّم بالكود) + الحوش
// الإحداثيات بالمتر. السيارة الرئيسية في الأصل (0,0,0) ومقدمتها باتجاه +x.
// كل القطع الثابتة تُدمج في النهاية (حسب الخامة) عشان عدد أوامر الرسم يبقى قليل على الجوال.
export function buildWorld(THREE, o) {
  const { parent, mergeGeometries, anis = 4 } = o;
  const root = new THREE.Group(); root.name = 'world'; parent.add(root);
  const S = new THREE.Group(); root.add(S);   // ثابت (يُدمج)
  const D = new THREE.Group(); root.add(D);   // متحرك/خاص (لا يُدمج)
  const W = {};
  const TL = new THREE.TextureLoader();
  const T = n => { const t = TL.load('./assets/' + n + '.webp'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = anis; return t; };
  const mat = (p, tile = 0) => { const m = new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.8, metalness: 0 }, p)); m.userData.tile = tile; return m; };

  const MW = {
    floor: mat({ map: T('floor_concrete'), color: 0xc4c7ca, roughness: 0.38, metalness: 0.05 }, 4),
    ceil: mat({ map: T('plaster'), color: 0xf1efe9, roughness: 0.95, emissive: 0x9a9890, emissiveIntensity: 0.55 }, 2),
    plaster: mat({ map: T('plaster'), color: 0xf1efe9, roughness: 0.92 }, 2),
    pitWall: mat({ map: T('plaster'), color: 0xc9c5bb, roughness: 0.95 }, 1.5),
    clad: mat({ map: T('metal_ribbed'), color: 0xffffff, roughness: 0.55, metalness: 0.35 }, 1.2),
    door: mat({ map: T('metal_ribbed'), color: 0xd4d8dc, roughness: 0.5, metalness: 0.4 }, [1.2, 1.2]),
    ceiling: mat({ map: T('ceiling_truss'), roughness: 0.85 }, [7, 3.5]),
    asphalt: mat({ map: T('asphalt'), color: 0xd0d0d0, roughness: 0.92 }, 4),
    grass: mat({ map: T('grass'), color: 0xc8d6b0, roughness: 1 }, 2.5),
    diamond: mat({ map: T('diamond_plate'), color: 0x8c9096, roughness: 0.45, metalness: 0.7 }, 0.6),
    tileW: mat({ map: T('tile_white'), roughness: 0.3 }, 1.25),
    tileG: mat({ map: T('tile_grey'), roughness: 0.6 }, 0.9),
    tileL: mat({ map: T('tile_grey'), color: 0xe9e7e2, roughness: 0.5 }, 1.2),
    rug: mat({ map: T('prayer_rug'), roughness: 1 }, [5.4, 5]),
    wood: mat({ map: T('wood_slat'), roughness: 0.6 }, 1.2),
    tire: mat({ map: T('tire_tread'), color: 0x777777, roughness: 0.9 }, [0.6, 0.6]),
    charcoal: mat({ color: 0x3a3e44, roughness: 0.85 }),
    dark: mat({ color: 0x24272b, roughness: 0.6, metalness: 0.4 }),
    orange: mat({ color: 0xe8711f, roughness: 0.55 }),
    yellow: mat({ color: 0xf2c200, roughness: 0.5 }),
    blue: mat({ color: 0x1f4fa8, roughness: 0.42, metalness: 0.35 }),
    red: mat({ color: 0xb3261e, roughness: 0.45, metalness: 0.3 }),
    galv: mat({ color: 0xb9bec4, roughness: 0.35, metalness: 0.8 }),
    steel: mat({ color: 0xc7ccd1, roughness: 0.22, metalness: 0.9 }),
    white: mat({ color: 0xf4f4f2, roughness: 0.25 }),
    cream: mat({ color: 0xe8dfca, roughness: 0.7 }),
    gold: mat({ color: 0xc9a043, roughness: 0.35, metalness: 0.75 }),
    greenD: mat({ color: 0x1d4a2c, roughness: 0.9 }),
    lamp: mat({ color: 0xffffff, emissive: 0xfff4e0, emissiveIntensity: 0.55 }),
    rubber: mat({ color: 0x151515, roughness: 0.9 }),
    leaf: mat({ color: 0x3f7a35, roughness: 0.9, flatShading: true }),
    trunk: mat({ color: 0x5a4632, roughness: 0.95 }),
    soil: mat({ color: 0x3b2f25, roughness: 1 }),
    concrete: mat({ map: T('plaster'), color: 0xa3a39e, roughness: 0.95 }, 2),
    card: mat({ color: 0xc89a62, roughness: 0.85 }),
    label: mat({ color: 0xf2f2f2, roughness: 0.6 }),
  };
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xa9c2d0, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
  const mirror = new THREE.MeshStandardMaterial({ color: 0xdfe6ea, roughness: 0.04, metalness: 1 });

  /* ---------- أدوات بناء ---------- */
  const COL = [];
  const col = (x0, x1, z0, z1, y0 = 0, y1 = 3, extra) => { const c = Object.assign({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y0, y1 }, extra || {}); COL.push(c); return c; };
  const tileOf = m => (m && m.userData && m.userData.tile) || 0;
  function uvScale(uv, i, du, dv, t) { if (!t) return; const tu = Array.isArray(t) ? t[0] : t, tv = Array.isArray(t) ? t[1] : t; uv.setXY(i, uv.getX(i) * du / tu, uv.getY(i) * dv / tv); }
  function addBox(w, h, d, m, p, r, par = S) {
    const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv;
    const mats = Array.isArray(m) ? m : null, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) uvScale(uv, f * 4 + k, dims[f][0], dims[f][1], tileOf(mats ? mats[f] : m));
    const me = new THREE.Mesh(g, m); me.position.set(...p); if (r) me.rotation.set(...r); par.add(me); return me;
  }
  function addPlane(w, h, m, p, r, par = S) { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uvScale(uv, i, w, h, tileOf(m)); const me = new THREE.Mesh(g, m); me.position.set(...p); if (r) me.rotation.set(...r); par.add(me); return me; }
  // أرضية بإحداثيات عالمية للخامة (عشان القطع المتجاورة ما يبان بينها خط)
  function floorRect(x0, x1, z0, z1, y, m, par = S) {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
    const t = tileOf(m) || 1, tu = Array.isArray(t) ? t[0] : t, tv = Array.isArray(t) ? t[1] : t, pos = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / tu, -pos.getZ(i) / tv);
    const me = new THREE.Mesh(g, m); par.add(me); return me;
  }
  const cyl = (r1, r2, h, s = 16) => new THREE.CylinderGeometry(r1, r2, h, s);
  function addMesh(geo, m, p, r, par = S) { const me = new THREE.Mesh(geo, m); me.position.set(...p); if (r) me.rotation.set(...r); par.add(me); return me; }
  function inst(geo, m, list, par = root) {
    const im = new THREE.InstancedMesh(geo, m, list.length), ob = new THREE.Object3D();
    list.forEach((t, i) => { ob.position.set(t[0], t[1], t[2]); ob.rotation.set(t[3] || 0, t[4] || 0, t[5] || 0); const s = t[6] || 1; ob.scale.set(s, t[7] || s, t[8] || s); ob.updateMatrix(); im.setMatrixAt(i, ob.matrix); });
    im.receiveShadow = true; par.add(im); return im;
  }
  // جدار ثابت x يمتد على z. mPos = وجه +x ، mNeg = وجه -x. gaps = [[مركز, عرض, ارتفاع الفتحة]]
  function wallX(x, z0, z1, h, mPos, mNeg, gaps = [], op = {}) {
    const th = op.th || 0.2, segs = []; let z = z0;
    gaps.slice().sort((a, b) => a[0] - b[0]).forEach(([c, w, gh]) => { const a = c - w / 2, b = c + w / 2; if (a > z) segs.push([z, a, 0, h]); segs.push([a, b, gh, h]); z = b; });
    if (z < z1) segs.push([z, z1, 0, h]);
    segs.forEach(([a, b, ya, yb]) => {
      const L = b - a, H = yb - ya; if (H < 0.01 || L < 0.01) return;
      addBox(th, H, L, [mPos, mNeg, mPos, mPos, mPos, mPos], [x, ya + H / 2, (a + b) / 2]); col(x - th / 2, x + th / 2, a, b, ya, yb, { wall: true });
      if (op.band && ya === 0) { const s = op.band, bx = x + s * (th / 2 + 0.012); addBox(0.02, 1.2, L, MW.charcoal, [bx, 0.6, (a + b) / 2]); addBox(0.022, 0.12, L, MW.orange, [bx, 1.26, (a + b) / 2]); }
    });
  }
  // جدار ثابت z يمتد على x. mPos = وجه +z ، mNeg = وجه -z
  function wallZ(z, x0, x1, h, mPos, mNeg, gaps = [], op = {}) {
    const th = op.th || 0.2, segs = []; let x = x0;
    gaps.slice().sort((a, b) => a[0] - b[0]).forEach(([c, w, gh]) => { const a = c - w / 2, b = c + w / 2; if (a > x) segs.push([x, a, 0, h]); segs.push([a, b, gh, h]); x = b; });
    if (x < x1) segs.push([x, x1, 0, h]);
    segs.forEach(([a, b, ya, yb]) => {
      const L = b - a, H = yb - ya; if (H < 0.01 || L < 0.01) return;
      addBox(L, H, th, [mPos, mPos, mPos, mPos, mPos, mNeg], [(a + b) / 2, ya + H / 2, z]); col(a, b, z - th / 2, z + th / 2, ya, yb, { wall: true });
      if (op.band && ya === 0) { const s = op.band, bz = z + s * (th / 2 + 0.012); addBox(L, 1.2, 0.02, MW.charcoal, [(a + b) / 2, 0.6, bz]); addBox(L, 0.12, 0.022, MW.orange, [(a + b) / 2, 1.26, bz]); }
    });
  }
  // كل اللافتات في نسيج واحد (أطلس) = أمر رسم واحد بعد الدمج
  const SA = { c: document.createElement('canvas'), y: 0, draws: [] }; SA.c.width = 512; SA.c.height = 2048; SA.g = SA.c.getContext('2d');
  SA.t = new THREE.CanvasTexture(SA.c); SA.t.colorSpace = THREE.SRGBColorSpace; SA.t.anisotropy = anis;
  MW.signs = mat({ map: SA.t, roughness: 0.7 });
  if (document.fonts) document.fonts.load('700 40px Tajawal').then(() => { SA.draws.forEach(f => f()); SA.t.needsUpdate = true; }).catch(() => { });
  function sign(txt, p, ry, w = 1.3, h = 0.32) {
    const ch = Math.round(512 * h / w), top = SA.y; SA.y += ch + 4; const g = SA.g, H = SA.c.height;
    const draw = () => { g.fillStyle = '#2b2f34'; g.fillRect(0, top, 512, ch); g.fillStyle = '#e8711f'; g.fillRect(0, top + ch - 10, 512, 10);
      g.fillStyle = '#ffffff'; g.font = `700 ${Math.round(ch * 0.5)}px "Tajawal","Segoe UI",Tahoma,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.fillText(txt, 256, top + ch / 2 - 4); };
    draw(); SA.draws.push(draw); SA.t.needsUpdate = true;
    const geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (top + (1 - uv.getY(i)) * ch) / H);
    const me = new THREE.Mesh(geo, MW.signs); me.position.set(...p); me.rotation.y = ry; S.add(me); return me;
  }

  /* ============ التخطيط ============ */
  const HALL = { x0: -8, x1: 6, z0: -9, z1: 9, H: 6 }, ROOM_H = 3.2;
  const DOORS_Z = [-6, 0, 6], DW = 3.8, DH = 4.3;

  /* ---------- الأرضيات ---------- */
  const PIT = { x0: -3, x1: 3, z0: 5.55, z1: 6.45, sx: -5.2, y: -1.75, steps: 10 };
  floorRect(HALL.x0, HALL.x1, HALL.z0, PIT.z0, 0.002, MW.floor);
  floorRect(HALL.x0, HALL.x1, PIT.z1, HALL.z1, 0.002, MW.floor);
  floorRect(HALL.x0, PIT.sx, PIT.z0, PIT.z1, 0.002, MW.floor);
  floorRect(PIT.x1, HALL.x1, PIT.z0, PIT.z1, 0.002, MW.floor);
  floorRect(-14, -8, -9, 1, 0.002, MW.floor);           // المستودع + العدة
  floorRect(-14, -8, 1, 5.4, 0.002, MW.floor);           // تحت سجاد المصلى
  floorRect(-14, -8, 5.4, 9, 0.002, MW.tileG);           // الحمام
  floorRect(-4, 6, 9, 14, 0.002, MW.tileL);              // الاستقبال + الكاميرات
  floorRect(6, 34, -16, 22, 0.003, MW.asphalt);          // الحوش
  // عشب حول كل شي (مقصوص حول المبنى عشان ما يغطي حفرة الفحص)
  floorRect(-60, 70, -50, -9.2, -0.03, MW.grass); floorRect(-60, 70, 9.2, 60, -0.03, MW.grass);
  floorRect(-60, -14.2, -9.2, 9.2, -0.03, MW.grass); floorRect(6.2, 70, -9.2, 9.2, -0.03, MW.grass);

  /* ---------- جدران الصالة ---------- */
  // الواجهة (x=6): ٣ بوابات رول
  wallX(6, HALL.z0 - 0.1, HALL.z1 + 0.1, HALL.H, MW.clad, MW.plaster, DOORS_Z.map(z => [z, DW, DH]), { band: -1 });
  // الجدار الخلفي (x=-8): أبواب الغرف الخلفية
  const G_PARTS = [-6, 1.4, 2.4], G_TOOLS = [-1, 2.2, 2.6], G_PRAY = [3.2, 1.1, 2.2], G_BATH = [7.9, 1.0, 2.2];
  wallX(-8, HALL.z0 - 0.1, 5.4, HALL.H, MW.plaster, MW.plaster, [G_PARTS, G_TOOLS, G_PRAY], { band: 1 });
  wallX(-8, 5.4, HALL.z1 + 0.1, HALL.H, MW.plaster, MW.tileW, [G_BATH], { band: 1 });
  // الجانبين
  wallZ(HALL.z0, -14.1, HALL.x1 + 0.1, HALL.H, MW.plaster, MW.clad, [], { band: 1 });
  wallZ(HALL.z1, HALL.x0, -4, HALL.H, MW.clad, MW.plaster, [], { band: -1 });
  wallZ(HALL.z1, -4, HALL.x1 + 0.1, HALL.H, MW.plaster, MW.plaster, [[3, 1.2, 2.3]], { band: -1 });
  // جلد خارجي للجدار العالي فوق سطوح الغرف المنخفضة
  addBox(0.02, HALL.H - ROOM_H - 0.2, 18.2, MW.clad, [-8.11, (HALL.H + ROOM_H + 0.2) / 2, 0]);
  addBox(10.1, HALL.H - ROOM_H - 0.2, 0.02, MW.clad, [1.05, (HALL.H + ROOM_H + 0.2) / 2, 9.11]);
  // السقف والجملون
  addPlane(HALL.x1 - HALL.x0, HALL.z1 - HALL.z0, MW.ceiling, [(HALL.x0 + HALL.x1) / 2, HALL.H - 0.02, 0], [Math.PI / 2, 0, 0]);
  addBox(HALL.x1 - HALL.x0 + 0.4, 0.2, HALL.z1 - HALL.z0 + 0.4, MW.charcoal, [(HALL.x0 + HALL.x1) / 2, HALL.H + 0.1, 0]);
  addBox(0.12, 0.4, HALL.z1 - HALL.z0 + 0.4, MW.orange, [HALL.x1 + 0.17, HALL.H + 0.05, 0]);
  // إنارة السقف (بدون توهج)
  const lamps = []; for (let x = -6; x <= 4; x += 2.5) for (const z of [-6, -2, 2, 6]) lamps.push([x, HALL.H - 0.35, z]);
  inst(new THREE.BoxGeometry(1.6, 0.06, 0.2), MW.lamp, lamps);

  /* ---------- بوابات الرول (مفتوحة افتراضياً) ---------- */
  const doors = DOORS_Z.map((z, i) => {
    // إطار برتقالي من برا
    addBox(0.12, DH + 0.15, 0.16, MW.orange, [6.16, (DH + 0.15) / 2, z - DW / 2 - 0.08]);
    addBox(0.12, DH + 0.15, 0.16, MW.orange, [6.16, (DH + 0.15) / 2, z + DW / 2 + 0.08]);
    addBox(0.12, 0.16, DW + 0.32, MW.orange, [6.16, DH + 0.08, z]);
    addMesh(cyl(0.28, 0.28, DW, 16), MW.galv, [5.7, DH + 0.3, z], [Math.PI / 2, 0, 0]);   // صندوق اللفّة
    addBox(0.18, 0.16, 0.5, MW.dark, [6.2, 4.95, z]);                                     // كشاف
    const g = new THREE.Group(); g.position.set(5.85, DH, z); D.add(g);
    const curtain = new THREE.Mesh(new THREE.PlaneGeometry(DW, DH), MW.door); curtain.rotation.y = Math.PI / 2; curtain.position.y = -DH / 2; g.add(curtain);
    const back = curtain.clone(); back.rotation.y = -Math.PI / 2; g.add(back);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, DW), MW.dark); g.add(bar);
    const c = col(5.75, 5.95, z - DW / 2, z + DW / 2, 0, DH, { door: i });
    return { z, open: 1, target: 1, g, curtain, back, bar, c };
  });
  const switches = DOORS_Z.map((z, i) => {
    const sz = z - DW / 2 - 0.5, g = new THREE.Group(); g.position.set(5.86, 1.3, sz); S.add(g);
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.2), MW.yellow));
    const up = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 0.05), MW.dark); up.position.set(-0.04, 0.07, 0); g.add(up);
    const dn = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 0.05), MW.red); dn.position.set(-0.04, -0.05, 0); g.add(dn);
    return new THREE.Vector3(5.8, 1.3, sz);
  });
  // مفتاح رافعة السيارة (على العمود الأمامي للرافعة اللي في البوابة ٢)
  (function () { const g = new THREE.Group(); g.position.set(0.0, 1.25, -1.4); S.add(g); g.add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.22), MW.charcoal)); const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 0.06), MW.yellow); b1.position.set(0.04, 0.08, 0); g.add(b1); const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 0.06), MW.red); b2.position.set(0.04, -0.06, 0); g.add(b2); })();
  const liftSwitch = new THREE.Vector3(0.1, 1.25, -1.4);
  // أعمدة رافعة السيارة (من v4) + طاولة القطع: تصادم فقط
  [-1.4, 1.4].forEach(z => col(-0.3, 0, z - 0.15, z + 0.15, 0, 2.9));
  col(2.25, 3.75, -2.8, -1.9, 0, 0.82);
  function placeDoor(d) { const k = Math.max(0.02, 1 - d.open); d.curtain.scale.y = d.back.scale.y = k; d.curtain.position.y = d.back.position.y = -DH * k / 2; d.bar.position.y = -DH * k; d.c.off = d.open > 0.6; }
  doors.forEach(placeDoor);
  // عمود حماية أصفر جنب كل بوابة
  const bol = []; DOORS_Z.forEach(z => { bol.push([6.45, 0.5, z - DW / 2 - 0.25], [6.45, 0.5, z + DW / 2 + 0.25]); col(6.35, 6.55, z - DW / 2 - 0.35, z - DW / 2 - 0.15, 0, 1); col(6.35, 6.55, z + DW / 2 + 0.15, z + DW / 2 + 0.35, 0, 1); });
  inst(cyl(0.09, 0.09, 1, 14), MW.yellow, bol);

  /* ---------- خطوط الأرضية الصفراء ---------- */
  [-3, 3].forEach(z => addBox(11.6, 0.004, 0.09, MW.yellow, [0, 0.006, z]));
  addBox(0.09, 0.004, 17.6, MW.yellow, [-5.9, 0.006, 0]);    // ممر المشاة

  /* ---------- البوابة ١: رافعة زرقاء بعمودين ---------- */
  (function liftA() {
    const zc = -6;
    [-1.4, 1.4].forEach(dz => { addBox(0.26, 2.8, 0.26, MW.blue, [-0.15, 1.4, zc + dz]); addBox(0.55, 0.03, 0.55, MW.dark, [-0.15, 0.015, zc + dz]); col(-0.3, 0, zc + dz - 0.15, zc + dz + 0.15, 0, 2.8); });
    addBox(0.18, 0.1, 3.06, MW.blue, [-0.15, 2.82, zc]);
    [[-0.75, 1], [0.75, 1], [-0.75, -1], [0.75, -1]].forEach(([x, s]) => { addBox(0.08, 0.06, 1.05, MW.dark, [x * 0.5 - 0.15, 0.12, zc + s * 0.9], [0, -Math.sign(x) * s * 0.55, 0]); addMesh(cyl(0.07, 0.07, 0.05), MW.yellow, [x - 0.15, 0.17, zc + s * 0.62]); });
  })();

  /* ---------- البوابة ٣: حفرة الفحص بالدرج ---------- */
  (function pit() {
    const { x0, x1, z0, z1, sx, y } = PIT, Dp = -y, run = (x0 - sx) / PIT.steps, rise = Dp / PIT.steps;
    addBox(x1 - sx, Dp, 0.2, MW.pitWall, [(sx + x1) / 2, y / 2, z0 - 0.1]); col(sx, x1, z0 - 0.2, z0, y, 0);
    addBox(x1 - sx, Dp, 0.2, MW.pitWall, [(sx + x1) / 2, y / 2, z1 + 0.1]); col(sx, x1, z1, z1 + 0.2, y, 0);
    addBox(0.2, Dp, z1 - z0 + 0.4, MW.pitWall, [x1 + 0.1, y / 2, (z0 + z1) / 2]); col(x1, x1 + 0.2, z0, z1, y, 0);
    addBox(0.2, Dp, z1 - z0 + 0.4, MW.pitWall, [sx - 0.1, y / 2, (z0 + z1) / 2]);   // بدون تصادم: الدرج يطلع للأرضية من هنا
    floorRect(x0 - 0.01, x1, z0, z1, y, MW.floor);
    for (let i = 0; i < PIT.steps; i++) { const top = -(i + 1) * rise, xa = sx + i * run; if (Dp + top > 0.01) addBox(run, Dp + top, z1 - z0, MW.pitWall, [xa + run / 2, (y + top) / 2, (z0 + z1) / 2]); addBox(run * 0.55, 0.012, z1 - z0 - 0.08, MW.diamond, [xa + run * 0.4, top + 0.006, (z0 + z1) / 2]); }
    // حافة صفراء + دربزين على الدرج
    [z0 - 0.06, z1 + 0.06].forEach(z => addBox(x1 - x0, 0.06, 0.12, MW.yellow, [(x0 + x1) / 2, 0.03, z]));
    [z0 - 0.1, z1 + 0.1].forEach(z => {
      [sx + 0.1, (sx + x0) / 2, x0 - 0.1].forEach(x => addMesh(cyl(0.035, 0.035, 1.05, 10), MW.yellow, [x, 0.525, z]));
      addBox(x0 - sx, 0.07, 0.07, MW.yellow, [(sx + x0) / 2, 1.05, z]); addBox(x0 - sx, 0.05, 0.05, MW.yellow, [(sx + x0) / 2, 0.55, z]);
      col(sx, x0, z - 0.06, z + 0.06, 0, 1.1);
    });
    // إنارة جدران الحفرة + شبك تصريف + خزانة عدة في آخر الحفرة
    inst(new THREE.BoxGeometry(0.9, 0.08, 0.06), MW.lamp, [[-1.5, -0.55, z0 + 0.03], [1, -0.55, z0 + 0.03], [-1.5, -0.55, z1 - 0.03], [1, -0.55, z1 - 0.03]]);
    addBox(0.6, 0.01, 0.25, MW.dark, [1.6, y + 0.006, (z0 + z1) / 2]);
    addBox(0.4, 0.9, 0.75, MW.charcoal, [x1 - 0.22, y + 0.45, (z0 + z1) / 2]); addBox(0.41, 0.06, 0.76, MW.orange, [x1 - 0.22, y + 0.8, (z0 + z1) / 2]);
    col(x1 - 0.42, x1, z0, z1, y, y + 0.9);
  })();

  /* ---------- قسم العدة داخل الصالة (جنب الجدار الجنوبي) ---------- */
  (function hallTools() {
    const z = HALL.z0 + 0.49;   // مسافة عن الجدار (كانت الطاولة داخلة فيه 2.5 سم)
    addBox(2.6, 0.06, 0.75, MW.wood, [3.2, 0.92, z]); [[2, -0.3], [4.4, -0.3], [2, 0.3], [4.4, 0.3]].forEach(([x, dz]) => addBox(0.05, 0.9, 0.05, MW.dark, [x, 0.45, z + dz]));
    addBox(2.6, 1.1, 0.03, MW.charcoal, [3.2, 1.75, HALL.z0 + 0.13]);                      // لوحة العدة
    const tools = []; for (let i = 0; i < 14; i++) tools.push([2.05 + i * 0.165, 1.75 + (i % 2) * 0.12, HALL.z0 + 0.16, 0, 0, 0, 1, 0.6 + (i % 4) * 0.12, 1]);
    inst(new THREE.BoxGeometry(0.035, 0.45, 0.02), MW.steel, tools);
    col(1.9, 4.5, HALL.z0 + 0.1, z + 0.4, 0, 1);
    // خزائن عدة فحمي/برتقالي
    [-1.2, 0.2].forEach(x => { addBox(1.3, 1.0, 0.6, MW.charcoal, [x, 0.55, z]); for (let i = 0; i < 5; i++) addBox(1.2, 0.012, 0.01, MW.orange, [x, 0.2 + i * 0.18, z + 0.305]); addBox(1.32, 0.04, 0.62, MW.wood, [x, 1.07, z]); [-0.55, 0.55].forEach(dx => addMesh(cyl(0.04, 0.04, 0.05), MW.rubber, [x + dx, 0.03, z + 0.2], [Math.PI / 2, 0, 0])); });
    col(-1.9, 0.9, HALL.z0 + 0.1, z + 0.35, 0, 1.1);
    // طاولة التفكيك (المرحلة 4): سطح خشب + رجول + لوح فحمي بخط برتقالي
    addBox(1.6, 0.06, 0.7, MW.wood, [-3.1, 0.89, HALL.z0 + 0.5]); [[-3.85, -0.3], [-2.35, -0.3], [-3.85, 0.3], [-2.35, 0.3]].forEach(([x, dz]) => addBox(0.05, 0.86, 0.05, MW.dark, [x, 0.43, HALL.z0 + 0.5 + dz]));
    addBox(1.6, 0.9, 0.03, MW.charcoal, [-3.1, 1.5, HALL.z0 + 0.13]); addBox(1.6, 0.04, 0.032, MW.orange, [-3.1, 1.97, HALL.z0 + 0.13]);
    col(-3.9, -2.3, HALL.z0 + 0.12, HALL.z0 + 0.85, 0, 0.92);
    sign('طاولة التفكيك', [-3.1, 2.28, HALL.z0 + 0.16], 0, 1.3);
    // حامل المحرك (المرحلة 4): هيكل أحمر بعجلات، والمحرك مثبت عليه للتفكيك الداخلي
    (function engineStand() { const sx = -4.6, sz = -7.2;
      addBox(0.7, 0.05, 0.08, MW.red, [sx, 0.05, sz - 0.26]); addBox(0.7, 0.05, 0.08, MW.red, [sx, 0.05, sz + 0.26]); addBox(0.08, 0.05, 0.6, MW.red, [sx - 0.3, 0.05, sz]);
      [[-0.32, -0.26], [0.32, -0.26], [-0.32, 0.26], [0.32, 0.26]].forEach(([dx, dz]) => addMesh(cyl(0.035, 0.035, 0.03, 10), MW.rubber, [sx + dx, 0.02, sz + dz], [Math.PI / 2, 0, 0]));
      addBox(0.08, 0.38, 0.08, MW.red, [sx - 0.3, 0.26, sz]); addBox(0.3, 0.06, 0.06, MW.red, [sx - 0.15, 0.42, sz]); addBox(0.5, 0.03, 0.2, MW.dark, [sx, 0.435, sz]);
      col(sx - 0.38, sx + 0.38, sz - 0.32, sz + 0.32, 0, 1.05);
    })();
    // كمبروسر هواء + كفرات
    addMesh(cyl(0.28, 0.28, 1.1, 18), MW.red, [-6.5, 0.4, HALL.z0 + 0.5], [0, 0, Math.PI / 2]); addBox(0.5, 0.35, 0.35, MW.dark, [-6.5, 0.85, HALL.z0 + 0.5]); col(-7.1, -5.9, HALL.z0 + 0.1, HALL.z0 + 0.8, 0, 1.1);
    const tires = []; for (let i = 0; i < 4; i++) tires.push([-4.6, 0.1 + i * 0.21, HALL.z0 + 0.55, Math.PI / 2, 0, i * 0.4]);
    inst(new THREE.TorusGeometry(0.28, 0.1, 10, 24), MW.tire, tires); col(-5, -4.2, HALL.z0 + 0.1, HALL.z0 + 0.95, 0, 1);
  })();

  /* ---------- الغرف الخلفية (x من -14 إلى -8) ---------- */
  // الجدار الخارجي الخلفي x=-14 (فيه فتحة المحراب)
  const MIH = { z: 3.2, w: 0.9, h: 2.4, d: 0.45 };
  wallX(-14, HALL.z0 - 0.1, 5.4, ROOM_H, MW.plaster, MW.clad, [[MIH.z, MIH.w, MIH.h]]);
  wallX(-14, 5.4, HALL.z1 + 0.1, ROOM_H, MW.tileW, MW.clad);
  wallZ(HALL.z1, -14.1, -8, ROOM_H, MW.clad, MW.tileW);
  wallZ(-3, -14, -8, ROOM_H, MW.plaster, MW.plaster);
  wallZ(1, -14, -8, ROOM_H, MW.plaster, MW.plaster);
  wallZ(5.4, -14, -8, ROOM_H, MW.tileW, MW.plaster);
  addPlane(6, 18, MW.ceil, [-11, ROOM_H - 0.01, 0], [Math.PI / 2, 0, 0]);
  addBox(6.4, 0.2, 18.4, MW.charcoal, [-11, ROOM_H + 0.1, 0]);
  inst(new THREE.BoxGeometry(0.6, 0.03, 0.6), MW.lamp, [[-11, ROOM_H - 0.03, -6], [-11, ROOM_H - 0.03, -1], [-12.4, ROOM_H - 0.03, 3.2], [-9.6, ROOM_H - 0.03, 3.2], [-11, ROOM_H - 0.03, 7.2]]);
  // لافتات فوق الأبواب
  sign('قطع الغيار', [-7.88, 2.75, -6], Math.PI / 2); sign('العدة', [-7.88, 2.9, -1], Math.PI / 2, 1.0); sign('المصلى', [-7.88, 2.55, 3.2], Math.PI / 2, 1.0); sign('دورة المياه', [-7.88, 2.55, 7.9], Math.PI / 2, 1.1);

  /* ---------- المستودع: رفوف قطع الغيار ---------- */
  const bins = [], bottles = [], boxes = [], uprights = [];
  function rack(x0, z0, along, len, dep = 0.6, h = 2.2, lv = 4) {
    const ax = along === 'x', cx = ax ? x0 + len / 2 : x0, cz = ax ? z0 : z0 + len / 2, n = Math.max(2, Math.round(len / 1.2) + 1);
    for (let i = 0; i < n; i++) { const t = -len / 2 + i * len / (n - 1); [-dep / 2, dep / 2].forEach(d => uprights.push(ax ? [cx + t, h / 2, cz + d] : [cx + d, h / 2, cz + t])); }
    for (let l = 0; l < lv; l++) {
      const y = 0.15 + l * (h - 0.25) / (lv - 1);
      addBox(ax ? len : dep, 0.03, ax ? dep : len, MW.galv, [cx, y, cz]);
      if (l === lv - 1) { for (let k = 0; k < Math.floor(len / 0.6); k++) { const t = -len / 2 + 0.3 + k * 0.6; boxes.push(ax ? [cx + t, y + 0.17, cz, 0, 0, 0, 1, 1, 1] : [cx, y + 0.17, cz + t]); } continue; }
      for (let k = 0; k < Math.floor(len / 0.4); k++) { const t = -len / 2 + 0.2 + k * 0.4, p = ax ? [cx + t, y + 0.1, cz] : [cx, y + 0.1, cz + t];
        if ((l + k) % 3 === 0) { bottles.push([p[0] - (ax ? 0.08 : 0), y + 0.14, p[2] - (ax ? 0 : 0.08)], [p[0] + (ax ? 0.08 : 0), y + 0.14, p[2] + (ax ? 0 : 0.08)]); }
        else bins.push([p[0], p[1], p[2], 0, ax ? 0 : Math.PI / 2, 0]); }
    }
    col(ax ? x0 : x0 - dep / 2, ax ? x0 + len : x0 + dep / 2, ax ? z0 - dep / 2 : z0, ax ? z0 + dep / 2 : z0 + len, 0, h);
  }
  rack(-13.4, -8.6, 'x', 4.6); rack(-13.6, -8.0, 'z', 4.4); rack(-11.6, -6.6, 'x', 3.0, 0.5); rack(-11.6, -4.9, 'x', 3.0, 0.5);
  inst(new THREE.BoxGeometry(0.035, 1, 0.035), MW.galv, uprights.map(u => [u[0], u[1], u[2], 0, 0, 0, 1, 2.2, 1]));
  inst(new THREE.BoxGeometry(0.36, 0.18, 0.4), MW.charcoal, bins);
  inst(new THREE.BoxGeometry(0.12, 0.06, 0.005), MW.label, bins.map(b => [b[0] + (b[4] ? 0.201 : 0), b[1], b[2] + (b[4] ? 0 : 0.201), 0, b[4] || 0, 0]));
  inst(cyl(0.05, 0.05, 0.24, 10), MW.galv, bottles);
  inst(new THREE.BoxGeometry(0.5, 0.3, 0.4), MW.card, boxes);
  sign('مستودع قطع الغيار', [-11, 2.7, -8.88], 0, 1.8, 0.36);
  // طاولة عرض القطع (المرحلة 2.7): سطحها y=0.9، ملاصقة لجدار غرفة العدة
  addBox(3.0, 0.04, 0.65, MW.charcoal, [-9.9, 0.88, -3.425]);   // طالت 3 م للدفعة 2
  [[-11.36, -3.71], [-8.44, -3.71], [-11.36, -3.14], [-8.44, -3.14], [-9.9, -3.71], [-9.9, -3.14]].forEach(([x, z]) => addBox(0.04, 0.86, 0.04, MW.galv, [x, 0.43, z]));
  addBox(2.9, 0.03, 0.55, MW.galv, [-9.9, 0.25, -3.425]);
  col(-11.4, -8.4, -3.75, -3.1, 0, 0.9);

  /* ---------- غرفة العدة ---------- */
  (function toolRoom() {
    addBox(0.03, 1.2, 3.0, MW.charcoal, [-13.87, 1.7, -1]);
    const t = []; for (let i = 0; i < 16; i++) t.push([-13.84, 1.65 + (i % 2) * 0.15, -2.35 + i * 0.18, 0, 0, 0, 1, 0.6 + (i % 5) * 0.1, 1]);
    inst(new THREE.BoxGeometry(0.02, 0.45, 0.035), MW.steel, t);
    addBox(0.75, 0.06, 2.6, MW.wood, [-13.52, 0.92, -1]); [[-13.82, -2.2], [-13.22, -2.2], [-13.82, 0.2], [-13.22, 0.2]].forEach(([x, z]) => addBox(0.05, 0.9, 0.05, MW.dark, [x, 0.45, z]));
    addBox(0.2, 0.14, 0.12, MW.blue, [-13.35, 1.02, 0]);       // منجلة
    col(-13.9, -13.12, -2.4, 0.4, 0, 1);
    addBox(2.9, 1.06, 0.62, MW.charcoal, [-11.2, 0.56, -2.5]); for (let i = 0; i < 5; i++) addBox(2.8, 0.012, 0.01, MW.orange, [-11.2, 0.2 + i * 0.18, -2.18]);
    addBox(2.92, 0.04, 0.64, MW.wood, [-11.2, 1.1, -2.5]); col(-12.7, -9.7, -2.85, -2.15, 0, 1.15);
  })();

  /* ---------- المصلى + المحراب المجسّم ---------- */
  (function prayer() {
    // سجاد: الأقواس متجهة للقبلة (-x)
    const rug = addPlane(4.3, 5.9, MW.rug, [-11, 0.006, 3.2], [-Math.PI / 2, 0, Math.PI / 2]); rug.userData.tag = 'rug';
    // المحراب: تجويف في جدار القبلة x=-14
    const { z, w, h, d } = MIH, xb = -14.1;
    addBox(0.04, h, w, MW.cream, [xb - d, h / 2, z]);                              // ظهر التجويف
    addBox(d, h, 0.04, MW.cream, [xb - d / 2, h / 2, z - w / 2]); addBox(d, h, 0.04, MW.cream, [xb - d / 2, h / 2, z + w / 2]);
    addBox(d, 0.04, w, MW.cream, [xb - d / 2, h, z]); addBox(d, 0.04, w, MW.cream, [xb - d / 2, 0.02, z]);
    col(-14.7, -14, z - w / 2 - 0.1, z + w / 2 + 0.1, 0, ROOM_H, { niche: true });   // تجويف المحراب (خلف الجدار عمداً)
    // قوس مدبّب ذهبي حول الفتحة (مجسّم)
    const sh = new THREE.Shape(); const ow = 0.75, iw = w / 2, sp = 1.6;
    sh.moveTo(ow, sp); sh.quadraticCurveTo(ow, 2.45, 0, 2.8); sh.quadraticCurveTo(-ow, 2.45, -ow, sp); sh.lineTo(-iw, sp); sh.quadraticCurveTo(-iw, 2.2, 0, h); sh.quadraticCurveTo(iw, 2.2, iw, sp); sh.closePath();
    const ag = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false, curveSegments: 18 }); ag.rotateY(Math.PI / 2);
    addMesh(ag, MW.gold, [-13.9 + 0.0, 0, z]).userData.tag = 'mihrabArch';
    [-1, 1].forEach(s => addBox(0.08, sp, ow - iw, MW.gold, [-13.86, sp / 2, z + s * (iw + ow) / 2]));
    // نجمة ثمانية على ظهر المحراب
    [0, Math.PI / 4].forEach(r => addBox(0.02, 0.26, 0.26, MW.gold, [xb - d + 0.03, 1.75, z], [r, 0, 0]));
    addBox(0.02, 0.22, 2.4, MW.wood, [-13.88, 3.0, z]);                     // شريط خشبي فوق المحراب
    // رف مصاحف منخفض + حوامل
    addBox(3, 0.7, 0.32, MW.wood, [-11, 0.35, 1.28]); col(-12.5, -9.5, 1.1, 1.45, 0, 0.7);
    const books = []; for (let i = 0; i < 18; i++) books.push([-12.3 + i * 0.15, 0.82, 1.28, 0, 0, 0, 1, 1 + (i % 3) * 0.1, 1]);
    inst(new THREE.BoxGeometry(0.05, 0.22, 0.16), MW.greenD, books);
    [-12, -11, -10].forEach(x => [0.6, -0.6].forEach(r => addBox(0.3, 0.02, 0.2, MW.wood, [x, 0.82, 1.28], [r, 0, 0])));
    // مغسلة وضوء ستانلس + رف أحذية في الصالة جنب باب المصلى
    addBox(0.5, 0.25, 1.2, MW.steel, [-7.62, 0.85, 1.8]); [1.5, 2.1].forEach(zz => addMesh(cyl(0.015, 0.015, 0.3, 8), MW.steel, [-7.8, 1.12, zz]));
    addBox(0.3, 0.75, 0.04, MW.tileG, [-7.86, 1.35, 1.8]); col(-7.9, -7.35, 1.2, 2.4, 0, 1);
    addBox(0.35, 0.9, 0.8, MW.wood, [-7.7, 0.45, 4.35]); col(-7.9, -7.5, 3.95, 4.75, 0, 0.9);
  })();

  /* ---------- الحمام ---------- */
  (function bath() {
    addBox(0.55, 0.18, 0.42, MW.white, [-10.4, 0.82, 5.71]); addMesh(cyl(0.02, 0.02, 0.18, 8), MW.steel, [-10.4, 0.98, 5.58]);
    addBox(0.9, 0.7, 0.01, mirror, [-10.4, 1.6, 5.51]); addBox(0.12, 0.22, 0.08, MW.steel, [-11.05, 1.25, 5.54]); addBox(0.3, 0.38, 0.12, MW.steel, [-9.7, 1.45, 5.56]);
    addMesh(cyl(0.14, 0.13, 0.5, 14), MW.steel, [-9.2, 0.25, 5.7]); col(-10.7, -10.1, 5.5, 5.95, 0, 1);
    // كابينة المرحاض
    wallX(-12, 5.4, 9, 2.4, MW.tileW, MW.tileW, [[7.4, 0.8, 2.1]], { th: 0.08 });
    const hinge = new THREE.Group(); hinge.position.set(-12, 1.04, 7.8); hinge.rotation.y = -1.2; D.add(hinge); const dr = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.05, 0.76), MW.white); dr.position.z = -0.38; hinge.add(dr); W.stall = { hinge, open: true, target: true, pos: new THREE.Vector3(-11.9, 1.1, 7.4), c: col(-12.05, -11.95, 7.0, 7.8, 0, 2.1, { off: true }) };
    addBox(0.55, 0.42, 0.38, MW.white, [-13.3, 0.21, 7.4]); addBox(0.2, 0.42, 0.42, MW.white, [-13.79, 0.55, 7.4]);   // كان خزان المرحاض داخل الجدار 5 سم addBox(0.5, 0.03, 0.37, MW.white, [-13.3, 0.43, 7.4]);
    col(-13.9, -13, 7.15, 7.65, 0, 0.8);
  })();

  /* ---------- الاستقبال + غرفة الكاميرات ---------- */
  (function office() {
    wallZ(14, -4.1, 6.1, ROOM_H, MW.clad, MW.plaster);
    wallX(-4, 9, 14, ROOM_H, MW.plaster, MW.clad);
    wallX(0, 9.1, 13.9, ROOM_H, MW.plaster, MW.plaster, [[11.5, 1.0, 2.2]], { th: 0.12 });
    // الواجهة الزجاجية x=6 مع باب
    const gx = 6; addBox(0.2, 0.05, 5, MW.charcoal, [gx, 0.025, 11.5]); addBox(0.2, 0.3, 5, MW.charcoal, [gx, ROOM_H - 0.15, 11.5]);
    [9.05, 10.3, 10.8, 12.2, 12.7, 13.95].forEach(z => addBox(0.12, ROOM_H, 0.08, MW.charcoal, [gx, ROOM_H / 2, z]));
    [[9.05, 10.3], [12.7, 13.95]].forEach(([a, b]) => { addPlane(b - a, ROOM_H - 0.6, glass, [gx, ROOM_H / 2, (a + b) / 2], [0, Math.PI / 2, 0], D); col(gx - 0.1, gx + 0.1, a, b, 0, ROOM_H, { wall: true }); });
    addPlane(0.5, ROOM_H - 0.6, glass, [gx, ROOM_H / 2, 10.55], [0, Math.PI / 2, 0], D); addPlane(0.5, ROOM_H - 0.6, glass, [gx, ROOM_H / 2, 12.45], [0, Math.PI / 2, 0], D);
    col(gx - 0.1, gx + 0.1, 10.3, 10.8, 0, ROOM_H, { wall: true }); col(gx - 0.1, gx + 0.1, 12.2, 12.7, 0, ROOM_H, { wall: true });
    addPlane(10, 5, MW.ceil, [1, ROOM_H - 0.01, 11.5], [Math.PI / 2, 0, 0]); addBox(10.4, 0.2, 5.4, MW.charcoal, [1, ROOM_H + 0.1, 11.5]);
    addBox(1.4, 0.2, 5.4, MW.orange, [6.8, ROOM_H + 0.2, 11.5]);  // مظلة برتقالية
    inst(new THREE.BoxGeometry(0.6, 0.03, 0.6), MW.lamp, [[3, ROOM_H - 0.03, 10.5], [3, ROOM_H - 0.03, 12.5], [-2, ROOM_H - 0.03, 11.5]]);
    // كاونتر الاستقبال
    addBox(0.6, 1.05, 2.6, MW.wood, [3.4, 0.525, 11.6]); addBox(0.7, 0.04, 2.7, MW.white, [3.4, 1.07, 11.6]); col(3.1, 3.7, 10.3, 12.9, 0, 1.1);
    addBox(0.05, 0.32, 0.5, MW.dark, [3.25, 1.27, 11.2], [0, 0, 0]); addBox(0.5, 0.5, 0.5, MW.charcoal, [2.6, 0.25, 11.6]);
    addMesh(cyl(0.2, 0.16, 0.45, 12), MW.charcoal, [5.4, 0.225, 9.5]); addMesh(new THREE.IcosahedronGeometry(0.4, 0), MW.leaf, [5.4, 0.85, 9.5]); col(5.15, 5.65, 9.25, 9.75, 0, 1.2);
    [12.6, 13.2].forEach(z => { addBox(0.5, 0.45, 0.5, MW.charcoal, [5.4, 0.225, z]); addBox(0.1, 0.5, 0.5, MW.charcoal, [5.68, 0.7, z]); });
    col(5.1, 5.75, 12.35, 13.9, 0, 1);
    sign('الاستقبال', [3, 2.65, 8.88], Math.PI, 1.1); sign('غرفة الكاميرات', [0.08, 2.5, 11.5], Math.PI / 2, 1.2, 0.3);
    // غرفة الكاميرات: مكتب + ٤ شاشات (تتعبّى في المرحلة ٧)
    addBox(0.75, 0.04, 1.9, MW.wood, [-3.5, 0.76, 11.5]); [[-3.85, 10.6], [-3.85, 12.4], [-3.15, 10.6], [-3.15, 12.4]].forEach(([x, z]) => addBox(0.04, 0.74, 0.04, MW.dark, [x, 0.37, z]));
    addBox(0.18, 0.02, 0.5, MW.dark, [-3.35, 0.79, 11.5]); col(-3.9, -3.1, 10.5, 12.5, 0, 0.8);
    addBox(0.5, 0.06, 0.5, MW.charcoal, [-2.7, 0.5, 11.5]); addBox(0.06, 0.6, 0.5, MW.charcoal, [-2.45, 0.85, 11.5]);
    const screens = [];
    [[1.95, 11.1], [1.95, 11.9], [1.47, 11.1], [1.47, 11.9]].forEach(([y, zz], i) => {
      addBox(0.04, 0.46, 0.78, MW.dark, [-3.88, y, zz]);
      const s = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.42), new THREE.MeshBasicMaterial({ color: 0x050607 })); s.position.set(-3.855, y, zz); s.rotation.y = Math.PI / 2; s.userData.screen = i; D.add(s); screens.push(s);
    });
    W.screens = screens;
  })();

  /* ---------- الحوش ---------- */
  (function yard() {
    // خطوط المواقف
    const lines = []; for (let x = 10; x <= 28; x += 3) lines.push([x, 0.006, -13.5]);
    inst(new THREE.BoxGeometry(0.1, 0.004, 5), MW.yellow, lines); addBox(18.1, 0.004, 0.1, MW.yellow, [19, 0.006, -11]);
    const l2 = []; for (let x = 13; x <= 28; x += 3) l2.push([x, 0.006, 19.5]); inst(new THREE.BoxGeometry(0.1, 0.004, 5), MW.yellow, l2); addBox(15.1, 0.004, 0.1, MW.yellow, [20.5, 0.006, 17]);
    // رصيف + حوض نباتات قدام الاستقبال
    floorRect(6.2, 8.4, 8.8, 15, 0.08, MW.concrete); addBox(2.2, 0.08, 6.2, MW.concrete, [7.3, 0.04, 11.9]);
    addBox(0.9, 0.35, 5.6, MW.concrete, [7.9, 0.25, 11.7]); addBox(0.8, 0.02, 5.5, MW.soil, [7.9, 0.43, 11.7]); col(7.45, 8.35, 8.9, 14.5, 0, 0.45);
    const bush = []; for (let i = 0; i < 7; i++) bush.push([7.9, 0.6, 9.3 + i * 0.75, 0, i, 0, 0.32 + (i % 3) * 0.05]);
    // سور خارجي + بوابة
    const wallH = 2.2, cm = MW.concrete;
    wallZ(-16, -18, 34, wallH, cm, cm, [], { th: 0.25 }); wallZ(22, -18, 34, wallH, cm, cm, [], { th: 0.25 });
    wallX(-18, -16, 22, wallH, cm, cm, [], { th: 0.25 }); wallX(34, -16, 22, wallH, cm, cm, [[5, 8, 2.3]], { th: 0.25 });
    [1, 9].forEach(z => addBox(0.5, 2.6, 0.5, MW.charcoal, [34, 1.3, z]));
    // أشجار
    const trees = [[30, -12.5], [30, 18.5], [-15.5, -13], [11, 19.5], [-15.5, 19], [20, -14.5]];
    inst(cyl(0.12, 0.16, 2.6, 8), MW.trunk, trees.map(([x, z]) => [x, 1.3, z])); trees.forEach(([x, z]) => col(x - 0.2, x + 0.2, z - 0.2, z + 0.2, 0, 3));
    inst(new THREE.IcosahedronGeometry(1, 1), MW.leaf, trees.map(([x, z], i) => [x, 3.3, z, 0, i, 0, 1.5 + (i % 2) * 0.3, 1.2, 1.5]).concat(bush));
    // شجيرات جنب السور
    const sb = []; for (let x = 8; x <= 32; x += 2.4) sb.push([x, 0.35, 21.3, 0, x, 0, 0.5]); inst(new THREE.IcosahedronGeometry(1, 0), MW.leaf, sb);
    // لافتة الورشة على الواجهة
    sign('ورشة السيارات', [6.25, 5.3, 0], Math.PI / 2, 3, 0.55);
  })();

  /* ---------- أبواب الغرف (تنفتح وتتسكّر بزر التفاعل) — المصلى بدون باب ---------- */
  const leafMat = mat({ color: 0xe6e4de, roughness: 0.55 }), frameMat = MW.charcoal;
  const roomDoors = [];
  // axis 'z' = الضلفة مسكّرة على امتداد +z من المفصلة (جدار ثابت x). axis 'x' = على امتداد +x (جدار ثابت z).
  // dir = اتجاه الفتح: للـ z: +1 ينفتح ناحية +x ، للـ x: -1 ينفتح ناحية +z
  function hingedDoor(o) {
    const { id, name, hx, hz, axis, len, h = 2.15, dir, open = false, glass: isGlass = false } = o, th = 0.045, L = Math.abs(len), sg = Math.sign(len);
    const pivot = new THREE.Group(); pivot.position.set(hx, 0, hz); D.add(pivot);
    const along = axis === 'z' ? [th, h, L] : [L, h, th], cen = axis === 'z' ? [0, h / 2, len / 2] : [len / 2, h / 2, 0];
    if (isGlass) {
      const fr = new THREE.Group(); pivot.add(fr);
      const bars = axis === 'z' ? [[0.06, h, 0.06, 0, h / 2, 0.03], [0.06, h, 0.06, 0, h / 2, len - 0.03], [0.06, 0.08, len, 0, h - 0.04, len / 2], [0.06, 0.12, len, 0, 0.06, len / 2]] : [[0.06, h, 0.06, 0.03, h / 2, 0], [0.06, h, 0.06, len - 0.03, h / 2, 0], [len, 0.08, 0.06, len / 2, h - 0.04, 0], [len, 0.12, 0.06, len / 2, 0.06, 0]];
      bars.forEach(([a, b, c, x, y, z]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), frameMat); m.position.set(x, y, z); fr.add(m); });
      const g = new THREE.Mesh(new THREE.PlaneGeometry(len - 0.1, h - 0.22), glass); g.position.set(...cen); g.position.y = h / 2 + 0.02; if (axis === 'z') g.rotation.y = Math.PI / 2; fr.add(g);
    } else { const leaf = new THREE.Mesh(new THREE.BoxGeometry(...along), leafMat); leaf.position.set(...cen); pivot.add(leaf); }
    // مقبض على الوجهين قرب الطرف الحر
    [-1, 1].forEach(sd => { const hd = new THREE.Mesh(new THREE.BoxGeometry(axis === 'z' ? 0.05 : 0.12, 0.025, axis === 'z' ? 0.12 : 0.05), MW.steel); hd.position.set(axis === 'z' ? sd * 0.04 : len - sg * 0.1, 1.02, axis === 'z' ? len - sg * 0.1 : sd * 0.04); pivot.add(hd); });
    const c = axis === 'z' ? col(hx - 0.06, hx + 0.06, hz, hz + len, 0, h, { door: id }) : col(hx, hx + len, hz - 0.06, hz + 0.06, 0, h, { door: id });
    const pos = axis === 'z' ? new THREE.Vector3(hx, 1.2, hz + len / 2) : new THREE.Vector3(hx + len / 2, 1.2, hz);
    const d = { id, name, pivot, dir, open, target: open, c, pos, ang: open ? dir * 1.45 : 0 }; pivot.rotation.y = d.ang; c.off = open; roomDoors.push(d); return d;
  }
  hingedDoor({ id: 'parts', name: 'باب المستودع', hx: -8, hz: G_PARTS[0] + G_PARTS[1] / 2, axis: 'z', len: -G_PARTS[1], h: 2.35, dir: 1, open: true });
  hingedDoor({ id: 'toolsL', name: 'باب غرفة العدة', hx: -8, hz: G_TOOLS[0] - G_TOOLS[1] / 2, axis: 'z', len: G_TOOLS[1] / 2, h: 2.55, dir: -1, open: true });
  hingedDoor({ id: 'toolsR', name: 'باب غرفة العدة', hx: -8, hz: G_TOOLS[0] + G_TOOLS[1] / 2, axis: 'z', len: -G_TOOLS[1] / 2, h: 2.55, dir: 1, open: true });
  hingedDoor({ id: 'bath', name: 'باب دورة المياه', hx: -8, hz: G_BATH[0] - G_BATH[1] / 2, axis: 'z', len: G_BATH[1], h: 2.15, dir: -1, open: false });
  hingedDoor({ id: 'office', name: 'باب الاستقبال', hx: 3 - 0.6, hz: 9, axis: 'x', len: 1.2, h: 2.25, dir: -1, open: true });
  hingedDoor({ id: 'cams', name: 'باب غرفة الكاميرات', hx: 0, hz: 11.5 - 0.5, axis: 'z', len: 1.0, h: 2.15, dir: -1, open: false });
  hingedDoor({ id: 'entrance', name: 'باب الاستقبال الخارجي', hx: 6, hz: 10.8, axis: 'z', len: 1.4, h: 2.3, dir: 1, open: false, glass: true });
  // ضلفة بطول سالب (الضلفة اليمين للعدة): نصحح الصندوق والتصادم
  roomDoors.forEach(d => { if (d.c.z1 < d.c.z0) { const t = d.c.z0; d.c.z0 = d.c.z1; d.c.z1 = t; } });
  function setRoomDoor(id, open) { const d = roomDoors.find(x => x.id === id); if (!d) return false; d.target = open; const twin = id === 'toolsL' ? 'toolsR' : id === 'toolsR' ? 'toolsL' : null; if (twin) roomDoors.find(x => x.id === twin).target = open; return true; }

  /* ---------- دمج القطع الثابتة ---------- */
  const vcMats = new Map();
  function vcKey(m) { const k = ['vc', m.metalness.toFixed(2), m.roughness.toFixed(2), m.emissive.getHexString(), m.emissiveIntensity, m.flatShading].join('|'); if (!vcMats.has(k)) { const c = m.clone(); c.color.set(0xffffff); c.vertexColors = true; vcMats.set(k, c); } return k; }
  function bake() {
    root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(); const byMat = new Map(), kill = [], mtx = new THREE.Matrix4();
    S.traverse(m => {
      if (!m.isMesh || m.isInstancedMesh) return;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); g.applyMatrix4(mtx.multiplyMatrices(inv, m.matrixWorld));
      const groups = g.groups.length ? g.groups : [{ start: 0, count: g.attributes.position.count, materialIndex: 0 }];
      groups.forEach(gr => {
        const mt = mats[gr.materialIndex || 0] || mats[0], sub = new THREE.BufferGeometry();
        ['position', 'normal', 'uv'].forEach(k => { const a = g.attributes[k]; if (a) sub.setAttribute(k, new THREE.BufferAttribute(a.array.slice(gr.start * a.itemSize, (gr.start + gr.count) * a.itemSize), a.itemSize)); });
        if (!sub.attributes.uv) sub.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(gr.count * 2), 2));
        let key = mt;
        if (!mt.map && !mt.transparent && mt.isMeshStandardMaterial && !mt.isMeshPhysicalMaterial) {
          key = vcKey(mt); const ca = new Float32Array(gr.count * 3); for (let i = 0; i < gr.count; i++) { ca[i * 3] = mt.color.r; ca[i * 3 + 1] = mt.color.g; ca[i * 3 + 2] = mt.color.b; } sub.setAttribute('color', new THREE.BufferAttribute(ca, 3));
        }
        if (!byMat.has(key)) byMat.set(key, []); byMat.get(key).push(sub);
      });
      g.dispose(); kill.push(m);
    });
    kill.forEach(m => { m.parent.remove(m); m.geometry.dispose(); });
    let n = 0; byMat.forEach((gs, key) => { const mt = typeof key === 'string' ? vcMats.get(key) : key; const g = mergeGeometries(gs, false); gs.forEach(x => x.dispose()); g.computeBoundingSphere(); const mm = new THREE.Mesh(g, mt); mm.receiveShadow = true; mm.matrixAutoUpdate = false; mm.updateMatrix(); root.add(mm); n++; });
    return n;
  }
  const merged = bake();

  /* ---------- مناطق + نقاط بداية ---------- */
  const ZONES = [
    { id: 'pit', name: 'حفرة الفحص', x0: PIT.sx, x1: PIT.x1, z0: 5.4, z1: 6.6 },
    { id: 'bayA', name: 'البوابة ١ (الرافعة)', x0: -8, x1: 6, z0: -9, z1: -3 },
    { id: 'bayB', name: 'البوابة ٢ (رافعة السيارة)', x0: -8, x1: 6, z0: -3, z1: 3 },
    { id: 'bayC', name: 'البوابة ٣ (حفرة الفحص)', x0: -8, x1: 6, z0: 3, z1: 9 },
    { id: 'parts', name: 'مستودع قطع الغيار', x0: -14, x1: -8, z0: -9, z1: -3 },
    { id: 'tools', name: 'غرفة العدة', x0: -14, x1: -8, z0: -3, z1: 1 },
    { id: 'prayer', name: 'المصلى', x0: -14, x1: -8, z0: 1, z1: 5.4 },
    { id: 'bath', name: 'دورة المياه', x0: -14, x1: -8, z0: 5.4, z1: 9 },
    { id: 'office', name: 'الاستقبال', x0: 0, x1: 6, z0: 9, z1: 14 },
    { id: 'cams', name: 'غرفة الكاميرات', x0: -4, x1: 0, z0: 9, z1: 14 },
    { id: 'yard', name: 'الحوش', x0: -18, x1: 34, z0: -16, z1: 22 },
  ];
  const SP = {
    entrance: { p: [14, 1.65, 0], yaw: Math.PI / 2, pitch: -0.05 },
    hall: { p: [4.6, 1.65, 4.6], yaw: 0.84, pitch: -0.12 },
    start: { p: [4.4, 1.65, 2.4], yaw: 1.2, pitch: -0.2 },
    pit: { p: [-2.6, -0.15, 6.0], yaw: -Math.PI / 2, pitch: 0.05 },
    parts: { p: [-8.7, 1.6, -3.6], yaw: 0.83, pitch: -0.1 },
    tools: { p: [-8.5, 1.6, -0.6], yaw: Math.PI / 2 + 0.3, pitch: -0.15 },
    prayer: { p: [-8.5, 1.6, 3.2], yaw: Math.PI / 2, pitch: -0.08 },
    bath: { p: [-8.5, 1.6, 7.2], yaw: Math.PI / 2 + 0.25, pitch: -0.12 },
    office: { p: [5.3, 1.6, 13.4], yaw: 0.9, pitch: -0.12 },
    cams: { p: [-0.8, 1.6, 11.5], yaw: Math.PI / 2, pitch: 0.05 },
    yard: { p: [26, 2.2, 3], yaw: Math.PI / 2, pitch: -0.08 },
    aerial: { p: [30, 14, 17], yaw: 0.95, pitch: -0.42 },
  };
  const inR = (x, z, r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;
  function groundAt(x, z) {
    if (x >= PIT.sx && x <= PIT.x1 && z >= PIT.z0 && z <= PIT.z1) { if (x >= PIT.x0) return PIT.y; const i = Math.floor((x - PIT.sx) / ((PIT.x0 - PIT.sx) / PIT.steps)); return -(i + 1) * (-PIT.y / PIT.steps); }
    return 0;
  }
  function ceilAt(x, z) { if (inR(x, z, HALL)) return HALL.H - 0.1; if (x >= -14 && x <= -8 && z >= -9 && z <= 9) return ROOM_H - 0.1; if (x >= -4 && x <= 6 && z >= 9 && z <= 14) return ROOM_H - 0.1; return 30; }
  // دفع جسم دائري (نصف قطر r) خارج الصناديق. eye = ارتفاع العين
  function collide(p, r = 0.25, eye = 1.6, extra) {
    const feet = p.y - eye + 0.25, head = p.y + 0.1, list = extra && extra.length ? COL.concat(extra) : COL;
    for (let k = 0; k < 2; k++) for (const c of list) {
      if (c.off || feet > c.y1 || head < c.y0) continue;
      const x0 = c.x0 - r, x1 = c.x1 + r, z0 = c.z0 - r, z1 = c.z1 + r; if (p.x <= x0 || p.x >= x1 || p.z <= z0 || p.z >= z1) continue;
      const dl = p.x - x0, dr = x1 - p.x, dn = p.z - z0, df = z1 - p.z, m = Math.min(dl, dr, dn, df);
      if (m === dl) p.x = x0; else if (m === dr) p.x = x1; else if (m === dn) p.z = z0; else p.z = z1;
    }
    p.x = Math.max(-17.6, Math.min(33.6, p.x)); p.z = Math.max(-15.6, Math.min(21.6, p.z));
    return p;
  }
  function setDoor(i, open) { const d = doors[i]; if (!d) return false; d.target = open ? 1 : 0; return true; }
  function toggleStall() { const st = W.stall; st.target = !st.target; return st.target; }
  function update(dt) { roomDoors.forEach(d => { const want = d.target ? d.dir * 1.45 : 0; if (Math.abs(d.ang - want) > 1e-3) { d.ang += (want - d.ang) * Math.min(1, dt * 5); if (Math.abs(d.ang - want) < 0.002) d.ang = want; d.pivot.rotation.y = d.ang; } d.c.off = Math.abs(d.ang) > 0.5; d.open = d.target; });
    const st = W.stall; if (st) { const want = st.target ? -1.2 : 0; st.hinge.rotation.y += (want - st.hinge.rotation.y) * Math.min(1, dt * 5); st.c.off = st.hinge.rotation.y < -0.5; st.open = st.target; }
    doors.forEach(d => { if (d.open !== d.target) { const s = Math.sign(d.target - d.open); d.open = s > 0 ? Math.min(d.target, d.open + dt * 0.35) : Math.max(d.target, d.open - dt * 0.35); placeDoor(d); } }); }
  function stats() { let meshes = 0, inst = 0, tris = 0; root.traverse(m => { if (m.isInstancedMesh) { inst++; tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3 * m.count; } else if (m.isMesh) { meshes++; tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; } }); return { meshes, instanced: inst, merged, triangles: Math.round(tris), colliders: COL.length }; }
  W.bench = { x: -3.1, z: HALL.z0 + 0.5, top: 0.92, w: 1.6, d: 0.7 };   // طاولة التفكيك
  W.stand = { x: -4.6, z: -7.2, top: 0.45, w: 0.7, d: 0.6 };   // حامل المحرك
  return Object.assign(W, { roomDoors, setRoomDoor, root, MW, colliders: COL, zones: ZONES, spawns: SP, doors, switches, liftSwitch, toggleStall, DW, PIT, MIH, HALL, zoneAt: (x, z) => (ZONES.find(r => inR(x, z, r)) || { id: 'out', name: 'برا' }), groundAt, ceilAt, collide, setDoor, update, stats });
}
