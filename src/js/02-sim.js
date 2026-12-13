/* 地铁驾驶模拟器 · 模块：02-sim.js */
'use strict';

/* 磁浮：最高加速度 37.5 km/h·s、最大常用减速度 30 km/h·s（换算成 m/s²） */
var MAG_A = 37.5 / 3.6, MAG_B = 30 / 3.6;

function update(dt){
  if (game.paused || game.finished) return;   // 暂停 / 结束：物理与计时全部冻结
  var n = game.notch;
  var a = 0;
  if (n > 0){
    if (game.door !== 'closed'){
      // 车门未关：牵引无效，禁止发车
      a = 0;
      var tn = performance.now();
      if (tn - game.msgT > 1200) toast('列车门未关，无法发车', '#ff8a8a');
    } else {
      a = (n / 100) * (isMag() ? MAG_A : 1.85);   // 牵引：1..100 加速（磁浮 150 km/h·s）
    }
  }
  else if (n < 0)   a = (n / 30) * (isMag() ? MAG_B : 2.35);   // 制动：-1..-30（磁浮 80 km/h·s）
  else              a = 0;                    // 0：匀速惰行

  /* 急刹车：-50 m/s²，直到停稳；停稳后进入 15s 冷却 */
  if (game.ebOn) a = -8;
  if (game.eb > 0) game.eb = Math.max(0, game.eb - dt);

  game.v += a * dt;
  if (game.v < 0) game.v = 0;
  if (game.ebOn && game.v <= 0){
    game.ebOn = false;
    game.eb = 15;
    toast('急刹结束 · 冷却 15 秒', '#ff9a9a');
  }
  var VM = vmaxNow();
  if (game.v > VM) game.v = VM;
  game.dist += game.v * dt;

  if (typeof audioUpdate === 'function') audioUpdate(game.v);

  var remain = game.nextStop - game.dist;
  var nearMark = Math.abs(remain) <= 7;

  /* ---------- 车门：开 → 等 3.5s → 关 ---------- */
  if (game.door === 'opening'){
    game.doorP += dt / 3.5;
    if (game.doorP >= 1){
      game.doorP = 1; game.door = 'open'; game.dwell = 0; game.dwellReady = false;
      toast('车门已打开 · 等 ' + game.dwellNeed + ' 秒后再关门', '#9fe8ff');
    }
  } else if (game.door === 'open'){
    game.dwell += dt;
    if (!game.dwellReady && game.dwell >= game.dwellNeed){
      game.dwellReady = true;
      if (!game.closeHinted){
        game.closeHinted = true;
        toast(game.dwellNeed + ' 秒到 · 可以关门了', '#ffce63');
      }
    }
  } else if (game.door === 'closing'){
    game.doorP -= dt / 3.5;
    if (game.doorP <= 0){
      game.doorP = 0; game.door = 'closed';
      completeStop();
    }
  }

  // 门没关就起步：强制关门，本站不计
  if (game.v > 1.2 && game.door !== 'closed'){
    game.door = 'closing';
    game.doorP = Math.max(game.doorP, 0.32);
    game.stoppedAt = false;
    game.dwellReady = false;
    toast('车门未关 · 本站不计入停靠', '#ff8a8a');
  }

  if (game.v > 0.6){ game.moving = true; game.stoppedAt = false; }

  // 停稳后：站台与停车标保持原样，直到再次发车才切到下一站
  if (game.holdStop && game.v > 1.5){
    game.holdStop = false;
    gotoNextStop();
  }

  if (game.moving && game.v <= 0.6){
    game.moving = false;
    if (nearMark && !game.finalRun){
      game.stoppedAt = true;
      game.door = 'closed'; game.doorP = 0; game.dwell = 0; game.dwellReady = false;
      toast('已对准停车标 · 请开门', '#59f0b6');
    } else if (remain > 0){
      game.stoppedAt = false;
      toast('还没到停车标 · 差 ' + Math.round(remain) + ' m', '#ffce63');
    } else {
      game.stoppedAt = false;
      toast('越过停车标 ' + Math.round(-remain) + ' m', '#ff8a8a');
    }
  }

  /* 终点：停在停车牌附近即本轮结束 */
  if (game.finalRun && !game.finished && !game.moving && game.v < 0.3 && Math.abs(remain) <= 9){
    game.finished = true;
    if (typeof audioUpdate === 'function') audioUpdate(0);
    toast('到达终点停车牌 · 本轮结束', '#59f0b6');
  }

  if (!game.holdStop && remain < -60){
    if (game.finalRun){
      game.finished = true;
      toast('冲过终点停车牌 · 本轮结束', '#ff8a8a');
      return;
    }
    toast('越过停车标 · 本站未停靠', '#ff8a8a');
    gotoNextStop();
    game.stoppedAt = false;
    game.door = 'closed'; game.doorP = 0; game.dwell = 0; game.dwellReady = false;
  }
}

/* 关门到位后结算本站 */

function completeStop(){
  var remain = game.nextStop - game.dist;
  if (game.stoppedAt && Math.abs(remain) <= 7){
    game.stations++;
    game.dwellNeed = DOOR_WAIT;
    game.holdStop = true;
    game.stoppedAt = false;
    game.dwellReady = false;
    toast('第 ' + game.stations + ' 站 到站完成 · 可以发车', '#59f0b6');
  } else {
    game.stoppedAt = false;
    toast('本站未完成 · 位置不对', '#ff8a8a');
  }
}

function doOpenDoor(){
  if (game.door === 'opening' || game.door === 'open') return;
  if (game.holdStop){ toast('本站已完成 · 直接发车', '#ffce63'); return; }
  if (game.v > 0.15){ toast('车未停稳 · 不能开门', '#ff8a8a'); return; }
  if (Math.abs(game.nextStop - game.dist) > 7){ toast('未对准停车标 · 不能开门', '#ff8a8a'); return; }
  game.door = 'opening';
  game.doorP = 0;
  game.dwell = 0;
  game.dwellReady = false;
  game.stoppedAt = true;
  soundDoorOpen();
  toast('开门中…', '#9fe8ff');
}

function doCloseDoor(){
  if (game.door !== 'open'){ toast('车门还没打开', '#ffce63'); return; }
  if (game.dwell < game.dwellNeed){ toast('还要等 ' + (game.dwellNeed - game.dwell).toFixed(1) + ' 秒才能关门', '#ffce63'); return; }
  game.door = 'closing';
  game.doorP = 1;
  soundDoorClose();
  toast('关门中…', '#9fe8ff');
}

/* ============================================================
   世界绘制
   ============================================================ */
