// v5 — المرحلة 4: الميكانيكا (فك وتركيب حقيقي بالبراغي + طاولة التفكيك)
// 3 مستويات (docs/plan.md):
//   1) تفكيك كامل بالبراغي: الكليبر، السلف، الدينمو (على طاولة التفكيك) + الكلتش والفرامل والقير... من السيارة
//   2) فك وتركيب كوحدة: الفلاتر، البواجي، الكويلات، البطارية، الحساسات...
//   3) ما ينفتح: MAF، حساس الأكسجين، الكويل، البخاخ → مقطع عرضي فقط على الطاولة
// كل برغي له مقاس مفتاح (rules.js). القطعة المفكوكة تروح للشنطة (لو لها نموذج بالمكتبة) أو لعربة القطع.

// قطع السيارة اللي تنفك باليد (ما لها براغي)
export const HAND = new Set(['padsFR', 'clutchDisc', 'shoesRR', 'gasketExh', 'gasketInt', 'airFilter', 'filterLid', 'radCap', 'oilCap', 'oilFilter', 's_iat', 's_fl', 's_fp']);
// قطعة السيارة → غرض بالشنطة (من مكتبة القطع) وعدده
export const ITEM_OF = {
  battery: ['battery', 1], plugs: ['sparkPlug', 4], coils: ['coil', 4], caliperFR: ['caliper', 1], padsFR: ['brakePad', 1], discFR: ['brakeDisc', 1],
  starter: ['starter', 1], pressurePlate: ['pressurePlate', 1], clutchDisc: ['clutchDisc', 1], flywheel: ['flywheel', 1], oilFilter: ['oilFilter', 1], airFilter: ['airFilter', 1],
  s_maf: ['maf', 1], s_o2: ['o2Sensor', 1], gearbox: ['gearboxUnit', 1],
};
// قطع تحت الكبوت: لازم الكبوت مفتوح
export const UNDER_HOOD = new Set(['plugs', 'coils', 'oilCap', 'plenum', 'gasketInt', 'throttle', 'airHose', 'airFilter', 'filterLid', 'rail', 'thermo', 'upperHose', 'radCap', 'battery', 'batNeg', 'heatShield', 's_maf', 's_iat', 's_map', 's_tps', 's_ect', 's_cmp', 's_fp']);
// مستوى كل قطعة (للبطاقة والتقرير)
export const LEVEL_OF = k => (['caliperFR', 'starter', 'gearbox', 'strutFR', 'pressurePlate', 'flywheel', 'exhMani', 'throttle', 'plenum'].includes(k) ? 1 : k.startsWith('s_') ? 3 : 2);

