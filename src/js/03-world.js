/* 地铁驾驶模拟器 · 模块：03-world.js */
'use strict';

function drawBands(){
  var RS = 2.2;
  var baseK = Math.floor(game.dist / RS);
  var zs = [], k, z;
  for (k = 0; k < 40; k++){
    z = (baseK + k) * RS - game.dist;
    if (z > 1.05) zs.push(z);
    if (z > 80) break;
  }
  if (zs.length && zs[0] > 1.35) zs.unshift(1.15);

  var i, j, p, f, col, lw;
  for (i = zs.length - 2; i >= 0; i--){
    var zN = zs[i], zF = zs[i + 1];
    var pA = profAt(game.dist + zN);     // 近端环断面
    var pB = profAt(game.dist + zF);     // 远端环断面
    f = fog(zN);
    /* 明暗按世界里程做连续变化（而非按序号奇偶跳变），彻底消除低速时的明暗闪烁 */
    var ww = game.dist + zN;
    var sh2 = 1 + 0.011 * Math.cos(ww * 0.31 + 0.8) + 0.007 * Math.cos(ww * 0.77 + 2.1)
                  + 0.004 * Math.cos(ww * 1.7 + 0.4);     // 大尺度明暗（粗颗粒由噪点纹理负责）
    col = mix([Math.min(255, WALL_N[0] * sh2), Math.min(255, WALL_N[1] * sh2), Math.min(255, WALL_N[2] * sh2)], WALL_F, f);

    p = P(pA[0][0], pA[0][1], zN);
    ctx.beginPath();
    ctx.moveTo(p[0], p[1]);
    for (j = 1; j < PN; j++){
      p = P(pA[j][0], pA[j][1], zN);
      ctx.lineTo(p[0], p[1]);
    }
    for (j = PN - 1; j >= 0; j--){
      p = P(pB[j][0], pB[j][1], zF);
      ctx.lineTo(p[0], p[1]);
    }
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();

    var isSta = (pA === PROF_S);
    /* 不做接缝描边：整段按水泥材质处理，只保留材质自身的斑驳 */

  }
}

function drawWallLines(){
  var zs = [], z = 1.18;
  while (z < 82){ zs.push(z); z *= 1.075; }
  var i, p, w, pen, inZone, l;

  var LINE_R = [ { x:3.21, y:0.55 }, { x:3.03, y:2.40 }, { x:2.74, y:3.15 } ];
  var LINE_L = [ { x:-3.03, y:2.40 }, { x:-2.74, y:3.15 } ];

  function strokeLine(x, y, skipZone){
    ctx.beginPath();
    pen = false;
    for (i = 0; i < zs.length; i++){
      w = game.dist + zs[i];
      inZone = (w >= stS && w <= stE);
      if (skipZone && inZone){ pen = false; continue; }
      p = P(x, y, zs[i]);
      if (!pen){ ctx.moveTo(p[0], p[1]); pen = true; }
      else ctx.lineTo(p[0], p[1]);
    }
    ctx.strokeStyle = 'rgba(155,180,205,0.10)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  for (l = 0; l < LINE_R.length; l++) strokeLine(LINE_R[l].x, LINE_R[l].y, false);
  for (l = 0; l < LINE_L.length; l++) strokeLine(LINE_L[l].x, LINE_L[l].y, true);
}

function drawFloor(){
  var zl = [1.12, 1.4, 1.8, 2.4, 3.2, 4.3, 5.8, 7.8, 10.5, 14, 19, 26, 36, 50, 68, 84];
  var i, p, leftTop = null;
  ctx.beginPath();
  for (i = 0; i < zl.length; i++){
    p = P(-2.70, 0.01, zl[i]);
    if (i === 0){ leftTop = p; ctx.moveTo(p[0], p[1]); }
    else ctx.lineTo(p[0], p[1]);
  }
  for (i = zl.length - 1; i >= 0; i--){
    p = P(3.2, 0.01, zl[i]);
    ctx.lineTo(p[0], p[1]);
  }
  ctx.closePath();
  var g = ctx.createLinearGradient(0, gH, 0, cyS - gH * 0.05);
  g.addColorStop(0, '#2b313a');
  g.addColorStop(0.55, '#151a20');
  g.addColorStop(1, '#080a0e');
  ctx.fillStyle = g;
  ctx.fill();
}

/* 应急人行边台（左侧墙面凸出的小平台，站台段被站台取代） */

function drawWalkway(){
  var zs = [], z = 1.2;
  while (z < 64){ zs.push(z); z *= 1.09; }
  var i, j, p, z1, z2, w1, w2, inZoneA, inZoneB;

  function zoneAt(z){ var w = game.dist + z; return (w >= stS && w <= stE); }

  ctx.globalCompositeOperation = 'lighter';

  // 台面受光
  for (i = 0; i < zs.length - 1; i++){
    z1 = zs[i]; z2 = zs[i + 1];
    if (zoneAt(z1) || zoneAt(z2)) continue;
    var a = P(-2.80, 0.604, z1), b = P(-3.24, 0.604, z1);
    var c = P(-3.24, 0.604, z2), d = P(-2.80, 0.604, z2);
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
    ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]);
    ctx.closePath();
    ctx.fillStyle = 'rgba(150,170,190,' + (0.14 * (1 - fog(z1) * 0.7)) + ')';
    ctx.fill();
  }

  // 边台前缘亮线
  ctx.beginPath();
  var pen = false;
  for (i = 0; i < zs.length; i++){
    if (zoneAt(zs[i])){ pen = false; continue; }
    p = P(-2.80, 0.60, zs[i]);
    if (!pen){ ctx.moveTo(p[0], p[1]); pen = true; }
    else ctx.lineTo(p[0], p[1]);
  }
  ctx.strokeStyle = 'rgba(195,215,235,0.30)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.globalCompositeOperation = 'source-over';
}

function drawTies(){
  var TS = 0.72, baseK = Math.floor(game.dist / TS), k, z, zs = [];
  for (k = 0; k < 90; k++){
    z = (baseK + k) * TS - game.dist;
    if (z > 1.12 && z < 52) zs.push(z);
  }
  zs.sort(function(a, b){ return b - a; });
  var i, a1, a2, b1, b2, f;
  for (i = 0; i < zs.length; i++){
    z = zs[i];
    f = fog(z);
    a1 = P(-1.15, 0.03, z);
    a2 = P( 1.15, 0.03, z);
    b1 = P( 1.15, 0.03, z + 0.16);
    b2 = P(-1.15, 0.03, z + 0.16);
    ctx.beginPath();
    ctx.moveTo(a1[0], a1[1]);
    ctx.lineTo(a2[0], a2[1]);
    ctx.lineTo(b1[0], b1[1]);
    ctx.lineTo(b2[0], b2[1]);
    ctx.closePath();
    ctx.fillStyle = mix(TIE_N, TIE_F, f);
    ctx.fill();
  }
}

function drawRails(){
  var zs = [], z = 1.12, k;
  while (z < 86){ zs.push(z); z *= 1.062; }
  var side, i, f, zA, zB, a1, a2, b1, b2, railW = 0.038;
  for (side = -1; side <= 1; side += 2){
    var cxs = 0.7175 * side;
    for (i = 0; i < zs.length - 1; i++){
      zA = zs[i]; zB = zs[i + 1];
      f = fog(zA);
      a1 = P(cxs - railW, 0.14, zA);
      a2 = P(cxs + railW, 0.14, zA);
      b1 = P(cxs + railW, 0.14, zB);
      b2 = P(cxs - railW, 0.14, zB);
      ctx.beginPath();
      ctx.moveTo(a1[0], a1[1]);
      ctx.lineTo(a2[0], a2[1]);
      ctx.lineTo(b1[0], b1[1]);
      ctx.lineTo(b2[0], b2[1]);
      ctx.closePath();
      ctx.fillStyle = mix(RAIL_N, RAIL_F, f);
      ctx.fill();
    }
  }
}

/* 隧道照明：贴在左侧应急长廊上方的侧墙上，横向长方形灯箱 0.60m × 0.20m（3:1） */

var LAMP_X = -3.243, LAMP_CY = 1.74;   // 灯面中心（左墙、长廊上方）

function wallLampQuad(x, y0, y1, zc, hz){
  // 竖直墙面上的矩形：x 固定，高度 y0~y1，隧道方向 ±hz
  var a1 = P(x, y1, zc - hz), a2 = P(x, y1, zc + hz),
      a3 = P(x, y0, zc + hz), a4 = P(x, y0, zc - hz);
  if (!isFinite(a1[0]) || !isFinite(a2[0])) return;
  ctx.beginPath();
  ctx.moveTo(a1[0], a1[1]); ctx.lineTo(a2[0], a2[1]);
  ctx.lineTo(a3[0], a3[1]); ctx.lineTo(a4[0], a4[1]);
  ctx.closePath();
  ctx.fill();
}

