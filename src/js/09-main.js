/* 地铁驾驶模拟器 · 模块：09-main.js */
'use strict';

var lastT = 0, fcount = 0;

/* ============================================================
   主界面 / 关于页
   ============================================================ */

/* 版本号：只改这一个地方，主界面角标和关于页标题同步
   规则：升“修订”= 末位 +1；升“次”= 次位 +1 且修订清零；升“主”= 主位 +1 且次位、修订都清零 */

function frame(ts){
  if (!lastT) lastT = ts;
  var dt = (ts - lastT) / 1000;
  lastT = ts;
  if (dt > 0.06) dt = 0.06;

  if (++fcount % 20 === 0 && (window.innerWidth !== sw || window.innerHeight !== sh)) layout();

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  /* 暂停 / 结算 / 回主菜单：整体静音 */
  var quiet = (game.screen !== 'play') || game.paused || game.finished;
  if (quiet) audioSilence(); else audioUnsilence();

  if (game.screen !== 'play'){
    if (game.screen === 'settings') drawSettings(ts);
    else if (game.screen === 'about') drawAbout(ts);
    else if (game.screen === 'select') drawSelect(ts);
    else if (game.screen === 'route') drawRoute(ts);
    else drawMenu(ts);
    requestAnimationFrame(frame);
    return;
  }

  update(dt);

  cxS = gW * 0.5;
  var bob = Math.sin(ts * 0.009) * gH * 0.003 * Math.min(1, game.v / 12);
  cyS = baseCY + bob;
  camOff = OFF(game.dist);
  BEND_F = 1;   // 线路走向始终一致：不分隧道/露天
  buildBend();  // 按当前里程积分出前方 280 m 的横向偏移

  // 站台区间：从停车标向后（里程更小的一侧）延伸约一列车长，停车标就在站台末端
  if (game.finalRun){
    stS = -1e6; stE = -1e6;          // 终点直道没有站台
  } else {
    stE = game.nextStop + STOP_BACK;   // 端墙仍在停车标前方 5m，站台总长不变
    stS = stE - PLAT_LEN;
  }
  var keep = [];
  for (var pi = 0; pi < game.plats.length; pi++){
    if (game.plats[pi].e > game.dist - 130) keep.push(game.plats[pi]);
  }
  game.plats = keep;

  /* 暂停 / 结算时：雨滴不再下落，雨刮停在当前角度 */
  if (!game.paused && !game.finished) updateRain(dt);
  drawWorld();
  drawCockpit();
  drawWindshieldRain();
  drawWiperBtn();
  drawGauge();
  drawHUD(ts);
  drawLever();

  requestAnimationFrame(frame);
}

/* ============================================================
   交互
   ============================================================ */

var dragging = false;      // 手柄

function nearLever(lx, ly){
  var G = leverGeom();
  var pad = gH * 0.045;
  return lx > G.x - G.w * 0.9 - pad && lx < G.x + G.w * 1.6 + pad &&
         ly > G.y - G.knobH / 2 - pad && ly < G.y + G.h + G.knobH / 2 + pad;
}

function setFromY(ly){
  game.notch = notchFromY(ly, leverGeom());
}

function inRect(r, p, pad){
  pad = pad || 0;
  return p[0] >= r.x - pad && p[0] <= r.x + r.w + pad &&
         p[1] >= r.y - pad && p[1] <= r.y + r.h + pad;
}

var aboutDrag = false, aboutLastY = 0;
var volDrag = false;

window.addEventListener('pointermove', function(e){
  if (!volDrag) return;
  var p = toLocal(e.clientX, e.clientY);
  settingsVolumeFromX(p[0]);
  e.preventDefault();
}, { passive: false });

window.addEventListener('pointerup', function(){ volDrag = false; });
window.addEventListener('pointercancel', function(){ volDrag = false; });

