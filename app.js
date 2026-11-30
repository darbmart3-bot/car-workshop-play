import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {SENSORS,RESEARCH,DICT,LEVELS,CARS,TOOLS,SYSTEMS,JOBS,GEN} from './data.js';
import {buildWorld} from './world.js';
import {createItems} from './items.js';
import {FASTENERS,boltOf,wrenchFits} from './rules.js';
import {createMech,ITEM_OF,BENCH_UNITS,LEVEL_OF} from './mech.js';
import {buildSubs,LIB} from './parts.js';
let MECH=null, DEMO=null, WO=null, TQ=null, MEAS=null;
import {createMeasure} from './measure.js';
import {createTorque} from './torque.js';
import {createWorkOrders} from './workorders.js';
import {createDemo} from './demo.js';   // المرحلة 4: الميكانيكا (تتجهز آخر الملف)

const $=s=>document.querySelector(s);
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const V2=(x,y)=>new THREE.Vector2(x,y);
const rnd=(a,b)=>a+Math.random()*(b-a);
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const store={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}};
SENSORS.forEach((s,i)=>{ s.n=i+1; s.pos0=s.pos.slice(); });
const byId=id=>SENSORS.find(s=>s.id===id);
const SYS=id=>SYSTEMS.find(s=>s.id===id);

/* =================== الصوت =================== */
const AU={ctx:null,muted:store.get('ws_mute',false),
 init(){ if(this.ctx){ if(this.ctx.state==='suspended') this.ctx.resume(); return; }
  const C=window.AudioContext||window.webkitAudioContext; if(!C) return;
  try{ this.ctx=new C(); }catch(e){ return; }
  const c=this.ctx; this.master=c.createGain(); this.master.gain.value=this.muted?0:0.9; this.master.connect(c.destination);
  const len=c.sampleRate*2, b=c.createBuffer(1,len,c.sampleRate), d=b.getChannelData(0); for(let i=0;i<len;i++) d[i]=Math.random()*2-1; this.nb=b;
  this.eF=c.createBiquadFilter(); this.eF.type='lowpass'; this.eF.frequency.value=500; this.eF.Q.value=1.3;
  this.eG=c.createGain(); this.eG.gain.value=0; this.eAM=c.createGain(); this.eAM.gain.value=0.55;
  this.o1=c.createOscillator(); this.o1.type='sawtooth'; this.o2=c.createOscillator(); this.o2.type='sawtooth'; this.o3=c.createOscillator(); this.o3.type='triangle';
  const g1=c.createGain(); g1.gain.value=0.5; const g2=c.createGain(); g2.gain.value=0.6; const g3=c.createGain(); g3.gain.value=0.3;
  this.o1.connect(g1).connect(this.eAM); this.o2.connect(g2).connect(this.eAM); this.o3.connect(g3).connect(this.eAM);
  const n=c.createBufferSource(); n.buffer=b; n.loop=true; const nf=c.createBiquadFilter(); nf.type='bandpass'; nf.frequency.value=160; const ng=c.createGain(); ng.gain.value=0.4; n.connect(nf).connect(ng).connect(this.eAM);
  this.lfo=c.createOscillator(); this.lfo.type='square'; const lg=c.createGain(); lg.gain.value=0.42; this.lfo.connect(lg).connect(this.eAM.gain);
  this.eAM.connect(this.eF).connect(this.eG).connect(this.master);
  const am=c.createBufferSource(); am.buffer=b; am.loop=true; const af=c.createBiquadFilter(); af.type='lowpass'; af.frequency.value=220; const ag=c.createGain(); ag.gain.value=0.018; am.connect(af).connect(ag).connect(this.master); am.start();
  [this.o1,this.o2,this.o3,this.lfo,n].forEach(o=>o.start());
  this.setEngine(0,false);
 },
 setMute(m){this.muted=m;store.set('ws_mute',m); if(this.master) this.master.gain.value=m?0:0.9;},
 setEngine(rpm,on,dip=0){ if(!this.ctx) return; const t=this.ctx.currentTime, f=Math.max(rpm,1)/60*2;
  this.o1.frequency.setTargetAtTime(f*3,t,0.05); this.o2.frequency.setTargetAtTime(f*1.5,t,0.05); this.o3.frequency.setTargetAtTime(f*6.02,t,0.05); this.lfo.frequency.setTargetAtTime(f,t,0.05);
  this.eF.frequency.setTargetAtTime(360+rpm*0.22,t,0.08);
  this.eG.gain.setTargetAtTime(on?(0.17+Math.min(rpm,6000)/6000*0.16)*(1-dip):0,t,0.04); },
 tone(f,d,type='sine',v=0.15,w=0,to){ if(!this.ctx) return; const c=this.ctx,t=c.currentTime+w,o=c.createOscillator(),g=c.createGain(); o.type=type; o.frequency.setValueAtTime(f,t); if(to) o.frequency.exponentialRampToValueAtTime(to,t+d); g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(v,t+0.008); g.gain.exponentialRampToValueAtTime(0.0001,t+d); o.connect(g).connect(this.master); o.start(t); o.stop(t+d+0.05); },
 noise(d,ft='bandpass',f=1000,v=0.2,w=0,q=1,f2){ if(!this.ctx) return; const c=this.ctx,t=c.currentTime+w,s=c.createBufferSource(),fl=c.createBiquadFilter(),g=c.createGain(); s.buffer=this.nb; fl.type=ft; fl.frequency.setValueAtTime(f,t); if(f2) fl.frequency.exponentialRampToValueAtTime(f2,t+d); fl.Q.value=q; g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(v,t+0.01); g.gain.exponentialRampToValueAtTime(0.0001,t+d); s.connect(fl).connect(g).connect(this.master); s.start(t,Math.random()); s.stop(t+d+0.05); },
 click(){this.tone(1100,0.035,'sine',0.06);this.tone(700,0.03,'square',0.02,0.01);},
 ok(){[523,659,784,1047].forEach((f,i)=>this.tone(f,0.22,'sine',0.13,i*0.08));},
 bad(){this.tone(170,0.32,'sawtooth',0.12);this.tone(130,0.35,'square',0.07,0.06);},
 beep(){this.tone(1500,0.08,'square',0.06);this.tone(1500,0.08,'square',0.06,0.15);},
 spray(){this.noise(1.2,'highpass',3000,0.22);},
 ratchet(n=9){for(let i=0;i<n;i++){this.noise(0.025,'bandpass',3200,0.35,i*0.075,6);this.tone(2400,0.02,'square',0.03,i*0.075);}},
 impact(){ for(let i=0;i<3;i++){ this.noise(0.28,'bandpass',900,0.35,i*0.34,2); this.tone(55,0.28,'square',0.06,i*0.34); } },
 torque(){ this.ratchet(4); this.noise(0.03,'highpass',2500,0.5,0.4); this.tone(3000,0.03,'square',0.05,0.4); },
 clunk(){ this.noise(0.12,'lowpass',300,0.4); this.tone(110,0.1,'sine',0.12); },
 knock(){this.noise(0.07,'bandpass',4300,0.55,0,9);this.tone(2900,0.05,'square',0.05);},
 tick(){this.tone(2300,0.018,'square',0.025);},
 zap(){this.tone(1900,0.18,'sawtooth',0.06,0,260);},
 hiss(){this.noise(1.2,'highpass',4000,0.25);},
 pour(d=2){ for(let i=0;i<d*6;i++) this.noise(0.12,'bandpass',rnd(250,600),0.12,i*0.16,4); },
 hum(){ this.tone(120,0.6,'sawtooth',0.04); this.tone(240,0.6,'square',0.015); },
 hydraulic(){ this.noise(0.9,'lowpass',200,0.25); this.tone(80,0.9,'sawtooth',0.04); },
 lift(d=1.8){this.noise(d,'lowpass',260,0.18);this.tone(95,d,'sawtooth',0.035); for(let i=0;i<d/0.3;i++) this.noise(0.02,'highpass',3000,0.18,i*0.3+0.1,3);},
 plug(){this.noise(0.05,'bandpass',1800,0.4,0,4);this.tone(600,0.05,'square',0.05,0.04);},
 hood(open){ this.noise(0.6,'bandpass',open?700:400,0.12,0,3,open?1400:200); if(!open) this.noise(0.12,'lowpass',180,0.6,0.55); else this.tone(220,0.08,'square',0.04,0.6); },
 level(){[392,523,659,784,1047,1319].forEach((f,i)=>this.tone(f,0.25,'triangle',0.12,i*0.09));},
 starter(d){ if(!this.ctx) return; const c=this.ctx,t=c.currentTime; const o=c.createOscillator(); o.type='sawtooth'; o.frequency.value=70; const g=c.createGain(); g.gain.value=0; const l=c.createOscillator(); l.frequency.value=11; l.type='square'; const lg=c.createGain(); lg.gain.value=0.07; l.connect(lg).connect(g.gain); const f=c.createBiquadFilter(); f.type='lowpass'; f.frequency.value=900; o.connect(f).connect(g).connect(this.master); g.gain.setValueAtTime(0.08,t); g.gain.setValueAtTime(0.08,t+d-0.1); g.gain.linearRampToValueAtTime(0,t+d); o.start(t);l.start(t);o.stop(t+d+0.1);l.stop(t+d+0.1); this.noise(d,'bandpass',500,0.12,0,1.5); }
};

/* =================== المشهد =================== */
const canvas=$('#c');
let renderer;
try{ renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'}); }catch(e){ $('#load').textContent='⚠️ جهازك ما يدعم الثري دي (WebGL) للأسف'; throw e; }
let qPref=store.get('ws_q','auto'); if(!['auto','low','med','high'].includes(qPref)) qPref='auto';
const autoQ=()=>(matchMedia('(pointer:coarse)').matches||Math.min(screen.width,screen.height)<520)?'med':'high';
let quality=qPref==='auto'?autoQ():qPref;
const PR=()=>quality==='low'?1:quality==='med'?Math.min(devicePixelRatio,1.5):Math.min(devicePixelRatio,2);
renderer.setPixelRatio(PR());
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.05;
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene(); scene.background=new THREE.Color(0xbcd3e8); scene.fog=new THREE.Fog(0xbcd3e8,45,150);
const pmrem=new THREE.PMREMGenerator(renderer); scene.environment=pmrem.fromScene(new RoomEnvironment(),0.04).texture;
const camera=new THREE.PerspectiveCamera(42,1,0.03,220); camera.position.set(10,5,9);
const controls=new OrbitControls(camera,canvas); controls.enableDamping=true; controls.dampingFactor=0.08; controls.target.set(0.4,0.6,0); controls.minDistance=0.35; controls.maxDistance=12; controls.maxPolarAngle=Math.PI*0.62; controls.rotateSpeed=0.8;
const composer=new EffectComposer(renderer); composer.addPass(new RenderPass(scene,camera));
const bloom=new UnrealBloomPass(new THREE.Vector2(256,256),0.55,0.4,0.92); composer.addPass(bloom); composer.addPass(new OutputPass());
scene.add(new THREE.HemisphereLight(0xdfe8ff,0x7d776c,0.8));
const sun=new THREE.DirectionalLight(0xfff4e6,2.3); sun.position.set(4,8,5); sun.castShadow=true; sun.shadow.mapSize.set(1536,1536); const shc=sun.shadow.camera; shc.left=-6;shc.right=6;shc.top=6;shc.bottom=-6;shc.near=1;shc.far=22; sun.shadow.bias=-0.0004; sun.shadow.radius=5; scene.add(sun);
const fill=new THREE.PointLight(0x9fc4ff,6,12,2); fill.position.set(-3,2.5,-2); scene.add(fill);
const QNAME={low:'خفيفة',med:'متوسطة',high:'عالية'};
function qNowTxt(){ return 'الحالية الآن: '+QNAME[quality]+(qPref==='auto'?' (تلقائي: تتغير لوحدها حسب سرعة جهازك)':''); }
// الظلال: نفس نوع الشيدر في كل الجودات (ما نطفيها) عشان تغيير الجودة ما يعيد تجميع كل الشيدرات ويجمّد اللعبة.
// خفيفة = خريطة ظل صغيرة (512) ثابتة، تنرسم من جديد بس لما شي يتحرك (الرافعة، الكبوت، الأبواب، القطع) بدل كل إطار
function applyQuality(q){ quality=q; const qn=document.getElementById('qNow'); if(qn) qn.textContent=qNowTxt(); renderer.setPixelRatio(PR()); sun.castShadow=true; renderer.shadowMap.enabled=true;
 sun.shadow.autoUpdate=q!=='low'; sun.shadow.needsUpdate=true; shKey='';
 const ms=q==='high'?1536:q==='med'?1024:512; if(sun.shadow.mapSize.x!==ms){ sun.shadow.mapSize.set(ms,ms); if(sun.shadow.map){ sun.shadow.map.dispose(); sun.shadow.map=null; } } if(window.__qReady) resize(); }
let shKey='';
function updStaticShadow(){ if(quality!=='low') return; const k=[G.liftY.toFixed(3),G.hood.toFixed(3),car&&car.visible,car&&car.position.x.toFixed(2),car&&car.position.z.toFixed(2),PROXY.shape,WORLD.doors.map(d=>d.open.toFixed(2)).join(',')].join('|'); if(k!==shKey){ shKey=k; sun.shadow.needsUpdate=true; } }
// تسخين: نرسم كل شي مرة وحدة (حتى اللي برا مجال الرؤية) عشان الشيدرات تتجمّع والأشكال توصل كرت الشاشة قبل اللعب، بدل ما يعلق أول مرة نشوفها
// تجهيز الرسم بالخلفية: شاشة البداية تظهر فوراً، والشيدرات تتجمّع وانت تتفرج على القائمة (الصفحة ما تتجمد).
// (1) تجميع على دفعات صغيرة: نسخ خفيفة (تشارك نفس الشكل والخامة) من كل نوع خامة، بكاميرا وهمية بنفس طبقات الإضاءة، فما نلمس الكاميرا الحقيقية. مرتين: إضاءة العرض العادي (السيارة وأنوارها) وإضاءة المشي (النسخة المدمجة)، لأن عدد الأنوار يغيّر الشيدر.
// (2) رسمة وحدة للمشهد كامل (بالحالتين) عشان الأشكال والصور تنرفع لكرت الشاشة قبل اللعب. اللعب ما يبدأ إلا بعد ما يخلص (لو لسا، تطلع شاشة «نجهّز الرسم» مع النسبة).
const PREWARM={n:0,ms:0,busy:false,done:false,pending:0,progress:0,jobs:0,phaseA:0,phaseB:0,overlay:false,slow:[]};
const wslow=(label,t)=>{ const d=Math.round(performance.now()-t); if(d>150&&PREWARM.slow.length<20) PREWARM.slow.push(label+' '+d+'ms'); };   // قياس: أي جزء ياخذ أكثر من 150 مللي ثانية
const WARMED=new Set(); let warmChain=Promise.resolve();
const idle=ms=>new Promise(r=>setTimeout(r,ms));
function warmClone(o){ let c; if(o.isInstancedMesh){ c=new THREE.InstancedMesh(o.geometry,o.material,1); if(o.instanceColor) c.instanceColor=o.instanceColor; } else if(o.isSprite) c=new THREE.Sprite(o.material); else c=new o.constructor(o.geometry,o.material); c.castShadow=o.castShadow; c.receiveShadow=o.receiveShadow; return c; }
function warmUi(){ const E=document.getElementById('load'); if(PREWARM.overlay&&E){ if(PREWARM.pending>0){ E.classList.remove('hidden'); E.textContent='⏳ نجهّز الرسم… '+Math.round(PREWARM.progress*100)+'%'; } else { E.classList.add('hidden'); PREWARM.overlay=false; } } const w=document.getElementById('warmPct'); if(w) w.textContent=PREWARM.pending>0?Math.round(PREWARM.progress*100)+'%':''; const wn=document.getElementById('warmNote'); if(wn) wn.classList.toggle('hidden',!(PREWARM.pending>0)); }
async function warmCompile(){ const tr0=performance.now(); const reps=new Map();
 scene.traverse(o=>{ if(!(o.isMesh||o.isLine||o.isPoints||o.isSprite)||!o.material) return; const m=o.material, mid=Array.isArray(m)?m.map(x=>x.uuid).join('+'):m.uuid;
  const k=mid+'|'+(o.isInstancedMesh?(o.instanceColor?'IC':'I'):o.isLine?'L':o.isPoints?'P':o.isSprite?'S':'M')+(o.receiveShadow?'r':'')+(o.castShadow?'c':'')+(o.geometry&&o.geometry.attributes&&o.geometry.attributes.color?'v':''); if(!reps.has(k)) reps.set(k,o); });
 const L=camera.layers.mask, cb=1<<CAR_LAYER, pb=1<<PROXY_LAYER, masks=[(L|cb)&~pb,(L|pb)&~cb], jobs=[];
 masks.forEach((mk,i)=>reps.forEach((o,k)=>{ const kk=k+'|'+i; if(!WARMED.has(kk)) jobs.push({mk,o,kk}); }));
 wslow('collect reps',tr0); PREWARM.jobs=jobs.length; const cam=new THREE.PerspectiveCamera(), progs=new Set(); let done=0, tb=performance.now();
 // كل خامة لحالها، وكل 30 مللي ثانية نترك الصفحة ترد (عشان اللمس والقائمة ما يتجمدون)
 const live=new Set(), nProg=()=>renderer.info.programs.length;
 for(const j of jobs){ cam.layers.mask=j.mk;
  // ما نخلي أكثر من 3 شيدرات جديدة تتجمّع بنفس الوقت: لو كثرت، كرت الشاشة ينشغل والصفحة ما ترد
  while(live.size>=3){ for(const pr of live) if(pr.isReady()) live.delete(pr); if(live.size>=3){ await idle(25); tb=performance.now(); } }
  const n0=nProg();
  const tj=performance.now(); try{ const ms=renderer.compile(warmClone(j.o),cam,scene); if(ms) ms.forEach(m=>{ const pr=renderer.properties.get(m).currentProgram; if(pr){ progs.add(pr); if(nProg()>n0) live.add(pr); } }); }catch(e){ console.warn('warm',e); }
  wslow('compile '+((Array.isArray(j.o.material)?j.o.material[0]:j.o.material).type)+(j.o.isInstancedMesh?'/inst':''),tj); WARMED.add(j.kk); done++;
  if(performance.now()-tb>30){ PREWARM.progress=0.85*done/jobs.length; warmUi(); await idle(0); tb=performance.now(); } }
 // كرت الشاشة يكمّل الربط بالتوازي؛ نتأكد إنه خلص بفحص ما يوقف الصفحة (حد أقصى 60 ثانية)
 const total=progs.size||1, t1=performance.now();
 while(progs.size&&performance.now()-t1<60000){ const tp=performance.now(); for(const pr of progs){ if(pr.isReady()) progs.delete(pr); if(performance.now()-tb>30) break; } wslow('isReady-poll',tp); PREWARM.progress=0.85+0.15*(1-progs.size/total); warmUi(); await idle(40); tb=performance.now(); } }
async function warmRender(){ const L=camera.layers.mask, cb=1<<CAR_LAYER, pb=1<<PROXY_LAYER, masks=[(L|cb)&~pb,(L|pb)&~cb];
 // نرسم المشهد على دفعات صغيرة (بقية الأشكال مخفية مؤقتاً) عشان رفع الأشكال والصور لكرت الشاشة ما يصير دفعة وحدة طويلة
 const list=[]; scene.traverse(o=>{ if((o.isMesh||o.isLine||o.isPoints||o.isSprite)&&o.visible) list.push(o); });
 const culled=list.filter(o=>o.frustumCulled); culled.forEach(o=>o.frustumCulled=false); list.forEach(o=>o.visible=false);
 try{ for(const mk of masks){ for(let i=0;i<list.length;){ const tr=performance.now(), batch=[]; while(i<list.length&&batch.length<25) batch.push(list[i++]);
    batch.forEach(o=>o.visible=true); camera.layers.mask=mk; sun.shadow.needsUpdate=true; renderer.render(scene,camera); camera.layers.mask=L; batch.forEach(o=>o.visible=false); wslow('render batch m'+mk,tr); await idle(0); } } }
 catch(e){ console.warn('warmRender',e); }
 list.forEach(o=>o.visible=true); culled.forEach(o=>o.frustumCulled=true); camera.layers.mask=L; }
function startWarm(){ PREWARM.pending++; PREWARM.busy=true; PREWARM.done=false; window.__warmDone=false; PREWARM.progress=0;
 warmChain=warmChain.then(async()=>{ const t0=performance.now(); let wg=null;
  try{ const tq=performance.now(); if(car){ car.updateMatrixWorld(true); wg=proxyWarmup(); } wslow('proxyWarmup',tq); const a=performance.now(); await warmCompile(); PREWARM.phaseA=Math.round(performance.now()-a); await idle(0); const b=performance.now(); await warmRender(); PREWARM.phaseB=Math.round(performance.now()-b); if(wg) wg.visible=false; }catch(e){ console.warn('prewarm',e); }
  PREWARM.pending--; PREWARM.n++; PREWARM.ms=Math.round(performance.now()-t0); if(PREWARM.pending===0){ PREWARM.busy=false; PREWARM.done=true; PREWARM.progress=1; window.__warmDone=true; } warmUi(); });
 warmUi(); return warmChain; }
// بوابة الدخول للعب: لو التجهيز ما خلص تطلع شاشة «نجهّز الرسم» لين يخلص، وبعدين نكمل
function warmGate(cb){ if(PREWARM.pending===0){ cb(); return; } PREWARM.overlay=true; warmUi(); warmChain.then(()=>cb()); }
applyQuality(quality);

const STD=(c,m,r,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,metalness:m,roughness:r},o));
const M={
 paint:new THREE.MeshPhysicalMaterial({color:0xeef1f4,metalness:0.45,roughness:0.28,clearcoat:1,clearcoatRoughness:0.05,side:THREE.DoubleSide}),
 glass:new THREE.MeshPhysicalMaterial({color:0x142030,metalness:0.2,roughness:0.03,transparent:true,opacity:0.45,depthWrite:false,side:THREE.DoubleSide}),
 trim:STD(0x16181b,0.3,0.5,{side:THREE.DoubleSide}),
 edge:new THREE.LineBasicMaterial({color:0xcfe3ff,transparent:true,opacity:0.3}),
 steel:STD(0x9aa1a8,0.9,0.32), alu:STD(0xc3c8ce,0.85,0.28), iron:STD(0x55595f,0.65,0.55), dark:STD(0x2a2d31,0.6,0.5),
 plastic:STD(0x18191c,0.05,0.55), rubber:STD(0x121212,0,0.88), chrome:STD(0xffffff,1,0.06), red:STD(0x9b1c1c,0.6,0.35),
 cover:STD(0x7a1414,0.7,0.3), hose:STD(0x1c1d20,0,0.75), copper:STD(0xb87333,0.9,0.3), brass:STD(0xc9a23a,0.9,0.3),
 caliper:STD(0xd32f2f,0.4,0.35), exhaust:STD(0x8c8478,0.85,0.45), heat:STD(0xb0b4b8,0.9,0.4), rust:STD(0x6d4c3d,0.6,0.7),
 tank:new THREE.MeshPhysicalMaterial({color:0x8fa3b8,metalness:0.1,roughness:0.3,transparent:true,opacity:0.32,depthWrite:false,side:THREE.DoubleSide}),
 fuel:new THREE.MeshStandardMaterial({color:0xffb13b,emissive:0x6b3a00,emissiveIntensity:0.5,transparent:true,opacity:0.75,roughness:0.15}),
 seat:STD(0x2a2e35,0,0.85), dash:STD(0x1a1c20,0.1,0.7), lift:STD(0x1f4fa8,0.35,0.42), liftDark:STD(0x2b2b2b,0.6,0.5),
 res:new THREE.MeshPhysicalMaterial({color:0xcfd3d6,roughness:0.7,transparent:true,opacity:0.5,depthWrite:false}),
 pad:STD(0x3b3530,0.2,0.9), gasket:STD(0x8a7a5a,0.3,0.7), ceramic:STD(0xf1efe8,0,0.4), spring:STD(0xd0d34a,0.6,0.35), shock:STD(0x1d3f8a,0.5,0.4),
 filter:STD(0xffa000,0,0.8), green:STD(0x2e7d32,0.2,0.5), cable:STD(0xd32f2f,0.1,0.5)
};
M.block=STD(0x5a5f66,0.7,0.5,{transparent:true,opacity:1}); M.head=STD(0xbfc4ca,0.85,0.3,{transparent:true,opacity:1}); M.cover.transparent=true;
const glowMat=(c,k=3)=>new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),toneMapped:false});
function mesh(geo,mat,p=[0,0,0],r=[0,0,0],parent,shadow=true){ const m=new THREE.Mesh(geo,mat); m.position.set(...p); m.rotation.set(...r); if(shadow) m.castShadow=true; if(parent) parent.add(m); return m; }
const box=(x,y,z)=>new THREE.BoxGeometry(x,y,z);
const rbox=(x,y,z,r=0.02)=>new RoundedBoxGeometry(x,y,z,3,Math.min(r,Math.min(x,y,z)/2-0.0005));
const cyl=(r1,r2,h,s=24,open=false)=>new THREE.CylinderGeometry(r1,r2,h,s,1,open);
const curve=(pts,closed=false)=>new THREE.CatmullRomCurve3(pts.map(p=>V(...p)),closed);
const tube=(pts,r,seg=64,rs=10,closed=false)=>new THREE.TubeGeometry(curve(pts,closed),seg,r,rs,closed);
function rod(a,b,r,mat,parent,seg=10){ const A=V(...a),B=V(...b); const m=mesh(cyl(r,r,A.distanceTo(B),seg),mat,[0,0,0],[0,0,0],parent); m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0,1,0),B.clone().sub(A).normalize()); return m; }
function helix(r,h,turns,tr,mat,parent,p){ const pts=[]; for(let i=0;i<=turns*24;i++){ const a=i/24*Math.PI*2; pts.push([Math.cos(a)*r,i/(turns*24)*h,Math.sin(a)*r]); } return mesh(tube(pts,tr,turns*24,6),mat,p,[0,0,0],parent); }

/* ---- الورشة ---- */
function concreteTex(){ const c=document.createElement('canvas'); c.width=c.height=512; const g=c.getContext('2d'); g.fillStyle='#5d6064'; g.fillRect(0,0,512,512);
 for(let i=0;i<9000;i++){ const v=70+Math.random()*60|0; g.fillStyle=`rgba(${v},${v},${v+3},${Math.random()*0.25})`; g.fillRect(Math.random()*512,Math.random()*512,1+Math.random()*2,1+Math.random()*2); }
 for(let i=0;i<10;i++){ const x=Math.random()*512,y=Math.random()*512,r=20+Math.random()*70; const gr=g.createRadialGradient(x,y,0,x,y,r); gr.addColorStop(0,'rgba(20,18,15,0.22)'); gr.addColorStop(1,'rgba(20,18,15,0)'); g.fillStyle=gr; g.beginPath(); g.arc(x,y,r,0,7); g.fill(); }
 g.strokeStyle='rgba(30,30,30,0.5)'; g.lineWidth=2; g.strokeRect(0,0,512,512);
 const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(10,10); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t; }
const shop=new THREE.Group(); scene.add(shop);
const yl=STD(0xf2c200,0,0.6);
// v5: مبنى الورشة الكامل (الصالة، الغرف، المصلى، الحمام، الحوش) — world.js
const WORLD=buildWorld(THREE,{parent:shop,mergeGeometries,anis:Math.min(8,renderer.capabilities.getMaxAnisotropy())});
const ITEMS=createItems(THREE,{scene,camera,world:WORLD,mergeGeometries,store});   // المرحلة 3: الأغراض + الشنطة
const hallLights=[[-2,5.2,-4],[-2,5.2,4]].map(p=>{ const l=new THREE.PointLight(0xfff3e2,38,22,1.6); l.position.set(...p); shop.add(l); return l; });
// طاولة القطع (عربية) + سجادة القطع الكبيرة
const CART=V(3.0,0.8,-2.35), MAT=V(1.35,0.005,-3.05);
(function(){ const g=new THREE.Group(); g.position.set(CART.x,0,CART.z); shop.add(g); mesh(rbox(1.5,0.04,0.9,0.015),M.red,[0,0.78,0],[0,0,0],g); mesh(rbox(1.5,0.04,0.9,0.015),M.red,[0,0.3,0],[0,0,0],g);
 [[-0.7,-0.4],[0.7,-0.4],[-0.7,0.4],[0.7,0.4]].forEach(([x,z])=>{ mesh(box(0.04,0.78,0.04),M.dark,[x,0.4,z],[0,0,0],g); mesh(cyl(0.05,0.05,0.04,14),M.rubber,[x,0.04,z],[Math.PI/2,0,0],g); });
 mesh(new THREE.PlaneGeometry(2.6,1.2),STD(0x1e2226,0,0.95),[MAT.x-CART.x,0.004,MAT.z-CART.z],[-Math.PI/2,0,0],g,false).receiveShadow=true;
 (function lbl(){ const c=document.createElement('canvas'); c.width=512;c.height=96; const x=c.getContext('2d'); x.fillStyle='#ffb020'; x.font='900 60px "Tajawal","Segoe UI",Tahoma,sans-serif'; x.textAlign='center'; x.fillText('طاولة القطع',256,70); const t=new THREE.CanvasTexture(c); if(document.fonts) document.fonts.load('900 60px Tajawal').then(()=>{ x.clearRect(0,0,512,96); x.fillStyle='#ffb020'; x.font='900 60px "Tajawal","Segoe UI",Tahoma,sans-serif'; x.textAlign='center'; x.fillText('طاولة القطع',256,70); t.needsUpdate=true; }).catch(()=>{}); mesh(new THREE.PlaneGeometry(0.8,0.15),new THREE.MeshBasicMaterial({map:t,transparent:true}),[0,0.62,0.452],[0,0,0],g,false); })();
})();
// رافعة
const lift=new THREE.Group(); shop.add(lift);
[-1.4,1.4].forEach(z=>{ mesh(box(0.26,2.8,0.26),M.lift,[-0.15,1.4,z],[0,0,0],lift); mesh(box(0.55,0.03,0.55),M.liftDark,[-0.15,0.015,z],[0,0,0],lift); for(let i=0;i<12;i++) mesh(box(0.02,0.04,0.1),M.liftDark,[-0.02,0.3+i*0.2,z],[0,0,0],lift,false); });
mesh(box(0.18,0.1,3.06),M.lift,[-0.15,2.82,0],[0,0,0],lift);
const liftArms=new THREE.Group(); lift.add(liftArms);
[[-0.75,1],[0.75,1],[-0.75,-1],[0.75,-1]].forEach(([x,s])=>{ mesh(box(0.08,0.06,1.05),M.liftDark,[x*0.5-0.15,0,s*0.9],[0,-Math.sign(x)*s*0.55,0],liftArms); mesh(cyl(0.07,0.07,0.05,16),M.rubber,[x-0.15,0.05,s*0.62],[0,0,0],liftArms); });

/* =================== الحالة العامة =================== */
const G={rpm:0,rpmT:850,on:false,cranking:false,throttle:0,airT:30,coolT:90,mix:0,load:0.2,fuelLvl:0.6,speed:0,speedT:0,brake:0,absOn:true,oilLvl:1,fpClog:0,cut:false,fan:false,
 sym:null,lights:{check:false,abs:false,oil:false,bat:false},xray:false,lifted:false,liftY:0,hood:0,hoodT:0,inner:false,strokes:false,slow:1,voice:store.get('ws_voice',false),bat:12.6,
 steer:0,bounce:0,sysAnim:null,heat:false,clamp:0,pro:store.get('ws_pro',false)};
let mode='learn', sel=null, points=store.get('ws_pts',0), learnTab='try', learnView='home', busy=false;
let cfg=CARS.find(c=>c.id===store.get('ws_car','sedan'))||CARS[0];
let car=null, uns=null, E=null, REF={}, PARTS={}, HL={}, FL={}, ECU_P=V(1.06,0.72,-0.55), ACT={};
const pickables=[], partHits=[], pulses=[], smoke=[];

/* =================== دمج قطع السيارة (أداء الجوال) =================== */
// نجمع القطع الثابتة اللي ما يشير لها أي كود (REF/PARTS/HL/FL/ACT/الحساسات) تحت أقرب "مرساة" محمية،
// حسب الخامة. القطع القابلة للفك تندمج داخل نفس القطعة فقط وتبقى قابلة للاختيار (userData.pk).
const MERGE_STATS={before:0,after:0,merged:0,groups:0,ms:0};
const LOCKED_MATS=new Set();
function protectedSet(){ const set=new Set(), seen=new Set(); LOCKED_MATS.clear(); Object.values(M).forEach(m=>m&&m.isMaterial&&LOCKED_MATS.add(m));
 const visit=(v,d)=>{ if(!v||typeof v!=='object'||seen.has(v)) return; seen.add(v);
  if(v.isObject3D){ set.add(v); if(v.material){ [].concat(v.material).forEach(m=>LOCKED_MATS.add(m)); } return; }
  if(v.isMaterial){ LOCKED_MATS.add(v); return; }
  if(v.isVector3||v.isVector2||v.isQuaternion||v.isColor||v.isMaterial||v.isBufferGeometry||v.isTexture||v.isCurve||v.isMatrix4||v.isBox3) return;
  if(d>5) return;
  if(Array.isArray(v)) { for(const x of v) visit(x,d+1); return; }
  for(const k in v){ let x; try{ x=v[k]; }catch(e){ continue; } if(x&&typeof x==='object') visit(x,d+1); } };
 [REF,PARTS,HL,FL,ACT,SENSORS,pickables,scanner,uns,E].forEach(r=>visit(r,0));
 return set; }
function mergeCar(root){ const t0=performance.now(); root.updateMatrixWorld(true);
 const prot=protectedSet(); prot.add(root); const hitSet=new Set(partHits);
 let before=0; root.traverse(o=>{ if(o.isMesh) before++; });
 const buckets=new Map(), mInv=new THREE.Matrix4(), rel=new THREE.Matrix4(), canon=new Map();
 const sig=m=>{ const c=x=>x&&x.getHexString?x.getHexString():''; return [m.type,c(m.color),c(m.emissive),m.emissiveIntensity,m.metalness,m.roughness,m.opacity,m.transparent,m.side,m.depthWrite,m.depthTest,m.toneMapped,m.flatShading,m.map&&m.map.uuid,m.clearcoat,m.clearcoatRoughness,m.transmission,m.wireframe,m.polygonOffset].join('|'); };
 const canonOf=mat=>{ if(LOCKED_MATS.has(mat)) return mat; const k=sig(mat); if(!canon.has(k)) canon.set(k,mat); return canon.get(k); };
 root.traverse(m=>{
  if(!m.isMesh||m.isInstancedMesh||m.isSkinnedMesh||prot.has(m)||m.children.length) return;
  if(Array.isArray(m.material)||!m.material||m.material.vertexColors||m.material===M.edge) return;
  const uk=Object.keys(m.userData); if(uk.some(k=>k!=='pk')) return;
  const g=m.geometry; if(!g||!g.attributes.position||g.morphAttributes&&Object.keys(g.morphAttributes).length) return;
  if(m.isLine||m.isPoints||m.isSprite) return;
  // أقرب مرساة محمية + لازم كل اللي بالطريق ظاهر
  let a=m.parent, ok=m.visible; while(a&&!prot.has(a)){ if(!a.visible) ok=false; a=a.parent; } if(!a||!ok) return;
  const cm=canonOf(m.material); const key=a.uuid+'|'+cm.uuid+'|'+(m.userData.pk||'')+'|'+m.castShadow+m.receiveShadow+'|'+m.renderOrder+'|'+m.frustumCulled;
  if(!buckets.has(key)) buckets.set(key,{a,mat:cm,pk:m.userData.pk,cs:m.castShadow,rs:m.receiveShadow,ro:m.renderOrder,list:[]});
  buckets.get(key).list.push(m); });
 let merged=0, groups=0;
 buckets.forEach(b=>{ if(b.list.length<2) return;
  mInv.copy(b.a.matrixWorld).invert(); const geos=[];
  for(const m of b.list){ let g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();
   for(const k of Object.keys(g.attributes)) if(!['position','normal','uv'].includes(k)) g.deleteAttribute(k);
   if(!g.attributes.normal) g.computeVertexNormals();
   if(!g.attributes.uv) g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
   g.clearGroups(); g.applyMatrix4(rel.multiplyMatrices(mInv,m.matrixWorld)); geos.push(g); }
  const mg=mergeGeometries(geos,false); geos.forEach(g=>g.dispose()); if(!mg) return;
  mg.computeBoundingSphere(); mg.computeBoundingBox();
  const mm=new THREE.Mesh(mg,b.mat); mm.castShadow=b.cs; mm.receiveShadow=b.rs; mm.renderOrder=b.ro; if(b.pk) mm.userData.pk=b.pk; mm.userData.merged=b.list.length;
  b.a.add(mm);
  for(const m of b.list){ m.parent.remove(m); if(hitSet.has(m)){ hitSet.delete(m); } }
  if(b.pk) hitSet.add(mm);
  merged+=b.list.length; groups++; });
 partHits.length=0; hitSet.forEach(m=>partHits.push(m));
 let after=0; root.traverse(o=>{ if(o.isMesh) after++; });
 Object.assign(MERGE_STATS,{before,after,merged,groups,ms:Math.round(performance.now()-t0)}); return MERGE_STATS; }
function buildCar(c){ MECH&&MECH.reset(); buildCar0(c); if(store.get('ws_merge',true)) mergeCar(car); tagCarLayer(); PROXY.sig=''; PROXY.shape=''; PROXY.job=null; if(window.__qReady){ PREWARM.overlay=true; carReady(); } }
// بعد بناء السيارة (وقت الاختيار من القائمة، مو وسط اللعب): نبني نسختها المدمجة مرة وحدة ونسخّن الرسم
function carReady(){ return startWarm(); }
/* ---- نسخة مدمجة كاملة للسيارة وقت المشي والسيارة واقفة (نفس الخامات = نفس الشكل) ---- */
// أي تغيير (فك قطعة، رافعة، كبوت، تشغيل، تمييز، حركة) يرجّع السيارة التفصيلية فوراً.
const CAR_LAYER=1, PROXY_LAYER=2;
const matSig=m=>{ const c=x=>x&&x.getHexString?x.getHexString():''; return [m.type,c(m.color),c(m.emissive),m.emissiveIntensity,m.metalness,m.roughness,m.opacity,m.transparent,m.side,m.depthWrite,m.depthTest,m.toneMapped,m.flatShading,m.map&&m.map.uuid,m.clearcoat,m.clearcoatRoughness,m.transmission,m.wireframe,m.polygonOffset,m.blending].join('|'); };
const PROXY={group:null,sig:'',stableT:0,active:false,builds:0,lastMs:0,meshes:0};
camera.layers.enable(CAR_LAYER); sun.shadow.camera.layers.enable(CAR_LAYER);
function tagCarLayer(){ car.traverse(o=>o.layers.set(CAR_LAYER)); }
function carSig(){ return [cfg.id,car.position.x.toFixed(3),car.position.z.toFixed(3),car.rotation.y.toFixed(3),G.hoodT,G.xray,G.inner,G.gbGhost,M.paint.color.getHex(),M.paint.opacity,Object.values(PARTS).filter(P=>P.out).map(P=>P.key).join(',')].join('|'); }
function carStable(){ return !G.on&&!G.cranking&&Math.abs(G.hood-G.hoodT)<0.003&&G.speed<0.05&&!tweens.some(w=>!w.lift)&&!activeHL.size&&!G.sysAnim&&!G.strokes&&!demoOn&&Math.abs(G.bounce)<1e-4&&Math.abs(G.steer)<0.002&&!(G.bench>0)&&!sel&&!hlS&&!busy; }
// تبسيط النسخة المدمجة حسب الجودة: عالية = كل التفاصيل، متوسطة = دمج رؤوس متقاربة (6 مم)، خفيفة = دمج رؤوس (1.5 سم) + مواد أقل (أوامر رسم أقل)
// التبسيط للرسم وقت المشي بس: التأشير والفك والتركيب كلها على السيارة التفصيلية، فما فيه وظيفة تنحذف
const PROXY_Q={high:{cell:0,lite:false,minR:0},med:{cell:0.006,lite:false,minR:0},low:{cell:0.015,lite:true,minR:0.008}};
function clusterGeo(g,cell){ // تجميع الرؤوس على شبكة: المثلث اللي تصير رؤوسه بنفس الخانة ينشال، والباقي ينسحب لرأس الخانة
 const P=g.attributes.position.array, N=g.attributes.normal.array, U=g.attributes.uv.array, C=g.attributes.color.array, n=P.length/3, rep=new Map(), keyOf=new Int32Array(n), inv=1/cell;
 const rp=[]; for(let i=0;i<n;i++){ const k=((Math.floor(P[i*3]*inv)+16384)*32768+(Math.floor(P[i*3+1]*inv)+16384))*32768+(Math.floor(P[i*3+2]*inv)+16384); let r=rep.get(k); if(r===undefined){ r=rp.length/3; rep.set(k,r); rp.push(P[i*3],P[i*3+1],P[i*3+2]); } keyOf[i]=r; }
 const keep=[]; for(let t=0;t<n;t+=3){ const a=keyOf[t],b=keyOf[t+1],c=keyOf[t+2]; if(a!==b&&b!==c&&a!==c) keep.push(t); }
 if(keep.length*3===n) return g; const m=keep.length*3, p2=new Float32Array(m*3), n2=new Float32Array(m*3), u2=new Float32Array(m*2), c2=new Float32Array(m*3);
 let o=0; for(const t of keep) for(let j=0;j<3;j++,o++){ const i=t+j, r=keyOf[i]; p2[o*3]=rp[r*3]; p2[o*3+1]=rp[r*3+1]; p2[o*3+2]=rp[r*3+2]; n2.set(N.subarray(i*3,i*3+3),o*3); u2.set(U.subarray(i*2,i*2+2),o*2); c2.set(C.subarray(i*3,i*3+3),o*3); }
 const h=new THREE.BufferGeometry(); h.setAttribute('position',new THREE.BufferAttribute(p2,3)); h.setAttribute('normal',new THREE.BufferAttribute(n2,3)); h.setAttribute('uv',new THREE.BufferAttribute(u2,2)); h.setAttribute('color',new THREE.BufferAttribute(c2,3)); g.dispose(); return h; }
// بناء النسخة المدمجة على دفعات صغيرة (حد 4 مللي ثانية بالإطار) عشان ما يتجمد الإطار وقت البناء. السيارة التفصيلية تبقى ظاهرة لين يخلص
function proxyMat(o,lite){ let mat; if(lite){ mat=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,metalness:0.25,roughness:0.6,transparent:o.transparent,opacity:o.opacity,side:o.side,depthWrite:o.depthWrite,toneMapped:o.toneMapped,blending:o.blending,polygonOffset:o.polygonOffset,polygonOffsetFactor:o.polygonOffsetFactor,polygonOffsetUnits:o.polygonOffsetUnits}); if(o.emissive&&o.emissiveIntensity>0){ mat.emissive.copy(o.emissive); mat.emissiveIntensity=o.emissiveIntensity; } }
 else mat=o.clone(); mat.color.set(0xffffff); mat.vertexColors=true; mat.userData.proxyClone=true; return mat; }
// مواد النسخة المدمجة (كل الجودات) على مثلث صغير مخفي: تتجمّع شيدراتها وقت التسخين وتبقى محفوظة، فأول ما تنبني النسخة المدمجة وسط اللعب ما يصير تجميع
function proxyWarmup(){ if(PROXY.warm){ scene.remove(PROXY.warm); PROXY.warm.traverse(o=>{ o.geometry&&o.geometry.dispose(); o.material&&o.material.dispose(); }); }
 const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(9),3)); g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array([0,1,0,0,1,0,0,1,0]),3)); g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(6),2)); g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(9).fill(1),3));
 const grp=new THREE.Group(); grp.name='proxyWarm'; const seen=new Set();
 car.traverse(m=>{ const mt=m.isMesh&&!m.isInstancedMesh&&m.material; if(!mt||Array.isArray(mt)||mt.depthTest===false||mt.vertexColors||!mt.color||seen.has(mt)) return; seen.add(mt);
  for(const lite of [false,true]){ const mm=new THREE.Mesh(g,proxyMat(mt,lite)); mm.frustumCulled=false; mm.layers.set(PROXY_LAYER); grp.add(mm); } });
 scene.add(grp); PROXY.warm=grp; return grp; }
function* proxyJob(){ const t0=performance.now(); const PQ=PROXY_Q[quality]||PROXY_Q.high; let trisIn=0, trisOut=0, skipped=0; const baseY=car.position.y;
 scene.updateMatrixWorld(true); const byKey=new Map(), col=new THREE.Color();
 // اللون ينطبخ داخل الرؤوس (vertex color) عشان القطع اللي نفس نوع السطح تندمج مع بعض مهما اختلف لونها
 const surfKey=m=>{ const c=x=>x&&x.getHexString?x.getHexString():''; return [m.type,(m.metalness??0).toFixed(2),(m.roughness??1).toFixed(2),c(m.emissive),m.emissiveIntensity,m.opacity,m.transparent,m.side,m.depthWrite,m.toneMapped,m.flatShading,m.map?m.map.uuid:'',m.clearcoat??'',m.clearcoatRoughness??'',m.transmission??'',m.blending,m.polygonOffset].join('|'); };
 // خفيفة: المواد تتجمع بس حسب الشفافية والوجه والإضاءة الذاتية، والمعدن/الخشونة تاخذ قيمة متوسطة
 const liteKey=m=>{ const e=m.emissive&&m.emissiveIntensity>0&&m.emissive.getHex()?m.emissive.getHexString()+m.emissiveIntensity:''; return ['lite',m.transparent?'t'+m.opacity.toFixed(2):'o',m.side,m.depthWrite,m.toneMapped,e,m.blending,m.polygonOffset].join('|'); };
 const list=[]; scene.traverse(m=>{ if(!m.isMesh||m.isInstancedMesh||!m.layers.isEnabled(CAR_LAYER)||m.userData.isHL||!isVis(m)) return;
  const mt=m.material; if(!mt||Array.isArray(mt)||mt.depthTest===false||mt.opacity===0||mt.vertexColors||!mt.color) return; list.push(m); });
 yield;
 for(const m of list){ const mt=m.material;
  let g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone(); for(const k of Object.keys(g.attributes)) if(!['position','normal','uv'].includes(k)) g.deleteAttribute(k);
  if(!g.attributes.normal) g.computeVertexNormals(); const n=g.attributes.position.count; if(!g.attributes.uv) g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(n*2),2));
  col.copy(mt.color); const ca=new Float32Array(n*3); for(let i=0;i<n;i++){ ca[i*3]=col.r; ca[i*3+1]=col.g; ca[i*3+2]=col.b; } g.setAttribute('color',new THREE.BufferAttribute(ca,3));
  g.applyMatrix4(m.matrixWorld); trisIn+=n/3;
  let drop=false; if(PQ.minR){ if(!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); if(m.geometry.boundingSphere.radius*m.matrixWorld.getMaxScaleOnAxis()<PQ.minR) drop=true; }
  if(!drop&&PQ.cell){ g=clusterGeo(g,PQ.cell); if(!g.attributes.position.count) drop=true; }
  if(drop){ g.dispose(); skipped++; yield; continue; } trisOut+=g.attributes.position.count/3;
  const k=(PQ.lite?liteKey(mt):surfKey(mt))+'|'+m.renderOrder; if(!byKey.has(k)) byKey.set(k,{mt,ro:m.renderOrder,gs:[],n:0}); const b=byKey.get(k); b.gs.push(g); b.n+=g.attributes.position.count; yield; }
 const grp=new THREE.Group(); grp.name='carProxy'; let nm=0;
 for(const b of byKey.values()){ // دمج يدوي: نسخ المصفوفات بالترتيب (أسرع من mergeGeometries)
  const A={position:3,normal:3,uv:2,color:3}, mg=new THREE.BufferGeometry();
  for(const a in A){ const arr=new Float32Array(b.n*A[a]); let o=0; for(const g of b.gs){ const src=g.attributes[a].array; arr.set(src,o); o+=src.length; } mg.setAttribute(a,new THREE.BufferAttribute(arr,A[a])); }
  b.gs.forEach(g=>g.dispose()); mg.computeBoundingSphere();
  const mat=proxyMat(b.mt,PQ.lite);
  const mm=new THREE.Mesh(mg,mat); mm.renderOrder=b.ro; mm.layers.set(PROXY_LAYER); mm.matrixAutoUpdate=false; grp.add(mm); nm++; yield; }
 grp.layers.set(PROXY_LAYER);
 return {grp,nm,trisIn,trisOut,skipped,t0,baseY}; }
function dropProxy(){ if(!PROXY.group) return; scene.remove(PROXY.group); PROXY.group.traverse(o=>{ o.geometry&&o.geometry.dispose(); if(o.material&&o.material.userData.proxyClone) o.material.dispose(); }); PROXY.group=null; }
function buildProxy(budget=Infinity){ // budget = مللي ثانية بهالإطار. يرجع true لما يخلص
 if(!PROXY.job){ PROXY.job=proxyJob(); PROXY.jobMs=0; PROXY.jobSlices=0; }
 const a=performance.now(); let r; do { r=PROXY.job.next(); } while(!r.done&&performance.now()-a<budget);
 const used=performance.now()-a; PROXY.jobMs+=used; PROXY.jobSlices++; PROXY.maxSlice=Math.max(PROXY.maxSlice||0,used);
 if(!r.done) return false; PROXY.job=null; const v=r.value; dropProxy(); scene.add(v.grp); PROXY.group=v.grp;
 PROXY.baseY=v.baseY; PROXY.meshes=v.nm; PROXY.trisIn=Math.round(v.trisIn); PROXY.tris=Math.round(v.trisOut); PROXY.skipped=v.skipped; PROXY.q=quality; PROXY.builds++; PROXY.lastMs=Math.round(PROXY.jobMs); PROXY.wallMs=Math.round(performance.now()-v.t0); return true; }
function setProxy(on){ if(PROXY.active===on) return; PROXY.active=on; if(on){ camera.layers.disable(CAR_LAYER); camera.layers.enable(PROXY_LAYER); } else { camera.layers.enable(CAR_LAYER); camera.layers.disable(PROXY_LAYER); } }
// لو تغيّرت الجودة بس (شكل السيارة نفسه)، النسخة القديمة تبقى ظاهرة لين تخلص الجديدة: ما نرجع للسيارة التفصيلية الثقيلة
function updProxy(dt){ const want=store.get('ws_proxy',true)&&WALK.on&&mode!=='drive'&&car&&car.visible&&carStable();
 if(!want){ setProxy(false); PROXY.stableT=0; PROXY.job=null; PROXY.jobSig=''; return; }
 const shape=carSig(), s=shape+'|'+quality; if(s!==PROXY.sig||!PROXY.group){ const keep=PROXY.group&&PROXY.shape===shape; setProxy(keep);
  if(tweens.some(w=>w.lift)){ PROXY.job=null; PROXY.stableT=0; if(keep) PROXY.group.position.y=car.position.y-PROXY.baseY; return; }   // ما نبني والسيارة تتحرك
  if(PROXY.job&&PROXY.jobSig!==s) PROXY.job=null;   // تغيّرت السيارة وسط البناء: نبدأ من جديد
  if(!PROXY.job){ PROXY.stableT+=dt; if(PROXY.stableT<=(keep?0:0.35)) return; PROXY.stableT=0; PROXY.jobSig=s; }
  if(buildProxy(8)){ PROXY.sig=s; PROXY.shape=shape; setProxy(true); } if(PROXY.group) PROXY.group.position.y=car.position.y-PROXY.baseY; return; }
 PROXY.group.position.y=car.position.y-PROXY.baseY; setProxy(true); }


/* =================== بناء السيارة =================== */
function reg(key,obj){ (HL[key]=HL[key]||[]).push(obj); return obj; }
function part(key,label,g,o={}){ const P={key,label,g,parent:g.parent,lp:g.position.clone(),lq:g.quaternion.clone(),ls:g.scale.clone(),out:false,need:o.need||[],lift:!!o.lift,att:o.att||[],big:!!o.big,slot:null};
 PARTS[key]=P; reg(key,g); g.traverse(m=>{ if(m.isMesh&&!m.userData.sid){ m.userData.pk=key; partHits.push(m); } }); return P; }
function disposeTree(o){ o.traverse(m=>{ if(m.geometry) m.geometry.dispose(); }); }
const SEGF={
 nose:p=>{ const c=new THREE.CurvePath(); c.add(new THREE.LineCurve(V2(...p[0]),V2(...p[1]))); c.add(new THREE.QuadraticBezierCurve(V2(...p[1]),V2(...p[2]),V2(...p[3]))); return c; },
 tail:p=>{ const c=new THREE.CurvePath(); c.add(new THREE.QuadraticBezierCurve(V2(...p[0]),V2(...p[1]),V2(...p[2]))); c.add(new THREE.LineCurve(V2(...p[2]),V2(...p[3]))); return c; },
 two:p=>p.length===2?new THREE.LineCurve(V2(...p[0]),V2(...p[1])):new THREE.QuadraticBezierCurve(V2(...p[0]),V2(...p[1]),V2(...p[2]))
};
function skinGeo(cv,n,zh,crown,ox=0,oy=0){ const cols=26,pos=[],idx=[];
 for(let i=0;i<=n;i++){ const t=i/n, p=cv.getPoint(t), tg=cv.getTangent(t), nx=tg.y, ny=-tg.x;
  for(let j=0;j<=cols;j++){ const u=j/cols*2-1, c=crown*(1-u*u); pos.push(p.x+nx*c-ox,p.y+ny*c-oy,u*zh); } }
 for(let i=0;i<n;i++) for(let j=0;j<cols;j++){ const a=i*(cols+1)+j,b=a+cols+1; idx.push(a,b,a+1,b,b+1,a+1); }
 const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
let FONT_OK=false; if(document.fonts) document.fonts.load('700 40px Tajawal').then(()=>{ FONT_OK=true; }).catch(()=>{});
function textTex(txt,w=256,h=64,bg='#f4f4f4',fg='#111',font='900 38px "Tajawal","Segoe UI",Tahoma,sans-serif'){ const c=document.createElement('canvas'); c.width=w;c.height=h; const g=c.getContext('2d'); const draw=()=>{ g.clearRect(0,0,w,h); if(bg){ g.fillStyle=bg; g.fillRect(0,0,w,h);} g.fillStyle=fg; g.font=font; g.textAlign='center'; g.textBaseline='middle'; g.fillText(txt,w/2,h/2+2); }; draw(); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; if(document.fonts&&!FONT_OK) document.fonts.load(font).then(()=>{ draw(); t.needsUpdate=true; }).catch(()=>{}); return t; }

/* ---- نقل الحركة: الحذافة والكلتش والقير والسلف ---- */
M.gbox=STD(0xb9bfc7,0.85,0.33,{transparent:true,opacity:1}); M.gear=STD(0xcfd5db,0.95,0.22); M.lining=STD(0x6b5a48,0.1,0.95);
M.sol=new THREE.MeshStandardMaterial({color:0x8a9096,metalness:0.8,roughness:0.35,emissive:0xffc400,emissiveIntensity:0});
function gearMesh(r,w,teeth,mat,parent,p=[0,0,0]){ const g=new THREE.Group(); g.position.set(...p); parent.add(g); mesh(cyl(r,r,w,Math.max(16,teeth)),mat,[0,0,0],[Math.PI/2,0,0],g,false); const tg=box(r*0.16+0.004,0.012,w); for(let i=0;i<teeth;i++){ const a=i/teeth*Math.PI*2; mesh(tg,mat,[Math.cos(a)*(r+0.004),Math.sin(a)*(r+0.004),0],[0,0,a],g,false); } return g; }
const DT={ring:0.12, pin:0.022, flyZ:-0.395, pinOut:-0.398, pinIn:-0.446};
function buildDrivetrain(){
 // الحذافة مع طوق الأسنان (تلف مع الكرنك)
 REF.fly=new THREE.Group(); REF.fly.position.set(1.5,0.33,DT.flyZ); E.add(REF.fly);
 mesh(cyl(0.112,0.112,0.028,40),M.iron,[0,0,0],[Math.PI/2,0,0],REF.fly); mesh(new THREE.TorusGeometry(0.115,0.007,6,48),M.steel,[0,0,0],[0,0,0],REF.fly,false);
 const tth=box(0.012,0.016,0.02); for(let i=0;i<60;i++){ const a=i/60*Math.PI*2; mesh(tth,M.steel,[Math.cos(a)*DT.ring,Math.sin(a)*DT.ring,0],[0,0,a],REF.fly,false); }
 for(let i=0;i<6;i++){ const a=i/6*Math.PI*2; mesh(cyl(0.007,0.007,0.034,8),M.chrome,[Math.cos(a)*0.035,Math.sin(a)*0.035,0],[Math.PI/2,0,0],REF.fly,false); }
 mesh(box(0.02,0.05,0.03),STD(0xffd54f,0.5,0.4),[0.085,0,-0.002],[0,0,0],REF.fly,false); // علامة عشان تشوف اللف
 part('flywheel','الحذافة',REF.fly,{need:['clutchDisc']});
 // ديسك الكلتش
 REF.cDisc=new THREE.Group(); REF.cDisc.position.set(1.5,0.33,-0.418); E.add(REF.cDisc);
 mesh(cyl(0.098,0.098,0.01,36),M.lining,[0,0,0],[Math.PI/2,0,0],REF.cDisc); mesh(cyl(0.06,0.06,0.012,24),M.steel,[0,0,0],[Math.PI/2,0,0],REF.cDisc,false); mesh(cyl(0.022,0.022,0.03,16),M.steel,[0,0,0],[Math.PI/2,0,0],REF.cDisc,false);
 for(let i=0;i<4;i++){ const a=i/4*Math.PI*2+0.4; mesh(cyl(0.008,0.008,0.024,8),M.spring,[Math.cos(a)*0.04,Math.sin(a)*0.04,0],[0,0,a],REF.cDisc,false); }
 part('clutchDisc','ديسك الكلتش',REF.cDisc,{need:['pressurePlate']});
 // صحن الضغط مع الدايفرام
 REF.pp=new THREE.Group(); REF.pp.position.set(1.5,0.33,-0.437); E.add(REF.pp);
 mesh(cyl(0.11,0.11,0.022,36,true),M.steel,[0,0,0],[Math.PI/2,0,0],REF.pp); mesh(new THREE.RingGeometry(0.06,0.11,36),STD(0x9aa1a8,0.9,0.32,{side:THREE.DoubleSide}),[0,0,-0.011],[0,0,0],REF.pp);
 REF.ppRing=mesh(new THREE.TorusGeometry(0.085,0.009,6,36),M.iron,[0,0,0.006],[0,0,0],REF.pp,false);
 REF.fingers=new THREE.Group(); REF.fingers.position.z=-0.013; REF.pp.add(REF.fingers); const fg=box(0.045,0.012,0.003);
 for(let i=0;i<12;i++){ const a=i/12*Math.PI*2; const f=mesh(fg,STD(0x9ea7b0,0.9,0.3),[Math.cos(a)*0.04,Math.sin(a)*0.04,0],[0,0,a],REF.fingers,false); f.userData.a=a; }
 for(let i=0;i<6;i++){ const a=i/6*Math.PI*2+0.26; mesh(cyl(0.006,0.006,0.03,8),M.chrome,[Math.cos(a)*0.1,Math.sin(a)*0.1,0],[Math.PI/2,0,0],REF.pp,false); }
 part('pressurePlate','صحن الضغط (البليت)',REF.pp,{need:['gearbox']});
 // القير: الجرس + الصندوق + التروس + البيرنق والشوكة
 REF.gb=new THREE.Group(); E.add(REF.gb);
 const bell=mesh(cyl(0.148,0.128,0.13,36,true),M.gbox,[1.5,0.33,-0.455],[Math.PI/2,0,0],REF.gb); bell.material=M.gbox; reg('clutch',bell);
 mesh(new THREE.TorusGeometry(0.148,0.008,6,36),M.gbox,[1.5,0.33,-0.391],[0,0,0],REF.gb,false);
 mesh(rbox(0.36,0.29,0.19,0.04),M.gbox,[1.42,0.38,-0.615],[0,0,0],REF.gb);
 mesh(rbox(0.3,0.05,0.16,0.02),M.gbox,[1.42,0.545,-0.615],[0,0,0],REF.gb);
 mesh(cyl(0.012,0.012,0.012,8),M.chrome,[1.32,0.235,-0.615],[0,0,0],REF.gb,false); // بلف زيت القير
 REF.gears=new THREE.Group(); REF.gb.add(REF.gears);
 REF.shaftIn=new THREE.Group(); REF.shaftIn.position.set(1.5,0.33,0); REF.gears.add(REF.shaftIn); REF.shaftCt=new THREE.Group(); REF.shaftCt.position.set(1.36,0.37,0); REF.gears.add(REF.shaftCt);
 mesh(cyl(0.011,0.011,0.31,10),M.steel,[0,0,-0.57],[Math.PI/2,0,0],REF.shaftIn,false); mesh(cyl(0.01,0.01,0.2,10),M.steel,[0,0,-0.61],[Math.PI/2,0,0],REF.shaftCt,false);
 const d=Math.hypot(0.14,0.04); [[0.034,-0.53],[0.046,-0.565],[0.058,-0.6],[0.068,-0.635],[0.078,-0.67]].forEach(([r,z],i)=>{ gearMesh(r,0.018,10+i*3,M.gear,REF.shaftIn,[0,0,z]); gearMesh(d-r-0.008,0.018,24-i*3,M.gear,REF.shaftCt,[0,0,z]); });
 REF.rb=new THREE.Group(); REF.rb.position.set(1.5,0.33,-0.47); REF.gb.add(REF.rb);
 mesh(new THREE.TorusGeometry(0.026,0.011,10,24),STD(0x37474f,0.7,0.35),[0,0,0],[0,0,0],REF.rb); mesh(cyl(0.017,0.017,0.03,16),M.steel,[0,0,-0.012],[Math.PI/2,0,0],REF.rb,false);
 reg('releaseBearing',REF.rb); reg('releaseBearing',rod([1.47,0.39,-0.47],[1.44,0.5,-0.49],0.007,STD(0x455a64,0.6,0.4),REF.gb));
 part('gearbox','القير (الجير بوكس)',REF.gb,{need:['starter','axleFR'],lift:true,att:['vss'],big:true});
 // السلف: الموتور والسلونويد والبنديكس
 REF.st=new THREE.Group(); REF.st.position.set(1.5+0.135,0.33-0.04,0); E.add(REF.st);
 mesh(cyl(0.043,0.043,0.13,22),STD(0x3b4148,0.7,0.4),[0,0,-0.535],[Math.PI/2,0,0],REF.st); mesh(cyl(0.046,0.046,0.012,22),M.alu,[0,0,-0.6],[Math.PI/2,0,0],REF.st,false); mesh(cyl(0.035,0.04,0.03,22),M.alu,[0,0,-0.46],[Math.PI/2,0,0],REF.st,false);
 REF.sol=mesh(cyl(0.022,0.022,0.09,16),M.sol,[0,0.06,-0.5],[Math.PI/2,0,0],REF.st); mesh(cyl(0.008,0.008,0.016,8),M.copper,[0.012,0.084,-0.52],[0,0,0],REF.st,false); mesh(cyl(0.006,0.006,0.014,8),M.brass,[-0.01,0.082,-0.54],[0,0,0],REF.st,false);
 mesh(cyl(0.006,0.006,0.07,8),M.steel,[0,0,-0.43],[Math.PI/2,0,0],REF.st,false);
 REF.bendix=new THREE.Group(); REF.bendix.position.set(0,0,DT.pinIn); REF.st.add(REF.bendix); REF.pinion=gearMesh(DT.pin-0.004,0.02,11,STD(0xe0e4e8,0.95,0.2),REF.bendix); mesh(cyl(0.012,0.012,0.022,12),STD(0xffb300,0.6,0.4),[0,0,-0.019],[Math.PI/2,0,0],REF.bendix,false);
 part('starter','السلف',REF.st,{lift:true});
 G.bendix=0; G.bench=0; G.clutchP=0; G.discSpd=0; G.discA=0;
}
function ghostGB(on){ G.gbGhost=on; M.gbox.opacity=on?0.16:1; M.gbox.depthWrite=!on; M.gbox.needsUpdate=true; if(REF.gears) REF.gears.visible=true; }
/* ---- المقصورة: الدواسات وعصا القير والهاند بريك ---- */
function buildCabin(c){
 REF.pedals={}; [['gas',-0.3,0.05,0.09],['brake',-0.43,0.07,0.065],['clutch',-0.56,0.06,0.065]].forEach(([k,z,w,h])=>{ const g=new THREE.Group(); g.position.set(0.98,0.74,z); car.add(g); rod([0,0,0],[-0.07,-0.24,0],0.007,M.steel,g); mesh(rbox(0.018,h,w,0.006),M.rubber,[-0.075,-0.27,0],[0,0,0.25],g); REF.pedals[k]=g; });
 reg('pedals',REF.pedals.clutch); reg('pedals',REF.pedals.brake); reg('pedals',REF.pedals.gas);
 mesh(rbox(0.7,0.14,0.2,0.03),M.dash,[0.35,0.47,0],[0,0,0],car);
 REF.lever=new THREE.Group(); REF.lever.position.set(0.55,0.55,0); car.add(REF.lever); mesh(cyl(0.008,0.01,0.2,10),M.chrome,[0,0.1,0],[0,0,0],REF.lever); mesh(new THREE.SphereGeometry(0.028,16,12),M.plastic,[0,0.21,0],[0,0,0],REF.lever); mesh(cyl(0.045,0.05,0.03,16),M.rubber,[0,0.01,0],[0,0,0],REF.lever,false);
 reg('lever',REF.lever);
 REF.hb=new THREE.Group(); REF.hb.position.set(0.18,0.55,0); car.add(REF.hb); mesh(rbox(0.22,0.025,0.035,0.01),M.plastic,[-0.1,0.01,0],[0,0,0],REF.hb); mesh(rbox(0.06,0.03,0.04,0.01),STD(0xd32f2f,0.3,0.5),[-0.21,0.012,0],[0,0,0],REF.hb,false);
}

function buildCar0(c){
 if(car){ scene.remove(car); disposeTree(car); }
 cfg=c; store.set('ws_car',c.id); $('#carName').textContent=c.name; $('#carEmoji').textContent=c.emoji;
 car=new THREE.Group(); car.scale.setScalar(c.scale); scene.add(car); uns=new THREE.Group(); car.add(uns);
 REF={paintMeshes:[],edges:[]}; PARTS={}; HL={}; pickables.length=0; partHits.length=0; pulses.length=0; smoke.length=0; slotsUsed.clear();
 M.paint.color.setHex(store.get('ws_paint_'+c.id,c.paint));
 const RX=c.RX, RE=c.rearEnd, P=c.prof, awd=c.drive==='awd', ZH=0.86;
 const hoodY=P.hood[1][1];
 const bayLight=new THREE.PointLight(0xffe7c2,1.1,2.6,2); bayLight.position.set(1.5,1.75,0.2); car.add(bayLight);
 /* ---- الهيكل ---- */
 const add=(geo,mat,parent=car)=>{ const m=mesh(geo,mat,[0,0,0],[0,0,0],parent); if(mat===M.paint){ REF.paintMeshes.push(m); const e=new THREE.LineSegments(new THREE.EdgesGeometry(geo,30),M.edge); e.visible=false; parent.add(e); REF.edges.push(e);} return m; };
 add(skinGeo(SEGF.nose(P.nose),16,ZH,0.03),M.paint);
 add(skinGeo(SEGF.two(P.wind),12,ZH,0.03),M.glass);
 add(skinGeo(SEGF.two(P.roof),14,ZH,0.035),M.paint);
 add(skinGeo(SEGF.two(P.rear),12,ZH,0.03),M.glass);
 add(skinGeo(SEGF.two(P.trunk),6,ZH,0.025),M.paint);
 add(skinGeo(SEGF.tail(P.tail),16,ZH,0.03),M.paint);
 REF.hood=new THREE.Group(); REF.hood.position.set(1.0,hoodY,0); car.add(REF.hood);
 add(skinGeo(SEGF.two(P.hood),10,ZH,0.03,1.0,hoodY),M.paint,REF.hood);
 const hang=Math.atan2(P.hood[0][1]-hoodY,P.hood[0][0]-1.0);
 mesh(box(1.0,0.01,1.5),M.trim,[0.56,-0.045,0],[0,0,hang],REF.hood,false);
 REF.strut=mesh(cyl(0.006,0.006,1,6),M.steel,[0,0,0],[0,0,0],car,false); REF.strut.visible=false;
 const s=new THREE.Shape(); const n=P.nose,t=P.tail;
 s.moveTo(...n[0]); s.lineTo(...n[1]); s.quadraticCurveTo(...n[2],...n[3]); s.lineTo(...P.hood[1]); s.quadraticCurveTo(...P.wind[1],...P.wind[2]); s.quadraticCurveTo(...P.roof[1],...P.roof[2]); s.quadraticCurveTo(...P.rear[1],...P.rear[2]); s.lineTo(...P.trunk[1]); s.quadraticCurveTo(...t[1],...t[2]); s.lineTo(...t[3]);
 s.lineTo(RX-0.44,0.36); s.absarc(RX,0.36,0.44,Math.PI,0,true); s.lineTo(0.91,0.36); s.absarc(1.35,0.36,0.44,Math.PI,0,true); s.lineTo(...n[0]);
 const holes=c.win.map(w=>{ const p=new THREE.Path(); w.forEach(cm=>{ if(cm[0]==='m') p.moveTo(cm[1],cm[2]); else if(cm[0]==='l') p.lineTo(cm[1],cm[2]); else p.quadraticCurveTo(cm[1],cm[2],cm[3],cm[4]); }); p.lineTo(w[0][1],w[0][2]); return p; });
 s.holes.push(...holes);
 const sg=new THREE.ExtrudeGeometry(s,{depth:0.04,bevelEnabled:true,bevelThickness:0.012,bevelSize:0.012,bevelSegments:2,curveSegments:28});
 const belt=c.win[0][0][2];
 [1,-1].forEach(sd=>{ const g=sg.clone(); g.translate(0,0,sd>0?ZH-0.04:-ZH); add(g,M.paint);
  holes.forEach(w=>mesh(new THREE.ShapeGeometry(new THREE.Shape(w.getPoints(20))),M.glass,[0,0,sd*(ZH-0.02)],[0,0,0],car,false));
  const z=sd*(ZH+0.017);
  c.doors.forEach(x=>mesh(box(0.006,belt-0.38,0.004),M.trim,[x,0.38+(belt-0.38)/2+0.02,z],[0,0,0],car,false));
  mesh(box(c.doors[0]-c.doors[2],0.006,0.004),M.trim,[(c.doors[0]+c.doors[2])/2,0.42,z],[0,0,0],car,false);
  [c.doors[0]-0.85,c.doors[1]-0.75].forEach(x=>mesh(rbox(0.12,0.025,0.02,0.008),M.chrome,[x,belt-0.08,z+sd*0.008],[0,0,0],car,false));
  mesh(rbox(0.14,0.08,0.05,0.02),M.paint,[0.95,belt+0.02,sd*(ZH+0.05)],[0,0,0],car);
  mesh(rbox((c.doors[0]-c.doors[2])*0.8,0.07,0.03,0.02),M.trim,[(c.doors[0]+c.doors[2])/2,0.4,sd*(ZH+0.02)],[0,0,0],car,false);
  if(c.flares) [1.35,RX].forEach(x=>mesh(new THREE.TorusGeometry(0.46,0.035,8,24,Math.PI),M.trim,[x,0.36,sd*(ZH+0.015)],[0,0,0],car,false));
  if(c.rails) rod([0.25,P.roof[1][1]+0.04,sd*0.6],[P.rear[0][0]+0.1,P.rear[0][1]+0.04,sd*0.6],0.012,M.chrome,car);
 });
 if(c.spoiler) mesh(rbox(0.12,0.025,1.5,0.01),M.paint,[P.rear[0][0]-0.02,P.rear[0][1]+0.03,0],[0,0,0.2],car);
 mesh(box(1.0-RE-0.12,0.02,1.68),M.dark,[(1.0+RE+0.1)/2,0.37,0],[0,0,0],car,false);
 mesh(box(0.02,hoodY-0.38,1.68),M.dark,[1.0,0.37+(hoodY-0.38)/2,0],[0,0,0],car,false);
 REF.hlMat=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xe8f6ff,emissiveIntensity:0.4,metalness:0.6,roughness:0.08});
 REF.tlMat=new THREE.MeshStandardMaterial({color:0x8a0d0d,emissive:0xff1a1a,emissiveIntensity:0.5});
 const hy=(n[1][1]+n[2][1])/2+0.02, ty=(t[0][1]+t[2][1])/2+0.08;
 [0.58,-0.58].forEach(z=>{ mesh(rbox(0.05,0.08,0.34,0.025),REF.hlMat,[n[1][0]-0.015,hy,z],[0,0,-0.35],car,false); mesh(rbox(0.05,0.09,0.32,0.02),REF.tlMat,[t[1][0]+0.025,ty,z],[0,0,0.3],car,false); mesh(rbox(0.03,0.04,0.12,0.012),STD(0xff9800,0.2,0.3,{emissive:0x552200}),[n[1][0]+0.02,0.47,z],[0,0,0],car,false); });
 mesh(rbox(0.03,0.13,0.8,0.02),M.trim,[n[1][0]+0.02,hy-0.08,0],[0,0,0],car,false);
 for(let i=0;i<5;i++) mesh(box(0.008,0.006,0.76),M.chrome,[n[1][0]+0.04,hy-0.13+i*0.025,0],[0,0,0],car,false);
 mesh(rbox(0.04,0.09,1.2,0.02),M.trim,[n[0][0]+0.075,0.4,0],[0,0,0],car,false);
 mesh(rbox(0.04,0.09,1.2,0.02),M.trim,[t[3][0]-0.04,0.42,0],[0,0,0],car,false);
 mesh(new THREE.PlaneGeometry(0.34,0.085),new THREE.MeshStandardMaterial({map:textTex('ورشة 2026',256,64,'#f4f4f4','#111','700 34px "Segoe UI",Tahoma,sans-serif'),roughness:0.4}),[t[2][0]+0.004,0.62,0],[0,-Math.PI/2,0],car,false);
 REF.heads=[0.58,-0.58].map(z=>{ const l=new THREE.SpotLight(0xeaf4ff,0,10,0.45,0.5,1.2); l.position.set(n[1][0],hy,z); l.target.position.set(6,0,z*1.4); car.add(l); car.add(l.target); return l; });
 // المقصورة
 mesh(box(0.28,0.14,1.55),M.dash,[0.82,0.86,0],[0,0,0.25],car);
 REF.sw=new THREE.Group(); REF.sw.position.set(0.56,0.95,-0.4); REF.sw.rotation.set(0,Math.PI/2,0); REF.sw.rotateX(0.4); car.add(REF.sw);
 REF.swSpin=new THREE.Group(); REF.sw.add(REF.swSpin); mesh(new THREE.TorusGeometry(0.16,0.018,10,32),M.plastic,[0,0,0],[0,0,0],REF.swSpin); mesh(box(0.3,0.03,0.015),M.plastic,[0,0,0],[0,0,0],REF.swSpin); mesh(cyl(0.05,0.05,0.03,18),M.plastic,[0,0,0],[Math.PI/2,0,0],REF.swSpin);
 reg('steeringWheel',REF.sw);
 [0.4,-0.4].forEach(z=>{ mesh(rbox(0.5,0.12,0.5,0.04),M.seat,[0,0.5,z],[0,0,0],car); mesh(rbox(0.12,0.62,0.48,0.04),M.seat,[-0.28,0.82,z],[0,0,0.18],car); mesh(rbox(0.08,0.14,0.26,0.03),M.seat,[-0.36,1.2,z],[0,0,0.18],car); });
 mesh(rbox(0.55,0.12,1.4,0.04),M.seat,[RX+0.3,0.52,0],[0,0,0],car); mesh(rbox(0.12,0.55,1.4,0.04),M.seat,[RX+0.02,0.82,0],[0,0,0.2],car);
 // التوجيه: العمود والباور والرك
 reg('column',rod([0.6,0.9,-0.4],[1.13,0.31,-0.32],0.016,M.steel,car));
 reg('epsMotor',mesh(cyl(0.045,0.045,0.12,18),STD(0x37474f,0.6,0.4),[0.7,0.8,-0.4],[0,0,Math.PI/2+0.7],car));
 REF.rack=new THREE.Group(); uns.add(REF.rack); mesh(cyl(0.026,0.026,0.9,14),M.alu,[1.13,0.3,0],[Math.PI/2,0,0],REF.rack); [0.47,-0.47].forEach(z=>mesh(cyl(0.032,0.022,0.12,12,false),M.rubber,[1.13,0.3,z],[Math.PI/2,0,0],REF.rack)); reg('rack',REF.rack);

 /* ---- العجلات والفرامل والتعليق ---- */
 REF.wheels=[];
 const makeWheel=(x,z,front)=>{ const sd=Math.sign(z), right=z>0;
  const g=new THREE.Group(); g.position.set(x,0.34,z); uns.add(g); const spin=new THREE.Group(); g.add(spin);
  const wp=new THREE.Group(); spin.add(wp);
  const tire=mesh(new THREE.TorusGeometry(0.255,0.088,18,48),M.rubber,[0,0,0],[0,0,0],wp); tire.scale.z=1.15;
  mesh(cyl(0.205,0.205,0.17,36,true),M.rubber,[0,0,0],[Math.PI/2,0,0],wp);
  mesh(cyl(0.18,0.18,0.03,36),M.alu,[0,0,sd*0.06],[Math.PI/2,0,0],wp);
  for(let i=0;i<10;i++){ const a=i/10*Math.PI*2; mesh(box(0.032,0.15,0.02),M.alu,[Math.cos(a)*0.1,Math.sin(a)*0.1,sd*0.075],[0,0,a-Math.PI/2],wp); }
  mesh(cyl(0.045,0.045,0.03,16),M.chrome,[0,0,sd*0.085],[Math.PI/2,0,0],wp);
  for(let i=0;i<5;i++){ const a=i/5*Math.PI*2; mesh(cyl(0.011,0.011,0.02,6),M.chrome,[Math.cos(a)*0.065,Math.sin(a)*0.065,sd*0.092],[Math.PI/2,0,0],wp,false); }
  const W={g,spin,x,z,front,wp};
  if(front){
   const disc=new THREE.Group(); spin.add(disc); mesh(cyl(0.16,0.16,0.022,36),M.steel,[0,0,-sd*0.02],[Math.PI/2,0,0],disc); mesh(cyl(0.06,0.06,0.05,20),M.iron,[0,0,-sd*0.02],[Math.PI/2,0,0],disc);
   for(let i=0;i<40;i++){ const a=i/40*Math.PI*2; mesh(box(0.008,0.012,0.012),M.iron,[Math.cos(a)*0.085,Math.sin(a)*0.085,-sd*0.075],[0,0,a],spin,false); }
   const cal=new THREE.Group(); cal.position.set(-0.05,0.12,-sd*0.02); cal.rotation.z=0.4; g.add(cal); mesh(rbox(0.12,0.07,0.07,0.015),M.caliper,[0,0.02,0],[0,0,0],cal); mesh(cyl(0.008,0.008,0.08,8),M.steel,[0,0.02,0],[Math.PI/2,0,0],cal,false);
   const pads=new THREE.Group(); pads.position.copy(cal.position); pads.rotation.copy(cal.rotation); g.add(pads); [1,-1].forEach(k=>{ mesh(box(0.09,0.045,0.008),M.pad,[0,-0.005,k*0.017],[0,0,0],pads,false); mesh(box(0.095,0.05,0.004),M.steel,[0,-0.005,k*0.024],[0,0,0],pads,false); });
   mesh(box(0.05,0.26,0.05),M.iron,[0,0,-sd*0.1],[0,0,0],g);
   Object.assign(W,{disc,cal,pads});
   if(right){ part('wFR','الكفر الأمامي',wp,{lift:true,big:true}); part('discFR','الهوب (القرص)',disc,{need:['caliperFR']}); part('caliperFR','الكليبر',cal,{need:['wFR']}); part('padsFR','الفحمات',pads,{need:['caliperFR']}); }
  } else {
   const drum=new THREE.Group(); spin.add(drum); mesh(cyl(0.165,0.165,0.085,36,true),M.iron,[0,0,-sd*0.035],[Math.PI/2,0,0],drum); mesh(cyl(0.165,0.165,0.008,36),M.iron,[0,0,sd*0.008],[Math.PI/2,0,0],drum); mesh(new THREE.TorusGeometry(0.165,0.008,6,36),M.iron,[0,0,-sd*0.075],[0,0,0],drum);
   mesh(cyl(0.172,0.172,0.006,36),M.dark,[0,0,-sd*0.085],[Math.PI/2,0,0],g);
   const shoes=new THREE.Group(); g.add(shoes); shoes.position.z=-sd*0.04;
   [0,Math.PI].forEach(a=>{ const sh=mesh(new THREE.TorusGeometry(0.148,0.012,6,24,Math.PI*0.85),M.pad,[0,0,0],[0,0,a+Math.PI*0.075],shoes,false); sh.scale.z=2.2; });
   helix(0.008,0.18,6,0.002,M.spring,shoes,[-0.09,0.08,0]).rotation.z=-Math.PI/2; helix(0.008,0.18,6,0.002,M.spring,shoes,[-0.09,-0.08,0]).rotation.z=-Math.PI/2;
   mesh(box(0.03,0.03,0.04),STD(0x666,0.6,0.4),[0,0.12,0],[0,0,0],shoes,false);
   const hub=new THREE.Group(); spin.add(hub); mesh(cyl(0.05,0.05,0.07,20),M.steel,[0,0,-sd*0.03],[Math.PI/2,0,0],hub); mesh(new THREE.TorusGeometry(0.035,0.008,6,20),STD(0xffd54f,0.6,0.3),[0,0,-sd*0.065],[0,0,0],hub,false);
   Object.assign(W,{drum,shoes,hub});
   if(right){ part('wRR','الكفر الخلفي',wp,{lift:true,big:true}); part('drumRR','الطنبورة',drum,{need:['wRR']}); part('shoesRR','فحمات الخلف',shoes,{need:['drumRR']}); part('hubRR','الصرّة (رمان البلي)',hub,{need:['shoesRR']}); }
  }
  reg('brakesAll',g); REF.wheels.push(W); return W; };
 [[1.35,0.78,1],[1.35,-0.78,1],[RX,0.78,0],[RX,-0.78,0]].forEach(a=>makeWheel(a[0],a[1],!!a[2]));
 // تعليق أمامي
 REF.struts=[];
 [1,-1].forEach(sd=>{ const st=new THREE.Group(); st.position.set(1.37,0.44,sd*0.6); uns.add(st);
  mesh(cyl(0.028,0.028,0.22,16),M.shock,[0,0.11,0],[0,0,0],st); mesh(cyl(0.011,0.011,0.18,10),M.chrome,[0,0.3,0],[0,0,0],st);
  helix(0.058,0.22,5,0.009,M.spring,st,[0,0.14,0]); mesh(cyl(0.07,0.07,0.012,20),M.dark,[0,0.14,0],[0,0,0],st); mesh(cyl(0.065,0.065,0.025,20),M.dark,[0,0.39,0],[0,0,0],st);
  REF.struts.push(st); if(sd>0) part('strutFR','المساعد الأمامي',st,{need:['wFR'],big:true});
  reg('lowerArm',rod([1.35,0.22,sd*0.66],[1.3,0.22,sd*0.3],0.02,M.iron,uns)); reg('lowerArm',rod([1.35,0.22,sd*0.66],[1.5,0.22,sd*0.32],0.016,M.iron,uns));
  const tr=new THREE.Group(); uns.add(tr); rod([1.13,0.3,sd*0.5],[1.2,0.32,sd*0.68],0.011,M.steel,tr); mesh(new THREE.SphereGeometry(0.02,10,8),M.iron,[1.2,0.32,sd*0.68],[0,0,0],tr); mesh(cyl(0.012,0.012,0.05,8),M.iron,[1.17,0.31,sd*0.62],[0,0,Math.PI/2],tr);
  if(sd>0) part('tieFR','رأس الدركسون',tr,{need:['wFR']}); else reg('tieL',tr);
 });
 // تعليق خلفي
 REF.rshocks=[];
 [1,-1].forEach(sd=>{ const sh=new THREE.Group(); sh.position.set(RX-0.12,0.3,sd*0.6); uns.add(sh); mesh(cyl(0.024,0.024,0.18,14),M.shock,[0,0.09,0],[0,0,0],sh); mesh(cyl(0.01,0.01,0.18,10),M.chrome,[0,0.26,0],[0,0,0],sh); REF.rshocks.push(sh); reg('rearShock',sh);
  const sp=new THREE.Group(); sp.position.set(RX+0.08,0.3,sd*0.52); uns.add(sp); helix(0.055,0.24,5,0.01,M.spring,sp,[0,0,0]); REF.rshocks.push(sp); reg('rearSpring',sp); });
 if(awd){ reg('rearAxle',mesh(rbox(0.12,0.06,1.0,0.02),M.iron,[RX+0.18,0.42,0],[0,0,0],uns)); [1,-1].forEach(sd=>reg('rearAxle',rod([RX,0.3,sd*0.15],[RX+0.45,0.33,sd*0.6],0.018,M.iron,uns)));
  REF.diff=new THREE.Group(); REF.diff.position.set(RX,0.34,0); uns.add(REF.diff); mesh(new THREE.SphereGeometry(0.1,20,14),M.alu,[0,0,0],[0,0,0],REF.diff); mesh(cyl(0.06,0.06,0.08,16),M.alu,[0.1,0,0],[0,0,Math.PI/2],REF.diff); reg('rearDiff',REF.diff);
  REF.rAxles=[1,-1].map(sd=>{ const a=new THREE.Group(); a.position.set(RX,0.34,0); uns.add(a); mesh(cyl(0.018,0.018,0.66,10),M.steel,[0,0,sd*0.38],[Math.PI/2,0,0],a); reg('rearDiff',a); return a; });
  REF.prop=new THREE.Group(); const pA=V(1.26,0.3,-0.25), pB=V(RX+0.12,0.33,0); REF.prop.position.copy(pA); car.add(REF.prop);
  REF.prop.quaternion.setFromUnitVectors(V(0,0,1),pB.clone().sub(pA).normalize());
  REF.propSpin=new THREE.Group(); REF.prop.add(REF.propSpin); const L=pA.distanceTo(pB); mesh(cyl(0.03,0.03,L,14),M.steel,[0,0,L/2],[Math.PI/2,0,0],REF.propSpin); [0.03,L-0.03].forEach(zz=>mesh(cyl(0.04,0.04,0.04,12),M.iron,[0,0,zz],[Math.PI/2,0,0],REF.propSpin)); mesh(box(0.012,0.06,0.012),STD(0xff5252,0.3,0.5),[0.03,0,L/2],[0,0,0],REF.propSpin,false);
  reg('propshaft',REF.prop); reg('ptu',mesh(rbox(0.12,0.12,0.14,0.02),M.alu,[1.27,0.3,-0.3],[0,0,0],car));
 } else { reg('rearAxle',mesh(rbox(0.08,0.08,1.25,0.02),M.iron,[RX+0.02,0.3,0],[0,0,0],uns)); [1,-1].forEach(sd=>reg('rearAxle',rod([RX+0.02,0.3,sd*0.6],[RX+0.5,0.33,sd*0.62],0.022,M.iron,uns))); }

 /* ---- المحرك ---- */
 E=new THREE.Group(); car.add(E); REF.E=E;
 const ZC=[-0.27,-0.09,0.09,0.27];
 reg('oilPan',mesh(rbox(0.5,0.1,0.64,0.02),M.dark,[1.5,0.245,0],[0,0,0],E));
 REF.block=reg('block',mesh(rbox(0.5,0.34,0.72,0.03),M.block,[1.5,0.45,0],[0,0,0],E));
 REF.head=reg('head',mesh(rbox(0.47,0.12,0.7,0.02),M.head,[1.5,0.68,0],[0,0,0],E));
 reg('head',mesh(rbox(0.4,0.07,0.64,0.025),M.cover,[1.5,0.775,0],[0,0,0],E));
 for(let i=0;i<6;i++) mesh(box(0.36,0.008,0.012),M.cover,[1.5,0.812,-0.25+i*0.1],[0,0,0],E,false);
 // البواجي والكويلات
 const plugs=new THREE.Group(); E.add(plugs); ZC.forEach(z=>{ mesh(cyl(0.008,0.008,0.05,10),M.ceramic,[1.5,0.82,z],[0,0,0],plugs,false); mesh(cyl(0.012,0.012,0.014,6),M.steel,[1.5,0.795,z],[0,0,0],plugs,false); mesh(cyl(0.005,0.005,0.02,8),M.steel,[1.5,0.775,z],[0,0,0],plugs,false); });
 part('plugs','البواجي',plugs,{need:['coils']});
 const coils=new THREE.Group(); E.add(coils);
 REF.coils=ZC.map(z=>{ mesh(cyl(0.024,0.024,0.07,12),M.plastic,[1.5,0.84,z],[0,0,0],coils); return mesh(rbox(0.05,0.025,0.035,0.008),new THREE.MeshStandardMaterial({color:0x222222,emissive:0x2a6bff,emissiveIntensity:0}),[1.5,0.885,z],[0,0,0],coils); });
 part('coils','الكويلات',coils);
 const ocap=new THREE.Group(); E.add(ocap); mesh(cyl(0.03,0.03,0.025,16),STD(0xffc400,0.2,0.4),[1.62,0.822,-0.22],[0,0,0],ocap); part('oilCap','غطا الزيت',ocap);
 // المكابس من الداخل
 REF.inner=new THREE.Group(); E.add(REF.inner); REF.inner.visible=false; reg('pistons',REF.inner);
 REF.crankShaft=new THREE.Group(); REF.crankShaft.position.set(1.5,0.33,0); REF.inner.add(REF.crankShaft);
 mesh(cyl(0.022,0.022,0.74,12),M.steel,[0,0,0],[Math.PI/2,0,0],REF.crankShaft,false);
 REF.pistons=ZC.map((z,i)=>{ const pg=new THREE.Group(); REF.inner.add(pg); const head=mesh(cyl(0.062,0.062,0.07,24),STD(0xd7dbe0,0.9,0.25),[1.5,0.5,z],[0,0,0],pg,false); const rd=mesh(box(0.02,0.16,0.02),M.steel,[1.5,0.42,z],[0,0,0],pg,false);
  const flash=mesh(new THREE.SphereGeometry(0.03,14,10),glowMat(0xff8a20,2.2),[1.5,0.6,z],[0,0,0],REF.inner,false); flash.visible=false;
  mesh(cyl(0.068,0.068,0.24,24,true),new THREE.MeshStandardMaterial({color:0x99aaaa,metalness:0.8,roughness:0.3,transparent:true,opacity:0.18,side:THREE.DoubleSide,depthWrite:false}),[1.5,0.52,z],[0,0,0],REF.inner,false);
  return {head,rod:rd,flash,z,off:[0,1,3,2][i]*Math.PI}; });
 REF.crank=new THREE.Group(); REF.crank.position.set(1.5,0.33,0.4); E.add(REF.crank); reg('crank',REF.crank); reg('crank',REF.crankShaft);
 mesh(cyl(0.085,0.085,0.045,32),M.iron,[0,0,0],[Math.PI/2,0,0],REF.crank); mesh(new THREE.TorusGeometry(0.07,0.006,6,32),M.steel,[0,0,0.024],[0,0,0],REF.crank);
 for(let i=0;i<34;i++){ const a=i/36*Math.PI*2; mesh(box(0.012,0.02,0.02),M.steel,[Math.cos(a)*0.1,Math.sin(a)*0.1,0],[0,0,a],REF.crank,false); }
 REF.cam=new THREE.Group(); REF.cam.position.set(1.52,0.71,0.38); E.add(REF.cam); reg('cam',REF.cam); mesh(cyl(0.07,0.07,0.03,28),M.steel,[0,0,0],[Math.PI/2,0,0],REF.cam); for(let i=0;i<4;i++) mesh(box(0.02,0.03,0.035),M.iron,[Math.cos(i*1.57)*0.075,Math.sin(i*1.57)*0.075,0],[0,0,i*1.57],REF.cam,false);
 REF.alt=new THREE.Group(); REF.alt.position.set(1.72,0.55,0.385); E.add(REF.alt); reg('alternator',REF.alt); mesh(cyl(0.075,0.075,0.13,24),M.alu,[0,0,-0.07],[Math.PI/2,0,0],REF.alt); mesh(cyl(0.035,0.035,0.03,16),M.steel,[0,0,0],[Math.PI/2,0,0],REF.alt);
 REF.comp=new THREE.Group(); REF.comp.position.set(1.83,0.29,0.25); E.add(REF.comp); reg('compressor',REF.comp); mesh(cyl(0.055,0.055,0.13,20),M.alu,[0,0,-0.07],[Math.PI/2,0,0],REF.comp); mesh(cyl(0.045,0.045,0.025,18),M.steel,[0,0,0.01],[Math.PI/2,0,0],REF.comp);
 reg('belt',mesh(tube([[1.5,0.235,0.415],[1.66,0.24,0.415],[1.85,0.24,0.33],[1.88,0.32,0.33],[1.76,0.5,0.415],[1.72,0.63,0.415],[1.6,0.74,0.415],[1.48,0.79,0.415],[1.43,0.7,0.415],[1.41,0.42,0.415]],0.008,90,6,true),M.rubber,[0,0,0],[0,0,0],E,false));
 // مجمع السحب
 const plen=new THREE.Group(); E.add(plen); mesh(rbox(0.13,0.13,0.62,0.03),M.alu,[1.16,0.67,0],[0,0,0],plen); ZC.forEach(z=>mesh(tube([[1.16,0.71,z],[1.2,0.77,z],[1.27,0.74,z],[1.29,0.67,z]],0.028,20,10),M.alu,[0,0,0],[0,0,0],plen));
 part('plenum','مجمع السحب (الثلاجة)',plen,{need:['throttle'],att:['map'],big:true});
 const gi=new THREE.Group(); E.add(gi); mesh(box(0.006,0.07,0.66),M.gasket,[1.272,0.67,0],[0,0,0],gi,false); part('gasketInt','جوان الثلاجة',gi,{need:['plenum']});
 const thr=new THREE.Group(); E.add(thr); mesh(cyl(0.055,0.055,0.09,24,true),M.alu,[1.16,0.66,-0.36],[Math.PI/2,0,0],thr); mesh(new THREE.TorusGeometry(0.058,0.008,8,24),M.alu,[1.16,0.66,-0.405],[0,0,0],thr);
 REF.throttle=mesh(cyl(0.05,0.05,0.006,24),M.steel,[1.16,0.66,-0.36],[0,0,0],thr,false);
 part('throttle','الثروتل (بوابة الهوا)',thr,{need:['airHose'],att:['tps']});
 const ah=new THREE.Group(); E.add(ah); mesh(tube([[1.16,0.66,-0.41],[1.18,0.72,-0.55],[1.42,0.8,-0.62],[1.82,0.8,-0.62],[1.98,0.72,-0.5]],0.045,48,14),M.hose,[0,0,0],[0,0,0],ah); part('airHose','هوز الهوا',ah,{att:['maf','iat'],big:true});
 reg('airBox',mesh(rbox(0.26,0.12,0.34,0.03),M.plastic,[2.06,0.65,-0.45],[0,0,0],E));
 const af=new THREE.Group(); E.add(af); mesh(box(0.2,0.04,0.28),M.filter,[2.06,0.72,-0.45],[0,0,0],af,false); for(let i=0;i<9;i++) mesh(box(0.004,0.045,0.28),STD(0xe68a00,0,0.8),[1.97+i*0.022,0.725,-0.45],[0,0,0],af,false); part('airFilter','فلتر الهوا',af,{need:['filterLid']});
 const fl=new THREE.Group(); E.add(fl); mesh(rbox(0.27,0.05,0.35,0.02),M.plastic,[2.06,0.755,-0.45],[0,0,0],fl); mesh(tube([[2.18,0.73,-0.45],[2.3,0.74,-0.45]],0.04,6,12),M.plastic,[0,0,0],[0,0,0],fl); part('filterLid','غطا فلتر الهوا',fl);
 // الحقن
 const rail=new THREE.Group(); E.add(rail); mesh(cyl(0.016,0.016,0.72,12),M.steel,[1.28,0.62,0],[Math.PI/2,0,0],rail);
 REF.sprays=ZC.map(z=>{ mesh(cyl(0.012,0.008,0.07,10),STD(0x37474f,0.4,0.4),[1.3,0.585,z],[0,0,-0.5],rail); mesh(new THREE.TorusGeometry(0.01,0.003,6,12),STD(0x2e7d32,0,0.6),[1.31,0.56,z],[Math.PI/2,0,0],rail,false); return mesh(new THREE.ConeGeometry(0.022,0.06,12,1,true),new THREE.MeshBasicMaterial({color:new THREE.Color(0xffc864).multiplyScalar(1.6),transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}),[1.33,0.535,z],[0,0,2.64],rail,false); });
 part('rail','مسطرة الحقن والبخاخات',rail,{att:['fp'],big:true});
 // التبريد
 reg('radiator',mesh(rbox(0.05,0.38,0.76,0.01),STD(0x3c4148,0.8,0.5),[2.2,0.52,0],[0,0,0],E));
 for(let i=0;i<14;i++) mesh(box(0.052,0.004,0.74),M.steel,[2.2,0.35+i*0.025,0],[0,0,0],E,false);
 reg('condenser',mesh(rbox(0.016,0.34,0.72,0.006),STD(0x2b3036,0.8,0.5),[2.245,0.52,0],[0,0,0],E));
 REF.fan=new THREE.Group(); REF.fan.position.set(2.13,0.52,0); E.add(REF.fan); reg('fan',REF.fan);
 reg('fan',mesh(new THREE.TorusGeometry(0.16,0.012,8,32),M.plastic,[2.13,0.52,0],[0,Math.PI/2,0],E));
 for(let i=0;i<7;i++){ const b=mesh(box(0.008,0.13,0.045),M.plastic,[0,0.07,0],[0.5,0,0],null); const p=new THREE.Group(); p.rotation.x=i/7*Math.PI*2; p.add(b); REF.fan.add(p); }
 mesh(cyl(0.03,0.03,0.04,12),M.plastic,[0,0,0],[0,0,Math.PI/2],REF.fan);
 const th=new THREE.Group(); E.add(th); mesh(cyl(0.032,0.032,0.05,16),M.alu,[1.62,0.67,-0.3],[0,0,0],th); mesh(cyl(0.02,0.02,0.03,14),STD(0xb87333,0.8,0.3),[1.62,0.64,-0.3],[0,0,0],th,false); part('thermo','البلف (الثرموستات)',th,{need:['upperHose']});
 const uh=new THREE.Group(); E.add(uh); mesh(tube([[1.62,0.7,-0.3],[1.75,0.76,-0.29],[1.98,0.74,-0.28],[2.17,0.66,-0.28]],0.022,30,10),M.hose,[0,0,0],[0,0,0],uh); part('upperHose','اللي العلوي',uh,{big:true});
 reg('upperHose',mesh(tube([[2.17,0.38,0.28],[1.98,0.3,0.3],[1.78,0.36,0.33],[1.7,0.4,0.33]],0.022,30,10),M.hose,[0,0,0],[0,0,0],E));
 reg('waterPump',mesh(cyl(0.045,0.045,0.05,16),M.alu,[1.68,0.4,0.36],[Math.PI/2,0,0],E));
 reg('reservoir',mesh(rbox(0.12,0.1,0.14,0.02),M.res,[1.95,0.74,0.24],[0,0,0],car,false)); reg('reservoir',mesh(box(0.1,0.06,0.12),new THREE.MeshStandardMaterial({color:0xff4fa3,transparent:true,opacity:0.7}),[1.95,0.72,0.24],[0,0,0],car,false));
 const rc=new THREE.Group(); car.add(rc); mesh(cyl(0.025,0.025,0.02,14),STD(0x111111,0,0.5),[1.95,0.8,0.24],[0,0,0],rc); part('radCap','غطا القربة',rc);
 reg('dipstick',mesh(new THREE.TorusGeometry(0.018,0.006,8,18),STD(0xffd600,0.1,0.4),[1.66,0.86,0.2],[0,0.5,0],E)); reg('dipstick',mesh(cyl(0.004,0.004,0.1,6),M.steel,[1.66,0.8,0.2],[0,0,0],E,false));
 reg('fuseBox',mesh(rbox(0.16,0.07,0.12,0.015),M.plastic,[1.92,0.77,-0.12],[0,0,0],car));
 // الفرامل: بوستر وماستر و ABS وليات
 reg('booster',mesh(cyl(0.095,0.095,0.1,24),M.dark,[1.07,0.79,-0.76],[0,0,Math.PI/2],car));
 reg('master',mesh(cyl(0.025,0.025,0.15,14),M.alu,[1.19,0.8,-0.76],[0,0,Math.PI/2],car)); reg('master',mesh(rbox(0.07,0.06,0.07,0.012),new THREE.MeshPhysicalMaterial({color:0xfff3c4,transparent:true,opacity:0.75,roughness:0.3}),[1.2,0.85,-0.76],[0,0,0],car));
 reg('absModule',mesh(rbox(0.1,0.08,0.1,0.015),M.alu,[1.86,0.6,-0.72],[0,0,0],car)); reg('absModule',mesh(rbox(0.06,0.05,0.1,0.01),M.plastic,[1.86,0.6,-0.65],[0,0,0],car));
 const BL={m:[1.27,0.8,-0.76],a:[1.86,0.62,-0.72]}; REF.brakePath=[BL.m,[1.5,0.75,-0.75],BL.a,[1.9,0.55,-0.2],[1.6,0.55,0.55],[1.33,0.48,0.72]];
 [[BL.m,[1.5,0.75,-0.75],BL.a],[BL.a,[1.9,0.55,-0.2],[1.6,0.55,0.55],[1.33,0.48,0.72]],[BL.a,[1.6,0.5,-0.7],[1.33,0.48,-0.72]],[BL.a,[1.2,0.36,-0.62],[RX+0.3,0.36,-0.62],[RX+0.05,0.46,-0.68]],[BL.a,[1.2,0.36,0.62],[RX+0.3,0.36,0.62],[RX+0.05,0.46,0.68]]].forEach(p=>reg('brakeLines',mesh(tube(p,0.0055,40,5),M.copper,[0,0,0],[0,0,0],car,false)));
 // البطارية والكهرباء
 const bat=new THREE.Group(); bat.position.set(1.95,0.66,0.6); car.add(bat);
 mesh(rbox(0.2,0.16,0.15,0.012),STD(0x1d1f23,0.1,0.6),[0,0,0],[0,0,0],bat); mesh(rbox(0.2,0.02,0.15,0.008),STD(0x2f6b3f,0.1,0.5),[0,0.088,0],[0,0,0],bat);
 mesh(cyl(0.014,0.016,0.025,12),STD(0xd32f2f,0.6,0.3),[0.06,0.1,0.04],[0,0,0],bat); mesh(cyl(0.014,0.016,0.025,12),M.plastic,[-0.06,0.1,0.04],[0,0,0],bat);
 mesh(new THREE.PlaneGeometry(0.12,0.05),new THREE.MeshBasicMaterial({map:textTex('12V',128,64,'#2f6b3f','#fff','900 40px sans-serif')}),[0,0.02,0.0755],[0,0,0],bat,false);
 part('battery','البطارية',bat,{need:['batNeg'],big:false});
 const bn=new THREE.Group(); car.add(bn); mesh(rbox(0.035,0.03,0.035,0.008),M.copper,[1.89,0.775,0.64],[0,0,0],bn); mesh(tube([[1.89,0.79,0.64],[1.86,0.82,0.6],[1.8,0.78,0.5]],0.008,14,6),M.plastic,[0,0,0],[0,0,0],bn,false); part('batNeg','سالب البطارية',bn);
 REF.cablePos=curve([[2.01,0.78,0.64],[1.95,0.82,0.48],[1.9,0.5,0.25],[1.8,0.33,-0.25],[1.66,0.34,-0.5]]);
 reg('battery',mesh(new THREE.TubeGeometry(REF.cablePos,40,0.009,6),M.cable,[0,0,0],[0,0,0],car,false));
 REF.chargePath=curve([[1.72,0.55,0.45],[1.85,0.68,0.55],[2.01,0.78,0.64]]);
 // العادم
 const EXF=[[1.87,0.36,0.05],[1.83,0.2,0.08],[1.6,0.16,0.09],[1.2,0.16,0.1],[0.98,0.165,0.1]];
 const mx=RE+0.45, mS=mx+0.33;
 const EXM=[[0.45,0.165,0.14],[0.2,0.17,0.17],[-0.4,0.19,0.3],[RX+0.38,0.21,0.35],[mS,0.22,0.35]];
 REF.EXH=[[1.74,0.64,0],...EXF,[0.72,0.165,0.12],...EXM,[mx,0.22,0.35],[RE-0.02,0.2,0.35],[RE-0.25,0.2,0.35]];
 const em=new THREE.Group(); E.add(em); ZC.forEach(z=>mesh(tube([[1.74,0.64,z],[1.83,0.58,z*0.7],[1.87,0.45,z*0.25],[1.87,0.36,0.05]],0.022,24,10),M.exhaust,[0,0,0],[0,0,0],em)); mesh(cyl(0.05,0.05,0.02,16),M.exhaust,[1.87,0.355,0.05],[0,0,0],em);
 REF.manif=part('exhMani','مجمع العادم (المنفولد)',em,{need:['heatShield','frontPipe'],big:true}).g;
 const ge=new THREE.Group(); E.add(ge); mesh(box(0.004,0.07,0.66),M.gasket,[1.738,0.64,0],[0,0,0],ge,false); part('gasketExh','جوان المنفولد',ge,{need:['exhMani']});
 const hs=new THREE.Group(); E.add(hs); mesh(rbox(0.02,0.24,0.66,0.006),M.heat,[1.93,0.53,0],[0,0,0.25],hs); part('heatShield','الدرع الحراري',hs,{big:true});
 const fp=new THREE.Group(); car.add(fp); mesh(tube(EXF,0.034,40,12),M.exhaust,[0,0,0],[0,0,0],fp); mesh(cyl(0.05,0.05,0.015,16),M.exhaust,[1.865,0.345,0.05],[0,0,0],fp); part('frontPipe','الماسورة الأمامية',fp,{lift:true,att:['o2'],big:true});
 const ct=new THREE.Group(); car.add(ct); mesh(new THREE.CapsuleGeometry(0.075,0.26,8,16),M.heat,[0.72,0.165,0.12],[0,0,Math.PI/2],ct); mesh(tube([[0.98,0.165,0.1],[0.9,0.165,0.11]],0.034,6,12),M.exhaust,[0,0,0],[0,0,0],ct); mesh(tube([[0.54,0.165,0.13],[0.45,0.165,0.14]],0.034,6,12),M.exhaust,[0,0,0],[0,0,0],ct); part('cat','دبة التلوث',ct,{lift:true,att:['o2b'],big:true});
 const mp=new THREE.Group(); car.add(mp); mesh(tube(EXM,0.034,60,12),M.exhaust,[0,0,0],[0,0,0],mp); mesh(box(0.03,0.05,0.03),M.rubber,[-0.4,0.235,0.3],[0,0,0],mp); part('midPipe','الماسورة الوسطى',mp,{lift:true,need:['muffler'],big:true});
 const mf=new THREE.Group(); car.add(mf); const mu=mesh(new THREE.CapsuleGeometry(0.1,0.42,8,18),M.heat,[mx,0.22,0.35],[0,0,Math.PI/2],mf); mu.scale.z=0.75; mesh(cyl(0.034,0.034,mx-RE-0.28,12),M.exhaust,[(mx+RE)/2-0.13,0.2,0.35],[0,0,Math.PI/2],mf); mesh(cyl(0.03,0.026,0.08,16,true),M.chrome,[RE-0.02,0.2,0.35],[0,0,Math.PI/2],mf); mesh(box(0.03,0.06,0.03),M.rubber,[mx,0.33,0.35],[0,0,0],mf);
 part('muffler','الشكمان',mf,{lift:true,big:true});
 // الزيت
 const of=new THREE.Group(); E.add(of); mesh(cyl(0.045,0.045,0.11,20),STD(0x1565c0,0.4,0.4),[1.2,0.38,-0.25],[0,0,Math.PI/2],of); part('oilFilter','فلتر الزيت',of,{lift:true});
 const dp=new THREE.Group(); E.add(dp); mesh(cyl(0.014,0.014,0.016,6),M.steel,[1.62,0.188,0.1],[0,0,0],dp); part('drainPlug','بلف تصريف الزيت',dp,{lift:true});
 // نقل الحركة
 buildDrivetrain(); buildCabin(c);
 REF.axles=[];
 const axR=new THREE.Group(); axR.position.set(1.35,0.34,0); uns.add(axR); const axRs=new THREE.Group(); axR.add(axRs); mesh(cyl(0.022,0.022,0.92,10),M.steel,[0,0,0.22],[Math.PI/2,0,0],axRs); [[-0.22,0.05],[0.65,0.045]].forEach(([zz,r])=>mesh(cyl(r,r*0.6,0.09,14),M.rubber,[0,0,zz],[Math.PI/2,0,0],axRs));
 REF.axles.push(axRs); part('axleFR','العكس الأيمن',axR,{need:['wFR'],big:true});
 const axL=new THREE.Group(); axL.position.set(1.35,0.34,-0.72); uns.add(axL); mesh(cyl(0.022,0.022,0.14,10),M.steel,[0,0,0],[Math.PI/2,0,0],axL); REF.axles.push(axL); reg('axleFR',axL);
 // الكمبيوتر
 ECU_P=V(1.06,0.72,-0.55);
 reg('ecu',mesh(rbox(0.045,0.16,0.22,0.01),STD(0x1d3b2a,0.5,0.45),[1.03,0.72,-0.55],[0,0,0],car)); mesh(box(0.03,0.05,0.12),M.plastic,[1.06,0.72,-0.55],[0,0,0],car);
 mesh(new THREE.PlaneGeometry(0.1,0.05),new THREE.MeshBasicMaterial({map:textTex('ECU',128,64,null,'#d7e7dc','900 40px sans-serif'),transparent:true}),[1.054,0.77,-0.5],[0,Math.PI/2,0],car,false);
 REF.ecuLed=mesh(new THREE.SphereGeometry(0.01,10,8),glowMat(0x1aff6a,2),[1.056,0.67,-0.48],[0,0,0],car,false);
 // التكييف
 reg('drier',mesh(cyl(0.022,0.022,0.12,14),M.alu,[2.18,0.56,0.47],[0,0,0],car));
 reg('expValve',mesh(rbox(0.04,0.04,0.04,0.008),STD(0xb08d57,0.8,0.3),[1.03,0.84,0.3],[0,0,0],car));
 reg('evaporator',mesh(rbox(0.12,0.15,0.28,0.01),STD(0x9e9e9e,0.8,0.3),[0.82,0.74,0.28],[0,0,0],car));
 reg('heaterCore',mesh(rbox(0.1,0.12,0.2,0.01),STD(0xb87333,0.8,0.3),[0.82,0.72,-0.05],[0,0,0],car));
 REF.blower=new THREE.Group(); REF.blower.position.set(0.78,0.73,0.55); car.add(REF.blower); reg('blower',REF.blower); mesh(cyl(0.07,0.07,0.06,20),M.plastic,[0,0,0],[0,0,0],REF.blower); for(let i=0;i<8;i++) mesh(box(0.004,0.05,0.03),M.steel,[Math.cos(i)*0.04,0.035,Math.sin(i)*0.04],[0,i,0],REF.blower,false);
 REF.acHi=[[1.83,0.3,0.28],[1.98,0.32,0.35],[2.24,0.38,0.33],[2.24,0.62,0.4],[2.18,0.62,0.47],[1.9,0.8,0.55],[1.4,0.86,0.5],[1.03,0.84,0.3]];
 REF.acLo=[[1.03,0.84,0.3],[0.86,0.8,0.28],[0.82,0.74,0.32],[1.03,0.78,0.36],[1.4,0.62,0.45],[1.7,0.4,0.36],[1.83,0.3,0.22]];
 [REF.acHi,REF.acLo].forEach((p,i)=>reg('acLines',mesh(tube(p,0.008,60,6),i?STD(0x455a64,0.7,0.4):STD(0x8d6e63,0.7,0.4),[0,0,0],[0,0,0],car,false)));
 // خزان الوقود
 const tx=RX+0.45, tz=awd?-0.32:-0.2, tw=awd?0.5:0.72;
 const T=new THREE.Group(); T.position.set(tx,0.325,tz); car.add(T); reg('tank',T);
 mesh(rbox(0.72,0.22,tw,0.05),M.tank,[0,0,0],[0,0,0],T,false);
 REF.fuelLiquid=mesh(box(0.66,0.2,tw-0.06),M.fuel,[0,-0.1,0],[0,0,0],T,false); REF.fuelLiquid.geometry.translate(0,0.1,0);
 reg('pump',mesh(cyl(0.05,0.05,0.2,16),M.plastic,[-0.05,0,-tw/2+0.13],[0,0,0],T));
 REF.floatArm=new THREE.Group(); REF.floatArm.position.set(0.05,0,0); T.add(REF.floatArm);
 mesh(cyl(0.004,0.004,tw/3,6),M.copper,[0,0,tw/6],[Math.PI/2,0,0],REF.floatArm,false); mesh(new THREE.SphereGeometry(0.028,14,10),STD(0xe0e0e0,0.1,0.4),[0,0,tw/3],[0,0,0],REF.floatArm,false);
 const FUEL=[[tx-0.05,0.33,tz-tw/2+0.13],[tx+0.3,0.22,-0.6],[0.5,0.2,-0.6],[1.0,0.25,-0.56],[1.12,0.5,-0.4],[1.28,0.62,-0.36]];
 reg('fuelLine',mesh(tube(FUEL,0.009,60,6),M.steel,[0,0,0],[0,0,0],car,false));
 reg('fuelFilter',mesh(cyl(0.03,0.03,0.14,16),M.steel,[0.0,0.205,-0.6],[0,0,Math.PI/2],car));
 /* ---- الحساسات ---- */
 byId('fl').pos=[tx+0.08,0.45,tz];
 SENSORS.forEach(s=>{
  s.lp=V(...s.pos); s.q=new THREE.Quaternion().setFromUnitVectors(V(0,-1,0),V(...s.tip).normalize());
  const g=sensorModel(s); g.position.copy(s.lp); g.quaternion.copy(s.q); car.add(g); s.obj=g;
  s.obj2=null; if(s.id==='o2'){ const g2=sensorModel(s); g2.position.set(0.38,0.215,0.15); car.add(g2); s.obj2=g2; s.lp2=g2.position.clone(); }
  const start=g.userData.conn.position.clone().applyQuaternion(s.q).add(s.lp);
  const up=start.clone().add(V(...s.tip).normalize().multiplyScalar(-0.07));
  const port=ECU_P.clone().add(V(0.02,(s.n-7.5)*0.008,0.05));
  const mid=start.clone().lerp(port,0.5); mid.y=Math.max(start.y,port.y)+0.08;
  if(s.id==='fl') mid.set(0.3,0.42,-0.75); if(s.id==='o2') mid.set(1.05,0.35,-0.25); if(s.id==='abs') mid.set(1.2,0.6,0.45);
  s.wire=new THREE.CatmullRomCurve3([start,up,mid,port]);
  s.wireMesh=mesh(new THREE.TubeGeometry(s.wire,60,0.0045,5),new THREE.MeshStandardMaterial({color:new THREE.Color(s.color).multiplyScalar(0.55),roughness:0.6}),[0,0,0],[0,0,0],car,false);
  const sp=part('s_'+s.id,s.name,g,{lift:!!s.under}); sp.sensor=s; sp.hostKey=Object.keys(ATT).find(k=>ATT[k].includes(s.id))||null;
 });
 ACT={inj:curve([[1.08,0.72,-0.5],[1.15,0.85,-0.4],[1.27,0.7,-0.2],[1.3,0.62,0.0]]),coil:curve([[1.08,0.75,-0.5],[1.2,0.95,-0.4],[1.45,0.92,-0.15],[1.5,0.89,0.0]])};
 mesh(new THREE.TubeGeometry(ACT.inj,40,0.006,5),STD(0x6b5a1e,0.2,0.6),[0,0,0],[0,0,0],car,false);
 mesh(new THREE.TubeGeometry(ACT.coil,40,0.006,5),STD(0x1e3a6b,0.2,0.6),[0,0,0],[0,0,0],car,false);
 /* ---- التدفقات ---- */
 FL={
  air:new Flow([[2.32,0.71,-0.45],[2.06,0.7,-0.45],[1.96,0.73,-0.52],[1.8,0.8,-0.62],[1.42,0.8,-0.62],[1.2,0.73,-0.55],[1.16,0.66,-0.38],[1.16,0.67,-0.2],[1.2,0.76,-0.05],[1.27,0.74,0.0],[1.32,0.66,0.0]],0x9fe6ff,46,0.011,0.35),
  exh:new Flow(REF.EXH,0xaaaaaa,70,0.012,0.25),
  fuel:new Flow([...FUEL,[1.28,0.62,0.3]],0xffb300,40,0.01,0.3),
  cool:new Flow([[1.5,0.45,-0.2],[1.62,0.67,-0.3],[1.75,0.76,-0.29],[2.17,0.66,-0.28],[2.2,0.5,0],[2.17,0.38,0.28],[1.85,0.31,0.31],[1.68,0.4,0.33],[1.5,0.5,0.15]],0x4fc3f7,40,0.012,0.25,true),
  oil:new Flow([[1.5,0.24,0.1],[1.3,0.3,-0.2],[1.2,0.38,-0.25],[1.35,0.5,-0.12],[1.5,0.7,0.05],[1.62,0.55,0.18],[1.55,0.3,0.2]],0xd99a1e,34,0.011,0.3,true),
  brake:new Flow(REF.brakePath,0xffe082,30,0.008,0.4),
  acHi:new Flow(REF.acHi,0xff7043,30,0.009,0.35), acLo:new Flow(REF.acLo,0x4fc3f7,30,0.009,0.35),
  cabin:new Flow([[0.74,0.98,0.3],[0.4,1.02,0.35],[0.0,1.0,0.4],[-0.4,0.95,0.4]],0x9fe6ff,26,0.014,0.45),
  cabin2:new Flow([[0.74,0.98,-0.3],[0.4,1.02,-0.35],[0.0,1.0,-0.4],[-0.4,0.95,-0.4]],0x9fe6ff,26,0.014,0.45),
  heater:new Flow([[1.6,0.6,0.1],[1.3,0.78,0.05],[1.02,0.74,-0.02],[0.84,0.72,-0.05],[1.02,0.7,-0.1],[1.4,0.6,-0.1],[1.6,0.55,0.0]],0xff5722,26,0.009,0.3,true),
  cur:new Flow(REF.cablePos.points.map(p=>[p.x,p.y,p.z]),0xfff176,24,0.009,0.8), chg:new Flow(REF.chargePath.points.map(p=>[p.x,p.y,p.z]),0x69f0ae,16,0.009,0.6)
 };
 for(let i=0;i<36;i++){ const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:SOFT,transparent:true,depthWrite:false,opacity:0})); sp.visible=false; car.add(sp); smoke.push({s:sp,life:0,v:V()}); }
 scanner=new THREE.Group(); scanner.visible=false; car.add(scanner);
 mesh(rbox(0.1,0.16,0.03,0.01),STD(0xff6f00,0.2,0.5),[0,0,0],[0,0,0],scanner); REF.scanScreen=mesh(new THREE.PlaneGeometry(0.07,0.06),new THREE.MeshBasicMaterial({color:0x0b3d0b}),[0,0.03,0.016],[0,0,0],scanner,false);
 mesh(tube([[0,-0.08,0],[0.05,-0.2,0.05],[0.12,-0.3,0.2],[0.2,-0.35,0.4]],0.006,30,6),M.plastic,[0,0,0],[0,0,0],scanner,false);
 scanner.position.set(0.6,belt+0.05,-1.15); scanner.rotation.set(0,Math.PI,0);
 car.traverse(o=>{ if(o.isMesh) o.matrixAutoUpdate=true; });
 setXray(G.xray); setHood(G.hoodT>0.5,true); G.hood=G.hoodT;
}
const ATT={gearbox:['vss'],airHose:['maf','iat'],throttle:['tps'],plenum:['map'],rail:['fp'],frontPipe:['o2'],cat:['o2b']};
let scanner=null;
function sensorModel(s){
 const g=new THREE.Group(), col=new THREE.Color(s.color), P=M.plastic, C=STD(0x30353b,0.1,0.55); let conn, rr=0.02, ry=0.004; const T=s.type;
 if(T==='mag'){ mesh(cyl(0.011,0.011,0.035,14),M.steel,[0,-0.05,0],[0,0,0],g,false); mesh(cyl(0.016,0.016,0.05,18),P,[0,-0.015,0],[0,0,0],g); mesh(rbox(0.06,0.008,0.026,0.003),P,[0.018,-0.004,0],[0,0,0],g); mesh(cyl(0.007,0.007,0.012,6),M.steel,[0.04,0.004,0],[0,0,0],g,false); conn=mesh(rbox(0.03,0.024,0.028,0.005),C,[0,0.024,0],[0,0,0],g); rr=0.017; }
 else if(T==='maf'){ mesh(rbox(0.025,0.04,0.015,0.004),P,[0,-0.04,0],[0,0,0],g,false); mesh(rbox(0.075,0.03,0.042,0.006),P,[0,-0.004,0],[0,0,0],g); conn=mesh(rbox(0.028,0.026,0.03,0.005),C,[0.045,0.012,0],[0,0,0],g); rr=0.026; ry=0.012; }
 else if(T==='map'){ mesh(cyl(0.006,0.006,0.03,10),P,[0,-0.035,0],[0,0,0],g,false); mesh(rbox(0.05,0.028,0.04,0.006),P,[0,-0.008,0],[0,0,0],g); conn=mesh(rbox(0.028,0.024,0.026,0.005),C,[0,0.018,0],[0,0,0],g); rr=0.022; }
 else if(T==='tps'){ mesh(cyl(0.03,0.03,0.016,24),P,[0,-0.012,0],[0,0,0],g); [-1,1].forEach(k=>{ mesh(rbox(0.02,0.006,0.016,0.002),P,[0,-0.016,k*0.036],[0,0,0],g,false); mesh(cyl(0.005,0.005,0.008,6),M.steel,[0,-0.01,k*0.04],[0,0,0],g,false); }); conn=mesh(rbox(0.026,0.022,0.03,0.005),C,[0,0.006,0.03],[0,0,0],g); rr=0.03; ry=-0.003; }
 else if(T==='temp'){ const b=s.id==='iat'?P:M.brass; mesh(cyl(0.008,0.008,0.025,10),b,[0,-0.045,0],[0,0,0],g,false); mesh(cyl(0.017,0.017,0.012,6),b,[0,-0.027,0],[0,0,0],g); mesh(cyl(0.013,0.015,0.03,16),P,[0,-0.006,0],[0,0,0],g); conn=mesh(rbox(0.028,0.022,0.026,0.005),C,[0,0.02,0],[0,0,0],g); rr=0.016; }
 else if(T==='o2'){ mesh(cyl(0.007,0.007,0.03,10),M.steel,[0,-0.045,0],[0,0,0],g,false); mesh(cyl(0.015,0.015,0.012,6),M.steel,[0,-0.025,0],[0,0,0],g); mesh(cyl(0.01,0.01,0.05,12),M.steel,[0,0.008,0],[0,0,0],g); conn=mesh(cyl(0.006,0.006,0.04,8),STD(0x222222,0,0.6),[0,0.05,0],[0,0,0],g); rr=0.012; ry=0.0; }
 else if(T==='knock'){ mesh(cyl(0.022,0.022,0.014,20),P,[0,-0.035,0],[0,0,0],g); mesh(cyl(0.007,0.007,0.04,10),M.steel,[0,-0.03,0],[0,0,0],g,false); mesh(cyl(0.012,0.012,0.007,6),M.steel,[0,-0.01,0],[0,0,0],g,false); conn=mesh(rbox(0.026,0.022,0.026,0.005),C,[0.03,-0.03,0],[0,0,0],g); rr=0.024; ry=-0.035; }
 else if(T==='fp'){ mesh(cyl(0.01,0.01,0.02,12),M.steel,[0,-0.035,0],[0,0,0],g,false); mesh(cyl(0.014,0.014,0.035,16),P,[0,-0.01,0],[0,0,0],g); conn=mesh(rbox(0.026,0.022,0.026,0.005),C,[0,0.018,0],[0,0,0],g); rr=0.015; }
 else { mesh(cyl(0.045,0.045,0.01,24),P,[0,-0.015,0],[0,0,0],g); conn=mesh(rbox(0.032,0.024,0.03,0.005),C,[0,0.005,0],[0,0,0],g); rr=0.047; ry=-0.015; }
 const ring=mesh(new THREE.TorusGeometry(rr,0.0045,8,28),new THREE.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:0.8,roughness:0.3}),[0,ry,0],[Math.PI/2,0,0],g,false);
 const hit=mesh(new THREE.SphereGeometry(0.075,10,8),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false}),[0,0,0],[0,0,0],g,false);
 hit.userData.sid=s.id; hit.userData.noHL=true; pickables.push(hit);
 g.userData={ring,conn,col}; return g; }
function softTex(){ const c=document.createElement('canvas'); c.width=c.height=64; const g=c.getContext('2d'); const gr=g.createRadialGradient(32,32,0,32,32,32); gr.addColorStop(0,'rgba(255,255,255,1)'); gr.addColorStop(0.5,'rgba(255,255,255,0.45)'); gr.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=gr; g.fillRect(0,0,64,64); return new THREE.CanvasTexture(c); }
const SOFT=softTex();
class Flow{
 constructor(pts,color,count,size,speed,closed=false){ this.c=curve(pts,closed); this.n=count; this.speed=speed; this.k=1;
  this.m=new THREE.InstancedMesh(new THREE.SphereGeometry(size,8,6),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.9,depthWrite:false}),count);
  this.m.frustumCulled=false; this.m.visible=false; this.o=[...Array(count)].map((_,i)=>i/count); this.j=[...Array(count)].map(()=>V(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(size*1.6)); this.d=new THREE.Object3D(); this.setColor(color); car.add(this.m); this.on=false; }
 setColor(c){ const col=new THREE.Color(c); if(this.lc&&this.lc.equals(col)) return; this.lc=col; for(let i=0;i<this.n;i++) this.m.setColorAt(i,col.clone().multiplyScalar(1.4)); this.m.instanceColor.needsUpdate=true; }
 update(dt){ this.m.visible=this.on; if(!this.on) return; for(let i=0;i<this.n;i++){ this.o[i]=(this.o[i]+dt*this.speed*this.k)%1; this.d.position.copy(this.c.getPointAt(this.o[i])).add(this.j[i]); this.d.updateMatrix(); this.m.setMatrixAt(i,this.d.matrix);} this.m.instanceMatrix.needsUpdate=true; }
}
const pGeo=new THREE.SphereGeometry(0.013,10,8);
function sendPulse(c,color,speed=1.1,cb){ let p=pulses.find(p=>!p.a); if(!p){ if(pulses.length>90) return; p={m:new THREE.Mesh(pGeo,new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}))}; car.add(p.m); pulses.push(p);} p.m.material.color.set(color).multiplyScalar(2.6); p.c=c; p.t=0; p.s=speed; p.cb=cb; p.a=true; p.m.visible=true; }
function updPulses(dt){ pulses.forEach(p=>{ if(!p.a) return; p.t+=dt*p.s; if(p.t>=1){ p.a=false; p.m.visible=false; p.cb&&p.cb(); return;} p.m.position.copy(p.c.getPointAt(p.t)); p.m.scale.setScalar(1+0.35*Math.sin(p.t*30)); }); }
let ecuFlash=0;
function sensorSignal(s,cb){ if(!s.wireMesh.visible) return; sendPulse(s.wire,s.color,1.0,()=>{ ecuFlash=1; cb&&cb(); }); }
let smokeT=0;
function puff(black){ const p=smoke.find(p=>p.life<=0); if(!p) return; p.life=1; p.max=black?2.2:1.4; p.black=black; p.s.position.set(cfg.rearEnd-0.08,0.2,0.35); p.v.set(rnd(-0.5,-0.25),rnd(0.08,0.2),rnd(-0.06,0.06)); p.s.visible=true; p.s.material.color.set(black?0x1a1a1a:0xd8dde2); }
function updSmoke(dt){ smoke.forEach(p=>{ if(p.life<=0) return; p.life-=dt/p.max; if(p.life<=0){p.s.visible=false;return;} p.s.position.addScaledVector(p.v,dt); const a=1-p.life; p.s.scale.setScalar((p.black?0.12:0.08)+a*(p.black?0.55:0.3)); p.s.material.opacity=(p.black?0.55:0.14)*p.life; }); }
const SP={n:220}; SP.pos=new Float32Array(SP.n*3); SP.col=new Float32Array(SP.n*3); SP.v=[...Array(SP.n)].map(()=>V()); SP.life=new Float32Array(SP.n);
const spGeo=new THREE.BufferGeometry(); spGeo.setAttribute('position',new THREE.BufferAttribute(SP.pos,3)); spGeo.setAttribute('color',new THREE.BufferAttribute(SP.col,3));
const spPts=new THREE.Points(spGeo,new THREE.PointsMaterial({size:0.02,vertexColors:true,transparent:true,depthWrite:false,map:SOFT,blending:THREE.AdditiveBlending})); spPts.frustumCulled=false; scene.add(spPts);
for(let i=0;i<SP.n;i++) SP.pos[i*3+1]=-99;
function burst(p,dir,color,n=24,spread=0.6,speed=0.6,life=0.7,grav=0.6){ const c=new THREE.Color(color); for(let k=0;k<n;k++){ let i=SP.life.findIndex(l=>l<=0); if(i<0) return; SP.life[i]=life*rnd(0.6,1); SP.pos[i*3]=p.x;SP.pos[i*3+1]=p.y;SP.pos[i*3+2]=p.z; SP.v[i].copy(dir).normalize().add(V(rnd(-spread,spread),rnd(-spread,spread),rnd(-spread,spread))).multiplyScalar(speed*rnd(0.5,1)); SP.v[i].g=grav; SP.col[i*3]=c.r;SP.col[i*3+1]=c.g;SP.col[i*3+2]=c.b; } }
function updSP(dt){ for(let i=0;i<SP.n;i++){ if(SP.life[i]<=0) continue; SP.life[i]-=dt; if(SP.life[i]<=0){SP.pos[i*3+1]=-99;continue;} SP.pos[i*3]+=SP.v[i].x*dt; SP.pos[i*3+1]+=SP.v[i].y*dt; SP.pos[i*3+2]+=SP.v[i].z*dt; SP.v[i].y-=(SP.v[i].g??0.6)*dt; } spGeo.attributes.position.needsUpdate=true; spGeo.attributes.color.needsUpdate=true; }
const beacon=new THREE.Mesh(new THREE.RingGeometry(0.06,0.072,40),new THREE.MeshBasicMaterial({color:0xffb300,transparent:true,opacity:0.95,side:THREE.DoubleSide,depthTest:false,toneMapped:false})); beacon.renderOrder=999; beacon.visible=false; scene.add(beacon);
const beam=new THREE.Mesh(cyl(0.003,0.003,0.5,8,true),new THREE.MeshBasicMaterial({color:0xffb300,transparent:true,opacity:0.55,depthWrite:false,toneMapped:false})); beam.visible=false; scene.add(beam);
const can=new THREE.Group(); can.visible=false; scene.add(can); mesh(cyl(0.025,0.025,0.12,16),STD(0x1e88e5,0.6,0.3),[0,0,0],[0,0,0],can); mesh(cyl(0.012,0.012,0.02,10),M.plastic,[0,0.07,0],[0,0,0],can);

/* =================== التمييز (هايلايت) =================== */
const hlMats={};
function hlMat(color,through){ const k=color+(through?'t':''); if(!hlMats[k]) hlMats[k]=new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(through?1.4:1),transparent:true,opacity:through?0.42:0.3,depthTest:!through,depthWrite:false,toneMapped:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2}); return hlMats[k]; }
const activeHL=new Set();
function hlKey(key,color,through){ (HL[key]||[]).forEach(o=>o.traverse(m=>{ if(!m.isMesh||m.userData.noHL||m.userData.isHL||m.material===M.edge) return; let h=m.userData.hlm; if(!h){ h=new THREE.Mesh(m.geometry,hlMat(color,through)); h.userData.isHL=true; h.renderOrder=through?998:5; m.add(h); m.userData.hlm=h; } h.material=hlMat(color,through); h.visible=true; activeHL.add(h); })); }
function hlClear(){ activeHL.forEach(h=>h.visible=false); activeHL.clear(); }
function boxOf(key){ const b=new THREE.Box3(); (HL[key]||[]).forEach(o=>{ if(o.visible!==false||key==='pistons') b.expandByObject(o); }); return b; }

/* =================== طاولة القطع =================== */
const slotsUsed=new Map();
function takeSlot(big,key){ const list=big?[0,1,2,3,4,5,6,7].map(i=>V(MAT.x-0.95+(i%4)*0.63,MAT.y,MAT.z-0.3+Math.floor(i/4)*0.6)):[0,1,2,3,4,5,6,7].map(i=>V(CART.x-0.55+(i%4)*0.36,CART.y+0.02,CART.z-0.2+Math.floor(i/4)*0.4));
 for(let i=0;i<list.length;i++){ const id=(big?'b':'s')+i; if(!slotsUsed.has(id)){ slotsUsed.set(id,key); return {id,p:list[i]}; } }
 return {id:null,p:list[0].clone().add(V(rnd(-0.1,0.1),0.05,rnd(-0.1,0.1)))}; }
function attObjs(key){ return (ATT[key]||[]).map(id=>id==='o2b'?{o:byId('o2').obj2,s:byId('o2'),two:true}:{o:byId(id).obj,s:byId(id)}).filter(x=>x.o); }
function canRemove(P){ if(P.out) return [false,'']; if(P.lift&&!G.lifted) return [false,'لازم ترفع السيارة بالرافعة أول 🛗'];
 const miss=P.need.filter(k=>PARTS[k]&&!PARTS[k].out); if(miss.length) return [false,`لازم تفك «${PARTS[miss[0]].label}» أول`];
 if(P.hostKey&&PARTS[P.hostKey]&&PARTS[P.hostKey].out) return [false,'هذا الحساس طالع مع القطعة على الطاولة'];
 return [true,'']; }
function canInstall(P){ if(!P.out) return [false,'']; const inner=Object.values(PARTS).filter(Q=>Q.need.includes(P.key)&&Q.out); if(inner.length) return [false,`ركّب «${inner[0].label}» أول`]; return [true,'']; }
function removePart(key,cb,instant){ const P=PARTS[key]; if(!P||P.out){ cb&&cb(); return; }
 car.updateMatrixWorld(true);
 const objs=[{o:P.g},...attObjs(key)]; objs.forEach(x=>{ scene.attach(x.o); if(x.s&&!x.two) x.s.wireMesh.visible=false; }); if(P.sensor) P.sensor.wireMesh.visible=false;
 const b=new THREE.Box3().setFromObject(P.g), ctr=b.getCenter(V()), size=b.getSize(V());
 const big=P.big||Math.max(size.x,size.z)>0.34; const sl=takeSlot(big,key); P.slot=sl.id;
 const target=V(sl.p.x,sl.p.y+(ctr.y-b.min.y)+0.003,sl.p.z); const delta=target.clone().sub(ctr);
 const cc=car.localToWorld(V(0.6,0.6,0)); const pull=ctr.clone().sub(cc).setY(0).normalize().multiplyScalar(0.16).add(V(0,0.1,0)); if(ctr.y<car.position.y+0.3*cfg.scale) pull.y=-0.12;
 const st=objs.map(x=>x.o.position.clone()); P.out=true;
 if(instant){ objs.forEach((x,i)=>x.o.position.copy(st[i]).add(delta)); cb&&cb(); return; }
 tween(0.45,k=>objs.forEach((x,i)=>x.o.position.copy(st[i]).addScaledVector(pull,k)),()=>{ const s2=objs.map(x=>x.o.position.clone()), d2=delta.clone().sub(pull);
  tween(0.95,k=>objs.forEach((x,i)=>{ x.o.position.copy(s2[i]).addScaledVector(d2,k); x.o.position.y+=Math.sin(k*Math.PI)*0.35; }),()=>{ AU.clunk(); toast(`✔️ «${P.label}» صار على طاولة القطع`); cb&&cb(); }); }); }
function homeOf(x,P){ if(x.s){ const lp=x.two?x.s.lp2:x.s.lp; return {parent:car,lp,lq:x.s.q}; } return {parent:P.parent,lp:P.lp,lq:P.lq}; }
function installPart(key,cb,instant){ const P=PARTS[key]; if(!P||!P.out){ cb&&cb(); return; }
 car.updateMatrixWorld(true);
 const objs=[{o:P.g},...attObjs(key)]; const homes=objs.map(x=>homeOf(x,P)); const tg=homes.map(h=>h.parent.localToWorld(h.lp.clone()));
 const st=objs.map(x=>x.o.position.clone());
 const fin=()=>{ objs.forEach((x,i)=>{ const h=homes[i]; h.parent.attach(x.o); x.o.position.copy(h.lp); x.o.quaternion.copy(h.lq); if(x.s&&!x.two) x.s.wireMesh.visible=true; }); if(P.sensor) P.sensor.wireMesh.visible=true; slotsUsed.delete(P.slot); P.slot=null; P.out=false; cb&&cb(); };
 if(instant) return fin();
 const cc=car.localToWorld(V(0.6,0.6,0)); const pull=tg[0].clone().sub(cc).setY(0).normalize().multiplyScalar(0.16).add(V(0,0.1,0));
 tween(0.95,k=>objs.forEach((x,i)=>{ x.o.position.lerpVectors(st[i],tg[i].clone().add(pull),k); x.o.position.y+=Math.sin(k*Math.PI)*0.35; }),()=>{
  tween(0.4,k=>objs.forEach((x,i)=>x.o.position.copy(tg[i]).addScaledVector(pull,1-k)),()=>{ AU.clunk(); fin(); }); }); }
function resetParts(){ const outs=Object.values(PARTS).filter(P=>P.out); let guard=0; while(outs.some(P=>P.out)&&guard++<40){ outs.forEach(P=>{ if(P.out&&canInstall(P)[0]) installPart(P.key,null,true); }); } slotsUsed.clear(); }

/* =================== حركات وكاميرا =================== */
const tweens=[]; const ease=k=>k<0.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
function tween(d,fn,done,lift){ tweens.push({t:0,d,fn,done,lift}); }
function updTweens(dt){ for(let i=tweens.length-1;i>=0;i--){ const w=tweens[i]; w.t+=dt; const k=Math.min(1,w.t/w.d); w.fn(ease(k),k); if(k>=1){ tweens.splice(i,1); w.done&&w.done(); } } }
let camTw=null;
function flyTo(tgt,pos,d=1.1,cb){ if(WALK.on) walkOff(); if(camTw) camTw.dead=true; const me={dead:false}; camTw=me; const t0=controls.target.clone(),p0=camera.position.clone(); tween(d,k=>{ if(me.dead) return; controls.target.lerpVectors(t0,tgt,k); camera.position.lerpVectors(p0,pos,k); },()=>{ if(!me.dead) cb&&cb(); }); }
const worldOf=s=>s.obj.getWorldPosition(V());
const portrait=()=>innerWidth<innerHeight;
function focusSensor(s,cb){ const go=()=>{ const w=worldOf(s); const off=V(...s.view).normalize().multiplyScalar((portrait()?0.95:1.05)*cfg.scale); flyTo(w,w.clone().add(off),1.1,cb); };
 if((s.inside||s.xr)&&!G.xray) setXray(true);
 if(!s.under&&!s.inside&&G.hood<0.5&&!G.xray) setHood(true);
 if(s.under&&!G.lifted) setLift(true,go); else go(); }
function focusKey(key,cb){ const b=boxOf(key); if(b.isEmpty()) return cb&&cb(); const c=b.getCenter(V()), sz=b.getSize(V()).length();
 const loc=car.worldToLocal(c.clone()); const under=loc.y<0.3&&!['wFR','wRR'].includes(key);
 const go=()=>{ const b2=boxOf(key), c2=b2.getCenter(V()); if(['flywheel','clutchDisc','pressurePlate','starter','clutch'].includes(key)&&!PARTS[key]?.out){ flyTo(c2,car.localToWorld(V(2.5,0.62,-1.2)),1.1,cb); return; } const loc2=car.worldToLocal(c2.clone()); let dir=V(loc2.x-0.5,0,loc2.z).normalize(); if(!isFinite(dir.x)) dir=V(1,0,0);
  dir.y=under?-0.9:0.75; dir.normalize(); const dist=clamp(sz*1.8,0.75,2.6)*(portrait()?1:1.1); flyTo(c2,c2.clone().add(dir.multiplyScalar(dist)),1.1,cb); };
 if(under&&!G.lifted) setLift(true,go); else go(); }
function camHome(){ const k=cfg.scale; const p=portrait()?V(5.4*k,(2.6+G.liftY*0.6),2.4*k):V(5.0*k,2.3+G.liftY*0.6,2.7*k); flyTo(V(0.45*k,0.65*k+G.liftY,0),p); }
function setLift(on,cb){ if(G.lifted===on){cb&&cb();return;} if(!on&&standsUnder()>0){ teach('🚫 شيل السنادات من تحت السيارة قبل ما تنزّلها!','bad',4000); AU.bad(); return; } if(!on&&(PARTS.wFR?.out||PARTS.wRR?.out)){ teach('🚫 ركّب الكفرات قبل ما تنزّل السيارة!','bad',4000); AU.bad(); return; }
 G.lifted=on; $('#bLift').classList.toggle('on',on); AU.lift(1.6); const y0=G.liftY,y1=on?1.15:0; const t0=controls.target.clone(),p0=camera.position.clone();
 tween(1.6,k=>{ G.liftY=y0+(y1-y0)*k; const dy=G.liftY-y0; controls.target.set(t0.x,t0.y+dy,t0.z); camera.position.set(p0.x,p0.y+dy,p0.z); },cb,true); }   // lift=true: الرافعة تحرك السيارة كلها، فالنسخة المدمجة تتحرك معها بدل ما نرجع للتفصيلية
function setXray(on){ G.xray=on; $('#bXray').classList.toggle('on',on); M.paint.transparent=on; M.paint.opacity=on?0.13:1; M.paint.depthWrite=!on; M.paint.needsUpdate=true; M.glass.opacity=on?0.12:0.45; (REF.edges||[]).forEach(e=>e.visible=on); [M.seat,M.dash].forEach(m=>{ m.transparent=on; m.opacity=on?0.25:1; m.depthWrite=!on; m.needsUpdate=true; }); }
function setHood(open,silent){ if((G.hoodT>0.5)===open&&!silent) return; G.hoodT=open?1:0; $('#bHood').classList.toggle('on',open); if(!silent) AU.hood(open); }
function setInner(on){ G.inner=on; $('#bIn').classList.toggle('on',on); ghostEngine(on); if(REF.inner) REF.inner.visible=on; if(REF.manif) REF.manif.visible=!on; }
function ghostEngine(on){ [M.block,M.head,M.cover].forEach(m=>{ m.opacity=on?0.22:1; m.depthWrite=!on; m.needsUpdate=true; }); }
function toast(t){ const e=$('#toast'); e.textContent=t; e.classList.add('show'); clearTimeout(e._t); e._t=setTimeout(()=>e.classList.remove('show'),2200); }

/* ---- المحرك ---- */
function startEngine(force){ AU.init(); if(G.on||G.cranking) return Promise.resolve(G.on); if(PARTS.batNeg?.out||PARTS.battery?.out){ teach('🔌 البطارية مفصولة! ما يشتغل شي.','bad',3500); AU.bad(); return Promise.resolve(false); }
 const lz=MECH?MECH.looseList():[]; if(lz.length){ teach(`🔩 فيه براغي مو مربوطة: «${lz[0]}»${lz.length>1?` و${lz.length-1} غيرها`:''}. اربطها قبل التشغيل.`,'bad',4500); AU.bad(); return Promise.resolve(false); }
 const miss=Object.values(PARTS).filter(P=>P.out&&['plugs','coils','starter','flywheel','pressurePlate','clutchDisc','gearbox','rail','throttle','plenum','airHose','s_ckp'].includes(P.key)); if(miss.length){ teach(`🚫 «${miss[0].label}» مفكوكة. ركّبها قبل التشغيل.`,'bad',4500); AU.bad(); return Promise.resolve(false); }
 G.cranking=true; $('#bEngine').classList.add('run');
 const sym=G.sym||{}; let d=1.1; if(sym.start==='hard'||G.bat<12) d=2.6; if(sym.start==='no'||G.cut) d=1.8;
 AU.starter(d);
 return new Promise(res=>setTimeout(()=>{ G.cranking=false; if((sym.start==='no'||G.cut)&&!force){ $('#bEngine').classList.remove('run'); res(false); return; } G.on=true; G.rpm=1300; res(true); },d*1000)); }
function stopEngine(){ G.on=false; G.cranking=false; $('#bEngine').classList.remove('run'); }

/* =================== الأستاذ واللوحة =================== */
let tTimer;
function teach(html,type='',ms=6500,say=true){ const t=$('#teacher'); $('#tTx').innerHTML=html; t.className='show '+type; clearTimeout(tTimer); if(ms) tTimer=setTimeout(()=>t.classList.remove('show'),ms); if(say&&G.voice) speak(html.replace(/<[^>]+>/g,'')); }
function speak(text){ try{ if(!('speechSynthesis' in window)) return; speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(text); u.lang='ar-SA'; const v=speechSynthesis.getVoices().find(v=>/^ar/i.test(v.lang)); if(v) u.voice=v; u.rate=1.02; speechSynthesis.speak(u);}catch(e){} }
const body=$('#sheetBody');
/* ---- التخطيط: قائمة جانبية (عرضي/كمبيوتر) أو سفلية (طولي) ---- */
let panelOpen=true, LSIDE=true;
function icons(root){ try{ if(window.lucide) lucide.createIcons({attrs:{'stroke-width':2}}); }catch(e){} }
function setIco(el,name){ if(!el) return; el.innerHTML=`<i data-lucide="${name}"></i>`; icons(); }
function layoutDims(){ const w=innerWidth,h=innerHeight; LSIDE=true; const short=h<500;   // أفقي فقط (قرار المالك)
 const railW=LSIDE?(short?60:68):0, pw=LSIDE?Math.round(Math.min(380,Math.max(280,w*(short?0.36:0.3)))):0, sheet=LSIDE?0:Math.round(h*0.44), tab=LSIDE?0:60;
 return {railW,pw,sheet,tab}; }
function applySheet(){ const D=layoutDims(), cl=document.body.classList; cl.toggle('L-side',true); cl.toggle('closed',!panelOpen);
 const r=document.documentElement.style; r.setProperty('--pw',D.pw+'px'); r.setProperty('--sheetH',D.sheet+'px'); r.setProperty('--railW',D.railW+'px');
 setIco($('#bFold'),LSIDE?'panel-right-close':(panelOpen?'chevron-down':'chevron-up')); resize(); }
function setPanel(open){ panelOpen=open; AU.click(); applySheet(); }
$('#bFold').onclick=e=>{ e.stopPropagation(); setPanel(!panelOpen); };
$('#bOpen').onclick=()=>setPanel(true);
$('#panel .ph').addEventListener('click',e=>{ if(!LSIDE&&!e.target.closest('button')) setPanel(!panelOpen); });
const LEV=p=>{ let L=LEVELS[0],nx=null; for(let i=0;i<LEVELS.length;i++){ if(p>=LEVELS[i][0]){ L=LEVELS[i]; nx=LEVELS[i+1]||null; } } return {name:L[1],from:L[0],next:nx}; };
function addPts(n){ const before=LEV(points).name; points=Math.max(0,points+n); store.set('ws_pts',points); const L=LEV(points); $('#lvName').textContent=L.name; $('#pts').textContent=points+' نقطة'; if(n>0&&L.name!==before){ AU.level(); teach(`🎉 مبروك! طلعت مستوى جديد: <b>${L.name}</b>`,'good',5000); } }

/* =================== محاكاة الحساسات =================== */
const SIM={
 ckp:{t:'سرعة المكينة',min:800,max:6000,def:900,set:v=>{G.rpmT=v;},read:()=>[`${Math.round(G.cut?0:G.rpm)} RPM`,`${Math.round((G.cut?0:G.rpm)/60*58)} نبضة/ث (عجلة 58 سن)`],
  ecu:()=>G.cut?'❌ ما فيه إشارة كرنك! الكمبيوتر وقّف الشرارة والبنزين والمكينة طفت. (هذا نفس العطل: السيارة ما تشتغل أو تطفي وهي ماشية)':'⚡ من النبضات يعرف سرعة المكينة ووين المكابس، ويحدد متى يشعل الشمعة ومتى يبخ البنزين.',sig:t=>G.cut||!G.on?0:((t*G.rpm/120)%1<0.5?1:0),btn:[['cut','✂️ اقطع سلك الحساس'],['strokes','🔥 شوف المكابس والأشواط']]},
 cmp:{t:'سرعة المكينة',min:800,max:6000,def:900,set:v=>{G.rpmT=v;},read:()=>[`${Math.round(G.rpm)} RPM`,`${(G.rpm/120).toFixed(1)} نبضة/ث (نبضة كل لفتين)`],ecu:()=>'🎯 يعرف أي سلندر عليه الدور في شوط الانفجار، ويرسل الشرارة والبنزين للسلندر الصح بالترتيب 1-3-4-2.',sig:t=>!G.on?0:((t*G.rpm/600)%1<0.12?1:0),btn:[['strokes','🔥 شوف المكابس والأشواط']]},
 maf:{t:'دعسة البنزين (كم هواء داخل)',min:0,max:100,def:0,set:v=>{G.throttle=v/100;G.rpmT=850+G.throttle*5000;},read:()=>[`${(2.5+G.throttle*110).toFixed(1)} g/s`,`${(0.7+G.throttle*3.6).toFixed(2)} V`],ecu:()=>G.throttle>0.5?'🌬️ هواء كثير داخل ← الكمبيوتر يزيد البنزين في البخاخات (شوف البخة صارت أكبر).':'🌬️ هواء قليل (المكينة سلانسيه) ← الكمبيوتر يعطي بنزين قليل.',sig:t=>0.15+G.throttle*0.75+Math.sin(t*40)*0.02},
 iat:{t:'حرارة الهواء الداخل',min:-10,max:60,def:30,set:v=>{G.airT=v;},read:()=>[`${Math.round(G.airT)} °C`,`${(4.2-(G.airT+10)/70*3.3).toFixed(2)} V`],ecu:()=>G.airT<15?'❄️ الهواء بارد (ثقيل) ← الكمبيوتر يزيد البنزين.':G.airT>40?'🔥 الهواء حار (خفيف) ← الكمبيوتر يقلل البنزين.':'👌 حرارة عادية ← بنزين عادي.',sig:()=>0.9-(G.airT+10)/70*0.75},
 map:{t:'الحمل على المكينة (الدعسة)',min:0,max:100,def:0,set:v=>{G.throttle=v/100;G.rpmT=850+G.throttle*4500;},read:()=>[`${Math.round(30+G.throttle*68)} kPa`,`${(1+G.throttle*3.4).toFixed(2)} V`],ecu:()=>G.throttle>0.5?'🏋️ الضغط عالي = المكينة محمّلة ← بنزين أكثر.':'🪶 الضغط منخفض (فاكيوم) = المكينة مرتاحة ← بنزين قليل.',sig:t=>0.2+G.throttle*0.7+Math.sin(t*25)*0.03},
 tps:{t:'دعسة البنزين',min:0,max:100,def:0,set:v=>{G.throttle=v/100;G.rpmT=850+G.throttle*5200;},read:()=>[`${Math.round(G.throttle*100)} %`,`${(0.5+G.throttle*4).toFixed(2)} V`],ecu:()=>`🦶 البوابة مفتوحة ${Math.round(G.throttle*90)}° ← الكمبيوتر يزيد البنزين والهواء، والـ RPM يطلع.`,sig:()=>0.1+G.throttle*0.8},
 ect:{t:'حرارة ماء الرديتر',min:20,max:110,def:90,set:v=>{G.coolT=v;},read:()=>[`${Math.round(G.coolT)} °C`,`${(3.6-(G.coolT-20)/90*3.1).toFixed(2)} V`],ecu:()=>G.coolT>=98?'🌀 المكينة حارة ← الكمبيوتر شغّل المروحة!':G.coolT<50?'🥶 المكينة باردة ← الكمبيوتر يزيد البنزين (زي الشوك) والدوران يطلع شوي.':'✅ حرارة طبيعية ← كل شي تمام والمروحة طافية.',sig:()=>0.85-(G.coolT-20)/90*0.7},
 o2:{t:'الخليط (ناقص بنزين ← زايد بنزين)',min:-100,max:100,def:0,set:v=>{G.mix=v/100;},read:()=>[`${o2V(performance.now()/1000).toFixed(2)} V`,G.mix>0.3?'خليط غني (بنزين زايد)':G.mix<-0.3?'خليط فقير (بنزين ناقص)':'خليط ممتاز 14.7 : 1'],ecu:()=>G.mix>0.3?'⬇️ الحساس يقول: بنزين زايد! الكمبيوتر يقلل (شوف الدخان الأسود).':G.mix<-0.3?'⬆️ الحساس يقول: بنزين ناقص! الكمبيوتر يزيد.':'👌 الإشارة تتذبذب بين 0.1 و 0.9 فولت = الخليط ممتاز والكمبيوتر مرتاح.',sig:t=>o2V(t)},
 knock:{t:'الحمل / بنزين رديء',min:0,max:100,def:20,set:v=>{G.load=v/100;G.rpmT=900+G.load*2500;},read:()=>[G.load>0.72?'طقطقة!':'هادي',`تأخير الشرارة: ${G.load>0.72?Math.round((G.load-0.72)*30):0}°`],ecu:()=>G.load>0.72?'🔨 سمع طقطقة! الكمبيوتر أخّر الشرارة عشان يحمي المكينة.':'🔇 ما فيه طقطقة، التوقيت تمام.',sig:()=>0.5+(Math.random()-0.5)*(G.load>0.72&&Math.random()<0.08?0.9:0.06)},
 fp:{t:'انسداد فلتر البنزين',min:0,max:100,def:0,set:v=>{G.fpClog=v/100;},read:()=>{const b=3.5-G.fpClog*2.6;return [`${b.toFixed(1)} bar`,`${(0.5+b).toFixed(2)} V`];},ecu:()=>G.fpClog>0.65?'⚠️ الضغط نزل كثير! الكمبيوتر يقول للطرمبة زيدي، بس الفلتر مسدود ← تقطيع وضعف سحب.':G.fpClog>0.25?'⬆️ الضغط بدأ ينزل ← الكمبيوتر يخلي الطرمبة تزيد.':'✅ الضغط ثابت وممتاز.',sig:t=>0.8-G.fpClog*0.6+Math.sin(t*30)*0.015},
 op:{t:'مستوى الزيت في الكرتير',min:0,max:100,def:100,set:v=>{G.oilLvl=v/100;},read:()=>[`${oilBar().toFixed(1)} bar`,oilBar()<0.6?'لمبة الزيت والعة!':'الضغط سليم'],ecu:()=>oilBar()<0.6?'🛢️ الضغط نزل! ولّعت لمبة الزيت. وقّف المكينة على طول وإلا بتخرب!':'✅ ضغط الزيت طبيعي واللمبة طافية.',sig:()=>oilBar()/5},
 fl:{t:'كم بنزين في الخزان',min:0,max:100,def:60,set:v=>{G.fuelLvl=v/100;},read:()=>[`${Math.round(G.fuelLvl*100)} %`,`المقاومة ≈ ${Math.round(10+G.fuelLvl*170)} Ω`],ecu:()=>G.fuelLvl<0.15?'⛽ البنزين قرب يخلص! المؤشر نزل للأحمر.':'📏 العوامة تطلع وتنزل مع البنزين، فتتغير المقاومة ويتحرك مؤشر البنزين.',sig:()=>0.1+G.fuelLvl*0.8},
 vss:{t:'سرعة السيارة',min:0,max:140,def:0,set:v=>{G.speedT=v;G.rpmT=850+v*22;},read:()=>[`${Math.round(G.speed)} كم/س`,`الجير: ${gearOf(G.speed)}`],ecu:()=>G.speed<2?'🛑 السيارة واقفة.':`🚗 يرسل السرعة للعداد، والكمبيوتر يختار الجير المناسب: ${gearOf(G.speed)}.`,sig:t=>G.speed<1?0:((t*G.speed/12)%1<0.5?1:0)},
 abs:{t:'سرعة السيارة',min:0,max:120,def:60,set:v=>{G.speedT=v;G.rpmT=850+v*22;},read:()=>[`${Math.round(G.speed)} كم/س`,G.brake>0?(G.absOn?'ABS شغال: يفك ويقفل':'الكفر قفل!'):'الكفرات تدور طبيعي'],ecu:()=>G.brake>0?(G.absOn?'🔁 حس إن الكفر بيقفل، فخلى ABS يفك ويقفل الفرامل بسرعة ← السيارة ما تزحلق وتقدر تلف الدركسون.':'⛔ بدون ABS: الكفر قفل والسيارة تزحلق!'):'🛞 يقيس سرعة كل كفر طول الوقت من الحلقة المسننة.',sig:t=>G.speed<1||wheelLocked()?0:((t*G.speed/10)%1<0.5?1:0),btn:[['brake','🛑 فرملة قوية مع ABS'],['brakeNo','⛔ فرملة بدون ABS']]}
};
function o2V(t){ if(G.mix>0.3) return 0.8+Math.sin(t*6)*0.05; if(G.mix<-0.3) return 0.15+Math.sin(t*6)*0.04; return 0.45+0.4*Math.sign(Math.sin(t*5))*Math.min(1,Math.abs(Math.sin(t*5))*3); }
function oilBar(){ if(!G.on) return 0; return Math.max(0,(0.6+G.rpm/1500)*Math.min(1,G.oilLvl*1.6)-(G.oilLvl<0.3?0.6:0)); }
function gearOf(s){ return s<3?'N':s<20?1:s<40?2:s<65?3:s<90?4:5; }
let absT=0; function wheelLocked(){ return G.brake>0&&(!G.absOn||Math.sin(absT*45)>0.2); }

/* =================== وضع الحساسات =================== */
function renderLearn(){
 if(learnView==='research') return researchCard();
 if(learnView==='dict') return dictCard();
 if(!sel){
  body.innerHTML=`<div class="h2"><b>👆 اختار حساس تتعلمه</b><span class="pill">14 حساس</span></div>
  <div class="grid3">${SENSORS.map(s=>`<button class="tile" data-s="${s.id}"><span class="n" style="background:${s.color}">${s.n}</span>${s.name.replace('حساس ','')}<small>${s.abbr}</small></button>`).join('')}</div>
  <div class="btns"><button class="btn wide" data-a="tour">▶️ شوف كيف يشتغل النظام كامل</button>
  <div class="grid2"><button class="btn sec" data-a="strokes">🔥 الأشواط الأربعة</button><button class="btn sec" data-a="research">📘 ملخص البحث</button></div>
  <button class="btn sec wide" data-a="startDemo">🔑 كيف يشتغل المحرك؟ (السلف والحذافة)</button>
  <button class="btn sec wide" data-a="dict">📖 قاموس الورشة (الكلمات الصعبة)</button></div>`; return; }
 const s=sel,sim=SIM[s.id];
 body.innerHTML=`<div class="card" style="--sc:${s.color}"><div class="hd"><span class="d" style="background:${s.color}">${s.n}</span><div><b>${s.name}</b><small>${s.abbr}</small></div><span class="sp"></span>
  <button class="sq" data-a="prev">›</button><button class="sq" data-a="next">‹</button><button class="sq" data-a="say">🔊</button><button class="sq" data-a="close">✕</button></div>
  <div class="short"><i>💬 باختصار</i>${s.short}</div>
  <div class="seg"><button class="${learnTab==='try'?'on':''}" data-t="try">🧪 جرّب بيدك</button><button class="${learnTab==='info'?'on':''}" data-t="info">📋 من البحث</button></div>
  ${learnTab==='info'?`<div class="info"><div><i>📍 وين يقع</i>${s.loc}</div><div><i>🎯 وظيفته</i>${s.func}</div><div><i>⚙️ كيف يشتغل</i>${s.work}</div><div><i>⚠️ أعطاله</i>${s.faults}</div><div><i>🧰 صيانته</i>${s.maint}</div></div>
   <div class="extra">✚ زيادة من المعيار العالمي (مو من البحث): كود عطله <b>${s.code}</b> = ${s.codeTxt}</div>
   <button class="btn wide" style="margin-top:8px;--mc:var(--work)" data-a="sjob">🔧 فكّه وركّبه بنفسك</button>`:
  `<div class="sim"><h4>🎚️ حرّك: ${sim.t}</h4><input type="range" id="simR" min="${sim.min}" max="${sim.max}" value="${sim.def}" step="1">
  <div class="readout"><span class="v" id="rv">—</span><span class="s" id="rs"></span></div>
  <canvas class="scope" id="scope"></canvas><div class="ecu" id="ecuMsg">…</div>
  ${sim.btn?`<div class="btns">${sim.btn.map(b=>`<button class="btn sec wide" data-a="${b[0]}">${b[1]}</button>`).join('')}</div>`:''}
  <div class="note">📟 الشاشة الخضراء = شكل إشارة الحساس زي جهاز الأوسيلوسكوب. الأرقام تقريبية للتوضيح.</div></div>`}</div>`;
 if(learnTab==='try'){ const r=$('#simR'); r.oninput=()=>SIM[sel.id].set(+r.value); SIM[sel.id].set(+r.value); }
}
function selectSensor(s,fly=true){ sel=s; learnView='home'; G.cut=false; G.brake=0; scopeBuf.length=0; resetSimVals(); renderLearn(); AU.click();
 if(fly) focusSensor(s); if(s.id!=='fl'&&!G.on) startEngine(true);
 setInner(['op','ckp','cmp','knock'].includes(s.id)); G.strokes=false; G.slow=1;
 teach(`هذا <b>${s.name}</b>. ${s.short} حرّك الشريط تحت وشوف وش يصير 👇`,'',7500); }
function resetSimVals(){ Object.assign(G,{throttle:0,airT:30,coolT:90,mix:0,load:0.2,fuelLvl:0.6,speedT:0,oilLvl:1,fpClog:0,rpmT:850,absOn:true}); }
let tourOn=false;
async function tour(){ if(tourOn) return; tourOn=true; sel=null; renderLearn(); setHood(true); const S=byId('maf');
 const step=(html,fn,ms)=>new Promise(r=>{ teach(html,'',ms+500); fn&&fn(); setTimeout(r,ms); });
 if(!G.on) await startEngine(true);
 await step('1️⃣ <b>الحساس يقيس</b>: هذا حساس الهواء MAF يقيس كم هواء داخل المكينة 🌬️',()=>focusSensor(S),3800);
 await step('2️⃣ <b>يحول القياس لكهرباء</b> ويرسلها في السلك للكمبيوتر ECU ⚡',()=>{ let n=0; const iv=setInterval(()=>{ sensorSignal(S); if(++n>6) clearInterval(iv); },380); flyTo(car.localToWorld(ECU_P.clone()),car.localToWorld(V(1.75,1.35,-1.0)),1.4); },4200);
 await step('3️⃣ <b>الكمبيوتر يحسب</b> كم بنزين يحتاج ومتى يشعل الشمعة 🧠',()=>{ let n=0; const iv=setInterval(()=>{ ecuFlash=1; AU.tick(); if(++n>8) clearInterval(iv); },220); },3200);
 await step('4️⃣ <b>يأمر البخاخات تبخ</b> والشمعات تشعل في الوقت الصح 💥',()=>{ let n=0; const iv=setInterval(()=>{ sendPulse(ACT.inj,'#ffcc33',1.6); sendPulse(ACT.coil,'#5b9bff',1.6); if(++n>8) clearInterval(iv); },300); flyTo(car.localToWorld(V(1.4,0.7,0)),car.localToWorld(V(2.0,1.45,0.9)),1.4); },4200);
 await step('5️⃣ <b>الـ14 حساس</b> يشتغلون مع بعض طول الوقت. لو واحد خرب، الحسبة كلها تخرب ✅',()=>{ camHome(); let n=0; const iv=setInterval(()=>{ SENSORS.forEach(s=>Math.random()<0.5&&sensorSignal(s)); if(++n>8) clearInterval(iv); },450); },4500);
 tourOn=false; renderLearn(); }
function strokesDemo(){ AU.click(); setInner(true); G.strokes=true; G.slow=0.18; G.throttle=0; G.rpmT=850; G.load=0.2; if(!G.on) startEngine(true); setHood(true); setXray(true); if(G.lifted) setLift(false);
 [M.block,M.head,M.cover].forEach(m=>{m.opacity=0.09;}); $('#cluster').classList.add('mini'); flyTo(car.localToWorld(V(1.5,0.6,0)),car.localToWorld(V(2.6,1.0,0.0)),1.2);
 teach('🔥 هذي <b>الأشواط الأربعة</b> بالتصوير البطيء: <b>شفط</b> (يدخل هواء وبنزين) ← <b>ضغط</b> ← <b>انفجار</b> (الشمعة تشعل) ← <b>عادم</b>. حساس الكرنك يعرف وين المكبس، وحساس الكامات يعرف أي سلندر عليه الدور.','',14000); }
function researchCard(){ body.innerHTML=`<button class="back" data-a="home">→ رجوع</button><div class="card"><b style="font-size:16px">📘 ملخص البحث</b>
 <div class="info"><div><i>🔌 وش هو الحساس؟</i>${RESEARCH.intro}</div><div><i>⛽ نظام وقود البنزين الحديث</i>${RESEARCH.fuel}</div><div><i>❗ ملاحظة مهمة</i>${RESEARCH.warn}</div>
 <div><i>🧯 الأعطال العامة لكل الحساسات</i><ul class="ls">${RESEARCH.faults.map(x=>`<li>${x}</li>`).join('')}</ul></div>
 <div><i>🔍 طريقة الفحص والصيانة (بالترتيب)</i><ul class="ls">${RESEARCH.check.map(x=>`<li>${x}</li>`).join('')}</ul></div>
 <div><i>🌍 حسب الصناعة</i>مكان الحساسات وشكلها يختلف شوي حسب الشركة: ياباني - أمريكي - ألماني - كوري.</div><div><i>🏁 الخاتمة</i>${RESEARCH.end}</div></div></div>`; }
function dictCard(){ body.innerHTML=`<button class="back" data-a="home">→ رجوع</button><div class="h2"><b>📖 قاموس الورشة</b><span class="pill">${DICT.length} كلمة</span></div><div class="dict">${DICT.map(([a,b])=>`<div><b>${a}:</b> ${b}</div>`).join('')}</div>`; }

/* =================== وضع المنظومات =================== */
let curSys=null, curComp=null, sysTab='parts';
const compsOf=sys=>sys.comps.filter(c=>!c.awd||cfg.drive==='awd');
function renderSys(){
 if(!curSys){ body.innerHTML=`<div class="h2"><b>⚙️ منظومات السيارة</b><span class="pill">12 منظومة</span></div>
  <div class="grid3">${SYSTEMS.map(s=>`<button class="syst" data-y="${s.id}" style="--c:${s.c}"><span>${s.ic}</span>${s.name.replace('منظومة ','').replace('المنظومة ','')}<small>${s.sub}</small></button>`).join('')}</div>
  <div class="note" style="font-size:12.5px">👆 اختار منظومة تشوف قطعها تضوي في السيارة، وكيف تشتغل، وأعطالها، وصيانتها.</div>`; return; }
 const s=curSys, cs=compsOf(s);
 const tabs=[['parts','🧩 القطع'],['how','⚙️ الشغل'],['faults','⚠️ الأعطال'],['maint','🧰 الصيانة']];
 let inner='';
 if(sysTab==='parts') inner=cs.map((c,i)=>`<button class="comp ${curComp===c.k?'on':''}" data-c="${c.k}"><span class="n" style="background:${s.c}">${i+1}</span><div><b>${c.n}</b>${curComp===c.k?`<div class="d"><i>🎯 وظيفته:</i> ${c.f}<br><i>⚠️ عطله:</i> ${c.x}<br><i>🧰 صيانته:</i> ${c.m}</div>`:`<div class="d">${c.f}</div>`}</div></button>`).join('');
 if(sysTab==='how') inner=`<ol class="how">${s.how.map(h=>`<li>${h}</li>`).join('')}</ol>`;
 if(sysTab==='faults') inner=`<div class="fl">${s.faults.map(f=>`<div><span>😟 ${f[0]}</span><span>←</span><span>🔎 ${f[1]}</span></div>`).join('')}</div>`;
 if(sysTab==='maint') inner=`<ul class="ls">${s.maint.map(m=>`<li>${m}</li>`).join('')}</ul>`;
 const jobs=s.jobs.map(j=>JOBS.find(x=>x.id===j)).filter(Boolean);
 body.innerHTML=`<button class="back" data-a="sysback">→ كل المنظومات</button><div class="card" style="--sc:${s.c}"><div class="hd"><span class="d" style="background:${s.c};font-size:20px">${s.ic}</span><div><b>${s.name}</b><small style="direction:rtl">${s.sub}</small></div><span class="sp"></span><button class="sq" data-a="sysSay">🔊</button></div>
 <div class="short"><i>💬 باختصار</i>${s.short}</div>
 <button class="btn wide" style="margin-top:8px;--mc:${s.c}" data-a="sysAnim">${G.sysAnim===s.anim?'⏹️ وقّف الحركة':'▶️ شوفها تشتغل'}</button>${s.id==='elec'?'<button class="btn sec wide" data-a="startDemo" style="margin-top:7px">🔑 كيف يشتغل المحرك؟ السلف يعشّق في الحذافة</button>':''}${s.id==='trans'?'<button class="btn sec wide" data-a="clutchDemo" style="margin-top:7px">🦶 شوف الكلتش وهو يفصل ويعشّق</button>':''}${s.id==='ac'?`<div class="switchrow"><span>${G.heat?'🔥 الدفاية':'❄️ المكيف'}</span><button class="sw ${G.heat?'on':''}" data-a="heat"></button></div>`:''}
 <div class="seg seg4">${tabs.map(([k,t])=>`<button class="${sysTab===k?'on':''}" data-st="${k}">${t}</button>`).join('')}</div>${inner}
 ${jobs.length?`<div class="h2" style="margin-top:10px"><b>🔧 شغلات تقدر تسويها</b></div>${jobs.map(j=>`<button class="jobc" data-j="${j.id}" style="--c:${s.c}"><span class="ic">🔧</span><div><b>${j.name}</b><small>⏱️ ${j.time} · ${j.steps.length} خطوة</small></div></button>`).join('')}`:''}</div>`; }
function openSys(id){ curSys=SYS(id); curComp=null; sysTab='parts'; stopSysAnim(); hlClear(); AU.click(); ghostGB(['trans','elec'].includes(id));
 setXray(true); setHood(true); compsOf(curSys).forEach(c=>{ if(c.k==='pistons') setInner(true); hlKey(c.k,curSys.c,false); });
 const b=new THREE.Box3(); compsOf(curSys).forEach(c=>b.union(boxOf(c.k))); const ctr=b.getCenter(V()), sz=b.getSize(V()).length();
 const loc=car.worldToLocal(ctr.clone()); const dir=V(loc.x>0?0.9:0.4,0.75,1).normalize(); flyTo(ctr,ctr.clone().add(dir.multiplyScalar(clamp(sz*1.1,1.4,5))),1.2);
 renderSys(); teach(`${curSys.ic} <b>${curSys.name}</b>: ${curSys.short}`,'',8000); }
function openComp(k){ curComp=curComp===k?null:k; hlClear(); compsOf(curSys).forEach(c=>hlKey(c.k,curSys.c,false)); if(curComp){ hlKey(k,'#ffffff',true); if(k==='pistons') setInner(true); if(k.startsWith('s_')){ const s=byId(k.slice(2)); focusSensor(s); hl(s);} else focusKey(k); const c=curSys.comps.find(c=>c.k===k); teach(`<b>${c.n}</b>: ${c.f}`,'',6000); } AU.click(); renderSys(); }
function startSysAnim(a){ stopSysAnim(); G.sysAnim=a; AU.click();
 const needEngine=['engine','trans','fuel','cool','lube','exh','ign','ac','elec'].includes(a);
 if(a==='elec'){ stopEngine(); G.sysAnim='elec'; renderSys(); startDemo().then(ok=>{ if(ok&&G.sysAnim==='elec'){ FL.chg.on=true; teach('🔋 والحين الدينامو يلفه السير ويشحن البطارية (الأخضر). الفولت صار تقريباً 14.2','',7000); } }); return; }
 if(needEngine&&!G.on) startEngine(true);
 if(a==='engine'||a==='ign') strokesDemo();
 if(a==='lube') setInner(true);
 if(a==='trans'){ G.sysAnim='trans'; clutchDemo().then(ok=>{ if(G.sysAnim!=='trans') return; ghostGB(true); G.leverGear=3; G.speedT=45; teach('🔩 الحين القير على الجير 3: الحركة تمشي من الحذافة للديسك للقير، والعكوس تلف الكفرات (وفي الجيب الكردان والدفرنس الخلفي).','',8000); }); }
 if(a==='brakes'){ G.speedT=50; teach('🛑 كل شوي تفرمل: زيت الفرامل يمشي من الماستر للكليبر، والفحمات تمسك الهوب.','',7000); }
 if(a==='steer') teach('🎯 الدركسون يلف ← الرك يتحرك ← الكفرات الأمامية تلف.','',6000);
 if(a==='susp') teach('🛞 السيارة تمشي على مطبات: اليايات تنضغط والمساعدات تهدّي النطنطة.','',6000);
 if(a==='ac'){ teach(G.heat?'🔥 الدفاية: ماء المكينة الحار (البرتقالي) يمر في الهيتر والبلاور ينفخ هوا دافي.':'❄️ المكيف: الغاز الحار (البرتقالي) يبرد في الكوندنسر، والبارد (الأزرق) يبرد الثلاجة، والبلاور ينفخ عليك.','',8000); }
 renderSys(); }
function stopSysAnim(){ demoOn=false; G.clutchP=0; G.leverGear=0; G.bendixHold=false; G.slow=1; G.sysAnim=null; G.steer=0; G.bounce=0; G.clamp=0; G.speedT=0; ['cur','chg','brake','acHi','acLo','cabin','cabin2','heater'].forEach(k=>FL[k]&&(FL[k].on=false)); if(G.strokes){ G.strokes=false; G.slow=1; } }

/* =================== وضع فك وركّب =================== */
let J=null, freeMode=false;
function sensorJob(s){ const u=!!s.under, pk='s_'+s.id;
 return {id:'sensor_'+s.id,sys:'sensor',name:'فك وتركيب '+s.name,time:'15 دقيقة',steps:[
  {t:'افصل سالب البطارية أول',p:'batNeg',a:'out',tool:'wrench'},
  ...(u?[{t:'ارفع السيارة',a:'lift',tool:'hand'}]:[]),
  {t:'افصل فيش الحساس: اضغط الماسك واسحب الفيش نفسه، مو السلك',p:pk,a:'do',fx:'unplug',tool:'hand'},
  {t:'فك الحساس من مكانه',p:pk,a:'out',tool:'wrench'},
  {t:s.clean?'نظّف الحساس بالسائل المخصص (ممنوع الصنفرة أو البنزين)، أو جهّز حساس جديد':'هذا الحساس ما ينظف حسب البحث، جهّز حساس جديد',p:pk,a:'do',fx:'spray',tool:'spray'},
  {t:'ركّب الحساس وشده بالعزم المحدد (لا تزيد عشان ما ينكسر)',p:pk,a:'in',tool:'torque'},
  {t:'رجّع الفيش لين تسمع تكة',p:pk,a:'do',fx:'plug',tool:'hand'},
  ...(u?[{t:'نزّل السيارة',a:'lower',tool:'hand'}]:[]),
  {t:'رجّع سالب البطارية',p:'batNeg',a:'in',tool:'wrench'},
  {t:'امسح الكود وأعد البرمجة بجهاز الفحص',p:'ecu',a:'do',fx:'scan',tool:'scan'}]}; }
function renderWork(){
 if(J) return renderJob();
 const done=store.get('ws_jobs',{});
 const bySys=SYSTEMS.filter(s=>JOBS.some(j=>j.sys===s.id));
 body.innerHTML=`<div class="h2"><b>🔧 الورشة: فك وركّب</b><span class="pill">${Object.keys(done).length} شغلة خلصتها</span></div>
 <div class="switchrow"><span>🎓 وضع المحترف (تختار العدة بنفسك)</span><button class="sw ${G.pro?'on':''}" data-a="pro"></button></div>
 <div class="switchrow"><span>🖐️ فك حر: المس أي قطعة تفكها أو ترجعها</span><button class="sw ${freeMode?'on':''}" data-a="free"></button></div>
 ${bySys.map(s=>JOBS.filter(j=>j.sys===s.id).map(j=>`<button class="jobc" data-j="${j.id}" style="--c:${s.c}"><span class="ic">${s.ic}</span><div><b>${j.name}</b><small>${s.name} · ⏱️ ${j.time} · ${j.steps.length} خطوة</small></div>${done[j.id]?`<span class="ok">${'⭐'.repeat(done[j.id])}</span>`:''}</button>`).join('')).join('')}
 <div class="h2" style="margin-top:10px"><b>📟 فك وتركيب حساس</b></div>
 <div class="grid3">${SENSORS.map(s=>`<button class="tile" data-sj="${s.id}"><span class="n" style="background:${s.color}">${s.n}</span>${s.name.replace('حساس ','')}</button>`).join('')}</div>
 <div class="h2" style="margin-top:10px"><b>🧩 تحدي</b></div>
 <button class="jobc" data-a="buildGame" style="--c:var(--build)"><span class="ic">🧩</span><div><b>ركّب الـ14 حساس في أماكنها</b><small>الحساسات مفكوكة، ورجّع كل واحد لمكانه</small></div></button>`; }
function startJob(job){ resetParts(); stopEngine(); hlClear(); freeMode=false; J={job,i:0,score:100,t0:performance.now(),tool:null,tries:0}; setXray(false); setHood(true); AU.click(); renderJob(); focusStep(); teach(`🔧 <b>${job.name}</b>. امشِ خطوة خطوة، والقطعة اللي عليها الدور بتضوي. المسها أو اضغط «نفّذ».`,'',7000); }
function curStep(){ return J&&J.job.steps[J.i]; }
function boltHint(st){ if(!st||!st.p||!['wrench','impact','torque','plug'].includes(st.tool)) return ''; const b=boltOf(st.p,cfg.id); return b?`<div class="tip">🔩 ${b.name}: مقاس <b>${b.size} مم</b>${b.n>1?` (${b.n} حبات)`:''}</div>`:''; }
function renderJob(){ const st=curStep(); if(!st) return; const N=J.job.steps.length; const tl=TOOLS[st.tool]||TOOLS.hand; const sys=SYS(J.job.sys);
 body.innerHTML=`<button class="back" data-a="jobExit">→ رجوع للشغلات</button>
 <div class="h2"><b>${J.job.name}</b><span class="pill">${J.i+1}/${N} · ${J.score}/100</span></div>
 <div class="prog"><b style="width:${J.i/N*100}%;background:linear-gradient(90deg,#2fcf7a,#14a35a)"></b></div>
 <div class="step"><div class="no">الخطوة ${J.i+1}</div><div class="tx">${st.t}</div>${st.tip?`<div class="tip">💡 ${st.tip}</div>`:''}${boltHint(st)}
 ${G.pro?`<div class="tip" style="color:#9fe6ff">🎓 اختار العدة الصح من تحت، وبعدها المس القطعة اللي تضوي أو اضغط نفّذ</div>`:`<div class="tl">${tl[0]} العدة: ${tl[1]}</div>`}</div>
 ${G.pro?`<div class="tgrid">${Object.entries(TOOLS).map(([k,v])=>`<button class="tg ${J.tool===k?'on':''}" data-tool="${k}"><span>${v[0]}</span>${v[1]}</button>`).join('')}</div>`:''}
 <div class="btns"><button class="btn wide" style="--mc:var(--work)" data-a="doStep" ${busy?'disabled':''}>✅ نفّذ الخطوة</button>
 <div class="grid2"><button class="btn sec" data-a="showStep">🎥 وريني القطعة</button><button class="btn sec" data-a="tray">🧺 طاولة القطع</button></div></div>
 <div class="note">${sys?sys.ic+' '+sys.name:''} · لا تنسى تقدر تلف وتكبّر السيارة براحتك.</div>`; }
function focusStep(){ const st=curStep(); hlClear(); if(!st) return; ghostGB(['flywheel','clutchDisc','pressurePlate','releaseBearing','starter'].includes(st.p)); if(st.p){ hlKey(st.p,'#2fcf7a',true); if(st.p.startsWith('s_')) hl(byId(st.p.slice(2))); else hl(null);
  const P=PARTS[st.p]; if(P&&P.out){ flyTo(CART.clone().add(V(0,0,0)),V(CART.x+0.9,CART.y+1.0,CART.z+1.3),1.1); return; }
  if(st.p==='pistons') setInner(true); if(st.p.startsWith('s_')) focusSensor(byId(st.p.slice(2))); else focusKey(st.p); } }
function doStep(byTap){ if(!J||busy) return; const st=curStep(); if(!st) return; AU.init();
 if(G.pro&&st.a!=='lift'&&st.a!=='lower'){ if(!J.tool){ teach('🎓 اختار العدة أول من تحت 👇','bad',3500); AU.bad(); return; }
  if(J.tool!==st.tool){ J.tries++; J.score=Math.max(0,J.score-3); AU.bad(); teach(J.tries>=2?`❌ مو هذي. العدة الصح: <b>${TOOLS[st.tool][0]} ${TOOLS[st.tool][1]}</b>`:'❌ هذي مو العدة المناسبة، فكّر شوي 🤔','bad',4500); renderJob(); return; } }
 busy=true; J.tries=0; const next=()=>{ busy=false; J.i++; J.tool=null; if(J.i>=J.job.steps.length) return finishJob(); renderJob(); focusStep(); };
 execStep(st,next); renderJob(); }
function execStep(st,done){ const P=st.p&&PARTS[st.p]; const wp=st.p?boxOf(st.p).getCenter(V()):V();
 const toolSnd=t=>({impact:()=>AU.impact(),wrench:()=>AU.ratchet(8),torque:()=>AU.torque(),plug:()=>AU.ratchet(10),filter:()=>AU.ratchet(5),plier:()=>AU.plug(),screw:()=>AU.ratchet(5),clamp:()=>AU.hydraulic(),hand:()=>AU.click()}[t]||(()=>AU.click()))();
 if(st.a==='lift'){ if(G.lifted) return done(); return setLift(true,()=>{ toast('🛗 السيارة مرفوعة، والقفل الأمني مقفل'); done(); }); }
 if(st.a==='lower'){ if(!G.lifted) return done(); if(PARTS.wFR?.out||PARTS.wRR?.out){ teach('🚫 ركّب الكفرات قبل ما تنزّل السيارة!','bad',4000); busy=false; return; } return setLift(false,done); }
 if(st.a==='out'){ toolSnd(st.tool); return setTimeout(()=>removePart(st.p,done),st.tool==='impact'?900:450); }
 if(st.a==='in'){ toolSnd(st.tool); return installPart(st.p,done); }
 const fx=st.fx, w=(t)=>setTimeout(done,t);
 if(fx==='inspect'){ AU.beep(); burst(wp,V(0,1,0),'#ffffff',18,0.8,0.3,0.6,0); if(st.p==='plugs'&&P&&P.out) teach('🔎 لون البوجي بني فاتح = المكينة صحية 👍','good',4000); return w(1300); }
 if(fx==='spray'){ AU.spray(); sprayAtW(wp); return w(1400); }
 if(fx==='blow'){ AU.noise(0.8,'highpass',2000,0.3); burst(wp,V(0,1,0),'#cfd8dc',30,0.6,0.6,0.6,0.2); return w(1000); }
 if(fx==='unplug'||fx==='plug'){ AU.plug(); burst(wp,V(0,1,0),fx==='plug'?'#69f0ae':'#ffd54f',10,0.5,0.3,0.4); return w(700); }
 if(fx==='press'){ AU.hydraulic(); burst(wp,V(0,1,0),'#90caf9',12,0.4,0.2,0.5,0); return w(1100); }
 if(fx==='torque'){ AU.torque(); burst(wp,V(0,1,0),'#ffe082',10,0.5,0.3,0.4); return w(1000); }
 if(fx==='unbolt'||fx==='adjust'){ fx==='unbolt'&&st.tool==='impact'?AU.impact():AU.ratchet(6); return w(1000); }
 if(fx==='pedal'){ AU.hydraulic(); FL.brake.on=true; G.clamp=1; setTimeout(()=>{ FL.brake.on=false; G.clamp=0; },1500); return w(1700); }
 if(fx==='cool'){ AU.beep(); teach('🌡️ لا تشتغل على قطع حارة. استنى لين تبرد.','',4000); return w(1000); }
 if(fx==='drain'||fx==='drainC'){ AU.pour(2.5); const src=fx==='drain'?(PARTS.drainPlug.out?car.localToWorld(V(1.62,0.18,0.1)):wp):car.localToWorld(V(2.2,0.33,0.3)); const col=fx==='drain'?'#5d3a12':'#ff4fa3'; let n=0; const iv=setInterval(()=>{ burst(src,V(0,-1,0),col,6,0.08,0.3,1.2,2.5); if(++n>20) clearInterval(iv); },110); return w(2600); }
 if(fx==='pour'||fx==='pourC'){ AU.pour(2); const col=fx==='pour'?'#ffb300':'#ff4fa3'; let n=0; const iv=setInterval(()=>{ burst(wp.clone().add(V(0,0.25,0)),V(0,-1,0),col,5,0.05,0.4,0.5,2.5); if(++n>16) clearInterval(iv); },110); return w(2200); }
 if(fx==='relieve'){ AU.hiss(); burst(car.localToWorld(V(1.28,0.62,-0.36)),V(0,1,0),'#ffe0b2',20,0.5,0.4,0.6); return w(1400); }
 if(fx==='prime'){ AU.hum(); setTimeout(()=>AU.hum(),700); setTimeout(()=>AU.hum(),1400); FL.fuel.on=true; setTimeout(()=>FL.fuel.on=false,2200); return w(2300); }
 if(fx==='scan'){ scanner.visible=true; AU.plug(); setTimeout(()=>AU.beep(),400); setTimeout(()=>{ toast('📟 تم مسح الأكواد ✅'); },900); return w(1500); }
 if(fx==='meter'){ AU.beep(); teach('🔋 الأفوميتر يقرأ: <b>12.6 فولت</b> = البطارية مشحونة','',5000); return w(1500); }
 if(fx==='meterRun'){ startEngine(true).then(ok=>{ AU.beep(); teach(ok?'⚡ والمكينة شغالة: <b>14.2 فولت</b> = الدينامو يشحن تمام ✅':'⚠️ ما اشتغلت','',5000); setTimeout(()=>{ stopEngine(); done(); },2500); }); return; }
 if(fx==='start'){ startEngine(true).then(ok=>{ setTimeout(()=>{ stopEngine(); done(); },2800); }); return; }
 if(fx==='align'){ AU.beep(); teach('📐 الترصيص يضبط زوايا الكفرات (كامبر، كاستر، تو) عشان السيارة تمشي مستقيم وما تاكل الكفرات.','',6000); return w(1200); }
 if(fx==='clutchTest'){ clutchDemo(true).then(()=>done()); return; }
 if(fx==='bench'){ AU.starter(1.6); AU.zap(); G.bench=1.7; let n=0; const iv=setInterval(()=>{ burst(wp,V(0,1,0),'#ffee58',8,0.8,0.5,0.3); if(++n>6) clearInterval(iv); },180); teach('🔋 على الطاولة بكيبلات: البنديكس <b>طلع لقدام</b> ولف بقوة = السلف سليم ✅','good',5000); return w(2000); }
 if(fx==='startSeq'){ startDemo().then(ok=>setTimeout(()=>{ stopEngine(); done(); },ok?1200:200)); return; }
 return w(800); }
function sprayAtW(w){ const cc=car.localToWorld(V(0.6,1.0,0)); const from=w.clone().add(w.clone().sub(cc).setLength(0.2)).add(V(0,0.12,0)); can.position.copy(from); can.lookAt(w); can.rotateX(Math.PI/2); can.visible=true; let n=0; const iv=setInterval(()=>{ burst(from,w.clone().sub(from),'#bfe9ff',10,0.15,1.2,0.35); if(++n>10){ clearInterval(iv); can.visible=false; } },90); }
function finishJob(){ const t=Math.round((performance.now()-J.t0)/1000); const st=J.score>=90?3:J.score>=70?2:1; const d=store.get('ws_jobs',{}); d[J.job.id]=Math.max(d[J.job.id]||0,st); store.set('ws_jobs',d); addPts(10+Math.round(J.score/5)); hlClear(); hl(null);
 body.innerHTML=`<div class="big"><div class="stars">${'⭐'.repeat(st)}${'☆'.repeat(3-st)}</div><h3>خلصت الشغلة! 🎉</h3><div style="color:var(--mut);font-weight:700">${J.job.name}<br>⏱️ ${t} ثانية · علامتك ${J.score}/100</div>
 <div class="card"><b>📋 الخطوات اللي سويتها:</b><ol class="ls">${J.job.steps.map(s=>`<li>${s.t}</li>`).join('')}</ol></div>
 <div class="btns"><button class="btn wide" style="--mc:var(--work)" data-a="jobAgain">🔁 سوها مرة ثانية</button><button class="btn sec wide" data-a="jobExit">🔧 شغلة ثانية</button></div></div>`;
 AU.ok(); teach('كفو يا فني! 👏 شغل نظيف.','good',5000); J.done=true; }
function freeTap(key){ const P=PARTS[key]; if(!P) return; AU.init(); if(busy) return;
 if(P.out){ const [ok,why]=canInstall(P); if(!ok){ teach('🚫 '+why,'bad',3500); AU.bad(); return; } busy=true; AU.ratchet(5); installPart(key,()=>{ busy=false; toast('✔️ ركّبت «'+P.label+'»'); }); }
 else { const [ok,why]=canRemove(P); if(!ok){ teach('🚫 '+why,'bad',3500); AU.bad(); return; } busy=true; (P.key.startsWith('w')?AU.impact():AU.ratchet(6)); setTimeout(()=>removePart(key,()=>{ busy=false; }),400); } }

/* =================== تحدي تركيب الحساسات =================== */
const B={};
function startBuild(){ resetParts(); J=null; mode='build'; Object.assign(B,{order:shuffle(SENSORS.slice()),placed:new Set(),pick:null,wrong:0,score:0,t0:performance.now(),miss:{}});
 SENSORS.forEach(s=>{ s.obj.visible=false; s.obj2&&(s.obj2.visible=false); s.wireMesh.visible=false; });
 setXray(true); setHood(true); renderBuild(); flyTo(car.localToWorld(V(1.2,0.5,-0.05)),car.localToWorld(portrait()?V(3.6,2.0,1.9):V(3.3,1.8,2.2)));
 teach('🧩 الحساسات انفكت كلها! اختار حساس من تحت 👇 وبعدين المس <b>مكانه</b> (الدواير البيضاء). خزان البنزين ورا 👀','',9000); }
function renderBuild(){ const left=B.order.filter(s=>!B.placed.has(s.id)); if(!left.length) return;
 body.innerHTML=`<button class="back" data-a="jobExit">→ رجوع</button><div class="h2"><b>🧰 صينية الحساسات</b><span class="pill">✔️ ${B.placed.size}/14 · ⏱️ <span id="bt">0</span>ث · ⭐ ${B.score}</span></div>
 <div class="prog"><b style="width:${B.placed.size/14*100}%;background:linear-gradient(90deg,#2fcf7a,#14a35a)"></b></div>
 ${B.pick?`<div class="short" style="--sc:${B.pick.color}"><i>👆 الحين المس مكان:</i><b>${B.pick.name}</b> <button class="btn sec" style="padding:4px 10px;font-size:12px;margin-right:6px" data-a="bhint">💡 تلميح (-3)</button></div>`:''}
 <div class="grid3" style="margin-top:8px">${left.map(s=>`<button class="tile ${B.pick===s?'on':''}" data-b="${s.id}"><span class="n" style="background:${s.color}">?</span>${s.name.replace('حساس ','')}<small>${s.abbr}</small></button>`).join('')}</div>`; }
function tryPlace(sid){ if(!B.pick){ teach('اختار حساس من تحت أول 👇','bad',3000); AU.bad(); return; } const s=B.pick;
 if(sid===s.id){ B.placed.add(s.id); const gain=Math.max(4,10-(B.miss[s.id]||0)*3); B.score+=gain; addPts(gain); B.pick=null;
  const o=s.obj; o.visible=true; const p=s.lp.clone(); const from=p.clone().add(V(...s.tip).normalize().multiplyScalar(-0.35)); o.position.copy(from); o.scale.setScalar(2);
  AU.ratchet(5); tween(0.7,k=>{ o.position.lerpVectors(from,p,k); o.scale.setScalar(2-k); o.rotation.y=(1-k)*6; },()=>{ o.quaternion.copy(s.q); s.obj2&&(s.obj2.visible=true);
   s.wireMesh.visible=true; const g=s.wireMesh.geometry, cnt=g.index.count; g.setDrawRange(0,0); AU.zap();
   tween(0.6,k=>g.setDrawRange(0,Math.floor(cnt*k/3)*3),()=>{ g.setDrawRange(0,Infinity); sensorSignal(s,()=>AU.tick()); AU.ok(); burst(worldOf(s),V(0,1,0),s.color,26,0.8,0.5,0.6); }); });
  teach(`✅ صح! <b>${s.name}</b> مكانه: ${s.loc}<br>⭐ +${gain} نقاط`,'good',3500,false);
  if(B.placed.size===14) setTimeout(finishBuild,1500); else renderBuild();
 } else { B.wrong++; B.miss[s.id]=(B.miss[s.id]||0)+1; AU.bad(); const el=document.querySelector(`.slot[data-p="${sid}"]`); el&&el.classList.add('bad'); setTimeout(()=>el&&el.classList.remove('bad'),600);
  teach(`❌ لا، هذا مو مكان ${s.name}.${B.miss[s.id]>=2?`<br>💡 البحث يقول: مكانه <b>${s.loc}</b>`:''}`,'bad',4500,false); } }
function finishBuild(){ const t=Math.round((performance.now()-B.t0)/1000); const st=B.wrong<=2?3:B.wrong<=6?2:1;
 body.innerHTML=`<div class="big"><div class="stars">${'⭐'.repeat(st)}${'☆'.repeat(3-st)}</div><h3>ركّبت الـ14 حساس! 🎉</h3><div style="color:var(--mut);font-weight:700">⏱️ ${t} ثانية · ❌ ${B.wrong} أخطاء · ⭐ ${B.score} نقطة</div>
 <div class="btns"><button class="btn wide" data-a="buildStart">🔑 شغّل السيارة وشوف الإشارات</button><button class="btn sec wide" data-a="buildGame">🔁 العب مرة ثانية</button><button class="btn sec wide" data-a="jobExit">🔧 رجوع للورشة</button></div></div>`;
 AU.ok(); teach('كفو يا فني! 👏 كل الحساسات موصلة بالكمبيوتر.','good',6000); }

/* =================== وضع الأعطال =================== */
let R=null, lastCase=null;
const CAUSE_TXT={connector:'الفيش متآكل ومرخي',dirty:'الحساس وسخ (كربون وزيت وغبار)',dead:'الحساس خربان',battery:'البطارية ضعيفة'};
function newCase(force){ stopEngine(); resetParts(); const isBat=force===true||(force!==false&&Math.random()<0.12); let s; do{ s=SENSORS[Math.floor(Math.random()*14)]; }while(lastCase&&s.id===lastCase&&Math.random()<0.9); lastCase=s.id;
 const causes=s.clean?['connector','dirty','dead']:['connector','dead']; const cause=isBat?'battery':causes[Math.floor(Math.random()*causes.length)];
 R={s,cause,bat:isBat,score:100,log:[],read:false,picked:isBat,checked:false,connFixed:false,cleaned:false,replaced:false,charged:false,metered:false,batChecked:false,cleared:false,codeOn:true,done:false,t0:performance.now(),penal:new Set(),tests:0,panel:null};
 G.bat=isBat?11.4:12.6; SENSORS.forEach(x=>{ x.obj.visible=true; x.obj2&&(x.obj2.visible=true); x.wireMesh.visible=true; x.obj.userData.conn.material.color.set(0x30353b); });
 hl(null); updLights(); scanner.visible=false; resetSimVals(); G.coolT=88; setXray(false); setHood(true); camHome(); renderFix();
 teach(`🚗 جاتك سيارة! صاحبها يقول: «<b>${isBat?'السيارة ثقيلة في التشغيل الصبح، ولمبة المكينة والعة':s.faults}</b>». ابدأ زي الفني الشاطر: جرّب شغّلها 🔑 وبعدين افحص بجهاز OBD2.`,'',9000); }
function fixed(){ if(!R) return true; if(R.cause==='battery') return R.charged; if(R.cause==='connector') return R.connFixed; if(R.cause==='dirty') return R.cleaned||R.replaced; return R.replaced; }
function updLights(){ const s=R&&!R.done?R.s:null; const f=s&&!fixed(); G.sym=f?(R.bat?{start:'hard'}:s.sym):null;
 G.lights.check=!!(R&&R.codeOn&&s&&(R.bat||s.id!=='abs')); G.lights.abs=!!(R&&R.codeOn&&s&&!R.bat&&s.id==='abs'); G.lights.oil=!!(f&&!R.bat&&s.id==='op'); G.lights.bat=!!(f&&R.bat); if(G.mafOff) G.lights.check=true; }
function log(t,c=''){ R.log.unshift(`<div class="${c}">${t}</div>`); }
function pen(key,n,msg){ if(!R.penal.has(key)){ R.penal.add(key); R.score=Math.max(0,R.score-n);} log('➖ '+msg,'bad'); }
const caseCode=()=>R.bat?'P0562':R.s.code, caseCodeTxt=()=>R.bat?'جهد البطارية منخفض (كهرباء ضعيفة)':R.s.codeTxt;
function nextStep(){ if(!R.read) return ['obd','وصّل جهاز OBD2 واقرأ الكود 🔌'];
 if(R.bat){ if(!R.batChecked) return ['bat','الكود يقول الكهرباء ضعيفة. افحص البطارية 🔋']; if(!R.charged) return ['charge','البطارية ضعيفة! اشحنها 🔌']; if(!R.cleared) return ['clear','امسح الكود 🧹']; return ['test','جرّب شغّل السيارة 🔑']; }
 if(!R.picked) return [null,'المس الحساس اللي يقول عنه الكود في السيارة 👆'];
 if(!R.checked) return ['check','افحص الفيش والأسلاك بعينك 👁️'];
 if(!fixed()){ if(R.cause==='connector') return ['fixconn','الفيش فيه صدأ، نظفه وثبته 🔧']; if(R.cause==='dirty'&&!R.cleaned) return [R.s.clean?'clean':'replace','جرّب نظّف الحساس بالسائل المخصص 🧴']; if(!R.metered&&R.cause==='dead') return ['meter','قيس الفيش بالأفوميتر عشان تتأكد إن الحساس خربان 📟']; return ['replace','الحساس خربان، غيّره 🔧']; }
 if(!R.cleared) return ['clear','امسح الكود وأعد البرمجة 🧹']; return ['test','جرّب شغّل السيارة 🔑']; }
function renderFix(){ if(!R) return newCase(); const s=R.s;
 const st=R.bat?[['read','الكود'],['batChecked','البطارية'],['repair','الإصلاح'],['cleared','مسح الكود'],['done','التجربة']]:[['read','الكود'],['picked','الحساس'],['checked','الفيش'],['repair','الإصلاح'],['cleared','مسح الكود'],['done','التجربة']];
 const ok=k=>k==='repair'?fixed():R[k]; const cur=st.findIndex(([k])=>!ok(k));
 const T=(f,ic,t,c)=>`<button class="tool ${R[f+'D']?'done':''}" data-f="${f}" style="--tc:${c}"><span>${ic}</span>${t}</button>`;
 body.innerHTML=`<div class="case"><span class="ic">🧾</span><div><b>صاحب السيارة يقول:</b> «${R.bat?'السيارة ثقيلة في التشغيل الصبح، ولمبة المكينة والعة':s.faults}»<br><span style="font-size:12px;color:#c9b27a">علامتك الحين: ${R.score}/100</span></div></div>
 <div class="stepper">${st.map(([k,t],i)=>`<div class="stp ${ok(k)?'ok':i===cur?'cur':''}"><i>${ok(k)?'✓':i+1}</i>${t}</div>`).join('')}</div>
 ${R.panel==='scan'?scanHTML():R.panel==='meter'?meterHTML():R.panel==='bat'?batHTML():''}
 <div class="tools">${T('obd','🔌','جهاز OBD2','#e65100')}${T('check','👁️','افحص الفيش','#1565c0')}${T('meter','📟','الأفوميتر','#b28900')}${T('clean','🧴','سائل التنظيف','#00838f')}
  ${T('replace','🔧','غيّر الحساس','#455a64')}${T('bat','🔋','افحص البطارية','#2e7d32')}${T('clear','🧹','امسح الكود','#6a1b9a')}${T('test','🔑','شغّل وجرّب','#1b5e20')}
  ${T('sand','🪚','صنفرة','#4e342e')}${T('petrol','⛽','بنزين للتنظيف','#4e342e')}${T('wash','💦','غسل المكينة بالماء','#4e342e')}${T('help','💡','وش أسوي الحين؟','#c77800')}</div>
 ${R.checked&&R.cause==='connector'&&!R.connFixed?`<button class="btn gold wide" style="margin-top:8px" data-f="fixconn">🔧 نظّف الفيش من الصدأ وثبّته</button>`:''}
 ${R.bat&&R.batChecked&&!R.charged?`<button class="btn gold wide" style="margin-top:8px" data-f="charge">🔌 اشحن البطارية</button>`:''}
 <div class="log">${R.log.join('')||'📋 سجل الشغل يطلع هنا…'}</div><div class="btns"><button class="btn sec wide" data-f="new">🔀 سيارة ثانية</button></div>`; }
function scanHTML(){ const s=R.s; return `<div class="scanner"><div class="t"><span>جهاز الفحص</span><span>${R.codeOn?'🔴 فيه عطل':'🟢 ما فيه أكواد'}</span></div>
 ${R.codeOn?`<div class="code">${caseCode()}</div><div class="ds">${caseCodeTxt()}</div>`:'<div class="ds" style="padding:10px">No DTC - ما فيه أكواد ✅</div>'}
 <div class="ff"><span>RPM: ${Math.round(G.rpm)}</span><span>ECT: ${Math.round(G.coolT)}°C</span><span>BAT: ${G.bat.toFixed(1)}V</span><span>SPEED: ${Math.round(G.speed)} km/h</span>${R.picked&&!R.bat?`<span style="grid-column:span 2;color:${fixed()?'#9cff9c':'#ffb3b3'}">LIVE ${fixed()?s.abbr+': ✅ طبيعي':s.live}</span>`:''}</div>
 <div class="ds" style="font-size:11px;margin-top:4px;color:#9fd49f">✚ رقم الكود من المعيار العالمي SAE، مو من البحث</div></div>`; }
function meterHTML(){ const c=R.cause, f=fixed(); let ref='5.0 V ✅',sg='تتغير ✅',gd='0.0 V ✅',big='5.00',msg='كل شي طبيعي ✅';
 if(!f&&c==='connector'){ ref='0.0 V ❌';sg='0.0 V ❌';big='0.00';msg='ما توصل كهرباء للحساس ← المشكلة في الفيش أو السلك'; } else if(!f&&c==='dead'){ sg='ثابتة 0 V ❌';msg='الكهرباء واصلة بس الحساس ما يرد ← الحساس خربان'; } else if(!f&&c==='dirty'){ sg='ضعيفة ⚠️';msg='الإشارة ضعيفة ← الحساس يحتاج تنظيف'; }
 return `<div class="meter"><div class="scr"><div style="font-size:11px">DC V</div><div class="big">${big}</div></div><div class="rows"><div><span>🔴 سلك التغذية (من الكمبيوتر)</span><span>${ref}</span></div><div><span>🟡 سلك الإشارة</span><span>${sg}</span></div><div><span>⚫ الأرضي</span><span>${gd}</span></div></div>
 <div style="font-weight:900;font-size:13px;margin-top:6px">👨‍🔧 ${msg}</div><div style="font-size:11px;margin-top:3px">✚ الأفوميتر زيادة من عندي (مو من البحث)، بعض الحساسات سلكين بس.</div></div>`; }
function batHTML(){ return `<div class="meter" style="background:linear-gradient(#7bd88f,#3fae5a)"><div class="scr"><div style="font-size:11px">BATTERY</div><div class="big">${G.bat.toFixed(1)} V</div></div><div style="font-weight:900;font-size:13px;margin-top:6px">${G.bat<12.2?'🔋 البطارية ضعيفة! والبحث يقول: ضعف البطارية يخلي إشارة الحساسات ضعيفة.':'✅ البطارية تمام (فوق 12.4 فولت)'}</div></div>`; }
function needPick(){ if(R.bat){ teach('الكود هذا مو لحساس، الكود يقول الكهرباء ضعيفة 🔋','bad',4500); AU.bad(); return true; } if(!R.picked){ teach('حدد الحساس أول! 👆 المس الحساس اللي يقول عنه الكود في السيارة.','bad',4500); AU.bad(); return true;} return false; }
const markD=f=>{ R[f+'D']=true; };
async function fixTool(f){ if(f==='new') return newCase(); if(!R||R.done) return; const s=R.s; AU.click();
 if(f==='help'){ const [t,msg]=nextStep(); teach('💡 '+msg,'',6000); document.querySelectorAll('#sheetBody [data-f]').forEach(b=>b.classList.toggle('hint',b.dataset.f===t)); if(!t&&R.read) hl(R.s); return; }
 if(f==='obd'){ scanner.visible=true; AU.plug(); setTimeout(()=>AU.beep(),400); flyTo(car.localToWorld(scanner.position.clone()),car.localToWorld(V(0.0,1.5,-2.2)),1.1); markD('obd'); R.panel='scan';
  if(!R.read){ R.read=true; log(`🔌 قريت الكود: ${caseCode()} (${caseCodeTxt()})`,'good'); teach(R.bat?`📟 الجهاز طلّع <b>P0562</b>: الكهرباء ضعيفة. يعني نفحص البطارية 🔋`:`📟 الجهاز طلّع <b>${s.code}</b>: ${s.codeTxt}. الحين المس <b>هذا الحساس</b> في السيارة 👆`,'',8000); }
  renderFix(); return; }
 if(f==='wash'){ AU.noise(1.5,'highpass',1500,0.3); burst(car.localToWorld(V(1.5,1.1,0)),V(0,-1,0),'#4fc3f7',60,0.5,1.2,0.9); setTimeout(()=>{ AU.zap(); burst(car.localToWorld(V(1.5,0.8,0)),V(0,1,0),'#fff59d',30,1,0.8,0.5); },900);
  pen('wash',25,'غسلت المكينة بالماء مباشرة!'); teach('🚫 <b>هذا أكبر خطأ!</b> البحث يقول: غسيل المحرك بالماء مباشرة يخرب الحساسات والفيش. -25','bad',7000); renderFix(); return; }
 if(f==='clear'){ if(!R.read){ teach('لازم توصل جهاز OBD2 أول عشان تمسح الكود 🔌','bad',4000); AU.bad(); return;} R.cleared=true; R.codeOn=false; markD('clear'); AU.beep(); log('🧹 مسحت الكود وأعدت البرمجة','good'); updLights(); R.panel='scan'; teach(fixed()?'👍 مسحت الكود. الحين جرّب شغّل 🔑':'مسحت الكود… بس هل صلحت العطل فعلاً؟ لو لا، الكود بيرجع أول ما تشغّل 🤔','',5500); renderFix(); return; }
 if(f==='test') return testRun();
 if(f==='bat'){ markD('bat'); R.batChecked=true; R.panel='bat'; AU.plug(); focusKey('battery'); log(R.bat?'🔋 البطارية 11.4 فولت، ضعيفة!':'🔋 البطارية سليمة 12.6 فولت',R.bat?'bad':'good');
  teach(R.bat?'🔋 البطارية <b>11.4 فولت</b>، ضعيفة! والبحث يقول ضعف البطارية يخلي الإشارة ضعيفة. اشحنها 👇':'✅ البطارية تمام 12.6 فولت. المشكلة مو منها.','',7000); renderFix(); return; }
 if(f==='charge'){ R.charged=true; G.bat=12.7; AU.zap(); setTimeout(()=>AU.ok(),500); burst(boxOf('battery').getCenter(V()),V(0,1,0),'#7cff8a',30,0.6,0.5,0.6); log('🔌 شحنت البطارية: 12.7 فولت','good'); R.panel='bat'; updLights(); teach('⚡ البطارية صارت 12.7 فولت. الحين امسح الكود وجرّب.','good',5000); renderFix(); return; }
 if(needPick()) return;
 if(f==='meter'){ markD('meter'); R.metered=true; R.panel='meter'; AU.plug(); focusSensor(s); log('📟 قست الفيش بالأفوميتر',''); renderFix(); return; }
 if(f==='check'){ R.checked=true; markD('check'); const c=s.obj.userData.conn; const p0=c.position.clone(); AU.plug(); focusSensor(s);
  tween(0.5,k=>c.position.y=p0.y+k*0.05,()=>setTimeout(()=>tween(0.5,k=>c.position.y=p0.y+0.05*(1-k)),1300));
  if(R.cause==='connector'&&!R.connFixed){ c.material.color.set(0x3d7a4a); setTimeout(()=>{ AU.zap(); burst(worldOf(s),V(0,1,0),'#9cff57',30,0.9,0.5,0.5); },500); log('👁️ الفيش فيه صدأ ومرخي!','bad'); teach('🔍 لقيتها! <b>الفيش صدّى ومرخي</b> من الحرارة والماء. هذا من الأعطال العامة في البحث. نظفه وثبته 👇','',7000); }
  else { log('👁️ الفيش والأسلاك سليمة','good'); teach('✅ الفيش والأسلاك سليمة. يعني المشكلة في الحساس نفسه. جرّب التنظيف إذا ينفع، أو قيس بالأفوميتر 📟','',6000); }
  renderFix(); return; }
 if(f==='fixconn'){ R.connFixed=true; s.obj.userData.conn.material.color.set(0x30353b); AU.ratchet(4); AU.spray(); sprayAtW(worldOf(s)); log('🔧 نظفت الفيش وثبّته','good'); updLights(); teach('👍 الفيش صار نظيف ومثبت. الحين امسح الكود وجرّب.','good',5000); renderFix(); return; }
 if(f==='clean'){ if(!s.clean){ teach(`هذا الحساس ما ينظف حسب البحث. صيانته: ${s.maint}`,'',6000); return; } markD('clean'); AU.spray(); sprayAtW(worldOf(s)); R.cleaned=true; if(!R.checked) pen('cleanFirst',5,'نظفت قبل ما تفحص الفيش');
  log(R.cause==='dirty'?'🧴 نظفت الحساس بالسائل المخصص، وطلع عليه كربون وزيت!':'🧴 نظفت الحساس بالسائل المخصص',R.cause==='dirty'?'good':'');
  teach(R.cause==='dirty'?'🧽 كان عليه <b>كربون وزيت وغبار</b> (من الأعطال العامة). الحين نظيف. امسح الكود وجرّب.':'🧴 نظفته. شف إذا العطل راح ولا لا، قيس بالأفوميتر أو جرّب.',R.cause==='dirty'?'good':'',6000); updLights(); renderFix(); return; }
 if(f==='sand'||f==='petrol'){ f==='sand'?AU.noise(1.2,'bandpass',2500,0.3,0,2):AU.spray(); burst(worldOf(s),V(0,1,0),f==='sand'?'#bcaaa4':'#ffb300',40,0.8,0.5,0.7);
  R.cause='dead'; R.cleaned=false; pen(f,20,f==='sand'?'نظفت بالصنفرة':'نظفت بالبنزين'); teach('🚫 غلط! البحث يقول: <b>ممنوع الصنفرة أو البنزين</b>. خربت الحساس والحين لازم تغيره. -20','bad',7000); updLights(); renderFix(); return; }
 if(f==='replace'){ if(!R.checked) pen('replaceFirst',15,'غيّرت الحساس قبل ما تفحص الفيش'); if(R.cause==='dirty'&&!R.cleaned) pen('replaceDirty',5,'غيّرت حساس كان يكفيه تنظيف');
  R.replaced=true; markD('replace'); const o=s.obj, p=s.lp.clone(), out=p.clone().add(V(...s.tip).normalize().multiplyScalar(-0.25)); focusSensor(s); AU.ratchet(10);
  tween(0.8,k=>{ o.position.lerpVectors(p,out,k); o.rotateY(0.25); },()=>{ o.userData.conn.material.color.set(0x30353b); AU.ratchet(8); tween(0.8,k=>{ o.position.lerpVectors(out,p,k); o.rotateY(-0.25); },()=>{ o.quaternion.copy(s.q); burst(worldOf(s),V(0,1,0),'#ffffff',20,0.8,0.4,0.5); }); });
  if(R.cause==='connector'&&!R.connFixed){ log('🔧 غيّرت الحساس… بس العطل في الفيش!','bad'); teach('🤔 ركّبت حساس جديد. بس انتبه: إذا العطل باقي، المشكلة مو في الحساس! افحص الفيش.','',7000); }
  else { log('🔧 ركّبت حساس جديد','good'); teach(R.checked?'👍 ركّبت حساس جديد. لا تنسى: <b>بعد تغيير أي حساس لازم تمسح الكود وتعيد البرمجة</b>.':'⚠️ غيّرت الحساس بدون ما تفحص الفيش! البحث يقول افحص بعينك قبل التغيير. -15','',7000); }
  updLights(); renderFix(); return; }
}
async function testRun(){ const s=R.s; R.tests++; stopEngine(); updLights(); const f=fixed(); G.sym=f?null:(R.bat?{start:'hard'}:s.sym);
 const R0=R; const ok=await startEngine(); if(R!==R0||!R||mode!=='fix') return; if(ok&&!R.bat&&(s.id==='vss'||s.id==='abs')) G.speedT=50;
 if(!f){ if(R.cleared){ R.codeOn=true; R.cleared=false; updLights(); log('↩️ الكود رجع! العطل ما انحل','bad'); }
  const sy=R.bat?{}:s.sym;
  const msg=R.bat?'المكينة ثقيلة في التشغيل والكهرباء ضعيفة 🔋':sy.start==='no'&&!ok?'السيارة ما اشتغلت! 😬':sy.speedDead?'شوف: السيارة ماشية والعداد على صفر!':sy.fanFail?'شوف مؤشر الحرارة والمروحة!':sy.fuelWrong?'شوف مؤشر البنزين يلعب!':sy.absLight?'لمبة ABS والعة!':sy.oilLight?'لمبة الزيت والعة وفيه طقطقة!':sy.knock?'اسمع الطقطقة! 🔨':sy.smoke?'شوف الدخان الأسود من الشكمان!':'المكينة تقطّع وترجّف!';
  teach(`🔑 ${msg} ${R.read?'العطل لسه موجود، كمّل الفحص.':'استخدم جهاز OBD2 عشان تعرف وين المشكلة 🔌'}`,'bad',7000); renderFix(); return; }
 if(R.codeOn){ pen('noclear',10,'المكينة صلحت بس ما مسحت الكود'); teach('🙂 المكينة صارت تمام، بس <b>لمبة المكينة لسه والعة</b>! امسح الكود بجهاز OBD2. -10','',7000); renderFix(); return; }
 R.done=true; markD('test'); const R1=R; setTimeout(()=>{ if(R!==R1||mode!=='fix') return; G.speedT=0; finishFix(); },2600); teach('✅ السيارة تشتغل نظيف واللمبات طافية! لحظة أكتب لك التقرير…','good',4000); AU.ok(); }
function finishFix(){ const s=R.s,t=Math.round((performance.now()-R.t0)/1000); const st=R.score>=90?3:R.score>=70?2:1; addPts(Math.round(R.score/5));
 body.innerHTML=`<div class="big"><div class="stars">${'⭐'.repeat(st)}${'☆'.repeat(3-st)}</div><h3>تم الإصلاح! علامتك ${R.score}/100</h3><div style="font-size:13px;color:#b9c4cf">${R.bat?'المشكلة: البطارية':`الحساس: ${s.name} (${s.abbr})`} · السبب: ${CAUSE_TXT[R.cause]} · ⏱️ ${t} ث</div></div>
 <div class="card"><b>📋 الطريقة الصح حسب البحث:</b><ul class="ls">${RESEARCH.check.map(x=>`<li>${x}</li>`).join('')}</ul>
 ${R.penal.size?`<b style="color:#ff8a8a">❗ ملاحظات الأستاذ:</b><div class="log">${R.log.filter(x=>x.includes('bad')).join('')}</div>`:'<b style="color:#8af0ad">🏆 شغل نظيف بدون ولا غلطة!</b>'}</div>
 <div class="btns"><button class="btn wide" data-f="new">🔀 سيارة ثانية بعطل جديد</button></div>`; }

/* =================== وضع الاختبار =================== */
let Q=null;
function makeQuiz(){ const qs=[]; const pick=()=>SENSORS[Math.floor(Math.random()*14)];
 const others=(s,key,n=3)=>shuffle(SENSORS.filter(x=>x!==s&&x[key]!==s[key])).slice(0,n).map(x=>x[key]);
 const mk=(q,correct,wrong,s,ex,k)=>{ const opts=shuffle([correct,...wrong]); return {q,opts,ans:opts.indexOf(correct),s,ex,k}; };
 const used=new Set(); const fresh=()=>{ let s; do s=pick(); while(used.has(s.id)); used.add(s.id); return s; };
 for(let i=0;i<2;i++){ const s=fresh(); qs.push({q:`👆 المس <b>${s.name}</b> في السيارة`,tap:true,s,ex:`${s.name}: ${s.loc}`}); }
 { const s=fresh(); qs.push(mk(`وين يقع <b>${s.name}</b>؟`,s.loc,others(s,'loc'),s,`${s.name}: ${s.loc}`)); }
 { const s=fresh(); qs.push(mk(`أي حساس وظيفته: «${s.func}»؟`,s.name,others(s,'name'),s,`${s.name} ${s.func}`)); }
 { const s=fresh(); qs.push(mk(`سيارة فيها: «${s.faults}». أي حساس تشك فيه؟`,s.name,others(s,'name'),s,`هذي أعطال ${s.name}`)); }
 const sysS=shuffle(SYSTEMS.slice());
 for(let i=0;i<2;i++){ const sy=sysS[i]; const c=shuffle(compsOf(sy).slice())[0]; qs.push(mk(`«${c.n}» من أي منظومة؟`,sy.name,shuffle(SYSTEMS.filter(x=>x!==sy)).slice(0,3).map(x=>x.name),null,`${c.n} من ${sy.name}: ${c.f}`,c.k)); }
 { const sy=sysS[2]; const f=shuffle(sy.faults.slice())[0]; const wrong=shuffle(SYSTEMS.filter(x=>x!==sy).flatMap(x=>x.faults.map(z=>z[1]))).slice(0,3); qs.push(mk(`العَرَض: «${f[0]}». وش السبب غالباً؟`,f[1],wrong,null,`${f[0]} ← ${f[1]}`)); }
 shuffle(GEN.slice()).slice(0,2).forEach(([q,o])=>qs.push(mk(q,o[0],o.slice(1),null,o[0])));
 return shuffle(qs); }
function startQuiz(){ Q={qs:makeQuiz(),i:0,score:0,right:0,lock:false}; showQ(); }
let qTimer, qLeft;
function showQ(){ clearInterval(qTimer); hlClear(); const q=Q.qs[Q.i]; Q.lock=false; qLeft=q.tap?30:25; hl(null); if(q.tap){ setXray(true); setHood(true); camHome(); }
 body.innerHTML=`<div class="h2"><b>سؤال ${Q.i+1} من ${Q.qs.length}</b><span class="pill">✔️ ${Q.right} · ⭐ ${Q.score}</span></div>
 <div class="timer"><b id="qt"></b></div><div class="q">${q.q}</div>
 ${q.tap?`<div class="short" style="--sc:#a970ff">🔢 المس الرقم الملوّن في السيارة. تقدر تلف وتكبّر وترفع السيارة 🛗</div>`:`<div class="opts">${q.opts.map((o,i)=>`<button class="opt" data-q="${i}"><span class="k">${'أبجد'[i]}</span>${o}</button>`).join('')}</div>`}<div id="qex"></div>`;
 const tot=qLeft; qTimer=setInterval(()=>{ qLeft-=0.1; const b=$('#qt'); if(b){ b.style.width=(qLeft/tot*100)+'%'; b.style.background=qLeft<7?'#ff5252':''; } if(qLeft<=0){ clearInterval(qTimer); answer(-1); } },100); }
function answer(i,tapId){ if(Q.lock) return; Q.lock=true; clearInterval(qTimer); const q=Q.qs[Q.i]; let right;
 if(q.tap) right=tapId===q.s.id; else { right=i===q.ans; body.querySelectorAll('.opt').forEach((b,k)=>{ if(k===q.ans) b.classList.add('ok'); else if(k===i) b.classList.add('no'); }); }
 if(right){ const g=10+Math.round(qLeft/2.5); Q.score+=g; Q.right++; AU.ok(); } else AU.bad();
 $('#qex').innerHTML=`<div class="ecu" style="margin-top:8px">${right?'✅ صح! كفو.':i<0&&!tapId?'⏰ خلص الوقت!':'❌ غلط.'} ${q.tap&&!right&&tapId?`لمست ${byId(tapId).name}. `:''}${q.ex}</div><button class="btn wide" style="margin-top:8px" data-a="nextQ">${Q.i<Q.qs.length-1?'السؤال الجاي ⬅️':'شوف النتيجة 🏁'}</button>`;
 if(q.s){ focusSensor(q.s); hl(q.s); } else if(q.k){ setXray(true); hlKey(q.k,'#a970ff',true); focusKey(q.k); } }
function nextQ(){ Q.i++; if(Q.i>=Q.qs.length) return endQuiz(); showQ(); }
function endQuiz(){ const best=Math.max(store.get('ws_best',0),Q.score); store.set('ws_best',best); addPts(Q.score); const pct=Q.right/Q.qs.length; const st=pct>=0.9?3:pct>=0.6?2:1;
 body.innerHTML=`<div class="big"><div class="stars">${'⭐'.repeat(st)}${'☆'.repeat(3-st)}</div><h3>${Q.right} من ${Q.qs.length} صح</h3><div style="color:var(--mut);font-weight:700">نقاطك: ${Q.score} · أحسن نتيجة: ${best}</div>
 <div class="note" style="font-size:13.5px">${pct>=0.9?'🏆 جاهز للمناقشة يا بطل!':pct>=0.6?'👍 زين! راجع اللي غلطت فيه في «الحساسات» و«المنظومات».':'📘 ارجع وراجع، وبعدين جرّب مرة ثانية.'}</div>
 <div class="btns"><button class="btn wide" data-a="quizAgain">🔁 اختبار جديد</button></div></div>`; AU.ok(); hl(null); hlClear(); camHome(); }

/* =================== عرض تشغيل المحرك والكلتش =================== */
let demoOn=false, demoTok=0;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function demoCam(){ const tg=car.localToWorld(V(1.55,0.33,-0.45)); flyTo(tg,car.localToWorld(V(2.7,0.58,-1.02)),1.2); }
async function startDemo(){ if(demoOn) return false;
 if(PARTS.batNeg?.out||PARTS.battery?.out){ teach('🔌 البطارية مفصولة! رجّع السالب أول.','bad',4000); AU.bad(); return false; }
 if(PARTS.starter?.out||PARTS.flywheel?.out){ teach('🚫 السلف أو الحذافة مو مركّبين!','bad',3500); AU.bad(); return false; }
 demoOn=true; const my=++demoTok; const alive=()=>demoOn&&demoTok===my;
 stopEngine(); setHood(true); setXray(true); ghostGB(true); demoCam(); G.slow=0.3;
 const end=ok=>{ if(demoTok===my){ demoOn=false; G.slow=1; G.bendixHold=false; FL.cur.on=false; if(G.cranking) G.cranking=false; } return ok; };
 const step=async(html,ms)=>{ if(!alive()) return false; teach(html,'',ms+900); await sleep(ms); return alive(); };
 FL.cur.on=true; AU.click();
 if(!await step('1️⃣ تدير المفتاح على <b>START</b>: كهرباء قوية من البطارية تمشي في الكيبل الأحمر للسلف ⚡',2300)) return end(false);
 G.solFlash=1; AU.plug(); AU.clunk(); G.bendixHold=true;
 if(!await step('2️⃣ <b>السلونويد</b> (الريلي اللي فوق السلف) يسحب ويدف <b>البنديكس</b> (الترس الصغير) لقدام، فيعشّق في أسنان <b>طوق الحذافة</b> 🦷',3000)) return end(false);
 G.cranking=true; $('#bEngine').classList.add('run'); AU.starter(5.6);
 if(!await step('3️⃣ موتور السلف يلف الترس الصغير، والترس يلف <b>الحذافة</b>، والحذافة مربوطة في الكرنك فتلف المكابس 🔄 (شوف العلامة الصفرا على الحذافة)',3400)) return end(false);
 const ck=byId('ckp'); let n=0; const iv=setInterval(()=>{ if(!alive()||++n>7){ clearInterval(iv); return; } sensorSignal(ck,()=>{ sendPulse(ACT.inj,'#ffcc33',1.8); sendPulse(ACT.coil,'#5b9bff',1.8); }); },330);
 if(!await step('4️⃣ <b>حساس الكرنك</b> يحس باللف ويرسل للكمبيوتر، والكمبيوتر يبخ البنزين ويشعل البواجي 💥',2600)) return end(false);
 G.cranking=false; G.on=true; G.rpm=1300; G.bendixHold=false; FL.cur.on=false; G.slow=1;
 await step('5️⃣ <b>اشتغلت!</b> تترك المفتاح فيرجع البنديكس لورا، عشان المكينة لما تسرع ما تلف السلف وتخربه ✅',3200);
 return end(true); }
async function clutchDemo(short){ if(demoOn) return false; demoOn=true; const my=++demoTok; const alive=()=>demoOn&&demoTok===my;
 const end=ok=>{ if(demoTok===my){ demoOn=false; G.clutchP=0; G.leverGear=0; G.speedT=0; } return ok; };
 if(!G.on&&G.cranking) await sleep(1500);
 if(!G.on){ const ok=await startEngine(true); if(!ok||!alive()) return end(false); }
 setHood(true); setXray(true); ghostGB(true); demoCam();
 const step=async(html,ms)=>{ if(!alive()) return false; teach(html,'',ms+900); await sleep(ms); return alive(); };
 if(!short&&!await step('1️⃣ الكلتش <b>مرفوع</b>: صحن الضغط يكبس الديسك على الحذافة، فيلفون كلهم مع بعض والقير ياخذ الحركة 🔄',3200)) return end(false);
 G.clutchP=1; AU.hydraulic();
 if(!await step('2️⃣ <b>دست الكلتش</b>: الشوكة تدف البيرنق على أصابع الصحن، الضغط ينفك، والديسك يوقف = القير انفصل عن المكينة ✋',short?2600:3800)) return end(false);
 G.leverGear=1; AU.clunk();
 if(!await step('3️⃣ الحين تقدر تحط الجير بنعومة بدون طقطقة ⚙️',short?1600:2400)) return end(false);
 const t0=performance.now(); const iv=setInterval(()=>{ const k=Math.min(1,(performance.now()-t0)/2600); G.clutchP=1-k; if(k>0.45) G.speedT=14*(k-0.45)/0.55; if(k>=1||!alive()) clearInterval(iv); },50);
 if(!await step('4️⃣ ترفع رجلك <b>شوي شوي</b>: عند <b>نقطة التعشيق</b> الديسك يبدأ يمسك في الحذافة والسيارة تتحرك بهدوء 🚗',short?2800:3200)) return end(false);
 return end(true); }

/* =================== القيادة على حلبة التدريب =================== */
const DRV={auto:store.get('ws_auto',false),gear:0,ap:'P',ag:1,v:0,yaw:0,x:0,z:0,steer:0,thr:0,brk:0,clt:0,hb:false,rpm:0,stallT:0,cam:0,odo:0,hits:0,stalls:0,inp:{l:0,r:0,g:0,b:0,c:0},cones:[],bumps:[],L:null,done:store.get('ws_drv',{}),hud:0,ex:0,dtLast:0,acc:0,off:false,lp:V(),snap:true};
const KEYS={};
addEventListener('keydown',e=>{ if(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName)) return; KEYS[e.code]=true; if(mode==='drive'&&!e.repeat) driveKey(e); if((WALK.on||mode==='drive')&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault(); });
addEventListener('keyup',e=>{ KEYS[e.code]=false; });
addEventListener('blur',()=>{ for(const k in KEYS) KEYS[k]=false; });
const GR={'-1':-3.3,0:0,1:3.6,2:2.15,3:1.45,4:1.08,5:0.84}, FD=4.06, MASS=1250;
const TRK={A:70,B:38,R:24,W:10};
function sdRR(x,z){ const qx=Math.abs(x)-TRK.A+TRK.R, qz=Math.abs(z)-TRK.B+TRK.R; return Math.hypot(Math.max(qx,0),Math.max(qz,0))+Math.min(Math.max(qx,qz),0)-TRK.R; }
function rrShape(a,b,r,P){ const s=P||new THREE.Shape(); s.moveTo(-a+r,-b); s.lineTo(a-r,-b); s.absarc(a-r,-b+r,r,-Math.PI/2,0,false); s.lineTo(a,b-r); s.absarc(a-r,b-r,r,0,Math.PI/2,false); s.lineTo(-a+r,b); s.absarc(-a+r,b-r,r,Math.PI/2,Math.PI,false); s.lineTo(-a,-b+r); s.absarc(-a+r,-b+r,r,Math.PI,Math.PI*1.5,false); return s; }
function ringGeo(a,b,r,w){ const o=rrShape(a+w/2,b+w/2,r+w/2); o.holes.push(rrShape(a-w/2,b-w/2,Math.max(0.5,r-w/2),new THREE.Path())); const g=new THREE.ShapeGeometry(o,24); g.rotateX(-Math.PI/2); return g; }
function noiseTex(base,amp,rep){ const c=document.createElement('canvas'); c.width=c.height=256; const g=c.getContext('2d'); g.fillStyle=base; g.fillRect(0,0,256,256); for(let i=0;i<5000;i++){ const v=Math.random(); g.fillStyle=`rgba(${v>0.5?255:0},${v>0.5?255:0},${v>0.5?255:0},${Math.random()*amp})`; g.fillRect(Math.random()*256,Math.random()*256,2,2); } const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(rep,rep); t.colorSpace=THREE.SRGBColorSpace; return t; }
let track=null; const SKY=new THREE.Color(0xa9cdee), WS={bg:scene.background,fog:scene.fog}, FOGD=new THREE.Fog(0xa9cdee,70,300);
scene.add(sun.target);
function buildTrack(){ track=new THREE.Group(); track.visible=false; scene.add(track); const {A,B,R,W}=TRK;
 const grass=mesh(new THREE.PlaneGeometry(700,700),new THREE.MeshStandardMaterial({color:0x6e9b4a,map:noiseTex('#6e9b4a',0.12,90),roughness:1}),[0,0,0],[-Math.PI/2,0,0],track,false); grass.receiveShadow=true;
 const road=mesh(ringGeo(A,B,R,W),new THREE.MeshStandardMaterial({color:0x3a3d42,map:noiseTex('#3a3d42',0.18,1),roughness:0.92}),[0,0.01,0],[0,0,0],track,false); road.receiveShadow=true;
 const white=new THREE.MeshBasicMaterial({color:0xeeeeee});
 [W/2-0.35,-(W/2-0.35)].forEach(o=>mesh(ringGeo(A+o,B+o,R+o,0.22),white,[0,0.016,0],[0,0,0],track,false));
 const path=rrShape(A,B,R), N=170, pts=path.getSpacedPoints(N); const dash=new THREE.InstancedMesh(box(2.2,0.01,0.16),white,Math.floor(N/2)); const m4=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler();
 for(let i=0,k=0;i<N;i+=2,k++){ const p=pts[i],p2=pts[(i+1)%N]; const ang=Math.atan2(p2.y-p.y,p2.x-p.x); q.setFromEuler(e.set(0,ang,0)); m4.compose(V(p.x,0.018,-p.y),q,V(1,1,1)); dash.setMatrixAt(k,m4); } track.add(dash);
 const curbPts=rrShape(A+W/2+0.4,B+W/2+0.4,R+W/2+0.4).getSpacedPoints(260); const curb=new THREE.InstancedMesh(box(1.1,0.08,0.7),new THREE.MeshStandardMaterial({roughness:0.6}),260); const cA=new THREE.Color(0xd32f2f), cB=new THREE.Color(0xffffff);
 curbPts.slice(0,260).forEach((p,i)=>{ const p2=curbPts[(i+1)%260]; q.setFromEuler(e.set(0,Math.atan2(p2.y-p.y,p2.x-p.x),0)); m4.compose(V(p.x,0.04,-p.y),q,V(1,1,1)); curb.setMatrixAt(i,m4); curb.setColorAt(i,i%2?cA:cB); }); track.add(curb);
 // خط البداية
 const ck=document.createElement('canvas'); ck.width=64; ck.height=256; const cg=ck.getContext('2d'); for(let y=0;y<8;y++) for(let x=0;x<2;x++){ cg.fillStyle=(x+y)%2?'#111':'#fff'; cg.fillRect(x*32,y*32,32,32); } const ckt=new THREE.CanvasTexture(ck);
 mesh(new THREE.PlaneGeometry(1.2,W-0.8),new THREE.MeshBasicMaterial({map:ckt}),[-40,0.02,B],[-Math.PI/2,0,0],track,false);
 // الأقماع (سلالوم) على الخط الفوق
 DRV.cones=[]; const coneM=STD(0xff6d00,0.1,0.5), band=STD(0xffffff,0.1,0.4);
 for(let i=0;i<7;i++){ const x=30-i*10, z=-B+(i%2?2.3:-2.3); const g=new THREE.Group(); g.position.set(x,0,z); track.add(g); mesh(new THREE.ConeGeometry(0.24,0.7,16),coneM,[0,0.37,0],[0,0,0],g); mesh(cyl(0.135,0.165,0.1,16,true),band,[0,0.33,0],[0,0,0],g,false); mesh(box(0.5,0.04,0.5),STD(0x222,0,0.8),[0,0.02,0],[0,0,0],g);
  DRV.cones.push({g,x,z,x0:x,z0:z,hit:false,vx:0,vz:0,rot:0}); }
 // المطبات على الخط اليمين
 const bt=document.createElement('canvas'); bt.width=256; bt.height=32; const bg=bt.getContext('2d'); for(let i=0;i<8;i++){ bg.fillStyle=i%2?'#111':'#ffc400'; bg.fillRect(i*32,0,32,32); } const btt=new THREE.CanvasTexture(bt); btt.colorSpace=THREE.SRGBColorSpace;
 btt.wrapS=THREE.RepeatWrapping; btt.repeat.set(2,1); const bumpM=new THREE.MeshStandardMaterial({map:btt,roughness:0.7}); DRV.bumps=[-8,8].map(z=>{ mesh(rbox(W-0.6,0.08,0.8,0.035),bumpM,[A,0.035,z],[0,0,0],track); return {x:A,z}; });
 // ساحة الموقف والورشة في النص
 mesh(new THREE.PlaneGeometry(34,18),new THREE.MeshStandardMaterial({color:0x44474c,roughness:0.9}),[18,0.012,0],[-Math.PI/2,0,0],track,false).receiveShadow=true;
 for(let i=0;i<6;i++) mesh(box(0.15,0.01,5),white,[6+i*3.2,0.02,-5.5],[0,0,0],track,false);
 const hall=new THREE.Group(); hall.position.set(-32,0,0); track.add(hall); mesh(box(22,7,14),STD(0x8d99a6,0.3,0.7),[0,3.5,0],[0,0,0],hall); mesh(box(9,4.6,0.2),STD(0x2b3440,0.5,0.4),[0,2.3,7.05],[0,0,0],hall,false);
 const sc=document.createElement('canvas'); sc.width=1024; sc.height=160; const sg=sc.getContext('2d'); sg.fillStyle='#0d1526'; sg.fillRect(0,0,1024,160); sg.fillStyle='#38bdf8'; sg.font='700 76px "Tajawal","Segoe UI",Tahoma,sans-serif'; sg.textAlign='center'; sg.direction='rtl'; sg.fillText('ورشة السيارات التعليمية',512,108); const stx=new THREE.CanvasTexture(sc); stx.colorSpace=THREE.SRGBColorSpace;
 mesh(new THREE.PlaneGeometry(12,1.9),new THREE.MeshBasicMaterial({map:stx}),[0,5.9,7.06],[0,0,0],hall,false);
 // شجر حول الحلبة
 const nT=90, trunk=new THREE.InstancedMesh(cyl(0.18,0.25,2,6),STD(0x6d4c41,0,0.9),nT), crown=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.6,0),STD(0x2e7d32,0,0.85),nT); let k=0, guard=0;
 while(k<nT&&guard++<3000){ const x=rnd(-150,150), z=rnd(-110,110); const d=sdRR(x,z); if(d<10&&d>-TRK.W/2-6) continue; if(Math.abs(x)<55&&Math.abs(z)<20) continue; const s=rnd(0.8,1.5); m4.compose(V(x,s,z),q.identity(),V(s,s,s)); trunk.setMatrixAt(k,m4); m4.compose(V(x,2*s+1.2*s,z),q.identity(),V(s,s*rnd(0.9,1.3),s)); crown.setMatrixAt(k,m4); k++; }
 trunk.count=crown.count=k; trunk.castShadow=crown.castShadow=true; track.add(trunk,crown); }
function resetCones(){ DRV.cones.forEach(c=>{ c.hit=false; c.x=c.x0; c.z=c.z0; c.vx=c.vz=0; c.rot=0; c.g.position.set(c.x0,0,c.z0); c.g.rotation.set(0,0,0); }); }
function enterDrive(){ if(camTw) camTw.dead=true; if(!track) buildTrack(); shop.visible=false; track.visible=true; scene.background=SKY; scene.fog=FOGD;
 if(G.lifted){ G.lifted=false; G.liftY=0; $('#bLift').classList.remove('on'); } setHood(false,true); G.hood=0; setXray(false); setInner(false); ghostGB(false); hlClear(); hl(null); stopEngine();
 Object.assign(DRV,{gear:0,ap:'P',ag:1,v:0,yaw:0,x:-46,z:TRK.B,steer:0,thr:0,brk:0,clt:0,hb:false,rpm:0,stallT:0,acc:0,L:null,snap:true,cam:0}); DRV.inp={l:0,r:0,g:0,b:0,c:0}; resetCones();
 car.position.set(DRV.x,0,DRV.z); car.rotation.set(0,0,0); controls.enabled=false; G.leverGear=0;
 document.body.classList.add('drive'); $('#drive').classList.remove('hidden'); $('#pClutch').classList.toggle('hidden',DRV.auto);
 const kb=$('#kbHelp'); if(matchMedia('(pointer:fine)').matches){ kb.classList.remove('hidden'); kb.innerHTML=`<b>W</b>/<b>↑</b> بنزين · <b>S</b>/<b>↓</b> فرامل · <b>A</b> <b>D</b> دركسون<br>${DRV.auto?'':'<b>Shift</b> كلتش · '}<b>Q</b> <b>E</b> الجير · <b>F</b> تشغيل<br><b>Space</b> هاند بريك · <b>V</b> الكاميرا · <b>H</b> بوري`; } else kb.classList.add('hidden');
 if(!LSIDE||innerHeight<520){ panelOpen=false; applySheet(); }
 resize(); renderDbar(); renderDrive(); teach(`🏁 أهلاً في <b>حلبة التدريب</b>! السيارة ${DRV.auto?'<b>أوتوماتيك</b>':'<b>عادي (قير يدوي بكلتش)</b>'}. ابدأ بالدرس الأول: شغّل السيارة صح. الدروس في القائمة ☰`,'',8000); }
function exitDrive(){ stopEngine(); if(track) track.visible=false; shop.visible=true; scene.background=WS.bg; scene.fog=WS.fog; car.position.set(0,0,0); car.rotation.set(0,0,0);
 Object.assign(G,{speed:0,speedT:0,steer:0,dir:1,bounce:0,clamp:0,throttle:0}); DRV.thr=DRV.brk=DRV.clt=0; DRV.v=0; controls.enabled=true; sun.position.set(4,8,5); sun.target.position.set(0,0,0);
 document.body.classList.remove('drive'); $('#drive').classList.add('hidden'); $('#stall').classList.remove('show'); setTimeout(resize,0); }
function torq(rpm){ return 150*(0.72+0.28*Math.sin(Math.PI*clamp((rpm-900)/5200,0,1))); }
function gearTxt(){ return DRV.auto?(DRV.ap==='D'?'D'+DRV.ag:DRV.ap):(DRV.gear===-1?'R':DRV.gear===0?'N':String(DRV.gear)); }
function driveKey(e){ const c=e.code;
 if(c==='KeyE'||c==='PageUp') shiftSeq(1); if(c==='KeyQ'||c==='PageDown') shiftSeq(-1);
 if(c==='KeyF') driveStart(); if(c==='KeyV') nextCam(); if(c==='KeyH') horn(); if(c==='Space'){ DRV.hb=!DRV.hb; renderDbar(); }
 if(!DRV.auto){ if(/^Digit[1-5]$/.test(c)) setGear(+c.slice(5)); if(c==='KeyN'||c==='Digit0') setGear(0); if(c==='KeyR') setGear(-1); } }
function grind(msg){ AU.noise(0.35,'bandpass',2600,0.35,0,3); AU.tone(160,0.3,'sawtooth',0.07); teach(msg,'bad',4000); }
function setGear(g){ if(DRV.auto||g===DRV.gear) return; AU.init();
 if(G.on&&DRV.clt<0.6&&g!==0){ grind('⚙️ <b>طقطق القير!</b> لازم تدوس الكلتش للآخر قبل ما تغيّر الجير 🦶'); return; }
 if(g===-1&&DRV.v>0.8){ grind('🚫 لا تحط ريوس والسيارة ماشية لقدام! وقّف كامل أول.'); return; }
 if(g>0&&DRV.v<-0.8){ grind('🚫 وقّف أول قبل ما تحط جير لقدام.'); return; }
 DRV.gear=g; G.leverGear=g; AU.clunk(); renderDbar(); }
function setAP(p){ if(!DRV.auto||p===DRV.ap) return; AU.init();
 if((p==='P'||p==='R')&&Math.abs(DRV.v)>1){ grind('🚫 وقّف السيارة كامل قبل ما تحط '+p); return; }
 if(DRV.ap==='P'&&DRV.brk<0.3&&G.on) teach('💡 في السيارات الحقيقية لازم تدوس الفرامل عشان تحرك العصا من P (قفل أمان).','',4000);
 DRV.ap=p; G.leverGear=p; AU.clunk(); renderDbar(); }
function shiftSeq(d){ if(DRV.auto){ const L=['P','R','N','D']; const i=L.indexOf(DRV.ap); setAP(L[clamp(i-d,0,3)]); } else { const L=[-1,0,1,2,3,4,5]; const i=L.indexOf(DRV.gear); setGear(L[clamp(i+d,0,6)]); } }
function driveStart(){ AU.init(); if(G.cranking) return; if(G.on){ stopEngine(); renderDbar(); return; }
 if(!DRV.auto&&DRV.gear!==0&&DRV.clt<0.6){ teach('🦶 دوس <b>الكلتش</b> للآخر أو حط الجير على <b>N</b> قبل التشغيل، وإلا السيارة بتنط وتطفي!','bad',5000); AU.bad(); return; }
 if(DRV.auto&&!['P','N'].includes(DRV.ap)){ teach('🅿️ حط العصا على <b>P</b> أو <b>N</b> عشان تقدر تشغل.','bad',4500); AU.bad(); return; }
 startEngine(true).then(ok=>{ if(ok){ DRV.rpm=1250; renderDbar(); teach(DRV.auto?'✅ اشتغلت! دوس الفرامل، حط <b>D</b>، وشيل رجلك من الفرامل شوي شوي.':'✅ اشتغلت! الحين: دوس الكلتش ← جير 1 ← شوية بنزين ← ارفع الكلتش <b>شوي شوي</b>.','good',6000); } }); renderDbar(); }
function stall(){ stopEngine(); DRV.stallT=0; DRV.stalls++; DRV.v*=0.55; G.bounce=0.035; AU.clunk(); AU.noise(0.5,'lowpass',180,0.4); const s=$('#stall'); s.classList.add('show'); setTimeout(()=>s.classList.remove('show'),1700);
 teach('💥 <b>طفت المكينة!</b> رفعت الكلتش بسرعة أو بدون بنزين. دوس الكلتش، شغّل، وارفع رجلك <b>شوي شوي</b> مع شوية بنزين عند نقطة التعشيق.','bad',7000); renderDbar(); }
function horn(){ AU.init(); AU.tone(415,0.45,'square',0.07); AU.tone(520,0.45,'square',0.05); }
function nextCam(){ DRV.cam=(DRV.cam+1)%3; DRV.snap=true; controls.enabled=DRV.cam===2; if(DRV.cam===2){ controls.target.copy(car.position).add(V(0,0.8,0)); } toast(['📷 كاميرا من ورا','👀 من داخل السيارة','🖐️ كاميرا حرة: لف حول السيارة'][DRV.cam]); setXray(false); }
const LESSONS=[
 {id:'start',ic:'🔑',n:'شغّل السيارة صح',m:'دوس الكلتش للآخر (أو خله على N)، واضغط زر المفتاح. شوف الـRPM يطلع ويستقر حوالي 800.',a:'خل العصا على P، دوس الفرامل، واضغط زر المفتاح.',chk:()=>G.on},
 {id:'go',ic:'🚦',n:'أول انطلاقة بدون ما تطفي',m:'دوس الكلتش ← جير 1 ← بنزين شوي (حوالي 1500 لفة) ← ارفع الكلتش <b>شوي شوي</b> لين تحس السيارة تتحرك ← ارفعه كامل. وصّل 10 كم/س.',a:'دوس الفرامل ← حط D ← شيل رجلك من الفرامل والسيارة بتزحف ← بنزين شوي. وصّل 10 كم/س.',chk:()=>G.on&&G.speed>10&&DRV.v>0},
 {id:'shift',ic:'⚙️',n:'بدّل الجيرات لين جير 3',m:'لما يوصل الـRPM حوالي 2500: دوس الكلتش ← ارفع الجير ← ارفع الكلتش وكمّل بنزين. وصّل جير 3 وسرعة 40.',a:'دوس بنزين وشوف القير الأوتوماتيك يبدل لحاله (الرقم جنب D). وصّل 40 كم/س.',chk:()=>G.speed>=40&&(DRV.auto||DRV.gear>=3)},
 {id:'stop',ic:'🛑',n:'وقّف بهدوء',m:'من سرعة فوق 30: فرمل بالتدريج، وتحت 15 كم/س دوس الكلتش عشان ما تطفي. وقّف كامل والمكينة شغالة.',a:'من سرعة فوق 30: فرمل بالتدريج لين توقف كامل والمكينة شغالة.',chk:L=>{ if(G.speed>30) L.arm=true; return L.arm&&Math.abs(DRV.v)<0.2&&G.on; }},
 {id:'bump',ic:'〰️',n:'عدّي المطبات بهدوء',m:'في الخط اليمين (بعد أول لفة) فيه مطبين أصفر وأسود. عدّهم بسرعة أقل من 20 كم/س.',chk:L=>(L.ok||0)>=2},
 {id:'slalom',ic:'🟠',n:'سلالوم بين الأقماع',m:'في الخط اللي فوق فيه 7 أقماع. امشِ بينها يمين ويسار بدون ما تضرب ولا واحد.',chk:L=>{ const onTop=Math.abs(DRV.z+TRK.B)<7; if(onTop&&DRV.x>32&&!L.in){ L.in=true; L.h0=DRV.hits; } if(L.in&&onTop&&DRV.x<-32){ if(DRV.hits===L.h0) return true; L.in=false; teach('🟠 ضربت أقماع. لف وجرب مرة ثانية!','bad',4000); resetCones(); } return false; }},
 {id:'rev',ic:'↩️',n:'الريوس (رجوع لورا)',m:'وقّف ← دوس الكلتش ← حط R ← ارفع الكلتش شوي وارجع 5 متر. دايماً شوف وراك!',a:'وقّف كامل ← حط R ← ارجع 5 متر وشوف وراك.',chk:L=>{ if(DRV.v<-0.2) L.d=(L.d||0)+(-DRV.v)*DRV.dtLast; return (L.d||0)>5; }},
 {id:'lap',ic:'🏁',n:'لفة كاملة على الحلبة',m:'كمّل لفة كاملة وارجع لخط البداية. خفف قبل المنحنيات!',chk:L=>{ const a=Math.atan2(DRV.z,DRV.x); if(L.a!=null){ let d=a-L.a; if(d>Math.PI) d-=2*Math.PI; if(d<-Math.PI) d+=2*Math.PI; L.s=(L.s||0)+d; } L.a=a; return Math.abs(L.s||0)>Math.PI*2; }}];
function startLesson(id){ const L=LESSONS.find(x=>x.id===id); if(!L) return; DRV.L={id,ok:0}; AU.click(); teach(`${L.ic} <b>${L.n}</b>: ${DRV.auto&&L.a?L.a:L.m}`,'',12000); if(!LSIDE||innerHeight<520){ panelOpen=false; applySheet(); } renderDrive(); }
function lessonDone(){ const L=LESSONS.find(x=>x.id===DRV.L.id); DRV.done[L.id]=true; store.set('ws_drv',DRV.done); DRV.L=null; AU.ok(); addPts(15); teach(`✅ كفو! خلصت درس «<b>${L.n}</b>» (+15 نقطة). ${(()=>{ const nx=LESSONS.find(x=>!DRV.done[x.id]); return nx?`الدرس الجاي: ${nx.ic} ${nx.n}`:'خلصت كل الدروس 🏆'; })()}`,'good',7000); renderDrive(); }
function setTrans(auto){ DRV.auto=auto; store.set('ws_auto',auto); DRV.gear=0; DRV.ap='P'; DRV.clt=0; G.leverGear=0; if(mode==='drive'){ if(G.on) stopEngine(); $('#pClutch').classList.toggle('hidden',auto); renderDbar(); renderDrive(); const kb=$('#kbHelp'); if(!kb.classList.contains('hidden')) enterDriveKb(); teach(auto?'🅰️ صارت <b>أوتوماتيك</b>: P وقوف · R ريوس · N فاضي · D سواقة. ما فيه كلتش.':'⚙️ صارت <b>عادي</b>: فيه كلتش و5 جيرات وريوس.','',5000); } }
function enterDriveKb(){ $('#kbHelp').innerHTML=`<b>W</b>/<b>↑</b> بنزين · <b>S</b>/<b>↓</b> فرامل · <b>A</b> <b>D</b> دركسون<br>${DRV.auto?'':'<b>Shift</b> كلتش · '}<b>Q</b> <b>E</b> الجير · <b>F</b> تشغيل<br><b>Space</b> هاند بريك · <b>V</b> الكاميرا · <b>H</b> بوري`; }
function renderDbar(){ $('#dbar').innerHTML=`<button data-d="key" class="${G.on||G.cranking?'on':''}" title="تشغيل / إطفاء"><i data-lucide="key-round"></i></button><button data-d="gd" title="جير لتحت"><i data-lucide="chevron-down"></i></button><button data-d="gu" title="جير لفوق"><i data-lucide="chevron-up"></i></button><button data-d="hb" class="${DRV.hb?'on':''}">هاند</button><button data-d="cam" title="الكاميرا"><i data-lucide="video"></i></button><button data-d="horn" title="بوري"><i data-lucide="megaphone"></i></button><button data-d="exit" title="رجوع للورشة"><i data-lucide="log-out"></i></button>`; icons(); $('#dGear').textContent=gearTxt(); $('#dMode').textContent=DRV.auto?'أوتوماتيك':'عادي'; }
$('#dbar').onclick=e=>{ const b=e.target.closest('[data-d]'); if(!b) return; AU.init(); const d=b.dataset.d;
 if(d==='key') driveStart(); if(d==='gu') shiftSeq(1); if(d==='gd') shiftSeq(-1); if(d==='hb'){ DRV.hb=!DRV.hb; AU.ratchet(3); renderDbar(); } if(d==='cam') nextCam(); if(d==='horn') horn(); if(d==='exit') setMode('learn'); };
[['pLeft','l'],['pRight','r'],['pGas','g'],['pBrake','b'],['pClutch','c']].forEach(([id,k])=>{ const el=$('#'+id); const on=e=>{ e.preventDefault(); AU.init(); DRV.inp[k]=1; el.classList.add('on'); try{ el.setPointerCapture(e.pointerId); }catch(_){} }; const off=()=>{ DRV.inp[k]=0; el.classList.remove('on'); };
 el.addEventListener('pointerdown',on); el.addEventListener('pointerup',off); el.addEventListener('pointercancel',off); el.addEventListener('lostpointercapture',off); });
['#drive','#walk'].forEach(s=>$(s).addEventListener('contextmenu',e=>e.preventDefault()));
function renderDrive(){ const L=DRV.L&&LESSONS.find(x=>x.id===DRV.L.id); const nd=LESSONS.filter(x=>DRV.done[x.id]).length;
 body.innerHTML=`<div class="h2"><b>🏁 حلبة التدريب</b><span class="pill">${nd}/${LESSONS.length} دروس</span></div>
 <div class="seg"><button class="${DRV.auto?'':'on'}" data-a="trM">⚙️ عادي (كلتش)</button><button class="${DRV.auto?'on':''}" data-a="trA">🅰️ أوتوماتيك</button></div>
 ${L?`<div class="goal"><i>${L.ic} الدرس الحالي</i>${DRV.auto&&L.a?L.a:L.m}</div>`:''}
 <div class="ecu" id="dExplain">…</div>
 <div class="dstat"><div><b id="dsOdo">0</b>متر</div><div><b id="dsHit">0</b>أقماع ضربتها</div><div><b id="dsSt">0</b>مرات طفت</div></div>
 <div class="h2" style="margin-top:10px"><b>👨‍🏫 دروس السواقة</b></div>
 ${LESSONS.map(x=>`<button class="lesson ${L&&L.id===x.id?'on':''}" data-ls="${x.id}"><span class="ic">${x.ic}</span><div><b>${x.n}</b><small>${DRV.done[x.id]?'✅ خلصته':'اضغط وابدأ'}</small></div></button>`).join('')}
 <div class="card"><b>🎮 التحكم</b><ul class="ls"><li>الجوال: أزرار يسار ويمين للدركسون، وتحت يمين: ${DRV.auto?'':'كلتش و'}فرامل وبنزين</li><li>فوق: مفتاح التشغيل، الجير لتحت ولفوق، الهاند بريك، الكاميرا</li><li>الكمبيوتر: W A S D أو الأسهم${DRV.auto?'':'، Shift للكلتش'}، Q و E للجير، F تشغيل، V كاميرا</li></ul></div>
 <div class="note">💡 الحركة والأرقام تقريبية للتعليم، بس الفكرة نفسها: الكلتش يفصل المكينة عن القير، والجير يغيّر النسبة بين لف المكينة ولف الكفرات.</div>
 <div class="btns"><button class="btn sec wide" data-a="exitDrive">🔧 رجوع للورشة</button></div>`; }
function driveExplain(e,ratio){ if(!G.on) return G.cranking?'🔑 السلف يلف الحذافة… المكينة تشتغل.':'⏹️ المكينة طافية. اضغط زر المفتاح عشان تشغلها.';
 if(DRV.auto){ if(DRV.ap==='P') return '🅿️ <b>P</b>: القير مقفول بقفل يمسك الكفرات. المكينة تلف بس السيارة ما تتحرك.'; if(DRV.ap==='N') return '⭕ <b>N</b>: القير فاضي، المكينة ما توصل للكفرات.'; if(DRV.ap==='R') return '↩️ <b>R</b>: جير الريوس، الكفرات تلف لورا.'; return `🅳 <b>D</b>: القير يبدّل لحاله، الحين على جير <b>${DRV.ag}</b> (نسبة ${GR[DRV.ag]}:1). بدل الكلتش فيه <b>محوّل عزم</b> (تورك كونفرتر) يخلي السيارة تزحف وهي واقفة.`; }
 if(DRV.gear===0) return '⭕ الجير على <b>N</b>: المكينة تلف، بس القير فاضي وما توصل الحركة للكفرات.';
 const g=DRV.gear===-1?'الريوس':'جير '+DRV.gear; if(e<0.05) return `🦶 <b>الكلتش مدعوس</b>: الحذافة تلف مع المكينة، والديسك واقف = المكينة منفصلة عن القير. (${g})`;
 if(e<0.9) return `⚡ <b>نقطة التعشيق</b>: الديسك يحتك في الحذافة ويبدأ يلف معها (زحلقة). ارفع رجلك شوي شوي وعطها بنزين! (${g})`;
 return `🔗 <b>الكلتش مرفوع</b>: الحذافة والديسك والقير يلفون مع بعض. ${g}: المكينة تلف ${Math.abs(ratio*FD).toFixed(1)} مرة لكل لفة كفر.`; }
function drawSpeedo(){ const c=$('#spdC'); if(!c) return; const g=c.getContext('2d'), W=236, cx=118, cy=124, R=96; g.clearRect(0,0,W,W); const a0=Math.PI*0.75, a1=Math.PI*2.25, kmh=G.speed, f=clamp(kmh/180,0,1);
 g.lineCap='round'; g.lineWidth=12; g.strokeStyle='#1e293b'; g.beginPath(); g.arc(cx,cy,R,a0,a1); g.stroke(); const gr=g.createLinearGradient(0,0,W,0); gr.addColorStop(0,'#38bdf8'); gr.addColorStop(1,'#e11d48'); g.strokeStyle=gr; g.beginPath(); g.arc(cx,cy,R,a0,a0+(a1-a0)*f); g.stroke();
 const rf=clamp((G.on?G.rpm:0)/7000,0,1); g.lineWidth=6; g.strokeStyle='#1e293b'; g.beginPath(); g.arc(cx,cy,R-20,a0,a1); g.stroke(); g.strokeStyle=rf>0.86?'#ef4444':'#fbbf24'; g.beginPath(); g.arc(cx,cy,R-20,a0,a0+(a1-a0)*rf); g.stroke();
 g.fillStyle='#fff'; g.textAlign='center'; g.font='700 54px "Segoe UI",Tahoma,sans-serif'; g.fillText(Math.round(kmh),cx,cy+12); g.font='600 17px "Segoe UI",Tahoma,sans-serif'; g.fillStyle='#94a3b8'; g.fillText('km/h',cx,cy+38); g.fillStyle='#fbbf24'; g.fillText(Math.round(G.on?G.rpm:0)+' rpm',cx,cy+62); }
function updDrive(dt,t){ DRV.dtLast=dt; const I=DRV.inp, K=KEYS, sc=cfg.scale, r=0.34*sc, Lw=(1.35-cfg.RX)*sc;
 const tg=(I.g||K.KeyW||K.ArrowUp)?1:0, tb=(I.b||K.KeyS||K.ArrowDown)?1:0, tc=DRV.auto?0:((I.c||K.ShiftLeft||K.ShiftRight||K.KeyC)?1:0), st=((I.l||K.KeyA||K.ArrowLeft)?1:0)-((I.r||K.KeyD||K.ArrowRight)?1:0);
 DRV.thr+=(tg-DRV.thr)*Math.min(1,dt*(tg>DRV.thr?4:8)); DRV.brk+=(tb-DRV.brk)*Math.min(1,dt*6); DRV.clt+=(tc-DRV.clt)*Math.min(1,dt*(tc>DRV.clt?9:1.2)); if(DRV.clt<0.003) DRV.clt=0;
 const maxS=0.6/(1+Math.abs(DRV.v)/12); DRV.steer+=(st*maxS-DRV.steer)*Math.min(1,dt*3.5);
 let ratio=0, e=0, F=0; const wheelRpm=DRV.v/r*60/(2*Math.PI); let rpm=DRV.rpm;
 if(DRV.auto){ if(DRV.ap==='D'){ const k=Math.abs(DRV.v)*3.6, up=[0,16,32,52,76], dn=[0,11,26,44,68]; if(DRV.ag<5&&k>up[DRV.ag]) DRV.ag++; else if(DRV.ag>1&&k<dn[DRV.ag-1]) DRV.ag--; ratio=GR[DRV.ag]; } else if(DRV.ap==='R') ratio=GR[-1]; else ratio=0; }
 else ratio=GR[DRV.gear];
 const lock=Math.abs(wheelRpm*ratio*FD);
 if(G.on){ const thrEff=rpm>6400?0:DRV.thr; const free=800+DRV.thr*5600;
  if(DRV.auto){ if(ratio===0){ e=0; rpm+=(Math.min(free,4200)-rpm)*Math.min(1,dt*4); }
   else { e=1; const stallR=850+DRV.thr*2100, k=clamp(Math.abs(DRV.v)*3.6/22,0,1); rpm+=(Math.max(lock,stallR*(1-k)+lock*k)-rpm)*Math.min(1,dt*6); const Te=torq(rpm)*thrEff+26-(DRV.thr<0.05?0.008*rpm:0); F=Te*ratio*FD*0.88/r*(DRV.brk>0.2&&Math.abs(DRV.v)<0.3?0:1); } }
  else { e=ratio===0?0:clamp(1-DRV.clt*1.35,0,1);
   if(e<=0.02) rpm+=(free-rpm)*Math.min(1,dt*(DRV.thr>0.05?4:2.5));
   else { const want=free+(lock-free)*Math.min(1,e*1.15); rpm+=(want-rpm)*Math.min(1,dt*(3+e*10));
    if(e>0.85&&lock<450&&!(DRV.thr>0.15&&e<0.97)) DRV.stallT+=dt; else DRV.stallT=Math.max(0,DRV.stallT-dt*2);
    if(rpm<430) DRV.stallT+=dt*2;
    const Te=(torq(rpm)*thrEff+(rpm<1150?22:0)-(DRV.thr<0.05?0.012*rpm:0))*Math.min(1,e*1.3); F=Te*ratio*FD*0.9/r; } }
  rpm=clamp(rpm,0,6700); DRV.rpm=rpm; if(DRV.stallT>0.6) stall(); }
 else { DRV.rpm=0; if(!DRV.auto&&ratio!==0&&DRV.clt<0.4&&Math.abs(DRV.v)>0.5) F=-Math.sign(DRV.v)*900; }
 const sd=sdRR(DRV.x,DRV.z), off=Math.abs(sd)>TRK.W/2+0.6; if(off&&!DRV.off&&Math.abs(DRV.v)>3) teach('🌱 طلعت من الطريق! رجع للإسفلت وخفف.','bad',3000); DRV.off=off;
 const sgn=Math.sign(DRV.v); let res=sgn*(170+(off?650:0))+0.42*DRV.v*Math.abs(DRV.v)+(off?2.5*DRV.v:0); if(Math.abs(DRV.v)<0.05&&Math.abs(F)<200){ res=0; F=0; DRV.v=0; }
 if(DRV.auto&&DRV.ap==='P'){ F=0; DRV.v*=Math.pow(0.02,dt); }
 const acc=(F-res)/MASS; let nv=DRV.v+acc*dt; const Fb=DRV.brk*11000*(DEMO?DEMO.padEff():1)+(DRV.hb?5000:0); const dec=Fb/MASS*dt; if(Fb>0){ if(Math.abs(nv)<=dec) nv=0; else nv-=Math.sign(nv)*dec; }
 if(DRV.hb&&DRV.thr>0.5&&G.on&&Math.abs(nv)<0.2&&!(DRV.L&&DRV.L.hbWarn)){ teach('✋ الهاند بريك مرفوع! نزّله قبل ما تمشي.','bad',3000); if(DRV.L) DRV.L.hbWarn=true; }
 DRV.acc+=((nv-DRV.v)/Math.max(dt,1e-4)-DRV.acc)*Math.min(1,dt*5); DRV.v=clamp(nv,-12,62);
 const yr=DRV.v/Lw*Math.tan(DRV.steer); DRV.yaw+=yr*dt; const px=DRV.x, pz=DRV.z; DRV.x+=Math.cos(DRV.yaw)*DRV.v*dt; DRV.z+=-Math.sin(DRV.yaw)*DRV.v*dt;
 if(Math.abs(DRV.x)>300||Math.abs(DRV.z)>300){ DRV.x=clamp(DRV.x,-300,300); DRV.z=clamp(DRV.z,-300,300); DRV.v=0; }
 DRV.odo+=Math.abs(DRV.v)*dt;
 // الأقماع
 const cy=Math.cos(DRV.yaw), sy=Math.sin(DRV.yaw), hl=2.45*sc+0.25, hw=0.92*sc+0.25;
 DRV.cones.forEach(c=>{ if(c.hit){ if(c.rot<Math.PI/2){ c.x+=c.vx*dt; c.z+=c.vz*dt; c.vx*=0.94; c.vz*=0.94; c.rot=Math.min(Math.PI/2,c.rot+dt*5); c.g.position.set(c.x,0,c.z); c.g.rotation.set(0,c.ry||0,0); c.g.rotateZ(c.rot); } return; }
  const dx=c.x-DRV.x, dz=c.z-DRV.z; const f=dx*cy-dz*sy, s=dx*sy+dz*cy; if(Math.abs(f)<hl&&Math.abs(s)<hw){ c.hit=true; c.vx=cy*DRV.v*0.9; c.vz=-sy*DRV.v*0.9; c.ry=-DRV.yaw; DRV.hits++; DRV.v*=0.96; AU.clunk(); teach('🟠 ضربت قمع! خفف وامشِ بينهم بهدوء.','bad',2500); } });
 // المطبات
 DRV.bumps.forEach(b=>{ if(Math.abs(DRV.x-b.x)<TRK.W/2&&Math.sign(pz-b.z)!==Math.sign(DRV.z-b.z)){ const k=Math.abs(DRV.v)*3.6; AU.clunk(); setTimeout(()=>AU.clunk(),180); if(k>22){ G.bounce=0.1; teach(`〰️ مطب بسرعة ${Math.round(k)}! كذا تخرب المساعدات والمقصات. خفف تحت 20.`,'bad',4000); if(DRV.L&&DRV.L.id==='bump') DRV.L.ok=0; } else { G.bounce=0.035; if(DRV.L&&DRV.L.id==='bump'){ DRV.L.ok=(DRV.L.ok||0)+1; toast(`✔️ مطب ${DRV.L.ok}/2 بهدوء`); } } } });
 car.position.x=DRV.x; car.position.z=DRV.z; car.rotation.set(0,DRV.yaw,0); car.rotateZ(clamp(DRV.acc*0.004,-0.035,0.03)); car.rotateX(clamp(-yr*DRV.v*0.0025,-0.03,0.03));
 Object.assign(G,{speed:Math.abs(DRV.v)*3.6,dir:DRV.v<0?-1:1,steer:DRV.steer,throttle:DRV.thr,clamp:DRV.brk>0.1?1:0,leverGear:DRV.auto?DRV.ap:DRV.gear}); G.speedT=G.speed; if(G.on){ G.rpmT=DRV.rpm; G.rpm=DRV.rpm; }
 // الكاميرا
 const cp=car.position, fw=V(cy,0,-sy);
 if(DRV.cam===0){ const want=cp.clone().addScaledVector(fw,(LSIDE?-7.2:-5.4)*sc).add(V(0,(LSIDE?2.5:2.3)*sc,0)); if(DRV.snap){ camera.position.copy(want); DRV.snap=false; } else camera.position.lerp(want,1-Math.exp(-dt*4)); camera.lookAt(cp.x+fw.x*2.5,cp.y+0.9*sc,cp.z+fw.z*2.5); }
 else if(DRV.cam===1){ camera.position.copy(car.localToWorld(V(-0.2,1.2,-0.4))); camera.lookAt(car.localToWorld(V(8,0.95,-0.4+DRV.steer*1.5))); DRV.snap=false; }
 else { const d=cp.clone().sub(DRV.lp); if(!DRV.snap){ camera.position.add(d); controls.target.add(d); } DRV.snap=false; }
 DRV.lp.copy(cp); sun.position.set(cp.x+6,12,cp.z+7); sun.target.position.set(cp.x,0,cp.z);
 // الدروس والعدادات
 if(DRV.L){ const L=LESSONS.find(x=>x.id===DRV.L.id); if(L&&L.chk(DRV.L)) lessonDone(); }
 DRV.hud+=dt; if(DRV.hud>0.066){ DRV.hud=0; drawSpeedo(); $('#dGear').textContent=gearTxt(); }
 DRV.ex+=dt; if(DRV.ex>0.3){ DRV.ex=0; const ex=$('#dExplain'); if(ex){ const h=driveExplain(e,ratio); if(ex.dataset.h!==h){ ex.dataset.h=h; ex.innerHTML=h; } const o=$('#dsOdo'); if(o){ o.textContent=Math.round(DRV.odo); $('#dsHit').textContent=DRV.hits; $('#dsSt').textContent=DRV.stalls; } } const kb=$('#dbar [data-d="key"]'); if(kb) kb.classList.toggle('on',G.on||G.cranking); } }

/* =================== المشي بمنظور الشخص الأول (v5 — المرحلة 2) =================== */
// جاذبية + درج + انحناء + قفز + تصادم + التفات بالماوس/السحب + زر تفاعل واحد سياقي
const WALK={on:false,yaw:0,pitch:0,joy:{x:0,y:0},up:0,drag:null,feet:0,vy:0,ground:true,crouch:0,crouchBtn:false,vx:0,vz:0,bob:0,stepT:0,fly:false,target:null,
 sens:store.get('ws_sens',1), inv:store.get('ws_inv',false), panelWas:null, firstAuto:false};
const EYE=1.65, EYE_C=1.0, GRAV=9.81, STEP_UP=0.4;
const isFine=()=>matchMedia('(hover:hover) and (pointer:fine)').matches;
function standsUnder(){ if(!car) return 0; const s=cfg.scale; return ITEMS.items.filter(it=>it.type==='jackStand'&&it.mesh.position.x>-2.3*s&&it.mesh.position.x<2.05*s&&Math.abs(it.mesh.position.z)<0.9*s).length; }
function carCollider(){ if(!car||mode==='drive'||!car.visible) return null; const s=cfg.scale; const blockUnder=G.liftY>0.3&&standsUnder()<2; return {x0:-2.45*s,x1:2.2*s,z0:-0.95*s,z1:0.95*s,y0:blockUnder?0:G.liftY+0.14,y1:G.liftY+1.5*s,under:blockUnder}; }
function eyeH(){ return EYE-(EYE-EYE_C)*WALK.crouch; }
function walkOn(){ if(mode==='drive'||WALK.on) return; if(camTw) camTw.dead=true; const d=controls.target.clone().sub(camera.position).normalize(); WALK.yaw=Math.atan2(-d.x,-d.z); WALK.pitch=clamp(Math.asin(clamp(d.y,-1,1)),-0.6,0.6); WALK.on=true; controls.enabled=false;
 WALK.panelWas=panelOpen; if(panelOpen){ panelOpen=false; applySheet(); }
 if(sel||hlS){ sel=null; hl(null); if(mode==='learn') renderLearn(); }   // المشي يلغي تحديد الحساس (وترجع النسخة المدمجة الخفيفة)
 document.body.classList.add('walk'); $('#walk').classList.remove('hidden'); icons(); AU.click(); resize();
 // لو الكاميرا برا المبنى أو عالية، نبدأ من جنب السيارة
 const p=camera.position, z=WORLD.zoneAt(p.x,p.z).id; WALK.fly=false; WALK.vy=0; WALK.vx=WALK.vz=0; WALK.crouch=0;
 if(z==='out'||p.y>4){ placeAt('start'); } else { WALK.feet=WORLD.groundAt(p.x,p.z); }
 teach(isFine()?'🚶 <b>المشي</b>: <b>W A S D</b> تمشي · اضغط على الشاشة عشان تلتفت بالماوس (Esc يطلعك) · <b>Shift</b> جري · <b>C</b> انحناء · <b>Space</b> قفز · <b>E</b> أو الضغط = تفاعل':'🚶 <b>المشي</b>: العصا اليسار تمشيك (دزّها للآخر = جري) · اسحب على الشاشة عشان تلتفت · زر ✋ يتفاعل مع اللي قدامك · زر ⬇ انحناء','',8000); }
function walkOff(){ if(!WALK.on) return; WALK.on=false; WALK.drag=null; if(document.pointerLockElement===canvas) document.exitPointerLock();
 const cp=Math.cos(WALK.pitch); const f=V(-Math.sin(WALK.yaw)*cp,Math.sin(WALK.pitch),-Math.cos(WALK.yaw)*cp); controls.target.copy(camera.position).addScaledVector(f,1.4); controls.enabled=true; controls.update();
 document.body.classList.remove('walk'); $('#walk').classList.add('hidden'); WALK.joy.x=WALK.joy.y=0; WALK.up=0; WALK.target=null; setPrompt(null);
 if(WALK.panelWas&&!panelOpen&&LSIDE){ panelOpen=true; applySheet(); } resize(); }
function placeAt(id){ const sp=WORLD.spawns[id]; if(!sp) return false; WALK.fly=id==='aerial'; const g=WORLD.groundAt(sp.p[0],sp.p[2]);
 camera.position.set(sp.p[0],WALK.fly?sp.p[1]:g+EYE,sp.p[2]); WALK.feet=WALK.fly?sp.p[1]-EYE:g; WALK.vy=0; WALK.vx=WALK.vz=0; WALK.crouch=0; WALK.yaw=sp.yaw; WALK.pitch=sp.pitch||0; camera.rotation.set(WALK.pitch,WALK.yaw,0,'YXZ'); return true; }
const tmpP=V();
function updWalk(dt){ const K=KEYS; dt=Math.min(dt,0.05);
 if(K.ArrowLeft) WALK.yaw+=dt*1.8; if(K.ArrowRight) WALK.yaw-=dt*1.8;
 let wantC=(K.KeyC||K.ControlLeft||WALK.crouchBtn)?1:0; { const cc0=carCollider(); if(!wantC&&cc0&&underCar()&&cc0.y0<WALK.feet+EYE+0.12) wantC=1; } WALK.crouch+=(wantC-WALK.crouch)*Math.min(1,dt*8);   // ما تقدر توقف وفوقك السيارة
 const jm=Math.hypot(WALK.joy.x,WALK.joy.y), run=(K.ShiftLeft||K.ShiftRight||jm>0.93)&&WALK.crouch<0.5;
 const sp=WALK.fly?6:WALK.crouch>0.5?0.9:run?3.6:1.6;
 let fwd=((K.KeyW||K.ArrowUp)?1:0)-((K.KeyS||K.ArrowDown)?1:0)-WALK.joy.y, side=((K.KeyD)?1:0)-((K.KeyA)?1:0)+WALK.joy.x; const m=Math.hypot(fwd,side); if(m>1){ fwd/=m; side/=m; }
 const s=Math.sin(WALK.yaw), c=Math.cos(WALK.yaw), dvx=(-s*fwd+c*side)*sp, dvz=(-c*fwd-s*side)*sp, acc=WALK.ground||WALK.fly?10:2.5;
 WALK.vx+=(dvx-WALK.vx)*Math.min(1,dt*acc); WALK.vz+=(dvz-WALK.vz)*Math.min(1,dt*acc);
 const p=camera.position, eh=eyeH(), ox=p.x, oz=p.z;
 tmpP.set(p.x+WALK.vx*dt, WALK.feet+eh, p.z+WALK.vz*dt); const cc=carCollider(); const tx=tmpP.x, tz=tmpP.z; WORLD.collide(tmpP,0.28,eh,cc?[cc]:null);
 if(cc&&cc.under&&(Math.abs(tmpP.x-tx)>1e-4||Math.abs(tmpP.z-tz)>1e-4)&&tx>cc.x0-0.28&&tx<cc.x1+0.28&&tz>cc.z0-0.28&&tz<cc.z1+0.28&&performance.now()-(WALK.standWarn||0)>5000){ WALK.standWarn=performance.now(); teach('🚫 السيارة مرفوعة! حط <b>سنادتين</b> تحتها قبل ما تنزل تحتها (الرافعة لحالها ما تكفي للأمان).','bad',5000); AU.bad(); }
 // حافة عالية (مثل طلعة الحفرة) ما تنطلع إلا بالدرج
 if(!WALK.fly&&WORLD.groundAt(tmpP.x,tmpP.z)-WALK.feet>STEP_UP){ tmpP.x=ox; tmpP.z=oz; WALK.vx=WALK.vz=0; }
 p.x=tmpP.x; p.z=tmpP.z;
 const g=WORLD.groundAt(p.x,p.z), ceil=WORLD.ceilAt(p.x,p.z);
 if(WALK.fly){ const up=((K.KeyE||K.PageUp)?1:0)-((K.KeyQ||K.PageDown)?1:0)+WALK.up; WALK.feet=Math.max(g,WALK.feet+up*sp*0.7*dt); WALK.ground=WALK.feet<=g+0.001; }
 else {
  if(K.Space&&WALK.ground&&WALK.crouch<0.5){ WALK.vy=3.4; WALK.ground=false; }
  const wasG=WALK.ground;
  if(wasG&&WALK.vy<=0&&WALK.feet-g>0&&WALK.feet-g<0.3) WALK.feet=g;   // نزول الدرج بسلاسة
  if(WALK.feet>g+0.0005||WALK.vy>0){ WALK.vy-=GRAV*dt; WALK.feet+=WALK.vy*dt; WALK.ground=false; }
  if(WALK.feet<=g){ if(!wasG&&WALK.vy<-3.5){ AU.clunk(); } if(!wasG&&WALK.vy<-5) teach('⚠️ طحت! انتبه للحفرة، انزلها بالدرج.','bad',3000); WALK.feet=g; WALK.vy=0; WALK.ground=true; } }
 if(WALK.feet+eh>ceil-0.1){ WALK.feet=ceil-0.1-eh; WALK.vy=Math.min(WALK.vy,0); }
 // اهتزاز الرأس + صوت الخطوات
 const hs=Math.hypot(WALK.vx,WALK.vz); let bobY=0;
 if(WALK.ground&&!WALK.fly&&hs>0.3){ WALK.bob+=dt*hs*3.4; const prev=WALK.stepT; WALK.stepT=Math.floor(WALK.bob/Math.PI); if(WALK.stepT!==prev) stepSound(); bobY=Math.abs(Math.sin(WALK.bob))*0.035*Math.min(1,hs/2)-0.017; }
 p.y=WALK.feet+eh+bobY; camera.rotation.set(WALK.pitch,WALK.yaw,0,'YXZ');
 WALK.target=findTarget(); setPrompt(WALK.target); }
function stepSound(){ if(!AU.ctx) return; const z=WORLD.zoneAt(camera.position.x,camera.position.z).id, onStairs=z==='pit'&&WALK.feet<-0.05&&camera.position.x<WORLD.PIT.x0;
 if(onStairs){ AU.noise(0.05,'bandpass',2200,0.09,0,4); AU.tone(900,0.03,'square',0.012); }
 else if(z==='prayer') AU.noise(0.07,'lowpass',260,0.05);
 else if(z==='yard') AU.noise(0.08,'bandpass',rnd(600,900),0.07,0,1.2);
 else if(z==='bath') AU.noise(0.05,'bandpass',rnd(1300,1700),0.08,0,2.5);
 else AU.noise(0.06,'bandpass',rnd(700,1000),0.08,0,1.6); }
/* ---- التفاعل السياقي (زر واحد) ---- */
const fwdV=V(), dirV=V();
const INTER=[
 ...WORLD.switches.map((p,i)=>({id:'door'+i,p,r:1.8,label:()=>(WORLD.doors[i].target?'سكّر':'افتح')+' البوابة '+'١٢٣'[i],act:()=>{ const o=!WORLD.doors[i].target; WORLD.setDoor(i,o); AU.click(); AU.lift(2.6); toast(o?'🔼 البوابة تنفتح':'🔽 البوابة تتسكّر'); }})),
 {id:'lift',p:WORLD.liftSwitch,r:1.8,label:()=>G.lifted?'نزّل السيارة':'ارفع السيارة',act:()=>{ if(G.lifted&&(PARTS.wFR?.out||PARTS.wRR?.out)){ teach('🚫 ركّب الكفرات قبل ما تنزّل السيارة!','bad',4000); AU.bad(); return; } if(G.lifted&&underCar()){ teach('🚫 ابعد من تحت السيارة قبل ما تنزّلها!','bad',3500); AU.bad(); return; } AU.click(); setLift(!G.lifted); }},
 {id:'hood',get p(){ return V(2.05*cfg.scale,0.95+G.liftY,0); },r:1.7,ok:()=>!G.lifted&&car&&car.visible,label:()=>G.hoodT>0.5?'سكّر الكبوت':'افتح الكبوت',act:()=>{ setHood(!(G.hoodT>0.5)); }},
 ...WORLD.roomDoors.map(d=>({id:'rd_'+d.id,p:d.pos,r:1.8,label:()=>(d.target?'سكّر ':'افتح ')+d.name,act:()=>{ WORLD.setRoomDoor(d.id,!d.target); AU.noise(0.25,'bandpass',d.target?500:300,0.12,0,2); if(!d.target) AU.clunk(); }})),
 {id:'stall',get p(){ return WORLD.stall.pos; },r:1.6,label:()=>WORLD.stall.target?'سكّر الباب':'افتح الباب',act:()=>{ WORLD.toggleStall(); AU.clunk(); }},
];
function underCar(){ const cc=carCollider(); if(!cc) return false; const p=camera.position; return p.x>cc.x0-0.2&&p.x<cc.x1+0.2&&p.z>cc.z0-0.2&&p.z<cc.z1+0.2; }
const T_ITEM={id:'item',it:null,label(){ return 'خذ '+ITEMS.nameOf(this.it)+(this.it.count>1?' ×'+this.it.count:''); },act(){ const r=ITEMS.pickUp(this.it); if(!r.ok){ teach('🎒 الشنطة مليانة! حط غرض قبل (اختار خانة واضغط حط).','bad',3500); AU.bad(); return; } AU.tone(880,0.06,'sine',0.08); AU.tone(1320,0.06,'sine',0.06,0.05); renderHotbar(); }};
const T_PLACE={id:'place',label(){ const h=ITEMS.held(); return 'حط '+ITEMS.nameOf(h); },act(){ const r=ITEMS.placeHeld(); if(r.ok){ AU.clunk(); renderHotbar(); } }};
let lastTDot=0;
function findTarget(){ const mt=MECH?MECH.target():null; const ms=MEAS&&MEAS.target(); if(ms) return ms;   // أداة قياس بيدك وتأشر على قطعة تنقاس if(mt&&(MECH.S.seq||['benchPut','install'].includes(mt.kind))) return mt;
 const t=findTarget0(), td=lastTDot; const it=ITEMS.targetItem();
 if(mt){ const itD=it?it.mesh.position.distanceTo(camera.position):9; if(!it||itD>MECH.hitDist+0.05) return mt; }
 if(it&&(!t||ITEMS.lastDot>td)){ T_ITEM.it=it; return T_ITEM; } if(t) return t; if(ITEMS.held()&&!ITEMS.S.hidden) return T_PLACE; return null; }
function findTarget0(){ camera.getWorldDirection(fwdV); let best=null, bs=-9;
 for(const it of INTER){ if(it.ok&&!it.ok()) continue; const p=it.p; dirV.copy(p).sub(camera.position); const d=dirV.length(); if(d>it.r) continue; dirV.divideScalar(d||1); const dot=fwdV.dot(dirV); if(dot<0.55) continue; const sc=dot-d*0.02; if(sc>bs){ bs=sc; best=it; lastTDot=dot; } }
 return best; }
function interact(){ const t=WALK.on?(WALK.target=findTarget()):WALK.target; if(!t) return false;   // الهدف يتحسب لحظة الضغط (مو من إطار قديم)
 AU.init(); t.act(); setTimeout(()=>setPrompt(WALK.target,true),60); return t.id; }
let promptTxt='';
function setPrompt(t,force){ const txt=t?t.label():''; if(txt===promptTxt&&!force) return; promptTxt=txt; const el=$('#wPrompt'), b=$('#wAct'); if(el){ el.innerHTML=txt?`<b>${isFine()?'E':'✋'}</b> ${txt}`:''; el.classList.toggle('show',!!txt); } if(b){ b.classList.toggle('on',!!txt); const l=b.querySelector('small'); if(l) l.textContent=txt||'تفاعل'; } }
/* ---- فحص آلي للتداخل (المرحلة 2.5) ---- */
const _ab=new THREE.Box3(), _ray=new THREE.Raycaster(), _down=new THREE.Vector3(0,-1,0);
function boxHitsCol(b,c,m=0.01){ return b.max.x>c.x0+m&&b.min.x<c.x1-m&&b.max.z>c.z0+m&&b.min.z<c.z1-m&&b.max.y>c.y0+m&&b.min.y<c.y1-m; }
function visibleBox(root){ const b=new THREE.Box3(); root.updateMatrixWorld(true); root.traverse(o=>{ if(o.isMesh&&isVis(o)&&!o.userData.isHL){ o.geometry.computeBoundingBox(); b.union(_ab.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); } }); return b; }
function auditScene(){ const issues=[], info={}; const cols=WORLD.colliders.filter(c=>!c.off);
 // 1) السيارة مع الجدران والأثاث + ما تطفو (العجلات على الأرض)
 if(car){ const cb=visibleBox(car); info.car={id:cfg.id,min:cb.min.toArray().map(v=>+v.toFixed(3)),max:cb.max.toArray().map(v=>+v.toFixed(3))};
  cols.forEach(c=>{ if(boxHitsCol(cb,c)) issues.push({type:'car-vs-'+(c.wall?'wall':c.door?'door':'object'),col:[c.x0,c.x1,c.z0,c.z1,c.y0,c.y1].map(v=>+v.toFixed(2))}); });
  if(!G.lifted&&(cb.min.y<-0.03||cb.min.y>0.06)) issues.push({type:cb.min.y>0?'car-floating':'car-sunk',minY:+cb.min.y.toFixed(3)}); }
 // 2) الأغراض: قاعدتها على سطح (بدون طفو أو غوص)، وما تدخل في جدار أو غرض ثاني
 const surf=[]; WORLD.root.traverse(m=>{ if(m.isMesh&&!m.isInstancedMesh) surf.push(m); });
 const boxes=ITEMS.items.map(it=>ITEMS.boxOf(it));
 ITEMS.items.forEach((it,i)=>{ const b=boxes[i], p=it.mesh.position; _ray.set(new THREE.Vector3(p.x,b.max.y+0.05,p.z),_down); _ray.far=3; const h=_ray.intersectObjects(surf,false).find(h=>h.face&&h.face.normal.clone().transformDirection(h.object.matrixWorld).y>0.6);
  if(!h) issues.push({type:'item-no-surface',item:it.type,p:p.toArray().map(v=>+v.toFixed(2))});
  else { const gap=b.min.y-h.point.y; if(gap>0.015) issues.push({type:'item-floating',item:it.type,gap:+gap.toFixed(3)}); if(gap<-0.015) issues.push({type:'item-sunk',item:it.type,gap:+gap.toFixed(3)}); }
  cols.filter(c=>c.wall).forEach(c=>{ if(boxHitsCol(b,c,0.005)) issues.push({type:'item-in-wall',item:it.type}); });
  for(let j=i+1;j<boxes.length;j++){ const o=boxes[j]; if(b.max.x>o.min.x+0.004&&b.min.x<o.max.x-0.004&&b.max.y>o.min.y+0.004&&b.min.y<o.max.y-0.004&&b.max.z>o.min.z+0.004&&b.min.z<o.max.z-0.004) issues.push({type:'item-overlap',a:it.type,b:ITEMS.items[j].type}); } });
 // 3) الأثاث: ما يدخل في بعض أو في الجدران (نتجاهل التلامس)
 const furn=cols.filter(c=>!c.wall&&!c.door&&!c.niche), vol=(a,c)=>Math.max(0,Math.min(a.x1,c.x1)-Math.max(a.x0,c.x0))*Math.max(0,Math.min(a.z1,c.z1)-Math.max(a.z0,c.z0))*Math.max(0,Math.min(a.y1,c.y1)-Math.max(a.y0,c.y0));
 for(let i=0;i<furn.length;i++) for(let j=i+1;j<furn.length;j++){ const v=vol(furn[i],furn[j]); if(v>0.0005) issues.push({type:'object-overlap',a:[furn[i].x0,furn[i].x1,furn[i].z0,furn[i].z1].map(v=>+v.toFixed(2)),b:[furn[j].x0,furn[j].x1,furn[j].z0,furn[j].z1].map(v=>+v.toFixed(2)),vol:+v.toFixed(4)}); }
 furn.forEach(f=>cols.filter(c=>c.wall).forEach(w=>{ const v=vol(f,w); if(v>0.002) issues.push({type:'object-in-wall',a:[f.x0,f.x1,f.z0,f.z1].map(v=>+v.toFixed(2)),w:[w.x0,w.x1,w.z0,w.z1].map(v=>+v.toFixed(2)),vol:+v.toFixed(4)}); }));
 info.items=ITEMS.items.length; info.colliders=cols.length; return {issues,info}; }

/* ---- الشنطة (واجهة) ---- */
let hbSig='';
function renderHotbar(){ const S=ITEMS.S, sig=JSON.stringify([S.inv,S.sel,S.hidden]); if(sig===hbSig) return; hbSig=sig; const el=$('#hotbar'); if(!el) return;
 el.classList.toggle('hid',S.hidden);
 el.querySelector('.hb-slots').innerHTML=S.inv.map((s,i)=>{ const d=s&&ITEMS.DEFS[s.type]; return `<button class="hb-s ${i===S.sel?'on':''}" data-hb="${i}" aria-label="${d?ITEMS.nameOf(s):'فاضية'}"><span class="k">${i+1}</span>${d?`<i data-lucide="${d.icon}"></i>${s.count>1?`<b>${s.count}</b>`:''}${s.old?'<u class="old"></u>':''}`:''}</button>`; }).join('');
 const h=S.inv[S.sel]; $('#hbName').textContent=(!S.hidden&&h)?ITEMS.nameOf(h)+(h.count>1?' ×'+h.count:''):''; icons(); ITEMS.refreshHand(); }
$('#hotbar').addEventListener('pointerdown',e=>{ const b=e.target.closest('[data-hb]'); if(b){ e.preventDefault(); ITEMS.select(+b.dataset.hb); renderHotbar(); AU.click(); return; } if(e.target.closest('.hb-bag')){ e.preventDefault(); ITEMS.toggle(); renderHotbar(); AU.click(); } });
renderHotbar();
/* ---- الإدخال ---- */
$('#bWalk').onclick=()=>{ AU.init(); WALK.on?walkOff():walkOn(); };
addEventListener('keydown',e=>{ if(!WALK.on||e.repeat) return; if(e.code==='KeyE'&&!WALK.fly) interact();
 const dg=/^Digit([1-5])$/.exec(e.code); if(dg){ ITEMS.select(+dg[1]-1); renderHotbar(); AU.click(); }
 if(e.code==='Tab'||e.code==='KeyI'){ e.preventDefault(); ITEMS.toggle(); renderHotbar(); AU.click(); }
 if(e.code==='KeyQ'&&!WALK.fly&&ITEMS.held()&&!ITEMS.S.hidden){ const r=ITEMS.placeHeld(); if(r.ok){ AU.clunk(); renderHotbar(); } } });
addEventListener('keydown',e=>{ if(WALK.on&&e.code==='Tab') e.preventDefault(); },true);
canvas.addEventListener('pointerdown',e=>{ if(!WALK.on) return; AU.init();
 if(e.pointerType==='mouse'&&isFine()){ if(document.pointerLockElement!==canvas){ try{ const r=canvas.requestPointerLock(); if(r&&r.catch) r.catch(()=>{}); }catch(_){} WALK.drag={id:e.pointerId,x:e.clientX,y:e.clientY}; } else interact(); return; }
 WALK.drag={id:e.pointerId,x:e.clientX,y:e.clientY}; });
const lookK=()=>0.0055*WALK.sens;
canvas.addEventListener('pointermove',e=>{ if(!WALK.on) return;
 if(document.pointerLockElement===canvas){ WALK.yaw-=e.movementX*0.0022*WALK.sens; WALK.pitch=clamp(WALK.pitch-e.movementY*0.0022*WALK.sens*(WALK.inv?-1:1),-1.45,1.45); return; }
 const d=WALK.drag; if(!d||d.id!==e.pointerId) return; const dx=e.clientX-d.x, dy=e.clientY-d.y;
 WALK.yaw-=dx*lookK(); WALK.pitch=clamp(WALK.pitch-dy*lookK()*(WALK.inv?-1:1),-1.45,1.45); d.x=e.clientX; d.y=e.clientY; });
['pointerup','pointercancel'].forEach(ev=>canvas.addEventListener(ev,e=>{ const d=WALK.drag; if(d&&d.id===e.pointerId) WALK.drag=null; }));
canvas.addEventListener('wheel',e=>{ if(!WALK.on) return; e.preventDefault(); const now=performance.now(); if(now-(WALK.wheelT||0)<120) return; WALK.wheelT=now; ITEMS.cycle(e.deltaY>0?1:-1); renderHotbar(); },{passive:false});
(function(){ const J=$('#joy'), knob=J.querySelector('i'); let id=null; const mv=e=>{ const r=J.getBoundingClientRect(); let dx=e.clientX-(r.left+r.width/2), dy=e.clientY-(r.top+r.height/2); const m=Math.hypot(dx,dy), R=r.width/2-10; if(m>R){ dx*=R/m; dy*=R/m; } knob.style.transform=`translate(${dx}px,${dy}px)`; WALK.joy.x=dx/R; WALK.joy.y=dy/R; };
 J.addEventListener('pointerdown',e=>{ e.preventDefault(); AU.init(); id=e.pointerId; try{ J.setPointerCapture(id); }catch(_){} mv(e); }); J.addEventListener('pointermove',e=>{ if(e.pointerId===id) mv(e); });
 const end=e=>{ if(e.pointerId!==id) return; id=null; knob.style.transform=''; WALK.joy.x=WALK.joy.y=0; }; J.addEventListener('pointerup',end); J.addEventListener('pointercancel',end);
 $('#wAct').addEventListener('pointerdown',e=>{ e.preventDefault(); interact(); });
 const C=$('#wCrouch'); C.addEventListener('pointerdown',e=>{ e.preventDefault(); WALK.crouchBtn=!WALK.crouchBtn; C.classList.toggle('on',WALK.crouchBtn); }); })();

/* ---- حركة الكلتش والسلف والدواسات كل فريم ---- */
const LEVER={1:[1,-1],2:[-1,-1],3:[1,0],4:[-1,0],5:[1,1],'-1':[-1,1],0:[0,0],P:[1,0],R:[0.45,0],N:[0,0],D:[-0.55,0]};
function updDrivetrain(dt,cs){ if(!REF.fly) return;
 if(!PARTS.flywheel?.out) REF.fly.rotation.z=-crankA;
 const cp=mode==='drive'?DRV.clt:(G.clutchP||0); G.cpS=(G.cpS||0)+(cp-(G.cpS||0))*Math.min(1,dt*10); const eg=clamp(1-G.cpS*1.4,0,1);
 G.discSpd+=((eg>0.5?cs:0)-G.discSpd)*Math.min(1,dt*(eg>0.5?12:1.5)); if(mode==='drive'&&eg<0.5&&DRV.gear!==0) G.discSpd=DRV.v/(0.34*cfg.scale)*Math.abs(GR[DRV.gear]||0)*FD*0.12*(DRV.v<0?-1:1);
 G.discA+=G.discSpd*dt;
 if(!PARTS.clutchDisc?.out) REF.cDisc.rotation.z=-G.discA;
 if(!PARTS.pressurePlate?.out){ REF.pp.rotation.z=-crankA; REF.fingers.position.z=-0.013+G.cpS*0.007; REF.ppRing.position.z=0.006-G.cpS*0.005; }
 REF.rb.position.z=-0.47+G.cpS*0.014; REF.shaftIn.rotation.z=-G.discA; REF.shaftCt.rotation.z=G.discA*0.62;
 const out=G.cranking||G.bench>0||G.bendixHold; REF.bendix.position.z+=((out?DT.pinOut:DT.pinIn)-REF.bendix.position.z)*Math.min(1,dt*14);
 if(G.bench>0){ G.bench-=dt; REF.pinion.rotation.z+=45*dt; } else if(G.cranking) REF.pinion.rotation.z=crankA*(DT.ring/DT.pin);
 G.solFlash=Math.max(0,(G.solFlash||0)-dt*1.5); M.sol.emissiveIntensity=(G.cranking||G.bench>0||G.bendixHold)?1.4:G.solFlash*2;
 const P=REF.pedals; if(P){ P.clutch.rotation.z=G.cpS*0.32; P.gas.rotation.z=(mode==='drive'?DRV.thr:G.throttle)*0.3; P.brake.rotation.z=(mode==='drive'?DRV.brk:(G.brake||G.clamp?1:0))*0.3; P.clutch.visible=!(mode==='drive'&&DRV.auto); }
 const lp=LEVER[G.leverGear??0]||[0,0]; REF.lever.rotation.z+=(-lp[0]*0.3-REF.lever.rotation.z)*Math.min(1,dt*12); REF.lever.rotation.x+=(lp[1]*0.26-REF.lever.rotation.x)*Math.min(1,dt*12);
 REF.hb.rotation.z+=(((mode==='drive'&&DRV.hb)?0.35:0)-REF.hb.rotation.z)*Math.min(1,dt*10); }

/* =================== تبديل الأوضاع =================== */
let hlS=null; function hl(s){ hlS=s; }
const MC={learn:'var(--learn)',sys:'var(--sys)',work:'var(--work)',build:'var(--work)',fix:'var(--fix)',quiz:'var(--quiz)',drive:'var(--drive)'};
const MT={learn:'الحساسات',sys:'المنظومات',work:'فك وركّب',build:'تحدي التركيب',fix:'تشخيص الأعطال',quiz:'اختبر نفسك',drive:'القيادة والتجربة'};
function setMode(m){ const prev=mode; if(WALK.on) walkOff(); if(prev==='drive'&&m!=='drive') exitDrive(); if(demoOn) demoOn=false; mode=m; AU.click(); document.documentElement.style.setProperty('--mc',MC[m]); $('#mTitle span').textContent=MT[m]||''; document.querySelectorAll('#rail button[data-m]').forEach(b=>b.classList.toggle('on',b.dataset.m===m||(m==='build'&&b.dataset.m==='work'))); clearInterval(qTimer);
 G.clutchP=0; G.bench=0; G.bendix=0; ghostGB(false); G.dir=1;
 stopEngine(); stopSysAnim(); hlClear(); resetParts(); G.sym=null; G.cut=false; G.brake=0; G.bat=12.6; G.lights={check:false,abs:false,oil:false,bat:false}; R=null; J=null; freeMode=false; curSys=null; curComp=null; if(scanner) scanner.visible=false; resetSimVals(); setInner(false); G.strokes=false; G.slow=1; hl(null); sel=null; learnView='home';
 SENSORS.forEach(s=>{ s.obj.visible=true; s.obj2&&(s.obj2.visible=true); s.wireMesh.visible=true; s.wireMesh.geometry.setDrawRange(0,Infinity); s.obj.position.copy(s.lp); s.obj.quaternion.copy(s.q); s.obj.scale.setScalar(1); s.obj.userData.conn.material.color.set(0x30353b); });
 slotEls.forEach(e=>e.style.display='none'); $('#cluster').classList.remove('mini');
 if(!panelOpen&&m!=='drive'){ panelOpen=true; applySheet(); }
 if(m==='learn'){ setXray(false); setHood(true); renderLearn(); camHome(); teach('📘 المس أي رقم ملوّن في السيارة، أو اختار من القائمة','',6500); }
 if(m==='sys'){ setXray(true); setHood(true); renderSys(); camHome(); teach('⚙️ اختار منظومة من القائمة، وبتشوف قطعها تضوي في السيارة.','',6500); }
 if(m==='work'){ setXray(false); setHood(true); renderWork(); camHome(); teach('🔧 اختار شغلة، أو شغّل «فك حر» وفك اللي تبغاه. القطع تنزل على طاولة القطع ورا السيارة 🧺','',7500); }
 if(m==='fix') newCase();
 if(m==='quiz'){ setXray(true); camHome(); startQuiz(); }
 if(m==='drive') enterDrive();
}
function rerender(){ ({learn:renderLearn,sys:renderSys,work:renderWork,fix:renderFix,build:renderBuild,drive:renderDrive}[mode]||(()=>{}))(); }

/* =================== الأحداث =================== */
$('#rail').onclick=e=>{ const b=e.target.closest('button'); if(!b) return; AU.init();
 if(b.dataset.x2==='about') return openAbout(); if(b.dataset.x2==='set') return openSettings();
 const m=b.dataset.m; if(!m) return; if(m===mode||(m==='work'&&mode==='build')){ setPanel(!panelOpen); return; } setMode(m); };
body.addEventListener('click',e=>{ const t=e.target.closest('[data-s],[data-a],[data-b],[data-f],[data-q],[data-t],[data-y],[data-c],[data-st],[data-j],[data-sj],[data-tool],[data-ls]'); if(!t) return; AU.init(); const d=t.dataset;
 if(d.ls) return startLesson(d.ls);
 if(d.s) return selectSensor(byId(d.s));
 if(d.t){ learnTab=d.t; AU.click(); renderLearn(); return; }
 if(d.y) return openSys(d.y);
 if(d.c) return openComp(d.c);
 if(d.st){ sysTab=d.st; AU.click(); renderSys(); return; }
 if(d.j){ if(mode!=='work'){ setMode('work'); } return startJob(JOBS.find(x=>x.id===d.j)); }
 if(d.sj){ return startJob(sensorJob(byId(d.sj))); }
 if(d.tool){ J.tool=d.tool; AU.click(); renderJob(); return; }
 if(d.b){ B.pick=byId(d.b); AU.click(); renderBuild(); teach(`👆 وين مكان <b>${B.pick.name}</b>؟ المس الدايرة الصح في السيارة.`,'',5000,false); return; }
 if(d.f) return fixTool(d.f);
 if(d.q) return answer(+d.q);
 const a=d.a;
 if(a==='close'){ sel=null; setInner(false); G.strokes=false; G.slow=1; renderLearn(); camHome(); }
 if(a==='prev'||a==='next'){ const i=SENSORS.indexOf(sel); selectSensor(SENSORS[(i+(a==='next'?1:13))%14]); }
 if(a==='say'&&sel) speak(`${sel.name}. ${sel.short} مكانه: ${sel.loc}. وظيفته: ${sel.func}. أعطاله: ${sel.faults}. صيانته: ${sel.maint}.`);
 if(a==='sysSay'&&curSys) speak(`${curSys.name}. ${curSys.short} ${curSys.how.join('. ')}`);
 if(a==='tour') tour();
 if(a==='startDemo'){ hlClear(); startDemo(); }
 if(a==='clutchDemo'){ hlClear(); clutchDemo(); }
 if(a==='trM') setTrans(false);
 if(a==='trA') setTrans(true);
 if(a==='exitDrive') setMode('learn');
 if(a==='strokes') strokesDemo();
 if(a==='research'){ learnView='research'; renderLearn(); }
 if(a==='dict'){ learnView='dict'; renderLearn(); }
 if(a==='home'){ learnView='home'; renderLearn(); }
 if(a==='sjob'&&sel){ const s=sel; setMode('work'); startJob(sensorJob(s)); }
 if(a==='sysback'){ ghostGB(false); curSys=null; curComp=null; stopSysAnim(); hlClear(); setInner(false); renderSys(); camHome(); }
 if(a==='sysAnim'&&curSys){ if(G.sysAnim===curSys.anim){ stopSysAnim(); stopEngine(); renderSys(); } else startSysAnim(curSys.anim); }
 if(a==='cut'){ G.cut=!G.cut; t.textContent=G.cut?'🔌 رجّع السلك':'✂️ اقطع سلك الحساس'; if(G.cut){ AU.zap(); burst(worldOf(byId('ckp')),V(0,1,0),'#ffee58',30,1,0.6,0.5); stopEngine(); } else startEngine(true); }
 if(a==='brake'||a==='brakeNo'){ if(G.speed<10){ G.speedT=70; teach('خلني أسرّع السيارة أول… 🚗💨','',2500); setTimeout(()=>doBrake(a==='brake'),2200);} else doBrake(a==='brake'); }
 if(a==='bhint'&&B.pick){ B.score=Math.max(0,B.score-3); teach(`💡 مكان ${B.pick.name}: <b>${B.pick.loc}</b>`,'',6000,false); focusSensor(B.pick); }
 if(a==='nextQ') nextQ();
 if(a==='quizAgain') startQuiz();
 if(a==='buildGame') startBuild();
 if(a==='buildStart') startEngine(true).then(()=>{ let n=0; const iv=setInterval(()=>{ SENSORS.forEach(s=>Math.random()<0.6&&sensorSignal(s)); if(++n>10) clearInterval(iv); },400); });
 if(a==='heat'){ G.heat=!G.heat; AU.click(); if(G.sysAnim==='ac') startSysAnim('ac'); else renderSys(); }
 if(a==='pro'){ G.pro=!G.pro; store.set('ws_pro',G.pro); AU.click(); rerender(); }
 if(a==='free'){ freeMode=!freeMode; AU.click(); renderWork(); if(freeMode){ setXray(false); teach('🖐️ الفك الحر شغّال: المس أي قطعة (كفر، كليبر، شكمان، ثلاجة، بطارية، حساس…) وبتنفك. المسها على الطاولة عشان ترجعها. لازم تمشي بالترتيب الصح!','',9000);} }
 if(a==='doStep') doStep();
 if(a==='showStep') focusStep();
 if(a==='tray') flyTo(V(CART.x-0.4,CART.y-0.2,CART.z),V(CART.x+1.3,CART.y+1.3,CART.z+2.0),1.1);
 if(a==='jobExit'){ resetParts(); J=null; mode='work'; hlClear(); hl(null); SENSORS.forEach(s=>{ s.obj.visible=true; s.obj2&&(s.obj2.visible=true); s.wireMesh.visible=true; s.obj.position.copy(s.lp); s.obj.quaternion.copy(s.q); s.obj.scale.setScalar(1); }); if(G.lifted) setLift(false); renderWork(); camHome(); }
 if(a==='jobAgain'&&J){ const jb=J.job; startJob(jb); }
});
function doBrake(abs){ G.absOn=abs; G.brake=1; absT=0; G.speedT=0; let k=0; const iv=setInterval(()=>{ if(abs) AU.tick(); else AU.noise(0.12,'bandpass',900,0.2,0,3); if(++k>22){ clearInterval(iv); G.brake=0; } },110); }
$('#bEngine').onclick=()=>{ AU.init(); if(G.on){ stopEngine(); return;} if(mode==='fix'&&R&&!R.done) return testRun(); startEngine(mode!=='fix'); };
$('#bXray').onclick=()=>{ AU.click(); setXray(!G.xray); };
$('#bHood').onclick=()=>{ AU.init(); setHood(!(G.hoodT>0.5)); };
$('#bIn').onclick=()=>{ AU.click(); setInner(!G.inner); if(!G.inner){ G.strokes=false; G.slow=1; } else { if(!G.on) startEngine(true); teach('🔍 هذي المكابس داخل المكينة. الكرنك يلفها، وكل مكبس يطلع وينزل. حساس الكرنك يقيس هالحركة.','',6000); } };
$('#bLift').onclick=()=>{ AU.init(); setLift(!G.lifted); };
$('#bCam').onclick=()=>{ AU.click(); camHome(); };
$('#bTray').onclick=()=>{ AU.click(); flyTo(V(CART.x-0.4,CART.y-0.2,CART.z),V(CART.x+1.3,CART.y+1.3,CART.z+2.0),1.1); };
// الكراج
function carSVG(c){ const P=c.prof, s=v=>`${(2.6-v[0])*40},${(1.65-v[1])*40}`; const n=P.nose,t=P.tail;
 const d=`M${s(n[0])} L${s(n[1])} Q${s(n[2])} ${s(n[3])} L${s(P.hood[1])} Q${s(P.wind[1])} ${s(P.wind[2])} Q${s(P.roof[1])} ${s(P.roof[2])} Q${s(P.rear[1])} ${s(P.rear[2])} L${s(P.trunk[1])} Q${s(t[1])} ${s(t[2])} L${s(t[3])} Z`;
 const col='#'+(store.get('ws_paint_'+c.id,c.paint)).toString(16).padStart(6,'0');
 return `<svg viewBox="0 0 220 70"><path d="${d}" fill="${col}" stroke="#fff" stroke-width="2" opacity=".95"/><circle cx="${(2.6-1.35)*40}" cy="${(1.65-0.34)*40}" r="13" fill="#111" stroke="#aaa" stroke-width="3"/><circle cx="${(2.6-c.RX)*40}" cy="${(1.65-0.34)*40}" r="13" fill="#111" stroke="#aaa" stroke-width="3"/></svg>`; }
function renderGarage(){ $('#garBody').innerHTML=`<div class="h2"><b>🚗 الكراج: اختار السيارة</b><button class="sq" data-g="close">✕</button></div>
 <div class="garage">${CARS.map(c=>`<button class="gcar ${c.id===cfg.id?'on':''}" data-g="${c.id}">${carSVG(c)}<div><b>${c.emoji} ${c.name}</b><small>${c.desc}</small><span class="chipx">${c.driveTxt}</span></div></button>`).join('')}</div>
 <div class="note">كل السيارات فيها نفس المنظومات الـ12. الجيب فيه دفع رباعي (كردان ودفرنس خلفي).</div>`; }
$('#bCar').onclick=()=>{ AU.init(); AU.click(); renderGarage(); $('#garage').classList.remove('hidden'); };
$('#garage').onclick=e=>{ if(e.target.id==='garage') return $('#garage').classList.add('hidden'); const t=e.target.closest('[data-g]'); if(!t) return; const g=t.dataset.g; $('#garage').classList.add('hidden'); if(g==='close') return;
 pickCar(CARS.find(x=>x.id===g)); };
// حفظ حالة السيارة عند الخروج (مفتاح جديد ws_carstate_v1، ما يلمس الحفظ الحالي ws_items_v5 ولا غيره):
// القطع المفكوكة (بالشنطة أو على العربة)، البراغي المرخية، الرافعة، الكبوت. ترجع أول ما تدخل الورشة بنفس السيارة.
const CARSTATE_KEY='ws_carstate_v1';
function saveCarState(){ try{ if(!car||!G.firstPicked) return; const P=Object.values(PARTS);   // قبل أول دخول للورشة ما نحفظ (عشان ما نمسح حالة محفوظة بحالة فاضية)
 store.set(CARSTATE_KEY,{v:1,car:cfg.id,t:Date.now(),out:P.filter(p=>p.out).map(p=>p.key),bag:P.filter(p=>p.out&&p.inBag).map(p=>p.key),loose:MECH?[...MECH.S.loose].filter(k=>PARTS[k]&&!PARTS[k].out):[],lifted:!!G.lifted,hood:G.hoodT>0.5}); }catch(e){ console.warn('saveCarState',e); } }
function restoreCarState(){ let st=null; try{ st=store.get(CARSTATE_KEY,null); }catch(e){ st=null; } if(!st||st.v!==1||st.car!==cfg.id) return false;
 try{ const inv=ITEMS.S.inv||[], hasOld=t=>inv.some(x=>x&&x.type===t&&x.old); let n=0;
  for(const k of st.out||[]){ const P=PARTS[k]; if(!P||P.out) continue; removePart(k,null,true); n++;
   if((st.bag||[]).includes(k)){ const it=ITEM_OF[k]; if(it&&hasOld(it[0])){ P.g.visible=false; P.inBag=true; P.bagN=it[1]; } } }   // بالشنطة بس لو القطعة القديمة فعلاً بالشنطة، غير كذا تبقى على العربة
  for(const k of st.loose||[]){ if(PARTS[k]&&!PARTS[k].out&&MECH) MECH.S.loose.add(k); }
  if(st.lifted&&!G.lifted){ G.lifted=true; G.liftY=1.15; const b=$('#bLift'); if(b) b.classList.add('on'); }
  if(typeof st.hood==='boolean') setTimeout(()=>{ setHood(st.hood,true); },650);   // بعد فتح الكبوت التلقائي عند الدخول
  if(n||(st.loose||[]).length||st.lifted) toast('💾 رجّعنا حالة السيارة من آخر مرة'); return true; }catch(e){ console.warn('restoreCarState',e); return false; } }
addEventListener('pagehide',saveCarState); document.addEventListener('visibilitychange',()=>{ if(document.hidden) saveCarState(); }); addEventListener('ws-exit',saveCarState);
// اختيار سيارة (من الكراج أو أول دخول): ننتظر تجهيز الرسم لو لسا ما خلص
function pickCar(c){ warmGate(()=>{ AU.init(); AU.ok(); if(G.lifted){ G.lifted=false; G.liftY=0; $('#bLift').classList.remove('on'); } stopEngine(); if(!(c.id===cfg.id&&car&&!G.firstPicked)) buildCar(c); const firstSame=!G.firstPicked&&c.id===cfg.id; G.firstPicked=true; setMode(mode==='build'?'work':mode); if(firstSame) restoreCarState();   /* بعد setMode لأنه يرجّع كل القطع (resetParts) */ /* أول اختيار بعد التحميل لنفس السيارة: هي جاهزة ومسخّنة، ما نعيد بناءها */ setTimeout(()=>{ setHood(true); },500); if(!WALK.firstAuto){ WALK.firstAuto=true; setTimeout(()=>{ if(mode==='learn'&&!WALK.on){ walkOn(); placeAt('start'); } },900); } teach(`${c.emoji} هذي <b>${c.name}</b>: ${c.desc} (${c.driveTxt}).`,'',5000); }); }
// شاشة الأوضاع: التعليمي (تلميحات ومقاس المفتاح) والحر (بدون تلميحات، تختار العدة بنفسك). تدخل الورشة مباشرة بالسيارة الحالية (بدون قائمة الكراج القديمة)
function enterGame(pm){ AU.init(); AU.ok(); PLAYMODE=pm==='free'?'free':'learn'; store.set('ws_pm',PLAYMODE); const free=PLAYMODE==='free'; MECH&&MECH.setHints(!free); G.pro=free; store.set('ws_pro',G.pro);
 if(matchMedia('(pointer:coarse)').matches){ try{ const d=document.documentElement; const fs=d.requestFullscreen?d.requestFullscreen({navigationUI:'hide'}):null; Promise.resolve(fs).then(()=>screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape')).catch(()=>{}); }catch(_){} }
 $('#intro').classList.add('hidden'); setMode('learn'); pickCar(cfg); }
let PLAYMODE=store.get('ws_pm','learn');
$('#bStart').onclick=()=>enterGame('learn');
$('#bFree').onclick=()=>enterGame('free');
$('#bIntroSet').onclick=()=>openSettings();
$('#bIntroLib').onclick=()=>{ AU.init(); AU.click(); DEMO&&DEMO.openLibrary(); };
// الخروج: نحفظ ونحاول نسكّر الصفحة، ولو المتصفح ما سمح تطلع رسالة وداع مع زر رجوع
$('#bIntroExit').onclick=()=>{ AU.init(); AU.click(); try{ window.dispatchEvent(new Event('ws-exit')); }catch(_){} try{ window.close(); }catch(_){} setTimeout(()=>{ $('#bye').classList.remove('hidden'); },250); };
$('#bByeBack').onclick=()=>{ $('#bye').classList.add('hidden'); };
// الإعدادات
const PAINTS=[[0xeef1f4,'أبيض'],[0x1b1d21,'أسود'],[0xb3121b,'أحمر'],[0x1d4fb8,'أزرق'],[0x9aa3ad,'فضي'],[0x0f6b47,'أخضر']];
function renderSettings(){ const pc=M.paint.color.getHex(); const L=LEV(points); const pct=L.next?Math.round((points-L.from)/(L.next[0]-L.from)*100):100;
 $('#setBody').innerHTML=`<div class="h2"><b>⚙️ الإعدادات</b><button class="sq" data-x="close">✕</button></div>
 <div class="card" style="margin-top:0"><b>⭐ مستواك: ${L.name}</b><div style="font-size:12px;color:var(--mut);font-weight:700">${points} نقطة${L.next?` · باقي ${L.next[0]-points} لـ«${L.next[1]}»`:' · أعلى مستوى 👑'}</div><div class="prog"><b style="width:${pct}%"></b></div></div>
 <div class="setrow"><span>🔊 الأصوات</span><button class="sw ${AU.muted?'':'on'}" data-x="mute"></button></div>
 <div class="setrow"><span>🗣️ الأستاذ يقرأ بصوت</span><button class="sw ${G.voice?'on':''}" data-x="voice"></button></div>
 <div class="setrow"><span>🖥️ جودة الرسم<small style="display:block;color:var(--mut);font-size:11px">للأجهزة الضعيفة اختار «خفيفة»</small><small id="qNow" style="display:block;font-size:12px;font-weight:700">${qNowTxt()}</small></span><div class="qual">${[['auto','تلقائي'],['low','خفيفة'],['med','متوسطة'],['high','عالية']].map(([k,n])=>`<button class="${qPref===k?'on':''}" data-x="q" data-q="${k}">${n}</button>`).join('')}</div></div>
 <div class="setrow"><span>🔤 حجم الخط</span><div class="qual">${[['normal','عادي'],['big','كبير'],['bigger','أكبر']].map(([k,n])=>`<button class="${DEMO&&DEMO.fz===k?'on':''}" data-x="fz" data-v="${k}">${n}</button>`).join('')}</div></div>
 <div class="setrow"><span>📋 أوامر العمل<small style="display:block;color:var(--mut);font-size:11px">أو من شاشة كاونتر الاستقبال</small></span><button class="btn sec" data-x="wo" style="padding:6px 14px">افتح</button></div>
 <div class="setrow"><span>🎬 جولة العرض</span><button class="btn sec" data-x="tour" style="padding:6px 14px">ابدأ</button></div>
 <div class="setrow"><span>🐞 بلّغ عن مشكلة<small style="display:block;color:var(--mut);font-size:11px">ينسخ حالة اللعبة وآخر الأخطاء</small></span><button class="btn sec" data-x="report" style="padding:6px 14px">بلّغ</button></div>
 <div class="setrow"><span>🚘 ناقل الحركة في القيادة</span><div class="qual"><button class="${DRV.auto?'':'on'}" data-x="tr" data-v="0">عادي</button><button class="${DRV.auto?'on':''}" data-x="tr" data-v="1">أوتوماتيك</button></div></div>
 <div class="setrow"><span>🎓 وضع المحترف (تختار العدة)</span><button class="sw ${G.pro?'on':''}" data-x="pro"></button></div>
 <div class="setrow"><span>🎨 لون السيارة</span><div class="swatches">${PAINTS.map(([c,n])=>`<button title="${n}" data-x="paint" data-c="${c}" style="background:#${c.toString(16).padStart(6,'0')}" class="${pc===c?'on':''}"></button>`).join('')}</div></div>
 <div class="setrow"><span>📟 عدادات السيارة</span><button class="sw ${$('#cluster').classList.contains('mini')?'':'on'}" data-x="cl"></button></div>
 <div class="setrow" style="border:0"><span>🗑️ صفّر النقاط</span><button class="btn sec" style="padding:6px 12px;font-size:12px" data-x="reset">صفّر</button></div>
 <div class="note">📌 النقاط محفوظة في جهازك هذا بس. الصوت العربي يشتغل إذا جوالك فيه صوت عربي.</div>`; }
function openSettings(){ AU.click(); renderSettings(); $('#settings').classList.remove('hidden'); }
$('#bSet').onclick=openSettings;
function openAbout(){ AU.click(); $('#aboutBody').innerHTML=`<div class="h2"><b>عن المشروع</b><button class="sq" data-ab="close">✕</button></div>
 <div class="about"><div class="crest"><div class="logo"><i data-lucide="graduation-cap"></i></div><div><b>ورشة السيارات التعليمية</b><small>مختبر افتراضي ثلاثي الأبعاد لطلاب ميكانيك المركبات</small></div></div>
 <dl><dt>البحث</dt><dd>نظام وقود البنزين - حساسات السيارات الحديثة</dd><dt>الجهة</dt><dd>المعهد الفني الصناعي - قسم ميكانيك مركبات (تقني)</dd><dt>العام</dt><dd>2025 - 2026</dd></dl>
 <div class="card"><b>وش فيه؟</b><ul class="ls"><li>14 حساس: مكانه ووظيفته وإشارته وأعطاله وصيانته (من البحث)</li><li>12 منظومة بقطعها وشغلها وأعطالها</li><li>${JOBS.length} شغلة فك وتركيب خطوة بخطوة، منها طقم الكلتش والسلف</li><li>تشخيص أعطال بجهاز الفحص OBD2 والأفوميتر</li><li>قيادة على حلبة تدريب: عادي (كلتش) أو أوتوماتيك، مع دروس</li><li>اختبار سريع قبل المناقشة</li></ul></div>
 <div class="note">⚠️ الأرقام (العزم، الفولت، المسافات) تقريبية للتعليم. ارجع دايماً لكتالوج السيارة. اللي مكتوب «زيادة من المعيار العالمي» مو من البحث.</div>
 <div class="btns"><button class="btn sec wide" data-ab="share">🔗 انسخ رابط الموقع للطلاب</button></div></div>`; icons(); $('#about').classList.remove('hidden'); }
$('#bAbout').onclick=openAbout;
$('#about').onclick=e=>{ if(e.target.id==='about') return $('#about').classList.add('hidden'); const t=e.target.closest('[data-ab]'); if(!t) return; if(t.dataset.ab==='close') return $('#about').classList.add('hidden');
 if(t.dataset.ab==='share'){ const u=location.href.split('#')[0]; (navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(()=>toast('✔️ نسخت الرابط')).catch(()=>toast(u)); } };
$('#settings').onclick=e=>{ if(e.target.id==='settings') return $('#settings').classList.add('hidden'); const t=e.target.closest('[data-x]'); if(!t) return; AU.init(); const x=t.dataset.x;
 if(x==='close') return $('#settings').classList.add('hidden');
 if(x==='mute') AU.setMute(!AU.muted);
 if(x==='voice'){ G.voice=!G.voice; store.set('ws_voice',G.voice); if(G.voice) speak('تمام، بقرأ لك الشرح بصوت.'); else try{speechSynthesis.cancel();}catch(e){} }
 if(x==='fz'&&DEMO){ DEMO.setFont(t.dataset.v); renderSettings(); }
 if(x==='tour'&&DEMO){ $('#settings')&&$('#settings').classList.add('hidden'); DEMO.startTour(); }
 if(x==='report'&&DEMO){ DEMO.report(); }
 if(x==='wo'&&WO){ $('#settings').classList.add('hidden'); WO.open(); }
 if(x==='q'){ qPref=t.dataset.q; store.set('ws_q',qPref); applyQuality(qPref==='auto'?autoQ():qPref); fpsReset(); }
 if(x==='tr'){ setTrans(t.dataset.v==='1'); }
 if(x==='pro'){ G.pro=!G.pro; store.set('ws_pro',G.pro); rerender(); }
 if(x==='paint'){ M.paint.color.setHex(+t.dataset.c); store.set('ws_paint_'+cfg.id,+t.dataset.c); }
 if(x==='cl') $('#cluster').classList.toggle('mini');
 if(x==='reset'){ points=0; store.set('ws_pts',0); addPts(0); }
 AU.click(); renderSettings(); };
$('#cluster').onclick=()=>$('#cluster').classList.toggle('mini');

// اللمس في المشهد
const ray=new THREE.Raycaster(), ndc=new THREE.Vector2(); ray.layers.enable(CAR_LAYER); let down=null;
canvas.addEventListener('pointerdown',e=>{ down={x:e.clientX,y:e.clientY}; });
canvas.addEventListener('pointerup',e=>{ if(!down) return; const d=Math.hypot(e.clientX-down.x,e.clientY-down.y); down=null; if(d>8) return; tapAt(e.clientX,e.clientY); });
function tapAt(x,y){ const r=canvas.getBoundingClientRect(); ndc.set((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1); ray.setFromCamera(ndc,camera);
 if(mode==='work'&&(J&&!J.done||freeMode)){ const hits=ray.intersectObjects(partHits.filter(m=>m.visible&&isVis(m)),false).concat(ray.intersectObjects(pickables.filter(h=>h.parent.visible),false)).sort((a,b)=>a.distance-b.distance);
  if(!hits.length) return; const h=hits[0].object; const key=h.userData.sid?'s_'+h.userData.sid:h.userData.pk; if(!key) return;
  if(freeMode&&!J) return freeTap(key);
  const st=curStep(); if(!st) return; if(st.p===key) return doStep(true);
  J.score=Math.max(0,J.score-2); AU.bad(); teach(`❌ هذا «${PARTS[key]?.label||'قطعة ثانية'}». القطعة اللي عليها الدور تضوي أخضر 💚`,'bad',3500); renderJob(); return; }
 if(mode==='build') return;
 const hits=ray.intersectObjects(pickables.filter(h=>h.parent.visible),false); if(!hits.length) return; pickSensor(byId(hits[0].object.userData.sid)); }
function isVis(o){ while(o){ if(o.visible===false) return false; o=o.parent; } return true; }
function pickSensor(s){ AU.init();
 if(mode==='learn') return selectSensor(s);
 if(mode==='fix'&&R&&!R.done){ if(!R.read){ teach(`هذا ${s.name}. بس لا تخمّن! استخدم جهاز OBD2 أول 🔌`,'',5000); return; }
  if(R.bat){ teach('الكود P0562 يقول الكهرباء ضعيفة، مو حساس معين. افحص البطارية 🔋','',5000); return; }
  if(s.id===R.s.id){ if(!R.picked){ R.picked=true; log(`📍 حددت الحساس: ${s.name}`,'good'); AU.ok(); teach(`✅ صح! الكود ${s.code} لـ<b>${s.name}</b>، مكانه ${s.loc}. الخطوة الجاية حسب البحث: <b>افحص الفيش والأسلاك بعينك</b> 👁️`,'good',7000); renderFix(); } focusSensor(s); hl(s); }
  else { pen('wrong'+s.id,5,`لمست ${s.name} بدل ${R.s.name}`); AU.bad(); teach(`❌ هذا <b>${s.name}</b>. الكود ${R.s.code} يقول: ${R.s.codeTxt}. دوّر عليه!`,'bad',5500); renderFix(); }
  return; }
 if(mode==='quiz'&&Q){ const q=Q.qs[Q.i]; if(q&&q.tap&&!Q.lock) return answer(-1,s.id); teach(`هذا <b>${s.name}</b> (${s.abbr})`,'',2500,false); }
 if(mode==='work'&&J){ const st=curStep(); if(st&&st.p==='s_'+s.id) doStep(true); }
}

/* ---- الملصقات ---- */
const labelsEl=$('#labels');
const lblEls=SENSORS.map(s=>{ const e=document.createElement('div'); e.className='lbl'; e.style.background=s.color; e.textContent=s.n; e.onclick=()=>pickSensor(s); labelsEl.appendChild(e); return e; });
const slotEls=SENSORS.map(s=>{ const e=document.createElement('div'); e.className='slot'; e.dataset.p=s.id; e.style.display='none'; e.onclick=()=>{ AU.init(); tryPlace(s.id); }; labelsEl.appendChild(e); return e; });
const STK=[['شفط','#1e88e5'],['ضغط','#8e24aa'],['انفجار','#e65100'],['عادم','#616161']];
const stkEls=[0,1,2,3].map(()=>{ const e=document.createElement('div'); e.className='stk'; e.style.display='none'; labelsEl.appendChild(e); return e; });
const clblEls=[...Array(12)].map(()=>{ const e=document.createElement('div'); e.className='clbl'; e.style.display='none'; labelsEl.appendChild(e); return e; });
const plbl=document.createElement('div'); plbl.className='plbl'; plbl.textContent='👇 هنا'; plbl.style.display='none'; labelsEl.appendChild(plbl);
const tmpV=V();
function proj(v){ tmpV.copy(v).project(camera); return {vis:tmpV.z<1&&Math.abs(tmpV.x)<1.1&&Math.abs(tmpV.y)<1.1,x:(tmpV.x+1)/2*innerWidth,y:(1-tmpV.y)/2*innerHeight}; }
let compCenters=[], ccT=0;
function updLabels(dt){ const showL=mode==='learn'||(mode==='fix'&&R&&R.read&&!R.done&&!R.bat)||mode==='quiz'; const showS=mode==='build';
 SENSORS.forEach((s,i)=>{ const P=proj(worldOf(s)); const L=lblEls[i];
  if(showL&&P.vis&&s.obj.visible&&isVis(s.obj)){ L.style.display='grid'; L.style.transform=`translate(${P.x}px,${P.y}px)`; L.classList.toggle('sel',!!(sel===s||hlS===s)); } else L.style.display='none';
  const S=slotEls[i]; if(showS&&P.vis&&!B.placed?.has(s.id)){ S.style.display='block'; S.style.transform=`translate(${P.x}px,${P.y}px)`; } else S.style.display='none'; });
 (REF.pistons||[]).forEach((p,i)=>{ const e=stkEls[i]; if(!G.strokes||!REF.inner.visible){ e.style.display='none'; return; } const P=proj(car.localToWorld(V(1.5,0.98,p.z))); if(!P.vis){ e.style.display='none'; return; } const ph=((crankA+p.off)%(4*Math.PI)+4*Math.PI)%(4*Math.PI); const k=[2,3,0,1][Math.floor(ph/Math.PI)%4]; e.style.display='block'; e.textContent=STK[k][0]; e.style.background=STK[k][1]; e.style.transform=`translate(${P.x}px,${P.y}px)`; });
 ccT+=dt; if(mode==='sys'&&curSys){ if(ccT>0.25||!compCenters.length){ ccT=0; compCenters=compsOf(curSys).map(c=>{ if(c.k.startsWith('s_')) return worldOf(byId(c.k.slice(2))); const b=boxOf(c.k); return b.isEmpty()?null:b.getCenter(V()); }); }
  clblEls.forEach((e,i)=>{ const c=compCenters[i], cp=compsOf(curSys)[i]; if(!c||!cp){ e.style.display='none'; return; } const P=proj(c); if(!P.vis){ e.style.display='none'; return; } e.style.display='grid'; e.style.background=curSys.c; e.textContent=i+1; e.classList.toggle('sel',curComp===cp.k); e.style.transform=`translate(${P.x}px,${P.y}px)`; e.onclick=()=>openComp(cp.k); }); }
 else { clblEls.forEach(e=>e.style.display='none'); compCenters=[]; }
 const st=mode==='work'&&J&&!J.done&&curStep(); if(st&&st.p&&!busy){ const b=boxOf(st.p); if(!b.isEmpty()){ const c=b.getCenter(V()); c.y=b.max.y; const P=proj(c); if(P.vis){ plbl.style.display='block'; plbl.style.transform=`translate(${P.x}px,${P.y}px)`; } else plbl.style.display='none'; } } else plbl.style.display='none'; }

/* ---- العدادات والأوسيلوسكوب ---- */
let tempShown=90, fuelShown=0.6;
function updCluster(dt,t){ const s=G.sym||{};
 const r=G.on?G.rpm:0; const frac=Math.min(r/8000,1); $('#needle').setAttribute('transform',`rotate(${-120+frac*240} 32 36)`); $('#rpmArc').setAttribute('stroke-dasharray',`${frac*100} 200`); $('#rpmTxt').textContent=Math.round(r)+' RPM';
 $('#spd').textContent=s.speedDead?0:Math.round(G.speed);
 let tt=G.coolT; if(s.tempWrong) tt=30+Math.sin(t*0.7)*10; tempShown+=(tt-tempShown)*Math.min(1,dt*2); $('#tmpB').style.width=clamp((tempShown-20)/100*100,3,100)+'%';
 let fv=G.fuelLvl; if(s.fuelWrong) fv=0.5+0.45*Math.sin(t*2.7)*Math.sin(t*1.3); fuelShown+=(fv-fuelShown)*Math.min(1,dt*3); const fb=$('#fuelB'); fb.style.width=clamp(fuelShown*100,3,100)+'%'; fb.style.background=fuelShown<0.15?'#ff5252':'#4fc3f7';
 const oilSim=mode==='learn'&&sel&&sel.id==='op'&&G.on&&oilBar()<0.6;
 $('#L_check').classList.toggle('on',G.lights.check); $('#L_abs').classList.toggle('on',G.lights.abs||(mode==='learn'&&G.brake>0&&!G.absOn)); $('#L_oil').classList.toggle('on',G.lights.oil||oilSim||G.cranking); $('#L_bat').classList.toggle('on',G.lights.bat||G.cranking); }
const scopeBuf=[]; let scopeAcc=0;
function updScope(dt,t){ if(mode!=='learn'||!sel||learnTab!=='try') return; const cv=$('#scope'); if(!cv) return; const sim=SIM[sel.id];
 scopeAcc+=dt; while(scopeAcc>1/90){ scopeAcc-=1/90; scopeBuf.push(sim.sig(t)); if(scopeBuf.length>180) scopeBuf.shift(); }
 const w=cv.clientWidth,h=cv.clientHeight; if(cv.width!==w*2){ cv.width=w*2; cv.height=h*2; } const g=cv.getContext('2d'); g.setTransform(2,0,0,2,0,0); g.clearRect(0,0,w,h);
 g.strokeStyle='#0f3a22'; g.lineWidth=1; for(let x=0;x<w;x+=w/10){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();} for(let y=0;y<h;y+=h/4){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}
 g.strokeStyle=sel.color; g.lineWidth=2; g.shadowColor=sel.color; g.shadowBlur=8; g.beginPath(); scopeBuf.forEach((v,i)=>{ const x=w-(scopeBuf.length-1-i)*(w/180), y=h-6-clamp(v,0,1)*(h-12); i?g.lineTo(x,y):g.moveTo(x,y); }); g.stroke(); g.shadowBlur=0;
 const rd=sim.read(); const rv=$('#rv'),rs=$('#rs'),em=$('#ecuMsg'); if(rv){ rv.textContent=rd[0]; rs.textContent=rd[1]; } if(em){ const m=sim.ecu(); if(em.dataset.m!==m){ em.dataset.m=m; em.textContent='🖥️ الكمبيوتر: '+m; } } }

/* =================== الحلقة =================== */
// الجودة التلقائية: كل ثانية نحسب الإطارات. أقل من 30 لـ3 ثواني متتالية = ننزل خطوة، أكثر من 55 لـ10 ثواني = نرجع خطوة
// (بعد كل تغيير ننتظر ثانيتين عشان تجميع الشيدرات ما ينحسب، ولو نزلنا من مستوى ما نرجع له إلا بعد مهلة تتضاعف: 60ث، 120، 240... لين 10 دقايق، عشان ما يتذبذب)
const QG={on:true,winT:0,winN:0,low:0,high:0,settle:2,fps:0,downs:0,ups:0,block:{},backoff:{},log:[]};
const QSTEP=['low','med','high'];
function fpsReset(){ QG.winT=QG.winN=QG.low=QG.high=0; QG.settle=2; }
function qSet(q,why){ QG.log.push({t:+(performance.now()/1000).toFixed(1),from:quality,to:q,fps:QG.fps,why}); if(QG.log.length>20) QG.log.shift(); applyQuality(q); fpsReset(); }
function qGov(rawMs,t){ if(!QG.on||qPref!=='auto'||document.hidden||t<3||rawMs<=0) return; if(rawMs>1000){ QG.winT=QG.winN=0; return; }
 if(QG.settle>0){ QG.settle-=rawMs/1000; return; }
 QG.winT+=rawMs/1000; QG.winN++; if(QG.winT<1) return;
 const fps=QG.winN/QG.winT; QG.fps=+fps.toFixed(1); QG.winT=QG.winN=0;
 if(fps<30){ QG.low++; QG.high=0; } else if(fps>55){ QG.high++; QG.low=0; } else { QG.low=0; QG.high=0; }
 const i=QSTEP.indexOf(quality);
 if(QG.low>=3&&i>0){ const b=QG.backoff[quality]=Math.min(600,(QG.backoff[quality]||30)*2); QG.block[quality]=t+b; QG.downs++; qSet(QSTEP[i-1],'low'); toast('🖥️ خففت الرسم عشان يمشي أسرع'); }
 else if(QG.high>=10&&i<QSTEP.length-1){ const up=QSTEP[i+1]; if(!(QG.block[up]>t)){ QG.ups++; qSet(up,'high'); } else QG.high=0; } }
let last=performance.now(), knockAcc=0, sigAcc=0, tickAcc=0, liveAcc=0, crankA=0, lastFire=[0,0,0,0], brakeCyc=0;
const col=new THREE.Color(), hp=V(), sp2=V();
function frame(now){ requestAnimationFrame(frame); const last0=last; const dt=Math.min(0.05,(now-last)/1000); last=now; const t=now/1000;
 qGov(now-last0,t);
 updTweens(dt); WORLD.update(dt);
 if(mode==='drive') updDrive(dt,t); if(WALK.on) updWalk(dt);
 const sa=G.sysAnim;
 if(sa==='susp'){ G.bounce=0.03*Math.sin(t*5)*(0.6+0.4*Math.sin(t*0.9)); } else G.bounce*=0.9;
 car.position.y=G.liftY+G.bounce; uns.position.y=-G.bounce/cfg.scale; liftArms.position.y=G.liftY+0.31*cfg.scale;
 (REF.struts||[]).forEach(s=>s.scale.y=1+G.bounce/0.4); (REF.rshocks||[]).forEach(s=>s.scale.y=1+G.bounce/0.3);
 G.hood+=(G.hoodT-G.hood)*Math.min(1,dt*3.2); REF.hood.rotation.z=G.hood*1.05;
 if(G.hood>0.6){ REF.strut.visible=true; REF.hood.localToWorld(hp.set(0.95,-0.04,0.7)); car.worldToLocal(hp); sp2.set(2.05,0.72,0.7); const mid=hp.clone().add(sp2).multiplyScalar(0.5); REF.strut.position.copy(mid); REF.strut.scale.y=hp.distanceTo(sp2); REF.strut.quaternion.setFromUnitVectors(V(0,1,0),hp.clone().sub(sp2).normalize()); } else REF.strut.visible=false;
 if(sa==='steer'){ G.steer=Math.sin(t*1.1)*0.45; } else if(mode!=='drive') G.steer*=0.9;
 REF.wheels.forEach(w=>{ if(w.front) w.g.rotation.y=G.steer; }); REF.swSpin.rotation.z=-G.steer*3.2; REF.rack.position.z=G.steer*0.05;
 if(sa==='brakes'){ brakeCyc+=dt; const ph=brakeCyc%4; if(ph<2){ G.speedT=55; G.clamp=0; FL.brake.on=false; } else { G.speedT=0; G.clamp=1; FL.brake.on=true; } }
 REF.wheels.forEach(w=>{ if(w.pads){ w.pads.scale.z=1-G.clamp*0.25; } });
 const sym=G.sym||{};
 if(G.on){ let target=G.rpmT; if(G.coolT<50&&mode==='learn') target+=350; if(sym.idle==='surge') target=1100+Math.sin(t*2.2)*450; if(mode==='learn'&&sel&&sel.id==='fp'&&G.fpClog>0.65) target-=150;
  G.rpm+=(target-G.rpm)*Math.min(1,dt*3); if(sym.idle==='rough'||G.mafOff||(mode==='learn'&&sel&&sel.id==='fp'&&G.fpClog>0.65)) G.rpm+=(Math.random()-0.5)*160;
  if(sym.stall&&mode==='fix'&&Math.random()<dt*0.25){ stopEngine(); teach('💥 المكينة طفت فجأة وهي شغالة!','bad',4000); }
 } else G.rpm+=(0-G.rpm)*Math.min(1,dt*4);
 const rough=G.on&&(sym.idle==='rough'||(mode==='learn'&&sel&&sel.id==='fp'&&G.fpClog>0.65));
 AU.setEngine(G.cranking?250:G.rpm,G.on,rough&&Math.random()<0.12?0.7:0);
 G.speed+=(G.speedT-G.speed)*Math.min(1,dt*(G.brake||G.clamp?2.5:0.8)); if(!G.on&&!G.cranking&&!G.brake&&!G.sysAnim&&mode!=='drive'&&!demoOn) G.speedT=0;
 absT+=dt;
 const crankSpd=(G.on?G.rpm:G.cranking?250:0)/60*Math.PI*2*0.12*G.slow;
 crankA+=crankSpd*dt; REF.crank.rotation.z=-crankA; REF.cam.rotation.z=-crankA*0.5; REF.alt.rotation.z=-crankA*2.2; REF.crankShaft.rotation.z=-crankA; REF.comp.rotation.z=-crankA*1.6*(sa==='ac'?1:0.3); updDrivetrain(dt,crankSpd);
 if(mode==='fix'){ if(G.on) G.coolT+=((G.fan?92:105)-G.coolT)*dt*0.35; if(!G.on||sym.fanFail) G.fan=false; else if(G.coolT>=98) G.fan=true; else if(G.coolT<93) G.fan=false; } else G.fan=G.on&&(G.coolT>=98||sa==='cool');
 REF.fan.rotation.x+=(G.fan?22:0)*dt; REF.blower.rotation.y+=(sa==='ac'?25:0)*dt;
 const wSpd=G.speed/3.6/0.34*(G.dir||1); REF.wheels.forEach((w,i)=>{ let s=wSpd; if(i===0&&mode==='learn'&&sel&&sel.id==='abs'&&wheelLocked()) s=0; if(G.brake&&!G.absOn) s=0; w.spin.rotation.z-=s*dt; });
 REF.axles.forEach(a=>a.rotation.z-=wSpd*dt); if(REF.propSpin) REF.propSpin.rotation.z+=wSpd*3.5*dt; (REF.rAxles||[]).forEach(a=>a.rotation.z-=wSpd*dt);
 REF.throttle.rotation.set(Math.PI/2-G.throttle*1.35,0,0);
 const amp=G.on?(0.0012+(rough?0.004:0)+(sym.knock?0.002:0)):G.cranking?0.002:0; REF.E.position.set(rnd(-amp,amp),rnd(-amp,amp),rnd(-amp,amp));
 REF.sprays.forEach(s=>s.material.opacity*=0.82); REF.coils.forEach(c=>c.material.emissiveIntensity*=0.8);
 REF.pistons.forEach((p,i)=>{ const a=crankA+p.off; const y=0.5+0.06*Math.cos(a); p.head.position.y=y; p.rod.position.y=y-0.085; p.rod.rotation.z=Math.sin(a)*0.2;
  const ph=((a%(4*Math.PI))+4*Math.PI)%(4*Math.PI); const fire=ph<0.35; p.flash.visible=fire&&G.on&&REF.inner.visible; if(p.flash.visible) p.flash.scale.setScalar(1.1-ph*2);
  if(fire&&G.on&&t-lastFire[i]>0.05){ lastFire[i]=t; const miss=rough&&Math.random()<0.25; REF.coils[i].material.emissiveIntensity=miss?0:5; REF.sprays[i].material.opacity=miss?0.1:0.55+G.throttle*0.4; REF.sprays[i].scale.setScalar(1+G.throttle*0.8); if(sa==='ign') sendPulse(ACT.coil,'#5b9bff',2.2); } });
 const ls=mode==='learn'?sel&&sel.id:null;
 FL.air.on=G.on&&!PARTS.airHose?.out; FL.air.k=(0.4+G.rpm/2500)*G.slow; col.setHSL(0.55-clamp((G.airT+10)/70,0,1)*0.5,0.85,0.7); FL.air.setColor(ls==='iat'?col.getHex():0x9fe6ff);
 FL.exh.on=G.on&&!PARTS.muffler?.out&&!PARTS.midPipe?.out; FL.exh.k=(0.4+G.rpm/2500)*G.slow; FL.exh.setColor((ls==='o2'&&G.mix>0.3)||sym.smoke==='black'?0x333333:0xb9b9b9);
 FL.fuel.on=FL.fuel.on&&mode==='work'||(G.on||G.cranking)&&(ls==='fp'||ls==='fl'||ls==='tps'||ls==='maf'||tourOn||sa==='fuel'); FL.fuel.k=1-G.fpClog*0.7;
 FL.cool.on=G.on&&(ls==='ect'||sa==='cool'||(sa==='ac'&&G.heat)); col.setHSL(0.6-clamp((G.coolT-20)/90,0,1)*0.6,0.9,0.55); FL.cool.setColor(col.getHex()); FL.cool.k=G.coolT>88||sa==='cool'?1:0.35;
 FL.oil.on=G.on&&(ls==='op'&&G.oilLvl>0.15||sa==='lube'); FL.oil.k=clamp(G.oilLvl,0.2,1)*(0.5+G.rpm/4000);
 const acOn=sa==='ac'; FL.acHi.on=acOn&&!G.heat&&G.on; FL.acLo.on=acOn&&!G.heat&&G.on; FL.cabin.on=FL.cabin2.on=acOn; FL.cabin.setColor(G.heat?0xff8a65:0x9fe6ff); FL.cabin2.setColor(G.heat?0xff8a65:0x9fe6ff); FL.heater.on=acOn&&G.heat&&G.on;
 Object.values(FL).forEach(f=>f.update(dt));
 smokeT+=dt; const black=G.on&&((ls==='o2'&&G.mix>0.3)||sym.smoke==='black'); if(G.on&&FL.exh.on&&smokeT>(black?0.09:0.22)){ smokeT=0; puff(black); } updSmoke(dt); updSP(dt);
 if(G.on&&((ls==='knock'&&G.load>0.72)||sym.knock)){ knockAcc+=dt; if(knockAcc>rnd(0.25,0.5)){ knockAcc=0; AU.knock(); burst(car.localToWorld(V(1.5,0.55,rnd(-0.27,0.27))),V(0,1,0),'#ffd180',8,0.7,0.35,0.25); sensorSignal(byId('knock')); } }
 if(G.on&&sym.tick){ tickAcc+=dt; if(tickAcc>0.18){ tickAcc=0; AU.tick(); } }
 sigAcc+=dt; if(sigAcc>0.35){ sigAcc=0;
  if(mode==='learn'&&sel&&!(sel.id==='ckp'&&G.cut)){ if(G.on||sel.id==='fl') sensorSignal(sel,()=>{ if(G.on&&Math.random()<0.6){ sendPulse(ACT.inj,'#ffcc33',1.6); sendPulse(ACT.coil,'#5b9bff',1.6);} }); }
  else if(G.on&&mode!=='quiz'){ const s=SENSORS[Math.floor(Math.random()*14)]; if(!(R&&R.s===s&&!fixed())) sensorSignal(s); } }
 updPulses(dt);
 ecuFlash*=Math.pow(0.02,dt); REF.ecuLed.material.color.setHSL(0.38,1,0.3+ecuFlash*0.5).multiplyScalar(1+ecuFlash*3); REF.ecuLed.scale.setScalar(1+ecuFlash*1.2);
 REF.hlMat.emissiveIntensity=G.on?3:0.4; REF.heads.forEach(l=>l.intensity=G.on?60:0); REF.tlMat.emissiveIntensity=G.on?(G.brake||G.clamp?6:2):0.5;
 const hs=sel||hlS; SENSORS.forEach(s=>{ const on=hs===s; s.obj.userData.ring.material.emissiveIntensity=on?2.5+Math.sin(t*8):0.8; if(mode!=='build'&&!tweens.length&&s.obj.parent===car) s.obj.scale.setScalar(on?1.5+Math.sin(t*6)*0.12:1); });
 if(hs&&hs.obj.visible&&isVis(hs.obj)){ const w=worldOf(hs); beacon.visible=true; beacon.position.copy(w); beacon.lookAt(camera.position); beacon.scale.setScalar(1+0.25*Math.sin(t*5)); beacon.material.color.set(hs.color).multiplyScalar(2); beam.visible=true; beam.position.copy(w).add(V(0,0.3,0)); beam.material.color.set(hs.color).multiplyScalar(1.5); } else { beacon.visible=false; beam.visible=false; }
 activeHL.forEach(h=>{ if(h.material.depthTest===false) h.material.opacity=0.28+0.18*Math.sin(t*6); });
 REF.fuelLiquid.scale.y=clamp(G.fuelLvl,0.02,1); REF.floatArm.rotation.x=-(clamp(G.fuelLvl,0,1)-0.5)*1.1;
 liveAcc+=dt; if(mode==='fix'&&R&&R.panel==='scan'&&liveAcc>0.5){ liveAcc=0; const ff=body.querySelector('.scanner .ff'); if(ff){ const q=ff.querySelectorAll('span'); if(q[0]) q[0].textContent='RPM: '+Math.round(G.rpm); if(q[1]) q[1].textContent='ECT: '+Math.round(G.coolT)+'°C'; if(q[3]) q[3].textContent='SPEED: '+Math.round(G.speed)+' km/h'; } REF.scanScreen.material.color.setHSL(0.33,0.8,0.15+Math.random()*0.05); }
 if(mode==='build'&&B.t0&&B.placed.size<14){ const e=$('#bt'); if(e) e.textContent=Math.round((performance.now()-B.t0)/1000); }
 updCluster(dt,t); updScope(dt,t);
 if(!WALK.on&&(mode!=='drive'||DRV.cam===2)) controls.update(); if(!WALK.on&&camera.position.y<0.08) camera.position.y=0.08;
 updLabels(dt);
 ITEMS.update(dt,WALK.on); MECH&&MECH.update(dt); DEMO&&DEMO.update(dt); WO&&WO.update(dt); updProxy(dt); updStaticShadow(); if(!PREWARM.busy) renderer.render(scene,camera);   // v5: بدون bloom (طلب التصميم: لا توهج)
}
function resize(){ const w=innerWidth,h=innerHeight; renderer.setSize(w,h,false); composer.setPixelRatio(PR()); composer.setSize(w,h); bloom.resolution.set(w/2,h/2);
 const D=layoutDims(); const pw=D.railW+(panelOpen?D.pw:0), sh=D.tab+(LSIDE?0:(panelOpen?D.sheet:56)); const af=(w+pw)/(h+sh);
 camera.fov=af<1.25?Math.min(112,2*Math.atan(Math.tan(25*Math.PI/180)/af)*180/Math.PI):42; if(mode==='drive') camera.fov=LSIDE?52:72; if(WALK.on) camera.fov=LSIDE?70:78;
 if(sh||pw){ camera.aspect=af; camera.setViewOffset(w+pw,h+sh,pw,sh,w,h); } else { camera.aspect=w/h; camera.clearViewOffset(); }
 camera.updateProjectionMatrix(); }
addEventListener('resize',applySheet);
buildCar(cfg); addPts(0);
setXray(false); applySheet(); renderLearn(); camHome();
// الشيدرات تتجمّع بالتوازي (بدون ما تتجمد شاشة التحميل) وبعدين نسخّن الرسم ونخفي شاشة التحميل
// شاشة البداية تظهر فوراً (ما ننتظر التجهيز): التجهيز يمشي بالخلفية وانت تتفرج على القائمة
$('#load').classList.add('hidden'); window.__qReady=true; icons(); startWarm();
requestAnimationFrame(frame);
function gotoSpot(id){ if(!WORLD.spawns[id]) return false; if(mode==='drive') setMode('learn'); if(!WALK.on) walkOn(); return placeAt(id); }
// قياس على الجوال: أضف ?fps=1 للرابط → عدّاد إطارات (متوسط ثانية) + أوامر الرسم، أعلى يسار الشاشة. ما يشتغل بدون الإضافة
if(new URLSearchParams(location.search).has('fps')){ const el=document.createElement('div'); el.id='fpsBox'; el.style.cssText='position:fixed;left:8px;top:8px;z-index:9999;background:rgba(20,22,26,.82);color:#fff;font:700 15px/1.25 Tajawal,Segoe UI,sans-serif;padding:6px 10px;border-radius:8px;pointer-events:none;direction:ltr;text-align:left'; document.body.appendChild(el);
 let n=0, t0=performance.now(), lo=999; const tStart=t0; (function tick(t){ n++; if(t-t0>=1000){ const f=n*1000/(t-t0); if(t-tStart>5000) lo=Math.min(lo,f);   /* أول 5 ثواني (التحميل) ما تنحسب في الأقل */ el.innerHTML=`${f.toFixed(0)} FPS<br><small style="font-weight:500">min ${lo.toFixed(0)} · calls ${renderer.info.render.calls} · ${quality}</small>`; n=0; t0=t; } requestAnimationFrame(tick); })(t0); }
// المرحلة 4: الميكانيكا
TQ=createTorque({AU:()=>AU,toast,setBusy:v=>{busy=v;},wrong:()=>{ if(MECH) MECH.S.wrong++; }});
MECH=createMech({get TQ(){return TQ;},THREE,scene,camera,ITEMS,WORLD,renderer,mergeGeometries,buildSubs,boltOf,store,get AU(){return AU;},cfg:()=>cfg,car:()=>car,PARTS:()=>PARTS,partHits:()=>partHits,pickables:()=>pickables,canRemove,canInstall,removePart,installPart,teach,toast,renderHotbar,setBusy:v=>{busy=v;},hoodOpen:()=>G.hoodT>0.5});
DEMO=createDemo({THREE,scene,camera,ITEMS,WORLD,store,INTER,ITEM_OF,WALK:()=>WALK,findTarget,MECH:()=>MECH,toast,teach,G:()=>G,PARTS:()=>PARTS,quality:()=>quality,QG:()=>QG,mode:()=>mode,cfg:()=>cfg,AU:()=>AU,renderHotbar,standsUnder,addPts,car:()=>car,walkOn,placeAt,setHood,speak,updLights,DRV:()=>DRV});
WO=createWorkOrders({THREE,store,INTER,PARTS:()=>PARTS,MECH:()=>MECH,G:()=>G,DEMO:()=>DEMO,cfg:()=>cfg,CARS:()=>CARS,WALK:()=>WALK,toast,teach,addPts,AU:()=>AU});
MEAS=createMeasure({store,ITEMS,MECH:()=>MECH,PARTS:()=>PARTS,DEMO:()=>DEMO,cfg:()=>cfg,teach,toast,AU:()=>AU});
const _bc=o=>{ const c=new THREE.Box3().setFromObject(o).getCenter(V()); return {x:c.x,y:c.y,z:c.z}; };
window.__ws={startWarm,warmGate,saveCarState,restoreCarState,get MEAS(){return MEAS;},get TQ(){return TQ;},get DEMO(){return DEMO;},get WO(){return WO;},QG,qGov,PREWARM,MECH,boxOfPart:k=>_bc(PARTS[k].g),boxOfObj:_bc,ITEM_OF,BENCH_UNITS,LEVEL_OF,auditScene,standsUnder,startEngine,stopEngine,FASTENERS,boltOf,wrenchFits,boltHint,ITEMS,renderHotbar,PROXY,buildProxy,carStable,setProxy,MERGE_STATS,mergeCar,protectedSet,get partHits(){return partHits;},world:WORLD,gotoSpot,placeAt,interact,findTarget,INTER,underCar,carCollider,renderer,scene,get car(){return car;},camera,controls,G,PARTS:()=>PARTS,setMode,buildCar:id=>buildCar(CARS.find(c=>c.id===id)),selectSensor:id=>selectSensor(byId(id)),fixTool,pickSensor:id=>pickSensor(byId(id)),tryPlace,B,get R(){return R;},get Q(){return Q;},get J(){return J;},startQuiz,answer,setLift,setHood,setXray,strokesDemo,setInner,newCase,startJob:id=>startJob(JOBS.find(j=>j.id===id)||sensorJob(byId(id))),doStep,openSys,openComp,startSysAnim,freeTap,removePart,installPart,canRemove:k=>canRemove(PARTS[k]),canInstall:k=>canInstall(PARTS[k]),JOBS,DRV,WALK,startDemo,clutchDemo,walkOn,walkOff,setGear,setAP,driveStart,setTrans,startLesson,LESSONS,setPanel,applyQuality,get quality(){return quality;},get mode(){return mode;},get demoOn(){return demoOn;},KEYS,ghostGB,updDrive,get busy(){return busy;}};
