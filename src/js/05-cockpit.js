/* 地铁驾驶模拟器 · 模块：05-cockpit.js */
'use strict';

/* 磁浮车内白蓝配色：把地铁的深色内饰逐色替换 */
var MAG_CAB = {
  '#0a1017': '#eaf1f8',   // 顶棚 / 前后围板
  '#1a232d': '#e2ebf4',   // 侧壁近端
  '#0e161d': '#d2e0ee',
  '#070b10': '#c2d3e4',
  '#0d151d': '#f1f6fb',   // 侧窗上下框板
  '#23303c': '#dbe7f2',   // A 柱受光面
  '#141d26': '#c3d3e3',
  '#080c11': '#a8bccf',
  '#232e3a': '#35506a',   // 仪表台（保留偏深蓝，保证 HUD 可读）
  '#161f29': '#22374d',
  '#0a1016': '#132234',
  '#060a0f': '#0b1622'
};

function cabCol(c){
  if (game.train !== 'maglev') return c;
  return MAG_CAB[c] || c;
}

var CBK_FZ = 1.30;      // 前风挡框所在平面（司机前方 1.3m）

var CBK_HW = 0.90;      // 前挡风玻璃边缘半宽

var CBK_Y0 = 1.00;      // 窗台 / 仪表台面高度

var CBK_Y1 = 1.90;      // 风挡上沿（上方留一条车顶横梁）

var CBK_OX = 3.0, CBK_OY0 = -1.5, CBK_OY1 = 4.6;   // 框外侧边界（远超画面）

var CBK_XA = 1.10;      // A 柱外缘（A 柱宽 0.20m）

var CBK_XB = 1.42;      // B 柱内侧（侧窗宽 0.32m），B 柱再往外的车壁延伸

var CBK_WY0 = 1.06, CBK_WY1 = 1.82;   // 侧窗上下沿