// طاولة التفكيك: الأجزاء الفرعية لكل وحدة (أسماء الأجزاء من parts.js). off = مكانها لما تنفك (متر، بإحداثيات الطاولة)
// need = لازم ينفك قبلها ، ride = تتحرك مع جزء ثاني لما ينفك وهي فيه
export const BENCH_UNITS = {
  caliper: { lvl: 1, base: 'bracket', subs: [
    { id: 'bleeder', ar: 'بلف التنفيس', size: 10, n: 1, need: [], ride: 'body', off: [0, 0.05, 0] },
    { id: 'pins', ar: 'مسامير الانزلاق', size: 14, n: 2, need: [], off: [0, 0, -0.08] },
    { id: 'body', ar: 'جسم الكليبر', hand: true, need: ['pins'], off: [0, 0.03, 0.19] },
    { id: 'piston', ar: 'المكبس', hand: true, need: ['body'], ride: 'body', off: [0.16, 0, -0.02] },
  ] },
  starter: { lvl: 1, base: 'nose', subs: [
    { id: 'solenoid', ar: 'الأوتوماتيك (السولونويد)', size: 10, n: 2, need: [], off: [0.02, 0.06, 0.13] },
    { id: 'rearCap', ar: 'الغطا الخلفي', size: 10, n: 2, need: [], off: [-0.1, 0, 0] },
    { id: 'yoke', ar: 'جسم الموتور (اليوك)', hand: true, need: ['rearCap'], off: [-0.2, 0, -0.1] },
    { id: 'armature', ar: 'عضو الدوران (الأرميتشر)', hand: true, need: ['yoke'], off: [-0.04, 0, 0.17] },
  ] },
  alternator: { lvl: 1, base: 'front', subs: [
    { id: 'pulley', ar: 'البكرة', size: 17, n: 1, need: [], off: [0.11, 0, 0.1] },
    { id: 'rear', ar: 'الغطا الخلفي مع الدايودات', size: 10, n: 4, need: [], off: [-0.17, 0, 0] },
    { id: 'rotor', ar: 'العضو الدوّار', hand: true, need: ['rear', 'pulley'], off: [-0.06, 0, 0.2] },
  ] },
  // المحرك (مستوى 1، على حامل المحرك): غطا البلوف ← كباسات الكامة ← عمود الكامات ← براغي الرأس ← الرأس ← الجوان ؛ والكرتير ← كباسات الأذرع ← البساتم
  engineBlock: { lvl: 1, base: 'block', fixed: true, ar: 'المحرك 4 سلندر', subs: [
    { id: 'valveCover', ar: 'غطا البلوف', size: 10, n: 8, need: [], off: [-0.5, 0.2, 0] },
    { id: 'camCaps', ar: 'كباسات عمود الكامات', size: 10, n: 10, need: ['valveCover'], off: [0.45, 0.15, 0.15] },
    { id: 'camshaft', ar: 'عمود الكامات', hand: true, need: ['camCaps'], off: [0.45, 0.1, -0.15] },
    { id: 'headBolts', ar: 'براغي رأس السلندر', size: 14, n: 10, need: ['camshaft'], off: [0.45, 0.32, 0] },
    { id: 'head', ar: 'رأس السلندر', hand: true, need: ['headBolts'], off: [-0.5, -0.05, 0] },
    { id: 'gasket', ar: 'جوان الرأس', hand: true, need: ['head'], off: [-0.5, -0.09, 0] },
    { id: 'pan', ar: 'كرتير الزيت', size: 10, n: 12, need: [], off: [0.45, -0.12, 0] },
    { id: 'rodCaps', ar: 'كباسات أذرع التوصيل', size: 12, n: 8, need: ['pan'], off: [0.45, -0.05, 0.2] },
    { id: 'pistons', ar: 'البساتم مع الأذرع', hand: true, need: ['gasket', 'rodCaps'], off: [0, 0.62, 0] },
  ] },
  // القير العادي 5 سرعات (مستوى 1، على طاولة التفكيك)
  gearboxUnit: { lvl: 1, base: 'bell', subs: [
    { id: 'endCover', ar: 'الغطا الخلفي للقير', size: 10, n: 6, need: [], off: [0.28, 0, 0] },
    { id: 'case', ar: 'جسم القير (النص)', size: 12, n: 14, need: ['endCover'], off: [0, 0.32, 0] },
    { id: 'forks', ar: 'شوك التعشيق', size: 10, n: 3, need: ['case'], off: [0, 0.17, 0.2] },
    { id: 'input', ar: 'عمود الدخول مع تروسه', hand: true, need: ['forks'], off: [-0.05, 0, 0.27] },
    { id: 'output', ar: 'عمود الخروج مع تروسه', hand: true, need: ['forks'], off: [-0.05, 0, -0.25] },
    { id: 'diff', ar: 'الدفرنس', hand: true, need: ['output'], off: [0.35, 0, -0.18] },
  ] },
  coil: { lvl: 3, note: 'الكويل ما ينفتح بالورشة (مصبوب بالإيبوكسي). هذا مقطع يوضح اللفات والقلب الحديد.' },
  injector: { lvl: 3, note: 'البخاخ ما ينفتح. هذا مقطع: ملف المغناطيس يسحب الإبرة فينفتح البخاخ.' },
  maf: { lvl: 3, note: 'حساس MAF ما ينفتح. المقطع يوضح الفيلم الساخن داخل القناة واللوحة الإلكترونية.' },
  o2Sensor: { lvl: 3, note: 'حساس الأكسجين ما ينفتح. المقطع يوضح عنصر الزركونيا (السيراميك) اللي يقيس الأكسجين.' },
};

