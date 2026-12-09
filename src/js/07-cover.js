/* 地铁驾驶模拟器 · 模块：07-cover.js */
'use strict';

var MENU_SCALE = 2 / 3;          // 开始界面整体缩到 2/3，贴左上角

var COVER_CYCLE = 19.5;          // 一个循环的秒数（开走后空 4 秒再来一趟）

var CV_YAW = -0.42;              // 封面相机水平偏航

var CV_CAMZ = 0;              // 封面相机在站台上的纵向位置（m）

var CV_CAMX = 1.9;               // 封面相机在站台上的横向位置（m）

var CV_EYE = 2.30;               // 封面相机视高（m）

function coverGeom(){
  return { x: gW * 0.405, y: gH * 0.235, w: gW * 0.575, h: gH * 0.735 };
}

function coverTrainZ(t){
  if (t < 5){ var p = t / 5; return 6 + 78 * (1 - p) * (1 - p); }    // 从隧道深处驶入
  if (t < 11.5) return 6;                                            // 停站
  if (t < 15.5){ var q = (t - 11.5) / 4.0; return 6 - 44 * q * q; }  // 沿前进方向驶出画面
  return -38;
}

function coverDoorP(t){
  if (t < 5.0) return 0;
  if (t < 7.0) return (t - 5.0) / 2.0;          // 开门 2 秒
  if (t < 9.5) return 1;
  if (t < 11.5) return 1 - (t - 9.5) / 2.0;     // 关门 2 秒
  return 0;
}

/* 投影器：固定机位，静态几何可以缓存复用 */

function coverProj(g, R){
  var vx = R.x + R.w * 0.42, vy = R.y + R.h * 0.415;
  var F = R.w * 0.80, EYE = CV_EYE;
  var cy = Math.cos(CV_YAW), sy = Math.sin(CV_YAW);
  function P(X, Y, Z){
    var dx = X - CV_CAMX, dz = Z - CV_CAMZ;
    var Xc = dx * cy - dz * sy, Zc = dx * sy + dz * cy;
    if (Zc < 0.6) Zc = 0.6;
    return [vx + F * Xc / Zc, vy - F * (Y - EYE) / Zc];
  }
  function poly(pts, fill, stroke, lw){
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    g.closePath();
    if (fill){ g.fillStyle = fill; g.fill(); }
    if (stroke){ g.strokeStyle = stroke; g.lineWidth = lw || 1; g.stroke(); }
  }
  function quad(a, b, c, d, fill, stroke, lw){ poly([a, b, c, d], fill, stroke, lw); }
  return { P: P, poly: poly, quad: quad, vx: vx, vy: vy, F: F };
}

function coverTiles(P, quad, X, z0, z1, y0, y1){
  var tRow = 0.30, tCol = 1.10;
  var ti = 0;
  for (var tz = z0; tz < z1; tz += tCol, ti++){
    var tj = 0;
    for (var ty = y0; ty < y1; ty += tRow, tj++){
      var z2 = Math.min(tz + tCol, z1), y2 = Math.min(ty + tRow, y1);
      var lum = 204 + ((ti + tj) % 2 ? -8 : 0) - Math.min(26, ti * 0.55);
      quad(P(X, ty, z2), P(X, y2, z2), P(X, y2, tz), P(X, ty, tz),
           'rgb(' + lum + ',' + (lum + 7) + ',' + (lum + 13) + ')', 'rgba(146,158,168,0.55)', 1);
    }
  }
}

/* 静态层：隧道、地面、右墙、顶棚、轨道、长椅、门上方的白瓷砖墙 */

