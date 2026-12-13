/* 地铁驾驶模拟器 · 模块：10-audio.js
   全部用 Web Audio 现场合成，不依赖任何音频文件。
   - 开关门：两遍「叮咚」提示音 + 气动滑门声
   - 发车：牵引电机由低到高的嗡鸣 + 轨道低频轰鸣 + 起步撞击
   - 行驶：随速度变化的滚动噪声与电机底噪（持续音）
*/

var AC = null, AMS = null, NOISE = null;
var rollSrc = null, rollF = null, rollG = null, mtrOsc = null, mtrG = null;
var windG = null, windF = null;

/* 首次需要用户手势才能创建/恢复 AudioContext */
function audioInit(){
  if (AC) return AC;
  try {
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    AC = new C();
    AMS = AC.createGain();
    AMS.gain.value = game.soundOn ? 2.2 * (game.vol === undefined ? 1 : game.vol) : 0;
    AMS.connect(AC.destination);
  } catch (e){ AC = null; }
  return AC;
}

function audioResume(){
  if (!audioInit()) return null;
  if (AC.state === 'suspended'){ try { AC.resume(); } catch (e) {} }
  return AC;
}

/* 声音开关变化时调用 */
function applyAudioSetting(){
  if (!AC) return;
  var t = AC.currentTime;
  AMS.gain.cancelScheduledValues(t);
  AMS.gain.setTargetAtTime(game.soundOn ? 2.2 * (game.vol === undefined ? 1 : game.vol) : 0, t, 0.05);
  if (game.soundOn) audioResume();
}

function audioReady(){
  return !!(audioInit() && game.soundOn);
}

function noiseBuf(){
  if (NOISE) return NOISE;
  var n = Math.floor(AC.sampleRate * 2), b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0);
  for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  NOISE = b;
  return b;
}

/* 单个铃音：基频 + 二次谐波，快速起音、长衰减 */
function bell(freq, t, dur, vol){
  var o1 = AC.createOscillator(), o2 = AC.createOscillator();
  var g = AC.createGain(), g2 = AC.createGain();
  o1.type = 'sine'; o1.frequency.value = freq;
  o2.type = 'sine'; o2.frequency.value = freq * 2.01;
  g2.gain.value = 0.18;
  o1.connect(g); o2.connect(g2); g2.connect(g);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.010);
  g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  g.connect(AMS);
  o1.start(t); o2.start(t);
  o1.stop(t + dur + 0.06); o2.stop(t + dur + 0.06);
}

/* 一遍「叮—咚」双音铃（开门、关门各一次，合计 4 个音） */
function playChime(t0){
  if (!audioReady()) return;
  var t = (t0 || AC.currentTime) + 0.02;
  bell(1046.5, t, 0.42, 0.20);
  bell(784.0, t + 0.19, 0.55, 0.17);
}

/* 气动滑门：带通噪声，从高频往低频扫，模拟放气+滑动 */
function doorHiss(t, dur, vol){
  var src = AC.createBufferSource();
  src.buffer = noiseBuf(); src.loop = true;
  var bp = AC.createBiquadFilter();
  bp.type = 'bandpass'; bp.Q.value = 0.9;
  bp.frequency.setValueAtTime(1600, t);
  bp.frequency.exponentialRampToValueAtTime(620, t + dur);
  var g = AC.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.06);
  g.gain.setValueAtTime(vol, t + dur * 0.68);
  g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
  src.connect(bp); bp.connect(g); g.connect(AMS);
  src.start(t); src.stop(t + dur + 0.03);

  /* 门到位的一声轻撞 */
  var o = AC.createOscillator(), og = AC.createGain();
  o.type = 'triangle';
  o.frequency.setValueAtTime(150, t + dur * 0.86);
  o.frequency.exponentialRampToValueAtTime(64, t + dur * 0.86 + 0.18);
  og.gain.setValueAtTime(0.0001, t + dur * 0.86);
  og.gain.linearRampToValueAtTime(0.10, t + dur * 0.86 + 0.02);
  og.gain.exponentialRampToValueAtTime(0.0006, t + dur * 0.86 + 0.28);
  o.connect(og); og.connect(AMS);
  o.start(t + dur * 0.86); o.stop(t + dur * 0.86 + 0.32);
}

