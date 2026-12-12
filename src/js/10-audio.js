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

/* 发车：制动释放排气「噗」+ 低频轨道轰鸣 + 由低到高、偏温暖的牵引电机声 */
function soundDepart(){
  if (!audioReady()) return;
  var t = AC.currentTime + 0.02;

  /* ① 制动释放：一拍短促的排气噪声 */
  var bs = AC.createBufferSource(); bs.buffer = noiseBuf();
  var bbp = AC.createBiquadFilter();
  bbp.type = 'bandpass'; bbp.Q.value = 0.8;
  bbp.frequency.setValueAtTime(900, t);
  bbp.frequency.exponentialRampToValueAtTime(320, t + 0.30);
  var bg = AC.createGain();
  bg.gain.setValueAtTime(0.0001, t);
  bg.gain.linearRampToValueAtTime(0.085, t + 0.03);
  bg.gain.exponentialRampToValueAtTime(0.0006, t + 0.34);
  bs.connect(bbp); bbp.connect(bg); bg.connect(AMS);
  bs.start(t); bs.stop(t + 0.36);

  /* ② 低频轰鸣：轨道与车体被拉动的闷响，缓慢抬起、拖长 */
  var src = AC.createBufferSource();
  src.buffer = noiseBuf(); src.loop = true;
  var lp = AC.createBiquadFilter();
  lp.type = 'lowpass'; lp.Q.value = 0.7;
  lp.frequency.setValueAtTime(120, t);
  lp.frequency.linearRampToValueAtTime(300, t + 3.4);
  var g1 = AC.createGain();
  g1.gain.setValueAtTime(0.0001, t);
  g1.gain.linearRampToValueAtTime(0.14, t + 0.55);
  g1.gain.linearRampToValueAtTime(0.075, t + 2.8);
  g1.gain.exponentialRampToValueAtTime(0.0008, t + 4.2);
  src.connect(lp); lp.connect(g1); g1.connect(AMS);
  src.start(t); src.stop(t + 4.3);

  /* ③ 牵引电机：两个略微失谐的三角波叠在一起，低通随转速打开，比纯锯齿柔和得多 */
  var freqs = [[1.0, 0.055], [1.5, 0.030]];
  for (var i = 0; i < freqs.length; i++){
    var o = AC.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(46 * freqs[i][0], t);
    o.frequency.exponentialRampToValueAtTime(132 * freqs[i][0], t + 3.8);
    var f = AC.createBiquadFilter();
    f.type = 'lowpass'; f.Q.value = 1.6;
    f.frequency.setValueAtTime(420, t);
    f.frequency.linearRampToValueAtTime(1250, t + 3.8);
    var g = AC.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(freqs[i][1], t + 0.8);
    g.gain.linearRampToValueAtTime(freqs[i][1] * 0.7, t + 3.0);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 4.4);
    o.connect(f); f.connect(g); g.connect(AMS);
    o.start(t); o.stop(t + 4.5);
  }
}

/* 轨缝撞击：一记短促的低频「哐」，成对出现（一节车厢两个转向架） */
function clackPair(t, vol){
  for (var k = 0; k < 2; k++){
    var tk = t + k * 0.085;
    var bs = AC.createBufferSource();
    bs.buffer = noiseBuf();
    var bp = AC.createBiquadFilter();
    bp.type = 'bandpass'; bp.Q.value = 1.1;
    bp.frequency.setValueAtTime(620, tk);
    bp.frequency.exponentialRampToValueAtTime(240, tk + 0.10);
    var g = AC.createGain();
    g.gain.setValueAtTime(0.0001, tk);
    g.gain.linearRampToValueAtTime(vol, tk + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0006, tk + 0.16);
    bs.connect(bp); bp.connect(g); g.connect(AMS);
    bs.start(tk); bs.stop(tk + 0.18);

    var o = AC.createOscillator(), og = AC.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(96, tk);
    o.frequency.exponentialRampToValueAtTime(52, tk + 0.12);
    og.gain.setValueAtTime(0.0001, tk);
    og.gain.linearRampToValueAtTime(vol * 1.15, tk + 0.010);
    og.gain.exponentialRampToValueAtTime(0.0006, tk + 0.19);
    o.connect(og); og.connect(AMS);
    o.start(tk); o.stop(tk + 0.21);
  }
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
var nextClack = 0;

function audioUpdate(v){
  if (!AC) return;
  ensureLoop();
  var t = AC.currentTime;
  var sp = Math.min(1, Math.max(0, v / VMAX));
  rollG.gain.setTargetAtTime(0.010 + sp * 0.042, t, 0.25);
  rollF.frequency.setTargetAtTime(210 + sp * 780, t, 0.25);
  mtrG.gain.setTargetAtTime(sp * 0.014, t, 0.25);
  mtrOsc.frequency.setTargetAtTime(56 + sp * 120, t, 0.25);

  /* 轨缝节奏：速度越快间隔越短，低速／停车就没有 */
  if (v > 1.2){
    if (!nextClack) nextClack = t + 0.15;
    if (t >= nextClack){
      var gap = Math.max(0.30, Math.min(3.2, 11 / v));
      clackPair(t + 0.01, 0.030 + sp * 0.030);
      nextClack = t + gap;
    }
  } else {
    nextClack = 0;
  }

  /* 起步瞬间触发一次发车声 */
  if (game.door === 'closed' && v > 0.45 && !game.sndRun){
    game.sndRun = true;
    soundDepart();
  }
  if (v < 0.06 && game.sndRun) game.sndRun = false;
}