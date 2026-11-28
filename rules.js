// v5 — المرحلة 2.5: قواعد منطقية
// مقاسات البراغي/الصواميل (ملم) لسيارة صغيرة/متوسطة شائعة. ⚠️ تقريبية للتعليم وتختلف حسب الموديل.
// تنطبق فعلياً على براغي حقيقية في المرحلة 4؛ الحين تظهر في خطوات الصيانة ويُفحص المفتاح بها.
export const FASTENERS = {
  wFR: { size: 19, suv: 21, n: 4, name: 'صواميل الكفر' }, wRR: { size: 19, suv: 21, n: 4, name: 'صواميل الكفر' },
  caliperFR: { size: 14, n: 2, name: 'براغي الكليبر' }, discFR: { size: 10, n: 1, name: 'برغي تثبيت الهوب' },
  drumRR: { size: 10, n: 2, name: 'براغي الطنبورة' }, hubRR: { size: 30, n: 1, name: 'صامولة الهب' },
  axleFR: { size: 32, n: 1, name: 'صامولة العكس' }, strutFR: { size: 17, n: 3, name: 'صواميل المساعد' },
  tieFR: { size: 17, n: 1, name: 'صامولة ذراع الدركسون' }, lowerArm: { size: 17, n: 2, name: 'براغي المقص' },
  batNeg: { size: 10, n: 1, name: 'صامولة قطب البطارية' }, battery: { size: 12, n: 1, name: 'برغي تثبيت البطارية' },
  starter: { size: 14, n: 2, name: 'براغي السلف' }, alternator: { size: 12, n: 2, name: 'براغي الدينمو' },
  gearbox: { size: 17, n: 8, name: 'براغي القير' }, pressurePlate: { size: 12, n: 6, name: 'براغي صحن الضغط' }, flywheel: { size: 14, n: 6, name: 'براغي الحذافة' },
  exhMani: { size: 13, n: 6, name: 'صواميل المنيفولد' }, frontPipe: { size: 14, n: 2, name: 'صواميل البايب' }, midPipe: { size: 14, n: 2, name: 'صواميل البايب' }, muffler: { size: 12, n: 2, name: 'براغي الشكمان' },
  plenum: { size: 10, n: 6, name: 'براغي مجمّع الهوا' }, throttle: { size: 10, n: 4, name: 'براغي الثروتل' }, rail: { size: 10, n: 2, name: 'براغي سكة البخاخات' },
  coils: { size: 10, n: 4, name: 'براغي الكويلات' }, plugs: { size: 16, n: 4, name: 'البواجي (لقمة 16)' },
  thermo: { size: 10, n: 2, name: 'براغي غطا الثرموستات' }, pump: { size: 10, n: 4, name: 'براغي طرمبة الماء' },
  heatShield: { size: 10, n: 3, name: 'براغي الدرع الحراري' }, cat: { size: 14, n: 2, name: 'صواميل دبة التلوث' },
  airHose: { tool: 'screwdriver', n: 2, name: 'كلبسات خرطوم الهوا' }, upperHose: { tool: 'screwdriver', n: 2, name: 'كلبسات اللي العلوي' },
  // الحساسات (المرحلة 4)
  s_o2: { size: 22, n: 1, name: 'حساس الأكسجين (ينلف)' }, s_maf: { tool: 'screwdriver', n: 2, name: 'براغي حساس MAF' }, s_tps: { tool: 'screwdriver', n: 2, name: 'براغي حساس الثروتل' },
  s_ckp: { size: 10, n: 1, name: 'برغي حساس الكرنك' }, s_cmp: { size: 10, n: 1, name: 'برغي حساس الكامة' }, s_map: { size: 10, n: 1, name: 'برغي حساس MAP' },
  s_ect: { size: 19, n: 1, name: 'حساس حرارة الماي (ينلف)' }, s_knock: { size: 14, n: 1, name: 'برغي حساس الطرق' }, s_op: { size: 22, n: 1, name: 'حساس ضغط الزيت (ينلف)' },
  s_vss: { size: 10, n: 1, name: 'برغي حساس السرعة' }, s_abs: { size: 10, n: 1, name: 'برغي حساس ABS' },
  drainPlug: { size: 17, n: 1, name: 'صرة الزيت' }, oilPan: { size: 10, n: 12, name: 'براغي كرتير الزيت' }, head: { size: 14, n: 10, name: 'براغي رأس المكينة' },
};
export function boltOf(key, carId) { const f = FASTENERS[key]; if (!f) return null; return { key, name: f.name, n: f.n, tool: f.tool || 'wrench', size: f.tool ? 0 : (carId === 'suv' && f.suv ? f.suv : f.size) }; }
// هل المفتاح يركب على البرغي؟
export function wrenchFits(wrenchSize, key, carId) {
  const b = boltOf(key, carId); if (!b) return { ok: true, why: '' };
  if (!wrenchSize) return { ok: false, why: `تحتاج مفتاح مقاس ${b.size} لـ${b.name}` };
  return wrenchSize === b.size ? { ok: true, why: '' } : { ok: false, why: `المفتاح ${wrenchSize} ما يركب على ${b.name} (مقاسها ${b.size} مم)${wrenchSize < b.size ? '، صغير' : '، كبير ويفلت ويدوّر المسمار'}` };
}
