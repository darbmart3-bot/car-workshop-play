// v5 — أدوات القياس: الميكرومتر (سماكة الهوب والتيل) وعداد ضغط الكفرات (مع نفخ/تنفيس)
// القراءة قريبة من الواقع (فيها فرق صغير بين قياس وقياس مثل الأداة الحقيقية) ولها حدود أمان.
// ⚠️ القيم تقريبية لسيارة سيدان عادية. المرجع الحقيقي: الرقم المحفور على الهوب، وملصق باب السواق، وكتيب السيارة.
export const LIMITS = {
  disc: { name: 'سماكة الهوب (القرص) الأمامي', unit: 'مم', nom: 22.0, min: 20.0, dp: 2, why: 'الهوب أرق من الحد الأدنى (MIN TH محفور عليه) = يسخن بسرعة ويتعوّج ويرجّف الدركسون. يتبدّل، ما يتخرّط.' },
  pads: { name: 'سماكة تيل الفرامل الأمامي', unit: 'مم', nom: 11.0, min: 3.0, dp: 1, why: 'التيل تحت 3 مم = خطر: الفرامل تطوّل وتصرّ، وبعدها الحديد يحك بالهوب ويخرّبه. بدّل التيل زوج (الجهتين).' },
  tire: { name: 'ضغط الكفر', unit: 'psi', nom: 33, min: 30, max: 36, dp: 1, why: 'الضغط برا الحد: الناقص يسخّن الكفر ويصرف بنزين ويتآكل من الأطراف، والزايد يضعّف المسكة والكبح ويتآكل من الوسط.' },
};