function drawCockpit(){
  var FZ = CBK_FZ, XW = CBK_HW, XA = CBK_XA, XB = CBK_XB;
  var WY0 = CBK_WY0, WY1 = CBK_WY1;
  var Y0 = CBK_Y0, Y1 = CBK_Y1, OX = CBK_OX, OY0 = CBK_OY0, OY1 = CBK_OY1;

  // ---- 顶棚 / 底部前围板（横贯全幅）----
  polyFill([P3(-OX, OY1, FZ), P3(OX, OY1, FZ), P3(OX, Y1, FZ), P3(-OX, Y1, FZ)], cabCol('#0a1017'), 1);
  polyFill([P3(-OX, OY0, FZ), P3(OX, OY0, FZ), P3(OX, Y0, FZ), P3(-OX, Y0, FZ)], cabCol('#0a1017'), 1);

  var side, sx;
  for (side = 0; side < 2; side++){
    sx = side ? -1 : 1;
    // 侧壁（B 柱及以外），越靠外越暗
    var gS = ctx.createLinearGradient(P3(sx * XB, WY1, FZ)[0], 0, P3(sx * OX, WY1, FZ)[0], 0);
    gS.addColorStop(0, cabCol('#1a232d'));
    gS.addColorStop(0.45, cabCol('#0e161d'));
    gS.addColorStop(1, cabCol('#070b10'));
    polyFill([P3(sx * XB, OY1, FZ), P3(sx * OX, OY1, FZ), P3(sx * OX, OY0, FZ), P3(sx * XB, OY0, FZ)], gS, 1);

    // A 柱与侧窗之间、侧窗上下的框板
    polyFill([P3(sx * XW, Y1, FZ), P3(sx * XB, Y1, FZ), P3(sx * XB, Y0, FZ), P3(sx * XW, Y0, FZ)], cabCol('#0d151d'), 1);

    // 侧窗玻璃（固定视角下看不到车外，做深色玻璃 + 反光）
    var gWg = ctx.createLinearGradient(P3(sx * XA, WY1, FZ)[0], P3(sx * XA, WY0, FZ)[1],
                                       P3(sx * XB, WY0, FZ)[0], P3(sx * XB, WY1, FZ)[1]);
    gWg.addColorStop(0, 'rgba(96,132,166,0.30)');
    gWg.addColorStop(0.42, 'rgba(40,58,78,0.26)');
    gWg.addColorStop(1, 'rgba(150,186,220,0.16)');
    polyFill([P3(sx * XA, WY1, FZ), P3(sx * XB, WY1, FZ), P3(sx * XB, WY0, FZ), P3(sx * XA, WY0, FZ)],
             gWg, 1, 'rgba(150,192,228,0.16)', 1);
    var wq = [P3(sx * XA, WY1, FZ), P3(sx * XB, WY1, FZ), P3(sx * XB, WY0, FZ), P3(sx * XA, WY0, FZ)];
    var gWr = ctx.createLinearGradient(wq[0][0], wq[0][1], wq[2][0], wq[2][1]);
    gWr.addColorStop(0, 'rgba(214,236,255,0.16)');
    gWr.addColorStop(0.45, 'rgba(214,236,255,0.02)');
    gWr.addColorStop(0.62, 'rgba(226,242,255,0.20)');
    gWr.addColorStop(0.74, 'rgba(214,236,255,0.03)');
    gWr.addColorStop(1, 'rgba(214,236,255,0)');
    polyFill(wq, gWr, 1);

    // ---- A 柱：从上到下略微外张的柱身（带受光面）----
    var ab = (sx > 0) ? [P3(XW, Y1, FZ), P3(XA, Y1, FZ), P3(XA + 0.05, Y0, FZ), P3(XW + 0.05, Y0, FZ)]
                      : [P3(-XW, Y1, FZ), P3(-XA, Y1, FZ), P3(-XA - 0.05, Y0, FZ), P3(-XW - 0.05, Y0, FZ)];
    var gA = ctx.createLinearGradient(ab[0][0], 0, ab[1][0], 0);
    gA.addColorStop(0, cabCol('#23303c'));
    gA.addColorStop(0.35, cabCol('#141d26'));
    gA.addColorStop(1, cabCol('#080c11'));
    polyFill(ab, gA, 1, 'rgba(170,205,235,0.22)', 1.2);

    // A 柱内侧收边（风挡那一边的亮棱）
    var e1 = P3(sx * XW, Y1, FZ), e2 = P3(sx * XW, Y0, FZ);
    ctx.beginPath();
    ctx.moveTo(e1[0], e1[1]); ctx.lineTo(e2[0], e2[1]);
    ctx.strokeStyle = 'rgba(178,212,244,0.34)';
    ctx.lineWidth = 2; ctx.stroke();
  }

  // ---- 仪表台（水平台面 + 立面）----
  var sillPt = P3(0, Y0, FZ);
  var gD = ctx.createLinearGradient(0, sillPt[1], 0, gH);
  gD.addColorStop(0, cabCol('#232e3a'));
  gD.addColorStop(0.45, cabCol('#161f29'));
  gD.addColorStop(1, cabCol('#0a1016'));
  polyFill([P3(-OX, Y0, 0.24), P3(OX, Y0, 0.24), P3(OX, Y0, FZ), P3(-OX, Y0, FZ)], gD, 1);
  polyFill([P3(-OX, Y0 - 0.02, 0.24), P3(OX, Y0 - 0.02, 0.24),
            P3(OX, Y0 - 0.85, 0.24), P3(-OX, Y0 - 0.85, 0.24)], cabCol('#060a0f'), 1);

  // ---- 前挡风玻璃的斜向反光 ----
  var q = [P3(-XW, Y1, FZ), P3(XW, Y1, FZ), P3(XW, Y0, FZ), P3(-XW, Y0, FZ)];
  var gG = ctx.createLinearGradient(q[0][0], q[0][1], q[2][0], q[2][1]);
  gG.addColorStop(0, 'rgba(200,225,248,0.10)');
  gG.addColorStop(0.30, 'rgba(200,225,248,0.02)');
  gG.addColorStop(0.42, 'rgba(226,240,255,0.14)');
  gG.addColorStop(0.52, 'rgba(200,225,248,0.03)');
  gG.addColorStop(1, 'rgba(200,225,248,0.0)');
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(q[0][0], q[0][1]);
  ctx.lineTo(q[1][0], q[1][1]);
  ctx.lineTo(q[2][0], q[2][1]);
  ctx.lineTo(q[3][0], q[3][1]);
  ctx.closePath();
  ctx.fillStyle = gG;
  ctx.fill();
  ctx.restore();

  // ---- 台面接缝 ----
  var d1 = P3(-XW, Y0, 0.88), d2 = P3(XW, Y0, 0.88);
  ctx.beginPath();
  ctx.moveTo(d1[0], d1[1]); ctx.lineTo(d2[0], d2[1]);
  ctx.strokeStyle = 'rgba(150,192,228,0.16)';
  ctx.lineWidth = 1.2; ctx.stroke();
}

