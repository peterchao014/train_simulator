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

  /* 远景只剩一层薄雾，楼房改为线路两侧的三维建筑 */
  var hy = cyS + gH * 0.015;
  /* 近地面雾 */
  var hz = ctx.createLinearGradient(0, hy, 0, gH);
  hz.addColorStop(0, rainy ? 'rgba(150,164,175,0.55)' : 'rgba(178,200,216,0.50)');
  hz.addColorStop(1, rainy ? 'rgba(96,108,118,0.86)' : 'rgba(122,144,162,0.80)');
  ctx.fillStyle = hz;
  ctx.fillRect(0, hy, gW, gH - hy);

  /* 桥下的城市地面（先铺地，楼才站得住） */
  drawCityGround(rainy);

  /* 线路两侧的三维建筑：先画，后面的桥面、侧廊、护栏都压在它上面 */
  drawCityBuildings(rainy);

  /* 桥面、护栏都按同一组距离切片绘制：线路是常曲率右弯，
     切片足够密才不会把弧线拉成直线楔形 */
  var dl = [], dr = [], i2;
  for (i2 = 0; i2 < BSAMP.length; i2++){
    dl.push(P(-DECK_X, 0.0, BSAMP[i2]));
    dr.push(P(DECK_X, 0.0, BSAMP[i2]));
  }
  stripPoly(dl, dr);
  ctx.fillStyle = rainy ? 'rgb(212,216,221)' : 'rgb(234,236,239)';
  ctx.fill();

  var gFar = dl[BSAMP.length - 1][1], gNear = dl[0][1];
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
    stripPoly(dl, dr);
    ctx.clip();
    ctx.fillStyle = dg;
    ctx.fillRect(0, 0, gW, gH);
    ctx.restore();
  }

  /* 砖缝：纵向缝跟着弯线走，横向缝按世界里程 */
  var DKI = rainy ? 0.34 : 0.26;
  var bxp, bi;
  ctx.strokeStyle = '#9aa6b2';
  ctx.lineWidth = 1;
  for (bxp = -4.6; bxp <= 4.61; bxp += 1.15){
    ctx.globalAlpha = DKI * 0.7;
    ctx.beginPath();
    for (bi = 0; bi < BSAMP.length; bi++){
      var bp = P(bxp, 0.004, BSAMP[bi]);
      if (!bi) ctx.moveTo(bp[0], bp[1]); else ctx.lineTo(bp[0], bp[1]);
    }
    ctx.stroke();
  }
  var wbd = Math.floor((game.dist + 2.0) / 2.0) * 2.0;
  for (var kb = 0; kb < 60; kb++){
    var wz2 = wbd + kb * 2.0;
    var zb2 = wz2 - game.dist;
    if (zb2 < 2.0) continue;
    if (zb2 > 120) break;
    var c1b = P(-DECK_X, 0.004, zb2), c2b = P(DECK_X, 0.004, zb2);
    ctx.globalAlpha = DKI * (1 - ((zb2 - 2) / 94) * 0.55);
    ctx.beginPath(); ctx.moveTo(c1b[0], c1b[1]); ctx.lineTo(c2b[0], c2b[1]); ctx.stroke();
  }
  ctx.globalAlpha = 1;

  /* 高架桥外侧面：把桥面边缘到地面之间封住，不再透出天空 */
  drawBridgeSide(rainy);

  /* 地平线雾气：把远处楼房与地面的接缝、天与地的硬边一起融掉 */
  drawHaze(rainy);

  /* 高架桥护栏：墙身沿弯线连续，接缝按世界里程锚定 —— 列车前进时接缝跟着走
     磁浮段没有栅栏，只剩一道很低的女儿墙 */
  var FEN = isMag() ? 0.18 : 1.20, FTOP = isMag() ? 0.26 : 1.34;
  var xs = [-DECK_X, DECK_X], xi;
  for (xi = 0; xi < 2; xi++){
    var xw = xs[xi];
    var pa = [], pb = [], pc = [];
    for (bi = 0; bi < BSAMP.length; bi++){
      pa.push(P(xw, 0.0, BSAMP[bi]));
      pb.push(P(xw, FEN, BSAMP[bi]));
      pc.push(P(xw, FTOP, BSAMP[bi]));
    }
    stripPoly(pa, pb);
    ctx.fillStyle = xi ? 'rgba(203,210,218,0.97)' : 'rgba(210,217,224,0.97)';
    ctx.fill();
    stripPoly(pb, pc);
    ctx.fillStyle = xi ? 'rgba(168,178,188,0.97)' : 'rgba(176,186,196,0.97)';
    ctx.fill();
  }

  var SEGP = 6.0;
  var wp0 = Math.floor((game.dist + 2.0) / SEGP) * SEGP;
  ctx.strokeStyle = 'rgba(126,138,150,0.55)';
  for (var kp = 0; kp < 20; kp++){
    var wz = wp0 + kp * SEGP;
    var zj = Math.max(wz - game.dist, 2.0);
    if (zj > 150) break;
    var lwj = Math.max(1, 0.05 * FOCAL / zj);
    if (isMag()) continue;
    var jt = P(-DECK_X, 0.02, zj), jb = P(-DECK_X, 1.34, zj);
    ctx.lineWidth = lwj;
    ctx.beginPath(); ctx.moveTo(jt[0], jt[1]); ctx.lineTo(jb[0], jb[1]); ctx.stroke();
    jt = P(DECK_X, 0.02, zj); jb = P(DECK_X, 1.34, zj);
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


/* ============================================================
   线路两侧的三维楼房（替代原来的平面天际线）
   ============================================================ */

function hash2(a, b){
  var v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return v - Math.floor(v);
}

function shadeCol(c1, c2, t){
  return 'rgb(' + Math.round(c1[0] + (c2[0]-c1[0])*t) + ',' +
                  Math.round(c1[1] + (c2[1]-c1[1])*t) + ',' +
                  Math.round(c1[2] + (c2[2]-c1[2])*t) + ')';
}

function polyFillB(pts, col, al, stroke){
  if (!isFinite(pts[0][0]) || !isFinite(pts[2][0])) return;
  ctx.globalAlpha = al;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  if (stroke){ ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
  ctx.globalAlpha = 1;
}

/* 桥下城市地面：从桥边一直铺到远处，远近用雾色过渡 */
function drawCityGround(rainy){
  var mag = isMag();
  var BASE = mag ? -21 : -19;
  var hazeD = rainy ? [150, 160, 172] : [178, 198, 214];
  var nearC = rainy ? [98, 106, 116] : [132, 143, 155];
  var s;
  for (s = -1; s <= 1; s += 2){
    var eA = [], eB = [];
    for (var gi = 0; gi < GSAMP.length; gi++){
      eA.push(P(s * DECK_X, BASE, GSAMP[gi]));
      eB.push(P(s * (GSAMP[gi] < 300 ? 240 : 380), BASE, GSAMP[gi]));
    }
    if (!isFinite(eA[0][0]) || !isFinite(eA[eA.length - 1][0])) continue;
    ctx.save();
    stripPoly(eA, eB);
    ctx.clip();
    /* 屏幕空间竖直渐变：远近过渡完全连续，不会出现横向色条 */
    var yF = eA[eA.length - 1][1], yN = Math.max(eA[0][1], yF + 1);
    var g = ctx.createLinearGradient(0, yF, 0, yN);
    /* 顶端渐隐到全透明：地面没有“到头”的硬边，而是融进雾里 */
    g.addColorStop(0.00, 'rgba(' + hazeD[0] + ',' + hazeD[1] + ',' + hazeD[2] + ',0)');
    g.addColorStop(0.06, 'rgba(' + hazeD[0] + ',' + hazeD[1] + ',' + hazeD[2] + ',0.30)');
    g.addColorStop(0.14, shadeCol(nearC, hazeD, 0.86));
    g.addColorStop(0.30, shadeCol(nearC, hazeD, 0.60));
    g.addColorStop(0.50, shadeCol(nearC, hazeD, 0.36));
    g.addColorStop(0.74, shadeCol(nearC, hazeD, 0.15));
    g.addColorStop(1.00, shadeCol(nearC, hazeD, 0.00));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, gW, gH);
    ctx.restore();
  }
}

/* 高架桥的桥身外侧面：把桥面边缘封到地面，避免“桥旁边是透明的” */
function drawBridgeSide(rainy){
  var DEP = isMag() ? 1.15 : 2.6;                // 梁体高度（磁浮导轨浅，只留一道边）
  var cTop = rainy ? [150, 158, 168] : [176, 185, 195];
  var cBot = rainy ? [86, 94, 104] : [112, 121, 132];
  var xs = [-DECK_X, DECK_X], i;
  for (i = 0; i < 2; i++){
    var x = xs[i];
    var tA = [], tB = [];
    for (var si = 0; si < BSAMP.length; si++){
      tA.push(P(x, 0, BSAMP[si]));
      tB.push(P(x, -DEP, BSAMP[si]));
    }
    if (!isFinite(tA[0][0]) || !isFinite(tB[tB.length - 1][0])) continue;
    ctx.save();
    stripPoly(tA, tB);
    /* 竖向渐变：靠近桥面亮、往下渐变到暗，读起来是一块有厚度的梁而不是白墙 */
    var g = ctx.createLinearGradient(0, tA[0][1], 0, tB[0][1]);
    g.addColorStop(0.00, 'rgb(' + cTop[0] + ',' + cTop[1] + ',' + cTop[2] + ')');
    g.addColorStop(0.55, 'rgb(' + Math.round((cTop[0] + cBot[0]) / 2) + ',' +
                                Math.round((cTop[1] + cBot[1]) / 2) + ',' +
                                Math.round((cTop[2] + cBot[2]) / 2) + ')');
    g.addColorStop(1.00, 'rgb(' + cBot[0] + ',' + cBot[1] + ',' + cBot[2] + ')');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
  }
}

/* 建筑/地面用的视距雾（比隧道远得多） */
function bfog(z){ return clamp((z - 8) / 210, 0, 1); }

function drawHaze(rainy){
  var hzY = cyS + gH * 0.015;
  var hb = ctx.createLinearGradient(0, hzY - gH * 0.11, 0, hzY + gH * 0.16);
  var hc = rainy ? '206,218,228' : '222,238,250';
  hb.addColorStop(0.00, 'rgba(' + hc + ',0)');
  hb.addColorStop(0.46, 'rgba(' + hc + ',0.34)');
  hb.addColorStop(0.56, 'rgba(' + hc + ',0.30)');
  hb.addColorStop(1.00, 'rgba(' + hc + ',0)');
  ctx.fillStyle = hb;
  ctx.fillRect(0, hzY - gH * 0.085, gW, gH * 0.21);
}

/* minZ > 0 时只画更远的那部分楼：用于在钢轨之后叠加一次，
   让远处右侧楼房盖在弯曲的轨道之上 */
function drawCityBuildings(rainy, minZ){
  var STEP = 15;                       // 每 15m 一组
  var ZMAX = 430;
  var mag = isMag();
  var BASE = mag ? -21 : -19;          // 桥下城市地面
  var hazeD = rainy ? [150, 160, 172] : [178, 198, 214];
  var baseZ = Math.floor(game.dist / STEP) * STEP;
  var list = [], k, s;

  for (k = 0; k < 30; k++){
    var wz = baseZ + k * STEP;
    var zN = wz - game.dist;
    if (zN > ZMAX || zN + STEP < 3) continue;
    if (minZ && zN + STEP < minZ) continue;
    for (s = -1; s <= 1; s += 2){
      var r1 = hash2(wz, s * 1.7), r2 = hash2(wz * 1.31, s * 2.3), r3 = hash2(wz * 0.77, s * 5.1);
      if (mag && r1 < 0.28) continue;                 // 磁浮沿线更空旷
      var off = mag ? 21 + r1 * 26 : 10.5 + r1 * 17;  // 距线路中心
      var w = (mag ? 7 : 5) + r2 * 9;                 // 沿 x 的宽度
      var d = 6 + r3 * 11;                            // 沿 z 的进深
      var h = (mag ? 18 : 24) + r1 * (mag ? 26 : 40);
      list.push({ s: s, x0: s > 0 ? off : -(off + w), x1: s > 0 ? off + w : -off,
                  z: zN, d: d, h: h });
    }
  }

  /* 远→近排序，保证近处楼房盖住远处 */
  list.sort(function(a, b){ return (b.z + b.d) - (a.z + a.d); });

  for (k = 0; k < list.length; k++){
    var B = list[k];
    var zF = B.z + B.d, zN2 = B.z;
    if (zF < 2.4) continue;
    var zc = zN2 + B.d * 0.5;
    var f = bfog(Math.max(2.6, zc)) * 0.78;
    var fade = 1 - f * 0.62;
    if (fade <= 0.05) continue;
    /* 视距末端淡出：最后约 90m 里透明度线性降到 0，不会整排楼突然消失 */
    var farFade = clamp((ZMAX + 6 - zc) / 90, 0, 1);
    if (farFade <= 0.01) continue;

    var y0 = BASE, y1 = BASE + B.h;
    var al = clamp((zN2 - 0.8) / 2.2, 0, 1) * farFade;   /* 建筑不透明，远端按距离淡出 */
    if (al <= 0.02) continue;

    var faceNear = shadeCol(rainy ? [112, 122, 134] : [186, 196, 207], hazeD, f);
    var faceSide = shadeCol(rainy ? [86, 95, 107] : [150, 162, 174], hazeD, f);
    var faceTop  = shadeCol(rainy ? [132, 142, 154] : [214, 221, 229], hazeD, f);
    var edge = 'rgba(74,86,100,' + (0.30 * (1 - f * 0.6)).toFixed(3) + ')';

    /* 靠线路一侧的立面 */
    var xIn = B.s > 0 ? B.x0 : B.x1;
    polyFillB([P(xIn, y0, zN2), P(xIn, y1, zN2), P(xIn, y1, zF), P(xIn, y0, zF)],
             faceSide, al);
    /* 朝向司机的一面 */
    polyFillB([P(B.x0, y0, zN2), P(B.x1, y0, zN2), P(B.x1, y1, zN2), P(B.x0, y1, zN2)],
             faceNear, al, edge);
    /* 屋顶 */
    polyFillB([P(B.x0, y1, zN2), P(B.x1, y1, zN2), P(B.x1, y1, zF), P(B.x0, y1, zF)],
             faceTop, al);

    /* 窗格：只在近处画，整栋楼合成一条路径一次填充 */
    if (zN2 < 150 && al > 0.12){
      var cols = clamp(Math.round((B.x1 - B.x0) / 3.2), 2, 5) | 0;
      var rows = clamp(Math.round(B.h / 3.6), 3, 12) | 0;
      ctx.globalAlpha = (1 - f * 0.55) * (rainy ? 0.58 : 0.44);
      ctx.fillStyle = rainy ? 'rgb(58,68,80)' : 'rgb(112,132,152)';
      ctx.beginPath();
      var drawn = 0;
      for (var cc = 0; cc < cols; cc++){
        for (var rr = 0; rr < rows; rr++){
          var wx0 = B.x0 + (B.x1 - B.x0) * (cc + 0.22) / cols;
          var wx1 = B.x0 + (B.x1 - B.x0) * (cc + 0.78) / cols;
          var wy0 = y0 + B.h * (rr + 0.28) / rows;
          var wy1 = y0 + B.h * (rr + 0.74) / rows;
          var q1 = P(wx0, wy0, zN2), q2 = P(wx1, wy0, zN2),
              q3 = P(wx1, wy1, zN2), q4 = P(wx0, wy1, zN2);
          if (Math.abs(q2[0] - q1[0]) < 1.6 || Math.abs(q4[1] - q1[1]) < 1.4) continue;
          ctx.moveTo(q1[0], q1[1]); ctx.lineTo(q2[0], q2[1]);
          ctx.lineTo(q3[0], q3[1]); ctx.lineTo(q4[0], q4[1]);
          ctx.closePath();
          drawn++;
        }
      }
      if (drawn) ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}


/* 桥面半宽：左右完全对称 */
var DECK_X = 5.15;

/* 弯道上几何切片用的距离序列（近密远疏）与条带多边形工具 */
var BSAMP = [2.0, 2.6, 3.4, 4.4, 5.8, 7.5, 9.6, 12, 15.5, 20, 26, 34, 44, 57, 73, 94, 121, 157, 204, 250];
/* 地面要一直铺到天边，单独用更远的采样 */
var GSAMP = [2.0, 2.6, 3.4, 4.4, 5.8, 7.5, 9.6, 12, 15.5, 20, 26, 34, 44, 57, 73, 94, 121, 157, 204, 260, 330, 420, 540, 700, 900];

function stripPoly(ptsA, ptsB){
  if (!ptsA.length || !ptsB.length) return;
  ctx.beginPath();
  ctx.moveTo(ptsA[0][0], ptsA[0][1]);
  for (var i = 1; i < ptsA.length; i++) ctx.lineTo(ptsA[i][0], ptsA[i][1]);
  for (var j = ptsB.length - 1; j >= 0; j--) ctx.lineTo(ptsB[j][0], ptsB[j][1]);
  ctx.closePath();
}