function drawLamps(){
  var LS = 6.0, baseK = Math.floor(game.dist / LS), k, z, zs = [];
  for (k = 0; k < 20; k++){
    z = (baseK + k) * LS + 3 - game.dist;
    if (z > 1.8 && z < 78) zs.push(z);
  }
  zs.sort(function(a, b){ return b - a; });
  ctx.globalCompositeOperation = 'lighter';
  var i, p, r, fade, nearFade;
  for (i = 0; i < zs.length; i++){
    z = zs[i];
    fade = 1 - fog(z) * 0.85;
    /* 灯即将掠过头顶时淡出，避免近距离光斑突然消失造成的闪烁 */
    nearFade = clamp((z - 1.7) / 3.6, 0, 1);
    fade *= nearFade;
    /* 侧墙上横着的长方形灯箱：长 0.80m × 高 0.20m（原长的 4/3） */
    p = P(LAMP_X, LAMP_CY, z);
    r = 1.05 * FOCAL / z;
    // 柔和光晕（叠加混合）
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.26 * fade;
    ctx.drawImage(glowSprite, p[0] - r * 1.38, p[1] - r * 0.62, r * 2.76, r * 1.24);
    // 灯箱在下方长廊台面上的光斑
    if (z < 34){
      var fp2 = P(-3.02, 0.605, z);
      var fr2 = 0.90 * FOCAL / z;
      ctx.globalAlpha = 0.13 * fade;
      ctx.drawImage(glowSprite, fp2[0] - fr2, fp2[1] - fr2 * 0.5, fr2 * 2, fr2);
    }
    ctx.globalCompositeOperation = 'source-over';
    // 灯箱外壳（深色，略大一圈）
    ctx.globalAlpha = 0.85 * fade;
    ctx.fillStyle = 'rgba(24,30,38,1)';
    wallLampQuad(LAMP_X, LAMP_CY - 0.115, LAMP_CY + 0.115, z, 0.435);
    // 发光面（暖白，不再叠加到死白）
    ctx.globalAlpha = 0.97 * fade;
    ctx.fillStyle = 'rgb(255,255,255)';
    wallLampQuad(LAMP_X, LAMP_CY - 0.10, LAMP_CY + 0.10, z, 0.40);
    // 中间亮芯
    ctx.globalAlpha = 0.92 * fade;
    ctx.fillStyle = 'rgb(255,255,255)';
    wallLampQuad(LAMP_X, LAMP_CY - 0.05, LAMP_CY + 0.05, z, 0.22);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

var GWTOP = 1.70;   // 地面/高架站玻璃墙与屏蔽门统一高度

/* 玻璃反光：在玻璃面片里刷一条斜向高光，看起来像真的有反射 */

function glassSheen(p1, p2, p3, p4, a){
  if (!p1 || !p4) return;
  var x1 = Math.min(p1[0], p2[0], p3[0], p4[0]), x2 = Math.max(p1[0], p2[0], p3[0], p4[0]);
  var y1 = Math.min(p1[1], p2[1], p3[1], p4[1]), y2 = Math.max(p1[1], p2[1], p3[1], p4[1]);
  if (!isFinite(x1) || !isFinite(x2) || x2 - x1 < 1.5 || y2 - y1 < 1.5) return;
  var g = ctx.createLinearGradient(x1, y2, x2, y1);
  g.addColorStop(0.00, 'rgba(255,255,255,0)');
  g.addColorStop(0.24, 'rgba(255,255,255,' + (0.46 * a).toFixed(3) + ')');
  g.addColorStop(0.38, 'rgba(255,255,255,' + (0.05 * a).toFixed(3) + ')');
  g.addColorStop(0.58, 'rgba(214,238,255,' + (0.30 * a).toFixed(3) + ')');
  g.addColorStop(0.68, 'rgba(255,255,255,' + (0.03 * a).toFixed(3) + ')');
  g.addColorStop(1.00, 'rgba(255,255,255,0)');
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]);
  ctx.lineTo(p3[0], p3[1]); ctx.lineTo(p4[0], p4[1]);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = g;
  ctx.fillRect(x1, y1, x2 - x1, y2 - y1);
  ctx.restore();
}

