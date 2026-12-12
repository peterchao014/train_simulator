/* 地铁驾驶模拟器 · 模块：04-outdoor.js */
'use strict';

function drawOutdoor(over){
  var rainy = game.rain;
  var sky = ctx.createLinearGradient(0, 0, 0, cyS + gH * 0.05);
  if (rainy){
    sky.addColorStop(0, '#45525e');
    sky.addColorStop(0.55, '#77868f');
    sky.addColorStop(1, '#b6c2ca');
  } else {
    sky.addColorStop(0, '#3f7dbe');
    sky.addColorStop(0.55, '#8dc0e8');
    sky.addColorStop(1, '#dcedf8');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, gW, gH);

  /* 远处城市天际线 */
  var hy = cyS + gH * 0.015;
  ctx.fillStyle = rainy ? 'rgba(124,139,151,0.50)' : 'rgba(160,186,205,0.50)';
  for (var i = -1; i < 16; i++){
    var bx = i * gW * 0.075 + ((i * i) % 5) * 8;
    var bw = gW * 0.045 + ((i * 3) % 4) * gW * 0.011;
    var bh = gH * (0.03 + ((i * 7) % 10) / 70);
    ctx.fillRect(bx, hy - bh, bw, bh + gH * 0.02);
  }
  /* 近地面雾 */
  var hz = ctx.createLinearGradient(0, hy, 0, gH);
  hz.addColorStop(0, rainy ? 'rgba(150,164,175,0.55)' : 'rgba(178,200,216,0.50)');
  hz.addColorStop(1, rainy ? 'rgba(96,108,118,0.86)' : 'rgba(122,144,162,0.80)');
  ctx.fillStyle = hz;
  ctx.fillRect(0, hy, gW, gH - hy);

  /* 高架桥桥面：整片白色砖瓦 + 一条连续渐变（不再按段切线，避免出现分割线） */
  var DZ0 = 2.0, DZ1 = 96;
  var dA = P(-5.15, 0.0, DZ0), dB = P(-5.15, 0.0, DZ1),
      dC = P(5.0, 0.0, DZ1), dc = P(5.0, 0.0, DZ0);
  quad4p(dA, dB, dC, dc, rainy ? 'rgb(212,216,221)' : 'rgb(234,236,239)', 1);
  var gFar = dB[1], gNear = dA[1];
  if (gNear > gFar + 1){
    var dg = ctx.createLinearGradient(0, gFar, 0, gNear);
    if (rainy){
      dg.addColorStop(0, 'rgba(44,54,64,0.66)');     // 远端最暗
      dg.addColorStop(0.45, 'rgba(48,58,68,0.34)');
      dg.addColorStop(1, 'rgba(52,62,72,0.03)');     // 近端（车前）最亮
    } else {
      dg.addColorStop(0, 'rgba(118,138,156,0.09)');
      dg.addColorStop(1, 'rgba(118,138,156,0.00)');  // 白天整条车道都亮
    }
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(dA[0], dA[1]); ctx.lineTo(dB[0], dB[1]);
    ctx.lineTo(dC[0], dC[1]); ctx.lineTo(dc[0], dc[1]);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = dg;
    ctx.fillRect(0, 0, gW, gH);
    ctx.restore();
  }

  /* 砖缝：纵向按 x 定，横向按世界里程定，随车滚动 */
  var DKI = rainy ? 0.34 : 0.26;
  for (var bxp = -4.55; bxp <= 4.5; bxp += 1.15){
    var ba = P(bxp, 0.004, 2.2), bb = P(bxp, 0.004, 96);
    ctx.globalAlpha = DKI * 0.7;
    ctx.strokeStyle = '#9aa6b2';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(ba[0], ba[1]); ctx.lineTo(bb[0], bb[1]); ctx.stroke();
  }
  var wbd = Math.floor((game.dist + 2.0) / 2.0) * 2.0;
  for (var kb = 0; kb < 48; kb++){
    var wz2 = wbd + kb * 2.0;
    var zb2 = wz2 - game.dist;
    if (zb2 < 2.0) continue;
    if (zb2 > 96) break;
    var c1b = P(-5.15, 0.004, zb2), c2b = P(5.0, 0.004, zb2);
    ctx.globalAlpha = DKI * (1 - ((zb2 - 2) / 94) * 0.55);
    ctx.strokeStyle = '#9aa6b2';
    ctx.beginPath(); ctx.moveTo(c1b[0], c1b[1]); ctx.lineTo(c2b[0], c2b[1]); ctx.stroke();
  }
  ctx.globalAlpha = 1;

  /* 高架桥护栏：墙身连续，接缝按世界里程锚定 —— 列车前进时接缝跟着走
     磁浮段没有栅栏，只剩一道很低的女儿墙 */
  var FEN = isMag() ? 0.18 : 1.20, FTOP = isMag() ? 0.26 : 1.34;
  quad4p(P(-5.15, 0, 2), P(-5.15, FEN, 2), P(-5.15, FEN, 96), P(-5.15, 0, 96), 'rgba(210,217,224,0.97)', 1);
  quad4p(P(-5.15, FEN, 2), P(-5.15, FTOP, 2), P(-5.15, FTOP, 96), P(-5.15, FEN, 96), 'rgba(176,186,196,0.97)', 1);
  quad4p(P(5.0, 0, 2), P(5.0, FEN, 2), P(5.0, FEN, 96), P(5.0, 0, 96), 'rgba(203,210,218,0.97)', 1);
  quad4p(P(5.0, FEN, 2), P(5.0, FTOP, 2), P(5.0, FTOP, 96), P(5.0, FEN, 96), 'rgba(168,178,188,0.97)', 1);
  var SEGP = 6.0;
  var wp0 = Math.floor((game.dist + 2.0) / SEGP) * SEGP;
  ctx.strokeStyle = 'rgba(126,138,150,0.55)';
  for (var kp = 0; kp < 20; kp++){
    var wz = wp0 + kp * SEGP;
    var zj = Math.max(wz - game.dist, 2.0);
    if (zj > 90) break;
    var lwj = Math.max(1, 0.05 * FOCAL / zj);
    if (isMag()) continue;
    var jt = P(-5.15, 0.02, zj), jb = P(-5.15, 1.34, zj);
    ctx.lineWidth = lwj;
    ctx.beginPath(); ctx.moveTo(jt[0], jt[1]); ctx.lineTo(jb[0], jb[1]); ctx.stroke();
    jt = P(5.0, 0.02, zj); jb = P(5.0, 1.34, zj);
    ctx.beginPath(); ctx.moveTo(jt[0], jt[1]); ctx.lineTo(jb[0], jb[1]); ctx.stroke();
  }

  /* 雨丝 */
  if (rainy){
    var tt = performance.now() / 1000;
    ctx.strokeStyle = 'rgba(228,240,250,0.34)';
    ctx.lineWidth = 1.1;
    for (var r = 0; r < 90; r++){
      var rx = (r * 137.5) % gW;
      var ry = (r * 91.7 + tt * 900) % (gH * 0.8);
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 4, ry + 18); ctx.stroke();
    }
  }
}

/* ============================================================
   驾驶舱
   ============================================================ */

/* 驾驶舱：整圈窗框与仪表台都是真实三维盒体，与隧道同一套透视，固定正前方视角 */