/* 车厢框体的三维投影（坐姿视高，与隧道同一套透视，不带线路 S 弯） */

var CAMY_CAB = 1.34;

function P3(lx, y, z){
  if (z < 0.16) z = 0.16;
  return [cxS + lx * FOCAL / z, cyS - (y - CAMY_CAB) * FOCAL / z];
}

/* ---------- 风挡雨滴 + 雨刮 ---------- */

function glassQuad(){
  var a = P3(-CBK_HW, CBK_Y1, CBK_FZ), b = P3(CBK_HW, CBK_Y1, CBK_FZ);
  var c = P3(CBK_HW, CBK_Y0, CBK_FZ), d = P3(-CBK_HW, CBK_Y0, CBK_FZ);
  return [a, b, c, d];
}

function updateRain(dt){
  var raining = RAIN.on && game.over > 0.30;
  if (raining){
    if (RAIN.drops.length < 120 && Math.random() < dt * 26){
      RAIN.drops.push({ u: Math.random(), v: Math.random() * 0.90, a: 0.5 + Math.random() * 0.22,
                        s: 0.4 + Math.random() * 0.9, r: 1.6 + Math.random() * 2.6 });
    }
  }
  for (var i = RAIN.drops.length - 1; i >= 0; i--){
    var d = RAIN.drops[i];
    d.v += dt * 0.030 * d.s;
    if (d.v > 1.02){ d.v = -0.05; d.u = Math.random(); }
  }
  /* 玻璃清晰度：开雨刮慢慢变清，关掉后又慢慢蒙上水 */
  if (game.wiper){
    RAIN.clear = Math.min(1, RAIN.clear + dt / 2.6);
  } else if (raining){
    RAIN.clear = Math.max(0, RAIN.clear - dt / 3.8);
  } else {
    RAIN.clear = Math.max(0, RAIN.clear - dt / 3.0);
  }
  if (RAIN.clear > 0.995) RAIN.drops.length = 0;

  /* 摆臂角度：开雨刮时往复摆动，关掉时平滑回位 */
  if (game.wiper){
    RAIN.wipe += dt;
    var ph = 0.5 - 0.5 * Math.cos(RAIN.wipe * 3.45);
    RAIN.phase += (ph - RAIN.phase) * Math.min(1, dt * 9);
  } else {
    RAIN.phase += (0 - RAIN.phase) * Math.min(1, dt * 3.4);
  }
}

/* 两支雨刮的摆角：左支斜放、右支横放，同步上摆 */
function wiperAngles(){
  var ph = RAIN.phase;
  return { left: -90 * ph, right: 180 + 90 * ph };   // 停放时两支都横在最下面并重叠，开启后各自上摆 90°
}

function drawWiperArm(x0, x1, y0, y1, wid, hgt, pivotU, angDeg, len){
  var px = x0 + wid * pivotU, py = y1 - hgt * 0.012;
  var rad = angDeg * Math.PI / 180;
  var ca = Math.cos(rad), sa = Math.sin(rad);
  var tx = px + ca * len, ty = py + sa * len;

  ctx.lineCap = 'round';
  // 摆臂：从转轴到刮片起点
  ctx.strokeStyle = 'rgba(14,18,24,0.92)';
  ctx.lineWidth = Math.max(2.2, hgt * 0.016);
  ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + ca * len * 0.44, py + sa * len * 0.44); ctx.stroke();
  ctx.strokeStyle = 'rgba(104,120,138,0.55)';
  ctx.lineWidth = Math.max(1.1, hgt * 0.008);
  ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + ca * len * 0.44, py + sa * len * 0.44); ctx.stroke();

  // 刮片（贴在玻璃上的一条）：外侧 40%→100%
  var bx = px + ca * len * 0.40, by = py + sa * len * 0.40;
  ctx.strokeStyle = 'rgba(12,16,22,0.95)';
  ctx.lineWidth = Math.max(4, hgt * 0.024);
  ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(tx, ty); ctx.stroke();
  ctx.strokeStyle = 'rgba(138,156,176,0.55)';
  ctx.lineWidth = Math.max(1.6, hgt * 0.009);
  ctx.beginPath(); ctx.moveTo(bx + ca * 1.2, by + sa * 1.2); ctx.lineTo(tx - ca * 1.6, ty - sa * 1.6); ctx.stroke();

  // 转轴
  ctx.fillStyle = 'rgba(18,22,28,0.92)';
  ctx.beginPath(); ctx.arc(px, py, Math.max(2.4, hgt * 0.014), 0, 6.2832); ctx.fill();
}