function drawStation(){
  var z = game.nextStop - game.dist + STOP_BACK;   // 端墙 / 停牌 / 红绿灯
  var mz = z - STOP_BACK;                          // 地面停车标
  if (z < 1.0 || z > 245) return;
  var f = fog(z);
  var nearA = clamp((z - 2.0) / 5, 0, 1);          // 贴近时淡出，避免大色块

  /* 地面上：站台末端平面补一道与屏蔽门同高的黑框玻璃栅栏，封住端头 */
  if (OVST){
    var ez = stE - game.dist;                      // 站台真正的末端平面
    if (ez > 1.2 && ez < 245){
      var ea = (1 - fog(ez) * 0.85) * clamp((ez - 1.2) / 4, 0, 1);
      var ex1 = 2.795, ex2 = 5.598, ey1 = 0.952, ey2 = GWTOP, eb = 0.075, ec = 'rgb(12,14,18)';
      var eG1 = P(ex1, ey1, ez), eG2 = P(ex2, ey1, ez), eG3 = P(ex2, ey2, ez), eG4 = P(ex1, ey2, ez);
      quad4p(eG1, eG2, eG3, eG4, 'rgba(196,222,242,' + (0.22 * ea).toFixed(3) + ')', 1);
      glassSheen(eG1, eG2, eG3, eG4, ea);
      quad4p(P(ex1, ey2 - eb, ez), P(ex2, ey2 - eb, ez), P(ex2, ey2, ez), P(ex1, ey2, ez), ec, ea);
      quad4p(P(ex1, 1.28, ez), P(ex2, 1.28, ez), P(ex2, 1.28 + 0.05, ez), P(ex1, 1.28 + 0.05, ez), ec, ea);
      quad4p(P(ex1, ey1, ez), P(ex2, ey1, ez), P(ex2, ey1 + 0.09, ez), P(ex1, ey1 + 0.09, ez), ec, ea);
      for (var ep = 0; ep <= 4; ep++){
        var ex = ex1 + (ex2 - ex1) * (ep / 4), ew = 0.07;
        quad4p(P(ex - ew, ey1, ez), P(ex + ew, ey1, ez), P(ex + ew, ey2, ez), P(ex - ew, ey2, ez), ec, ea);
      }
    }
  }

  /* 站台末端先用隧道壁封口（凹口以上不该露出背景），再叠白色瓷砖端墙 */
  if (nearA > 0.02 && !OVST){
    var capPts = [[2.45, 3.55], [3.25, 3.35], [5.60, 2.95], [5.60, 0.95],
                  [2.80, 0.95], [2.80, 0.00], [3.25, 0.00], [3.25, 0.80],
                  [3.18, 1.90], [2.95, 2.85]];
    var cc = mix([52, 60, 72], [8, 10, 14], f);
    ctx.globalAlpha = nearA;
    ctx.beginPath();
    var cp = P(capPts[0][0], capPts[0][1], z);
    ctx.moveTo(cp[0], cp[1]);
    for (var ci = 1; ci < capPts.length; ci++){
      cp = P(capPts[ci][0], capPts[ci][1], z);
      ctx.lineTo(cp[0], cp[1]);
    }
    ctx.closePath();
    ctx.fillStyle = cc;
    ctx.fill();
    ctx.strokeStyle = mix([74, 84, 98], [12, 14, 18], f);
    ctx.lineWidth = 1;
    ctx.stroke();

    var sh = 1 - f * 0.95;
    var qTop = OVST ? 1.70 : 3.06, qTop2 = OVST ? 1.70 : 3.10;
    var q1 = P(2.80, 0.952, z), q2 = P(5.60, 0.952, z),
        q3 = P(5.60, qTop, z),  q4 = P(2.80, qTop2, z);
    ctx.globalAlpha = OVST ? nearA : nearA;
    ctx.beginPath();
    ctx.moveTo(q1[0], q1[1]); ctx.lineTo(q2[0], q2[1]);
    ctx.lineTo(q3[0], q3[1]); ctx.lineTo(q4[0], q4[1]);
    ctx.closePath();
    if (OVST){
      ctx.fillStyle = 'rgba(196,222,242,0.22)';
    } else {
      ctx.fillStyle = 'rgb(' + Math.round(232 * sh) + ',' + Math.round(234 * sh) + ',' + Math.round(236 * sh) + ')';
    }
    ctx.fill();
    if (OVST){
      glassSheen(q1, q2, q3, q4, nearA * (1 - f * 0.85));
      // 黑框：上下 + 竖框
      ctx.fillStyle = 'rgba(12,14,18,' + (0.95 * nearA) + ')';
      var bw = 0.075;
      function band(x1, y1, x2, y2){
        var b1 = P(x1, y1, z), b2 = P(x2, y1, z), b3 = P(x2, y2, z), b4 = P(x1, y2, z);
        ctx.beginPath(); ctx.moveTo(b1[0], b1[1]); ctx.lineTo(b2[0], b2[1]);
        ctx.lineTo(b3[0], b3[1]); ctx.lineTo(b4[0], b4[1]); ctx.closePath(); ctx.fill();
      }
      band(2.80, 1.70 - bw, 5.60, 1.70);
      band(2.80, 0.952, 5.60, 0.952 + bw);
      for (var bx2 = 2.80; bx2 <= 5.601; bx2 += 0.70) band(bx2 - 0.03, 0.952, bx2 + 0.03, 1.70);
      for (var by2 = 0.952; by2 <= 1.701; by2 += 0.75) { /* 横向分隔 */ }
    }
    ctx.strokeStyle = 'rgba(146,156,168,' + (0.42 * nearA * (1 - f * 0.7)) + ')';
    ctx.lineWidth = 1;
    for (var tz = 3.5; !OVST && tz <= 5.55; tz += 0.7){
      var r1 = P(tz, 0.96, z), r2 = P(tz, 3.40, z);
      ctx.beginPath(); ctx.moveTo(r1[0], r1[1]); ctx.lineTo(r2[0], r2[1]); ctx.stroke();
    }
    if (!OVST){
      var h1 = P(2.81, 1.60, z), h2 = P(5.59, 1.60, z);
      ctx.beginPath(); ctx.moveTo(h1[0], h1[1]); ctx.lineTo(h2[0], h2[1]); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /* 停车标（地面白线，位于端墙后方 5m） */
  if (mz > 0.8 && mz < 90){
    var c1 = P(-1.45, 0.05, mz), c2 = P(1.45, 0.05, mz);
    var c3 = P(1.45, 0.05, mz + 0.55), c4 = P(-1.45, 0.05, mz + 0.55);
    ctx.beginPath();
    ctx.moveTo(c1[0], c1[1]); ctx.lineTo(c2[0], c2[1]);
    ctx.lineTo(c3[0], c3[1]); ctx.lineTo(c4[0], c4[1]);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,214,110,' + (0.85 - fog(mz) * 0.6) + ')';
    ctx.fill();
  }

  /* 停车标牌：红底白字「停」，从站台端墙伸到轨道上方 */
  if (z < 155){
    var sA = 1.60, sB = 2.85, sT = 2.93, sBm = 2.25;
    var m1 = P(sA, sT, z), m2 = P(sB, sT, z), m3 = P(sB, sBm, z), m4 = P(sA, sBm, z);
    if (isFinite(m1[0]) && isFinite(m3[0])){
      var sal = (1 - f * 0.78) * clamp((z - 1.5) / 4, 0, 1);
      ctx.globalAlpha = sal;
      ctx.beginPath();
      ctx.moveTo(m1[0], m1[1]); ctx.lineTo(m2[0], m2[1]);
      ctx.lineTo(m3[0], m3[1]); ctx.lineTo(m4[0], m4[1]);
      ctx.closePath();
      ctx.fillStyle = '#c0272d';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.lineWidth = Math.max(1.2, 0.035 * FOCAL / z);
      ctx.stroke();

      var bwPx = Math.abs(m2[0] - m1[0]), bhPx = Math.abs(m4[1] - m1[1]);
      var fs = Math.min(bwPx, bhPx) * 0.80;
      if (fs > 3.5){
        ctx.font = '800 ' + fs.toFixed(1) + 'px ' + FONT_STACK;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        ctx.fillText('停', (m1[0] + m3[0]) / 2, (m1[1] + m3[1]) / 2);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
      }
      ctx.globalAlpha = 1;

      /* 红绿灯：装在「停」牌正下方；进站亮红，开关门完成（发车）亮绿 */
      var lx = 2.26, isGreen = game.holdStop;
      var lq1 = P(2.06, 2.26, z), lq2 = P(2.46, 2.26, z),
          lq3 = P(2.46, 1.50, z), lq4 = P(2.06, 1.50, z);
      ctx.globalAlpha = sal;
      ctx.beginPath();
      ctx.moveTo(lq1[0], lq1[1]); ctx.lineTo(lq2[0], lq2[1]);
      ctx.lineTo(lq3[0], lq3[1]); ctx.lineTo(lq4[0], lq4[1]);
      ctx.closePath();
      ctx.fillStyle = '#151a20';
      ctx.fill();
      ctx.strokeStyle = 'rgba(150,175,200,0.34)';
      ctx.lineWidth = Math.max(1, 0.03 * FOCAL / z);
      ctx.stroke();

      var lamps = [[2.02, [255, 66, 66], !isGreen], [1.74, [60, 235, 150], isGreen]];
      for (var li = 0; li < 2; li++){
        var lp = P(lx, lamps[li][0], z);
        var lr = Math.max(1.6, 0.145 * FOCAL / z);
        var lc = lamps[li][1];
        if (lamps[li][2]){
          // 亮灯：外圈光晕 + 实心灯珠
          var lg = ctx.createRadialGradient(lp[0], lp[1], 0, lp[0], lp[1], lr * 3.2);
          lg.addColorStop(0, 'rgba(' + lc[0] + ',' + lc[1] + ',' + lc[2] + ',0.95)');
          lg.addColorStop(0.45, 'rgba(' + lc[0] + ',' + lc[1] + ',' + lc[2] + ',0.30)');
          lg.addColorStop(1, 'rgba(' + lc[0] + ',' + lc[1] + ',' + lc[2] + ',0)');
          ctx.globalAlpha = sal;
          ctx.fillStyle = lg;
          ctx.beginPath(); ctx.arc(lp[0], lp[1], lr * 3.2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgb(' + lc[0] + ',' + lc[1] + ',' + lc[2] + ')';
          ctx.beginPath(); ctx.arc(lp[0], lp[1], lr, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.85)';
          ctx.beginPath(); ctx.arc(lp[0] - lr * 0.28, lp[1] - lr * 0.28, lr * 0.34, 0, Math.PI * 2); ctx.fill();
        } else {
          // 熄灯：暗色灯珠
          ctx.globalAlpha = sal;
          ctx.fillStyle = 'rgba(' + Math.round(lc[0] * 0.16) + ',' + Math.round(lc[1] * 0.16) + ',' + Math.round(lc[2] * 0.16) + ',1)';
          ctx.beginPath(); ctx.arc(lp[0], lp[1], lr, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }
  }

  /* 站牌（左墙，绿色） */
  if (z > 6 && nearA > 0.02){
    var t1 = P(-3.00, 2.95, z), b1 = P(-3.00, 1.85, z);
    var t2 = P(-3.00, 2.95, z + 0.9), b2 = P(-3.00, 1.85, z + 0.9);

    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.55 * (1 - f) * nearA;
    var gp = P(-3.0, 2.4, z);
    var gr = 1.9 * FOCAL / z;
    ctx.drawImage(glowCool, gp[0] - gr, gp[1] - gr, gr * 2, gr * 2);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    ctx.beginPath();
    ctx.moveTo(t1[0], t1[1]); ctx.lineTo(t2[0], t2[1]);
    ctx.lineTo(b2[0], b2[1]); ctx.lineTo(b1[0], b1[1]);
    ctx.closePath();
    ctx.globalAlpha = nearA;
    ctx.fillStyle = mix([70, 235, 160], [10, 30, 22], f * 0.7);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

/* 站台：白色瓷砖地面 + 白色墙漆 + 一排顶灯（右侧内凹区） */

function quadZ(x1, y1, x2, y2, za, zb, col, shade){
  var p1 = P(x1, y1, za), p2 = P(x2, y2, za), p3 = P(x2, y2, zb), p4 = P(x1, y1, zb);
  if (!isFinite(p1[0]) || !isFinite(p3[0])) return;
  ctx.beginPath();
  ctx.moveTo(p1[0], p1[1]);
  ctx.lineTo(p2[0], p2[1]);
  ctx.lineTo(p3[0], p3[1]);
  ctx.lineTo(p4[0], p4[1]);
  ctx.closePath();
  ctx.fillStyle = 'rgb(' + Math.round(col[0] * shade) + ',' +
                             Math.round(col[1] * shade) + ',' +
                             Math.round(col[2] * shade) + ')';
  ctx.fill();
}

/* 老水泥的裂纹：贴着壁面的锯齿线，只画近处几道 */

function arcPt(prof, fj, z){
  fj = clamp(fj, 0, PN - 1.001);
  var j0 = Math.floor(fj), t = fj - j0;
  var a = prof[j0], b = prof[Math.min(PN - 1, j0 + 1)];
  return P(a[0] * (1 - t) + b[0] * t, a[1] * (1 - t) + b[1] * t, z);
}

function drawWallCracks(){
  var i, k, prof, z0, fj, dz, fjd, pts, p, al, lw;
  for (i = 0; i < 6; i++){
    z0 = 2.6 + i * 4.6;
    if (z0 > 20) break;
    var w0 = game.dist + z0;
    if (w0 > stS - 3 && w0 < stE + 3) continue;      // 站台段是瓷砖，不长裂纹
    prof = profAt(w0);
    if (!prof || prof === PROF_S) continue;
    var s1 = Math.sin(i * 12.9898 + game.dist * 0.01);
    var s2 = Math.sin(i * 78.233 + 1.7);
    fj = 2.6 + (s1 * 0.5 + 0.5) * 3.0;               // 起点落在侧墙下部
    dz = 0.55 + (s2 * 0.5 + 0.5) * 0.9;
    fjd = (s1 > 0 ? 1 : -1) * (0.28 + (s2 * 0.5 + 0.5) * 0.5);
    pts = [];
    for (k = 0; k < 5; k++){
      var zz = z0 + k * dz * 1.05;
      var wob = Math.sin(k * 2.3 + i * 5.1) * 0.22 + (k % 2 ? 0.14 : -0.11);
      pts.push(arcPt(prof, fj + fjd * k * 0.7 + wob, zz));
    }
    al = 0.26 * (1 - fog(z0));
    lw = 1;
    ctx.strokeStyle = 'rgba(14,15,16,' + al.toFixed(3) + ')';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (k = 0; k < pts.length; k++){
      if (k === 0) ctx.moveTo(pts[k][0], pts[k][1]);
      else ctx.lineTo(pts[k][0], pts[k][1]);
    }
    ctx.stroke();
  }
}

/* 水泥颗粒：离屏生成一次粗糙噪点，用 pattern 铺在隧道壁面上 */

var CONCRETE_PAT = null;
function concretePattern(){
  if (CONCRETE_PAT) return CONCRETE_PAT;
  var c = document.createElement('canvas');
  c.width = 160; c.height = 160;
  var g2 = c.getContext('2d');
  var i, x, y, r, lum, a;
  /* 大块的深浅云斑 */
  for (i = 0; i < 26; i++){
    x = Math.random() * 160; y = Math.random() * 160;
    r = 14 + Math.random() * 34;
    var rg = g2.createRadialGradient(x, y, 0, x, y, r);
    lum = Math.random() < 0.5 ? '210,208,202' : '34,34,34';
    rg.addColorStop(0, 'rgba(' + lum + ',' + (0.10 + Math.random() * 0.10).toFixed(3) + ')');
    rg.addColorStop(1, 'rgba(' + lum + ',0)');
    g2.fillStyle = rg;
    g2.beginPath(); g2.arc(x, y, r, 0, 6.2832); g2.fill();
  }
  /* 细骨料颗粒 */
  for (i = 0; i < 1500; i++){
    x = Math.random() * 160; y = Math.random() * 160;
    r = 0.35 + Math.random() * 1.0;
    lum = Math.random() < 0.5 ? 255 : 0;
    a = 0.04 + Math.random() * 0.09;
    g2.fillStyle = 'rgba(' + lum + ',' + lum + ',' + lum + ',' + a.toFixed(3) + ')';
    g2.beginPath(); g2.arc(x, y, r, 0, 6.2832); g2.fill();
  }
  CONCRETE_PAT = ctx.createPattern(c, 'repeat');
  return CONCRETE_PAT;
}

/* 隧道顶部两根接触网电线（集电弓取电的导线） */

function drawWires(){
  var zs = [0.85, 1.25, 1.8, 2.6, 3.7, 5.2, 7.4, 10.5, 15, 21, 30, 42, 58, 78];
  var xs = [-0.155, 0.155], ww = [0.014, 0.014], i, j, a, b;
  for (j = 0; j < 2; j++){
    for (i = 0; i < zs.length - 1; i++){
      a = P(xs[j], 3.60, zs[i]);
      b = P(xs[j], 3.60, zs[i + 1]);
      if (!isFinite(a[0]) || !isFinite(b[0])) continue;
      var fw = fog(Math.max(0.4, zs[i]));
      var al = 0.86 * (1 - fw * 0.72);
      if (al <= 0.02) continue;
      var zc = (zs[i] + zs[i + 1]) * 0.5;
      var lw = Math.max(0.85, ww[j] * FOCAL / zc);
      // 冷白导线 + 微弱光晕
      ctx.strokeStyle = 'rgba(90,100,112,' + (al * 0.30) + ')';   // 极淡包边，保证黑线在暗隧道里看得见
      ctx.lineWidth = lw * 3.2;
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      ctx.strokeStyle = 'rgba(16,18,22,' + al + ')';             // 黑色接触网线
      ctx.lineWidth = lw;
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }
  }
}

function withRange(s0, e0, fn){
  var os = stS, oe = stE;
  stS = s0; stE = e0;
  try { fn(); } finally { stS = os; stE = oe; }
}

/* 站台中部通往后方的门洞：洞里能看到向上的楼梯 */

function quad4p(a, b, c, d, col, alpha){
  if (!isFinite(a[0]) || !isFinite(b[0]) || !isFinite(c[0]) || !isFinite(d[0])) return;
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
  ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]);
  ctx.closePath();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = col;
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawPlatform(){
  var zA = Math.max(stS + PLAT_IN, game.dist + 0.18) - game.dist;
  var zB = Math.min(stE, game.dist + 92) - game.dist;
  if (zB <= zA) return;

  var FLOOR = [222, 224, 226];   // 白色地砖
  var WALL  = [236, 238, 240];   // 白色墙漆
  var EDGE  = [206, 209, 212];   // 站台边缘立面
  var CEIL  = [212, 216, 220];   // 站台顶棚
  var YEL   = [226, 184, 62];    // 盲道/安全线

  /* 露天站：两侧白色墙整段改成透明玻璃（与地面屏蔽门同高，黑框） */

  /* 面片按“世界里程”切分：明暗随里程固定，列车前进时不会出现跟着车走的亮暗带 */
  var step = 2.2;
  var wSeg0 = Math.floor((game.dist + zA) / step) * step;
  for (var zi2 = 0; ; zi2++){
    var wSeg = wSeg0 + zi2 * step;
    var z = Math.max(wSeg - game.dist, zA);
    var z2 = Math.min(wSeg + step - game.dist, zB);
    if (z >= zB) break;
    if (z2 <= z) break;
    var f = fog((z + z2) * 0.5);
    var sh = 1 - f * 0.95;
    quadZ(2.795, 0.00, 2.795, 0.950, z, z2, EDGE, sh * 0.9);   // 边缘立面
    quadZ(2.80, 0.952, 5.60, 0.952, z, z2, FLOOR, sh);          // 台面
    if (!OVST) quadZ(5.598, 0.952, 5.598, 2.93, z, z2, WALL, sh);   // 白墙（地下）
    if (!OVST) quadZ(3.25, 3.35, 5.598, 2.95, z, z2, CEIL, sh * 0.94);   // 站台顶棚（地下才有）
    quadZ(2.86, 0.958, 3.24, 0.958, z, z2, YEL, sh);             // 安全线
  }

  /* 真正的砖面：每块 0.7m 方砖各自有一点色差（近处才画，远处靠雾盖住） */
  if (zB > zA + 0.2){
    var tMax = Math.min(zB, 20), tMin = Math.max(zA, 0.9);
    var tw0 = Math.ceil((game.dist + tMin) / 0.7) * 0.7;
    for (var tzz = tw0; tzz < game.dist + tMax; tzz += 0.7){
      var ta1 = Math.max(tzz - game.dist, tMin), ta2 = Math.min(tzz + 0.7 - game.dist, tMax);
      if (ta2 <= ta1 + 0.02) continue;
      var tf = 1 - fog((ta1 + ta2) * 0.5);
      for (var ti = 0; ti < 4; ti++){
        var tx1 = 2.80 + ti * 0.70, tx2 = tx1 + 0.70;
        var hh = Math.abs(Math.sin(tzz * 3.71 + ti * 12.43) * Math.cos(tzz * 1.17 + ti * 3.1));
        var aa = hh > 0.5 ? ((hh - 0.5) * 0.20 * tf) : ((0.5 - hh) * 0.17 * tf);
        quad4p(P(tx1, 0.954, ta1), P(tx2, 0.954, ta1), P(tx2, 0.954, ta2), P(tx1, 0.954, ta2),
               (hh > 0.5 ? 'rgba(255,255,255,' : 'rgba(88,104,122,') + aa.toFixed(3) + ')', 1);
      }
    }
    /* 白瓷砖墙：同样按 0.7m×0.6m 的砖块做色差 */
    if (!OVST){
      var wMax = Math.min(zB, 16), wMin = Math.max(zA, 0.9);
      var ww0 = Math.ceil((game.dist + wMin) / 0.7) * 0.7;
      for (var wzz = ww0; wzz < game.dist + wMax; wzz += 0.7){
        var wa1 = Math.max(wzz - game.dist, wMin), wa2 = Math.min(wzz + 0.7 - game.dist, wMax);
        if (wa2 <= wa1 + 0.02) continue;
        var wf = 1 - fog((wa1 + wa2) * 0.5);
        for (var wi = 0; wi < 3; wi++){
          var wy1 = 0.96 + wi * 0.62, wy2 = Math.min(2.93, wy1 + 0.62);
          var wh = Math.abs(Math.sin(wzz * 2.31 + wi * 9.7) * Math.cos(wzz * 5.13 + wi * 2.2));
          var waa = wh > 0.5 ? ((wh - 0.5) * 0.16 * wf) : ((0.5 - wh) * 0.14 * wf);
          quad4p(P(5.594, wy1, wa1), P(5.594, wy1, wa2), P(5.594, wy2, wa2), P(5.594, wy2, wa1),
                 (wh > 0.5 ? 'rgba(255,255,255,' : 'rgba(96,110,124,') + waa.toFixed(3) + ')', 1);
        }
      }
    }
  }

  /* 台面抛光：一条顺着进深方向的高光带（白瓷砖的镜面感） */
  var gzA = Math.max(zA, 1.0), gzB = Math.min(zB, 40);
  if (gzB > gzA + 0.4){
    var fz = Math.max(gzA, 3.6);
    var gl0 = P(2.80, 0.952, fz), gl1 = P(5.60, 0.952, fz);
    var gfa = 1 - fog(fz) * 0.9;
    var grd = ctx.createLinearGradient(gl0[0], gl0[1], gl1[0], gl1[1]);
    grd.addColorStop(0.00, 'rgba(255,255,255,0.00)');
    grd.addColorStop(0.20, 'rgba(255,255,255,' + (0.38 * gfa).toFixed(3) + ')');
    grd.addColorStop(0.44, 'rgba(255,255,255,' + (0.06 * gfa).toFixed(3) + ')');
    grd.addColorStop(0.72, 'rgba(120,138,156,' + (0.10 * gfa).toFixed(3) + ')');
    grd.addColorStop(1.00, 'rgba(120,138,156,0.00)');
    var f1 = P(2.80, 0.952, gzA), f2 = P(5.60, 0.952, gzA),
        f3 = P(5.60, 0.952, gzB), f4 = P(2.80, 0.952, gzB);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(f1[0], f1[1]); ctx.lineTo(f2[0], f2[1]);
    ctx.lineTo(f3[0], f3[1]); ctx.lineTo(f4[0], f4[1]);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, gW, gH);
    ctx.restore();
  }

  /* 露天站临轨道一侧也用黑框玻璃封起来（在屏蔽门内侧，保证四周不镂空） */
  if (OVST){
    var LW1 = 0.952, LW2 = GWTOP, LWX = 2.772, LWB = 0.075, LWC = [12, 14, 18];
    var lzA = Math.max(zA, 0.9), lzB = Math.min(zB, 70);
    if (lzB > lzA + 0.1){
      var lf = fog((lzA + lzB) * 0.5), la = 1 - lf * 0.85;
      var lG1 = P(LWX, LW1, lzA), lG2 = P(LWX, LW2, lzA), lG3 = P(LWX, LW2, lzB), lG4 = P(LWX, LW1, lzB);
      quad4p(lG1, lG2, lG3, lG4, 'rgba(196,222,242,' + (0.20 * la).toFixed(3) + ')', 1);
      glassSheen(lG1, lG2, lG3, lG4, la * 0.9);
      quadZ(LWX, LW2 - LWB, LWX, LW2, lzA, lzB, LWC, 1);
      quadZ(LWX, LW1, LWX, LW1 + LWB, lzA, lzB, LWC, 1);
      var lwp = Math.floor((game.dist + lzA) / 2.6) * 2.6;
      for (var wl = lwp; wl <= game.dist + lzB; wl += 2.6){
        var zl = wl - game.dist;
        if (zl < lzA || zl > lzB) continue;
        quadZ(LWX, LW1, LWX, LW2, zl - 0.05, zl + 0.05, LWC, 1);
      }
      quadZ(LWX, LW1, LWX, LW2, lzB - 0.06, lzB, LWC, 1);
    }
  }

  /* 露天站侧墙：按屏蔽门节距分节，每节都是黑框透明玻璃门（同一高度 1.70m） */
  if (OVST){
    var GW1 = 0.952, GW2 = GWTOP, GWB = 0.075, GWC = [12, 14, 18];
    var wpA = Math.max(zA, 0.9), wpB = Math.min(zB, 70);
    var PWg = 2.6;
    var wgp0 = Math.floor((game.dist + wpA) / PWg) * PWg;
    for (var wgp = wgp0; wgp < game.dist + wpB; wgp += PWg){
      var gza = Math.max(wgp - game.dist, wpA), gzb = Math.min(wgp + PWg - game.dist, wpB);
      if (gzb <= gza + 0.03) continue;
      var gf = fog((gza + gzb) * 0.5), ga = 1 - gf * 0.85;
      // 两扇玻璃（中间一道竖框，看起来像对开门）
      var gmid = (gza + gzb) / 2;
      var gA1 = P(5.597, GW1, gza), gA2 = P(5.597, GW2, gza), gA3 = P(5.597, GW2, gmid), gA4 = P(5.597, GW1, gmid);
      quad4p(gA1, gA2, gA3, gA4, 'rgba(196,222,242,' + (0.22 * ga).toFixed(3) + ')', 1);
      glassSheen(gA1, gA2, gA3, gA4, ga);
      var gB1 = P(5.597, GW1, gmid), gB2 = P(5.597, GW2, gmid), gB3 = P(5.597, GW2, gzb), gB4 = P(5.597, GW1, gzb);
      quad4p(gB1, gB2, gB3, gB4, 'rgba(196,222,242,' + (0.22 * ga).toFixed(3) + ')', 1);
      glassSheen(gB1, gB2, gB3, gB4, ga);
      // 黑框：上、下、左、右、中
      quadZ(5.594, GW2 - GWB, 5.594, GW2, gza, gzb, GWC, 1);
      quadZ(5.594, GW1, 5.594, GW1 + GWB, gza, gzb, GWC, 1);
      quadZ(5.594, GW1, 5.594, GW2, gza, gza + 0.06, GWC, 1);
      quadZ(5.594, GW1, 5.594, GW2, gzb - 0.06, gzb, GWC, 1);
      quadZ(5.594, GW1, 5.594, GW2, gmid - 0.045, gmid + 0.045, GWC, 1);
    }
  }

  /* 墙面釉面：上亮下暗的一道柔和高光（瓷砖的反光） */
  if (!OVST){
    var wzB = Math.min(zB, 42), wzA = Math.max(zA, 0.9);
    if (wzB > wzA + 0.4){
      var wtop = P(5.598, 2.93, wzA), wbot = P(5.598, 0.96, wzA);
      var wga = 1 - fog(wzA) * 0.9;
      var wgr = ctx.createLinearGradient(wtop[0], wtop[1], wbot[0], wbot[1]);
      wgr.addColorStop(0.00, 'rgba(255,255,255,' + (0.20 * wga).toFixed(3) + ')');
      wgr.addColorStop(0.42, 'rgba(255,255,255,' + (0.03 * wga).toFixed(3) + ')');
      wgr.addColorStop(1.00, 'rgba(96,112,130,' + (0.12 * wga).toFixed(3) + ')');
      var w1 = P(5.594, 2.93, wzA), w2 = P(5.594, 0.96, wzA),
          w3 = P(5.594, 0.96, wzB), w4 = P(5.594, 2.93, wzB);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(w1[0], w1[1]); ctx.lineTo(w2[0], w2[1]);
      ctx.lineTo(w3[0], w3[1]); ctx.lineTo(w4[0], w4[1]);
      ctx.closePath();
      ctx.clip();
      ctx.fillStyle = wgr;
      ctx.fillRect(0, 0, gW, gH);
      ctx.restore();
    }
  }

  /* 瓷砖缝与墙缝：全部按世界里程取样，逐段按距离淡出
     —— 不能整条一次画完，否则接缝会跟着镜头一起“飘” */
  ctx.lineWidth = 1;
  var seMax = Math.min(zB, 36);
  var zA0 = Math.max(zA, 1.2);
  if (seMax > zA0 + 0.3){
    // 地砖纵向缝（x 固定，沿 z 按世界里程分段，段内的淡出不会随镜头漂移）
    var SEG = 1.5;
    var wSegS = Math.ceil((game.dist + zA0) / SEG) * SEG;
    for (var sx = 2.80; sx <= 5.61; sx += 0.70){
      for (var wv2 = wSegS; wv2 < game.dist + seMax; wv2 += SEG){
        var z1 = Math.max(wv2 - game.dist, zA0);
        var z2x = Math.min(wv2 + SEG - game.dist, seMax);
        if (z2x <= z1) continue;
        var pa = P(sx, 0.955, z1), pb = P(sx, 0.955, z2x);
        ctx.globalAlpha = 0.22 * (1 - fog((z1 + z2x) * 0.5));
        ctx.strokeStyle = '#93a2b1';
        ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();
        /* 釉面倒边：缝旁 1px 的高光 */
        ctx.globalAlpha = 0.20 * (1 - fog((z1 + z2x) * 0.5));
        ctx.strokeStyle = '#ffffff';
        ctx.beginPath(); ctx.moveTo(pa[0] - 1.2, pa[1]); ctx.lineTo(pb[0] - 1.2, pb[1]); ctx.stroke();
      }
    }

    // 地砖横向缝（世界里程固定，只有投影间距够大时才画，避免摩尔纹）
    var w0 = Math.ceil((game.dist + zA0) / 0.70) * 0.70;
    for (var w = w0; w <= game.dist + seMax; w += 0.70){
      var zz = w - game.dist;
      if (zz < 1.2) continue;
      var gapPx = 0.70 * FOCAL / (zz * zz) * (CAMY - 0.95);
      if (gapPx < 1.1) continue;                    // 太密就不画，避免摩尔纹
      var c1 = P(2.80, 0.955, zz), c2 = P(5.60, 0.955, zz);
      ctx.globalAlpha = 0.20 * (1 - fog(zz)) * clamp((gapPx - 1.1) / 1.6, 0, 1);
      ctx.strokeStyle = '#93a2b1';
      ctx.beginPath(); ctx.moveTo(c1[0], c1[1]); ctx.lineTo(c2[0], c2[1]); ctx.stroke();
      ctx.globalAlpha = 0.18 * (1 - fog(zz)) * clamp((gapPx - 1.1) / 1.6, 0, 1);
      ctx.strokeStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(c1[0], c1[1] + 1.2); ctx.lineTo(c2[0], c2[1] + 1.2); ctx.stroke();
    }

    // 白瓷砖墙的砖缝：竖向 0.7m 一道，与砖块色差对齐
    var wv0 = Math.ceil((game.dist + zA0) / 0.7) * 0.7;
    for (var wv = wv0; wv <= game.dist + seMax; wv += 0.7){
      var vz = wv - game.dist;
      if (vz < 1.2 || OVST) continue;
      var e1 = P(5.594, 0.96, vz), e2 = P(5.594, 2.93, vz);
      ctx.globalAlpha = 0.20 * (1 - fog(vz));
      ctx.strokeStyle = '#9aa8b6';
      ctx.beginPath(); ctx.moveTo(e1[0], e1[1]); ctx.lineTo(e2[0], e2[1]); ctx.stroke();
      ctx.globalAlpha = 0.16 * (1 - fog(vz));
      ctx.strokeStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(e1[0] - 1.2, e1[1]); ctx.lineTo(e2[0] - 1.2, e2[1]); ctx.stroke();
    }

    // 白瓷砖墙的横缝：0.62m 一道（与砖块色差对齐）
    for (var wyi = 0; wyi < 3; wyi++){
      var wy = 0.96 + (wyi + 1) * 0.62;
      if (wy >= 2.90) continue;
      var hh0 = Math.ceil((game.dist + zA0) / 1.5) * 1.5;
      for (var hz = hh0; hz < game.dist + seMax; hz += 1.5){
        if (OVST) break;
        var hz1 = Math.max(hz - game.dist, zA0), hz2 = Math.min(hz + 1.5 - game.dist, seMax);
        if (hz2 <= hz1) continue;
        var h1 = P(5.594, wy, hz1), h2 = P(5.594, wy, hz2);
        ctx.globalAlpha = 0.18 * (1 - fog((hz1 + hz2) * 0.5));
        ctx.strokeStyle = '#9aa8b6';
        ctx.beginPath(); ctx.moveTo(h1[0], h1[1]); ctx.lineTo(h2[0], h2[1]); ctx.stroke();
      }
    }

    // 墙面腰线（1.55m 高，按世界里程分段）
    var wSegD = Math.ceil((game.dist + zA0) / 2.0) * 2.0;
    for (var wd = wSegD; wd < game.dist + seMax; wd += 2.0){
      if (OVST) break;
      var zc = Math.max(wd - game.dist, zA0);
      var zd = Math.min(wd + 2.0 - game.dist, seMax);
      if (zd <= zc) continue;
      var d1 = P(5.594, 1.55, zc), d2 = P(5.594, 1.55, zd);
      ctx.globalAlpha = 0.22 * (1 - fog((zc + zd) * 0.5));
      ctx.strokeStyle = '#8e9aa8';
      ctx.beginPath(); ctx.moveTo(d1[0], d1[1]); ctx.lineTo(d2[0], d2[1]); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /* 一排顶灯：按固定里程等间距排布（6m 一盏），与隧道顶灯交错，观感均匀 */
  if (OVST) return;
  var LAMP_STEP = 6.0, LAMP_X = 5.10, LAMP_Y = 3.10;
  ctx.globalCompositeOperation = 'lighter';
  var firstW = Math.ceil((game.dist + zA) / LAMP_STEP) * LAMP_STEP;
  var lastW = Math.min(stE, game.dist + zB);
  for (var w2 = firstW; w2 <= lastW + 0.01; w2 += LAMP_STEP){
    var z3 = w2 - game.dist;
    if (z3 < 1.3) continue;
    var f2 = fog(z3);
    var nearFade = clamp((z3 - 1.2) / 3.0, 0, 1);
    var pp = P(LAMP_X, LAMP_Y, z3);
    var r = 0.88 * FOCAL / z3;

    // 灯座（吊在顶棚下的一小段灯管）
    var lw3 = Math.max(2, 0.34 * FOCAL / z3), lh3 = Math.max(1.5, 0.10 * FOCAL / z3);
    ctx.globalAlpha = 0.85 * (1 - f2 * 0.8) * nearFade;
    ctx.fillStyle = 'rgba(255,246,226,1)';
    ctx.beginPath();
    ctx.ellipse(pp[0], pp[1], lw3, lh3, 0, 0, Math.PI * 2);
    ctx.fill();

    // 光晕
    ctx.globalAlpha = 0.40 * (1 - f2 * 0.78) * nearFade;
    ctx.drawImage(glowSprite, pp[0] - r, pp[1] - r, r * 2, r * 2);

    // 地面光斑，让灯距看起来一致
    if (z3 < 40){
      var fp = P(LAMP_X - 0.30, 0.958, z3);
      var fr = 1.05 * FOCAL / z3;
      ctx.globalAlpha = 0.13 * (1 - f2 * 0.7) * nearFade;
      ctx.drawImage(glowSprite, fp[0] - fr, fp[1] - fr * 0.5, fr * 2, fr);
    }
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';

}

/* 站台屏蔽门：沿站台边缘一排钢框玻璃门，与车门同步滑开 */

function drawScreenDoors(){
  var PW = 2.6, GY1 = 0.99, PX = 2.79;
  var GY2 = OVST ? 1.70 : 2.40, RY1 = GY2, RY2 = GY2 + 0.14;
  var TOPW = OVST ? 1.84 : 3.42;
  var zA = Math.max(stS + PLAT_IN, game.dist + 0.18) - game.dist;
  var zB = Math.min(stE, game.dist + 62) - game.dist;
  if (zB <= zA + 0.1) return;

  var wS = Math.floor((game.dist + zA) / PW) * PW;
  var off = game.doorP * PW * 0.245;     // 单扇滑开行程（约藏进固定扇）

  function plane(x, y1, y2, za, zb, fill, alpha, stroke){
    if (zb <= za + 0.02) return;
    var p1 = P(x, y2, za), p2 = P(x, y2, zb), p3 = P(x, y1, zb), p4 = P(x, y1, za);
    if (!isFinite(p1[0]) || !isFinite(p2[0])) return;
    ctx.beginPath();
    ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]);
    ctx.lineTo(p3[0], p3[1]); ctx.lineTo(p4[0], p4[1]);
    ctx.closePath();
    if (alpha > 0){
      ctx.globalAlpha = alpha;
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (stroke){
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  for (var w = wS; w < game.dist + zB; w += PW){
    var z1 = Math.max(w - game.dist, zA);
    var z2 = Math.min(w + PW - game.dist, zB);
    if (z2 <= z1 + 0.05) continue;
    var zc = (z1 + z2) / 2;
    var f = fog(zc);
    var near = clamp((z1 - 0.9) / 1.4, 0, 1);         // 掠过头顶时淡出
    var al = near * (1 - f * 0.85);

    // 靠近停车标的两跨不设屏蔽门：整段换成白色瓷砖墙
    if (w >= stE - 2 * PW - 0.02 && OVST){
      // 地面上：同样是同高黑框透明玻璃
      plane(PX, GY1 - 0.03, GY2, z1, z2, 'rgba(196,222,242,0.20)', al, null);
      {
        var sG1 = P(PX, GY1 - 0.03, z1), sG2 = P(PX, GY1 - 0.03, z2),
            sG3 = P(PX, GY2, z2), sG4 = P(PX, GY2, z1);
        glassSheen(sG1, sG2, sG3, sG4, al * 0.95);
      }
      plane(PX, GY2 - 0.075, GY2, z1, z2, '#0a0c10', al, null);
      plane(PX, GY1 - 0.03, GY1 + 0.045, z1, z2, '#0a0c10', al, null);
      plane(PX, GY1 - 0.03, GY2, z1, z1 + 0.09, '#0a0c10', al, null);
      plane(PX, GY1 - 0.03, GY2, (z1 + z2) / 2 - 0.045, (z1 + z2) / 2 + 0.045, '#0a0c10', al, null);
      continue;
    }
    if (w >= stE - 2 * PW - 0.02){
      var tw = mix([233, 235, 237], WALL_F, f);
      plane(PX, GY1 - 0.06, TOPW, z1, z2, tw, al, null);
      // 砖缝（按世界里程锚定，不随车飘）
      var grout = 'rgba(176,182,190,' + (0.55 * al) + ')';
      for (var gy = 1.62; gy < TOPW - 0.02; gy += 0.74){
        plane(PX, gy, gy + 0.022, z1, z2, grout, al * 0.85, null);
      }
      for (var gwz = Math.ceil((game.dist + z1) / 0.70) * 0.70;
           gwz < game.dist + z2; gwz += 0.70){
        var zz = gwz - game.dist;      /* 世界里程 → 局部 */
        var za2 = Math.max(zz, z1), zb2 = Math.min(zz + 0.02, z2);
        if (zb2 > za2) plane(PX, GY1 - 0.06, 3.42, za2, zb2, grout, al * 0.8, null);
      }
      continue;
    }

    // 顶梁（黑色钢框）：地面上不要这根横杆，高度就停在门顶
    if (!OVST) plane(PX, RY1, RY2, z1, z2, '#0a0c10', al, 'rgba(120,138,158,0.22)');
    // 立柱
    plane(PX, GY1 - 0.03, OVST ? GY2 : RY2, z1, z1 + 0.09, '#0a0c10', al, null);

    // 门头上方的白色瓷砖封板：一直封到站台顶棚，填满缝隙
    if (!OVST){
      var tc = mix([230, 232, 234], WALL_F, f);
      plane(PX, RY2, 3.42, z1, z2, tc, al * 1.0, 'rgba(150,168,186,0.20)');
    }
    // 顶梁上方的小黄灯（长方形）：开门点亮、关门熄灭
    var midL = (z1 + z2) / 2;
    var lit = (!OVST) && (game.door === 'opening' || game.door === 'open');
    var ia = near;                                  // 近处完全不透明，挡住背后站台顶灯
    if (lit){
      var lg = P(PX, 2.635, midL);
      if (isFinite(lg[0])){
        var lgr = clamp(0.145 * FOCAL / midL, 3, 34);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.42 * ia;
        ctx.drawImage(glowSprite, lg[0] - lgr * 1.5, lg[1] - lgr * 0.85, lgr * 3, lgr * 1.7);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    if (!OVST){
      plane(PX, 2.552, 2.718, midL - 0.265, midL + 0.265, mix([40, 45, 52], WALL_F, f * 0.9), ia, null);
      plane(PX, 2.585, 2.685, midL - 0.205, midL + 0.205,
            lit ? mix([255, 224, 76], WALL_F, f * 0.8) : mix([92, 84, 50], WALL_F, f * 0.9), ia, null);
      if (lit){
        plane(PX, 2.612, 2.658, midL - 0.135, midL + 0.135, mix([255, 252, 216], WALL_F, f * 0.8), ia, null);
      }
    }

    if (!OVST && al > 0.10){
      plane(PX, 2.98, 3.03, z1, z2, 'rgba(150,164,178,' + (0.30 * al) + ')', al, null);   // 横砖缝
      var tq = (z2 - z1) / 2;
      plane(PX, RY2, 3.42, z1 + tq - 0.02, z1 + tq + 0.02, 'rgba(150,164,178,' + (0.26 * al) + ')', al, null); // 竖砖缝
    }

    // 每节 = 两端固定玻扇 + 中间一道对开活动门（黑框 + 透明玻璃）
    var DW = PW * 0.50, FW = (PW - DW) / 2;
    var GLASS = 'rgba(188,214,236,0.045)', CB = '#0a0c10', BARP = 0.075;
    function leaf(za, zb, a2, moving){
      if (zb <= za + 0.03) return;
      if (moving){
        // 活动扇：偏灰的半透明门
        plane(PX, GY1, GY2, za, zb, 'rgba(164,172,182,0.55)', a2 * 0.95, null);
        plane(PX, GY1, GY2, za, zb, 'rgba(226,232,238,0.10)', a2, null);   // 一点高光
      } else {
        plane(PX, GY1, GY2, za, zb, GLASS, a2 * 0.35, null);               // 固定扇玻璃：极淡，绝大部分透出去
      }
      var qA = P(PX, GY2, za), qB = P(PX, GY2, zb), qC = P(PX, GY1, zb), qD = P(PX, GY1, za);
      glassSheen(qA, qB, qC, qD, a2 * (moving ? 0.95 : 0.8));
      plane(PX, GY2 - BARP, GY2, za, zb, CB, a2, null);                    // 上框
      plane(PX, GY1, GY1 + BARP, za, zb, CB, a2, null);                    // 下框
      plane(PX, GY1, GY2, za, za + 0.052, CB, a2, null);                   // 左框
      plane(PX, GY1, GY2, zb - 0.052, zb, CB, a2, null);                   // 右框
    }
    // 固定扇
    leaf(z1, z1 + FW, al * 0.95, false);
    leaf(z2 - FW, z2, al * 0.95, false);
    // 活动扇（偏灰半透明，随车门同步滑入固定扇后面）
    leaf(z1 + FW - off, z1 + FW + DW / 2 - off, al, true);
    leaf(z1 + FW + DW / 2 + off, z1 + FW + DW + off, al, true);
    // 门洞两侧竖框
    plane(PX, GY1, GY2, z1 + FW - 0.045, z1 + FW + 0.045, CB, al, null);
    plane(PX, GY1, GY2, z2 - FW - 0.045, z2 - FW + 0.045, CB, al, null);

    // 合拢时两扇之间的中缝
    if (off < 0.08){
      var mid0 = z1 + FW + DW / 2;
      plane(PX, GY1, GY2, mid0 - 0.03, mid0 + 0.03, '#0d1014', al * 0.85, null);
    }
    // 下沿黑色挡板
    plane(PX, 0.94, GY1, z1, z2, '#0a0c10', al, null);
  }
}

/* 洞口：把坡顶那一块画成“亮着的天”，读起来就是隧道往上升、出口在上方 */
function drawPortal(){
  var r = rampAt(game.dist + 2);
  if (!r || r.k < 0.12) return;
  var z = r.top - game.dist;
  if (z < 2.0 || z > 300) return;
  var f = fog(z), s = 1 - f * 0.22;
  var a0 = clamp((r.k - 0.14) / 0.26, 0, 1) * s;
  if (a0 < 0.04) return;

  // 远处的洞口略微放大，读起来更像“看得见天”；近处按真实尺寸
  var sx = 1 + 0.35 * clamp((z - 30) / 120, 0, 1);
  var xw = 3.22 * sx, yTp = 0.02 + 4.14 * sx, xwa = 3.36 * sx, yTa = 0.02 + 4.24 * sx;

  var top = P(0, yTp, z), bot = P(0, 0.02, z);
  var g = ctx.createLinearGradient(0, top[1], 0, bot[1]);
  g.addColorStop(0, 'rgba(96,164,224,' + (0.92 * a0).toFixed(2) + ')');
  g.addColorStop(0.45, 'rgba(204,230,246,' + (0.92 * a0).toFixed(2) + ')');
  g.addColorStop(1, 'rgba(238,246,250,' + (0.92 * a0).toFixed(2) + ')');
  quad4p(P(-xw, 0.02, z), P(-xw, yTp, z), P(xw, yTp, z), P(xw, 0.02, z), g, 1);

  // 洞口外的日光晕（越近越亮）
  var dia = clamp((r.k - 0.22) / 0.38, 0, 1) * a0;
  if (dia > 0.02){
    var cyP = (top[1] + bot[1]) / 2, cxP = (top[0] + bot[0]) / 2;
    var rr0 = Math.max(14, Math.abs(bot[1] - top[1]) * 4.2);
    var rg = ctx.createRadialGradient(cxP, cyP, 1, cxP, cyP, rr0);
    rg.addColorStop(0, 'rgba(232,246,255,' + (0.60 * dia).toFixed(2) + ')');
    rg.addColorStop(0.45, 'rgba(186,220,246,' + (0.30 * dia).toFixed(2) + ')');
    rg.addColorStop(1, 'rgba(150,196,232,0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(cxP, cyP, rr0, 0, 6.2832); ctx.fill();
  }

  // 洞口一圈水泥边
  var col = 'rgba(198,208,218,' + (0.85 * a0).toFixed(2) + ')';
  quad4p(P(-xwa, 0.00, z), P(-xwa, yTa, z), P(-xw, yTa, z), P(-xw, 0.00, z), col, 1);
  quad4p(P(xw, 0.00, z), P(xw, yTa, z), P(xwa, yTa, z), P(xwa, 0.00, z), col, 1);
  quad4p(P(-xwa, yTp, z), P(-xwa, yTa, z), P(xwa, yTa, z), P(xwa, yTp, z), col, 1);
}

function drawVignette(){
  var vg = ctx.createRadialGradient(cxS, cyS * 0.98, gH * 0.05, cxS, cyS * 0.98, Math.max(gW, gH) * 0.85);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(0.42, 'rgba(0,0,0,0.14)');
  vg.addColorStop(1, 'rgba(0,0,0,0.78)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, gW, gH);
}

/* 站台入口端面：凹口在金隧道墙上是一道开口，这里补一面白瓷砖墙把它封住，
   列车没进站时不会看到站台像敞口盒子一样悬在隧道里 */

function drawPlatCapStart(){
  var z = (stS + PLAT_IN) - game.dist;
  if (z < 0.8 || z > 120) return;
  var f = fog(z);
  var a = clamp((z - 0.8) / 2.2, 0, 1);
  if (a < 0.03) return;
  var sh = 1 - f * 0.95;
  /* 地面上：入口端面改成与屏蔽门同高的黑框透明玻璃，不再是白墙 */
  var topY = OVST ? 1.70 : 2.95, topY2 = OVST ? 1.70 : 3.30;
  var pts = OVST ? [[2.80, 0.95], [5.60, 0.95], [5.60, topY], [2.80, topY2]]
                 : [[2.80, 0.95], [5.60, 0.95], [5.60, 2.95], [3.25, 3.35], [2.80, 3.30]];
  ctx.globalAlpha = a;
  ctx.beginPath();
  var q = P(pts[0][0], pts[0][1], z);
  ctx.moveTo(q[0], q[1]);
  for (var i = 1; i < pts.length; i++){
    q = P(pts[i][0], pts[i][1], z);
    ctx.lineTo(q[0], q[1]);
  }
  ctx.closePath();
  ctx.fillStyle = OVST ? 'rgba(198,224,244,0.22)'
                       : 'rgb(' + Math.round(226 * sh) + ',' + Math.round(228 * sh) + ',' + Math.round(231 * sh) + ')';
  ctx.fill();

  if (OVST){
    /* 黑框：上下横框 + 每 0.7m 一竖框 */
    ctx.fillStyle = 'rgba(12,14,18,' + (0.95 * a) + ')';
    var bw = 0.075;
    function band(x1, y1, x2, y2){
      var b1 = P(x1, y1, z), b2 = P(x2, y1, z), b3 = P(x2, y2, z), b4 = P(x1, y2, z);
      ctx.beginPath(); ctx.moveTo(b1[0], b1[1]); ctx.lineTo(b2[0], b2[1]);
      ctx.lineTo(b3[0], b3[1]); ctx.lineTo(b4[0], b4[1]); ctx.closePath(); ctx.fill();
    }
    band(2.80, 1.70 - bw, 5.60, 1.70);
    band(2.80, 0.95, 5.60, 0.95 + bw);
    for (var bx3 = 2.80; bx3 <= 5.601; bx3 += 0.70) band(bx3 - 0.03, 0.95, bx3 + 0.03, 1.70);
    ctx.globalAlpha = 1;
    return;
  }

  ctx.strokeStyle = 'rgba(146,156,168,' + (0.40 * a * (1 - f * 0.7)) + ')';
  ctx.lineWidth = 1;
  for (var tz = 3.2; tz <= 5.59; tz += 0.7){
    var r1 = P(tz, 0.96, z), r2 = P(tz, 3.30, z);
    ctx.beginPath(); ctx.moveTo(r1[0], r1[1]); ctx.lineTo(r2[0], r2[1]); ctx.stroke();
  }
  var h1 = P(2.81, 1.60, z), h2 = P(5.59, 1.60, z);
  ctx.beginPath(); ctx.moveTo(h1[0], h1[1]); ctx.lineTo(h2[0], h2[1]); ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawPrevPlat(){
  for (var i = 0; i < game.plats.length; i++){
    var pp = game.plats[i];
    if (game.dist - pp.e > 130 || pp.s - game.dist > 100) continue;
    var ovs = OVST;
    OVST = (envAt(pp.e) >= 0.9);
    withRange(pp.s, pp.e, function(){ drawPlatform(); drawScreenDoors(); });
    OVST = ovs;
  }
}

function drawWorld(){
  var bg = ctx.createLinearGradient(0, 0, 0, gH);
  bg.addColorStop(0, '#07090d');
  bg.addColorStop(0.45, '#10151b');
  bg.addColorStop(1, '#04060a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, gW, gH);

  LIFT_NOW = liftAt(game.dist);
  var over = envAt(game.dist + 2);
  game.over = over;
  OVST = (over >= 0.9);
  function drawTunnelScene(){
    drawBands();
    /* 水泥颗粒：把噪点铺满洞体断面（跟着里程缓慢滑动，避免像屏幕噪点） */
    var cpr = profAt(game.dist + 1.15);
    ctx.save();
    ctx.beginPath();
    var cp0 = P(cpr[0][0], cpr[0][1], 1.15);
    ctx.moveTo(cp0[0], cp0[1]);
    for (var cj = 1; cj < PN; cj++){
      var cpj = P(cpr[cj][0], cpr[cj][1], 1.15);
      ctx.lineTo(cpj[0], cpj[1]);
    }
    ctx.closePath();
    ctx.clip();
    var pat = concretePattern();
    if (pat){
      var ox = -((game.dist * 13) % 160), oy = -((game.dist * 4) % 160);
      /* 细颗粒 */
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = pat;
      ctx.save();
      ctx.translate(ox, oy);
      ctx.fillRect(-ox - 240, -oy - 240, gW + 480, gH + 480);
      ctx.restore();
      /* 大块粗斑（同一个纹理放大 1.7 倍再铺一层，做出高低不平的粗糙面） */
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = pat;
      ctx.save();
      var k2 = 1.7;
      ctx.translate(-((game.dist * 13) % (160 * k2)), -((game.dist * 4) % (160 * k2)));
      ctx.scale(k2, k2);
      ctx.fillRect(-200, -200, (gW + 400) / k2, (gH + 400) / k2);
      ctx.restore();
    }
    ctx.restore();
    drawWallCracks();
    // 快到洞口时隧道里会被外面的日光提亮
    var rk = rampAt(game.dist + 2);
    var dk = rk ? 1 - 0.62 * clamp((rk.k - 0.42) / 0.58, 0, 1) : 1;
    var wg = ctx.createLinearGradient(0, cyS - gH * 0.36, 0, gH);
    wg.addColorStop(0, 'rgba(120,150,180,0.12)');
    wg.addColorStop(0.45, 'rgba(0,0,0,' + (0.10 * dk).toFixed(3) + ')');
    wg.addColorStop(1, 'rgba(0,0,0,' + (0.62 * dk).toFixed(3) + ')');
    ctx.fillStyle = wg;
    ctx.fillRect(0, 0, gW, gH);
  }

  if (over >= 0.9){
    drawOutdoor(over);
  } else if (over > 0.02){
    /* 出洞过渡：外面先画，隧道整层画到离屏再按 1-over 淡出，不硬切 */
    drawOutdoor(over);
    var realCtx = tunnelLayerBegin();
    drawTunnelScene();
    tunnelLayerEnd(realCtx);
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = clamp(1 - over * 1.02, 0, 1);
    ctx.drawImage(tunCv, 0, 0, gW, gH);
    ctx.restore();
  } else {
    drawTunnelScene();
  }
  if (over < 0.9) drawPortal();
  drawVignette();
  drawFloor();
  drawWalkway();
  drawTies();
  drawRails();
  if (over < 0.25){
    drawLamps();
    drawWires();
  }
  drawPlatform();

  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.18;
  var pr = gW * 0.52;
  var pp = [cxS - gW * 0.10, gH * 0.92];
  ctx.drawImage(glowSprite, pp[0] - pr, pp[1] - pr * 0.42, pr * 2, pr * 0.84);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';

  // 隧道深处压暗，强化纵深感
  if (over < 0.25){
    var dg = ctx.createRadialGradient(cxS, cyS, 0, cxS, cyS, gH * 0.34);
    dg.addColorStop(0, 'rgba(0,0,0,' + (0.55 * (1 - over * 2.2 < 0 ? 0 : 1 - over * 2.2)).toFixed(2) + ')');
    dg.addColorStop(0.55, 'rgba(0,0,0,0.20)');
    dg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = dg;
    ctx.fillRect(0, 0, gW, gH);
  }

  /* 坡道过渡：隧道尽头透进来的天光 */
  if (over > 0.02 && over < 0.9){
    var po = ctx.createRadialGradient(cxS, cyS - gH * 0.05, 0, cxS, cyS - gH * 0.05, gW * 0.26);
    po.addColorStop(0, 'rgba(232,244,252,' + (0.80 * over).toFixed(2) + ')');
    po.addColorStop(0.55, 'rgba(214,232,246,' + (0.42 * over).toFixed(2) + ')');
    po.addColorStop(1, 'rgba(214,232,246,0)');
    ctx.fillStyle = po;
    ctx.beginPath(); ctx.arc(cxS, cyS - gH * 0.05, gW * 0.26, 0, 6.2832); ctx.fill();
  }
  drawStation();
  drawScreenDoors();   // 屏蔽门置于最上层，盖在站台端墙之上
  drawPlatCapStart();  // 站台入口端面封口
  drawPrevPlat();
}

/* ============================================================
   地面段（高架桥 + 天空 + 城市）
   ============================================================ */
