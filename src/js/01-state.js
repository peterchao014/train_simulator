/* 地铁驾驶模拟器 · 模块：01-state.js */
'use strict';

var OVST = false;   // 当前为露天高架站

var game = {
  v: 0,              // 车速 m/s
  notch: 0,          // 手柄级位：-30..100
  dist: 1000,        // 累计里程 m（出生即停在停车标上）
  odoBase: 1000,     // 里程表零点（HUD 从这里开始计 0）
  nextStop: 1000,    // 下一站停车标里程 m（同时也是站台末端）
  stations: 0,
  moving: false,
  holdStop: false,   // 本站已完成开关门，站台/停车标保持
  stoppedAt: true,   // 出生即停在停车标
  dwellNeed: 5,      // 本站开门后需等待的秒数（首次 5s，之后 3.5s）
  door: 'open',      // 出生时车门已打开
  doorP: 1,          // 门开度 0..1
  dwell: 0,          // 开门后的停留时间
  dwellReady: false,
  closeHinted: false, // 关门提示只弹一次
  plats: [],          // 已存在过的站台世界里程区间（驶离时短期保留，避免站台突然消失）
  msg: '', msgColor: '#9fe8ff', msgT: -9999,
  screen: 'menu',     // menu / about / play / select / route
  city: '', env: null, rain: false, wiper: false, lampOn: false, over: 0, pickCity: '',
  paused: false,      // 暂停面板
  ebOn: false,        // 急刹进行中
  eb: 0,              // 急刹冷却剩余秒数
  aboutScroll: 0,     // “关于”页的滚动量（px）
  soundOn: true,      // 设置项：声音开关
  vol: 1,             // 设置项：音量 0..1
  train: 'metro',     // 设置项：列车类型 metro / maglev
  sndRun: false,      // 发车音效是否已触发（起步一次）
  stopIdx: 0,         // 下一站序号
  nextName: '',       // 下一站名称
  finalRun: false,    // 全线跑完后的终点直道段
  straightFrom: 0,    // 从该里程起线路为直线
  finished: false     // 已在终点停车牌停住，本轮结束
};

/* 声音开关的持久化（file:// 下 localStorage 可能不可用，全部包起来） */
function loadSoundPref(){
  try {
    var v = window.localStorage.getItem('metro_sound');
    if (v === '0') game.soundOn = false;
    else if (v === '1') game.soundOn = true;
    var gv = parseFloat(window.localStorage.getItem('metro_vol'));
    if (!isNaN(gv)) game.vol = Math.max(0, Math.min(1, gv));
    var tk = window.localStorage.getItem('metro_train');
    if (tk === 'metro' || tk === 'maglev') game.train = tk;
  } catch (e) {}
}
function saveSoundPref(){
  try {
    window.localStorage.setItem('metro_sound', game.soundOn ? '1' : '0');
    window.localStorage.setItem('metro_vol', String(game.vol));
    window.localStorage.setItem('metro_train', game.train || 'metro');
  } catch (e) {}
}

var VMAX = 41.7;     // 地铁 ≈150 km/h（限速 120，可超速到 150）
var MAG_VMAX = 125.0;    // 磁浮 450 km/h（限速 420）
var MAG_LIMIT = 116.7;   // 磁浮限速 420 km/h

function isMag(){ return game.train === 'maglev'; }
function vmaxNow(){ return isMag() ? MAG_VMAX : VMAX; }
function limitNow(){ return isMag() ? MAG_LIMIT : 120 / 3.6; }
function limitKmh(){ return isMag() ? 420 : 120; }
function vmaxKmh(){ return isMag() ? 450 : 150; }

var STOP_BACK = 5;   // 停车标比站台末端（端墙）靠后 5m

var DOOR_WAIT = 3.5; // 常规开门后必须等待的时间（秒）

/* ---------- 城市 / 线路 / 地上地下环境 ---------- */

var CITIES = {
  '北京': { env: [0,0,0,1,1,1], names: ['国贸','建国门','东单','西直门','知春路','回龙观'], desc: '前 3 站地下 · 后 3 站高架' },
  '上海': { env: [0,0,0,0,0,0], names: ['人民广场','静安寺','徐家汇','陆家嘴','世纪大道','中山公园'], desc: '全线地下隧道' },
  '重庆': { env: [1,1,1,1,1,1], names: ['较场口','临江门','小什字','两路口','大坪','红旗河沟'], desc: '全线高架 · 白天（可能下雨）' }
};