function soundDoorOpen(){
  if (!audioReady()) return;
  playChime();
  doorHiss(AC.currentTime + 0.55, 2.0, 0.085);
}

function soundDoorClose(){
  if (!audioReady()) return;
  playChime();
  doorHiss(AC.currentTime + 0.55, 1.9, 0.075);
}

/* 起步瞬间的一记「噗」：制动释放排气 + 车体被拉动的一下闷响 */
function soundDepart(){
  if (!audioReady()) return;
  var t = AC.currentTime + 0.02;

  var bs = AC.createBufferSource(); bs.buffer = noiseBuf();
  var bbp = AC.createBiquadFilter();
  bbp.type = 'bandpass'; bbp.Q.value = 0.8;
  bbp.frequency.setValueAtTime(900, t);
  bbp.frequency.exponentialRampToValueAtTime(320, t + 0.30);
  var bg = AC.createGain();
  bg.gain.setValueAtTime(0.0001, t);
  bg.gain.linearRampToValueAtTime(0.20, t + 0.03);
  bg.gain.exponentialRampToValueAtTime(0.0006, t + 0.34);
  bs.connect(bbp); bbp.connect(bg); bg.connect(AMS);
  bs.start(t); bs.stop(t + 0.36);

  var th = AC.createOscillator(), tg = AC.createGain();
  th.type = 'triangle';
  th.frequency.setValueAtTime(88, t);
  th.frequency.exponentialRampToValueAtTime(44, t + 0.34);
  tg.gain.setValueAtTime(0.0001, t);
  tg.gain.linearRampToValueAtTime(0.22, t + 0.02);
  tg.gain.exponentialRampToValueAtTime(0.0006, t + 0.50);
  th.connect(tg); tg.connect(AMS);
  th.start(t); th.stop(t + 0.54);
}

/* ===== 牵引持续音：只要在加速就一直响，80 km/h 之前越来越响，之后恒定 ===== */

var TR_CONST = 80 / 3.6;   // 80 km/h ≈ 22.22 m/s，之后音量不再增长
var trk = null;

function ensureTraction(){
  if (trk) return;
  var t = AC.currentTime;

  /* 低频轰鸣：噪声经低通 */
  var rum = AC.createBufferSource();
  rum.buffer = noiseBuf(); rum.loop = true;
  var rlp = AC.createBiquadFilter();
  rlp.type = 'lowpass'; rlp.Q.value = 0.7; rlp.frequency.value = 130;
  var rg = AC.createGain(); rg.gain.value = 0.0001;
  rum.connect(rlp); rlp.connect(rg); rg.connect(AMS);
  rum.start(t);

  /* 牵引电机：两个失谐三角波 + 低通 */
  var oscs = [], mgs = [];
  var base = [1.0, 1.51];
  for (var i = 0; i < 2; i++){
    var o = AC.createOscillator();
    o.type = 'triangle'; o.frequency.value = 46 * base[i];
    var f = AC.createBiquadFilter();
    f.type = 'lowpass'; f.Q.value = 1.6; f.frequency.value = 420;
    var g = AC.createGain(); g.gain.value = 0.0001;
    o.connect(f); f.connect(g); g.connect(AMS);
    o.start(t);
    oscs.push(o); mgs.push({ f: f, g: g, k: base[i] });
  }

  trk = { rum: rum, rlp: rlp, rg: rg, oscs: oscs, mgs: mgs };
}