function coverPaintBG(g, R, J){
  var ZN = 0.4;
  var P = J.P, poly = J.poly, quad = J.quad;
  g.save();
  g.beginPath(); g.rect(R.x, R.y, R.w, R.h); g.clip();

  g.fillStyle = '#080b10';
  g.fillRect(R.x, R.y, R.w, R.h);
  var bg = g.createRadialGradient(J.vx, J.vy, R.w * 0.02, J.vx, J.vy, R.w * 0.78);
  bg.addColorStop(0, 'rgba(104,132,158,0.46)');
  bg.addColorStop(0.30, 'rgba(32,45,60,0.55)');
  bg.addColorStop(1, 'rgba(5,7,10,0.98)');
  g.fillStyle = bg;
  g.fillRect(R.x, R.y, R.w, R.h);

  /* 隧道环 */
  var rings = [72, 58, 46, 36, 28, 21, 15.5, 11.5, 8.4, 6.2, 4.4];
  for (var i = 0; i < rings.length; i++){
    var Z = rings[i], f = 1 - i / rings.length;
    g.strokeStyle = 'rgba(150,178,205,' + (0.05 + 0.16 * f) + ')';
    g.lineWidth = 1;
    var a1 = P(-7.2, 0, Z), b1 = P(5.0, 0, Z), c1 = P(5.0, 4.9, Z), d1 = P(-7.2, 4.9, Z);
    g.beginPath(); g.moveTo(a1[0], a1[1]); g.lineTo(b1[0], b1[1]);
    g.lineTo(c1[0], c1[1]); g.lineTo(d1[0], d1[1]); g.closePath(); g.stroke();
  }
  quad(P(-7.2, 0, 74), P(5.0, 0, 74), P(5.0, 4.9, 74), P(-7.2, 4.9, 74), 'rgba(11,15,21,0.92)');
  quad(P(-7.2, 0, 74), P(-7.2, 4.9, 74), P(-7.2, 4.9, ZN), P(-7.2, 0, ZN), 'rgba(24,30,38,0.92)');

  /* 隧道口灯光 */
  var mouth = P(-1.5, 1.9, 70);
  var mg = g.createRadialGradient(mouth[0], mouth[1], 0, mouth[0], mouth[1], R.w * 0.16);
  mg.addColorStop(0, 'rgba(210,226,240,0.20)');
  mg.addColorStop(0.45, 'rgba(150,180,205,0.10)');
  mg.addColorStop(1, 'rgba(150,180,205,0)');
  g.fillStyle = mg;
  g.beginPath(); g.arc(mouth[0], mouth[1], R.w * 0.16, 0, 6.2832); g.fill();

  /* 顶棚 + 横梁 */
  quad(P(-7.2, 4.90, 74), P(5.0, 4.90, 74), P(5.0, 4.90, ZN), P(-7.2, 4.90, ZN), 'rgba(30,36,44,0.96)');
  var ceilG = g.createLinearGradient(0, J.vy, 0, R.y);
  ceilG.addColorStop(0, 'rgba(120,140,160,0.10)');
  ceilG.addColorStop(1, 'rgba(0,0,0,0.35)');
  quad(P(-7.2, 4.90, 74), P(5.0, 4.90, 74), P(5.0, 4.90, ZN), P(-7.2, 4.90, ZN), ceilG);
  for (var cz2 = 6; cz2 < 72; cz2 += 6){
    quad(P(-7.2, 4.62, cz2), P(5.0, 4.62, cz2), P(5.0, 4.90, cz2), P(-7.2, 4.90, cz2), 'rgba(18,22,28,0.55)');
  }

  /* 站台地面（白瓷砖） */
  var fN = P(-1.05, 0, 74), fF = P(5.0, 0, 74), nN = P(-1.05, 0, ZN), nF = P(5.0, 0, ZN);
  var fg = g.createLinearGradient(0, J.vy, 0, R.y + R.h);
  fg.addColorStop(0, 'rgba(196,206,214,0.95)');
  fg.addColorStop(0.55, 'rgba(206,215,222,0.95)');
  fg.addColorStop(1, 'rgba(158,170,180,0.95)');
  quad(fN, fF, nF, nN, fg, null);
  g.strokeStyle = 'rgba(124,138,150,0.42)';
  g.lineWidth = 1;
  for (var z = 0.9; z < 74; z += 1.35){
    var l1 = P(-1.05, 0, z), l2 = P(5.0, 0, z);
    g.beginPath(); g.moveTo(l1[0], l1[1]); g.lineTo(l2[0], l2[1]); g.stroke();
  }
  for (var xw = -1.05; xw <= 5.0; xw += 1.05){
    var m1 = P(xw, 0, ZN), m2 = P(xw, 0, 74);
    g.beginPath(); g.moveTo(m1[0], m1[1]); g.lineTo(m2[0], m2[1]); g.stroke();
  }
  /* 黄色安全线 */
  quad(P(-1.05, 0.01, 74), P(-0.86, 0.01, 74), P(-0.86, 0.01, ZN), P(-1.05, 0.01, ZN), 'rgba(216,170,62,0.9)');
  quad(P(-0.86, 0.01, 74), P(-0.80, 0.01, 74), P(-0.80, 0.01, ZN), P(-0.86, 0.01, ZN), 'rgba(90,96,102,0.6)');
  /* 盲道：站台边缘内侧的黄色导盲砖条 */
  quad(P(-0.78, 0.015, 74), P(-0.42, 0.015, 74), P(-0.42, 0.015, ZN), P(-0.78, 0.015, ZN), 'rgba(206,170,96,0.92)');
  for (var bz = 0.6; bz < 74; bz += 0.34){
    quad(P(-0.74, 0.018, bz), P(-0.46, 0.018, bz), P(-0.46, 0.018, bz + 0.16), P(-0.74, 0.018, bz + 0.16), 'rgba(178,144,74,0.85)');
  }

  /* 右墙 */
  quad(P(5.0, 0, 74), P(5.0, 4.9, 74), P(5.0, 4.9, ZN), P(5.0, 0, ZN), 'rgba(198,208,216,0.95)');
  var wallG = g.createLinearGradient(0, J.vy, 0, R.y + R.h);
  wallG.addColorStop(0, 'rgba(255,255,255,0.10)');
  wallG.addColorStop(1, 'rgba(0,0,0,0.18)');
  quad(P(5.0, 0, 74), P(5.0, 4.9, 74), P(5.0, 4.9, ZN), P(5.0, 0, ZN), wallG);
  g.strokeStyle = 'rgba(140,155,168,0.32)';
  for (var y = 0.35; y < 4.9; y += 0.42){
    var w1 = P(5.0, y, ZN), w2 = P(5.0, y, 74);
    g.beginPath(); g.moveTo(w1[0], w1[1]); g.lineTo(w2[0], w2[1]); g.stroke();
  }
  var lampZ = [3.4, 6.2, 10, 15.5, 23, 32];
  for (var li = 0; li < lampZ.length; li++){
    var lz = lampZ[li];
    quad(P(4.96, 3.90, lz + 1.4), P(4.96, 3.90, lz), P(4.96, 4.34, lz), P(4.96, 4.34, lz + 1.4), 'rgba(255,252,242,0.95)');
  }

  /* 轨行区侧墙（近段，透过屏蔽门玻璃看到的是灰蓝墙面而不是纯黑） */
  quad(P(-5.0, 0, 30), P(-5.0, 3.10, 30), P(-5.0, 3.10, ZN), P(-5.0, 0, ZN), 'rgba(74,84,96,0.96)');
  quad(P(-5.0, 3.10, 30), P(-5.0, 4.90, 30), P(-5.0, 4.90, ZN), P(-5.0, 3.10, ZN), 'rgba(40,48,58,0.96)');
  for (var tz = 1.6; tz < 30; tz += 7.5){
    quad(P(-4.98, 2.60, tz), P(-4.98, 2.86, tz), P(-4.98, 2.86, tz + 0.5), P(-4.98, 2.60, tz + 0.5), 'rgba(236,236,224,0.85)');
  }
  /* 轨道 */
  quad(P(-5.0, 0, 74), P(-1.05, 0, 74), P(-1.05, 0, ZN), P(-5.0, 0, ZN), '#2f363e');
  g.strokeStyle = 'rgba(150,162,175,0.5)';
  g.lineWidth = 1.6;
  var railX = [-4.75, -2.85];
  for (var ri = 0; ri < railX.length; ri++){
    var r1 = P(railX[ri], 0.12, 0.6), r2 = P(railX[ri], 0.12, 70);
    g.beginPath(); g.moveTo(r1[0], r1[1]); g.lineTo(r2[0], r2[1]); g.stroke();
  }

  /* 近端轨道柔光 */
  var nearLights = [[-2.6, 0.5, 4.6, 0.62, 0.42], [-3.3, 1.0, 7.6, 0.50, 0.30]];
  for (var nl = 0; nl < nearLights.length; nl++){
    var nlz = nearLights[nl];
    var nlv = P(nlz[0], nlz[1], nlz[2]);
    var nlg = g.createRadialGradient(nlv[0], nlv[1], 0, nlv[0], nlv[1], R.w * nlz[3]);
    nlg.addColorStop(0, 'rgba(196,212,228,' + nlz[4] + ')');
    nlg.addColorStop(1, 'rgba(196,212,228,0)');
    g.fillStyle = nlg;
    g.beginPath(); g.arc(nlv[0], nlv[1], R.w * nlz[3], 0, 6.2832); g.fill();
  }

  /* 站台上方白色瓷砖吊顶 */
  for (var cz = 0.4; cz < 74; cz += 1.40){
    var cz2 = Math.min(cz + 1.40, 74);
    for (var cx = -1.05; cx < 4.99; cx += 1.05){
      var cx2 = Math.min(cx + 1.05, 5.0);
      var lum = 200 + ((Math.round(cz / 1.4) + Math.round(cx / 1.05)) % 2 ? -7 : 0) - Math.min(22, cz * 0.32);
      quad(P(cx, 4.86, cz2), P(cx2, 4.86, cz2), P(cx2, 4.86, cz), P(cx, 4.86, cz),
           'rgba(' + lum + ',' + (lum + 7) + ',' + (lum + 13) + ',0.96)', 'rgba(150,160,170,0.45)', 1);
    }
  }

  /* 站名牌 + 长椅 */
  for (var bn = 0; bn < 2; bn++){
    var bz = 20 + bn * 14, btop = 0.45;
    quad(P(3.6, btop, bz), P(4.6, btop, bz), P(4.6, btop, bz + 2.4), P(3.6, btop, bz + 2.4), 'rgba(58,66,74,0.85)');
    quad(P(3.6, btop, bz), P(4.6, btop, bz), P(4.6, btop + 0.08, bz), P(3.6, btop + 0.08, bz), 'rgba(120,130,140,0.6)');
    quad(P(3.65, 0, bz + 0.1), P(3.65, btop, bz + 0.1), P(3.65, btop, bz + 0.25), P(3.65, 0, bz + 0.25), 'rgba(40,46,52,0.9)');
    quad(P(4.55, 0, bz + 0.1), P(4.55, btop, bz + 0.1), P(4.55, btop, bz + 0.25), P(4.55, 0, bz + 0.25), 'rgba(40,46,52,0.9)');
  }

  /* 远端挡墙：整面白瓷砖（列车从这面墙后面驶入/驶出） */
  quad(P(-7.2, 0, 72.0), P(-1.05, 0, 72.0), P(-1.05, 4.9, 72.0), P(-7.2, 4.9, 72.0), 'rgba(9,12,17,0.95)');
  for (var ew = -1.05; ew < 5.0; ew += 1.10){
    var ew2 = Math.min(ew + 1.10, 5.0);
    for (var ey = 0; ey < 4.9; ey += 0.30){
      var ey2 = Math.min(ey + 0.30, 4.9);
      var el = 198 + ((Math.round(ew / 1.1) + Math.round(ey / 0.3)) % 2 ? -8 : 0);
      quad(P(ew, ey, 72.0), P(ew2, ey, 72.0), P(ew2, ey2, 72.0), P(ew, ey2, 72.0),
           'rgb(' + el + ',' + (el + 7) + ',' + (el + 13) + ')', 'rgba(150,160,170,0.5)', 1);
    }
  }


  g.restore();
}

