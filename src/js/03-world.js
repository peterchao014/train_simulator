/* 地铁驾驶模拟器 · 模块：03-world.js */
'use strict';

/* 隧道/线路细节的可见距离：开灯后视距拉远、亮度提高；关灯只剩侧墙灯照明，视距变近 */
function tunFar(){ return game.lampOn ? 168 : 80; }
function tfog(z){ return clamp((z - 6) / (game.lampOn ? 135 : 56), 0, 1); }

/* 隧道灯具的纵向间距（米）：相邻两盏灯的距离 */
var LAMP_GAP = 9.0;

/* 洞壁受光强度：距离越远越暗，靠近灯具处被提亮（全部连续，不产生分界） */
function wallLit(z){
  var amb = 0.30 + 0.56 * Math.exp(-z / 17);
  var LS = LAMP_GAP;
  var lampZ = Math.round((game.dist + z - 3) / LS) * LS + 3 - game.dist;
  var d = z - lampZ;
  var pool = 0.30 * Math.exp(-(d * d) / 13.0);
  return clamp(amb + pool, 0, 1);
}

var WALL_LIT = [132, 142, 160];   // 被灯光照到时的洞壁色

function wallLitColor(b){ return mix(WALL_F, WALL_LIT, clamp(b, 0, 1)); }

function drawBands(){
  /* 洞体只填一整块面，不切片、不描边，所以完全没有分界线；
     立体感由“以灭点为圆心的光渐变 + 拱顶背光 + 灯具柔光”堆出来。 */
  var lit = !!game.lampOn;
  var zN = 1.06, zF = tunFar();
  var pA = profAt(game.dist + zN);

  function cavityPath(prof, z){
    var j, p;
    ctx.beginPath();
    p = P(prof[0][0], prof[0][1], z);
    ctx.moveTo(p[0], p[1]);
    for (j = 1; j < PN; j++){
      p = P(prof[j][0], prof[j][1], z);
      ctx.lineTo(p[0], p[1]);
    }
    ctx.closePath();
  }

  // 光从近处往深处衰减：灭点最暗，越靠近镜头越亮
  var far = P(0, 1.85, zF);
  var rad = Math.max(gW, gH) * 0.56;
  var rg = ctx.createRadialGradient(far[0], far[1], 0, far[0], far[1], rad);
  /* 用连续曲线生成 16 个色标，避免大半径渐变出现同心色带 */
  var deep = lit ? [26, 31, 39] : [4, 5, 8];
  var liteC = lit ? [176, 188, 205] : [116, 127, 143];
  for (var gi = 0; gi <= 15; gi++){
    var t = gi / 15;
    var k2 = Math.pow(t, lit ? 1.15 : 0.92);       // 开灯时中段保持层次，不糊成一片
    rg.addColorStop(t, 'rgb(' +
      Math.round(deep[0] + (liteC[0] - deep[0]) * k2) + ',' +
      Math.round(deep[1] + (liteC[1] - deep[1]) * k2) + ',' +
      Math.round(deep[2] + (liteC[2] - deep[2]) * k2) + ')');
  }
  cavityPath(pA, zN);
  ctx.fillStyle = rg;
  ctx.fill();

  var tun = isMag() ? 0 : (1 - clamp(envAt(game.dist + 2), 0, 1));
  if (tun > 0.02){
    /* 拱顶背光：越往上越暗，塑造圆弧的转折 */
    var vg = ctx.createLinearGradient(0, cyS - gH * 0.48, 0, cyS + gH * 0.14);
    vg.addColorStop(0, 'rgba(0,0,0,' + ((lit ? 0.28 : 0.50) * tun).toFixed(3) + ')');
    vg.addColorStop(0.40, 'rgba(0,0,0,' + (0.12 * tun).toFixed(3) + ')');
    vg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, gW, gH);

    /* 每盏侧墙灯的柔光，让弧面上出现明确的高光带 */
    var LS = LAMP_GAP, bK = Math.floor(game.dist / LS), kk, lz, lp, lr, fade, near;
    ctx.globalCompositeOperation = 'lighter';
    for (kk = 0; kk < 12; kk++){
      lz = (bK + kk) * LS + 3 - game.dist;
      if (lz < 1.5 || lz > (lit ? 128 : 46)) continue;
      fade = 1 - tfog(lz) * 0.85;
      near = clamp((lz - 1.5) / 3.4, 0, 1);
      lp = P(LAMP_X, LAMP_CY - 0.15, lz);
      lr = 2.0 * FOCAL / lz;
      ctx.globalAlpha = (lit ? 0.26 : 0.16) * fade * near * tun;
      ctx.drawImage(glowSprite, lp[0] - lr * 1.2, lp[1] - lr * 1.35,
                    lr * 2.4, lr * 2.7);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    /* 快到洞口时，外面的日光把洞壁整体带亮 */
    var rk0 = rampAt(game.dist + 2);
    if (rk0){
      var dl = clamp((rk0.k - 0.35) / 0.65, 0, 1);
      if (dl > 0.02){
        var lg2 = ctx.createRadialGradient(cxS, cyS - gH * 0.02, 0,
                                           cxS, cyS - gH * 0.02, gW * 0.46);
        lg2.addColorStop(0, 'rgba(206,228,246,' + (0.30 * dl * tun).toFixed(3) + ')');
        lg2.addColorStop(1, 'rgba(206,228,246,0)');
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = lg2;
        ctx.fillRect(0, 0, gW, gH);
        ctx.globalCompositeOperation = 'source-over';
      }
    }
  }
}

