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

  /* 高架桥桥面：整片白色砖瓦 + 一条连续渐变（不再按段切线，避免出现分割线） */
  var DZ0 = 2.0, DZ1 = 460;   // 与护栏、桥身、钢轨统一到同一远端，避免出现横截面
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
    var ba = P(bxp, 0.004, 2.2), bb = P(bxp, 0.004, 120);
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
    if (zb2 > 120) break;
    var c1b = P(-5.15, 0.004, zb2), c2b = P(5.0, 0.004, zb2);
    ctx.globalAlpha = DKI * (1 - ((zb2 - 2) / 94) * 0.55);
    ctx.strokeStyle = '#9aa6b2';
    ctx.beginPath(); ctx.moveTo(c1b[0], c1b[1]); ctx.lineTo(c2b[0], c2b[1]); ctx.stroke();
  }
  ctx.globalAlpha = 1;

  /* 线路两侧的三维建筑：世界里程锚定，随车滚动 */
  drawCityBuildings(rainy);
  /* 高架桥外侧面：把桥面边缘到地面之间封住，不再透出天空 */
  drawBridgeSide(rainy);

  /* 地平线雾气：把远处楼房与地面的接缝、天与地的硬边一起融掉 */
  var hzY = cyS + gH * 0.015;
  var hb = ctx.createLinearGradient(0, hzY - gH * 0.11, 0, hzY + gH * 0.16);
  var hc = rainy ? '206,218,228' : '222,238,250';
  hb.addColorStop(0.00, 'rgba(' + hc + ',0)');
  hb.addColorStop(0.46, 'rgba(' + hc + ',0.34)');
  hb.addColorStop(0.56, 'rgba(' + hc + ',0.30)');
  hb.addColorStop(1.00, 'rgba(' + hc + ',0)');
  ctx.fillStyle = hb;
  ctx.fillRect(0, hzY - gH * 0.085, gW, gH * 0.21);

  /* 高架桥护栏：墙身连续，接缝按世界里程锚定 —— 列车前进时接缝跟着走
     磁浮段没有栅栏，只剩一道很低的女儿墙 */
  var FEN = isMag() ? 0.18 : 1.20, FTOP = isMag() ? 0.26 : 1.34;
  quad4p(P(-5.15, 0, 2), P(-5.15, FEN, 2), P(-5.15, FEN, DZ1), P(-5.15, 0, DZ1), 'rgba(210,217,224,0.97)', 1);
  quad4p(P(-5.15, FEN, 2), P(-5.15, FTOP, 2), P(-5.15, FTOP, DZ1), P(-5.15, FEN, DZ1), 'rgba(176,186,196,0.97)', 1);
  quad4p(P(5.0, 0, 2), P(5.0, FEN, 2), P(5.0, FEN, DZ1), P(5.0, 0, DZ1), 'rgba(203,210,218,0.97)', 1);
  quad4p(P(5.0, FEN, 2), P(5.0, FTOP, 2), P(5.0, FTOP, DZ1), P(5.0, FEN, DZ1), 'rgba(168,178,188,0.97)', 1);
  var SEGP = 6.0;
  var wp0 = Math.floor((game.dist + 2.0) / SEGP) * SEGP;
  ctx.strokeStyle = 'rgba(126,138,150,0.55)';
  for (var kp = 0; kp < 20; kp++){
    var wz = wp0 + kp * SEGP;
    var zj = Math.max(wz - game.dist, 2.0);
    if (zj > 150) break;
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
    var pN = P(s * 4.95, BASE, 2.2), pN2 = P(s * 240, BASE, 2.2);
    var pF = P(s * 4.95, BASE, 1200), pF2 = P(s * 380, BASE, 1200);
    if (!isFinite(pN[0]) || !isFinite(pF[0])) continue;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pN[0], pN[1]); ctx.lineTo(pN2[0], pN2[1]);
    ctx.lineTo(pF2[0], pF2[1]); ctx.lineTo(pF[0], pF[1]);
    ctx.closePath();
    ctx.clip();
    /* 屏幕空间竖直渐变：远近过渡完全连续，不会出现横向色条 */
    var yF = pF[1], yN = Math.max(pN[1], pF[1] + 1);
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
  var zA = 2.0, zB = 460;
  var DEP = isMag() ? 1.15 : 2.6;                // 梁体高度（磁浮导轨浅，只留一道边）
  var cTop = rainy ? [150, 158, 168] : [176, 185, 195];
  var cBot = rainy ? [86, 94, 104] : [112, 121, 132];
  var xs = [-5.15, 5.0], i;
  for (i = 0; i < 2; i++){
    var x = xs[i];
    var a = P(x, 0, zA), b = P(x, 0, zB),
        c = P(x, -DEP, zB), d = P(x, -DEP, zA);
    if (!isFinite(a[0]) || !isFinite(c[0])) continue;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
    ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]);
    ctx.closePath();
    /* 竖向渐变：靠近桥面亮、往下渐变到暗，读起来是一块有厚度的梁而不是白墙 */
    var g = ctx.createLinearGradient(0, a[1], 0, c[1]);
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

function drawCityBuildings(rainy){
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