/* 静态前景层：屏蔽门框、固定玻璃（盖在列车前面） */

var COVER_SD = { X: -1.00, Z0: 6, PITCH: 6.0, APER: 1.6, N: 11, TOP: 2.40 };

function coverPaintFG(g, R, J){
  var P = J.P, poly = J.poly, quad = J.quad;
  var S = COVER_SD;
  var FT = 0.09;      /* 门框厚度：朝站台方向延伸 */
  /* 带厚度的方形门框：正面 + 背面 + 上下两个厚度面 */
  function barBox(y1, y2, za, zb, col, back, capTop, capBot){
    poly([P(S.X, y1, za), P(S.X, y2, za), P(S.X, y2, zb), P(S.X, y1, zb)], col);
    poly([P(S.X + FT, y1, za), P(S.X + FT, y2, za), P(S.X + FT, y2, zb), P(S.X + FT, y1, zb)], back || col);
    poly([P(S.X, y2, za), P(S.X + FT, y2, za), P(S.X + FT, y2, zb), P(S.X, y2, zb)], capTop || '#1b2028');
    poly([P(S.X, y1, za), P(S.X + FT, y1, za), P(S.X + FT, y1, zb), P(S.X, y1, zb)], capBot || '#0e1218');
    poly([P(S.X, y1, za), P(S.X, y2, za), P(S.X + FT, y2, za), P(S.X + FT, y1, za)], '#151a22');
  }
  g.save();
  g.beginPath(); g.rect(R.x, R.y, R.w, R.h); g.clip();
  /* 顶梁 / 底槛 */
  barBox(S.TOP, S.TOP + 0.22, S.Z0, S.Z0 + S.N * S.PITCH, '#0c0f13', '#141922', '#20262f', '#080a0e');
  barBox(0, 0.16, S.Z0, S.Z0 + S.N * S.PITCH, '#12161b', '#1a2028', '#222a34', '#0a0d12');
  var ZEND = S.Z0 + S.N * S.PITCH;
  for (var sd = 0; sd < S.N; sd++){
    var gz = S.Z0 + sd * S.PITCH;
    var gA = gz, gB = gz + S.APER, gC = gz + S.PITCH;
    if (sd === 0){
      poly([P(S.X, 0.16, gz), P(S.X, S.TOP, gz), P(S.X, S.TOP, gC), P(S.X, 0.16, gC)], 'rgba(198,216,234,0.30)', '#0a0c10', 1.2);
      poly([P(S.X + 0.002, 0.35, gz + 0.5), P(S.X + 0.002, 2.32, gz + 1.6), P(S.X + 0.002, 2.32, gz + 2.9), P(S.X + 0.002, 0.35, gz + 1.8)], 'rgba(242,249,255,0.14)');
      poly([P(S.X + 0.002, 0.35, gz + 3.2), P(S.X + 0.002, 2.32, gz + 4.3), P(S.X + 0.002, 2.32, gz + 5.2), P(S.X + 0.002, 0.35, gz + 4.1)], 'rgba(242,249,255,0.09)');
      poly([P(S.X + 0.002, 0.9, gz + 1.1), P(S.X + 0.002, 1.95, gz + 2.0), P(S.X + 0.002, 1.95, gz + 2.2), P(S.X + 0.002, 1.0, gz + 1.3)], 'rgba(226,240,252,0.05)');
      barBox(0.16, S.TOP, gz, gz + 0.14, '#0a0c10', '#10151c', '#1b2028', '#0a0d12');
      barBox(0.16, S.TOP, gC - 0.14, gC, '#0a0c10', '#10151c', '#1b2028', '#0a0d12');
      continue;
    }
    /* 固定玻璃 */
    var gAlpha = 0.13;
    var gStroke = '#0a0c10';
    poly([P(S.X, 0.16, gB), P(S.X, S.TOP, gB), P(S.X, S.TOP, gC), P(S.X, 0.16, gC)], 'rgba(190,212,234,' + gAlpha.toFixed(3) + ')', gStroke, 1.2);
    poly([P(S.X + 0.002, 0.9, gB + 0.35), P(S.X + 0.002, 1.9, gB + 0.95), P(S.X + 0.002, 1.9, gB + 1.12), P(S.X + 0.002, 1.0, gB + 0.55)], 'rgba(226,240,252,0.05)');
    for (var fr = 0; fr < 2; fr++){
      var fz = gB + (S.PITCH - S.APER) * (fr / 1);
      barBox(0.16, S.TOP, fz, fz + 0.07, '#0a0c10', '#10151c', '#1b2028', '#0a0d12');
    }
    /* 门柱 */
    var postC = '#0a0c10';
    barBox(0.16, S.TOP, gA, gA + 0.14, postC, '#10151c', '#1b2028', '#0a0d12');
    barBox(0.16, S.TOP, gB - 0.14, gB, postC, '#10151c', '#1b2028', '#0a0d12');
  }
  /* 尽头封边（与前门柱同粗细） */
  barBox(0.16, S.TOP, ZEND, ZEND + 0.05, '#0a0c10', '#10151c', '#1b2028', '#0a0d12');
  /* 车头前方那段近端：整面白瓷砖填实 */
  coverTiles(P, quad, S.X - 0.02, 0.5, 5.96, 0.06, 2.58);
  /* 远处空气雾（淡化尽头密集的门框，不让它们糊成一整块黑） */
  var hz = g.createRadialGradient(J.vx, J.vy - R.h * 0.05, R.w * 0.04, J.vx, J.vy - R.h * 0.05, R.w * 0.55);
  hz.addColorStop(0, 'rgba(228,238,248,0.46)');
  hz.addColorStop(0.45, 'rgba(228,238,248,0.18)');
  hz.addColorStop(1, 'rgba(228,238,248,0)');
  g.fillStyle = hz; g.fillRect(R.x, R.y, R.w, R.h);
  /* 门上方的白瓷砖墙（最上层，压住列车上部） */
  coverTiles(P, quad, S.X - 0.02, 0.4, 74, 2.58, 4.86);

  g.restore();
}