/* 牵引音：跟随车速固定在这个速度的音量——加速时变大，匀速时保持不变，只有停车才消失 */
function tractionUpdate(v){
  ensureTraction();
  var t = AC.currentTime;
  var rolling = v > 0.15;                            // 只要还在跑就一直有声
  var f = Math.min(1, Math.max(0, v / TR_CONST));    // 0..1，80 km/h 封顶

  var mag = (game.train === 'maglev');
  var rumVol = rolling ? (0.045 + 0.175 * f) * (mag ? 0.22 : 1) : 0.0001;
  var motVol = rolling ? (0.030 + 0.115 * f) * (mag ? 0.85 : 1) : 0.0001;
  var fM = mag ? Math.min(1, f * 1.6) : f;

  trk.rg.gain.setTargetAtTime(rumVol, t, rolling ? 0.30 : 0.25);
  trk.rlp.frequency.setTargetAtTime(120 + 200 * f, t, 0.30);
  for (var i = 0; i < trk.mgs.length; i++){
    var m = trk.mgs[i];
    m.g.gain.setTargetAtTime(motVol * (i === 0 ? 1 : 0.55), t, rolling ? 0.30 : 0.25);
    m.f.frequency.setTargetAtTime(mag ? 1100 + 2400 * fM : 420 + 830 * f, t, 0.30);
    trk.oscs[i].frequency.setTargetAtTime(((mag ? 90 : 46) + (mag ? 190 : 86) * fM) * m.k, t, 0.35);
  }
}

/* ===== 制动「呲——」声：一整条连续的高频长嘶，不是一下一下的“呲呲”，
   急刹最大、普通制动小一档，音量随车速降低由大变小 ===== */

var brk = null;

function ensureBrake(){
  if (brk) return;
  var t = AC.currentTime;
  var src = AC.createBufferSource();
  src.buffer = noiseBuf(); src.loop = true;

  /* 把低频全部削掉，只留尖锐的气流 */
  var hp = AC.createBiquadFilter();
  hp.type = 'highpass'; hp.frequency.value = 3600; hp.Q.value = 0.7;
  var hp2 = AC.createBiquadFilter();
  hp2.type = 'highpass'; hp2.frequency.value = 4600; hp2.Q.value = 0.7;

  /* 主气声带：又高又窄，像气阀在持续地漏气 */
  var bp = AC.createBiquadFilter();
  bp.type = 'bandpass'; bp.frequency.value = 7000; bp.Q.value = 1.1;

  /* 更亮的一层，避免听起来发闷 */
  var bp2 = AC.createBiquadFilter();
  bp2.type = 'bandpass'; bp2.frequency.value = 9800; bp2.Q.value = 0.9;
  var g2 = AC.createGain(); g2.gain.value = 0.45;

  var mix = AC.createGain(); mix.gain.value = 1;
  var g = AC.createGain(); g.gain.value = 0.0001;

  src.connect(hp); hp.connect(hp2);
  hp2.connect(bp); bp.connect(mix);
  hp2.connect(bp2); bp2.connect(g2); g2.connect(mix);
  mix.connect(g); g.connect(AMS);
  src.start(t);
  brk = { src: src, bp: bp, g: g };
}

function brakeUpdate(v){
  ensureBrake();
  var t = AC.currentTime;
  var f = Math.min(1, Math.max(0, v / TR_CONST));   // 越慢越轻

  var target = 0.0001, tc = 0.35;
  if (game.ebOn && v > 0.05){
    /* 急刹：长呲声，随车速降低由大减小 */
    target = 0.020 + 0.062 * f;
    brk.bp.frequency.setTargetAtTime(6600 + 2600 * f, t, 0.3);
    tc = 0.25;
  } else if (game.notch < 0 && v > 0.05){
    /* 普通制动：同音色，音量小一档 */
    target = 0.008 + 0.024 * f;
    brk.bp.frequency.setTargetAtTime(6200 + 2200 * f, t, 0.3);
  }
  brk.g.gain.setTargetAtTime(target, t, tc);
}