var CITY_KEYS = ['北京', '上海', '重庆'];

/* 磁浮模式只有上海，两个站名循环（龙阳路 / 浦东国际机场），全线高架 */
var MAG_CITY = '上海';
var MAG_CITIES = {
  '上海': { env: [1,1],
            names: ['龙阳路','浦东国际机场'],
            desc: '磁浮示范线 · 全线高架 · 站间 15 km' }
};

var STATION0 = 1000, STATION_GAP = 1200;

/* 跑完最后一站后的直道长度（终点停车牌就在末端） */
function endRunLen(){ return isMag() ? 2200 : 700; }

function routeNames(){
  var C = isMag() ? MAG_CITIES[MAG_CITY] : CITIES[game.city];
  return (C && C.names) ? C.names : [];
}

/* 由里程推出“下一站”的序号 / 位置 / 名称；超出末站即为终点直道 */
function nextStopInfo(from){
  var G = gapNow(), names = routeNames(), last = names.length - 1;
  var k = Math.floor((from - STATION0) / G) + 1;
  if (k > last){
    return { idx: last + 1, pos: stationPos(last) + endRunLen(), name: '终点停车牌', final: true };
  }
  return { idx: k, pos: stationPos(k), name: names[k] || '', final: false };
}

/* 切到下一个停车点（含终点直道） */
function gotoNextStop(){
  var info = nextStopInfo(game.dist);
  setNextStation(info.pos);
  game.stopIdx = info.idx;
  game.nextName = info.name;
  game.finalRun = !!info.final;
  if (info.final) game.straightFrom = stationPos(routeNames().length - 1);
}

/* 磁浮线：只保留两站（龙阳路 — 浦东国际机场），站间 15 km */
var MAG_GAP = 15000;

function gapNow(){ return isMag() ? MAG_GAP : STATION_GAP; }

function stationPos(i){ return STATION0 + i * gapNow(); }

function nextStationAfter(d){
  var G = gapNow();
  var k = Math.floor((d - STATION0) / G) + 1;
  if (k > 100) k = 100;
  return STATION0 + k * G;
}

/* ============================================================
   地下 → 地上的爬坡：坡脚在站界前 RAMP_LEN 处，坡顶在站界前 80m，
   坡顶之后就是平的高架，站台正好落在平段上
   ============================================================ */
var RAMP_LEN = 440, RAMP_H = 24.0, RAMP_TOP_BACK = 80;

/* 坡道剖面：坡脚 → 坡顶线性升到 RAMP_H，坡顶之后一直保持在高架上 */
function rampAt(d){
  if (!game.env) return null;
  var hit = null;
  for (var i = 0; i < game.env.length - 1; i++){
    if (game.env[i] !== 0 || game.env[i + 1] !== 1) continue;
    var b = stationPos(i + 1);
    var top = b - RAMP_TOP_BACK;
    var s0 = top - RAMP_LEN;
    if (d < s0) continue;
    if (d <= top){
      var k0 = (d - s0) / RAMP_LEN;
      hit = { k: k0, s: s0, top: top, lift: RAMP_H * (k0 * k0 * (3 - 2 * k0)) };
    } else {
      hit = { k: 1, s: s0, top: top, lift: RAMP_H };
    }
  }
  return hit;
}

function liftAt(d){
  var r = rampAt(d);
  return r ? r.lift : 0;
}

/* 开口度：0 隧道 / 1 露天；坡道上随着上升逐步“透气”，到坡顶彻底露天 */
function envAt(d){
  if (!game.env) return 0;
  var r = rampAt(d);
  if (r){
    if (r.k >= 0.999) return 1;
    return clamp((r.k - 0.92) / 0.08, 0, 1);
  }
  var i = Math.floor((d - STATION0) / gapNow());
  if (i < 0) i = 0;
  if (i > 5) i = 5;
  return game.env[i];
}

/* 雨 / 雨刮 */

var RAIN = { drops: [], on: false, wipe: 0, clear: 0, phase: 0 };

