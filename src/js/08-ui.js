/* 地铁驾驶模拟器 · 模块：08-ui.js */
'use strict';

function menuGeom(){
  var w = Math.min(gW * 0.40, gH * 2.3), h = gH * 0.105, gap = gH * 0.034;
  var x = gW * 0.09, y0 = gH * 0.405;
  return {
    start:    { x: x, y: y0, w: w, h: h },
    quit:     { x: x, y: y0 + (h + gap), w: w, h: h },
    settings: { x: x, y: y0 + (h + gap) * 2, w: w, h: h },
    about:    { x: x, y: y0 + (h + gap) * 3, w: w, h: h }
  };
}

function aboutBackGeom(){
  return { x: gW - gH * 0.36, y: gH * 0.045, w: gH * 0.30, h: gH * 0.10 };
}

/* 背景：深色隧道感底 + 一点轨道透视线 */

function drawMenuBg(){
  var g = ctx.createLinearGradient(0, 0, 0, gH);
  g.addColorStop(0, '#070a0f');
  g.addColorStop(0.55, '#0e141c');
  g.addColorStop(1, '#04060a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, gW, gH);

  var cy = gH * 0.62, cx = gW * 0.5;
  ctx.strokeStyle = 'rgba(120,160,200,0.10)';
  ctx.lineWidth = 1.2;
  for (var i = 1; i <= 7; i++){
    var w = gW * 0.04 * i, h = gH * 0.055 * i;
    ctx.beginPath();
    ctx.moveTo(cx - w, cy + h);
    ctx.lineTo(cx - w * 0.9, cy - h);
    ctx.moveTo(cx + w, cy + h);
    ctx.lineTo(cx + w * 0.9, cy - h);
    ctx.stroke();
  }
  var vg = ctx.createRadialGradient(cx, gH * 0.45, gH * 0.1, cx, gH * 0.45, gH * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.72)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, gW, gH);
}

function drawButton(r, label, kind, ts){
  var hot = kind === 'primary';
  rr(r.x, r.y, r.w, r.h, r.h * 0.28);
  var g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
  if (hot){
    g.addColorStop(0, 'rgba(47,196,152,0.95)');
    g.addColorStop(1, 'rgba(24,132,110,0.95)');
  } else {
    g.addColorStop(0, 'rgba(38,52,68,0.92)');
    g.addColorStop(1, 'rgba(20,29,39,0.92)');
  }
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = hot ? 'rgba(150,255,224,0.55)' : 'rgba(140,180,215,0.30)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  txt(label, r.x + r.w / 2, r.y + r.h / 2, r.h * 0.46, hot ? '#f2fffb' : '#d7e6f4', 'center', 700);
}

/* 右下角：车站 3D 小场景（封面动画）——列车进站、停 5 秒、开门→关门→开走 */

function drawMenu(ts){
  drawMenuBg();
  drawCoverStation(ts);
  ctx.save();
  ctx.scale(MENU_SCALE, MENU_SCALE);
  txt('地铁驾驶模拟器', gW * 0.09, gH * 0.255, gH * 0.145, '#eef5ff', 'left', 800);

  var M = menuGeom();
  drawButton(M.start, '开始游戏', 'primary', ts);
  drawButton(M.quit, '退出游戏', 'ghost', ts);
  drawButton(M.settings, '设置', 'ghost', ts);
  drawButton(M.about, '关于', 'ghost', ts);

  txt(VSTR, gW * 0.09, gH * 0.958, gH * 0.032, 'rgba(150,180,210,0.45)', 'left', 500);
  ctx.restore();
}

/* 设置页：整屏铺满，返回键在底部 */

var TRAIN_KINDS = [ ['metro', '地铁'], ['maglev', '磁悬浮'] ];

