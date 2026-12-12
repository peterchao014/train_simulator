/* 地铁驾驶模拟器 · 模块：10-audio.js
   全部用 Web Audio 现场合成，不依赖任何音频文件。
   - 开关门：两遍「叮咚」提示音 + 气动滑门声
   - 发车：牵引电机由低到高的嗡鸣 + 轨道低频轰鸣 + 起步撞击
   - 行驶：随速度变化的滚动噪声与电机底噪（持续音）
*/

var AC = null, AMS = null, NOISE = null;
var rollSrc = null, rollF = null, rollG = null, mtrOsc = null, mtrG = null;

/* 首次需要用户手势才能创建/恢复 AudioContext */
function audioInit(){
  if (AC) return AC;
  try {
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    AC = new C();
    AMS = AC.createGain();
    AMS.gain.value = game.soundOn ? 2.2 : 0;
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
  AMS.gain.setTargetAtTime(game.soundOn ? 2.2 : 0, t, 0.05);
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

/* 叮咚叮咚：两遍「高—低」双音铃 */
function playChime(t0){
  if (!audioReady()) return;
  var t = (t0 || AC.currentTime) + 0.02;
  for (var k = 0; k < 2; k++){
    var tt = t + k * 0.62;
    bell(1046.5, tt, 0.42, 0.20);
    bell(784.0, tt + 0.19, 0.55, 0.17);
  }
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

/* 发车：低频轰鸣 + 牵引电机啸叫（音高上扬）+ 起步撞击 */
function soundDepart(){
  if (!audioReady()) return;
  var t = AC.currentTime + 0.02;

  var src = AC.createBufferSource();
  src.buffer = noiseBuf(); src.loop = true;
  var lp = AC.createBiquadFilter();
  lp.type = 'lowpass'; lp.Q.value = 0.7;
  lp.frequency.setValueAtTime(150, t);
  lp.frequency.exponentialRampToValueAtTime(340, t + 2.6);
  var g1 = AC.createGain();
  g1.gain.setValueAtTime(0.0001, t);
  g1.gain.linearRampToValueAtTime(0.15, t + 0.35);
  g1.gain.linearRampToValueAtTime(0.09, t + 2.0);
  g1.gain.exponentialRampToValueAtTime(0.0008, t + 3.0);
  src.connect(lp); lp.connect(g1); g1.connect(AMS);
  src.start(t); src.stop(t + 3.1);

  var o = AC.createOscillator();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(52, t);
  o.frequency.exponentialRampToValueAtTime(215, t + 2.4);
  var lp2 = AC.createBiquadFilter();
  lp2.type = 'lowpass'; lp2.Q.value = 5;
  lp2.frequency.setValueAtTime(280, t);
  lp2.frequency.exponentialRampToValueAtTime(1500, t + 2.4);
  var g2 = AC.createGain();
  g2.gain.setValueAtTime(0.0001, t);
  g2.gain.linearRampToValueAtTime(0.052, t + 0.55);
  g2.gain.linearRampToValueAtTime(0.030, t + 2.0);
  g2.gain.exponentialRampToValueAtTime(0.0008, t + 2.9);
  o.connect(lp2); lp2.connect(g2); g2.connect(AMS);
  o.start(t); o.stop(t + 3.0);

  var o3 = AC.createOscillator(), g3 = AC.createGain();
  o3.type = 'triangle';
  o3.frequency.setValueAtTime(96, t);
  o3.frequency.exponentialRampToValueAtTime(46, t + 0.26);
  g3.gain.setValueAtTime(0.0001, t);
  g3.gain.linearRampToValueAtTime(0.13, t + 0.02);
  g3.gain.exponentialRampToValueAtTime(0.0008, t + 0.42);
  o3.connect(g3); g3.connect(AMS);
  o3.start(t); o3.stop(t + 0.46);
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
}

/* 每帧调用：v 为车速 m/s */
function audioUpdate(v){
  if (!AC) return;
  ensureLoop();
  var t = AC.currentTime;
  var sp = Math.min(1, Math.max(0, v / VMAX));
  rollG.gain.setTargetAtTime(0.010 + sp * 0.048, t, 0.25);
  rollF.frequency.setTargetAtTime(220 + sp * 900, t, 0.25);
  mtrG.gain.setTargetAtTime(sp * 0.016, t, 0.25);
  mtrOsc.frequency.setTargetAtTime(58 + sp * 150, t, 0.25);

  /* 起步瞬间触发一次发车声 */
  if (game.door === 'closed' && v > 0.45 && !game.sndRun){
    game.sndRun = true;
    soundDepart();
  }
  if (v < 0.06 && game.sndRun) game.sndRun = false;
}