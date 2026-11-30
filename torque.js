// v5 — العزم وترتيب الربط
// كل مسمار له عزم (نيوتن·متر) حسب القطعة، وبعض القطع لها ترتيب ربط إجباري (نجمة / من الوسط للأطراف).
// ⚠️ القيم تقريبية لسيارة سيدان عادية (مو من كتالوج سيارة معيّنة). المرجع الحقيقي دايماً كتيب الشركة المصنّعة.
// السلامة: كل قيمة تظهر للطالب معها تنبيه «قيمة تقريبية، راجع كتيب الصيانة أو المدرس»، وربط الزاوية (+90°) مكتوب «غير مفعّل» لين يتطبّق.
// الربط يصير من لوحة: تضبط العزم، وتضغط المسامير بالترتيب. الترتيب الغلط = تنبيه (المسمار ما ينحسب). العزم الناقص/الزايد = تطلع القيمة الصحيحة.

// pat: star = نجمة (المتقابل)، center = من الوسط للأطراف، any = بدون ترتيب. tol = السماح (0.1 = ±10%)
export const TORQUE = {
  // قطع السيارة (نفس مفاتيح FASTENERS)
  wFR: { nm: 103, pat: 'star', why: 'الربط بالنجمة يقعّد الجنط مستوي على الهب. لو ربطت بالدور، الجنط يميل والهوب يتعوّج.' },
  wRR: { nm: 103, pat: 'star', why: 'الربط بالنجمة يقعّد الجنط مستوي على الهب.' },
  caliperFR: { nm: 34 }, discFR: { nm: 5 }, drumRR: { nm: 10 }, hubRR: { nm: 118 }, axleFR: { nm: 216 },
  strutFR: { nm: 39, pat: 'star' }, tieFR: { nm: 49 }, lowerArm: { nm: 89 },
  batNeg: { nm: 5 }, battery: { nm: 5 }, starter: { nm: 37 }, alternator: { nm: 43 },
  gearbox: { nm: 64, pat: 'star', why: 'براغي القير بالنجمة عشان يقعد على المحرك مستوي وما يكسر الجسم الألمنيوم.' },
  pressurePlate: { nm: 19, pat: 'star', why: 'صحن الضغط بالنجمة وبالتدريج، عشان الياي ما يتعوّج والقرص يتوسّط.' },
  flywheel: { nm: 78, pat: 'star', why: 'الحذافة بالنجمة عشان تقعد مستوية على الكرنك وما تهز.' },
  exhMani: { nm: 37, pat: 'center', why: 'المنيفولد من الوسط للأطراف، عشان الجوان ينضغط بالتساوي وما يهرّب.' },
  frontPipe: { nm: 62 }, midPipe: { nm: 43 }, cat: { nm: 43 }, muffler: { nm: 43 },
  plenum: { nm: 30, pat: 'center', why: 'الثلاجة من الوسط للأطراف عشان الجوان ينضغط بالتساوي.' },
  throttle: { nm: 10, pat: 'star' }, rail: { nm: 19 }, coils: { nm: 10 }, plugs: { nm: 25 },
  thermo: { nm: 10 }, pump: { nm: 11, pat: 'star' }, heatShield: { nm: 10 },
  s_o2: { nm: 44 }, s_ckp: { nm: 8 }, s_cmp: { nm: 8 }, s_map: { nm: 8 }, s_ect: { nm: 20 }, s_knock: { nm: 20 }, s_op: { nm: 15 }, s_vss: { nm: 8 }, s_abs: { nm: 8 },
  drainPlug: { nm: 37, why: 'صرة الزيت: الزايد يقطع سن الكرتير، والناقص يهرّب. ودايماً وردة (جلدة) جديدة.' },
  oilPan: { nm: 10, pat: 'center' },
  // طاولة التفكيك والحامل: 'وحدة:جزء'
  'caliper:bleeder': { nm: 8 }, 'caliper:pins': { nm: 27 },
  'starter:solenoid': { nm: 6 }, 'starter:rearCap': { nm: 6 },
  'alternator:pulley': { nm: 110 }, 'alternator:rear': { nm: 5 },
  'engineBlock:valveCover': { nm: 10, pat: 'center', why: 'غطا البلوف من الوسط للأطراف عشان الجوان ما ينزاح.' },
  'engineBlock:camCaps': { nm: 13, pat: 'center', why: 'كباسات الكامة من الوسط للأطراف وبالتدريج، عشان العمود ينزل مستوي وما ينكسر.' },
  'engineBlock:headBolts': { nm: 49, pat: 'center', angle: '+90° ثم +90°', why: 'براغي الرأس من الوسط للأطراف (حلزوني)، عشان الرأس ينضغط على الجوان بالتساوي وما يتعوّج.' },
  'engineBlock:pan': { nm: 10, pat: 'center' },
  'engineBlock:rodCaps': { nm: 30, angle: '+90°' },
  'gearboxUnit:endCover': { nm: 18, pat: 'star' }, 'gearboxUnit:case': { nm: 29, pat: 'star', why: 'جسم القير بالنجمة عشان النصين يتطابقون وما يهرّب.' }, 'gearboxUnit:forks': { nm: 16 },
};