function drawWindshieldRain(){
  var q = glassQuad();
  var x0 = q[0][0], x1 = q[1][0], y0 = q[0][1], y1 = q[2][1];
  var wid = x1 - x0, hgt = y1 - y0;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(q[0][0], q[0][1]); ctx.lineTo(q[1][0], q[1][1]);
  ctx.lineTo(q[2][0], q[2][1]); ctx.lineTo(q[3][0], q[3][1]);
  ctx.closePath(); ctx.clip();

  /* 水滴：透明度受“玻璃清晰度”控制，刮干净后彻底消失，重新淋雨再慢慢显现 */
  var vis = 1 - RAIN.clear;
  if (vis > 0.01){
    for (var i = 0; i < RAIN.drops.length; i++){
      var d = RAIN.drops[i];
      var x = x0 + wid * d.u, y = y0 + hgt * d.v;
      var al = d.a * vis;
      if (al < 0.02) continue;
      ctx.globalAlpha = Math.min(0.55, al * 0.9);
      ctx.fillStyle = 'rgba(96,116,138,0.9)';
      ctx.beginPath(); ctx.ellipse(x, y + d.r * 0.10, d.r * 0.86, d.r * 1.06, 0, 0, 6.2832); ctx.fill();
      ctx.globalAlpha = Math.min(0.90, al * 1.35);
      ctx.fillStyle = 'rgba(226,242,252,0.95)';
      ctx.beginPath(); ctx.ellipse(x, y, d.r * 0.72, d.r, 0, 0, 6.2832); ctx.fill();
      ctx.globalAlpha = Math.min(0.98, al * 1.8);
      ctx.fillStyle = 'rgba(255,255,255,1)';
      ctx.beginPath(); ctx.ellipse(x - d.r * 0.24, y - d.r * 0.34, d.r * 0.19, d.r * 0.25, 0, 0, 6.2832); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  /* 左右两支雨刮：左边斜放、右边横放，开启时一起上摆 */
  var angs = wiperAngles();
  var len = Math.min(wid * 0.47, hgt * 1.05);
  drawWiperArm(x0, x1, y0, y1, wid, hgt, 0.11, angs.left, len);
  drawWiperArm(x0, x1, y0, y1, wid, hgt, 0.89, angs.right, len);
  ctx.restore();
}

/* 底部一排竖着的开关按钮：最右边（推杆左侧）是雨刮，再往左是急刹车 */
function cabBtnsGeom(){
  var G = leverGeom();
  var w = Math.min(gH * 0.135, gW * 0.105), h = gH * 0.178;
  var y = gH * 0.790;
  var right = G.x - G.w * 0.72 - gH * 0.026;
  return {
    wiper:   { x: right - w, y: y, w: w, h: h },
    ebrake:  { x: right - w * 2 - gH * 0.018, y: y, w: w, h: h },
    lamp:    { x: right - w * 3 - gH * 0.036, y: y, w: w, h: h },
    door:    { x: right - w * 4 - gH * 0.054, y: y, w: w, h: h }
  };
}

function wiperGeom(){ return cabBtnsGeom().wiper; }
function ebrakeGeom(){ return cabBtnsGeom().ebrake; }
function doorGeom(){ return cabBtnsGeom().door; }
function lampGeom(){ return cabBtnsGeom().lamp; }

/* 竖排文字（每个字单独一行，自动缩到按钮宽度内） */
function vLabel(str, r, topFrac, botFrac, col){
  var chars = str.split('');
  var n = chars.length;
  var size = Math.min(r.w * 0.56, (r.h * (botFrac - topFrac)) / n);
  var step = size * 1.04;
  var y0 = r.y + r.h * topFrac + size * 0.45;
  for (var i = 0; i < n; i++){
    txt(chars[i], r.x + r.w / 2, y0 + i * step, size, col, 'center', 700);
  }
}

function drawCabBtn(r, on, onCol, label, sub, subCol){
  rr(r.x, r.y, r.w, r.h, r.w * 0.26);
  ctx.fillStyle = on ? 'rgba(30,44,38,0.94)' : 'rgba(14,19,26,0.90)';
  ctx.fill();
  ctx.strokeStyle = on ? onCol : 'rgba(130,165,195,0.30)';
  ctx.lineWidth = on ? 2 : 1.2;
  ctx.stroke();
  /* 顶部指示灯 */
  ctx.beginPath();
  ctx.arc(r.x + r.w / 2, r.y + r.h * 0.115, r.w * 0.13, 0, Math.PI * 2);
  ctx.fillStyle = on ? onCol : 'rgba(120,150,175,0.32)';
  ctx.fill();
  vLabel(label, r, 0.26, 0.74, on ? '#f4fffb' : '#cfe0ee');
  if (sub) txt(sub, r.x + r.w / 2, r.y + r.h * 0.885, Math.min(r.w * 0.30, r.h * 0.16), subCol, 'center', 600);
}

function drawWiperBtn(){
  var B = cabBtnsGeom();
  drawCabBtn(B.wiper, game.wiper, 'rgba(70,235,180,0.95)', '雨刮',
             game.wiper ? '开' : '关',
             game.wiper ? 'rgba(150,255,224,0.95)' : 'rgba(170,198,220,0.75)');

  /* 急刹：进行中红色闪烁，冷却中显示倒计时 */
  var on = game.ebOn, cd = game.eb > 0;
  var col = on ? 'rgba(255,96,86,0.95)' : 'rgba(255,178,84,0.75)';
  /* 照明灯：开 = 隧道内变亮、视距变远 */
  drawCabBtn(B.lamp, game.lampOn, 'rgba(120,205,255,0.95)', '灯',
             game.lampOn ? '开' : '关',
             game.lampOn ? 'rgba(180,232,255,0.95)' : 'rgba(170,198,220,0.75)');

  drawCabBtn(B.ebrake, on || cd, col, '急刹',
             on ? '刹车' : (cd ? Math.ceil(game.eb) + 's' : '就绪'),
             on ? 'rgba(255,185,180,0.95)' : (cd ? 'rgba(255,205,120,0.95)' : 'rgba(170,198,220,0.7)'));
}

function polyFill(pts, fill, alpha, stroke, lw){
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (alpha !== undefined) ctx.globalAlpha = alpha;
  if (fill){ ctx.fillStyle = fill; ctx.fill(); }
  if (stroke){ ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
  if (alpha !== undefined) ctx.globalAlpha = 1;
}

function drawLever(){
  var G = leverGeom();
  var cx = G.x + G.w / 2;
  var zeroY = leverY(0, G);
  var knobY = leverY(game.notch, G);

  // 底座
  ctx.save();
  rr(G.x - G.w * 0.72, G.y - G.h * 0.055, G.w * 2.4, G.h * 1.10, gH * 0.014);
  ctx.fillStyle = 'rgba(8,12,17,0.82)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(110,150,185,0.20)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 滑槽
  rr(cx - G.w * 0.19, G.y, G.w * 0.38, G.h, G.w * 0.19);
  ctx.fillStyle = '#11171e';
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,120,150,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // 刻度
  for (var i = -30; i <= 100; i += 10){
    var ty = leverY(i, G);
    ctx.beginPath();
    ctx.moveTo(cx - G.w * 0.36, ty);
    ctx.lineTo(cx - G.w * 0.24, ty);
    ctx.strokeStyle = i === 0 ? 'rgba(190,215,235,0.55)' : 'rgba(120,150,175,0.22)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // 牵引 / 制动色条
  var bar = ctx.createLinearGradient(0, G.y, 0, G.y + G.h);
  if (game.notch > 0){
    bar.addColorStop(0, 'rgba(80,240,180,0.85)');
    bar.addColorStop(1, 'rgba(80,240,180,0.15)');
    ctx.strokeStyle = bar;
  } else {
    bar.addColorStop(0, 'rgba(255,90,90,0.15)');
    bar.addColorStop(1, 'rgba(255,90,90,0.85)');
    ctx.strokeStyle = bar;
  }
  ctx.beginPath();
  ctx.moveTo(cx, zeroY);
  ctx.lineTo(cx, knobY);
  ctx.lineWidth = G.w * 0.16;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.lineCap = 'butt';

  // 零位线
  ctx.beginPath();
  ctx.moveTo(cx - G.w * 0.55, zeroY);
  ctx.lineTo(cx + G.w * 0.55, zeroY);
  ctx.strokeStyle = 'rgba(200,220,240,0.30)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // 手柄头
  rr(G.x, knobY - G.knobH / 2, G.w, G.knobH, G.w * 0.22);
  var kg = ctx.createLinearGradient(G.x, knobY - G.knobH / 2, G.x + G.w, knobY + G.knobH / 2);
  kg.addColorStop(0, '#39434f');
  kg.addColorStop(0.45, '#20272f');
  kg.addColorStop(1, '#0d1218');
  ctx.fillStyle = kg;
  ctx.fill();
  ctx.strokeStyle = game.notch > 0 ? 'rgba(90,240,180,0.55)'
                 : (game.notch < 0 ? 'rgba(255,110,110,0.6)' : 'rgba(160,185,210,0.45)');
  ctx.lineWidth = 2;
  ctx.stroke();

  // 握纹
  ctx.strokeStyle = 'rgba(190,215,235,0.22)';
  ctx.lineWidth = 1;
  for (var j = 1; j <= 3; j++){
    var yy = knobY - G.knobH / 2 + (G.knobH * j / 4);
    ctx.beginPath();
    ctx.moveTo(G.x + G.w * 0.22, yy);
    ctx.lineTo(G.x + G.w * 0.78, yy);
    ctx.stroke();
  }

  // 数值
  var n = game.notch;
  var col = n > 0 ? '#4ff0b6' : (n < 0 ? '#ff6b6b' : 'rgba(190,210,228,0.85)');
  txt(n > 0 ? '+' + n : String(Math.abs(n)), cx - G.w * 0.42, knobY, gH * 0.036, col, 'right', 700);
  ctx.restore();

  // 刻度文字
  txt('100', cx - G.w * 0.72, G.y + G.knobH / 2 - 2, gH * 0.020, 'rgba(180,205,225,0.5)', 'right', 500);
  txt('0',   cx - G.w * 0.72, zeroY, gH * 0.020, 'rgba(200,225,240,0.7)', 'right', 500);
  txt('30', cx - G.w * 0.72, G.y + G.h - G.knobH / 2 + 2, gH * 0.020, 'rgba(180,205,225,0.5)', 'right', 500);
  txt('制 动', cx, G.y + G.h + gH * 0.032, gH * 0.022, 'rgba(255,120,120,0.6)', 'center', 500);
  txt('牵 引', cx, G.y - gH * 0.032, gH * 0.022, 'rgba(90,240,180,0.65)', 'center', 500);
}

function drawGauge(){
  var cx0 = gW * 0.122, cy0 = gH * 0.905, r = gH * 0.124;
  var a0 = Math.PI * 0.76, a1 = Math.PI * 2.24;
  var KG = vmaxKmh(), LK = limitKmh();
  var kmh = clamp(game.v * 3.6, 0, KG);

  ctx.beginPath();
  ctx.arc(cx0, cy0, r + gH * 0.014, a0 - 0.06, a1 + 0.06);
  ctx.lineWidth = gH * 0.034;
  ctx.strokeStyle = 'rgba(6,9,13,0.92)';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx0, cy0, r, a0, a1);
  ctx.lineWidth = gH * 0.017;
  ctx.strokeStyle = 'rgba(66,82,100,0.45)';
  ctx.lineCap = 'round';
  ctx.stroke();

  var grd = ctx.createLinearGradient(cx0 - r, cy0, cx0 + r, cy0);
  grd.addColorStop(0, '#3fe0b0');
  grd.addColorStop(0.55, '#6ad4ff');
  grd.addColorStop(1, '#ffb347');
  ctx.beginPath();
  ctx.arc(cx0, cy0, r, a0, a0 + (a1 - a0) * kmh / KG);
  ctx.strokeStyle = grd;
  ctx.stroke();
  ctx.lineCap = 'butt';

  for (var i = 0; i <= 12; i++){
    var a = a0 + (a1 - a0) * i / 12;
    var r1 = r - gH * 0.006, r2 = r + gH * 0.012;
    ctx.beginPath();
    ctx.moveTo(cx0 + Math.cos(a) * r1, cy0 + Math.sin(a) * r1);
    ctx.lineTo(cx0 + Math.cos(a) * r2, cy0 + Math.sin(a) * r2);
    ctx.strokeStyle = (i / 12 * KG >= LK) ? 'rgba(255,140,110,0.55)' : 'rgba(150,180,205,0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // 限速标记（地铁 120 / 磁浮 420）
  var aLim = a0 + (a1 - a0) * LK / KG;
  ctx.beginPath();
  ctx.arc(cx0, cy0, r, aLim - 0.045, aLim + 0.045);
  ctx.strokeStyle = 'rgba(255,86,86,0.95)';
  ctx.lineWidth = gH * 0.010;
  ctx.stroke();

  var an = a0 + (a1 - a0) * kmh / KG;
  ctx.beginPath();
  ctx.moveTo(cx0 - Math.cos(an) * r * 0.12, cy0 - Math.sin(an) * r * 0.12);
  ctx.lineTo(cx0 + Math.cos(an) * r * 0.86, cy0 + Math.sin(an) * r * 0.86);
  ctx.strokeStyle = '#ffe6bd';
  ctx.lineWidth = gH * 0.006;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx0, cy0, gH * 0.012, 0, Math.PI * 2);
  ctx.fillStyle = '#20272f';
  ctx.fill();

  txt(String(Math.round(kmh)), cx0, cy0 - r * 0.10, gH * 0.092, '#e9f7ff', 'center', 700);
  txt('km/h', cx0, cy0 + r * 0.32, gH * 0.024, 'rgba(176,203,225,0.72)', 'center', 500);

  var n = game.notch;
  var lab = n > 0 ? '牵引 ' + n : (n < 0 ? '制动 ' + Math.abs(n) : '惰行 0');
  var lc = n > 0 ? '#4ff0b6' : (n < 0 ? '#ff7070' : 'rgba(190,208,224,0.85)');
  var py = cy0 - r * 1.30;
  ctx.font = '600 ' + (gH * 0.026) + 'px ' + FONT_STACK;
  var lw2 = ctx.measureText(lab).width + gH * 0.05;
  rr(cx0 - lw2 / 2, py - gH * 0.024, lw2, gH * 0.048, gH * 0.024);
  ctx.fillStyle = 'rgba(7,12,17,0.55)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,190,220,0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();
  txt(lab, cx0, py, gH * 0.026, lc, 'center', 600);
}

/* 车门键几何：开关门合成一个键 */

function canOpenDoor(){
  return game.door === 'closed' && game.v < 0.15 && !game.holdStop &&
         Math.abs(game.nextStop - game.dist) <= 7;
}

function canCloseDoor(){ return game.door === 'open' && game.dwell >= game.dwellNeed; }

/* 一个键：门关着就开，门开够 3.5 秒就关 */

function doDoor(){
  if (game.door === 'closed') doOpenDoor();
  else if (game.door === 'open') doCloseDoor();
  else toast('车门正在动作', '#ffce63');
}

function drawDoorButtons(){
  var G = doorGeom();
  var openable = canOpenDoor(), closeable = canCloseDoor();
  var col, lit, sub, prog = 0;

  if (game.door === 'closed'){
    col = openable ? 'rgba(74,236,168,0.95)' : 'rgba(126,156,180,0.55)';
    lit = openable; sub = '开门';
  } else if (game.door === 'opening'){
    col = 'rgba(74,236,168,0.85)'; lit = true; sub = '开中'; prog = game.doorP;
  } else if (game.door === 'open'){
    prog = 1;
    if (closeable){ col = 'rgba(255,196,84,0.95)'; lit = true; sub = '关门'; }
    else {
      col = 'rgba(126,196,228,0.7)'; lit = false;
      sub = '等 ' + Math.max(0, game.dwellNeed - game.dwell).toFixed(1) + 's';
    }
  } else {
    col = 'rgba(255,196,84,0.85)'; lit = true; sub = '关中'; prog = game.doorP;
  }

  drawCabBtn(G, lit, col, '车门', sub, lit ? col : 'rgba(178,206,226,0.8)');

  /* 门开度：在按钮里从下往上长一条半透明的条 */
  if (prog > 0){
    var fh = (G.h - 4) * prog;
    rr(G.x + 2, G.y + G.h - 2 - fh, G.w - 4, Math.max(fh, 2), G.w * 0.24);
    ctx.fillStyle = 'rgba(74,236,168,0.16)';
    ctx.fill();
  }
}

function drawHUD(now){
  // 里程 / 停靠
  var x1 = gW * 0.255, y1 = gH * 0.862, y2 = gH * 0.918;
  txt('累计里程', x1, y1, gH * 0.024, 'rgba(160,190,215,0.55)', 'left', 500);
  txt((Math.max(0, game.dist - game.odoBase) / 1000).toFixed(2) + ' km', x1 + gH * 0.115, y1, gH * 0.030, '#cfe6f8', 'left', 700);
  txt('停靠成功', x1, y2, gH * 0.024, 'rgba(160,190,215,0.55)', 'left', 500);
  txt(game.stations + ' 站', x1 + gH * 0.115, y2, gH * 0.030, '#8ff0c0', 'left', 700);

  // 顶部信息条
  var remain = game.nextStop - game.dist;
  var main, sub, name = '';
  if (game.holdStop){
    main = '本站已停稳';
    sub = '第 ' + game.stations + ' 站';
  } else if (game.stoppedAt){
    main = '本站到位';
    if (game.door === 'closed')      sub = '请开门';
    else if (game.door === 'opening') sub = '开门中';
    else if (game.door === 'open')    sub = (game.dwell < game.dwellNeed ? '关门 ' + Math.max(0, game.dwellNeed - game.dwell).toFixed(1) + 's' : '可以关门');
    else                              sub = '关门中';
  } else if (remain > 0){
    main = '下一站';
    sub = (remain >= 1000 ? (remain / 1000).toFixed(2) + ' km' : Math.round(remain) + ' m');
    name = game.nextName || '';
  } else {
    main = '已越过停车标';
    sub = Math.abs(Math.round(remain)) + ' m';
  }
  var cxp = gW * 0.5, cyp = gH * 0.148;
  var fMain = gH * 0.030, fSub = gH * 0.038;
  ctx.font = '600 ' + fMain + 'px ' + FONT_STACK;
  var wMain = ctx.measureText(main).width;
  ctx.font = '700 ' + fSub + 'px ' + FONT_STACK;
  var wSub = ctx.measureText(sub).width;
  ctx.font = '600 ' + fMain + 'px ' + FONT_STACK;
  var wName = name ? ctx.measureText(name).width : 0;
  var gapT = gH * 0.020;
  var pw = wMain + wSub + (name ? wName + gapT : 0) + gH * 0.16, ph = gH * 0.078;
  rr(cxp - pw / 2, cyp - ph / 2, pw, ph, ph / 2);
  ctx.fillStyle = 'rgba(7,12,17,0.62)';
  ctx.fill();
  ctx.strokeStyle = remain < 200 ? 'rgba(255,200,90,0.5)' : 'rgba(120,190,220,0.28)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  var tx = cxp - pw / 2 + gH * 0.070;
  txt(main, tx, cyp, fMain, 'rgba(175,205,228,0.85)', 'left', 500);
  tx += wMain + gapT;
  txt(sub, tx, cyp, fSub, remain < 200 ? '#ffcd66' : '#9fe8ff', 'left', 700);
  if (name){
    tx += wSub + gapT;
    txt(name, tx, cyp, fMain, 'rgba(198,224,244,0.95)', 'left', 600);
  }

  // 限速提示
  txt('限速 ' + limitKmh() + ' km/h', gW - gH * 0.055, gH * 0.075, gH * 0.024, 'rgba(160,190,215,0.45)', 'right', 500);

  // 超速警告
  if (game.v * 3.6 > limitKmh() && Math.floor(now / 320) % 2 === 0){
    txt('超 速', gW * 0.5, gH * 0.245, gH * 0.050, 'rgba(255,90,90,0.92)', 'center', 800);
  }

  // 开关门按钮
  drawDoorButtons();

  // 提示
  txt('上推手柄加速 · 中间匀速 · 下拉制动', gW * 0.5, gH * 0.962, gH * 0.022, 'rgba(150,178,200,0.55)', 'center', 500);

  // 消息
  if (game.msg){
    var el = now - game.msgT;
    if (el < 2400){
      var al = el < 200 ? el / 200 : (el > 1900 ? (2400 - el) / 500 : 1);
      ctx.globalAlpha = clamp(al, 0, 1);
      var my = gH * 0.385;
      ctx.font = '700 ' + (gH * 0.040) + 'px ' + FONT_STACK;
      var mw = ctx.measureText(game.msg).width;
      rr(gW * 0.5 - mw / 2 - gH * 0.02, my - gH * 0.032, mw + gH * 0.04, gH * 0.064, gH * 0.032);
      ctx.fillStyle = 'rgba(4,8,12,0.55)';
      ctx.fill();
      txt(game.msg, gW * 0.5, my, gH * 0.040, game.msgColor, 'center', 700);
      ctx.globalAlpha = 1;
    }
  }

  // 左上角暂停按钮；暂停时盖一层菜单
  drawPauseBtn();
  if (game.finished) drawFinishPanel();
  else if (game.paused) drawPausePanel();
}

/* ============================================================
   主循环
   ============================================================ */