function drawFloor(){
  var zl = [1.12, 1.4, 1.8, 2.4, 3.2, 4.3, 5.8, 7.8, 10.5, 14, 19, 26, 36, 50, 68, 84, 115, 155, 210, 300, 420, 520];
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
  if (isMag()){
    /* 磁浮高架：轨道床是浅色混凝土，不再有深色道砟 */
    g.addColorStop(0, '#e8ecf1');
    g.addColorStop(0.55, '#dde3ea');
    g.addColorStop(1, '#cfd7e0');
  } else {
    g.addColorStop(0, '#3a414b');
    g.addColorStop(0.55, '#1d232b');
    g.addColorStop(1, '#0b0e13');
  }
  ctx.fillStyle = g;
  ctx.fill();

  /* 地面同样吃光：灯下的光斑 + 近处整体被照亮，让地板不再是死黑一块 */
  var tun = 1 - clamp(envAt(game.dist + 2), 0, 1);
  if (tun > 0.02){
    var LS = LAMP_GAP, bK = Math.floor(game.dist / LS), kk, lz, fp, fr;
    var lit2 = !!game.lampOn;
    ctx.globalCompositeOperation = 'lighter';
    for (kk = 0; kk < 12; kk++){
      lz = (bK + kk) * LS + 3 - game.dist;
      if (lz < 1.3 || lz > (lit2 ? 110 : 42)) continue;
      fp = P(-0.55, 0.02, lz);
      fr = 2.30 * FOCAL / lz;
      ctx.globalAlpha = (game.lampOn ? 0.27 : 0.19) * (1 - tfog(lz) * 0.78) *
                        clamp((lz - 1.3) / 3.2, 0, 1) * tun;
      ctx.drawImage(glowSprite, fp[0] - fr * 1.55, fp[1] - fr * 0.52,
                    fr * 3.1, fr * 1.04);
    }
    // 近处地面整体提亮（灯在头顶，越靠车头越亮）
    var fg = ctx.createLinearGradient(0, cyS, 0, gH);
    fg.addColorStop(0, 'rgba(122,136,156,0)');
    fg.addColorStop(1, 'rgba(126,140,160,' + (0.26 * tun).toFixed(3) + ')');
    ctx.fillStyle = fg;
    ctx.fillRect(0, cyS, gW, gH - cyS);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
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
    ctx.fillStyle = 'rgba(150,170,190,' + (0.14 * (1 - tfog(z1) * 0.7)) + ')';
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
  if (isMag()) return;              // 磁浮没有枕木
  var TS = 0.72, baseK = Math.floor(game.dist / TS), k, z, zs = [];
  for (k = 0; k < 90; k++){
    z = (baseK + k) * TS - game.dist;
    if (z > 1.12 && z < (game.lampOn ? 94 : 52)) zs.push(z);
  }
  zs.sort(function(a, b){ return b - a; });
  var i, a1, a2, b1, b2, f;
  for (i = 0; i < zs.length; i++){
    z = zs[i];
    f = tfog(z);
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

/* 钢轨：带轨头厚度、轨腰立面、轨底基座，两侧对称 */

/* 磁浮导轨：两条下凹的黑色槽（没有钢轨、没有枕木） */
function drawMagGrooves(){
  var ZS = [1.05, 1.18, 1.35, 1.6, 1.95, 2.4, 3.0, 3.8, 4.9, 6.2, 8.0, 10.5, 14, 19, 26, 36, 50, 70, 92, 130, 190, 260, 350, 460];
  var HW = 0.135;          // 槽半宽（槽宽 27cm）
  var GY = -0.030;         // 槽底低于桥面
  var RIM = 0.020;         // 槽口倒角高度
  var side, k, cxs, grad, ptsA, ptsB;

  function band(pL, pR, cNear, cFar){
    var i, a, b;
    ctx.beginPath();
    a = pL[0]; ctx.moveTo(a[0], a[1]);
    for (i = 1; i < pL.length; i++){ b = pL[i]; ctx.lineTo(b[0], b[1]); }
    for (i = pR.length - 1; i >= 0; i--){ b = pR[i]; ctx.lineTo(b[0], b[1]); }
    ctx.closePath();
    var an = pL[0], af = pL[pL.length - 1];
    grad = ctx.createLinearGradient(an[0], an[1], af[0], af[1]);
    grad.addColorStop(0, cNear);
    grad.addColorStop(1, cFar);
    ctx.fillStyle = grad; ctx.fill();
  }

  for (side = -1; side <= 1; side += 2){
    cxs = 0.7175 * side;
    var xo = cxs + HW * side;     // 外侧槽壁
    var xi = cxs - HW * side;     // 内侧槽壁

    /* 槽内底面：纯黑，近处略能看出一点反光 */
    ptsA = []; ptsB = [];
    for (k = 0; k < ZS.length; k++){
      ptsA.push(P(cxs - HW, GY, ZS[k]));
      ptsB.push(P(cxs + HW, GY, ZS[k]));
    }
    band(ptsA, ptsB, 'rgb(14,16,20)', 'rgb(4,5,7)');

    /* 外侧槽壁：朝向车体，稍亮，做出深度 */
    ptsA = []; ptsB = [];
    for (k = 0; k < ZS.length; k++){
      ptsA.push(P(xi, 0.0, ZS[k]));
      ptsB.push(P(xi, GY, ZS[k]));
    }
    band(ptsA, ptsB, 'rgb(58,64,72)', 'rgb(16,19,24)');

    /* 内侧槽壁：更暗 */
    ptsA = []; ptsB = [];
    for (k = 0; k < ZS.length; k++){
      ptsA.push(P(xo, 0.0, ZS[k]));
      ptsB.push(P(xo, GY, ZS[k]));
    }
    band(ptsA, ptsB, 'rgb(34,38,44)', 'rgb(9,11,14)');

    /* 槽口两条细亮的边，强调“凹进去” */
    ptsA = []; ptsB = [];
    for (k = 0; k < ZS.length; k++){
      ptsA.push(P(cxs - HW, RIM, ZS[k]));
      ptsB.push(P(cxs - HW, 0.0, ZS[k]));
    }
    band(ptsA, ptsB, 'rgba(236,242,250,0.85)', 'rgba(150,162,176,0.10)');
    ptsA = []; ptsB = [];
    for (k = 0; k < ZS.length; k++){
      ptsA.push(P(cxs + HW, RIM, ZS[k]));
      ptsB.push(P(cxs + HW, 0.0, ZS[k]));
    }
    band(ptsA, ptsB, 'rgba(210,220,232,0.7)', 'rgba(130,142,156,0.08)');
  }
}

function drawRails(){
  if (isMag()) return drawMagGrooves();
  /* 整条连续绘制（一段一条带），亮度用近→远的线性渐变，避免一节一节的阶梯感 */
  var ZS = [1.05, 1.18, 1.35, 1.6, 1.95, 2.4, 3.0, 3.8, 4.9, 6.2, 8.0, 10.5, 14, 19, 26, 36, 50, 70, 92, 130, 190, 260, 350, 460];
  var HW = 0.058;      // 轨头半宽（轨头宽约 11.6cm）
  var WY = 0.150;      // 轨头顶面高（15cm）
  var WY2 = 0.010;     // 轨底落地点
  var side, k, cxs, xIn, zA, zB, grad, ptsA, ptsB;

  function bandPoly(pL, pR, cNear, cMid, cFar){
    // pL / pR：同一侧左右两条折线（近→远），拼成一个长条面
    var i, a, b;
    ctx.beginPath();
    a = pL[0]; ctx.moveTo(a[0], a[1]);
    for (i = 1; i < pL.length; i++){ b = pL[i]; ctx.lineTo(b[0], b[1]); }
    for (i = pR.length - 1; i >= 0; i--){ b = pR[i]; ctx.lineTo(b[0], b[1]); }
    ctx.closePath();
    var an = pL[0], af = pL[pL.length - 1];
    grad = ctx.createLinearGradient(an[0], an[1], af[0], af[1]);
    grad.addColorStop(0, cNear);
    grad.addColorStop(0.30, cMid);
    grad.addColorStop(1, cFar);
    ctx.fillStyle = grad;
    ctx.fill();
  }

  for (side = -1; side <= 1; side += 2){
    cxs = 0.7175 * side;
    xIn = cxs - HW * side;                 // 朝线路中心的那一侧

    /* 1）轨底基座：略宽的暗色带，压在道床上 */
    ptsA = []; ptsB = [];
    for (k = 0; k < ZS.length; k++){
      ptsA.push(P(cxs - 0.086, 0.006, ZS[k]));
      ptsB.push(P(cxs + 0.086, 0.006, ZS[k]));
    }
    bandPoly(ptsA, ptsB, 'rgb(52,56,64)', 'rgb(24,27,33)', 'rgb(9,11,16)');

    /* 2）轨腰立面：竖向高度 14cm，越近越厚实 */
    ptsA = []; ptsB = [];
    for (k = 0; k < ZS.length; k++){
      ptsA.push(P(xIn, WY, ZS[k]));
      ptsB.push(P(xIn, WY2, ZS[k]));
    }
    bandPoly(ptsA, ptsB, 'rgb(158,168,183)', 'rgb(96,105,120)', 'rgb(20,24,30)');

    /* 3）轨头顶面：受光的亮面，近处银亮 */
    ptsA = []; ptsB = [];
    for (k = 0; k < ZS.length; k++){
      ptsA.push(P(cxs - HW, WY, ZS[k]));
      ptsB.push(P(cxs + HW, WY, ZS[k]));
    }
    bandPoly(ptsA, ptsB, 'rgb(236,242,250)', 'rgb(186,196,212)', 'rgb(46,52,62)');

    /* 4）轨头内侧高光棱 */
    var hw = 0.015;
    ptsA = []; ptsB = [];
    for (k = 0; k < ZS.length; k++){
      ptsA.push(P(xIn, WY - 0.0015, ZS[k]));
      ptsB.push(P(xIn - hw * side, WY - 0.0015, ZS[k]));
    }
    bandPoly(ptsA, ptsB, 'rgba(248,252,255,0.98)', 'rgba(196,206,220,0.55)', 'rgba(120,132,148,0.10)');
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
  var LS = LAMP_GAP, baseK = Math.floor(game.dist / LS), k, z, zs = [];
  for (k = 0; k < 20; k++){
    z = (baseK + k) * LS + 3 - game.dist;
    if (z > 1.8 && z < 78) zs.push(z);
  }
  zs.sort(function(a, b){ return b - a; });
  ctx.globalCompositeOperation = 'lighter';
  var i, p, r, fade, nearFade;
  for (i = 0; i < zs.length; i++){
    z = zs[i];
    fade = 1 - tfog(z) * 0.85;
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

function drawStation(){
  var z = game.nextStop - game.dist + STOP_BACK;   // 端墙 / 停牌 / 红绿灯
  var mz = z - STOP_BACK;                          // 地面停车标
  if (z < 1.0 || z > 245) return;
  var f = tfog(z);
  var nearA = clamp((z - 2.0) / 5, 0, 1);          // 贴近时淡出，避免大色块

  /* 终点直道：没有站台，只有地面停车线 + 一块停车牌 */
  if (game.finalRun){
    if (mz > 0.8 && mz < 120){
      var e1 = P(-1.45, 0.05, mz), e2 = P(1.45, 0.05, mz);
      var e3 = P(1.45, 0.05, mz + 0.55), e4 = P(-1.45, 0.05, mz + 0.55);
      ctx.beginPath();
      ctx.moveTo(e1[0], e1[1]); ctx.lineTo(e2[0], e2[1]);
      ctx.lineTo(e3[0], e3[1]); ctx.lineTo(e4[0], e4[1]);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,214,110,' + (0.85 - tfog(mz) * 0.6) + ')';
      ctx.fill();
    }
    drawEndSign(z, f);
    drawEndBarrier(mz + 6.0, f);
    return;
  }

  /* 地面上：站台末端平面补一道与屏蔽门同高的黑框玻璃栅栏，封住端头（磁浮无栅栏） */
  if (OVST && !isMag()){
    var ez = stE - game.dist;                      // 站台真正的末端平面
    if (ez > 1.2 && ez < 245){
      var ea = (1 - tfog(ez) * 0.85) * clamp((ez - 1.2) / 4, 0, 1);
      var ex1 = 2.795, ex2 = 5.598, ey1 = 0.952, ey2 = GWTOP, eb = 0.075, ec = 'rgb(12,14,18)';
      quad4p(P(ex1, ey1, ez), P(ex2, ey1, ez), P(ex2, ey2, ez), P(ex1, ey2, ez),
             'rgba(196,222,242,' + (0.22 * ea).toFixed(3) + ')', 1);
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
    ctx.fillStyle = 'rgba(255,214,110,' + (0.85 - tfog(mz) * 0.6) + ')';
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

/* 隧道顶部两根接触网电线（集电弓取电的导线） */

function drawWires(){
  var zs = [0.85, 1.25, 1.8, 2.6, 3.7, 5.2, 7.4, 10.5, 15, 21, 30, 42, 58, 78];
  var xs = [-0.155, 0.155], ww = [0.014, 0.014], i, j, a, b;
  for (j = 0; j < 2; j++){
    for (i = 0; i < zs.length - 1; i++){
      a = P(xs[j], 3.60, zs[i]);
      b = P(xs[j], 3.60, zs[i + 1]);
      if (!isFinite(a[0]) || !isFinite(b[0])) continue;
      var fw = tfog(Math.max(0.4, zs[i]));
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
    var f = tfog((z + z2) * 0.5);
    var sh = 1 - f * 0.95;
    quadZ(2.795, 0.00, 2.795, 0.950, z, z2, EDGE, sh * 0.9);   // 边缘立面
    quadZ(2.80, 0.952, 5.60, 0.952, z, z2, FLOOR, sh);          // 台面
    if (!OVST) quadZ(5.598, 0.952, 5.598, 2.93, z, z2, WALL, sh);   // 白墙（地下）
    if (!OVST) quadZ(3.25, 3.35, 5.598, 2.95, z, z2, CEIL, sh * 0.94);   // 站台顶棚（地下才有）
    quadZ(2.86, 0.958, 3.24, 0.958, z, z2, YEL, sh);             // 安全线
  }

  /* 露天站临轨道一侧也用黑框玻璃封起来（在屏蔽门内侧，保证四周不镂空） */
  if (OVST && !isMag()){
    var LW1 = 0.952, LW2 = GWTOP, LWX = 2.772, LWB = 0.075, LWC = [12, 14, 18];
    var lzA = Math.max(zA, 0.9), lzB = Math.min(zB, 70);
    if (lzB > lzA + 0.1){
      var lf = tfog((lzA + lzB) * 0.5), la = 1 - lf * 0.85;
      quad4p(P(LWX, LW1, lzA), P(LWX, LW2, lzA), P(LWX, LW2, lzB), P(LWX, LW1, lzB),
             'rgba(196,222,242,' + (0.20 * la).toFixed(3) + ')', 1);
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
  if (OVST && !isMag()){
    var GW1 = 0.952, GW2 = GWTOP, GWB = 0.075, GWC = [12, 14, 18];
    var wpA = Math.max(zA, 0.9), wpB = Math.min(zB, 70);
    var PWg = 2.6;
    var wgp0 = Math.floor((game.dist + wpA) / PWg) * PWg;
    for (var wgp = wgp0; wgp < game.dist + wpB; wgp += PWg){
      var gza = Math.max(wgp - game.dist, wpA), gzb = Math.min(wgp + PWg - game.dist, wpB);
      if (gzb <= gza + 0.03) continue;
      var gf = tfog((gza + gzb) * 0.5), ga = 1 - gf * 0.85;
      // 两扇玻璃（中间一道竖框，看起来像对开门）
      var gmid = (gza + gzb) / 2;
      quad4p(P(5.597, GW1, gza), P(5.597, GW2, gza), P(5.597, GW2, gmid), P(5.597, GW1, gmid),
             'rgba(196,222,242,' + (0.22 * ga).toFixed(3) + ')', 1);
      quad4p(P(5.597, GW1, gmid), P(5.597, GW2, gmid), P(5.597, GW2, gzb), P(5.597, GW1, gzb),
             'rgba(196,222,242,' + (0.22 * ga).toFixed(3) + ')', 1);
      // 黑框：上、下、左、右、中
      quadZ(5.594, GW2 - GWB, 5.594, GW2, gza, gzb, GWC, 1);
      quadZ(5.594, GW1, 5.594, GW1 + GWB, gza, gzb, GWC, 1);
      quadZ(5.594, GW1, 5.594, GW2, gza, gza + 0.06, GWC, 1);
      quadZ(5.594, GW1, 5.594, GW2, gzb - 0.06, gzb, GWC, 1);
      quadZ(5.594, GW1, 5.594, GW2, gmid - 0.045, gmid + 0.045, GWC, 1);
    }
  }

  /* 磁浮露天站：没有屏蔽门，但站台上方有一整片顶盖 */
  if (OVST && isMag()){
    var cA = Math.max(zA, 0.9), cB = Math.min(zB, 78);
    if (cB > cA + 0.1){
      var cf = tfog((cA + cB) * 0.5), ca = 1 - cf * 0.92;
      quadZ(2.74, 3.06, 5.70, 3.06, cA, cB, [228, 234, 240], ca);          // 顶棚底面
      quad4p(P(2.74, 2.97, cA), P(2.74, 3.06, cA), P(2.74, 3.06, cB), P(2.74, 2.97, cB), 'rgb(196,206,216)', ca);
      quad4p(P(5.70, 2.97, cA), P(5.70, 3.06, cA), P(5.70, 3.06, cB), P(5.70, 2.97, cB), 'rgb(196,206,216)', ca);
      var CS = 12.0;
      var cz0 = Math.floor((game.dist + cA) / CS) * CS;
      for (var cz = cz0; cz <= game.dist + cB; cz += CS){
        var zc = cz - game.dist;
        if (zc < cA || zc > cB) continue;
        quad4p(P(5.56, 0.952, zc - 0.09), P(5.56, 3.06, zc - 0.09),
               P(5.56, 3.06, zc + 0.09), P(5.56, 0.952, zc + 0.09), 'rgb(214,222,230)', 1);
      }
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
        ctx.globalAlpha = 0.36 * (1 - tfog((z1 + z2x) * 0.5));
        ctx.strokeStyle = '#7e8c9c';
        ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();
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
      ctx.globalAlpha = 0.34 * (1 - tfog(zz)) * clamp((gapPx - 1.1) / 1.6, 0, 1);
      ctx.strokeStyle = '#7e8c9c';
      ctx.beginPath(); ctx.moveTo(c1[0], c1[1]); ctx.lineTo(c2[0], c2[1]); ctx.stroke();
    }

    // 白墙漆的竖向分缝（世界里程固定，露天为玻璃墙不画）
    var wv0 = Math.ceil((game.dist + zA0) / 1.4) * 1.4;
    for (var wv = wv0; wv <= game.dist + seMax; wv += 1.4){
      var vz = wv - game.dist;
      if (vz < 1.2 || OVST) continue;
      var e1 = P(5.594, 0.96, vz), e2 = P(5.594, 2.92, vz);
      ctx.globalAlpha = 0.26 * (1 - tfog(vz));
      ctx.strokeStyle = '#8e9aa8';
      ctx.beginPath(); ctx.moveTo(e1[0], e1[1]); ctx.lineTo(e2[0], e2[1]); ctx.stroke();
    }

    // 墙面腰线（1.55m 高，按世界里程分段）
    var wSegD = Math.ceil((game.dist + zA0) / 2.0) * 2.0;
    for (var wd = wSegD; wd < game.dist + seMax; wd += 2.0){
      if (OVST) break;
      var zc = Math.max(wd - game.dist, zA0);
      var zd = Math.min(wd + 2.0 - game.dist, seMax);
      if (zd <= zc) continue;
      var d1 = P(5.594, 1.55, zc), d2 = P(5.594, 1.55, zd);
      ctx.globalAlpha = 0.22 * (1 - tfog((zc + zd) * 0.5));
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
    var f2 = tfog(z3);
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
  if (isMag()) return;              // 磁浮站台不设屏蔽门
  var PW = 2.6, GY1 = 0.99, PX = 2.79;
  var GY2 = OVST ? 1.70 : 2.40, RY1 = GY2, RY2 = GY2 + 0.14;
  var TOPW = OVST ? 1.84 : 3.42;
  var DT = 0.085;                    // 门框厚度（沿轨道横向，米）
  var GT = 0.034;                    // 单层玻璃厚度
  var PMV = PX + GT + 0.022;         // 活动扇所在的“后一层”：更靠站台，不会和固定扇重叠
  var zA = Math.max(stS + PLAT_IN, game.dist + 0.18) - game.dist;
  var zB = Math.min(stE, game.dist + 62) - game.dist;
  if (zB <= zA + 0.1) return;

  var wS = Math.floor((game.dist + zA) / PW) * PW;
  var off = game.doorP * PW * 0.245;     // 单扇滑开行程（约藏进固定扇后面）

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

  /* 带厚度的门框（方钢）：正面 + 朝镜头的厚度面 + 两个端断面 */
  function boxBar(x0, y1, y2, za, zb, col, alpha, faceCol){
    if (zb <= za + 0.02) return;
    plane(x0, y1, y2, za, zb, col, alpha, null);
    var yF = null;
    if (y2 <= CAMY) yF = y2;                 // 在视线下方 → 露出顶面
    else if (y1 >= CAMY) yF = y1;            // 在视线上方 → 露出底面
    if (yF !== null){
      quad4p(P(x0, yF, za), P(x0 + DT, yF, za), P(x0 + DT, yF, zb), P(x0, yF, zb),
             faceCol || 'rgba(34,40,50,1)', alpha);
    }
    // 两端的断面（厚度最直观的地方）
    quad4p(P(x0, y1, za), P(x0, y2, za), P(x0 + DT, y2, za), P(x0 + DT, y1, za),
           'rgba(19,23,30,1)', alpha);
    quad4p(P(x0, y1, zb), P(x0 + DT, y1, zb), P(x0 + DT, y2, zb), P(x0, y2, zb),
           'rgba(19,23,30,1)', alpha);
  }

  for (var w = wS; w < game.dist + zB; w += PW){
    var z1 = Math.max(w - game.dist, zA);
    var z2 = Math.min(w + PW - game.dist, zB);
    if (z2 <= z1 + 0.05) continue;
    var zc = (z1 + z2) / 2;
    var f = tfog(zc);
    var near = clamp((z1 - 0.9) / 1.4, 0, 1);         // 掠过头顶时淡出
    var al = near * (1 - f * 0.85);

    // 靠近停车标的两跨不设屏蔽门：整段换成白色瓷砖墙
    if (w >= stE - 2 * PW - 0.02 && OVST){
      plane(PX, GY1 - 0.03, GY2, z1, z2, 'rgba(196,222,242,0.20)', al, null);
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

    // 顶梁（黑色钢框，带厚度）：地面上不要这根横杆，高度就停在门顶
    if (!OVST) boxBar(PX, RY1, RY2, z1, z2, '#0a0c10', al, 'rgba(40,47,58,1)');
    // 立柱（带厚度）
    boxBar(PX, GY1 - 0.03, OVST ? GY2 : RY2, z1, z1 + 0.09, '#0a0c10', al, 'rgba(40,47,58,1)');

    // 门头上方的白色瓷砖封板：一直封到站台顶棚，填满缝隙
    if (!OVST){
      var tc = mix([230, 232, 234], WALL_F, f);
      plane(PX, RY2, 3.42, z1, z2, tc, al * 1.0, 'rgba(150,168,186,0.20)');
    }
    // 顶梁上方的小黄灯（长方形）：开门点亮、关门熄灭
    var midL = (z1 + z2) / 2;
    var lit = (!OVST) && (game.door === 'opening' || game.door === 'open');
    var ia = near;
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
    var GLASS = 'rgba(196,220,240,0.085)', CB = '#080a0e', BARP = 0.088;

    function glassEdge(x0, za, zb, h1, h2, a2){
      // 玻璃板本身的厚度（左右两个断面 + 顶端断面）
      quad4p(P(x0, h1, za), P(x0 + GT, h1, za), P(x0 + GT, h2, za), P(x0, h2, za),
             'rgba(206,226,244,0.18)', a2 * 0.9);
      quad4p(P(x0, h1, zb), P(x0, h2, zb), P(x0 + GT, h2, zb), P(x0 + GT, h1, zb),
             'rgba(206,226,244,0.18)', a2 * 0.9);
      quad4p(P(x0, h2, za), P(x0 + GT, h2, za), P(x0 + GT, h2, zb), P(x0, h2, zb),
             'rgba(222,238,252,0.14)', a2 * 0.9);
    }

    function leaf(x0, za, zb, a2, moving){
      if (zb <= za + 0.03) return;
      if (moving){
        // 活动扇：偏灰的半透明门，位于固定扇后面一层
        plane(x0, GY1, GY2, za, zb, 'rgba(164,172,182,0.55)', a2 * 0.95, null);
        plane(x0, GY1, GY2, za, zb, 'rgba(226,232,238,0.10)', a2, null);
        glassEdge(x0, za, zb, GY1 + BARP, GY2 - BARP, a2);
      } else {
        plane(x0, GY1, GY2, za, zb, GLASS, a2 * 0.35, null);
        glassEdge(x0, za, zb, GY1 + BARP, GY2 - BARP, a2 * 0.8);
      }
      var fCol = moving ? 'rgba(36,42,52,1)' : 'rgba(16,20,27,1)';       // 固定扇的框更深
      var sCol = moving ? 'rgba(30,35,44,1)' : 'rgba(12,15,21,1)';
      boxBar(x0, GY2 - BARP, GY2, za, zb, CB, a2, fCol);    // 上框
      boxBar(x0, GY1, GY1 + BARP, za, zb, CB, a2, fCol);    // 下框
      boxBar(x0, GY1, GY2, za, za + 0.052, CB, a2, sCol);   // 左框
      boxBar(x0, GY1, GY2, zb - 0.052, zb, CB, a2, sCol);   // 右框
    }

    /* 先画后排：活动扇（更靠站台），随车门同步滑入固定扇后面 */
    leaf(PMV, z1 + FW - off, z1 + FW + DW / 2 - off, al, true);
    leaf(PMV, z1 + FW + DW / 2 + off, z1 + FW + DW + off, al, true);
    /* 再画前排：固定扇盖在上一层 */
    leaf(PX, z1, z1 + FW, al, false);
    leaf(PX, z2 - FW, z2, al, false);

    // 门洞两侧竖框（带厚度）
    boxBar(PX, GY1, GY2, z1 + FW - 0.045, z1 + FW + 0.045, CB, al, 'rgba(40,47,58,1)');
    boxBar(PX, GY1, GY2, z2 - FW - 0.045, z2 - FW + 0.045, CB, al, 'rgba(40,47,58,1)');

    // 合拢时两扇之间的中缝
    if (off < 0.08){
      var mid0 = z1 + FW + DW / 2;
      plane(PMV, GY1, GY2, mid0 - 0.03, mid0 + 0.03, '#0d1014', al * 0.85, null);
    }
    // 下沿黑色挡板（带厚度）
    boxBar(PX, 0.94, GY1, z1, z2, '#0a0c10', al, 'rgba(30,35,44,1)');
  }
}

/* 洞口：把坡顶那一块画成“亮着的天”，读起来就是隧道往上升、出口在上方 */
function drawPortal(){
  var r = rampAt(game.dist + 2);
  if (!r || r.k < 0.12) return;
  var z = r.top - game.dist;
  if (z < 2.0 || z > 300) return;
  var f = tfog(z), s = 1 - f * 0.22;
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
  var f = tfog(z);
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
    // 快到洞口时隧道里会被外面的日光提亮
    var rk = rampAt(game.dist + 2);
    var dk = rk ? 1 - 0.62 * clamp((rk.k - 0.42) / 0.58, 0, 1) : 1;
    var wg = ctx.createLinearGradient(0, cyS - gH * 0.36, 0, gH);
    wg.addColorStop(0, 'rgba(120,150,180,0.10)');
    wg.addColorStop(0.45, 'rgba(0,0,0,' + (0.08 * dk).toFixed(3) + ')');
    wg.addColorStop(1, 'rgba(0,0,0,' + (0.24 * dk).toFixed(3) + ')');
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
  /* 远处右侧楼房压到弯曲轨道之上，避免轨道尾段盖住楼体 */
  if (over >= 0.9 && typeof drawCityBuildings === 'function'){
    drawCityBuildings(game.rain, 200);
    drawHaze(game.rain);
  }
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
    dg.addColorStop(0, 'rgba(0,0,0,' + (0.34 * (1 - over * 2.2 < 0 ? 0 : 1 - over * 2.2)).toFixed(2) + ')');
    dg.addColorStop(0.55, 'rgba(0,0,0,0.12)');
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


/* 终点停车牌：横跨轨道的门架 + 红底白字「停车」 */
function drawEndSign(z, f){
  if (!(z > 1.2) || z > 260) return;
  var ea = clamp((z - 1.5) / 3.5, 0, 1) * (1 - f * 0.7);
  if (ea <= 0.01) return;
  var shade = 1 - f * 0.7;
  var dark = 'rgba(' + Math.round(52 * shade) + ',' + Math.round(56 * shade) + ',' + Math.round(62 * shade) + ',' + ea.toFixed(3) + ')';

  /* 两侧立柱 */
  var posts = [-2.62, 2.44], i;
  for (i = 0; i < 2; i++){
    var p1 = P(posts[i], 0.0, z), p2 = P(posts[i] + 0.18, 0.0, z),
        p3 = P(posts[i] + 0.18, 4.45, z), p4 = P(posts[i], 4.45, z);
    if (!isFinite(p1[0]) || !isFinite(p3[0])) return;
    ctx.globalAlpha = ea;
    ctx.beginPath();
    ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]);
    ctx.lineTo(p3[0], p3[1]); ctx.lineTo(p4[0], p4[1]);
    ctx.closePath();
    ctx.fillStyle = dark;
    ctx.fill();
  }

  /* 牌面 */
  var b1 = P(-2.30, 3.05, z), b2 = P(2.30, 3.05, z),
      b3 = P(2.30, 4.55, z), b4 = P(-2.30, 4.55, z);
  if (!isFinite(b1[0]) || !isFinite(b3[0])) return;
  ctx.globalAlpha = ea;
  ctx.beginPath();
  ctx.moveTo(b1[0], b1[1]); ctx.lineTo(b2[0], b2[1]);
  ctx.lineTo(b3[0], b3[1]); ctx.lineTo(b4[0], b4[1]);
  ctx.closePath();
  ctx.fillStyle = 'rgb(' + Math.round(196 * shade) + ',' + Math.round(36 * shade) + ',' + Math.round(42 * shade) + ')';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,' + (0.92 * ea).toFixed(3) + ')';
  ctx.lineWidth = Math.max(1.1, 0.035 * FOCAL / z);
  ctx.stroke();

  var bwPx = Math.hypot(b2[0] - b1[0], b2[1] - b1[1]);
  var bhPx = Math.hypot(b4[0] - b1[0], b4[1] - b1[1]);
  var fs = Math.min(bhPx * 0.82, bwPx * 0.32);
  if (fs > 3.0){
    ctx.font = '800 ' + fs.toFixed(1) + 'px ' + FONT_STACK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,255,255,' + ea.toFixed(3) + ')';
    ctx.fillText('停车', (b1[0] + b3[0]) / 2, (b1[1] + b3[1]) / 2);
    if (fs > 14){
      ctx.font = '600 ' + (fs * 0.30).toFixed(1) + 'px ' + FONT_STACK;
      ctx.fillText('TERMINUS', (b1[0] + b3[0]) / 2, (b1[1] + b3[1]) / 2 + fs * 0.78);
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }
  ctx.globalAlpha = 1;
}

/* 终点止冲挡：红白斜纹挡墙，横在停车牌后方，远远就能看见 */
function drawEndBarrier(zb, f){
  if (!(zb > 1.5) || zb > 240) return;
  var ea = clamp((zb - 2.0) / 4, 0, 1) * (1 - f * 0.72);
  if (ea <= 0.01) return;
  var shade = 1 - f * 0.7;
  var N = 8, x0 = -2.4, wS = 4.8 / N, i;
  for (i = 0; i < N; i++){
    var xa = x0 + i * wS, xb = xa + wS;
    var q1 = P(xa, 0.03, zb), q2 = P(xb, 0.03, zb),
        q3 = P(xb, 1.05, zb), q4 = P(xa, 1.05, zb);
    ctx.beginPath();
    ctx.moveTo(q1[0], q1[1]); ctx.lineTo(q2[0], q2[1]);
    ctx.lineTo(q3[0], q3[1]); ctx.lineTo(q4[0], q4[1]);
    ctx.closePath();
    ctx.globalAlpha = ea;
    ctx.fillStyle = (i % 2) ? 'rgb(' + Math.round(232 * shade) + ',' + Math.round(236 * shade) + ',' + Math.round(240 * shade) + ')'
                           : 'rgb(' + Math.round(190 * shade) + ',' + Math.round(34 * shade) + ',' + Math.round(40 * shade) + ')';
    ctx.fill();
  }
  /* 两端立柱 */
  var posts = [-2.45, 2.35];
  for (i = 0; i < 2; i++){
    var r1 = P(posts[i], 0.0, zb), r2 = P(posts[i] + 0.10, 0.0, zb),
        r3 = P(posts[i] + 0.10, 1.32, zb), r4 = P(posts[i], 1.32, zb);
    ctx.beginPath();
    ctx.moveTo(r1[0], r1[1]); ctx.lineTo(r2[0], r2[1]);
    ctx.lineTo(r3[0], r3[1]); ctx.lineTo(r4[0], r4[1]);
    ctx.closePath();
    ctx.fillStyle = 'rgba(' + Math.round(58 * shade) + ',' + Math.round(62 * shade) + ',' + Math.round(68 * shade) + ',' + ea.toFixed(3) + ')';
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