function settingsGeom(){
  var pad = Math.min(gW * 0.06, gH * 0.11);
  var w = gW - pad * 2;
  var rowH = Math.min(gH * 0.150, gW * 0.15);
  var y0 = gH * 0.205;
  var row = function (i){ return { x: pad, y: y0 + i * rowH, w: w, h: rowH }; };

  var tgW = Math.min(w * 0.28, gH * 0.46), tgH = rowH * 0.50;
  var sW = Math.min(w * 0.52, gH * 1.5), sH = rowH * 0.20;
  var bW = Math.min(w * 0.32, gH * 0.62), bH = rowH * 0.54;
  var backW = Math.min(w * 0.46, gH * 1.25), backH = gH * 0.100;

  var t1 = { x: pad + w - bW * 2 - gH * 0.03, y: y0 + 2 * rowH + (rowH - bH) / 2, w: bW, h: bH };
  var t2 = { x: pad + w - bW, y: t1.y, w: bW, h: bH };

  return {
    full: { x: 0, y: 0, w: gW, h: gH },
    rows: [row(0), row(1), row(2)],
    sound: { x: pad + w - tgW, y: y0 + (rowH - tgH) / 2, w: tgW, h: tgH },
    track: { x: pad + w - sW, y: y0 + rowH + (rowH - sH) / 2, w: sW, h: sH },
    trains: [t1, t2],
    back: { x: (gW - backW) / 2, y: gH - pad - backH, w: backW, h: backH }
  };
}

function settingsVolumeFromX(px){
  var T = settingsGeom().track;
  var R = T.h * 1.25;
  var v = (px - (T.x + R)) / Math.max(1, T.w - R * 2);
  game.vol = Math.max(0, Math.min(1, v));
  saveSoundPref();
  applyAudioSetting();
}

function drawSettings(ts){
  drawMenuBg();
  ctx.save();
  /* 整屏遮罩，压住底图 */
  ctx.fillStyle = 'rgba(6,9,13,0.86)';
  ctx.fillRect(0, 0, gW, gH);

  var G = settingsGeom(), pad = G.rows[0].x;

  txt('设置', pad, gH * 0.135, gH * 0.085, '#eef5ff', 'left', 800);

  /* 行间细线 */
  for (var i = 1; i < G.rows.length; i++){
    var r = G.rows[i];
    ctx.beginPath(); ctx.moveTo(r.x, r.y); ctx.lineTo(r.x + r.w, r.y);
    ctx.strokeStyle = 'rgba(140,180,215,0.13)'; ctx.lineWidth = 1; ctx.stroke();
  }

  /* ---- 声音 ---- */
  var r0 = G.rows[0];
  txt('声音', r0.x, r0.y + r0.h * 0.63, gH * 0.055, '#dbe9f7', 'left', 600);
  var T = G.sound, on = !!game.soundOn;
  rr(T.x, T.y, T.w, T.h, T.h / 2);
  var g = ctx.createLinearGradient(0, T.y, 0, T.y + T.h);
  if (on){ g.addColorStop(0, 'rgba(47,196,152,0.95)'); g.addColorStop(1, 'rgba(22,128,106,0.95)'); }
  else { g.addColorStop(0, 'rgba(60,72,86,0.95)'); g.addColorStop(1, 'rgba(34,42,52,0.95)'); }
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = on ? 'rgba(150,255,224,0.55)' : 'rgba(140,180,215,0.30)';
  ctx.lineWidth = 1.4; ctx.stroke();
  txt(on ? '开' : '关', T.x + T.w / 2, T.y + T.h / 2, T.h * 0.58, on ? '#f2fffb' : '#c8d6e4', 'center', 800);

  /* ---- 音量（声音关闭时整行隐藏） ---- */
  if (on){
    var r1 = G.rows[1], K = G.track;
    txt('音量', r1.x, r1.y + r1.h * 0.63, gH * 0.055, '#dbe9f7', 'left', 600);
    rr(K.x, K.y, K.w, K.h, K.h / 2);
    ctx.fillStyle = 'rgba(46,60,76,0.95)'; ctx.fill();
    var KR = K.h * 1.25;
    var kx = K.x + KR + (K.w - KR * 2) * game.vol;
    rr(K.x, K.y, Math.max(K.h, kx - K.x), K.h, K.h / 2);
    var kg = ctx.createLinearGradient(0, K.y, 0, K.y + K.h);
    kg.addColorStop(0, 'rgba(47,196,152,0.95)');
    kg.addColorStop(1, 'rgba(24,132,110,0.95)');
    ctx.fillStyle = kg; ctx.fill();
    ctx.beginPath();
    ctx.arc(kx, K.y + K.h / 2, KR, 0, Math.PI * 2);
    ctx.fillStyle = '#f2fffb'; ctx.fill();
    ctx.strokeStyle = 'rgba(20,130,108,0.9)'; ctx.lineWidth = 2; ctx.stroke();
    txt(Math.round(game.vol * 100) + '%', K.x - gH * 0.02, K.y + K.h / 2, gH * 0.042,
        'rgba(190,214,236,0.8)', 'right', 600);
  }

  /* ---- 列车 ---- */
  var r2 = G.rows[2];
  txt('列车', r2.x, r2.y + r2.h * 0.63, gH * 0.055, '#dbe9f7', 'left', 600);
  for (var j = 0; j < TRAIN_KINDS.length; j++){
    var B = G.trains[j], sel = (game.train || 'metro') === TRAIN_KINDS[j][0];
    rr(B.x, B.y, B.w, B.h, B.h * 0.30);
    var bg = ctx.createLinearGradient(0, B.y, 0, B.y + B.h);
    if (sel){ bg.addColorStop(0, 'rgba(47,196,152,0.95)'); bg.addColorStop(1, 'rgba(22,128,106,0.95)'); }
    else { bg.addColorStop(0, 'rgba(38,52,68,0.92)'); bg.addColorStop(1, 'rgba(20,29,39,0.92)'); }
    ctx.fillStyle = bg; ctx.fill();
    ctx.strokeStyle = sel ? 'rgba(150,255,224,0.60)' : 'rgba(140,180,215,0.30)';
    ctx.lineWidth = 1.4; ctx.stroke();
    txt(TRAIN_KINDS[j][1], B.x + B.w / 2, B.y + B.h / 2, B.h * 0.44,
        sel ? '#f2fffb' : '#d7e6f4', 'center', 700);
  }

  drawButton(G.back, '返回', 'ghost', ts);

  txt(VSTR, pad, gH - pad * 0.35, gH * 0.032, 'rgba(150,180,210,0.35)', 'left', 500);
  ctx.restore();
}

