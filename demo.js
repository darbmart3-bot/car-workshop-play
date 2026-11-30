// v5 — نسخة العرض: جولة موجّهة، بطاقة القطعة، بلّغ عن مشكلة، حجم الخط، فحص تسليم السيارة، أعطال بنتائج واقعية
// كل شي هنا يشتغل بدون إنترنت (ما يحمّل أي ملف). اللي يحتاج إنترنت حالياً هو Three.js والخط والأيقونات (تنتظر موافقة المالك).
import { LIB } from './parts.js';

export function createDemo(c) {
  const { THREE, scene, camera, ITEMS, WORLD, store, INTER } = c;
  const $ = s => document.querySelector(s);
  const D = { tour: null, cardOpen: false, padSq: 0, mafWas: null };

  /* ---------- الستايل (نفس ألوان اللعبة: فحمي، برتقالي، بدون توهج) ---------- */
  const css = document.createElement('style');
  css.textContent = `
  #dmCap{position:fixed;left:50%;bottom:calc(12px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:60;width:min(640px,calc(100vw - 32px));background:#1f2226;color:#f3f1ec;border:2px solid #f08a24;border-radius:12px;padding:10px 14px;font:600 calc(15px * var(--fz,1))/1.6 Tajawal,'IBM Plex Sans Arabic',sans-serif;direction:rtl;display:none}
  #dmCap.show{display:block}
  #dmCap .st{font-size:calc(12px * var(--fz,1));color:#f0a24a;font-weight:800;margin-bottom:2px}
  #dmCap .bt{display:flex;gap:8px;margin-top:8px;justify-content:flex-start}
  #dmCap button{font:700 calc(14px * var(--fz,1)) Tajawal,sans-serif;border:0;border-radius:8px;padding:7px 14px;background:#f08a24;color:#1b1b1b;cursor:pointer}
  #dmCap button.sec{background:#3a3f46;color:#f3f1ec}
  #dmCard{position:fixed;inset:0;z-index:70;background:rgba(10,12,14,.55);display:none;align-items:center;justify-content:center;direction:rtl}
  #dmCard.show{display:flex}
  #dmCard .bx{width:min(560px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;background:#f6f4ef;color:#1f2226;border-radius:12px;border-top:6px solid #f08a24;padding:14px 16px;font:500 calc(14px * var(--fz,1))/1.65 Tajawal,'IBM Plex Sans Arabic',sans-serif}
  #dmCard h3{margin:0;font-size:calc(19px * var(--fz,1))}
  #dmCard .en{direction:ltr;text-align:right;color:#5b6168;font-weight:700}
  #dmCard .tg{display:inline-block;margin:6px 0 4px 6px;padding:2px 8px;border-radius:6px;font-weight:800;font-size:calc(12px * var(--fz,1));background:#e4e1d9}
  #dmCard .tg.tmp{background:#c62828;color:#fff}
  #dmCard .tg.ref{background:#1d4fb8;color:#fff}
  #dmCard ul{margin:4px 0 8px;padding-inline-start:18px}
  #dmCard b.h{display:block;margin-top:8px;color:#b25c0c}
  #dmCard .x{float:left;border:0;background:#1f2226;color:#fff;border-radius:8px;width:34px;height:34px;font-size:18px;cursor:pointer}
  #dmCard textarea{width:100%;height:160px;direction:ltr;font:12px monospace}
  #dmCard .ck div{padding:4px 0;border-bottom:1px solid #e1ddd3}
  #dmInfo{display:none}
  #dmInfo.on{display:flex}
  body > :not(canvas):not(script):not(style):not(#dmCard):not(#dmCap){zoom:var(--fz,1)}
  `;
  document.head.appendChild(css);
  const cap = document.createElement('div'); cap.id = 'dmCap'; document.body.appendChild(cap);
  const card = document.createElement('div'); card.id = 'dmCard'; card.innerHTML = '<div class="bx"></div>'; document.body.appendChild(card);
  card.addEventListener('click', e => { if (e.target === card || e.target.closest('[data-dm="close"]')) return closeCard(); const lb = e.target.closest('[data-lib]'); if (lb) return showCard(lb.dataset.lib, true); if (e.target.closest('[data-dm="lib"]')) openLibrary(); });

  /* ---------- حجم الخط ---------- */
  const FZ = { normal: 1, big: 1.15, bigger: 1.3 };
  D.fz = store.get('ws_fz', 'normal'); if (!FZ[D.fz]) D.fz = 'normal';
  function setFont(k) { D.fz = FZ[k] ? k : 'normal'; store.set('ws_fz', D.fz); document.documentElement.style.setProperty('--fz', FZ[D.fz]); }
  setFont(D.fz);

  /* ---------- بطاقة القطعة ---------- */
  const esc = s => String(s).replace(/[<>&]/g, ch => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[ch]));
  function libOfType(type) { const d = ITEMS.DEFS[type]; return d && d.lib && LIB[d.lib] ? d.lib : (LIB[type] ? type : null); }
  // وش القطعة اللي قدامك أو بيدك؟
  function libOfTarget() {
    const W = c.WALK(), t = W.on ? c.findTarget() : null, M = c.MECH();
    if (t && t.id === 'item' && t.it) { const l = libOfType(t.it.type); if (l) return l; }
    if (M && M.S && t && t.id === 'mech') {   // القطعة اللي قدامك فعلاً (نفس اللي مكتوب بزر التفاعل)
      if (M.S.hitSub && M.S.hitSt && M.S[M.S.hitSt]) { const l = libOfType(M.S[M.S.hitSt].type); if (l) return l; }
      if (M.S.hitKey) { const io = c.ITEM_OF[M.S.hitKey]; if (io) { const l = libOfType(io[0]); if (l) return l; } }
    }
    const h = ITEMS.held(); if (h) { const l = libOfType(h.type); if (l) return l; }
    return null;
  }
  function showCard(id, fromLib) {
    const L = LIB[id]; if (!L) return false;
    const tmp = L.status !== 'ref';
    card.querySelector('.bx').innerHTML = `<button class="x" data-dm="close" aria-label="سكّر">✕</button>
      <h3>${esc(L.ar)}</h3><div class="en">${esc(L.en || '')}</div>
      <span class="tg">${esc(L.cat || '')}</span><span class="tg ${tmp ? 'tmp' : 'ref'}">${tmp ? 'شكل مؤقت (ما له صورة مرجعية بعد)' : 'من المرجع ' + esc(L.ref || '')}</span>
      <b class="h">وظيفتها</b><div>${L.func || ''}</div>
      ${L.symptoms && L.symptoms.length ? `<b class="h">أعراض تلفها</b><ul>${L.symptoms.map(s => `<li>${s}</li>`).join('')}</ul>` : ''}
      ${L.note ? `<b class="h">ملاحظة</b><div>${L.note}</div>` : ''}${fromLib ? '<div style="margin-top:10px"><button class="x" style="float:none;width:auto;padding:0 12px" data-dm="lib">↩ الموسوعة</button></div>' : ''}`;
    card.classList.add('show'); D.cardOpen = true; return true;
  }
  // الموسوعة: كل القطع حسب التصنيف، وكل وحدة تفتح بطاقتها (بدون صور مرجعية)
  function openLibrary() {
    const groups = {}; Object.entries(LIB).forEach(([id, L]) => { const g = String(L.cat || 'أخرى').split('/')[0].trim(); (groups[g] = groups[g] || []).push([id, L]); });
    card.querySelector('.bx').innerHTML = `<button class="x" data-dm="close" aria-label="سكّر">✕</button><h3>📚 الموسوعة</h3><div style="opacity:.75;margin-bottom:6px">${Object.keys(LIB).length} قطعة وعدة. اضغط أي وحدة تشوف بطاقتها.</div>` +
      Object.entries(groups).map(([g, list]) => `<b class="h">${esc(g)}</b><div style="display:flex;flex-wrap:wrap;gap:6px">${list.map(([id, L]) => `<button data-lib="${id}" style="font:600 calc(13px * var(--fz,1)) Tajawal,sans-serif;border:1px solid #d9d4c8;background:#fff;border-radius:8px;padding:5px 9px;cursor:pointer">${esc(L.ar)}${L.status !== 'ref' ? ' <span style="color:#c62828">•</span>' : ''}</button>`).join('')}</div>`).join('') +
      '<div style="margin-top:10px;font-size:.85em;opacity:.75"><span style="color:#c62828">•</span> = شكل مؤقت (ما له صورة مرجعية بعد)</div>';
    card.classList.add('show'); D.cardOpen = true; return true;
  }
  function closeCard() { card.classList.remove('show'); D.cardOpen = false; }
  function cardForTarget() { const id = libOfTarget(); if (!id) { c.toast('ℹ️ أشّر على قطعة أو امسكها بيدك عشان تشوف بطاقتها'); return false; } return showCard(id); }
  // زر ℹ️ يطلع جنب زر التفاعل بس لما فيه بطاقة
  const wb = $('#walk .wbtns');
  const ib = document.createElement('button'); ib.id = 'dmInfo'; ib.className = 'wcr'; ib.setAttribute('aria-label', 'بطاقة القطعة'); ib.textContent = 'ℹ️';
  ib.addEventListener('click', e => { e.preventDefault(); cardForTarget(); });
  if (wb) wb.appendChild(ib);
  addEventListener('keydown', e => {
    if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.code === 'KeyI' && c.WALK().on) { D.cardOpen ? closeCard() : cardForTarget(); }
    if (e.code === 'Escape' && D.cardOpen) closeCard();
  });

  /* ---------- بلّغ عن مشكلة: ينسخ حالة اللعبة وآخر الأخطاء ---------- */
  function reportText() {
    const W = c.WALK(), G = c.G(), M = c.MECH(), P = c.PARTS(), cam = camera.position;
    const z = WORLD.zoneAt ? WORLD.zoneAt(cam.x, cam.z) : null;
    const r = {
      app: 'ورشة السيارات v5', time: new Date().toISOString(), url: location.href, ua: navigator.userAgent,
      screen: [innerWidth, innerHeight, devicePixelRatio], quality: c.quality(), fps: c.QG().fps, mode: c.mode(),
      car: c.cfg().id, walk: W.on, pos: [cam.x, cam.y, cam.z].map(v => +v.toFixed(2)), zone: z ? z.name : '',
      target: (() => { try { const t = c.findTarget(); return t ? t.label() : ''; } catch (e) { return 'err'; } })(),
      hood: G.hoodT > 0.5, lifted: G.lifted, engine: G.on, padWear: +D.padWear().toFixed(2),
      partsOut: Object.values(P).filter(p => p.out).map(p => p.key), loose: M ? M.looseList() : [],
      inv: ITEMS.S.inv.map(s => s ? s.type + (s.old ? '(قديمة)' : '') + '×' + s.count : null),
      errors: (window.__errs || []).slice(-10),
    };
    return '🐞 بلاغ مشكلة — ورشة السيارات\nاكتب هنا وش صار: \n\n' + JSON.stringify(r, null, 1);
  }
  function report() {
    const txt = reportText();
    card.querySelector('.bx').innerHTML = `<button class="x" data-dm="close" aria-label="سكّر">✕</button><h3>🐞 بلّغ عن مشكلة</h3>
      <div>انسخت لك حالة اللعبة وآخر الأخطاء. اكتب فوق وش صار، وأرسله للمطوّر.</div><textarea id="dmRep"></textarea>
      <div style="display:flex;gap:8px;margin-top:8px"><button class="btn" id="dmCopy" style="font:700 14px Tajawal;border:0;border-radius:8px;padding:7px 14px;background:#f08a24">نسخ</button><span id="dmCopied" style="align-self:center;font-weight:700"></span></div>`;
    const ta = card.querySelector('#dmRep'); ta.value = txt; card.classList.add('show'); D.cardOpen = true;
    const copy = () => { let ok = false; try { ta.focus(); ta.select(); ok = document.execCommand('copy'); } catch (e) { }
      if (!ok && navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(ta.value).then(() => { card.querySelector('#dmCopied').textContent = '✅ انسخ'; }).catch(() => { });
      card.querySelector('#dmCopied').textContent = ok ? '✅ انسخ' : 'حدّد النص وانسخه بيدك'; };
    card.querySelector('#dmCopy').onclick = copy; copy();
    D.lastReport = txt; return txt;
  }

  /* ---------- الأعطال: تيل مهتري + فصل حساس MAF ---------- */
  // كل سيارة تجي وتيلها الأمامي مهتري (عطل العرض الأول). ينحفظ لكل سيارة.
  const padKey = () => 'ws_pads_' + c.cfg().id;
  D.padWear = () => { const v = store.get(padKey(), 0.85); return typeof v === 'number' ? v : 0.85; };
  // قوة الفرملة: التيل المهتري يمسك أقل (مسافة الوقوف تطول تقريباً 1.6 مرة)
  D.padEff = () => 1 - 0.38 * Math.max(0, D.padWear() - 0.2) / 0.8;
  function squeal() { const AU = c.AU(); if (!AU || !AU.ctx || AU.muted) return; AU.tone(3150, 0.32, 'triangle', 0.05, 0, 3350); AU.tone(6300, 0.28, 'sine', 0.018, 0.02, 6500); }
  const hubPos = () => { const P = c.PARTS(); const d = P.discFR || P.caliperFR; if (!d) return new THREE.Vector3(9, 9, 9); d.g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(d.g); return b.getCenter(new THREE.Vector3()); };
  INTER.push({
    id: 'padsFR', get p() { return hubPos(); }, r: 1.4,
    ok: () => { const P = c.PARTS(); return P.caliperFR && P.caliperFR.out && D.padWear() > 0.3; },
    label: () => { const h = ITEMS.held(); return h && h.type === 'brakePad' && !h.old && h.count >= 2 ? 'ركّب تيل جديد (زوج) مكان المهتري' : 'التيل مهتري: جيب «تيل فرامل أمامي» زوج من رف الفرامل'; },
    act: () => { const h = ITEMS.held(); const AU = c.AU();
      if (!(h && h.type === 'brakePad' && !h.old && h.count >= 2)) { c.teach('🛞 التيل الأمامي <b>مهتري</b> (سماكته تقريباً 2 مم والجديد 10 مم). جيب <b>زوج تيل جديد</b> من رف الفرامل بمستودع القطع.', 'bad', 6000); AU && AU.bad && AU.bad(); return; }
      ITEMS.useHeld(2); ITEMS.addToInv('brakePad', 2, true); store.set(padKey(), 0); c.renderHotbar(); AU && AU.ok && AU.ok();
      c.teach('✅ ركّبت تيل جديد. التيل القديم صار بالشنطة (قطعة قديمة). رجّع الكليبر واربطه، وبعدين جرّب الفرامل: لا صرير، والوقوف أقصر.', 'good', 7000); }
  });

  /* ---------- فحص تسليم السيارة ---------- */
  function handoverChecks() {
    const G = c.G(), P = c.PARTS(), M = c.MECH(), out = Object.values(P).filter(p => p.out);
    const stands = c.standsUnder ? c.standsUnder() : 0, loose = M ? M.looseList() : [];
    return [
      ['الكبوت مسكّر', G.hoodT < 0.5],
      ['السيارة نازلة من الرافعة', !G.lifted],
      ['ما فيه سنادات تحت السيارة', stands === 0],
      ['كل القطع راكبة', out.length === 0, out.length ? 'ناقص: ' + out.map(p => p.name || p.key).join('، ') : ''],
      ['كل المسامير مربوطة', loose.length === 0, loose.length ? 'مرخية: ' + loose.join('، ') : ''],
      ['التيل الأمامي سليم', D.padWear() <= 0.3, D.padWear() > 0.3 ? 'التيل مهتري: الفرامل تصرّ وتطوّل' : ''],
      ['حساس MAF موصول', !(P.s_maf && P.s_maf.out)],
      ['المحرك طافي وقت التسليم', !G.on],
    ];
  }
  function handover() {
    const L = handoverChecks(), ok = L.every(x => x[1]);
    card.querySelector('.bx').innerHTML = `<button class="x" data-dm="close" aria-label="سكّر">✕</button><h3>📋 فحص تسليم السيارة</h3>
      <div class="ck">${L.map(([n, v, why]) => `<div>${v ? '✅' : '❌'} ${n}${!v && why ? `<div style="font-size:.9em;color:#a03a1c">${esc(why)}</div>` : ''}</div>`).join('')}</div>
      <b class="h">${ok ? '👍 السيارة جاهزة تتسلّم لصاحبها' : '✋ لا تسلّم السيارة لين تصلّح اللي عليه ❌'}</b>`;
    card.classList.add('show'); D.cardOpen = true;
    D.lastHandover = { ok, t: Date.now() };
    if (ok && !D.handedOnce) { D.handedOnce = true; c.addPts && c.addPts(20); }
    return { ok, list: L.map(x => [x[0], x[1]]) };
  }
  INTER.push({
    id: 'handover', get p() { const car = c.car(); const b = new THREE.Box3().setFromObject(car); return new THREE.Vector3(b.max.x - 0.4, 0.9 + c.G().liftY, b.max.z + 0.05); }, r: 2,
    ok: () => { const car = c.car(); return car && car.visible && c.mode() !== 'drive'; },
    label: () => 'فحص تسليم السيارة', act: () => { handover(); }
  });

  /* ---------- الجولة الموجّهة ---------- */
  const STOPS = [
    { t: 'هلا بك! هذي ورشة التدريب. ثلاث بوابات رول، والسيارة على الرافعة الزرقاء بالبوابة الثانية. امشِ بالعصا (أو WASD) ولف بالسحب (أو الماوس).', place: 'hall' },
    { t: 'هذي السيارة اللي بنشتغل عليها. زر التفاعل الواحد يتغير حسب اللي قدامك: افتح الكبوت، ارفع السيارة، خذ قطعة، فك مسمار.', place: 'start' },
    { t: 'فتحنا الكبوت. أشّر على أي قطعة واضغط ℹ️ (أو حرف I) تطلع لك بطاقتها: اسمها بالعربي والإنجليزي، وظيفتها، وأعراض تلفها.', place: 'start', hood: true, look: 'hood' },
    { t: 'هذا مفتاح الرافعة. قاعدة سلامة: ما تنزل تحت سيارة مرفوعة إلا بعد ما تحط السنادات تحتها، واللعبة تمنعك.', look: 'lift' },
    { t: 'مستودع قطع الغيار: رفوف بالتصنيفات (محرك، فرامل، تعليق، كهرباء، سوائل، هيكل). العطل يتصلّح بقطعة من الرف.', place: 'parts' },
    { t: 'طاولة العدة: كل مسمار له مقاس مفتاح. لو مسكت مفتاح غلط، المسمار ما ينفك.', spot: [1.8, -6.9], lookAt: [1.8, 1.0, -8.5] },
    { t: 'حامل المحرك وطاولة التفكيك: تفك المحرك (الغطاء، الكامات، الرأس، البساتم) والقير خطوة خطوة بمقاس صريح لكل مسمار.', spot: [-4.6, -6.0], lookAt: [-4.6, 0.75, -7.2] },
    { t: 'عطلين للعرض بكل سيارة: التيل الأمامي مهتري (الفرامل تصرّ ومسافة الوقوف أطول)، ولو فصلت حساس MAF المكينة تخشّن وتولّع لمبة المكينة. صلّحهم، وبعدين سوّ «فحص تسليم السيارة» قبل ما تسلّمها.', place: 'start', look: 'handover' },
  ];
  function lookAt(x, y, z) { const W = c.WALK(), cp = camera.position, ey = W.feet + 1.65; W.yaw = Math.atan2(-(x - cp.x), -(z - cp.z)); W.pitch = Math.atan2(y - ey, Math.hypot(x - cp.x, z - cp.z)); }
  function goStop(i) {
    const s = STOPS[i]; if (!s) return endTour(); D.tour.i = i; const W = c.WALK();
    if (!W.on) c.walkOn();
    if (s.place) c.placeAt(s.place);
    if (s.spot) { camera.position.x = s.spot[0]; camera.position.z = s.spot[1]; W.feet = WORLD.groundAt(s.spot[0], s.spot[1]); W.vx = W.vz = 0; }
    if (s.hood) c.setHood(true);
    const it = s.look && INTER.find(x => x.id === s.look);
    if (it) { const p = it.p; camera.position.x = p.x + 0.9; camera.position.z = p.z + 0.7; W.feet = WORLD.groundAt(camera.position.x, camera.position.z); lookAt(p.x, p.y, p.z); }
    if (s.lookAt) lookAt(...s.lookAt);
    cap.innerHTML = `<div class="st">جولة العرض ${i + 1} من ${STOPS.length}</div><div>${s.t}</div><div class="bt"><button data-dm="next">${i < STOPS.length - 1 ? 'التالي' : 'إنهاء'}</button>${i ? '<button class="sec" data-dm="prev">السابق</button>' : ''}<button class="sec" data-dm="end">سكّر الجولة</button></div>`;
    cap.classList.add('show');
    if (c.G().voice) c.speak && c.speak(s.t.replace(/<[^>]+>/g, ''));
  }
  cap.addEventListener('click', e => { const b = e.target.closest('[data-dm]'); if (!b || !D.tour) return; const a = b.dataset.dm; c.AU() && c.AU().click && c.AU().click(); if (a === 'next') goStop(D.tour.i + 1); if (a === 'prev') goStop(Math.max(0, D.tour.i - 1)); if (a === 'end') endTour(); });
  function startTour() { D.tour = { i: 0 }; goStop(0); return true; }
  function endTour() { D.tour = null; cap.classList.remove('show'); try { speechSynthesis.cancel(); } catch (e) { } }

  /* ---------- التحديث كل إطار ---------- */
  function update(dt) {
    const G = c.G(), P = c.PARTS(), W = c.WALK();
    // MAF مفصول: المكينة تخشّن (يتعامل معه حساب الدوران) + لمبة المكينة
    const maf = !!(P.s_maf && P.s_maf.out); G.mafOff = maf;
    if (maf !== D.mafWas) { D.mafWas = maf; c.updLights && c.updLights(); if (maf && G.on) c.teach('⚠️ فصلت حساس MAF والمكينة شغالة: الكمبيوتر فقد قراءة الهوا، فصار يشتغل على قيم احتياطية. المكينة تخشّن، ولمبة المكينة ولّعت (كود <bdi dir="ltr">P0102</bdi>).', 'bad', 7000); }
    if (maf) G.lights.check = true;
    // صرير التيل المهتري وقت الفرملة بالقيادة
    if (c.mode() === 'drive' && D.padWear() > 0.5 && c.DRV().brk > 0.15 && G.speed > 4) { D.padSq -= dt; if (D.padSq <= 0) { squeal(); D.padSq = 0.55; } } else D.padSq = 0;
    // زر ℹ️ يظهر بس لما فيه بطاقة
    if (W.on) { D.infoT = (D.infoT || 0) - dt; if (D.infoT <= 0) { D.infoT = 0.25; ib.classList.toggle('on', !!libOfTarget()); } }
  }

  return Object.assign(D, { update, startTour, endTour, goStop, showCard, openLibrary, closeCard, cardForTarget, libOfTarget, report, reportText, handover, handoverChecks, setFont, STOPS, squeal });
}