export function createMech(c) {
  const { THREE, scene, camera, ITEMS, WORLD, renderer, mergeGeometries, buildSubs, boltOf, AU } = c;
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const ray = new THREE.Raycaster(); ray.layers.enableAll();
  const S = { loose: new Set(), cond: {}, seq: null, wrong: 0, done: 0, hints: c.store.get('ws_hints', true), bench: null, stand: null, hitSt: null, frame: 0, hitKey: null, hitSub: null, hitD: 9 };

  // ---------- العدة ----------
  function toolOf(key) {
    if (HAND.has(key)) return { kind: 'hand' };
    const b = boltOf(key, c.cfg().id); if (!b) return { kind: 'hand' };
    if (b.tool === 'screwdriver') return { kind: 'screwdriver', n: b.n, name: b.name };
    return { kind: 'wrench', size: b.size, n: b.n, name: b.name };
  }
  const toolTxt = t => t.kind === 'hand' ? 'باليد (بدون مفتاح)' : t.kind === 'screwdriver' ? `مفك ×${t.n}` : `مفتاح ${t.size}${t.n > 1 ? ' ×' + t.n : ''}`;
  // هل اللي بيدك يناسب؟ يرجع [ok, رسالة]
  function checkTool(t) {
    if (t.kind === 'hand') return [true, ''];
    const h = ITEMS.held(), d = h && !ITEMS.S.hidden ? ITEMS.DEFS[h.type] : null;
    if (t.kind === 'screwdriver') return h && h.type === 'screwdriver' && !ITEMS.S.hidden ? [true, ''] : [false, S.hints ? 'تحتاج مفك 🪛' : 'العدة ما تناسب'];
    if (!d || !d.size) return [false, S.hints ? `تحتاج مفتاح ${t.size} مم بيدك 🔧` : 'تحتاج عدة بيدك'];
    if (d.size === t.size) return [true, ''];
    return [false, S.hints ? `المفتاح ${d.size} ما يركب، هذا مقاسه ${t.size} مم${d.size < t.size ? ' (صغير)' : ' (كبير ويفلت ويدوّر المسمار)'}` : `المفتاح ${d.size} ما ركب`];
  }

  // ---------- تسلسل فك/ربط البراغي ----------
  function runSeq(n, verb, done) {
    if (n <= 0) { done(); return; }
    S.seq = { t: 0, n, i: 0, verb, done, per: 0.38 }; c.setBusy(true);
  }
  function updSeq(dt) {
    const q = S.seq; if (!q) return; q.t += dt;
    if (q.t >= q.per * (q.i + 1)) { q.i++; AU.ratchet && AU.ratchet(3); if (q.i >= q.n) { S.seq = null; c.setBusy(false); q.done(); } }
  }
  // الربط النهائي: لو المسمار له عزم، تنفتح لوحة مفتاح العزم (torque.js)؛ غير كذا الربط العادي
  function tightenWith(id, tl, title, n, done) { if (tl && tl.kind === 'wrench' && c.TQ && c.TQ.open({ id, title, n, size: tl.size, hints: S.hints, done })) return; runSeq(n, 'ربط', done); }
  const seqLabel = () => { const q = S.seq; return `🔩 ${q.verb} ${Math.min(q.n, q.i + 1)}/${q.n}…`; };

  // ---------- قطع السيارة ----------
  const PARTS = () => c.PARTS();
  function visibleChain(o) { while (o) { if (!o.visible) return false; o = o.parent; } return true; }
  function homeWorld(P) { return c.car().localToWorld(P.homeL.clone()); }
  function rememberHome(P) { if (P.homeL) return; const car = c.car(); car.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(P.g); P.homeL = car.worldToLocal(b.getCenter(V())); }
  const label = P => P.label;
  // الهدف تحت المؤشر (كل كم إطار)
  function scan() {
    S.hitKey = null; S.hitSub = null; S.hitD = 9;
    camera.getWorldDirection(fw); ray.set(camera.position, fw); ray.far = 1.9;
    const list = targets(); if (!list.length) return;
    // فحص سريع: لو المؤشر ما يمر جنب أي قطعة (صندوق كل القطع) ما نسوي فحص المثلثات
    if (camera.position.distanceTo(S.tbox.c) > S.tbox.r + 2.5) return;
    const hs = ray.intersectObjects(list, false); if (!hs.length) return;
    // قطع متلاصقة (مثل البطارية وقطبها): من اللي تحت المؤشر خلال 15 سم، نقدّم اللي ينشغل عليه الحين
    const cand = []; const seen = new Set();
    for (const h of hs) { if (h.distance > hs[0].distance + 0.15) break; const u = h.object.userData, id = u.benchSub ? 'b:' + u.st + ':' + u.benchSub : (u.pk || (u.sid ? 's_' + u.sid : null)); if (id && !seen.has(id)) { seen.add(id); cand.push([id, h.distance, h.point]); } }
    if (!cand.length) return;
    const pick = cand.find(([id]) => actionable(id)) || cand[0];
    S.hitD = pick[1]; if (pick[0].startsWith('b:')) { const [, st, sub] = pick[0].split(':'); S.hitSt = st; S.hitSub = sub; return; } S.hitKey = pick[0];
    // القطعة مقفولة بقطعة لازم تنفك قبلها وهي جنبها (مثل قطب البطارية): نأشر على اللي قبلها
    const P = PARTS()[pick[0]]; if (P && !P.out && !actionable(pick[0])) for (const k of P.need) { const Q = PARTS()[k]; if (Q && !Q.out && Q.g.visible && new THREE.Box3().setFromObject(Q.g).distanceToPoint(pick[2]) < 0.3) { S.hitKey = k; break; } }
  }
  function actionable(id) {
    if (id.startsWith('b:')) { const [, stn, sid] = id.split(':'), B = S[stn]; if (!B || B.U.lvl !== 1) return false; const s = B.U.subs.find(x => x.id === sid); if (!s) return false;
      return B.subs[sid].out ? !B.U.subs.some(q => q.need.includes(sid) && B.subs[q.id].out) : s.need.every(k => B.subs[k].out); }
    const P = PARTS()[id]; if (!P) return false;
    if (!P.out) return S.loose.has(id) || (c.canRemove(P)[0] && !(UNDER_HOOD.has(id) && !c.hoodOpen()));
    return !P.inBag && c.canInstall(P)[0];
  }
  const fw = V(), tv = V();
  // قائمة الأشياء اللي ينأشر عليها: تنبني من جديد بس لما يتغير شي (قطعة تنفك/تتركب، الطاولة، السيارة)
  S.tlist = []; S.tsig = ''; S.tbox = { c: V(), r: 0, s: new THREE.Sphere() };
  function targets() {
    const P = PARTS(), car = c.car(); S.tn = (S.tn || 0) + 1; let sig = (car ? car.uuid + car.position.toArray().map(v => v.toFixed(2)).join(',') : '') + '|' + Math.floor(S.tn / 90) + '|' + ['bench', 'stand'].map(k => S[k] ? S[k].type + Object.values(S[k].subs).map(x => x.out ? 1 : 0).join('') : '-').join('/') + '|' + (c.car() ? c.car().position.y.toFixed(2) : '');
    for (const k in P) { const Q = P[k]; if (Q.out) sig += k + (Q.inBag ? 'b' : 'o') + ','; }
    if (sig === S.tsig) return S.tlist;
    S.tsig = sig; const list = c.partHits().filter(m => visibleChain(m)).concat(c.pickables().filter(m => m.parent && visibleChain(m.parent)));
    if (S.bench) list.push(...S.bench.meshes); if (S.stand) list.push(...S.stand.meshes);
    S.tlist = list; const b = new THREE.Box3(); list.forEach(m => b.expandByObject(m)); if (list.length) { b.getBoundingSphere(S.tbox.s); S.tbox.c.copy(S.tbox.s.center); S.tbox.r = S.tbox.s.radius; }
    return list;
  }
  function looking(p, maxD = 1.9, minDot = 0.93) { tv.copy(p).sub(camera.position); const d = tv.length(); if (d > maxD) return false; camera.getWorldDirection(fw); return fw.dot(tv.divideScalar(d)) > minDot; }

  const T = {   // هدف واحد يتغير محتواه
    id: 'mech', kind: '', key: null, sub: null,
    label() { return S.seq ? seqLabel() : this._label(); }, _label: () => '', act() { if (!S.seq) this._act(); },
  };
  function why(msg) { c.teach('🚫 ' + msg, 'bad', 3200); AU.bad && AU.bad(); }

  function partTarget(key) {
    const P = PARTS()[key]; if (!P) return null;
    const tl = toolOf(key);
    if (!P.out && S.loose.has(key)) { T.kind = 'tighten'; T._label = () => `اربط «${label(P)}»${S.hints ? ' — ' + toolTxt(tl) : ''}`; T._act = () => { const [ok, m] = checkTool(tl); if (!ok) { S.wrong++; return why(m); } tightenWith(key, tl, label(P), tl.n || 1, () => { S.loose.delete(key); c.toast(`✔️ «${label(P)}» انربطت`); S.done++; }); }; return T; }
    if (!P.out) {
      let [can, w] = c.canRemove(P); if (can && UNDER_HOOD.has(key) && !c.hoodOpen()) { can = false; w = 'افتح الكبوت أول'; }
      T.kind = 'remove'; T._label = () => can ? `فك «${label(P)}»${S.hints ? ' — ' + toolTxt(tl) : ''}` : `«${label(P)}»: ${w}`;
      T._act = () => { if (!can) return why(w); const [ok, m] = checkTool(tl); if (!ok) { S.wrong++; return why(m); }
        rememberHome(P); runSeq(tl.n || (tl.kind === 'hand' ? 0 : 1), 'فك', () => takeOff(key)); };
      return T;
    }
    // على عربة القطع
    if (P.out && !P.inBag) { const [can, w] = c.canInstall(P); T.kind = 'return'; T._label = () => can ? `رجّع «${label(P)}» مكانها` : `«${label(P)}»: ${w}`; T._act = () => { if (!can) return why(w); c.setBusy(true); c.installPart(key, () => { c.setBusy(false); if (toolOf(key).kind !== 'hand') { S.loose.add(key); c.toast(`«${label(P)}» مكانها — باقي تربط البراغي`); } }); }; return T; }
    return null;
  }
  function takeOff(key) {
    const P = PARTS()[key], it = ITEM_OF[key];
    if (it) {
      c.removePart(key, null, true); const left = ITEMS.addToInv(it[0], it[1], true);
      if (left < it[1]) { P.g.visible = false; P.inBag = true; P.bagN = it[1]; c.toast(`🎒 «${label(P)}» صارت بالشنطة (قديمة)`); c.renderHotbar(); }
      else c.toast(`«${label(P)}» على عربة القطع (الشنطة مليانة)`);
    } else c.removePart(key, () => c.toast(`✔️ «${label(P)}» على عربة القطع`));
    S.loose.delete(key); S.done++;
  }
  // تركيب من الشنطة: الغرض بيدك وتأشر على مكان القطعة الفاضي
  function installTarget() {
    const h = ITEMS.held(); if (!h || ITEMS.S.hidden) return null;
    for (const [key, [type, n]] of Object.entries(ITEM_OF)) {
      const P = PARTS()[key]; if (!P || !P.out || !P.inBag || type !== h.type || !P.homeL) continue;
      if (!looking(homeWorld(P), 2.0, 0.9)) continue;
      const [can, w] = c.canInstall(P);
      T.kind = 'install'; T.key = key;
      T._label = () => !can ? `«${label(P)}»: ${w}` : h.count < n ? `تحتاج ${n} حبات بيدك (عندك ${h.count})` : `ركّب «${label(P)}»${h.old ? ' (القديمة)' : ' (جديدة)'}`;
      T._act = () => { if (!can) return why(w); if (h.count < n) return why(`تحتاج ${n} حبات من «${ITEMS.DEFS[type].name}»`);
        const old = !!h.old; ITEMS.useHeld(n); P.g.visible = true; P.inBag = false; c.installPart(key, null, true); S.cond[key] = old ? (S.cond[key] || 'used') : 'new';
        if (toolOf(key).kind !== 'hand') S.loose.add(key); AU.clunk && AU.clunk(); c.renderHotbar();
        c.toast(toolOf(key).kind !== 'hand' ? `«${label(P)}» مكانها — اربط براغيها` : `✔️ ركّبت «${label(P)}»`); };
      return T;
    }
    return null;
  }

  // ---------- طاولة التفكيك ----------
  const BT = WORLD.bench;   // {x, z, top, w, d}
  const STN = { bench: BT, stand: WORLD.stand };   // حامل المحرك: المحرك ثابت عليه
  const vcMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.4 });
  const clip = new THREE.Plane(V(0, 0, -1), 0), cutMat = vcMat.clone(); cutMat.side = THREE.DoubleSide; cutMat.clippingPlanes = [clip];
  function benchPlace(type, old, stn = 'bench') {
    const U = BENCH_UNITS[type], BT = STN[stn]; const geos = buildSubs(THREE, type, mergeGeometries, U.lvl === 3);
    const g = new THREE.Group(); g.name = 'benchUnit'; const box = new THREE.Box3(); Object.values(geos).forEach(x => box.union(x.boundingBox));
    const meshes = [], subs = {};
    for (const [id, geo] of Object.entries(geos)) { const m = new THREE.Mesh(geo, U.lvl === 3 ? cutMat : vcMat); m.userData.benchSub = id; m.userData.st = stn; m.castShadow = true; g.add(m); meshes.push(m); subs[id] = { mesh: m, out: false }; }
    const ctr = box.getCenter(V()); g.position.set(BT.x - ctr.x, BT.top - box.min.y + 0.002, BT.z - ctr.z); scene.add(g);
    if (U.lvl === 3) { renderer.localClippingEnabled = true; clip.constant = BT.z; c.teach('🔪 ' + U.note, '', 6000); }
    S[stn] = { type, old, U, g, meshes, subs, stn };
  }
  function benchClear() { const B = S.bench; if (!B) return; scene.remove(B.g); B.meshes.forEach(m => m.geometry.dispose()); S.bench = null; }
  function subPos(B, id) { const U = B.U, d = V(); let s = U.subs.find(x => x.id === id); const own = s; if (B.subs[id].out) d.add(V(...own.off)); while (s && s.ride) { const r = U.subs.find(x => x.id === s.ride); if (r && B.subs[r.id].out) d.add(V(...r.off)); s = r; } return d; }
  function benchLayout(B) { if (!B || B.U.lvl !== 1) return; for (const s of B.U.subs) B.subs[s.id].mesh.position.copy(subPos(B, s.id)); }
  function benchTarget() {
    const B = S.hitSub ? S[S.hitSt] : S.bench;
    // ما فيه شي على الطاولة: تحط الوحدة اللي بيدك
    if (!B) { const h = ITEMS.held(); if (!h || ITEMS.S.hidden || !BENCH_UNITS[h.type] || BENCH_UNITS[h.type].fixed) return null; if (!looking(V(BT.x, BT.top, BT.z), 2.2, 0.8)) return null;
      T.kind = 'benchPut'; T._label = () => `حط «${ITEMS.DEFS[h.type].name}» على طاولة التفكيك`; T._act = () => { const old = !!h.old; ITEMS.useHeld(1); benchPlace(h.type, old); c.renderHotbar(); AU.clunk && AU.clunk(); }; return T; }
    const id = S.hitSub; if (!id) return null; const U = B.U, name = (ITEMS.DEFS[B.type] && ITEMS.DEFS[B.type].name) || U.ar || B.type;
    const takeBack = () => { const left = ITEMS.addToInv(B.type, 1, B.old); if (left >= 1) return why('الشنطة مليانة'); benchClear(); c.renderHotbar(); AU.tone && AU.tone(880, 0.06, 'sine', 0.08); };
    if (id === U.base && U.fixed) { const outs = U.subs.filter(s => B.subs[s.id].out); T.kind = 'standBase'; T._label = () => `«${name}» مثبت على الحامل${outs.length ? ` — مفكوك منه ${outs.length} أجزاء` : ''}`; T._act = () => c.toast('المحرك مثبت على حامل المحرك. فك أجزاءه وهو عليه.'); return T; }
    if (U.lvl === 3 || id === U.base) { const outs0 = U.lvl === 1 ? U.subs.filter(s => B.subs[s.id].out) : [], outs = outs0.filter(s => !U.subs.some(q => q.need.includes(s.id) && B.subs[q.id].out)).concat(outs0); T.kind = 'benchTake'; T._label = () => outs.length ? `«${name}»: ركّب «${outs[0].ar}» أول` : `خذ «${name}»`; T._act = () => outs.length ? why(`ركّب «${outs[0].ar}» قبل ما تاخذها`) : takeBack(); return T; }
    const s = U.subs.find(x => x.id === id); if (!s) return null; const st = B.subs[id], tl = s.hand ? { kind: 'hand' } : { kind: 'wrench', size: s.size, n: s.n };
    if (!st.out) {
      const miss = s.need.filter(k => !B.subs[k].out); const can = !miss.length, w = can ? '' : `فك «${U.subs.find(x => x.id === miss[0]).ar}» أول`;
      T.kind = 'subOff'; T._label = () => can ? `فك «${s.ar}»${S.hints ? ' — ' + toolTxt(tl) : ''}` : `«${s.ar}»: ${w}`;
      T._act = () => { if (!can) return why(w); const [ok, m] = checkTool(tl); if (!ok) { S.wrong++; return why(m); } runSeq(s.hand ? 0 : s.n, 'فك', () => { st.out = true; benchLayout(B); AU.clunk && AU.clunk(); S.done++; }); };
    } else {
      const inner = U.subs.filter(q => q.need.includes(id) && B.subs[q.id].out); const can = !inner.length, w = can ? '' : `ركّب «${inner[0].ar}» أول`;
      T.kind = 'subOn'; T._label = () => can ? `ركّب «${s.ar}»${S.hints ? ' — ' + toolTxt(tl) : ''}` : `«${s.ar}»: ${w}`;
      T._act = () => { if (!can) return why(w); const [ok, m] = checkTool(tl); if (!ok) { S.wrong++; return why(m); } tightenWith((B.type || '') + ':' + s.id, tl, s.ar, s.hand ? 0 : s.n, () => { st.out = false; benchLayout(B); AU.clunk && AU.clunk(); }); };
    }
    return T;
  }

  if (WORLD.stand) benchPlace('engineBlock', false, 'stand');

  // ---------- الواجهة مع app.js ----------
  function target() {
    if (S.seq) return T;
    if ((S.frame++ & 1) === 0) scan();
    if (S.hitSub || (S.bench == null)) { const b = benchTarget(); if (b) return b; }
    const it = installTarget(); if (it) return it;
    if (S.hitKey) return partTarget(S.hitKey);
    return null;
  }
  function update(dt) { updSeq(dt); }
  function reset() { S.loose.clear(); S.cond = {}; S.seq = null; c.setBusy(false); }
  function looseList() { return [...S.loose].map(k => PARTS()[k]?.label).filter(Boolean); }
  function setHints(v) { S.hints = !!v; c.store.set('ws_hints', S.hints); }
  return { S, target, update, reset, looseList, setHints, toolOf, toolTxt, checkTool, benchPlace, benchClear, get hitDist() { return S.hitD; } };
}