/* 关于页的正文排版（按宽度折行，结果缓存） *//* 关于页的正文排版（按宽度折行，结果缓存） */

/* ============================================================
   选城市 / 线路图
   ============================================================ */

function selectGeom(){
  var w = Math.min(gW * 0.34, gH * 1.9), h = gH * 0.122, gap = gH * 0.036;
  var x = gW * 0.09, y0 = gH * 0.395;
  var cards = [];
  for (var i = 0; i < 3; i++) cards.push({ x: x, y: y0 + i * (h + gap), w: w, h: h });
  return { cards: cards, back: { x: x, y: y0 + 3 * (h + gap) + gH * 0.005, w: w * 0.40, h: gH * 0.072 } };
}

function drawSelect(ts){
  drawMenuBg();
  drawCoverStation(ts);
  ctx.save();
  ctx.scale(MENU_SCALE, MENU_SCALE);
  txt('请选择城市', gW * 0.09, gH * 0.335, gH * 0.112, '#eef5ff', 'left', 800);
  var G = selectGeom();
  var mag = isMag();
  for (var i = 0; i < 3; i++){
    var r = G.cards[i], key = CITY_KEYS[i];
    var ok = !mag || key === MAG_CITY;      // 磁浮只能选上海
    rr(r.x, r.y, r.w, r.h, r.h * 0.22);
    var g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
    if (ok){
      g.addColorStop(0, 'rgba(34,48,64,0.95)');
      g.addColorStop(1, 'rgba(17,26,36,0.95)');
    } else {
      g.addColorStop(0, 'rgba(24,30,38,0.72)');
      g.addColorStop(1, 'rgba(14,19,25,0.72)');
    }
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = ok ? 'rgba(140,180,215,0.34)' : 'rgba(110,130,150,0.16)';
    ctx.lineWidth = 1.4; ctx.stroke();
    txt(key, r.x + r.w * 0.055, r.y + r.h * 0.52, r.h * 0.62,
        ok ? '#e9f4ff' : 'rgba(150,170,190,0.35)', 'left', 800);
    if (!ok) txt('磁浮仅上海', r.x + r.w * 0.94, r.y + r.h * 0.56, r.h * 0.30,
                 'rgba(150,170,190,0.40)', 'right', 600);
  }
  drawButton(G.back, '返回', 'ghost', ts);
  ctx.restore();
}