export function createMeasure(c) {
  const { store, ITEMS } = c;
  const M_ = () => c.MECH(), P = () => c.PARTS();
  const out = k => !!(P()[k] && P()[k].out);
  const T = { last: null, count: 0 };
  // حالة القطع اللي تنقاس (تنحفظ لكل سيارة): الكفر الخلفي جاي ضغطه ناقص (يتلقّى بالفحص)
  const key = () => 'ws_meas_' + c.cfg().id;
  const state = () => { const s = store.get(key(), null); return s && s.tire ? s : { disc: 21.4, tire: { wFR: 33, wRR: 26 } }; };
  const saveState = s => store.set(key(), s);
  const noise = a => (Math.random() * 2 - 1) * a;
  const psiBar = v => (v * 0.0689476).toFixed(2);

  // القراءة: { kind, part, value, ok, low, high }
  function read(kind, part) {
    const L = LIMITS[kind], s = state(); let v;
    if (kind === 'disc') v = s.disc + noise(0.01);
    else if (kind === 'pads') v = 11 - 10.6 * (c.DEMO() ? c.DEMO().padWear() : 0) + noise(0.03);
    else if (kind === 'tire') v = s.tire[part] + noise(0.3);
    v = +v.toFixed(L.dp); const low = v < L.min, high = L.max != null && v > L.max;
    T.last = { kind, part, value: v, ok: !low && !high, low, high, min: L.min, max: L.max, nom: L.nom, unit: L.unit }; T.count++; return T.last;
  }
  function setTire(part, psi) { const s = state(); s.tire[part] = psi; saveState(s); }

  // هدف القياس: الأداة بيدك وتأشر على القطعة
  const TOOLS = {
    micrometer: { discFR: 'disc', padsFR: 'pads' },
    tireGauge: { wFR: 'tire', wRR: 'tire' },
  };
  const TG = { id: 'measure', kind: '', part: '', label() { return this._l; }, act() { this._a(); } };
  function target() {
    const h = ITEMS.held(); if (!h || ITEMS.S.hidden || !TOOLS[h.type]) return null;
    const M = M_(); const k = M && M.S.hitKey; if (!k || !TOOLS[h.type][k]) return null;
    const kind = TOOLS[h.type][k], L = LIMITS[kind]; let block = '';
    if (kind === 'disc' && !(out('wFR') && out('caliperFR'))) block = 'فك الكفر والكليبر أول عشان يوصل الميكرومتر للهوب';
    if (kind === 'pads' && !out('caliperFR')) block = 'فك الكليبر أول عشان توصل للتيل';
    if (kind === 'pads' && out('padsFR')) block = 'التيل مفكوك: رجّعه مكانه أو قيس الجديد';
    if (kind === 'tire' && out(k)) block = 'الكفر مفكوك: ركّبه أول';
    TG.kind = kind; TG.part = k;
    TG._l = block ? `${L.name}: ${block}` : `قِس ${L.name}${kind === 'tire' ? (k === 'wFR' ? ' (الأمامي)' : ' (الخلفي)') : ''}`;
    TG._a = () => { if (block) { c.teach('📏 ' + block, 'bad', 3500); return; } show(read(kind, k)); };
    return TG;
  }

  // لوحة القراءة
  const css = document.createElement('style');
  css.textContent = `
  #msBox{position:fixed;inset:0;z-index:71;background:rgba(10,12,14,.5);display:none;align-items:center;justify-content:center;direction:rtl}
  #msBox.show{display:flex}
  #msBox .bx{width:min(440px,calc(100vw - 24px));background:#f6f4ef;color:#1f2226;border-radius:12px;border-top:6px solid #f08a24;padding:12px 16px;font:600 calc(14px * var(--fz,1))/1.55 Tajawal,sans-serif}
  #msBox .rd{margin:8px 0;font-size:calc(34px * var(--fz,1));font-weight:800;direction:ltr;text-align:center;background:#1f2226;color:#9fe870;border-radius:10px;padding:4px 10px;font-family:ui-monospace,monospace}
  #msBox .v{display:inline-block;border-radius:6px;padding:2px 10px;font-weight:800;color:#fff}
  #msBox .v.ok{background:#2e7d32} #msBox .v.bad{background:#b3261e}
  #msBox button{font:700 calc(14px * var(--fz,1)) Tajawal,sans-serif;border:0;border-radius:8px;padding:7px 12px;margin:4px 0 0 6px;cursor:pointer;background:#3a3f46;color:#f3f1ec}
  #msBox button.go{background:#f08a24;color:#1b1b1b}
  `;
  document.head.appendChild(css);
  const box = document.createElement('div'); box.id = 'msBox'; box.innerHTML = '<div class="bx"></div>'; document.body.appendChild(box);
  box.addEventListener('click', e => { if (e.target === box) return close(); const b = e.target.closest('[data-ms]'); if (!b) return; const a = b.dataset.ms; c.AU() && c.AU().click && c.AU().click();
    if (a === 'close') return close(); if (a === 'again' && T.last) show(read(T.last.kind, T.last.part)); if (a === 'fix' && T.last) { inflate(T.last.part); } });
  function inflate(part) { const L = LIMITS.tire, before = state().tire[part]; setTire(part, L.nom); const AU = c.AU(); AU && AU.noise && AU.noise(before < L.nom ? 1.2 : 0.7, 'highpass', 2500, 0.25); show(read('tire', part)); c.toast(`💨 الكفر صار ${L.nom} psi`); }
  function show(r) {
    const L = LIMITS[r.kind], lim = L.max != null ? `${L.min}–${L.max} ${L.unit}` : `أقل شي ${L.min} ${L.unit}`;
    const extra = r.kind === 'tire' ? ` <span style="font-size:.5em;color:#ddd">(${psiBar(r.value)} bar)</span>` : '';
    box.querySelector('.bx').innerHTML = `<b>📏 ${L.name}${r.kind === 'tire' ? (r.part === 'wFR' ? ' — الأمامي' : ' — الخلفي') : ''}</b>
      <div class="rd">${r.value.toFixed(L.dp)} ${L.unit}${extra}</div>
      <div>المواصفة: ${L.nom} ${L.unit} · حد الأمان: ${lim}</div>
      <div style="margin:6px 0"><span class="v ${r.ok ? 'ok' : 'bad'}">${r.ok ? '✅ ضمن الحد' : r.low ? '❌ تحت الحد' : '❌ فوق الحد'}</span></div>
      ${r.ok ? '' : `<div style="color:#8a1c14">${L.why}</div>`}
      <div>${r.kind === 'tire' && !r.ok ? `<button class="go" data-ms="fix">${r.low ? 'نفّخ' : 'نفّس'} لـ ${L.nom} psi</button>` : ''}<button data-ms="again">قِس مرة ثانية</button><button data-ms="close">تمام</button></div>`;
    box.classList.add('show'); if (!r.ok) c.AU() && c.AU().bad && c.AU().bad(); else c.AU() && c.AU().beep && c.AU().beep();
  }
  function close() { box.classList.remove('show'); }
  return Object.assign(T, { LIMITS, TOOLS, target, read, show, close, inflate, setTire, state, isOpen: () => box.classList.contains('show') });
}