// أماكن المسامير على الرسم (0..1) + ترتيب الربط الصحيح
export function layout(pat, n) {
  const pts = [];
  if (pat === 'center') { const cols = Math.ceil(n / 2); for (let i = 0; i < n; i++) { const col = Math.floor(i / 2), row = i % 2; pts.push([cols === 1 ? 0.5 : 0.1 + 0.8 * col / (cols - 1), row ? 0.72 : 0.28]); } }
  else if (n === 1) pts.push([0.5, 0.5]);
  else for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / n; pts.push([0.5 + 0.36 * Math.cos(a), 0.5 + 0.36 * Math.sin(a)]); }
  let order = [...Array(n).keys()];
  if (pat === 'star' && n > 2) { // كل مرة: أبعد مسمار عن اللي قبله (المتقابل)
    order = [0]; const left = new Set(order.map(() => 0)); left.clear(); for (let i = 1; i < n; i++) left.add(i);
    const ang = i => i * 2 * Math.PI / n, dist = (a, b) => { let d = Math.abs(ang(a) - ang(b)) % (2 * Math.PI); return Math.min(d, 2 * Math.PI - d); };
    while (left.size) { const last = order[order.length - 1]; let best = null, bd = -1; for (const j of [...left].sort((x, y) => x - y)) { const d = dist(last, j); if (d > bd + 1e-9) { bd = d; best = j; } } order.push(best); left.delete(best); }
  }
  if (pat === 'center') { const cx = 0.5; order = [...Array(n).keys()].sort((a, b) => { const da = Math.abs(pts[a][0] - cx), db = Math.abs(pts[b][0] - cx); if (Math.abs(da - db) > 1e-6) return da - db; if (pts[a][0] !== pts[b][0]) return pts[a][0] - pts[b][0]; return pts[a][1] - pts[b][1]; }); }
  return { pts, order, ordered: (pat === 'star' && n > 2) || (pat === 'center' && n > 2) };
}