/* 当前线路的站点数（磁浮只有两站）——绘制与点击命中都用它 */
function routeStationCount(){
  var c = isMag() ? MAG_CITY : (game.pickCity || '北京');
  var C = isMag() ? MAG_CITIES[c] : CITIES[c];
  return Math.max(2, (C && C.names ? C.names.length : 6));
}

function routeGeom(n){
  n = n || 6;
  var w = Math.min(gW * 0.36, gH * 2.0);
  var x = gW * 0.09, y0 = gH * 0.285;
  var step = n <= 3 ? gH * 0.150 : gH * 0.098;      // 站点少时拉开一些
  var rows = [];
  for (var i = 0; i < n; i++) rows.push({ x: x, y: y0 + i * step, w: w, h: gH * 0.078 });
  var by = y0 + n * step + gH * 0.012;
  return { rows: rows, lineX: x + w * 0.055,
           go: { x: x, y: by, w: w * 0.55, h: gH * 0.082 },
           back: { x: x + w * 0.55 + w * 0.05, y: by, w: w * 0.40, h: gH * 0.082 } };
}

function drawRoute(ts){
  drawMenuBg();
  drawCoverStation(ts);
  ctx.save();
  ctx.scale(MENU_SCALE, MENU_SCALE);
  var c = (isMag() ? MAG_CITY : (game.pickCity || '北京'));
  var C = (isMag() ? MAG_CITIES[c] : CITIES[c]);
  txt(c + ' · 线路图', gW * 0.09, gH * 0.235, gH * 0.105, '#eef5ff', 'left', 800);
  var NS = routeStationCount();
  var G = routeGeom(NS);
  /* 连接线 */
  var ly0 = G.rows[0].y + G.rows[0].h * 0.5, ly1 = G.rows[NS - 1].y + G.rows[NS - 1].h * 0.5;
  ctx.strokeStyle = 'rgba(120,160,200,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(G.lineX, ly0); ctx.lineTo(G.lineX, ly1); ctx.stroke();
  for (var i = 0; i < NS; i++){
    var r = G.rows[i], over = C.env[i % C.env.length];
    var cy2 = r.y + r.h * 0.5;
    /* 站点圆点 */
    ctx.beginPath();
    ctx.arc(G.lineX, cy2, r.h * 0.28, 0, 6.2832);
    ctx.fillStyle = over ? '#ffcf63' : '#63d7ff';
    ctx.fill();
    ctx.strokeStyle = 'rgba(240,250,255,0.75)';
    ctx.lineWidth = 1.5; ctx.stroke();
    /* 站名 */
    txt((i + 1) + '. ' + C.names[i], G.lineX + r.h * 0.55, cy2, r.h * 0.70, '#e6f2fb', 'left', 700);
    /* 地上/地下标签 */
    var tagW = r.h * 1.10, tagX = r.x + r.w - tagW;
    rr(tagX, cy2 - r.h * 0.26, tagW, r.h * 0.52, r.h * 0.16);
    ctx.fillStyle = over ? 'rgba(120,90,30,0.85)' : 'rgba(24,60,88,0.85)';
    ctx.fill();
    ctx.strokeStyle = over ? 'rgba(255,214,140,0.55)' : 'rgba(120,214,255,0.5)';
    ctx.lineWidth = 1.2; ctx.stroke();
    txt(over ? '地上' : '地下', tagX + tagW / 2, cy2, r.h * 0.33, over ? '#ffe4a8' : '#bfeeff', 'center', 700);
  }
  drawButton(G.go, '开始驾驶', 'primary', ts);
  drawButton(G.back, '返回', 'ghost', ts);
  ctx.restore();
}

var aboutCache = { key: '', lines: [], total: 0, lineH: 0, x0: 0, top: 0, bottom: 0 };

function buildAbout(width, size, lineH, parGap, x0, top, bottom){
  var key = width.toFixed(0) + '|' + size.toFixed(1) + '|' + lineH.toFixed(1);
  if (aboutCache.key === key) return aboutCache;
  ctx.font = '500 ' + size.toFixed(1) + 'px ' + FONT_STACK;
  var lines = [], cum = 0, i, j, para, ch, cur, test;
  for (i = 0; i < ABOUT_PARAS.length; i++){
    para = ABOUT_PARAS[i];
    cur = '';
    for (j = 0; j < para.length; j++){
      ch = para.charAt(j);
      test = cur + ch;
      if (ctx.measureText(test).width > width && cur.length){
        lines.push({ t: cur, y: cum }); cum += lineH; cur = ch;
      } else {
        cur = test;
      }
    }
    if (cur){ lines.push({ t: cur, y: cum }); cum += lineH; }
    cum += parGap;
  }
  aboutCache.key = key;
  aboutCache.lines = lines;
  aboutCache.total = cum - parGap;
  aboutCache.lineH = lineH;
  aboutCache.x0 = x0; aboutCache.top = top; aboutCache.bottom = bottom;
  return aboutCache;
}