/* 缓存 */

var covCache = { key: '', bg: null, fg: null };

function coverEnsure(R){
  var key = Math.round(R.w) + 'x' + Math.round(R.h) + '@' + dpr;
  if (covCache.key === key) return covCache;
  covCache.key = key;
  var pw = Math.max(1, Math.round(R.w * dpr)), ph = Math.max(1, Math.round(R.h * dpr));
  var bg = document.createElement('canvas'); bg.width = pw; bg.height = ph;
  var fg = document.createElement('canvas'); fg.width = pw; fg.height = ph;
  var gb = bg.getContext('2d');
  gb.setTransform(dpr, 0, 0, dpr, -R.x * dpr, -R.y * dpr);
  coverPaintBG(gb, R, coverProj(gb, R));
  var gf = fg.getContext('2d');
  gf.setTransform(dpr, 0, 0, dpr, -R.x * dpr, -R.y * dpr);
  coverPaintFG(gf, R, coverProj(gf, R));
  covCache.bg = bg; covCache.fg = fg;
  return covCache;
}

/* 柔光贴图（避免每帧新建 radialGradient） */

var covGlowCache = {};

function coverGlow(color){
  if (covGlowCache[color]) return covGlowCache[color];
  var c = document.createElement('canvas'); c.width = c.height = 64;
  var g = c.getContext('2d');
  var rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  rg.addColorStop(0, color);
  rg.addColorStop(0.4, color.replace(/0\.\d+\)/, '0.35)'));
  rg.addColorStop(1, color.replace(/0\.\d+\)/, '0)'));
  g.fillStyle = rg;
  g.fillRect(0, 0, 64, 64);
  covGlowCache[color] = c;
  return c;
}