export function createTorque(c) {
  const $ = s => document.querySelector(s);
  const T = { cur: null, msg: '', wrongOrder: 0, wrongTorque: 0, log: [] };
  const css = document.createElement('style');
  css.textContent = `
  #tqBox{position:fixed;inset:0;z-index:72;background:rgba(10,12,14,.5);display:none;align-items:center;justify-content:center;direction:rtl}
  #tqBox.show{display:flex}
  #tqBox .bx{width:min(620px,calc(100vw - 24px));max-height:calc(100vh - 20px);overflow:auto;background:#f6f4ef;color:#1f2226;border-radius:12px;border-top:6px solid #f08a24;padding:10px 14px;font:600 calc(14px * var(--fz,1))/1.5 Tajawal,sans-serif;display:grid;grid-template-columns:1fr 1fr;gap:10px}
  #tqBox h3{grid-column:1/-1;margin:0;font-size:calc(17px * var(--fz,1))}
  #tqBox .set{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
  #tqBox .val{font-size:calc(28px * var(--fz,1));font-weight:800;min-width:96px;text-align:center;direction:ltr;background:#1f2226;color:#ffd166;border-radius:8px;padding:2px 8px}
  #tqBox button{font:700 calc(14px * var(--fz,1)) Tajawal,sans-serif;border:0;border-radius:8px;padding:6px 10px;cursor:pointer;background:#3a3f46;color:#f3f1ec}
  #tqBox button.go{background:#f08a24;color:#1b1b1b}
  #tqBox .approx{margin-top:4px;padding:4px 8px;border-radius:6px;background:#fff4e5;color:#8a4b08;font-size:calc(12.5px * var(--fz,1));font-weight:800}
  #tqBox .angle{margin-top:4px;font-size:calc(12.5px * var(--fz,1));color:#5b6168}
  #tqBox .msg{min-height:3em;font-weight:700} #tqBox .msg.bad{color:#b3261e} #tqBox .msg.ok{color:#2e7d32}
  #tqBox svg{width:100%;height:auto;max-height:52vh;background:#e8e4da;border-radius:10px;touch-action:manipulation}
  #tqBox .bolt{cursor:pointer}
  `;
  document.head.appendChild(css);
  const box = document.createElement('div'); box.id = 'tqBox'; box.innerHTML = '<div class="bx"></div>'; document.body.appendChild(box);
  const AU = () => c.AU();

  function spec(id) { const s = TORQUE[id]; return s ? { nm: s.nm, tol: s.tol || 0.1, pat: s.pat || 'any', why: s.why || '', note: s.note || '', angle: s.angle || '' } : null; }
  // يفتح لوحة الربط. id = مفتاح القطعة أو 'وحدة:جزء'. يرجع false لو ما لها عزم (يكمل الربط العادي)
  function open({ id, title, n, size, hints, done, cancel }) {
    const s = spec(id); if (!s || !n) return false;
    const L = layout(s.pat, n);
    T.cur = { id, title, n, size, hints, done, cancel, s, L, set: hints ? 0 : 0, val: Math.max(5, Math.round(s.nm * 0.6 / 5) * 5), doneB: new Array(n).fill(false), step: 0 };
    T.msg = hints ? `اضبط العزم واربط${L.ordered ? ' بالترتيب' : ''}.` : 'اضبط العزم واربط.'; T.msgCls = '';
    c.setBusy && c.setBusy(true); render(); box.classList.add('show'); return true;
  }
  function close(ok) { const o = T.cur; if (!o) return; T.cur = null; box.classList.remove('show'); c.setBusy && c.setBusy(false); if (ok) o.done && o.done(); else o.cancel && o.cancel(); }
  function setVal(v) { const o = T.cur; if (!o) return; o.val = Math.max(1, Math.min(400, Math.round(v))); render(); }
  function msg(t, cls) { T.msg = t; T.msgCls = cls || ''; T.log.push(t.replace(/<[^>]+>/g, '')); if (T.log.length > 20) T.log.shift(); }
  // ضغط مسمار i (رقمه على الرسم، مو ترتيبه)
  function tap(i) {
    const o = T.cur; if (!o || o.doneB[i]) return 'already';
    const s = o.s, lo = s.nm * (1 - s.tol), hi = s.nm * (1 + s.tol);
    if (o.L.ordered) { const want = o.L.order[o.step]; if (i !== want) { T.wrongOrder++; c.wrong && c.wrong();
      msg(`⚠️ <b>ترتيب غلط!</b> ${s.pat === 'star' ? 'هالقطعة تنربط <b>بالنجمة</b> (المسمار المقابل)' : 'هالقطعة تنربط <b>من الوسط للأطراف</b>'}.${o.hints ? ` المسمار الصحيح الحين رقم <b>${o.step + 1}</b> (معلّم بالبرتقالي).` : ''}${s.why ? '<br>' + s.why : ''}`, 'bad'); AU() && AU().bad && AU().bad(); render(); return 'order'; } }
    if (o.val < lo || o.val > hi) { T.wrongTorque++; c.wrong && c.wrong(); const under = o.val < lo;
      msg(`⚠️ <b>العزم ${under ? 'ناقص' : 'زايد'}:</b> حطيت ${o.val} N·m، <b>الصحيح ${s.nm} N·m</b> (±${Math.round(s.tol * 100)}%) <i>(قيمة تقريبية، راجع كتيب الصيانة أو المدرس)</i>.${under ? ' الناقص يخلّي المسمار يرتخي مع الاهتزاز.' : ' الزايد يمط المسمار أو يقطع السن.'}`, 'bad'); AU() && AU().bad && AU().bad(); render(); return under ? 'under' : 'over'; }
    o.doneB[i] = true; o.step++; AU() && AU().torque && AU().torque();
    if (o.step >= o.n) { msg(`✅ انربطت كلها على ${o.val} N·m (قيمة تقريبية)${o.L.ordered ? ' وبالترتيب الصحيح' : ''}.${o.s.angle ? ` ربط الزاوية (${o.s.angle}) غير مفعّل بعد.` : ''}`, 'ok'); render(); const title = o.title, nm = o.val; setTimeout(() => { close(true); c.toast && c.toast(`✔️ «${title}» انربطت بالعزم ${nm} N·m (قيمة تقريبية)`); }, 450); return 'done'; }
    msg(`✔️ مسمار ${o.step} من ${o.n}${o.L.ordered && o.hints ? ` — اللي بعده رقم ${o.step + 1}` : ''}`, 'ok'); render(); return 'ok';
  }
  function render() {
    const o = T.cur; if (!o) return; const s = o.s, L = o.L, W = 300, H = s.pat === 'center' ? 170 : 240;
    const next = L.ordered ? L.order[o.step] : -1, rank = []; L.order.forEach((b, k) => rank[b] = k + 1);
    const bolts = L.pts.map(([x, y], i) => { const done = o.doneB[i], isNext = o.hints && i === next;
      return `<g class="bolt" data-tq="${i}"><circle cx="${x * W}" cy="${y * H}" r="19" fill="${done ? '#2e7d32' : isNext ? '#f08a24' : '#5b6168'}" stroke="#1f2226" stroke-width="3"/>
        <text x="${x * W}" y="${y * H + 6}" text-anchor="middle" font-size="17" font-weight="800" fill="#fff" font-family="Tajawal,sans-serif">${done ? '✓' : (o.hints && L.ordered ? rank[i] : '')}</text></g>`; }).join('');
    const shape = s.pat === 'center' ? `<rect x="8" y="${H * 0.12}" width="${W - 16}" height="${H * 0.76}" rx="12" fill="#c9c3b6"/>` : `<circle cx="${W / 2}" cy="${H / 2}" r="${H * 0.46}" fill="#c9c3b6"/><circle cx="${W / 2}" cy="${H / 2}" r="${H * 0.14}" fill="#e8e4da"/>`;
    box.querySelector('.bx').innerHTML = `<h3>🔧 ربط «${o.title}» بالعزم</h3>
      <div><div style="font-size:.9em;opacity:.8">مفتاح عزم${o.size ? ' + لقمة ' + o.size + ' مم' : ''} · ${o.n} ${o.n > 1 ? 'مسامير' : 'مسمار'}</div>
        ${o.hints ? `<div>المطلوب: <b>${s.nm} N·m</b> (±${Math.round(s.tol * 100)}%)${L.ordered ? ` · الترتيب: <b>${s.pat === 'star' ? 'نجمة (المتقابل)' : 'من الوسط للأطراف'}</b>` : ''}</div>` : '<div style="opacity:.8">وضع الهندسة: ارجع للكتيب للعزم والترتيب.</div>'}
        ${o.hints ? '<div class="approx">⚠️ قيمة تقريبية، راجع كتيب الصيانة أو المدرس.</div>' : ''}
        ${s.angle ? `<div class="angle">↻ ربط الزاوية بعدها (${s.angle}): <b>غير مفعّل</b> بعد (الربط هنا للمرحلة الأولى بس).</div>` : ''}
        ${s.note ? `<div style="font-size:.85em;opacity:.8">${s.note}</div>` : ''}
        <div class="set" style="margin:8px 0"><button data-tq="-10">−10</button><button data-tq="-1">−1</button><span class="val">${o.val} N·m</span><button data-tq="+1">+1</button><button data-tq="+10">+10</button></div>
        <div class="msg ${T.msgCls}">${T.msg}</div>
        <button data-tq="cancel">إلغاء (يبقى مرخي)</button></div>
      <svg viewBox="0 0 ${W} ${H}" aria-label="أماكن المسامير">${shape}${bolts}</svg>`;
  }
  box.addEventListener('click', e => { const b = e.target.closest('[data-tq]'); if (!b || !T.cur) return; const a = b.dataset.tq;
    if (a === 'cancel') return close(false); if (/^[+-]\d+$/.test(a)) { AU() && AU().click && AU().click(); return setVal(T.cur.val + (+a)); } tap(+a); });
  addEventListener('keydown', e => { if (!T.cur) return; if (e.code === 'Escape') close(false); if (e.code === 'ArrowUp') setVal(T.cur.val + (e.shiftKey ? 10 : 1)); if (e.code === 'ArrowDown') setVal(T.cur.val - (e.shiftKey ? 10 : 1)); });

  return Object.assign(T, { spec, open, close, setVal, tap, isOpen: () => !!T.cur, order: () => T.cur ? T.cur.L.order.slice() : null, TORQUE });
}