/* 行驶持续音：滚动噪声 + 电机底噪，随速度变化 */
function ensureLoop(){
  if (rollSrc) return;
  var t = AC.currentTime;
  rollSrc = AC.createBufferSource();
  rollSrc.buffer = noiseBuf(); rollSrc.loop = true;
  rollF = AC.createBiquadFilter();
  rollF.type = 'lowpass'; rollF.frequency.value = 240; rollF.Q.value = 0.6;
  rollG = AC.createGain(); rollG.gain.value = 0.0001;
  rollSrc.connect(rollF); rollF.connect(rollG); rollG.connect(AMS);
  rollSrc.start(t);

  mtrOsc = AC.createOscillator();
  mtrOsc.type = 'sawtooth'; mtrOsc.frequency.value = 62;
  var mlp = AC.createBiquadFilter();
  mlp.type = 'lowpass'; mlp.frequency.value = 620; mlp.Q.value = 4;
  mtrG = AC.createGain(); mtrG.gain.value = 0.0001;
  mtrOsc.connect(mlp); mlp.connect(mtrG); mtrG.connect(AMS);
  mtrOsc.start(t);

  /* 风噪：速度高起来才有的一层「呼——」 */
  var wsrc = AC.createBufferSource();
  wsrc.buffer = noiseBuf(); wsrc.loop = true;
  var wbp = AC.createBiquadFilter();
  wbp.type = 'bandpass'; wbp.frequency.value = 620; wbp.Q.value = 0.55;
  var wlp = AC.createBiquadFilter();
  wlp.type = 'lowpass'; wlp.frequency.value = 2400;
  windG = AC.createGain(); windG.gain.value = 0.0001;
  wsrc.connect(wbp); wbp.connect(wlp); wlp.connect(windG); windG.connect(AMS);
  wsrc.start(t);
  windF = wbp;
}

/* 每帧调用：v 为车速 m/s */

function audioUpdate(v){
  if (!AC) return;
  ensureLoop();
  tractionUpdate(v);
  brakeUpdate(v);
  var t = AC.currentTime;
  var sp = Math.min(1, Math.max(0, v / vmaxNow()));
  rollG.gain.setTargetAtTime(0.010 + sp * 0.042, t, 0.25);
  rollF.frequency.setTargetAtTime(210 + sp * 780, t, 0.25);
  mtrG.gain.setTargetAtTime(sp * 0.014, t, 0.25);
  mtrOsc.frequency.setTargetAtTime(56 + sp * 120, t, 0.25);

  /* 风声：车速越高越明显，低速完全听不到 */
  if (windG){
    var wf = clamp((sp - 0.42) / 0.58, 0, 1);
    var wv = game.soundOn ? Math.pow(wf, 1.35) * (isMag() ? 0.055 : 0.045) : 0;
    windG.gain.setTargetAtTime(Math.max(0.0001, wv), t, 0.35);
    windF.frequency.setTargetAtTime(520 + 900 * wf, t, 0.35);
  }

  /* 起步瞬间触发一次发车声 */
  if (game.door === 'closed' && v > 0.45 && !game.sndRun){
    game.sndRun = true;
    soundDepart();
  }
  if (v < 0.06 && game.sndRun) game.sndRun = false;
}

/* 暂停 / 退出：整体静音（不改动各个音源的状态，恢复时原样接上） */
function audioSilence(){
  if (!AC) return;
  var t = AC.currentTime;
  AMS.gain.cancelScheduledValues(t);
  AMS.gain.setTargetAtTime(0.0001, t, 0.02);
}

function audioUnsilence(){
  if (!AC) return;
  var t = AC.currentTime;
  AMS.gain.cancelScheduledValues(t);
  AMS.gain.setTargetAtTime(game.soundOn ? 2.2 * (game.vol === undefined ? 1 : game.vol) : 0, t, 0.05);
}
