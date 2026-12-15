/* 地铁驾驶模拟器 · 模块：00-core.js */
'use strict';

/* ============================================================
   地铁驾驶模拟器 · 第一人称驾驶舱 · 单文件 Canvas 实现
   ============================================================ */

var stage = document.getElementById('stage');

var cv = document.getElementById('cv');

var ctx = cv.getContext('2d', { alpha:false });

var gW = 0, gH = 0, dpr = 1, sw = 0, sh = 0, portrait = false;

var FOCAL = 800, cxS = 0, cyS = 0, baseCY = 0;

var CAMY = 2.15;              // 司机眼高（米）

var camOff = 0;

/* ---------------- 工具函数 ---------------- */

function clamp(v, a, b){ return v < a ? a : (v > b ? b : v); }

function fog(z){ return clamp((z - 6) / 58, 0, 1); }

function mix(c1, c2, t){
  return 'rgb(' + Math.round(c1[0] + (c2[0]-c1[0])*t) + ',' +
                  Math.round(c1[1] + (c2[1]-c1[1])*t) + ',' +
                  Math.round(c1[2] + (c2[2]-c1[2])*t) + ')';
}

function rr(x, y, w, h, r){
  r = Math.min(r, Math.abs(w)/2, Math.abs(h)/2);
  ctx.beginPath();
  ctx.moveTo(x+r, y);
  ctx.arcTo(x+w, y, x+w, y+h, r);
  ctx.arcTo(x+w, y+h, x, y+h, r);
  ctx.arcTo(x, y+h, x, y, r);
  ctx.arcTo(x, y, x+w, y, r);
  ctx.closePath();
}

var FONT_STACK = '-apple-system,"PingFang SC","Noto Sans SC","Microsoft YaHei",sans-serif';