function aboutMaxScroll(){
  return Math.max(0, aboutCache.total - (aboutCache.bottom - aboutCache.top));
}

function drawAbout(ts){
  drawMenuBg();
  var size = gH * 0.045, lineH = gH * 0.074;
  var C = buildAbout(gW * 0.78, size, lineH, lineH * 0.55,
                     gW * 0.10, gH * 0.245, gH * 0.935);

  txt(ABOUT_TITLE, gW * 0.10, gH * 0.075, gH * 0.052, '#eef5ff', 'left', 800);
  txt('想对你说：', gW * 0.10, gH * 0.160, gH * 0.042, 'rgba(140,214,255,0.85)', 'left', 600);
  ctx.strokeStyle = 'rgba(120,160,200,0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(gW * 0.10, gH * 0.212);
  ctx.lineTo(gW * 0.90, gH * 0.212);
  ctx.stroke();

  var B = aboutBackGeom();
  rr(B.x, B.y, B.w, B.h, B.h * 0.5);
  ctx.fillStyle = 'rgba(30,44,60,0.92)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,180,215,0.30)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  txt('‹ 返回', B.x + B.w / 2, B.y + B.h / 2, B.h * 0.44, '#d7e6f4', 'center', 700);

  var top = C.top, bottom = C.bottom;
  var maxS = aboutMaxScroll();
  game.aboutScroll = clamp(game.aboutScroll, 0, maxS);

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, top, gW, bottom - top);
  ctx.clip();
  ctx.font = '500 ' + size.toFixed(1) + 'px ' + FONT_STACK;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  var off = top + gH * 0.032 - game.aboutScroll;
  for (var i = 0; i < C.lines.length; i++){
    var ln = C.lines[i];
    var yy = off + ln.y;
    if (yy < top - lineH || yy > bottom + lineH) continue;
    ctx.fillStyle = 'rgba(226,236,247,0.93)';
    ctx.fillText(ln.t, C.x0, yy + lineH * 0.42);
  }
  ctx.restore();

  var bg2 = ctx.createLinearGradient(0, bottom - gH * 0.07, 0, bottom);
  bg2.addColorStop(0, 'rgba(9,12,17,0)');
  bg2.addColorStop(1, 'rgba(9,12,17,0.95)');
  ctx.fillStyle = bg2;
  ctx.fillRect(0, bottom - gH * 0.07, gW, gH * 0.07);

  if (maxS > 1){
    var trackH = bottom - top;
    var th = Math.max(gH * 0.07, trackH * trackH / C.total);
    var ty = top + (trackH - th) * (game.aboutScroll / maxS);
    ctx.fillStyle = 'rgba(150,190,225,0.34)';
    rr(gW * 0.955, ty, gW * 0.007, th, gW * 0.0035);
    ctx.fill();
  } else {
    txt('上下滑动查看', gW * 0.5, bottom - gH * 0.035, gH * 0.032, 'rgba(140,175,205,0.5)', 'center', 500);
  }
}


/* ============================================================
   驾驶中的暂停按钮与暂停面板
   ============================================================ */
function pauseBtnGeom(){
  var h = gH * 0.070, w = h * 1.34;
  return { x: gH * 0.032, y: gH * 0.030, w: w, h: h };
}

function drawPauseBtn(){
  var r = pauseBtnGeom();
  rr(r.x, r.y, r.w, r.h, r.h * 0.30);
  ctx.fillStyle = 'rgba(8,13,19,0.62)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,196,228,0.34)';
  ctx.lineWidth = 1.4; ctx.stroke();
  var bw = r.w * 0.115, bh = r.h * 0.50, cy = r.y + r.h / 2;
  ctx.fillStyle = 'rgba(216,234,248,0.92)';
  rr(r.x + r.w * 0.355 - bw / 2, cy - bh / 2, bw, bh, bw * 0.35); ctx.fill();
  rr(r.x + r.w * 0.645 - bw / 2, cy - bh / 2, bw, bh, bw * 0.35); ctx.fill();
}

