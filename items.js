// v5 — المرحلة 3: أغراض العالم + الشنطة (5 خانات مثل ماينكرافت)
import { partVC } from './parts.js';
// كل غرض = mesh واحد (ألوان مطبوخة في الرؤوس) عشان أوامر الرسم تبقى قليلة.
export function createItems(THREE, o) {
  const { scene, camera, world, mergeGeometries, store } = o;
  const SAVE_KEY = 'ws_items_v5', SLOTS = 5, SAVE_V = 9;
  const NEW_IN = { 3: ['battery', 'brakeDisc', 'caliper'], 4: ['airFilter', 'fuelFilter', 'o2Sensor', 'coil', 'injector', 'maf'], 5: ['flywheel', 'pressurePlate', 'clutchDisc', 'releaseBearing', 'starter', 'alternator'], 6: ['coolant', 'brakeFluid', 'torqueWrench', 'dipstick'], 7: ['wrench12', 'wrench14', 'wrench21', 'wrench22', 'plugSocket', 'socket30', 'socket32'], 8: ['gearboxUnit'], 9: ['micrometer', 'tireGauge'] };   // أي نسخة حفظ أضافت أي قطع
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const vcMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.35 });
  const handMat = vcMat.clone(); handMat.depthTest = false; handMat.depthWrite = false; handMat.transparent = true;

  // قطعة هندسية + لون → تتجمع وتندمج
  function part(geo, color, p = [0, 0, 0], r = [0, 0, 0]) { const g = geo.index ? geo.toNonIndexed() : geo; g.rotateX(r[0]); g.rotateY(r[1]); g.rotateZ(r[2]); g.translate(...p); const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); return g; }
  // عمود بين نقطتين (لأرجل السنادة)
  function rod(a, b, r, color) { const A = V(...a), Bv = V(...b), L = A.distanceTo(Bv), g = new THREE.CylinderGeometry(r, r, L, 8); const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), Bv.clone().sub(A).normalize()); g.applyQuaternion(q); const m = A.clone().add(Bv).multiplyScalar(0.5); return part(g, color, [m.x, m.y, m.z]); }
  const B = (x, y, z) => new THREE.BoxGeometry(x, y, z), C = (r1, r2, h, s = 14) => new THREE.CylinderGeometry(r1, r2, h, s), T = (r, t, s = 14) => new THREE.TorusGeometry(r, t, 8, s);
  const STEEL = 0xc5cad0, DARK = 0x26292d, RED = 0xb3261e, ORANGE = 0xe8711f, BLACK = 0x141414;

  // تعريف الأغراض: الاسم، أيقونة lucide، أكثر عدد بالخانة، النموذج (قاعدته على y=0)
  const DEFS = {
    wrench10: { name: 'مفتاح 10 بلدي', icon: 'wrench', stack: 1, cat: 'عدة', size: 10, lib: 'comboWrench10', build: () => [partVC(THREE, 'comboWrench10', mergeGeometries, 'low')] },   // مرجع 010
    wrench17: { name: 'مفتاح 17 بلدي', icon: 'wrench', stack: 1, cat: 'عدة', size: 17, lib: 'comboWrench17', build: () => [partVC(THREE, 'comboWrench17', mergeGeometries, 'low')] },   // مرجع 010
    wrench12: { name: 'مفتاح 12 بلدي', icon: 'wrench', stack: 1, cat: 'عدة', size: 12, lib: 'comboWrench12', build: () => [partVC(THREE, 'comboWrench12', mergeGeometries, 'low')] },
    wrench14: { name: 'مفتاح 14 بلدي', icon: 'wrench', stack: 1, cat: 'عدة', size: 14, lib: 'comboWrench14', build: () => [partVC(THREE, 'comboWrench14', mergeGeometries, 'low')] },
    wrench21: { name: 'مفتاح 21 (كفرات الجيب)', icon: 'wrench', stack: 1, cat: 'عدة', size: 21, lib: 'comboWrench21', build: () => [partVC(THREE, 'comboWrench21', mergeGeometries, 'low')] },
    wrench22: { name: 'مفتاح 22 (حساسات)', icon: 'wrench', stack: 1, cat: 'عدة', size: 22, lib: 'comboWrench22', build: () => [partVC(THREE, 'comboWrench22', mergeGeometries, 'low')] },
    plugSocket: { name: 'لقمة بواجي 16 (مؤقت)', icon: 'wrench', stack: 1, cat: 'عدة', size: 16, lib: 'plugSocket', build: () => [partVC(THREE, 'plugSocket', mergeGeometries, 'low')] },
    socket30: { name: 'لقمة 30 + ذراع (مؤقت)', icon: 'wrench', stack: 1, cat: 'عدة', size: 30, lib: 'socket30', build: () => [partVC(THREE, 'socket30', mergeGeometries, 'low')] },
    socket32: { name: 'لقمة 32 + ذراع (مؤقت)', icon: 'wrench', stack: 1, cat: 'عدة', size: 32, lib: 'socket32', build: () => [partVC(THREE, 'socket32', mergeGeometries, 'low')] },
    wrench19: { name: 'مفتاح 19 (صواميل الكفر)', icon: 'wrench', stack: 1, cat: 'عدة', size: 19, lib: 'comboWrench19', build: () => [partVC(THREE, 'comboWrench19', mergeGeometries, 'low')] },   // مرجع 010
    wrench: { name: 'مفتاح 13 بلدي', icon: 'wrench', stack: 1, cat: 'عدة', size: 13, lib: 'comboWrench13', build: () => [partVC(THREE, 'comboWrench13', mergeGeometries, 'low')] },   // مرجع 010
    ratchet: { name: 'مفتاح سقاطة', icon: 'wrench', stack: 1, cat: 'عدة', build: () => [part(C(0.011, 0.011, 0.19, 10), STEEL, [0.04, 0.012, 0], [0, 0, Math.PI / 2]), part(C(0.025, 0.025, 0.02, 14), STEEL, [-0.07, 0.012, 0]), part(C(0.013, 0.013, 0.13, 10), RED, [0.08, 0.012, 0], [0, 0, Math.PI / 2]), part(C(0.012, 0.012, 0.03, 10), STEEL, [-0.07, 0.03, 0])] },
    screwdriver: { name: 'مفك (مؤقت)', icon: 'pencil', stack: 1, cat: 'عدة', lib: 'screwdriver', build: () => [partVC(THREE, 'screwdriver', mergeGeometries, 'low')] },
    hammer: { name: 'مطرقة (مؤقت)', icon: 'hammer', stack: 1, cat: 'عدة', lib: 'hammer', build: () => [partVC(THREE, 'hammer', mergeGeometries, 'low')] },
    flashlight: { name: 'كشاف', icon: 'flashlight', stack: 1, cat: 'عدة', build: () => [part(C(0.018, 0.018, 0.15, 12), BLACK, [0, 0.018, 0], [0, 0, Math.PI / 2]), part(C(0.026, 0.02, 0.04, 12), BLACK, [-0.09, 0.026, 0], [0, 0, Math.PI / 2]), part(C(0.022, 0.022, 0.004, 12), 0xfff3c4, [-0.112, 0.026, 0], [0, 0, Math.PI / 2])] },
    oil: { name: 'زيت مكينة 4 لتر', icon: 'droplet', stack: 2, cat: 'سوائل', lib: 'engineOil', build: () => [partVC(THREE, 'engineOil', mergeGeometries, 'low')] },
    coolant: { name: 'سائل تبريد 4 لتر (مؤقت)', icon: 'thermometer', stack: 2, cat: 'سوائل', lib: 'coolant', build: () => [partVC(THREE, 'coolant', mergeGeometries, 'low')] },
    brakeFluid: { name: 'زيت فرامل (مؤقت)', icon: 'droplets', stack: 3, cat: 'سوائل', lib: 'brakeFluid', build: () => [partVC(THREE, 'brakeFluid', mergeGeometries, 'low')] },
    micrometer: { name: 'ميكرومتر 0–25 مم (مؤقت)', icon: 'ruler', stack: 1, cat: 'عدة', lib: 'micrometer', measure: true, build: () => [partVC(THREE, 'micrometer', mergeGeometries, 'low')] },
    tireGauge: { name: 'عداد ضغط الكفرات (مؤقت)', icon: 'gauge', stack: 1, cat: 'عدة', lib: 'tireGauge', measure: true, build: () => [partVC(THREE, 'tireGauge', mergeGeometries, 'low')] },
    torqueWrench: { name: 'مفتاح عزم (مؤقت)', icon: 'wrench', stack: 1, cat: 'عدة', lib: 'torqueWrench', build: () => [partVC(THREE, 'torqueWrench', mergeGeometries, 'low')] },
    dipstick: { name: 'دسمس (مؤقت)', icon: 'ruler', stack: 1, cat: 'عدة', lib: 'dipstick', build: () => [partVC(THREE, 'dipstick', mergeGeometries, 'low')] },
    oilFilter: { name: 'فلتر زيت لولبي', icon: 'cylinder', stack: 3, cat: 'محرك', lib: 'oilFilter', build: () => [partVC(THREE, 'oilFilter', mergeGeometries, 'low')] },   // المرحلة 2.7: من مكتبة القطع (مرجع 001)
    sparkPlug: { name: 'بواجي', icon: 'zap', stack: 4, cat: 'محرك', lib: 'sparkPlug', build: () => [partVC(THREE, 'sparkPlug', mergeGeometries, 'low')] },   // مرجع 006
    brakePad: { name: 'تيل فرامل أمامي (زوج)', icon: 'square', stack: 2, cat: 'فرامل', lib: 'brakePads', build: () => [partVC(THREE, 'brakePads', mergeGeometries, 'low')] },   // مرجع 007
    brakeDisc: { name: 'قرص فرامل أمامي', icon: 'disc', stack: 1, cat: 'فرامل', lib: 'brakeDisc', build: () => [partVC(THREE, 'brakeDisc', mergeGeometries, 'low')] },   // مرجع 008
    caliper: { name: 'كليبر فرامل (مؤقت)', icon: 'box', stack: 1, cat: 'فرامل', lib: 'caliper', build: () => [partVC(THREE, 'caliper', mergeGeometries, 'low')] },   // مؤقت: بدون مرجع
    battery: { name: 'بطارية 12 فولت', icon: 'battery', stack: 1, cat: 'كهرباء', heavy: true, lib: 'battery', build: () => [partVC(THREE, 'battery', mergeGeometries, 'low')] },   // مرجع 009
    airFilter: { name: 'فلتر هوا المكينة', icon: 'wind', stack: 2, cat: 'محرك', lib: 'airFilter', build: () => [partVC(THREE, 'airFilter', mergeGeometries, 'low')] },   // مرجع 003
    fuelFilter: { name: 'فلتر بنزين', icon: 'fuel', stack: 2, cat: 'محرك', lib: 'fuelFilter', build: () => [partVC(THREE, 'fuelFilter', mergeGeometries, 'low')] },   // مرجع 004
    coil: { name: 'كويل إشعال (مؤقت)', icon: 'zap', stack: 4, cat: 'كهرباء', lib: 'coil', build: () => [partVC(THREE, 'coil', mergeGeometries, 'low')] },   // مؤقت
    injector: { name: 'بخاخ بنزين (مؤقت)', icon: 'droplets', stack: 4, cat: 'محرك', lib: 'injector', build: () => [partVC(THREE, 'injector', mergeGeometries, 'low')] },   // مؤقت
    maf: { name: 'حساس MAF (مؤقت)', icon: 'gauge', stack: 1, cat: 'حساسات', lib: 'maf', build: () => [partVC(THREE, 'maf', mergeGeometries, 'low')] },   // مؤقت
    o2Sensor: { name: 'حساس أكسجين (مؤقت)', icon: 'activity', stack: 2, cat: 'حساسات', lib: 'o2Sensor', build: () => [partVC(THREE, 'o2Sensor', mergeGeometries, 'low')] },   // مؤقت
    flywheel: { name: 'حذافة (مؤقت)', icon: 'settings', stack: 1, cat: 'كلتش', heavy: true, lib: 'flywheel', build: () => [partVC(THREE, 'flywheel', mergeGeometries, 'low')] },
    clutchDisc: { name: 'قرص كلتش (مؤقت)', icon: 'disc', stack: 1, cat: 'كلتش', lib: 'clutchDisc', build: () => [partVC(THREE, 'clutchDisc', mergeGeometries, 'low')] },
    pressurePlate: { name: 'صحن ضغط (مؤقت)', icon: 'circle-dot', stack: 1, cat: 'كلتش', heavy: true, lib: 'pressurePlate', build: () => [partVC(THREE, 'pressurePlate', mergeGeometries, 'low')] },
    releaseBearing: { name: 'بلبلة كلتش (مؤقت)', icon: 'circle', stack: 2, cat: 'كلتش', lib: 'releaseBearing', build: () => [partVC(THREE, 'releaseBearing', mergeGeometries, 'low')] },
    starter: { name: 'سلف (مؤقت)', icon: 'zap', stack: 1, cat: 'كهرباء', heavy: true, lib: 'starter', build: () => [partVC(THREE, 'starter', mergeGeometries, 'low')] },
    alternator: { name: 'دينمو (مؤقت)', icon: 'battery-charging', stack: 1, cat: 'كهرباء', heavy: true, lib: 'alternator', build: () => [partVC(THREE, 'alternator', mergeGeometries, 'low')] },
    gearboxUnit: { name: 'قير عادي (مؤقت)', icon: 'cog', stack: 1, cat: 'نقل الحركة', heavy: true, lib: 'gearboxUnit', build: () => [partVC(THREE, 'gearboxUnit', mergeGeometries, 'low')] },   // مؤقت
    jackStand: { name: 'سنادة (حامل)', icon: 'triangle', stack: 1, cat: 'عدة', heavy: true, build: () => [...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => rod([x * 0.13, 0.005, z * 0.13], [x * 0.03, 0.3, z * 0.03], 0.011, RED)), ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => part(B(0.04, 0.01, 0.04), RED, [x * 0.13, 0.005, z * 0.13])), part(B(0.08, 0.03, 0.08), RED, [0, 0.3, 0]), part(C(0.016, 0.016, 0.22, 10), STEEL, [0, 0.4, 0]), part(B(0.09, 0.025, 0.05), DARK, [0, 0.52, 0]), part(B(0.012, 0.035, 0.05), DARK, [0.04, 0.545, 0]), part(B(0.012, 0.035, 0.05), DARK, [-0.04, 0.545, 0])] },
  };
  const GEO = {}; for (const [k, d] of Object.entries(DEFS)) { GEO[k] = mergeGeometries(d.build(), false); GEO[k].computeBoundingBox(); GEO[k].computeBoundingSphere(); }

  // أماكن البداية
  const DEFAULTS = [
    ['wrench10', 2.1, 0.95, -8.4, 0.2], ['wrench17', 2.55, 0.95, -8.35, -0.1], ['wrench19', 4.0, 0.95, -8.3, 0.15], ['wrench', 2.3, 0.95, -8.65, 0.3], ['ratchet', 2.8, 0.95, -8.6, -0.2], ['screwdriver', 3.25, 0.95, -8.5, 0.5], ['hammer', 3.8, 0.95, -8.55, 0.1], ['flashlight', 4.25, 0.95, -8.45, -0.4],
    ['oil', -12.3, 0.815, -8.36, 0], ['oil', -11.8, 0.815, -8.36, 0.1], ['oilFilter', -13.33, 0.815, -6.4, 0], ['oilFilter', -13.33, 0.815, -6.0, 0],
    // طاولة عرض القطع في المستودع (الدفعة 1 من مكتبة القطع)
    ['battery', -11.1, 0.902, -3.43, 0], ['brakeDisc', -10.7, 0.902, -3.43, 0], ['caliper', -10.33, 0.902, -3.43, 0], ['brakePad', -10.03, 0.902, -3.43, 0, 2], ['sparkPlug', -9.72, 0.902, -3.38, 0.3, 4],
    // الدفعة 2 (نفس الطاولة بعد ما طالت)
    ['airFilter', -9.45, 0.902, -3.45, 0], ['fuelFilter', -9.12, 0.902, -3.58, 0], ['o2Sensor', -9.12, 0.902, -3.28, 0], ['coil', -8.82, 0.902, -3.58, 0, 4], ['injector', -8.82, 0.902, -3.32, 0, 4], ['maf', -8.6, 0.902, -3.45, 0],
    // الدفعة 3: الرف السفلي للطاولة (القطع الثقيلة تحت)
    ['flywheel', -11.15, 0.267, -3.425, 0], ['pressurePlate', -10.8, 0.267, -3.425, 0], ['clutchDisc', -10.5, 0.267, -3.425, 0], ['releaseBearing', -10.28, 0.267, -3.425, 0], ['starter', -9.62, 0.267, -3.425, 0], ['alternator', -9.25, 0.267, -3.425, 0],
    // الدفعة 4: السوائل على الرف السفلي، ومفتاح العزم والدسمس فوق خزانة العدة في الصالة
    ['coolant', -8.95, 0.267, -3.425, 0, 2], ['brakeFluid', -8.68, 0.267, -3.425, 0, 3], ['torqueWrench', 0.2, 1.09, -8.66, 0], ['dipstick', 0.2, 1.09, -8.33, 0], ['micrometer', -1.6, 1.09, -8.3, 0], ['tireGauge', 0.6, 1.09, -8.68, 0],
    // المرحلة 4: مفاتيح ومقاسات جديدة (طاولة العدة + خزانة العدة)
    ['wrench12', 2.2, 0.95, -8.22, 0], ['wrench14', 2.6, 0.95, -8.2, 0], ['wrench21', 3.05, 0.95, -8.21, 0], ['wrench22', 3.55, 0.95, -8.22, 0], ['plugSocket', -1.55, 1.09, -8.6, 0], ['socket30', -1.12, 1.09, -8.42, 0], ['socket32', -1.12, 1.09, -8.74, 0],
    // المرحلة 4: قير احتياط على الأرض جنب طاولة التفكيك (للتمرين بدون ما تفكه من السيارة)
    ['gearboxUnit', -2.05, 0.0, -7.7, 0],
    ['jackStand', 1.6, 0.0, 2.1, 0], ['jackStand', 0.4, 0.0, 2.1, 0],
  ];

  const items = []; let uid = 0;
  const S = { inv: Array(SLOTS).fill(null), sel: 0, hidden: false };
  // كل الأغراض اللي على الأرض = mesh واحد مدموج (أمر رسم واحد)، ينبني من جديد بس لما تاخذ أو تحط شي
  const pile = new THREE.Mesh(new THREE.BufferGeometry(), vcMat); pile.receiveShadow = true; pile.name = 'itemsPile'; scene.add(pile); let dirty = true;
  function rebuild() { dirty = false; const gs = items.map(it => { const g = GEO[it.type].clone(); it.mesh.updateMatrix(); g.applyMatrix4(it.mesh.matrix); return g; }); pile.geometry.dispose(); pile.geometry = gs.length ? mergeGeometries(gs, false) : new THREE.BufferGeometry(); gs.forEach(g => g.dispose()); pile.geometry.computeBoundingSphere(); }
  function spawn(type, p, ry = 0, count = 1, id) {
    const m = new THREE.Object3D(); m.position.copy(p); m.rotation.y = ry;   // مكان الغرض فقط (ما ينرسم لحاله)
    const it = { id: id ?? ('i' + (uid++)), type, count, mesh: m }; items.push(it); dirty = true; return it;
  }
  function removeItem(it) { items.splice(items.indexOf(it), 1); dirty = true; }
  // تحميل الحفظ أو البداية
  let loaded = null; try { loaded = store.get(SAVE_KEY, null); } catch (e) { }
  if (loaded && loaded.v >= 2 && loaded.v <= SAVE_V) {
    S.inv = (loaded.inv || []).slice(0, SLOTS).map(s => (s && DEFS[s.type]) ? { type: s.type, count: s.count | 0 || 1, ...(s.old ? { old: true } : {}) } : null); while (S.inv.length < SLOTS) S.inv.push(null);
    S.sel = Math.min(SLOTS - 1, loaded.sel | 0); S.hidden = !!loaded.hidden;
    (loaded.placed || []).forEach(p => { if (DEFS[p.type]) { const it = spawn(p.type, V(...p.p), p.ry || 0, p.count || 1); if (p.old) it.old = true; } });
    // ترقية حفظ قديم: القطع الجديدة من كل دفعة تنضاف بدون ما يضيع ترتيب اللاعب
    const have = new Set(items.map(i => i.type).concat(S.inv.filter(Boolean).map(x => x.type)));
    for (const [ver, types] of Object.entries(NEW_IN)) if (loaded.v < +ver) DEFAULTS.filter(d => types.includes(d[0]) && !have.has(d[0])).forEach(([t, x, y, z, ry, c]) => spawn(t, V(x, y, z), ry, c || 1));
  } else DEFAULTS.forEach(([t, x, y, z, ry, c]) => spawn(t, V(x, y, z), ry, c || 1));
  function save() { store.set(SAVE_KEY, { v: SAVE_V, inv: S.inv, sel: S.sel, hidden: S.hidden, placed: items.map(it => ({ type: it.type, count: it.count, ...(it.old ? { old: true } : {}), p: it.mesh.position.toArray().map(v => +v.toFixed(3)), ry: +it.mesh.rotation.y.toFixed(3) })) }); }

  // يد اللاعب (الغرض المختار يبان تحت يمين)
  scene.add(camera);
  const hand = new THREE.Group(); hand.position.set(0.24, -0.22, -0.45); camera.add(hand);
  const handMesh = new THREE.Mesh(new THREE.BufferGeometry(), handMat); handMesh.renderOrder = 999; handMesh.frustumCulled = false; hand.add(handMesh);
  let handType = null, swing = 0;
  function refreshHand() { const s = S.hidden ? null : S.inv[S.sel], t = s ? s.type : null; if (t === handType) return; handType = t; handMesh.visible = !!t; if (!t) return; handMesh.geometry = GEO[t]; const r = GEO[t].boundingSphere.radius, k = Math.min(1.6, 0.11 / Math.max(r, 0.02)); handMesh.scale.setScalar(DEFS[t].heavy ? 0.45 : k); handMesh.rotation.set(0.25, -0.9, 0.15); handMesh.position.set(0, DEFS[t].heavy ? -0.08 : 0, 0); swing = 1; }

  // الشنطة
  const held = () => S.inv[S.sel];
  function addToInv(type, count, old = false) {
    const max = DEFS[type].stack; let left = count;
    for (const s of S.inv) if (s && s.type === type && !!s.old === !!old && s.count < max && left > 0) { const k = Math.min(max - s.count, left); s.count += k; left -= k; }
    for (let i = 0; i < SLOTS && left > 0; i++) if (!S.inv[i]) { const k = Math.min(max, left); S.inv[i] = { type, count: k, ...(old ? { old: true } : {}) }; left -= k; }
    if (left < count) save();
    return left;   // اللي ما دخل
  }
  // يستهلك من الغرض اللي بيدك (تركيب قطعة)
  function useHeld(n = 1) { const s = held(); if (!s) return null; const r = { type: s.type, old: !!s.old }; s.count -= n; if (s.count <= 0) S.inv[S.sel] = null; refreshHand(); save(); return r; }
  const nameOf = s => DEFS[s.type].name + (s.old ? ' (قديمة)' : '');
  function pickUp(it) {
    if (S.hidden) S.hidden = false;
    const left = addToInv(it.type, it.count, it.old); if (left === it.count) return { ok: false, why: 'full' };
    if (left > 0) it.count = left; else removeItem(it);
    const slot = S.inv.findIndex(s => s && s.type === it.type); if (slot >= 0 && !held()) S.sel = slot;
    refreshHand(); save(); swing = 1; return { ok: true, partial: left > 0 };
  }
  // وضع الغرض المختار: على السطح اللي تأشر عليه (أرضية/طاولة/رف) أو قدامك على الأرض
  const ray = new THREE.Raycaster(), fwd = V(), tmp = V();
  let surfaces = null; function surfList() { if (!surfaces) { surfaces = []; world.root.traverse(m => { if (m.isMesh && !m.isInstancedMesh) surfaces.push(m); }); } return surfaces; }
  function placeHeld(opts = {}) {
    const s = held(); if (!s || S.hidden) return { ok: false, why: 'empty' };
    camera.getWorldDirection(fwd); ray.set(camera.position, fwd); ray.far = 2.6;
    let p = null; const hits = ray.intersectObjects(surfList(), false);
    for (const h of hits) { const n = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : null; if (n && n.y > 0.65) { p = h.point.clone(); p.y += 0.002; break; } if (n) break; }
    if (!p) { tmp.set(fwd.x, 0, fwd.z).normalize().multiplyScalar(0.7).add(camera.position); const g = world.groundAt(tmp.x, tmp.z); p = V(tmp.x, g + 0.002, tmp.z); }
    const count = opts.all ? s.count : 1; const it = spawn(s.type, p, Math.atan2(-fwd.x, -fwd.z) + Math.PI / 2, count); if (s.old) it.old = true;
    s.count -= count; if (s.count <= 0) S.inv[S.sel] = null;
    refreshHand(); save(); swing = 1; return { ok: true, p: p.toArray().map(v => +v.toFixed(2)) };
  }
  function select(i) { if (i < 0 || i >= SLOTS) return; S.sel = i; if (S.hidden) S.hidden = false; refreshHand(); save(); }
  function cycle(d) { select((S.sel + d + SLOTS) % SLOTS); }
  function toggle(force) { S.hidden = force ?? !S.hidden; refreshHand(); save(); return S.hidden; }
  // أقرب غرض قدامك
  const dv = V();
  let lastDot = 0;
  function targetItem(maxD = 2.2) { camera.getWorldDirection(fwd); let best = null, bs = -9; for (const it of items) { dv.copy(it.mesh.position); dv.y += (GEO[it.type].boundingBox.max.y) * 0.5; dv.sub(camera.position); const d = dv.length(); if (d > maxD) continue; dv.divideScalar(d || 1); const dot = fwd.dot(dv); const need = d < 0.8 ? 0.7 : 0.9; if (dot < need) continue; const sc = dot - d * 0.02; if (sc > bs) { bs = sc; best = it; lastDot = dot; } } return best; }
  const _bx = new THREE.Box3();
  function boxOf(it) { it.mesh.updateMatrix(); return _bx.copy(GEO[it.type].boundingBox).applyMatrix4(it.mesh.matrix).clone(); }
  function update(dt, walking) { if (dirty) rebuild(); hand.visible = walking; if (!walking) return;
    // مكان اليد حسب حجم الشاشة (عمودي/أفقي) عشان ما تطلع برا
    const hh = Math.tan(camera.fov * Math.PI / 360) * 0.45, hw = hh * camera.aspect, sw = swing > 0 ? Math.sin(swing * Math.PI) : 0;
    if (swing > 0) swing = Math.max(0, swing - dt * 3);
    hand.position.set(hw * 0.62, -hh * 0.58 - sw * 0.05, -0.45); hand.rotation.x = -sw * 0.3; hand.scale.setScalar(Math.min(1, 0.5 + camera.aspect * 0.5)); }
  function reset() { [...items].forEach(removeItem); S.inv = Array(SLOTS).fill(null); S.sel = 0; S.hidden = false; DEFAULTS.forEach(([t, x, y, z, ry, c]) => spawn(t, V(x, y, z), ry, c || 1)); refreshHand(); save(); }
  refreshHand();
  return { useHeld, nameOf, boxOf, get lastDot() { return lastDot; }, GEO, DEFS, SLOTS, S, items, held, pickUp, placeHeld, select, cycle, toggle, targetItem, update, save, reset, refreshHand, addToInv };
}