function startCity(c){
  if (isMag()) c = MAG_CITY;
  var C = isMag() ? MAG_CITIES[c] : CITIES[c];
  game.city = c;
  game.env = C.env.slice();
  game.rain = (C.env.indexOf(1) >= 0) ? (Math.random() < 0.5) : false;
  RAIN.on = game.rain; RAIN.drops.length = 0; RAIN.wipe = 0; RAIN.clear = 0; RAIN.phase = 0;
  game.wiper = false; game.lampOn = false;
  game.dist = STATION0; game.odoBase = STATION0; game.nextStop = STATION0;
  game.v = 0; game.notch = 0; game.stations = 0; game.plats = [];
  game.door = 'open'; game.doorP = 1; game.dwell = 0; game.dwellReady = false;
  game.stoppedAt = true; game.moving = false; game.holdStop = false;
  game.dwellNeed = 5; game.closeHinted = false; game.paused = false;
  game.stopIdx = 0; game.nextName = C.names[0] || '';
  game.finalRun = false; game.finished = false; game.straightFrom = 0;
  game.screen = 'play'; lastT = 0;
}

function setNextStation(ns){
  var oldE = game.nextStop + STOP_BACK;
  if (Math.abs(oldE - game.dist) < PLAT_LEN + 120){
    var dup = false;
    for (var i = 0; i < game.plats.length; i++) if (Math.abs(game.plats[i].e - oldE) < 1) dup = true;
    if (!dup) game.plats.push({ s: oldE - PLAT_LEN, e: oldE });
  }
  game.nextStop = ns;
}

function toast(msg, color){
  game.msg = msg;
  game.msgColor = color || '#9fe8ff';
  game.msgT = performance.now();
}

/* ---------------- 布局 / 强制横版 ---------------- */

function layout(){
  sw = window.innerWidth;
  sh = window.innerHeight;
  portrait = sh > sw;                 // 只根据窗口比例判断，不读设备方向
  gW = portrait ? sh : sw;
  gH = portrait ? sw : sh;

  stage.style.width  = gW + 'px';
  stage.style.height = gH + 'px';
  stage.style.transform = portrait
      ? 'translateX(' + sw + 'px) rotate(90deg)'
      : 'none';

  dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width  = Math.round(gW * dpr);
  cv.height = Math.round(gH * dpr);
  cv.style.width  = '100%';
  cv.style.height = '100%';

  FOCAL = gH * 1.05;
  baseCY = gH * 0.545;
}

/* 屏幕坐标 -> 舞台内部坐标（考虑 90° 旋转） */

function toLocal(px, py){
  if (portrait) return [py, sw - px];
  return [px, py];
}

/* 手柄级位 -> 轨道位置的非线性映射：
   中间 ±6 级放大 2.2 倍，让 1~3 这种小牵引量有足够行程，不会一拖就滑回 0 */

var NOTCH_LO = -30, NOTCH_HI = 100, NOTCH_FINE = 6, NOTCH_GAIN = 3.5;

function notchW(n){
  if (n <= -NOTCH_FINE) return n - NOTCH_LO;
  if (n < NOTCH_FINE)   return (-NOTCH_FINE - NOTCH_LO) + (n + NOTCH_FINE) * NOTCH_GAIN;
  return (-NOTCH_FINE - NOTCH_LO) + 2 * NOTCH_FINE * NOTCH_GAIN + (n - NOTCH_FINE);
}

var NOTCH_W_TOP = notchW(NOTCH_HI);

function leverY(n, G){
  var t = (NOTCH_W_TOP - notchW(n)) / NOTCH_W_TOP;
  return G.y + G.knobH / 2 + t * (G.h - G.knobH);
}

/* 级位吸附：±3 以内回到 0 位 */

function snapNotch(n){ return (n > -4 && n < 4) ? 0 : n; }

function notchFromY(ly, G){
  var t = clamp((ly - (G.y + G.knobH / 2)) / (G.h - G.knobH), 0, 1);
  var w = NOTCH_W_TOP * (1 - t);
  var n;
  if (w >= notchW(NOTCH_FINE))       n = NOTCH_FINE + (w - notchW(NOTCH_FINE));
  else if (w >= notchW(-NOTCH_FINE)) n = -NOTCH_FINE + (w - notchW(-NOTCH_FINE)) / NOTCH_GAIN;
  else                               n = NOTCH_LO + w;
  n = Math.round(n);
  if (n > -4 && n < 4) n = 0;       // ±3 以内自动吸附到 0 位
  return clamp(n, NOTCH_LO, NOTCH_HI);
}

/* ---------------- 手柄几何 ---------------- */

function leverGeom(){
  var w = gH * 0.088;
  var h = gH * 0.56;
  return {
    x: gW - gH * 0.255,
    y: gH * 0.305,
    w: w,
    h: h,
    knobH: Math.max(26, gH * 0.086)
  };
}

/* ============================================================
   物理更新
   ============================================================ */