window.addEventListener('pointerdown', function(e){
  audioResume();
  var p = toLocal(e.clientX, e.clientY);
  if (game.screen === 'menu'){
    var M = menuGeom();
    var mp = [p[0] / MENU_SCALE, p[1] / MENU_SCALE];
    if (inRect(M.start, mp, 0)){ game.screen = 'select'; lastT = 0; }
    else if (inRect(M.settings, mp, 0)){ game.screen = 'settings'; lastT = 0; }
    else if (inRect(M.about, mp, 0)){ game.aboutScroll = 0; game.screen = 'about'; }
    e.preventDefault(); return;
  }
  if (game.screen === 'select'){
    var SG = selectGeom();
    var sp = [p[0] / MENU_SCALE, p[1] / MENU_SCALE];
    for (var si = 0; si < 3; si++){
      if (isMag() && CITY_KEYS[si] !== MAG_CITY) continue;
      if (inRect(SG.cards[si], sp, 0)){
        game.pickCity = CITY_KEYS[si];
        game.screen = 'route'; lastT = 0; e.preventDefault(); return;
      }
    }
    if (inRect(SG.back, sp, 0)){ game.screen = 'menu'; e.preventDefault(); return; }
    e.preventDefault(); return;
  }
  if (game.screen === 'route'){
    var RG = routeGeom(routeStationCount());
    var rp = [p[0] / MENU_SCALE, p[1] / MENU_SCALE];
    if (inRect(RG.go, rp, 0)){ startCity(game.pickCity || '北京'); e.preventDefault(); return; }
    if (inRect(RG.back, rp, 0)){ game.screen = 'select'; e.preventDefault(); return; }
    e.preventDefault(); return;
  }
  if (game.screen === 'settings'){
    var ST = settingsGeom();
    if (inRect(ST.sound, p, gH * 0.014)){
      game.soundOn = !game.soundOn;
      saveSoundPref();
      applyAudioSetting();
    } else if (game.soundOn && inRect(ST.track, p, gH * 0.030)){
      volDrag = true;
      settingsVolumeFromX(p[0]);
    } else if (inRect(ST.trains[0], p, gH * 0.010)){
      game.train = TRAIN_KINDS[0][0]; saveSoundPref();
    } else if (inRect(ST.trains[1], p, gH * 0.010)){
      game.train = TRAIN_KINDS[1][0]; saveSoundPref();
    } else if (inRect(ST.back, p, gH * 0.010)){
      game.screen = 'menu'; lastT = 0;
    }
    e.preventDefault(); return;
  }
  if (game.screen === 'about'){
    if (inRect(aboutBackGeom(), p, 0)){ game.screen = 'menu'; }
    else { aboutDrag = true; aboutLastY = p[1]; }
    e.preventDefault(); return;
  }
  if (game.finished){
    var FG = finishGeom();
    if (inRect(FG.restart, p, gH * 0.012)){ startCity(game.city || '北京'); }
    else if (inRect(FG.home, p, gH * 0.012)){ game.finished = false; game.screen = 'menu'; lastT = 0; }
    e.preventDefault(); return;
  }
  if (game.paused){
    var PG = pauseGeom();
    if (inRect(PG.resume, p, gH * 0.012)){ game.paused = false; lastT = 0; }
    else if (inRect(PG.restart, p, gH * 0.012)){ startCity(game.city || '北京'); }
    else if (inRect(PG.home, p, gH * 0.012)){ game.paused = false; game.screen = 'menu'; lastT = 0; }
    e.preventDefault(); return;
  }
  if (inRect(pauseBtnGeom(), p, gH * 0.012)){ game.paused = true; e.preventDefault(); return; }
  if (inRect(wiperGeom(), p, gH * 0.012)){
    game.wiper = !game.wiper;
    e.preventDefault(); return;
  }
  if (inRect(lampGeom(), p, gH * 0.012)){
    game.lampOn = !game.lampOn;
    toast(game.lampOn ? '照明灯已开 · 隧道视距拉远' : '照明灯已关 · 只剩侧墙灯照明', '#9fe8ff');
    e.preventDefault(); return;
  }
  if (inRect(ebrakeGeom(), p, gH * 0.012)){
    if (game.eb > 0){
      toast('急刹冷却中 · 还需 ' + Math.ceil(game.eb) + ' 秒', '#ffcd66');
    } else if (game.ebOn){
      toast('急刹中…', '#ff9a9a');
    } else if (game.v <= 0.2){
      toast('车已停稳 · 无需急刹', '#9fe8ff');
    } else {
      game.ebOn = true;
      toast('急刹车 · 减速度 8 m/s²', '#ff8a8a');
    }
    e.preventDefault(); return;
  }
  var DG = doorGeom();
  if (inRect(DG, p, gH * 0.014)){
    doDoor(); e.preventDefault(); return;
  }
  if (nearLever(p[0], p[1])){
    dragging = true;
    setFromY(p[1]);
    e.preventDefault();
    return;
  }
  e.preventDefault();
}, { passive: false });

window.addEventListener('pointermove', function(e){
  var p = toLocal(e.clientX, e.clientY);
  if (aboutDrag){
    game.aboutScroll -= (p[1] - aboutLastY);
    aboutLastY = p[1];
    e.preventDefault();
    return;
  }
  if (!dragging) return;
  setFromY(p[1]);
  e.preventDefault();
}, { passive: false });

window.addEventListener('pointerup', function(){
  dragging = false;
  aboutDrag = false;
});

window.addEventListener('pointercancel', function(){ dragging = false; aboutDrag = false; });

window.addEventListener('wheel', function(e){
  if (game.screen !== 'about') return;
  game.aboutScroll += (e.deltaY || 0);
  e.preventDefault();
}, { passive: false });

window.addEventListener('keydown', function(e){
  if (game.screen !== 'play') return;
  if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W'){
    game.notch = snapNotch(clamp(game.notch + 5, -30, 100)); e.preventDefault();
  } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S'){
    game.notch = snapNotch(clamp(game.notch - 5, -30, 100)); e.preventDefault();
  } else if (e.key === ' ' || e.key === '0'){
    game.notch = 0; e.preventDefault();
  } else if (e.key === 'o' || e.key === 'O'){
    doOpenDoor(); e.preventDefault();
  } else if (e.key === 'c' || e.key === 'C'){
    doCloseDoor(); e.preventDefault();
  }
});

document.addEventListener('touchmove', function(e){ e.preventDefault(); }, { passive: false });

document.addEventListener('gesturestart', function(e){ e.preventDefault(); });

window.addEventListener('resize', function(){ layout(); });

window.addEventListener('orientationchange', function(){ setTimeout(layout, 120); });

document.addEventListener('visibilitychange', function(){ lastT = 0; });

// 可选调试参数（正常游玩不需要）：#v=20&n=60&d=1200
(function(){
  var h = location.hash.replace('#', '');
  if (!h) return;
  h.split('&').forEach(function(kv){
    var a = kv.split('='), val = parseFloat(a[1]);
    if (isNaN(val)) return;
    if (a[0] === 'v') game.v = val;
    if (a[0] === 'n') game.notch = val;
    if (a[0] === 'd') game.dist = val;
    if (a[0] === 'st') game.stoppedAt = val > 0;
    if (a[0] === 'dp'){ game.doorP = val; game.door = val >= 1 ? 'open' : (val > 0 ? 'opening' : 'closed'); }
    if (a[0] === 'dw'){ game.dwell = val; game.dwellReady = val >= DOOR_WAIT; }
    if (a[0] === 'hs') game.holdStop = val > 0;
  });
})();

loadSoundPref();
layout();
requestAnimationFrame(frame);
