// v5 — أوامر العمل: قائمة مهام لكل عملية صيانة، حالتها (معلّق / جاري / مكتمل)، وتنحفظ مع الحفظ الحالي (localStorage: ws_wo)
// كل مهمة تنعلّم لوحدها لما يصير الشي فعلاً على السيارة، وبالترتيب. ما فيه أي رسم ثلاثي الأبعاد جديد (شاشة الاستقبال موجودة من قبل).
export function createWorkOrders(c) {
  const { store, INTER } = c;
  const $ = s => document.querySelector(s);
  const KEY = 'ws_wo', V = 1;
  const P = () => c.PARTS(), M = () => c.MECH(), G = () => c.G(), D = () => c.DEMO();
  const out = k => !!(P()[k] && P()[k].out);
  const loose = k => { const m = M(); return !!(m && m.looseList().includes(k)); };
  const tight = k => !!P()[k] && !out(k) && !loose(k);
  const handedAfter = t => { const h = D() && D().lastHandover; return !!(h && h.ok && h.t >= t); };

  /* ---------- قوالب الصيانة (المهام بالترتيب) ---------- */
  const TPL = {
    oil: { name: 'تغيير زيت المحرك والفلتر', icon: '🛢️', tasks: [
      ['ارفع السيارة على الرافعة', () => G().lifted],
      ['فك بلف تصريف الزيت (خلّ الزيت ينزل)', () => out('drainPlug')],
      ['فك فلتر الزيت القديم', () => out('oilFilter')],
      ['ركّب فلتر الزيت واربطه', () => tight('oilFilter')],
      ['ركّب بلف التصريف واربطه', () => tight('drainPlug')],
      ['نزّل السيارة', () => !G().lifted],
      ['سوّ فحص تسليم السيارة', t => handedAfter(t)],
    ] },
    pads: { name: 'تبديل التيل الأمامي', icon: '🛞', tasks: [
      ['ارفع السيارة على الرافعة', () => G().lifted],
      ['فك الكفر الأمامي', () => out('wFR')],
      ['فك الكليبر', () => out('caliperFR')],
      ['ركّب تيل جديد (زوج من رف الفرامل)', () => D() && D().padWear() <= 0.3],
      ['رجّع الكليبر واربطه', () => tight('caliperFR')],
      ['رجّع الكفر واربطه', () => tight('wFR')],
      ['نزّل السيارة', () => !G().lifted],
      ['سوّ فحص تسليم السيارة', t => handedAfter(t)],
    ] },
    plugs: { name: 'تبديل البواجي', icon: '⚡', tasks: [
      ['افتح الكبوت', () => G().hoodT > 0.5],
      ['فك الكويلات', () => out('coils')],
      ['فك البواجي', () => out('plugs')],
      ['ركّب البواجي واربطها', () => tight('plugs')],
      ['ركّب الكويلات واربطها', () => tight('coils')],
      ['شغّل المحرك وتأكد إنه يشتغل', () => G().on],
      ['طفّ المحرك وسكّر الكبوت', () => !G().on && G().hoodT < 0.5],
    ] },
    battery: { name: 'تبديل البطارية', icon: '🔋', tasks: [
      ['افتح الكبوت', () => G().hoodT > 0.5],
      ['فك القطب السالب أول', () => out('batNeg')],
      ['فك البطارية', () => out('battery')],
      ['ركّب البطارية واربطها', () => tight('battery')],
      ['ركّب القطب السالب واربطه', () => tight('batNeg')],
      ['شغّل المحرك وتأكد إنه يشتغل', () => G().on],
      ['طفّ المحرك وسكّر الكبوت', () => !G().on && G().hoodT < 0.5],
    ] },
  };
  const ST = { pending: 'معلّق', active: 'جاري', done: 'مكتمل' };

  /* ---------- الحفظ ---------- */
  function load() { const s = store.get(KEY, null); return s && s.v === V && Array.isArray(s.list) ? s : { v: V, list: [], n: 0 }; }
  let S = load();
  const save = () => store.set(KEY, S);
  // نحفظ كمان لما الصفحة تتسكّر أو تختفي (عشان الوقت ما يضيع بين الحفظات الدورية)
  addEventListener('pagehide', () => save()); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  const active = () => S.list.find(w => w.status === 'active') || null;
  const fmt = s => { s = Math.round(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  function create(tpl) {
    const T = TPL[tpl]; if (!T) return null;
    const w = { id: 'WO-' + String(++S.n).padStart(3, '0'), tpl, car: c.cfg().id, status: 'pending', created: Date.now(), started: null, finished: null, elapsed: 0, done: T.tasks.map(() => 0) };
    S.list.unshift(w); save(); render(); return w;
  }
  function start(id) { const w = S.list.find(x => x.id === id); if (!w || w.status === 'done') return false; const a = active(); if (a && a !== w) a.status = 'pending'; w.status = 'active'; w.started = w.started || Date.now(); save(); render(); return true; }
  function pause(id) { const w = S.list.find(x => x.id === id); if (!w || w.status !== 'active') return false; w.status = 'pending'; save(); render(); return true; }
  function remove(id) { const i = S.list.findIndex(x => x.id === id && x.status !== 'active'); if (i < 0) return false; S.list.splice(i, 1); save(); render(); return true; }
  function finish(w) {
    w.status = 'done'; w.finished = Date.now(); save();
    const T = TPL[w.tpl]; c.addPts && c.addPts(15); c.AU() && c.AU().ok && c.AU().ok();
    c.teach(`✅ خلّصت أمر العمل <b>${w.id}: ${T.name}</b> بوقت <b>${fmt(w.elapsed)}</b>. انحفظ بقائمة أوامر العمل كمكتمل.`, 'good', 7000);
  }

  /* ---------- التحديث (كل 0.3 ثانية، بس للأمر الجاري) ---------- */
  let acc = 0, saveAcc = 0;
  function update(dt) {
    const w = active(); if (!w) { hud(null); return; }
    if (w.car !== c.cfg().id) { hud(w, true); return; }   // الأمر لسيارة ثانية
    w.elapsed += dt; saveAcc += dt; acc += dt; if (acc < 0.3) return; acc = 0;
    const T = TPL[w.tpl]; let changed = false;
    for (let i = 0; i < T.tasks.length; i++) { if (w.done[i]) continue; const prevT = i ? w.done[i - 1] : w.started; if (T.tasks[i][1](prevT)) { w.done[i] = Date.now(); changed = true; c.toast('☑️ ' + T.tasks[i][0]); } break; }
    if (changed && w.done.every(Boolean)) finish(w);
    if (changed || saveAcc > 5) { saveAcc = 0; save(); }
    hud(w);
  }

  /* ---------- الواجهة ---------- */
  const css = document.createElement('style');
  css.textContent = `
  #woHud{position:fixed;top:calc(58px + env(safe-area-inset-top));inset-inline-start:12px;z-index:40;max-width:250px;background:rgba(31,34,38,.92);color:#f3f1ec;border-inline-start:4px solid #f08a24;border-radius:8px;padding:6px 10px;font:600 12px/1.5 Tajawal,sans-serif;direction:rtl;cursor:pointer;display:none}
  #woHud.show{display:block} #woHud b{color:#f0a24a} #woHud .d{opacity:.55;text-decoration:line-through} #woHud .n{color:#fff;font-weight:800}
  #woBox .wo{border:1px solid #d9d4c8;border-radius:10px;padding:8px 10px;margin:8px 0;background:#fff}
  #woBox .chip{display:inline-block;border-radius:6px;padding:1px 8px;font-weight:800;font-size:12px;margin-inline-start:6px}
  #woBox .chip.pending{background:#e4e1d9;color:#1f2226} #woBox .chip.active{background:#f08a24;color:#1b1b1b} #woBox .chip.done{background:#2e7d32;color:#fff}
  #woBox ol{margin:6px 0;padding-inline-start:20px} #woBox li.ok{color:#2e7d32} #woBox li.ok::marker{content:'✓ '}
  #woBox button{font:700 13px Tajawal,sans-serif;border:0;border-radius:8px;padding:6px 12px;margin:2px;cursor:pointer;background:#f08a24;color:#1b1b1b}
  #woBox button.sec{background:#3a3f46;color:#f3f1ec} #woBox .new{display:flex;flex-wrap:wrap;gap:4px}
  `;
  document.head.appendChild(css);
  const hudEl = document.createElement('div'); hudEl.id = 'woHud'; document.body.appendChild(hudEl);
  hudEl.addEventListener('click', () => open());
  let hudSig = '';
  function hud(w, otherCar) {
    if (!w || !c.WALK().on) { if (hudSig !== '') { hudSig = ''; hudEl.classList.remove('show'); } return; }
    const T = TPL[w.tpl], i = w.done.findIndex(x => !x);
    const sig = w.id + w.done.map(Boolean).join() + (otherCar ? 'x' : ''); if (sig === hudSig) return; hudSig = sig;
    hudEl.innerHTML = `<b>${T.icon} ${w.id}: ${T.name}</b><br>` + (otherCar ? 'هذا الأمر لسيارة ثانية' :
      T.tasks.map((t, k) => k < i - 1 || k > i + 1 ? '' : `<div class="${w.done[k] ? 'd' : k === i ? 'n' : ''}">${w.done[k] ? '✓' : k === i ? '◀' : '•'} ${t[0]}</div>`).join('') + `<div style="opacity:.7">${w.done.filter(Boolean).length} من ${T.tasks.length}</div>`);
    hudEl.classList.add('show');
  }
  const host = document.createElement('div'); host.id = 'woModal'; host.className = 'modal hidden'; host.innerHTML = '<div class="mb" id="woBox"></div>'; document.body.appendChild(host);
  host.addEventListener('click', e => {
    if (e.target === host) return close();
    const b = e.target.closest('[data-wo]'); if (!b) return; const a = b.dataset.wo, id = b.dataset.id; c.AU() && c.AU().click && c.AU().click();
    if (a === 'close') return close(); if (a === 'new') create(b.dataset.t); if (a === 'start') { start(id); close(); } if (a === 'pause') pause(id); if (a === 'del') remove(id);
  });
  function render() {
    const box = $('#woBox'); if (!box || host.classList.contains('hidden')) return;
    const carName = id => (c.CARS().find(x => x.id === id) || {}).name || id;
    box.innerHTML = `<div class="h2"><b>📋 أوامر العمل</b><button class="sq" data-wo="close">✕</button></div>
      <div style="font-weight:700;margin:4px 0">أمر جديد للسيارة الحالية (${carName(c.cfg().id)}):</div>
      <div class="new">${Object.entries(TPL).map(([k, T]) => `<button class="sec" data-wo="new" data-t="${k}">${T.icon} ${T.name}</button>`).join('')}</div>
      ${S.list.length ? '' : '<div style="margin:10px 0;opacity:.7">ما فيه أوامر عمل. اختار وحدة من فوق.</div>'}
      ${S.list.map(w => { const T = TPL[w.tpl]; if (!T) return ''; const n = w.done.filter(Boolean).length;
        return `<div class="wo" data-woid="${w.id}"><b>${T.icon} ${w.id}: ${T.name}</b><span class="chip ${w.status}">${ST[w.status]}</span>
        <div style="font-size:12px;opacity:.75">${carName(w.car)} · ${n} من ${T.tasks.length} · الوقت ${fmt(w.elapsed)}</div>
        <ol>${T.tasks.map((t, k) => `<li class="${w.done[k] ? 'ok' : ''}">${t[0]}</li>`).join('')}</ol>
        ${w.status === 'pending' ? `<button data-wo="start" data-id="${w.id}">ابدأ</button><button class="sec" data-wo="del" data-id="${w.id}">احذف</button>` : ''}
        ${w.status === 'active' ? `<button class="sec" data-wo="pause" data-id="${w.id}">أوقفه مؤقتاً (يرجع معلّق)</button>` : ''}
        ${w.status === 'done' ? `<button class="sec" data-wo="del" data-id="${w.id}">احذف من القائمة</button>` : ''}</div>`; }).join('')}`;
  }
  function open() { host.classList.remove('hidden'); render(); }
  function close() { host.classList.add('hidden'); }

  // شاشة كاونتر الاستقبال (موجودة بالعالم من قبل)
  INTER.push({ id: 'woDesk', p: new c.THREE.Vector3(3.25, 1.27, 11.2), r: 1.7, label: () => { const a = active(); return 'أوامر العمل' + (a ? ' (جاري: ' + a.id + ')' : ''); }, act: () => open() });

  return { TPL, ST, get S() { return S; }, create, start, pause, remove, active, update, open, close, render, reload: () => { S = load(); render(); } };
}