function txt(s, x, y, size, color, align, weight){
  ctx.font = (weight || 600) + ' ' + size + 'px ' + FONT_STACK;
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

/* 线路中心线偏移（缓和的 S 弯，制造真实曲线感） */

/* 旧的整体横移（现已不用，保留接口） */
function OFF(d){ return 0; }

/* 线路走向：曲率随里程缓慢变化——有直道，也有随机左右的弯 */
var KMAX = 1 / 820;                 // 最大曲率（半径约 950 m）
var B_N = 64, B_ZMAX = 280;         // 曲率积分表：0..280 m，64 段
var BENDS = new Float64Array(B_N + 2);

/* 某里程处的曲率：几条长波正弦叠加 + 一段“直道”死区，进出弯用平滑过渡 */
function curvAt(w){
  var t = w * 0.001;
  var v = 0.62 * Math.sin(t * 1.35 + 0.4) +
          0.46 * Math.sin(t * 2.70 + 2.3) +
          0.30 * Math.sin(t * 5.10 + 4.1);
  var a = Math.abs(v);
  if (a < 0.30) return 0;                       // 这一段是直的
  var q = Math.min(1, (a - 0.30) / 0.72);
  q = q * q * (3 - 2 * q);                      // 平滑进出弯
  return (v < 0 ? -1 : 1) * q * KMAX;
}

/* 每帧按当前里程把曲率积分成横向偏移表（相对相机） */
function buildBend(){
  var step = B_ZMAX / B_N, i, k, acc = 0, slope = 0;
  BENDS[0] = 0;
  for (i = 0; i < B_N; i++){
    var u = (i + 0.5) * step;
    var w = game.dist + u;
    k = (game.finalRun && w > game.straightFrom) ? 0 : curvAt(w);
    acc += slope * step + 0.5 * k * step * step;
    slope += k * step;
    BENDS[i + 1] = acc;
  }
  BENDS[B_N + 1] = acc + slope * step;
}

/* 相对相机的横向偏移（米）：表内线性插值，超出范围按末端斜率延长 */
var BEND_F = 1;                     // 0=隧道内（不弯） 1=露天
function bendAt(z){
  if (!(z > 0)) return 0;
  var step = B_ZMAX / B_N;
  var f = z / step, i = Math.floor(f);
  var v;
  if (i >= B_N) v = BENDS[B_N + 1];
  else {
    var t = f - i;
    v = BENDS[i] * (1 - t) + BENDS[i + 1] * t;
  }
  return v * BEND_F;
}

/* 透视投影：局部横向坐标 lx、相对地面高度 y、前方距离 z */

var LIFT_NOW = 0;      // 相机所在里程的轨道高程（爬坡时不断变化）

/* 过渡期把隧道画到离屏画布上，再整层淡出，避免出洞时硬切 */
var tunCv = null, tunCtx = null;
function tunnelLayerBegin(){
  if (!tunCv){
    tunCv = document.createElement('canvas');
    tunCtx = tunCv.getContext('2d');
  }
  if (tunCv.width !== cv.width || tunCv.height !== cv.height){
    tunCv.width = cv.width; tunCv.height = cv.height;
  }
  tunCtx.setTransform(1, 0, 0, 1, 0, 0);
  tunCtx.clearRect(0, 0, tunCv.width, tunCv.height);
  tunCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  var real = ctx;
  ctx = tunCtx;
  return real;
}
function tunnelLayerEnd(real){ ctx = real; }
function P(lx, y, z){
  var off = OFF(game.dist + z) - camOff;
  var x = lx + off + bendAt(z);
  var zr = z;
  if (zr < 0.22) zr = 0.22;             // 贴到相机平面时不翻折
  var wy = y + liftAt(game.dist + z) - LIFT_NOW;   // 轨道随坡道升起
  return [ cxS + x * FOCAL / zr, cyS - (wy - CAMY) * FOCAL / zr ];
}

/* ---------------- 隧道断面（单位：米） ----------------
   PROF_N：普通段断面（左侧带一条 0.45m 宽、0.6m 高的应急人行边台）
   PROF_S：站台段断面（右侧墙面内凹成站台，台面高 0.95m，深至 5.6m）
   两个断面点数一致，便于逐环缝合                                        */

var PROF_N = [
  [-2.80, 0.00], [-2.80, 0.60], [-3.25, 0.60], [-3.25, 1.90],
  [-2.95, 2.85], [-2.45, 3.55], [-1.60, 4.00], [-0.60, 4.20],
  [ 0.00, 4.24], [ 0.60, 4.20], [ 1.60, 4.00], [ 2.45, 3.55],
  [ 2.95, 2.85], [ 3.18, 1.90], [ 3.25, 0.80], [ 3.25, 0.40],
  [ 3.25, 0.00]
];

var PROF_S = [
  [-2.80, 0.00], [-2.80, 0.60], [-3.25, 0.60], [-3.25, 1.90],
  [-2.95, 2.85], [-2.45, 3.55], [-1.60, 4.00], [-0.60, 4.20],
  [ 0.00, 4.24], [ 0.60, 4.20], [ 1.60, 4.00], [ 2.45, 3.55],
  [ 3.25, 3.35], [ 5.60, 2.95], [ 5.60, 0.95], [ 2.80, 0.95],
  [ 2.80, 0.00]
];

var PN = PROF_N.length;

/* 站台（含停车标）在世界里程上的范围，站台长度约等于 6 节车长度 */

var PLAT_LEN = 70;      // 站台总长（原来的 1/2）

var stS = 0, stE = 0;      // 站台起止里程（stE 为停车标位置）

var PLAT_IN = 2.4;         // 站台入口的墙面收口长度（从隧道壁渐变到内凹，不留空口）

function profAt(w){
  if (w < stS || w > stE) return PROF_N;
  var k = (w - stS) / PLAT_IN;
  if (k >= 1) return PROF_S;
  if (k < 0) k = 0;
  var out = [], i;
  for (i = 0; i < PN; i++){
    out.push([PROF_N[i][0] + (PROF_S[i][0] - PROF_N[i][0]) * k,
              PROF_N[i][1] + (PROF_S[i][1] - PROF_N[i][1]) * k]);
  }
  return out;
}

var WALL_N = [46, 52, 62], WALL_F = [7, 9, 12];

var RAIL_N = [186, 196, 212], RAIL_F = [18, 21, 26];

var TIE_N  = [58, 55, 52],  TIE_F  = [11, 10, 9];

/* ---------------- 光晕贴图 ---------------- */

var glowSprite = (function(){
  var c = document.createElement('canvas');
  c.width = c.height = 128;
  var g = c.getContext('2d');
  var rg = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  rg.addColorStop(0,   'rgba(255,246,222,1)');
  rg.addColorStop(0.22,'rgba(255,236,196,0.62)');
  rg.addColorStop(0.55,'rgba(255,224,170,0.18)');
  rg.addColorStop(1,   'rgba(255,220,160,0)');
  g.fillStyle = rg;
  g.fillRect(0, 0, 128, 128);
  return c;
})();

var glowCool = (function(){
  var c = document.createElement('canvas');
  c.width = c.height = 128;
  var g = c.getContext('2d');
  var rg = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  rg.addColorStop(0,   'rgba(210,240,255,0.95)');
  rg.addColorStop(0.3, 'rgba(150,215,255,0.35)');
  rg.addColorStop(1,   'rgba(120,200,255,0)');
  g.fillStyle = rg;
  g.fillRect(0, 0, 128, 128);
  return c;
})();

/* ---------------- 游戏状态 ---------------- */