function pauseGeom(){
  var pw = Math.min(gW * 0.66, gH * 1.70), ph = gH * 0.60;
  var px = (gW - pw) / 2, py = (gH - ph) / 2;
  var bw = pw * 0.66, bh = ph * 0.162, gap = ph * 0.072;
  var bx = px + (pw - bw) / 2;
  var y0 = py + ph * 0.295;
  return {
    panel: { x: px, y: py, w: pw, h: ph },
    resume:  { x: bx, y: y0, w: bw, h: bh },
    restart: { x: bx, y: y0 + bh + gap, w: bw, h: bh },
    home:    { x: bx, y: y0 + (bh + gap) * 2, w: bw, h: bh }
  };
}

function finishGeom(){
  var pw = Math.min(gW * 0.66, gH * 1.70), ph = gH * 0.52;
  var px = (gW - pw) / 2, py = (gH - ph) / 2;
  var bw = pw * 0.66, bh = ph * 0.185, gap = ph * 0.085;
  var bx = px + (pw - bw) / 2;
  var y0 = py + ph * 0.365;
  return {
    panel:   { x: px, y: py, w: pw, h: ph },
    restart: { x: bx, y: y0, w: bw, h: bh },
    home:    { x: bx, y: y0 + bh + gap, w: bw, h: bh }
  };
}

function drawFinishPanel(){
  var G = finishGeom(), P0 = G.panel;
  ctx.fillStyle = 'rgba(4,7,11,0.76)';
  ctx.fillRect(0, 0, gW, gH);

  rr(P0.x, P0.y, P0.w, P0.h, gH * 0.045);
  var lg = ctx.createLinearGradient(0, P0.y, 0, P0.y + P0.h);
  lg.addColorStop(0, 'rgba(18,34,30,0.97)');
  lg.addColorStop(1, 'rgba(8,16,14,0.97)');
  ctx.fillStyle = lg; ctx.fill();
  ctx.strokeStyle = 'rgba(110,206,164,0.42)';
  ctx.lineWidth = 1.6; ctx.stroke();

  txt('全部车站已跑完', P0.x + P0.w / 2, P0.y + P0.h * 0.155, gH * 0.055, '#eafaf2', 'center', 800);
  txt(game.city + ' · 停靠 ' + game.stations + ' 站 · 里程 ' +
      (Math.max(0, game.dist - game.odoBase) / 1000).toFixed(2) + ' km',
      P0.x + P0.w / 2, P0.y + P0.h * 0.258, gH * 0.024,
      'rgba(150,204,182,0.8)', 'center', 500);

  drawButton(G.restart, '重来', 'primary', 0);
  drawButton(G.home, '返回主菜单', 'ghost', 0);
}

function drawPausePanel(){
  var G = pauseGeom(), P0 = G.panel;
  ctx.fillStyle = 'rgba(4,7,11,0.74)';
  ctx.fillRect(0, 0, gW, gH);

  rr(P0.x, P0.y, P0.w, P0.h, gH * 0.045);
  var lg = ctx.createLinearGradient(0, P0.y, 0, P0.y + P0.h);
  lg.addColorStop(0, 'rgba(20,32,44,0.96)');
  lg.addColorStop(1, 'rgba(9,15,21,0.96)');
  ctx.fillStyle = lg; ctx.fill();
  ctx.strokeStyle = 'rgba(120,182,220,0.34)';
  ctx.lineWidth = 1.6; ctx.stroke();

  txt('已暂停', P0.x + P0.w / 2, P0.y + P0.h * 0.145, gH * 0.062, '#eaf4ff', 'center', 800);
  txt('列车已停表，随时可以继续', P0.x + P0.w / 2, P0.y + P0.h * 0.225, gH * 0.026,
      'rgba(150,186,212,0.75)', 'center', 500);

  drawButton(G.resume, '继续', 'primary', 0);
  drawButton(G.restart, '重来', 'ghost', 0);
  drawButton(G.home, '返回主菜单', 'ghost', 0);
}