function drawCoverStation(ts){
  var R = coverGeom();
  if (R.w < 60 || R.h < 60) return;
  var C = coverEnsure(R);
  var J = coverProj(ctx, R);
  var P = J.P, poly = J.poly;

  ctx.save();
  ctx.beginPath(); ctx.rect(R.x, R.y, R.w, R.h); ctx.clip();
  ctx.drawImage(C.bg, R.x, R.y, R.w, R.h);

  /* ---------- 列车（整体约为原来的 3/4） ---------- */
  var T = (ts / 1000) % COVER_CYCLE;
  var zf = coverTrainZ(T);
  var dp = coverDoorP(T);
  var LEN = 33.6, zCab = zf + 0.60, zEnd = zf + LEN, DW = 1.92;
  var trA = 1;
  var BY = 0.18, BYF = 1.36, BYW0 = 2.10, BYW1 = 2.34, BYR = 2.46, BYT = 2.56;
  var BXL = -3.12, BXR = -1.07, BXS = -1.11;

  if (zEnd > 0.2){
    ctx.globalAlpha = trA;
    var zS = Math.max(zf, 0.2);
    var topNear = Math.max(zCab, zS);

    /* 车下阴影 */
    poly([P(-3.22, 0.02, zS), P(-1.03, 0.02, zS), P(-1.03, 0.02, Math.max(zEnd, 1.2)), P(-3.22, 0.02, Math.max(zEnd, 1.2))], 'rgba(10,14,18,0.40)');

    /* 车身侧影 */
    var sPts;
    if (zf > 0.7){
      sPts = [P(BXS, BY, zS), P(BXS, BYF, zS), P(BXS, BYR, topNear),
              P(BXS, BYT, topNear + 0.70), P(BXS, BYT, zEnd), P(BXS, BY, zEnd)];
    } else {
      sPts = [P(BXS, BY, zS), P(BXS, BYT, Math.max(topNear, zS)), P(BXS, BYT, zEnd), P(BXS, BY, zEnd)];
    }
    var bodyG = ctx.createLinearGradient(0, P(BXS, BYT, 9)[1], 0, P(BXS, BY, 9)[1]);
    bodyG.addColorStop(0, '#f8fbfe');
    bodyG.addColorStop(0.42, '#e7eef5');
    bodyG.addColorStop(1, '#aab5c0');
    poly(sPts, bodyG, 'rgba(56,70,84,0.85)', 1);

    /* 车顶压边 */
    poly([P(BXS, BYR - 0.06, Math.max(topNear, zS)), P(BXS, BYT, Math.max(topNear, zS)),
          P(BXS, BYT, zEnd), P(BXS, BYR - 0.06, zEnd)], 'rgba(96,110,126,0.8)');
    /* 窗带 */
    poly([P(BXS - 0.01, BYW0, Math.max(topNear, zS)), P(BXS - 0.01, BYW1, Math.max(topNear, zS)),
          P(BXS - 0.01, BYW1, zEnd), P(BXS - 0.01, BYW0, zEnd)], 'rgba(32,44,56,0.92)');
    poly([P(BXS - 0.015, BYW1 - 0.12, Math.max(topNear, zS)), P(BXS - 0.015, BYW1, Math.max(topNear, zS)),
          P(BXS - 0.015, BYW1, zEnd), P(BXS - 0.015, BYW1 - 0.12, zEnd)], 'rgba(160,198,226,0.16)');
    /* 蓝色腰线 */
    poly([P(BXS - 0.01, 0.68, Math.max(topNear, zS)), P(BXS - 0.01, 0.88, Math.max(topNear, zS)),
          P(BXS - 0.01, 0.88, zEnd), P(BXS - 0.01, 0.68, zEnd)], 'rgba(34,102,166,0.95)');

    /* 车门（双扇滑门） */
    for (var d = 0; d < 5; d++){
      var zd = zf + 6.0 + d * 6.0;
      if (zd + DW < 0.3) continue;
      var zA = Math.max(zd, 0.3), zB = zd + DW;
      poly([P(BXS - 0.02, 0.22, zA), P(BXS - 0.02, 2.06, zA), P(BXS - 0.02, 2.06, zB), P(BXS - 0.02, 0.22, zB)], 'rgba(20,26,34,0.96)');
      poly([P(BXS - 0.024, 1.46, zA), P(BXS - 0.024, 1.98, zA), P(BXS - 0.024, 1.98, zB), P(BXS - 0.024, 1.46, zB)], 'rgba(226,236,244,0.42)');
      var sl = (DW / 2) * dp;
      var leaves = [[zd - sl, zd + DW / 2 - sl], [zd + DW / 2 + sl, zd + DW + sl]];
      for (var lf = 0; lf < 2; lf++){
        var l1 = Math.max(leaves[lf][0], 0.3), l2 = leaves[lf][1];
        if (l2 <= l1 + 0.02) continue;
        poly([P(BXS - 0.03, 0.24, l1), P(BXS - 0.03, 2.04, l1), P(BXS - 0.03, 2.04, l2), P(BXS - 0.03, 0.24, l2)], 'rgb(208,218,228)', 'rgba(68,84,100,0.75)', 0.8);
        poly([P(BXS - 0.034, 1.42, l1 + 0.05), P(BXS - 0.034, 1.98, l1 + 0.05), P(BXS - 0.034, 1.98, l2 - 0.05), P(BXS - 0.034, 1.42, l2 - 0.05)], 'rgba(38,50,62,0.72)');
      }
    }

    /* 车头 */
    if (zf > 0.7){
      /* 正面下裙 */
      poly([P(BXL, BY, zf), P(BXR, BY, zf), P(BXR, BYF, zf), P(BXL, BYF, zf)], '#eaf1f7', 'rgba(56,70,84,0.85)', 1);
      /* 大幅斜置挡风玻璃（比之前更大） */
      poly([P(BXL, BYF, zf), P(BXR, BYF, zf), P(BXR, BYR, zCab), P(BXL, BYR, zCab)], 'rgba(22,34,46,0.97)', 'rgba(150,172,192,0.8)', 1.4);
      poly([P(BXL + 0.14, BYF + 0.16, zf + 0.10), P(BXR - 0.20, BYF + 0.16, zf + 0.10),
            P(BXR - 0.20, BYR - 0.14, zCab - 0.06), P(BXL + 0.14, BYR - 0.14, zCab - 0.06)], 'rgba(176,206,232,0.24)');
      poly([P(BXL + 0.42, BYF + 0.30, zf + 0.14), P(BXR - 0.75, BYF + 0.30, zf + 0.14),
            P(BXR - 0.75, BYR - 0.24, zCab - 0.10), P(BXL + 0.42, BYR - 0.24, zCab - 0.10)], 'rgba(226,240,252,0.14)');
      /* 车顶斜面 */
      poly([P(BXL, BYR, zCab), P(BXR, BYR, zCab), P(BXR, BYT, zCab + 0.70), P(BXL, BYT, zCab + 0.70)], 'rgba(200,208,216,0.92)', 'rgba(90,104,120,0.5)', 1);
      /* 前脸腰线 */
      poly([P(BXL, 0.66, zf), P(BXR, 0.66, zf), P(BXR, 0.88, zf), P(BXL, 0.88, zf)], 'rgba(34,102,166,0.92)');
      poly([P(BXL, BY, zf), P(BXR, BY, zf), P(BXR, 0.40, zf), P(BXL, 0.40, zf)], 'rgba(126,138,150,0.42)');
      /* 车灯（最左、最右） */
      var lights = [P(BXL + 0.30, 0.62, zf), P(BXR - 0.30, 0.62, zf)];
      var gs = coverGlow('rgba(255,238,190,0.9)');
      for (var k = 0; k < 2; k++){
        ctx.fillStyle = 'rgba(255,250,232,0.98)';
        ctx.beginPath(); ctx.arc(lights[k][0], lights[k][1], Math.max(1.4, R.w * 0.009), 0, 6.2832); ctx.fill();
        var gr = R.w * 0.17;
        ctx.globalAlpha = trA * 0.8;
        ctx.drawImage(gs, lights[k][0] - gr / 2, lights[k][1] - gr / 2, gr, gr);
        ctx.globalAlpha = trA;
      }
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- 屏蔽门（前景静态层） ---------- */
  ctx.drawImage(C.fg, R.x, R.y, R.w, R.h);

  /* ---------- 双开滑门 + 指示灯 ---------- */
  var S = COVER_SD;
  var gGreen = coverGlow('rgba(120,255,180,0.85)');
  var gRed = coverGlow('rgba(255,110,90,0.85)');
  /* 指示灯状态：开关门过程中闪烁，开到位常亮，关好后熄灭 */
  var sdClosing = (T >= 9.45 && T < 11.55);
  var sdMoving = (dp > 0.03 && dp < 0.965);
  var sdBlinkOn = ((ts % 420) < 210);
  var sdOnColor = sdClosing ? 'rgba(232,86,68,0.97)' : 'rgba(74,226,146,0.97)';
  var sdOffColor = 'rgba(52,60,70,0.9)';
  var sdColor, sdLit;
  if (sdMoving){ sdColor = sdBlinkOn ? sdOnColor : sdOffColor; sdLit = sdBlinkOn; }
  else if (dp >= 0.965){ sdColor = 'rgba(74,226,146,0.97)'; sdLit = true; }
  else { sdColor = sdOffColor; sdLit = false; }
  for (var sd2 = 1; sd2 < S.N; sd2++){
    var gz2 = S.Z0 + sd2 * S.PITCH;
    var gA2 = gz2, gB2 = gz2 + S.APER;
    var slide = 0.8 * dp;
    /* 左扇向 -Z 滑，右扇向 +Z 滑 */
    var farBay = gz2 > 45;
    var leafFill = 'rgba(150,182,208,' + (0.30 - 0.10 * dp) + ')';
    var leafStroke = '#0a0c10';
    var LX = S.X + 0.004, LT = 0.085;      /* 门扇厚度 */
    var leafBack = 'rgba(126,158,186,' + (0.20 - 0.07 * dp).toFixed(3) + ')';
    var edgeCol = 'rgba(186,206,226,' + (0.34 - 0.10 * dp).toFixed(3) + ')';

    /* 左扇：正面玻璃 + 背面（厚度层） + 两侧断面 */
    poly([P(LX, 0.18, gA2 - slide), P(LX, S.TOP, gA2 - slide),
          P(LX, S.TOP, gA2 + 0.8 - slide), P(LX, 0.18, gA2 + 0.8 - slide)],
         leafFill, leafStroke, 1.2);
    poly([P(LX + LT, 0.18, gA2 - slide), P(LX + LT, S.TOP, gA2 - slide),
          P(LX + LT, S.TOP, gA2 + 0.8 - slide), P(LX + LT, 0.18, gA2 + 0.8 - slide)],
         leafBack);
    poly([P(LX, 0.18, gA2 - slide), P(LX + LT, 0.18, gA2 - slide),
          P(LX + LT, S.TOP, gA2 - slide), P(LX, S.TOP, gA2 - slide)], edgeCol, leafStroke, 1.1);
    poly([P(LX, 0.18, gA2 + 0.8 - slide), P(LX + LT, 0.18, gA2 + 0.8 - slide),
          P(LX + LT, S.TOP, gA2 + 0.8 - slide), P(LX, S.TOP, gA2 + 0.8 - slide)], edgeCol, leafStroke, 1.1);

    /* 右扇：同上 */
    poly([P(LX, 0.18, gA2 + 0.8 + slide), P(LX, S.TOP, gA2 + 0.8 + slide),
          P(LX, S.TOP, gB2 + slide), P(LX, 0.18, gB2 + slide)],
         leafFill, leafStroke, 1.2);
    poly([P(LX + LT, 0.18, gA2 + 0.8 + slide), P(LX + LT, S.TOP, gA2 + 0.8 + slide),
          P(LX + LT, S.TOP, gB2 + slide), P(LX + LT, 0.18, gB2 + slide)],
         leafBack);
    poly([P(LX, 0.18, gA2 + 0.8 + slide), P(LX + LT, 0.18, gA2 + 0.8 + slide),
          P(LX + LT, S.TOP, gA2 + 0.8 + slide), P(LX, S.TOP, gA2 + 0.8 + slide)], edgeCol, leafStroke, 1.1);
    poly([P(LX, 0.18, gB2 + slide), P(LX + LT, 0.18, gB2 + slide),
          P(LX + LT, S.TOP, gB2 + slide), P(LX, S.TOP, gB2 + slide)], edgeCol, leafStroke, 1.1);
    /* 指示灯 */
    var lp = P(S.X, S.TOP + 0.29, (gA2 + gB2) / 2);
    poly([P(S.X, S.TOP + 0.16, gA2 + 0.55), P(S.X, S.TOP + 0.16, gB2 - 0.55),
          P(S.X, S.TOP + 0.30, gB2 - 0.55), P(S.X, S.TOP + 0.30, gA2 + 0.55)],
         sdColor);
    if (sdLit){
      var gl = sdClosing ? gRed : gGreen;
      var gr2 = Math.max(5, R.w * 0.05);
      ctx.globalAlpha = 0.40;
      ctx.drawImage(gl, lp[0] - gr2 / 2, lp[1] - gr2 / 2, gr2, gr2);
      ctx.globalAlpha = 1;
    }
  }

  /* 压暗 */
  ctx.fillStyle = 'rgba(8,12,18,0.16)';
  ctx.fillRect(R.x, R.y, R.w, R.h);
  var vg = ctx.createLinearGradient(0, R.y, 0, R.y + R.h);
  vg.addColorStop(0, 'rgba(4,6,9,0.52)');
  vg.addColorStop(0.25, 'rgba(4,6,9,0)');
  vg.addColorStop(0.75, 'rgba(4,6,9,0)');
  vg.addColorStop(1, 'rgba(4,6,9,0.66)');
  ctx.fillStyle = vg;
  ctx.fillRect(R.x, R.y, R.w, R.h);
  var vh = ctx.createLinearGradient(R.x, 0, R.x + R.w * 0.22, 0);
  vh.addColorStop(0, 'rgba(4,6,9,0.50)');
  vh.addColorStop(1, 'rgba(4,6,9,0)');
  ctx.fillStyle = vh;
  ctx.fillRect(R.x, R.y, R.w * 0.22, R.h);

  ctx.restore();
}
